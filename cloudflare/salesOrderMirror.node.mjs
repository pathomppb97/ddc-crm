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

test("an open order of any age is mirrored and refreshed until D365 closes it", async (t) => {
  const { db } = await fixture(t);
  await db
    .prepare("UPDATE crm_collections SET body=? WHERE name='companies'")
    .bind(
      JSON.stringify([
        {
          id: 21,
          custom_fields: {
            d365_master: {
              environment: "production",
              company: "ddc",
              customer_account: "C1",
            },
          },
        },
      ]),
    )
    .run();
  let status = "Backorder";
  const reads = [];
  t.mock.method(globalThis, "fetch", async (url) => {
    const filter = url.searchParams.get("$filter");
    reads.push(filter);
    const byNumber = filter.includes("SalesOrderNumber eq 'SSO-OLD'");
    // The account read returns an old order only while it is still open.
    const listed =
      status === "Backorder" &&
      /SalesOrderStatus eq [\w.]+SalesStatus'Backorder'/.test(filter);
    return Response.json({
      value:
        byNumber || listed
          ? [
              {
                dataAreaId: "ddc",
                SalesOrderNumber: "SSO-OLD",
                OrderingCustomerAccountNumber: "C1",
                SalesOrderStatus: status,
                OrderCreationDateTime: "2026-01-02T00:00:00Z",
              },
            ]
          : [],
    });
  });
  const sync = () =>
    syncSalesOrders(db, "fixture", new AbortController().signal);
  const mirrored = () =>
    db
      .prepare("SELECT status FROM crm_erp_sales_orders WHERE so='SSO-OLD'")
      .first("status");
  await sync();
  assert.equal(await mirrored(), "Backorder");
  status = "Invoiced";
  await sync();
  assert.equal(await mirrored(), "Invoiced");
  reads.length = 0;
  await sync();
  assert.ok(reads.every((filter) => !filter.includes("SSO-OLD")));
});

test("the register keeps the header delivery address and leaves a missing street empty", async (t) => {
  const { db, request } = await fixture(t);
  await db
    .prepare("UPDATE crm_collections SET body=? WHERE name='companies'")
    .bind(
      JSON.stringify([
        {
          id: 21,
          custom_fields: {
            d365_master: {
              environment: "production",
              company: "ddc",
              customer_account: "C1",
            },
          },
        },
      ]),
    )
    .run();
  const header = (so, more) => ({
    dataAreaId: "ddc",
    SalesOrderNumber: so,
    OrderingCustomerAccountNumber: "C1",
    SalesOrderStatus: "Backorder",
    OrderCreationDateTime: new Date().toISOString(),
    ...more,
  });
  t.mock.method(globalThis, "fetch", async (url) => {
    assert.ok(
      url.searchParams.get("$select").includes("DeliveryAddressStreet"),
    );
    return Response.json({
      value: [
        header("SSO-1", {
          DeliveryAddressName: "Mill gate",
          DeliveryAddressStreet: "1 Road",
          FormattedDelveryAddress: "1 Road\nKhon Kaen 40000",
        }),
        header("SSO-2", { DeliveryAddressName: "Name only" }),
      ],
    });
  });
  await syncSalesOrders(db, "fixture", new AbortController().signal);
  const rows = (
    await request("admin", "GET", "/api/crm/fulfillment/erp-orders", null, 200)
  ).rows;
  assert.deepEqual(
    rows.map((r) => [r.so, r.delivery_name, r.delivery_address]).sort(),
    [
      ["SSO-1", "Mill gate", "1 Road Khon Kaen 40000"],
      ["SSO-2", "Name only", null],
    ],
  );
});
