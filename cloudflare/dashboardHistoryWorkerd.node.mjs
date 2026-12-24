import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
import { fixture } from "./workerdFixture.mjs";

const url = "/api/crm/dashboard-history";
const writer = (db) => (name, rows) =>
  db
    .prepare(
      "INSERT INTO crm_collections(name,body,updated_at) VALUES(?,?,0) ON CONFLICT(name) DO UPDATE SET body=excluded.body",
    )
    .bind(name, JSON.stringify(rows))
    .run();

test("live LINE orders expose only chart fields and preserve the separate historical series", async (t) => {
  const { db, request } = await fixture(t);
  const write = writer(db);
  const load = (name) => request(name, "GET", url, null, 200);
  await write("companies", [
    { id: 21, name: "Customer A", sales_id: 1_000_001 },
    { id: 22, name: "Customer B", sales_id: 1_000_002 },
  ]);
  await write("product_hierarchy_nodes", [{ id: 9, level: "family" }]);
  await write("products", [
    { id: "p1", part_number: "P1", node_id: 9 },
    { id: "p2", part_number: "P2", node_id: 9 },
    { id: "p3", part_number: "p2", node_id: 9 },
  ]);
  const before = await load("admin");
  assert.deepEqual(before.lineOrders, []);
  const lines = [
    { id: "a", partNumber: "p1", unit: "pcs", orderedQty: 8 },
    { id: "b", partNumber: "P2", unit: "set", orderedQty: 9 },
    { id: "c", partNumber: "P1 free text", unit: "pcs", orderedQty: 3 },
  ];
  for (const [orderNo, ownerId, companyId] of [
    ["line-1", 1, "21"],
    ["LINE-2", 1, "22"],
    ["LINE-3", 2, "21"],
    ["LINE-4", 2, "22"],
    ["LINE-5", 1, "missing"],
    ["OTHER-LINE-6", 1, "21"],
  ]) {
    await db
      .prepare(
        `INSERT INTO crm_fulfillment_orders
        (id,order_no_key,owner_id,revision,body,updated_at,updated_by,mutation_id)
        VALUES(?,?,?,1,?,'2026-12-10T01:00:00Z','seller',?)`,
      )
      .bind(
        orderNo,
        orderNo.toUpperCase(),
        ownerId,
        JSON.stringify({
          orderNo,
          companyId,
          stage: "on_hold",
          orderDate: "2026-12-07",
          notes: "Private note",
          shipments: [{ trackingNo: "Private tracking" }],
          lines: lines.map((line) => ({
            ...line,
            allocatedQty: 1,
            onHandQty: 2,
          })),
        }),
        randomUUID(),
      )
      .run();
  }
  const admin = await load("admin");
  assert.deepEqual(admin.lineOrders[0], {
    id: "line-1",
    orderNo: "line-1",
    companyId: "21",
    customerName: "Customer A",
    orderDate: "2026-12-07",
    stage: "on_hold",
    lines: lines.map((line, i) => ({
      ...line,
      productFamilyId: i === 0 ? "9" : null,
    })),
  });
  assert.equal(admin.lineOrders.length, 4);
  assert.deepEqual(admin.rows, before.rows);
  assert.deepEqual(admin.summary, before.summary);
  assert.deepEqual(admin.coverage, before.coverage);
  await db
    .prepare(
      "UPDATE crm_fulfillment_orders SET revision=2,body=json_set(body,'$.lines[0].orderedQty',11) WHERE id='line-1'",
    )
    .run();

  const grant = (scopes) =>
    write(
      "role_permissions",
      Object.entries({
        reports: "all",
        customers: "all",
        erp_documents: "all",
        ...scopes,
      }).map(([resource, scope]) => ({
        resource,
        scope,
        role_key: "sales_rep",
        action: "read",
      })),
    );
  const orderIds = async () =>
    (await load("seller")).lineOrders.map((order) => order.id);
  await grant({});
  assert.equal((await load("seller")).lineOrders, null);
  await grant({ sales_orders: "own" });
  // Sales must also own the customer even with a broad customer grant.
  assert.deepEqual(await orderIds(), ["line-1"]);
  await grant({ sales_orders: "all", customers: "own" });
  assert.deepEqual(await orderIds(), ["line-1", "LINE-3"]);
  await grant({ sales_orders: "all", reports: "own" });
  assert.deepEqual(await orderIds(), ["line-1"]);
  const seller = await load("seller");
  assert.equal(seller.lineOrders[0].lines[0].orderedQty, 11);
  assert.equal(seller.lineOrders[0].lines[0].productFamilyId, null);
  await write("role_field_permissions", [
    { role_key: "sales_rep", resource: "sales_orders", access_level: "masked" },
  ]);
  assert.equal((await load("seller")).lineOrders, null);
  await write("role_field_permissions", [
    { role_key: "sales_rep", resource: "reports", access_level: "hidden" },
  ]);
  await request("seller", "GET", url, null, 403);
});
