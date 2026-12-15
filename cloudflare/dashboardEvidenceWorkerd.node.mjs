import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
import { fixture } from "./workerdFixture.mjs";

test("field demand preserves source units and undated requirements and only returns readable evidence", async (t) => {
  const { db, request } = await fixture(t);
  const endpoint = "/api/crm/dashboard-evidence";
  const put = (key, rows) =>
    db
      .prepare(
        "INSERT INTO crm_collections(name,body,updated_at) VALUES(?,?,1717200000) ON CONFLICT(name) DO UPDATE SET body=excluded.body,updated_at=excluded.updated_at",
      )
      .bind(key, JSON.stringify(rows))
      .run();
  await put("companies", [
    { id: 21, sales_id: 1000001 },
    { id: 22, sales_id: 1000002 },
  ]);
  await put("products", [
    { id: 31, part_number: "MAT-1", name: "Cutter", node_id: 42 },
  ]);
  await put("product_hierarchy_nodes", [
    { id: 41, level: "family", name_en: "Base cutter blades" },
    { id: 42, level: "series", parent_id: 41 },
  ]);
  await put("customer_requirements", [
    {
      id: 51,
      company_id: 21,
      product_family: "Basecutter Blade",
      seasonal_usage_raw: "120/season",
    },
    { id: 52, company_id: 22, product_family: "Unclassified request" },
    { id: 53, company_id: 99, product_family: "No readable customer" },
  ]);
  await put("master_options", [
    { id: 25, category: "activity_type", code: "onsite_visit" },
    { id: 26, category: "activity_type", code: "phone_call" },
  ]);
  await put("activities", [
    {
      id: 61,
      company_id: 21,
      sales_id: 1000001,
      start_at: "2026-11-29T18:00:00Z",
      activity_type_id: 25,
      status: "completed",
    },
    {
      id: 62,
      company_id: 22,
      sales_id: 1000002,
      start_at: "2026-12-01",
      activity_type_id: 25,
      status: "completed",
    },
    {
      id: 63,
      company_id: 21,
      sales_id: 1000001,
      start_at: "2026-12-01",
      activity_type_id: 26,
      status: "completed",
    },
    {
      id: 64,
      company_id: 21,
      sales_id: 1000001,
      start_at: "2026-12-01",
      activity_type_id: 25,
      status: "scheduled",
    },
  ]);
  await put("activity_products", [
    { id: 71, activity_id: 61, product_id: 31, quantity: 2, uom: "pcs" },
    { id: 72, activity_id: 61, product_id: 98, quantity: "1.0", uom: "BOX" },
    {
      id: 73,
      activity_id: 62,
      custom_part_name: "Customer tool",
      quantity: 0,
      uom: null,
    },
    { id: 74, activity_id: 63, product_id: 31, quantity: 20, uom: "pcs" },
    { id: 75, activity_id: 64, product_id: 31, quantity: 20, uom: "pcs" },
    { id: 76, activity_id: 99, product_id: 31, quantity: 20, uom: "pcs" },
  ]);
  const get = async (actor) =>
    (await request(actor, "GET", endpoint, null, 200)).productDemand;
  const result = await get("admin");
  assert.deepEqual(
    result.requirements.map((r) => [r.id, r.family, r.familyId, r.ownerId]),
    [
      ["51", "Basecutter Blade", "41", "1000001"],
      ["52", "Unclassified request", null, "1000002"],
    ],
  );
  assert.ok(
    !result.requirements.some(
      (r) => Object.hasOwn(r, "date") || Object.hasOwn(r, "seasonal_usage_raw"),
    ),
  );
  assert.deepEqual(
    result.visitParts.map((r) => [
      r.id,
      r.date,
      r.match,
      r.quantity,
      r.uom,
      r.familyId,
    ]),
    [
      ["71", "2026-11-30", "catalog", 2, "pcs", "41"],
      ["72", "2026-11-30", "unmatched", 1, "BOX", null],
      ["73", "2026-12-01", "custom", 0, null, null],
    ],
  );
  assert.equal(result.visitParts[0].partNumber, "MAT-1");
  assert.equal(result.visitParts[2].label, "Customer tool");
  await put(
    "role_permissions",
    ["customers", "activities", "products"].map((resource) => ({
      role_key: "sales_rep",
      resource,
      action: "read",
      scope: "own",
    })),
  );
  const scoped = await get("seller");
  assert.deepEqual(
    scoped.requirements.map((r) => r.id),
    ["51"],
  );
  assert.deepEqual(
    scoped.visitParts.map((r) => [
      r.id,
      r.match,
      r.label,
      r.partNumber,
      r.familyId,
    ]),
    [
      ["71", "unavailable", null, null, null],
      ["72", "unavailable", null, null, null],
    ],
  );
  await put("role_field_permissions", [
    {
      role_key: "sales_rep",
      resource: "customers",
      field_name: "product_family",
      access_level: "hidden",
    },
  ]);
  const masked = await get("seller");
  assert.equal(masked.requirements, null);
  assert.equal(masked.visitParts, null);
  assert.equal(masked.requirementsUpdatedAt, null);
});

test("dashboard evidence counts real links, unknown coverage and actor-scoped operational outcomes", async (t) => {
  const { db, request } = await fixture(t);
  const endpoint = "/api/crm/dashboard-evidence";
  const metrics = (data) =>
    Object.fromEntries(
      data.metrics.map((m) => [m.key, [m.value, m.denominator]]),
    );
  const sources = (data) =>
    Object.fromEntries(data.sources.map((s) => [s.key, s]));
  const write = (name, rows) =>
    db
      .prepare(
        "INSERT INTO crm_collections(name,body,updated_at) VALUES(?,?,?) ON CONFLICT(name) DO UPDATE SET body=excluded.body, updated_at=excluded.updated_at",
      )
      .bind(name, JSON.stringify(rows), 1717200000)
      .run();
  await request(null, "GET", endpoint, null, 401);
  await request("admin", "POST", endpoint, {}, 405);
  await write("companies", [
    { id: 21, sales_id: 1000001, customer_group_id: 2 },
    { id: 22, sales_id: 1000002 },
  ]);
  await write("master_options", [
    { id: 2, category: "customer_group", code: "dealer" },
    { id: 7, category: "activity_type", code: "onsite_visit" },
  ]);
  await write("customer_requirements", [
    { id: 1, company_id: 21 },
    { id: 2, company_id: 22 },
    { id: 3, company_id: 99 },
  ]);
  await write("activities", [
    {
      id: 1,
      activity_type_id: 7,
      company_id: 21,
      start_at: "2024-06-01",
      status: "completed",
      sales_id: 1000001,
    },
  ]);
  await write("action_items", [
    { id: 1, company_id: 21, status: "open", due_date: "2024-01-01" },
    { id: 2, company_id: null, status: "done", due_date: "2024-01-01" },
  ]);
  await write("products", [{ id: 5 }]);
  await write("product_specifications", [
    { id: 1, product_id: 5, value: "16T" },
    { id: 2, product_id: 6, value: "15T" },
  ]);
  await write("document_references", [
    { id: 1, entity_type: "companies", entity_id: 21, external_url: "/docs/a" },
    { id: 2, entity_type: "companies", entity_id: 22, external_url: "/docs/a" },
    { id: 3, entity_type: "products", entity_id: 5, external_url: "/docs/b" },
    { id: 4, entity_type: "products", entity_id: 100, external_url: "/docs/b" },
  ]);
  await write("rfqs", []);
  const blank = await request("admin", "GET", endpoint, null, 200);
  assert.equal(sources(blank).quotations.count, null);
  assert.equal(sources(blank).rfqs.count, 0);
  assert.deepEqual(metrics(blank).averageLeadDays, [null, 0]);
  assert.deepEqual(metrics(blank).stockObserved, [0, 0]);
  const makeOrder = async (name, ownerId, completed) => {
    const id = randomUUID();
    const data = {
      orderNo: name,
      companyId: "21",
      orderDate: "2024-06-01",
      promisedDate: "2024-06-10",
      etaDate: completed ? null : "2024-06-28",
      notes: "",
      prNumber: "",
      prStatus: "unassessed",
      stage: completed ? "open" : "on_hold",
      lines: [
        {
          id: "part",
          partNumber: "P",
          unit: "pcs",
          orderedQty: 4,
          allocatedQty: completed ? 4 : 2,
          onHandQty: completed ? 4 : null,
          stockAsOf: "2024-06-01",
        },
      ],
      shipments: [
        {
          id: "s1",
          lineId: "part",
          reference: "DN",
          quantity: completed ? 4 : 1,
          shippedDate: "2024-06-02",
          receivedDate: completed ? "2024-06-04" : null,
        },
      ],
    };
    const { record } = await request(
      ownerId,
      "POST",
      "/api/crm/fulfillment",
      { id, data },
      201,
    );
    return record;
  };
  await makeOrder("SO-1", "seller", true);
  await makeOrder("SO-2", "other", false);
  const data = await request("admin", "GET", endpoint, null, 200),
    k = metrics(data);
  assert.deepEqual(k.requirementsLinked, [2, 3]);
  assert.deepEqual(k.companiesGrouped, [1, 2]);
  assert.deepEqual(k.companiesWithOwner, [2, 2]);
  assert.deepEqual(k.visitsDated, [1, 1]);
  assert.deepEqual(k.actionsOverdue, [1, 1]);
  assert.deepEqual(k.specificationsLinked, [1, 2]);
  assert.deepEqual(k.distinctDocumentLinks, [2, 4]);
  assert.deepEqual(k.documentsLinkedToRecords, [3, 4]);
  assert.deepEqual(
    data.metrics.find((m) => m.key === "documentsLinkedToRecords").reviewIds,
    ["4"],
  );
  assert.deepEqual(
    data.metrics.find((m) => m.key === "specificationsLinked").reviewIds,
    ["2"],
  );
  assert.deepEqual(k.stockObserved, [1, 2]);
  assert.deepEqual(k.allocationKnown, [2, 2]);
  assert.deepEqual(k.stockShortLines, [1, 2]);
  assert.deepEqual(k.delivered, [1, 2]);
  assert.deepEqual(k.averageLeadDays, [3, 1]);
  assert.deepEqual(k.ordersOverdue, [1, 1]);
  assert.deepEqual(k.prAssessed, [0, 2]);
  assert.deepEqual(k.dispatched, [2, 2]);
  assert.deepEqual(k.ordersInTransit, [1, 2]);
  assert.equal(sources(data).companies.updatedAt, "2024-06-01T00:00:00.000Z");
  await write(
    "role_permissions",
    ["customers", "sales_orders", "activities"].map((resource) => ({
      role_key: "sales_rep",
      resource,
      action: "read",
      scope: "own",
    })),
  );
  const scoped = await request("seller", "GET", endpoint, null, 200),
    slim = metrics(scoped),
    src = sources(scoped);
  assert.equal(src.companies.count, 1);
  assert.equal(src.companies.updatedAt, null);
  assert.equal(src.customer_requirements.count, 1);
  assert.equal(src.document_references.count, 1);
  assert.equal(src.document_references.scope, "linked");
  assert.equal(
    scoped.metrics.find((m) => m.key === "documentsLinkedToRecords").reviewIds,
    undefined,
  );
  assert.equal(src.fulfillment.scope, "own");
  assert.deepEqual(slim.averageLeadDays, [3, 1]);
  assert.deepEqual(slim.ordersOverdue, [0, 0]);
  assert.ok(!src.products && !src.contacts && !src.rfqs);
  assert.ok(!slim.productsWithSpecs && !slim.customersWithContacts);
  await write("role_field_permissions", [
    {
      role_key: "sales_rep",
      resource: "sales_orders",
      field_name: "stage",
      access_level: "hidden",
    },
  ]);
  const masked = await request("seller", "GET", endpoint, null, 200);
  assert.deepEqual(metrics(masked).ordersOnHold, [null, null]);
  await request("viewer", "GET", endpoint, null, 403);
});
