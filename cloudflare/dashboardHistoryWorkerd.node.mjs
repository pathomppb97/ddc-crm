import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
import { fixture } from "./workerdFixture.mjs";

const url = "/api/crm/dashboard-history";
const read = async (name) =>
  JSON.parse(
    await readFile(new URL("../src/ddc/data/" + name, import.meta.url), "utf8"),
  );
const source = await read("salesEvidence.json");
const masters = (await read("agriculture2027.json")).tables.companies;
const writer = (db) => (name, rows) =>
  db
    .prepare(
      "INSERT INTO crm_collections(name,body,updated_at) VALUES(?,?,0) ON CONFLICT(name) DO UPDATE SET body=excluded.body",
    )
    .bind(name, JSON.stringify(rows))
    .run();

test("archived SOs retain ownership and field policy without substituting file invoices", async (t) => {
  const { db, request } = await fixture(t);
  const write = writer(db);
  const grants = (role_key, scope) =>
    ["reports", "customers", "sales_orders", "erp_documents"].map(
      (resource) => ({ role_key, scope, resource, action: "read" }),
    );
  await write("role_permissions", [
    ...grants("sales_rep", "all").map((permission) =>
      permission.resource === "customers"
        ? { ...permission, scope: "own" }
        : permission,
    ),
    ...grants("system_admin", "all"),
    {
      role_key: "sales_rep",
      resource: "sales_orders",
      action: "create",
      scope: "own",
    },
  ]);
  const codesByCompany = new Map();
  for (const row of source.rows) {
    if (!codesByCompany.has(row.companyId))
      codesByCompany.set(row.companyId, new Set());
    codesByCompany.get(row.companyId).add(row.customerCode);
  }
  const [aliasId] = [...codesByCompany].find(([, codes]) => codes.size === 2);
  const assigned = source.rows.filter(
    (row) => row.companyId === aliasId && row.kind === "open_order",
  );
  const sample = assigned.find((row) => row.kind === "open_order");
  assert.ok(sample);
  await write("product_hierarchy_nodes", [
    { id: 9, level: "family" },
    { id: 90, level: "category", parent_id: 9 },
  ]);
  await write("products", [
    { id: sample.productId, part_number: sample.partNumber, node_id: 90 },
  ]);
  await write(
    "companies",
    masters.map((company) => ({
      ...company,
      sales_id: String(company.id) === aliasId ? 1_000_001 : null,
    })),
  );
  await request(null, "GET", url, null, 401);
  await request("admin", "POST", url, {}, 405);
  await request("restricted", "GET", url, null, 403);

  const management = await request("reviewer", "GET", url, null, 200);
  assert.equal(management.rows.length, 38);
  assert.equal(management.summary.openOrderCount, 19);
  assert.equal(management.summary.openLineCount, 38);
  assert.equal(management.closedOrders.length, 9);
  assert.equal(new Set(management.closedOrders.map((r) => r.orderNo)).size, 6);
  assert.ok(
    management.rows.every(
      (r) => r.kind !== "open_order" || r.date >= "2026-12-01",
    ),
  );
  assert.equal(management.summary.invoiceCount, 0);
  assert.equal(management.summary.creditNoteCount, 0);
  assert.equal(management.billing.status, "unlinked");
  assert.ok(management.rows.every((row) => row.kind === "open_order"));
  assert.deepEqual(management.summary.openQtyByUnit, { pcs: 38_212 });
  assert.equal(management.asOf, "2026-11-26");
  assert.equal(management.coverage.invoices, null);
  assert.equal(
    management.rows.find((row) => row.id === sample.id).productFamilyId,
    null,
  );
  const admin = await request("admin", "GET", url, null, 200);
  assert.equal(
    admin.rows.find((row) => row.id === sample.id).productFamilyId,
    "9",
  );
  await write("products", [
    { id: sample.productId, part_number: "Changed part identity", node_id: 90 },
  ]);
  const changed = await request("admin", "GET", url, null, 200);
  assert.equal(
    changed.rows.find((row) => row.id === sample.id).productFamilyId,
    null,
  );
  assert.equal(management.catalog.files.length, 45);
  assert.ok(management.catalog.gaps.some((gap) => gap.id === "GAP-05"));
  assert.equal(
    management.rows.filter((row) => row.sourceId === "INT-03").length,
    37,
  );
  assert.equal(
    management.rows.filter((row) => row.corroboratingBladesRow !== null).length,
    28,
  );
  assert.ok(
    management.rows.every(
      (row) => row.linkedCompanyId === row.companyId && row.sourceRow >= 2,
    ),
  );

  const seller = await request("seller", "GET", url, null, 200);
  assert.equal(seller.catalog, null);
  assert.equal(seller.access.orders, "own");
  assert.equal(seller.access.invoices, "own");
  assert.equal(seller.access.canCreate, true);
  assert.equal(seller.rows.length, assigned.length);
  assert.equal(new Set(seller.rows.map((row) => row.customerCode)).size, 2);
  assert.ok(seller.rows.every((row) => row.linkedCompanyId === aliasId));
  const unassigned = await request("other", "GET", url, null, 200);
  assert.deepEqual(unassigned.closedOrders, []);
  assert.equal(unassigned.rows.length, 0);
  assert.equal(unassigned.summary.openLineCount, 0);
  assert.deepEqual(unassigned.summary.periods, []);

  const trackingId = randomUUID();
  await db
    .prepare(
      `INSERT INTO crm_fulfillment_orders
    (id,order_no_key,owner_id,revision,body,updated_at,updated_by,mutation_id)
    VALUES(?,?,1,1,?,'2026-12-10T01:00:00Z','seller',?)`,
    )
    .bind(
      trackingId,
      sample.orderNo.toUpperCase(),
      JSON.stringify({ companyId: aliasId }),
      randomUUID(),
    )
    .run();
  const links = await request("seller", "GET", url, null, 200);
  assert.deepEqual(links.lineOrders, []);
  assert.ok(
    links.rows.some(
      (row) => row.orderNo === sample.orderNo && row.trackingId === trackingId,
    ),
  );
  await db
    .prepare("UPDATE crm_fulfillment_orders SET body=? WHERE id=?")
    .bind(JSON.stringify({ companyId: "different" }), trackingId)
    .run();
  assert.ok(
    (await request("seller", "GET", url, null, 200)).rows.every(
      (row) => row.trackingId === null,
    ),
  );

  await write("role_field_permissions", [
    {
      role_key: "sales_rep",
      resource: "erp_documents",
      access_level: "masked",
    },
  ]);
  const restricted = await request("seller", "GET", url, null, 200);
  assert.equal(restricted.access.invoices, null);
  assert.equal(restricted.coverage.invoices, null);
  assert.equal(restricted.summary.invoiceCount, 0);
  assert.ok(
    restricted.rows.length > 0 &&
      restricted.rows.every((row) => row.kind === "open_order"),
  );
  await write("role_field_permissions", [
    { role_key: "sales_rep", resource: "customers", access_level: "hidden" },
  ]);
  await request("seller", "GET", url, null, 403);

  await write("companies", []);
  const archiveOnly = await request("admin", "GET", url, null, 200);
  assert.equal(archiveOnly.rows.length, 38);
  assert.ok(
    archiveOnly.rows.every(
      (row) => row.linkedCompanyId === null && row.trackingId === null,
    ),
  );
});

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
