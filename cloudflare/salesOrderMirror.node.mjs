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
  assert.equal(
    (await request("seller", "GET", "/api/crm/fulfillment", null, 200)).records
      .length,
    0,
  );
});
