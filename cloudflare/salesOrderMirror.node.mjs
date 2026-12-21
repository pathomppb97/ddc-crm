import { test } from "node:test";
import assert from "node:assert/strict";
import { fixture } from "./workerdFixture.mjs";
import { syncSalesOrders } from "./salesOrderMirror.ts";
test("D365 orders are scoped to mapped customers and one D365 number never creates two records", async (t) => {
  const { db, request } = await fixture(t);
  await db
    .prepare("UPDATE crm_collections SET body=? WHERE name='companies'")
    .bind(
      JSON.stringify([
        {
          id: 21,
          sales_id: 1000001,
          custom_fields: {
            d365_master: {
              environment: "production",
              company: "ddc",
              customer_account: "C1",
              customer_name: "Farm",
            },
          },
        },
      ]),
    )
    .run();
  let status = "Backorder";
  t.mock.method(globalThis, "fetch", async (url, opts) => {
    assert.equal(opts.method, "GET");
    assert.ok(
      url.searchParams
        .get("$filter")
        .includes("OrderingCustomerAccountNumber eq 'C1'"),
    );
    return Response.json({
      value: [
        {
          dataAreaId: "ddc",
          SalesOrderNumber: "SSO1",
          OrderingCustomerAccountNumber: "C1",
          SalesOrderStatus: status,
          OrderCreationDateTime: new Date().toISOString(),
        },
      ],
    });
  });
  await syncSalesOrders(db, "fixture", new AbortController().signal);
  status = "Invoiced";
  await syncSalesOrders(db, "fixture", new AbortController().signal);
  t.mock.restoreAll();
  const path = "/api/crm/fulfillment/erp-orders";
  await request(null, "GET", path, null, 401);
  await request("viewer", "GET", path, null, 403);
  const a = await request("seller", "GET", path + "?q=SSO1", null, 200);
  assert.equal(
    (await request("other", "GET", path + "?q=SSO1", null, 200)).rows.length,
    0,
  );
  assert.equal(a.rows.length, 1);
  assert.equal(a.rows[0].companyId, "21");
  const wrong = await request(
    "seller",
    "GET",
    path + "?companyId=22",
    null,
    200,
  );
  assert.equal(wrong.rows.length, 0);
  assert.equal(a.rows[0].status, "Invoiced");
  assert.equal(a.rows[0].customer, "Farm");
  const register = async (who) =>
    (await request(who, "GET", path, null, 200)).rows;
  assert.equal((await register("admin"))[0].companyId, "21");
  assert.equal((await register("manager"))[0].companyId, undefined);
  await db
    .prepare(
      `UPDATE crm_collections SET body=json_insert(body,'$[#]',json_set(json_extract(body,'$[0]'),'$.id',22,'$.sales_id',1000002)) WHERE name='companies'`,
    )
    .run();
  const ambiguous = await register("admin");
  assert.equal(ambiguous.length, 1);
  assert.equal(ambiguous[0].companyId, undefined);
  assert.deepEqual(ambiguous[0].companyIds.sort(), ["21", "22"]);
  assert.deepEqual(await register("seller"), []);
  assert.deepEqual(await register("other"), []);
  assert.equal(
    (await request("seller", "GET", "/api/crm/fulfillment", null, 200)).records
      .length,
    0,
  );
});
