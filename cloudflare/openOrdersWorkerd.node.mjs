import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
import { fixture } from "./workerdFixture.mjs";

const url = "/api/crm/dashboard-history";
const company = (id, account, owner) => ({
  id,
  sales_id: owner,
  name: "Customer " + id,
  custom_fields: {
    d365_master: {
      company: "ddc",
      environment: "production",
      customer_account: account,
    },
  },
});
const line = (SourceKey, CustAccount, SalesId, changes = {}) => ({
  SysDataAreaId: "ddc",
  SourceKey,
  CustAccount,
  SalesId,
  LineNum: 1,
  ItemId: "PART-1",
  Name: "Blade",
  SalesQty: "10",
  RemainSalesPhysical: "4",
  SalesUnit: "EA",
  LineAmount: "1000",
  CurrencyCode: "THB",
  ShippingDateRequested: "2026-01-05T12:00:00Z",
  ...changes,
});
const stock = [
  line(1, "A", "SSO1"),
  line(2, "A", "SSO1", {
    LineNum: 2,
    LineAmount: "0",
    ShippingDateRequested: "2099-01-20T12:00:00Z",
  }),
  line(3, "A", "SSO2", { RemainSalesPhysical: "0" }),
  line(4, "B", "SSO3", { SalesQty: "3", RemainSalesPhysical: "1" }),
  line(5, "B", "SSO4", { CurrencyCode: "USD", SalesUnit: "SET" }),
];

async function setup(t) {
  const reads = [];
  const state = { failure: "", billingFails: false };
  const { db, request } = await fixture(
    t,
    {
      ERP_READ_ENABLED: true,
      ERP_TENANT_ID: "b9313e4a-150a-4e58-80cc-70b179e603f5",
      ERP_CLIENT_ID: randomUUID(),
      ERP_CLIENT_SECRET: randomUUID(),
    },
    async (req) => {
      const u = new URL(req.url);
      if (u.hostname === "login.microsoftonline.com")
        return Response.json({
          access_token: randomUUID(),
          expires_in: 3600,
          token_type: "Bearer",
        });
      assert.equal(req.method, "GET");
      if (!u.pathname.endsWith("/SalesLineCDREntities"))
        return state.billingFails
          ? new Response(null, { status: 403 })
          : Response.json({ "@odata.count": 0, value: [] });
      const filter = u.searchParams.get("$filter");
      reads.push(filter);
      if (state.failure === "denied")
        return new Response(null, { status: 403 });
      const all = stock.filter((row) =>
        filter.includes("CustAccount eq '" + row.CustAccount + "'"),
      );
      const skip = Number(u.searchParams.get("$skip") || 0);
      // Two rows a page proves that every page is read.
      const value = all.slice(skip, skip + 2).map((row) => ({ ...row }));
      if (state.failure === "short" && skip > 0) value.length = 0;
      if (state.failure === "other-account") value[0].CustAccount = "Z";
      if (state.failure === "no-date") value[0].ShippingDateRequested = "";
      return Response.json({ "@odata.count": all.length, value });
    },
  );
  const write = (name, rows) =>
    db
      .prepare(
        "INSERT INTO crm_collections(name,body,updated_at) VALUES(?,?,0) ON CONFLICT(name) DO UPDATE SET body=excluded.body",
      )
      .bind(name, JSON.stringify(rows))
      .run();
  await write("companies", [
    company(21, "A", 1000001),
    company(22, "B", 1000002),
  ]);
  await write("product_hierarchy_nodes", [{ id: 9, level: "family" }]);
  await write("products", [{ id: 5, part_number: "part-1", node_id: 9 }]);
  await write(
    "role_permissions",
    ["reports", "customers", "sales_orders", "products"].map((resource) => ({
      role_key: "sales_rep",
      resource,
      scope: "all",
      action: "read",
    })),
  );
  return {
    db,
    write,
    reads,
    state,
    request,
    load: (who, path = url) => request(who, "GET", path, null, 200),
  };
}
const open = (data) => data.rows.filter((row) => row.kind === "open_order");

test("open orders use the remaining quantity and order price across every page", async (t) => {
  const { load } = await setup(t);
  const data = await load("admin");
  assert.equal(data.openOrders.status, "live");
  assert.ok(Date.parse(data.openOrders.fetchedAt));
  assert.deepEqual(
    open(data).map((r) => [r.orderNo, r.sourceRow, r.openQty, r.valuation]),
    [
      ["SSO1", 1, 4, "order_price"],
      ["SSO3", 1, 1, "order_price"],
      ["SSO4", 1, 4, "unpriced"],
      ["SSO1", 2, 4, "unpriced"],
    ],
  );
  assert.deepEqual(
    open(data).map((r) => r.valueExVat),
    [400, 333.33, 0, 0],
  );
  assert.ok(open(data).every((r) => r.productFamilyId === "9"));
  assert.equal(data.summary.openOrderCount, 3);
  assert.equal(data.summary.openLineCount, 4);
  assert.equal(data.summary.openValue, 733.33);
  assert.equal(data.summary.openUnpricedLineCount, 2);
  assert.deepEqual(data.summary.openQtyByUnit, { EA: 9, SET: 4 });
  assert.deepEqual(data.coverage.orders, {
    from: "2026-01-05",
    to: "2099-01-20",
  });
});

test("sales and View As read only their own accounts, and an ownership conflict blocks the account", async (t) => {
  const { load, reads, write, request } = await setup(t);
  const seller = await load("seller", url + "?account=B");
  assert.equal(seller.access.orders, "own");
  assert.ok(open(seller).every((row) => row.linkedCompanyId === "21"));
  assert.equal(seller.summary.openValue, 400);
  assert.ok(reads.length > 0 && reads.every((q) => !q.includes("'B'")));
  const preview = await load(
    "admin",
    "/api/view-as/user:1000001/crm/dashboard-history",
  );
  assert.deepEqual(preview.rows, seller.rows);
  await write("companies", [
    company(21, "A", 1000001),
    company(22, "A", 1000002),
  ]);
  const conflicted = await load("seller");
  assert.equal(conflicted.openOrders.status, "unlinked");
  assert.deepEqual(open(conflicted), []);
  await write("role_field_permissions", [
    { role_key: "sales_rep", resource: "sales_orders", access_level: "masked" },
  ]);
  await request("seller", "GET", url, null, 403);
  await request(null, "GET", url, null, 401);
  await request("restricted", "GET", url, null, 403);
});

test("a failed or incomplete read reports open orders as unavailable and leaves billing alone", async (t) => {
  const { load, state } = await setup(t);
  for (const failure of ["denied", "short", "other-account", "no-date"]) {
    state.failure = failure;
    const data = await load("admin");
    assert.equal(data.openOrders.status, "unavailable", failure);
    assert.equal(data.openOrders.fetchedAt, null);
    assert.equal(data.coverage.orders, null);
    assert.deepEqual(open(data), []);
    assert.equal(data.billing.status, "live");
  }
  state.failure = "";
  state.billingFails = true;
  const data = await load("admin");
  assert.equal(data.billing.status, "unavailable");
  assert.equal(data.openOrders.status, "live");
  assert.equal(open(data).length, 4);
});

test("an open order links to the job that tracks it for the same customer only", async (t) => {
  const { load, db } = await setup(t);
  const id = randomUUID();
  await db
    .prepare(
      `INSERT INTO crm_fulfillment_orders
      (id,order_no_key,owner_id,revision,body,updated_at,updated_by,mutation_id)
      VALUES(?,'SSO1',1,1,?,'2026-12-10T01:00:00Z','seller',?)`,
    )
    .bind(id, JSON.stringify({ companyId: "21" }), randomUUID())
    .run();
  const linked = open(await load("seller"));
  assert.ok(linked.length > 0 && linked.every((r) => r.trackingId === id));
  await db
    .prepare("UPDATE crm_fulfillment_orders SET body=? WHERE id=?")
    .bind(JSON.stringify({ companyId: "22" }), id)
    .run();
  assert.ok(open(await load("seller")).every((r) => r.trackingId === null));
});
