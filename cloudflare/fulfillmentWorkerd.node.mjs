import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
import { fixture } from "./workerdFixture.mjs";

const base = "/api/crm/fulfillment";

test("workerd enforces order ownership, independent PR decisions, optimistic revision and delivery history", async (t) => {
  const { db, request } = await fixture(t);
  for (const [role, code] of [
    [null, 401],
    ["restricted", 403],
    ["viewer", 200],
  ]) {
    assert.equal(await request(role, "HEAD", base, null, code), undefined);
    await request(role, "GET", base, null, code);
  }
  const id = randomUUID();
  const path = base + "/" + id;
  const details = {
    orderNo: "SO-900",
    companyId: "21",
    orderDate: "2024-06-01",
    promisedDate: "2024-06-15",
    etaDate: "2024-06-16",
    stage: "in_progress",
    notes: "",
    prNumber: "PR-100",
    poNumber: "",
    prStatus: "draft",
    lines: [
      {
        id: "part",
        partNumber: "P1",
        unit: "pcs",
        orderedQty: 4,
        prQty: 2,
        allocatedQty: null,
        onHandQty: null,
        stockAsOf: null,
      },
    ],
    shipments: [],
  };
  const create = (name, data, code, orderId = id) =>
    request(name, "POST", base, { id: orderId, data }, code);
  const edit = (name, expectedRevision, data, code) =>
    request(name, "PUT", path, { expectedRevision, data }, code);
  const decide = (name, expectedRevision, decision, reason, code) =>
    request(
      name,
      "POST",
      path + "/decision",
      { expectedRevision, decision, reason },
      code,
    );
  await create("viewer", details, 403);
  await create("seller", { ...details, companyId: "absent" }, 400);
  await create("seller", { ...details, prStatus: "approved" }, 400);
  const customerOrder = {
    contact: "Test buyer",
    deliveryRequest: "Early next month",
    requirements: "Custom marking",
    nextStep: "Confirm artwork",
    customerPoNumber: "CUSTOMER-14",
    salesOrderNo: "SO-900",
  };
  const { record: saved } = await create(
    "seller",
    { ...details, customerOrder },
    201,
  );
  assert.deepEqual(saved.data.customerOrder, customerOrder);
  assert.equal(saved.revision, 1);
  assert.equal(saved.canEdit, true);
  assert.equal(saved.ownerId, 1);
  await create("seller", details, 409);
  assert.equal(
    (
      await create(
        "seller",
        { ...details, orderNo: "so-900" },
        409,
        randomUUID(),
      )
    ).code,
    "duplicate_order",
  );
  await edit("other", 1, details, 403);
  assert.equal(
    (await request("other", "GET", base, null, 200)).records[0].canEdit,
    false,
  );
  await edit("seller", 1, { ...details, prStatus: "approved" }, 403);
  let { record } = await edit(
    "seller",
    1,
    { ...details, prStatus: "submitted" },
    200,
  );
  assert.equal(record.submittedBy, 1);
  assert.deepEqual(record.data.customerOrder, customerOrder);
  await decide("seller", 2, "approved", "", 403);
  await decide("manager", 2, "approved", "", 403);
  await decide("reviewer", 2, "rejected", "", 400);
  await edit("manager", 2, { ...record.data, prNumber: "Changed" }, 400);
  ({ record } = await decide(
    "reviewer",
    2,
    "rejected",
    "Revise quantities",
    200,
  ));
  ({ record } = await edit(
    "seller",
    3,
    { ...record.data, prStatus: "draft" },
    200,
  ));
  ({ record } = await edit(
    "reviewer",
    4,
    { ...record.data, prStatus: "submitted" },
    200,
  ));
  await decide("reviewer", 5, "approved", "", 403);
  assert.equal(
    (await request("admin", "GET", path, null, 200)).record.canApprove,
    true,
  );
  ({ record } = await decide(
    "admin",
    5,
    "approved",
    "Reviewed revised request",
    200,
  ));
  await edit(
    "manager",
    6,
    { ...record.data, lines: [{ ...record.data.lines[0], orderedQty: 9 }] },
    400,
  );
  ({ record } = await edit(
    "seller",
    6,
    { ...record.data, poNumber: "PO-17", prStatus: "ordered" },
    200,
  ));
  await edit("seller", 7, { ...record.data, poNumber: "PO-18" }, 400);
  const update = {
    ...record.data,
    prStatus: "received",
    lines: [
      {
        ...details.lines[0],
        allocatedQty: 4,
        onHandQty: 9,
        stockAsOf: "2024-06-10",
      },
    ],
    shipments: [
      {
        id: "first",
        lineId: "part",
        reference: "DN-1",
        quantity: 2,
        shippedDate: "2024-06-12",
        receivedDate: "2024-06-13",
      },
    ],
  };
  ({ record } = await edit("seller", 7, update, 200));
  assert.equal(record.data.shipments.length, 1);
  await edit("seller", 7, update, 409);
  // Two employees read the same revision and submit simultaneously.
  const current = record.revision;
  const edits = await Promise.all(
    ["First", "Second"].map((notes) =>
      edit("manager", current, { ...record.data, notes }, [200, 409]),
    ),
  );
  assert.deepEqual(edits.sort(), [200, 409]);
  const reread = (await request("viewer", "GET", path, null, 200)).record;
  assert.equal(reread.revision, 9);
  assert.ok(["First", "Second"].includes(reread.data.notes));
  const events = (await request("manager", "GET", path + "/history", null, 200))
    .events;
  assert.deepEqual(
    events.map((e) => e.revision),
    [9, 8, 7, 6, 5, 4, 3, 2, 1],
  );
  assert.equal(events.find((e) => e.action === "pr_approved").actor, "admin");
  assert.equal(
    events.find((e) => e.action === "pr_rejected").reason,
    "Revise quantities",
  );
  await request("viewer", "GET", "/api/crm/export", null, 403);
  const backup = await request("admin", "GET", "/api/crm/export", null, 200);
  assert.equal(backup.fulfillmentHistory.length, 9);
  assert.equal(backup.fulfillmentOrders[0].id, id);
  const audit = await db
    .prepare("SELECT COUNT(*) AS count FROM crm_audit_logs WHERE target=?")
    .bind("fulfillment/" + id)
    .first();
  assert.equal(audit.count, 9);
  const editedGrants = [
    {
      role_key: "sales_rep",
      resource: "sales_orders",
      action: "read",
      scope: "own",
    },
  ];
  await db
    .prepare("UPDATE crm_collections SET body=? WHERE name='role_permissions'")
    .bind(JSON.stringify(editedGrants))
    .run();
  const own = await request("seller", "GET", base, null, 200);
  assert.equal(own.records.length, 1);
  assert.deepEqual(own.permissions, { create: false });
  assert.equal(
    (await request("other", "GET", base, null, 200)).records.length,
    0,
  );
  await request("other", "GET", path + "/history", null, 404);
  await request("manager", "HEAD", base, null, 403);
  await db
    .prepare("UPDATE crm_accounts SET disabled=1 WHERE username='seller'")
    .run();
  await request("seller", "HEAD", base, null, 401);
});

test("workerd retains an unassessed PR until the team chooses its disposition", async (t) => {
  const { request } = await fixture(t);
  const id = randomUUID();
  const path = base + "/" + id;
  const order = {
    orderNo: "SO-901",
    companyId: "21",
    orderDate: "2024-06-01",
    promisedDate: null,
    stage: "open",
    notes: "",
    prNumber: "",
    prStatus: "unassessed",
    lines: [
      {
        id: "p",
        partNumber: "P1",
        unit: "pcs",
        orderedQty: 1,
        prQty: null,
        allocatedQty: null,
        onHandQty: null,
        stockAsOf: null,
      },
    ],
    shipments: [],
  };
  const { record: initial } = await request(
    "seller",
    "POST",
    base,
    { id, data: order },
    201,
  );
  assert.equal(initial.data.prStatus, "unassessed");
  assert.equal(initial.submittedBy, null);
  const revised = {
    ...initial.data,
    lines: [{ ...initial.data.lines[0], orderedQty: 5 }],
  };
  const edit = (expectedRevision, data, status) =>
    request("seller", "PUT", path, { expectedRevision, data }, status);
  await edit(1, revised, 200);
  const requestItems = {
    ...revised,
    lines: [{ ...revised.lines[0], prQty: 3 }],
    prNumber: "PR-101",
  };
  await edit(2, { ...requestItems, prStatus: "submitted" }, 400);
  const { record: draft } = await edit(
    2,
    { ...requestItems, prStatus: "draft" },
    200,
  );
  assert.equal(draft.submittedBy, null);
  const { record: submitted } = await edit(
    3,
    { ...draft.data, prStatus: "submitted" },
    200,
  );
  assert.equal(submitted.submittedBy, 1);
  const events = (await request("viewer", "GET", path + "/history", null, 200))
    .events;
  assert.deepEqual(
    events.map((event) => event.data.prStatus),
    ["submitted", "draft", "unassessed", "unassessed"],
  );
  const noPurchaseId = randomUUID();
  const noPurchase = { ...order, orderNo: "SO-902" };
  await request(
    "seller",
    "POST",
    base,
    { id: noPurchaseId, data: noPurchase },
    201,
  );
  const assessed = await request(
    "seller",
    "PUT",
    base + "/" + noPurchaseId,
    { expectedRevision: 1, data: { ...noPurchase, prStatus: "not_required" } },
    200,
  );
  assert.equal(assessed.record.data.prStatus, "not_required");
});
