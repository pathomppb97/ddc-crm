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
  assert.deepEqual(own.permissions, { create: false, requestOnly: true });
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

test("forecast draft, revision, permissions and SO conversion", async (t) => {
  const { request } = await fixture(t, { SO_SANDBOX_TOKEN: "fixture" });
  const path = base + "/forecasts",
    id = randomUUID();
  const data = {
    season: "2027",
    customer: "Farm",
    companyId: "",
    item: "",
    description: "Part",
    unit: "pcs",
    qty: 5000,
    invoice: "",
    delivery: "",
  };
  await request("viewer", "POST", path, { id, data, expectedRevision: 0 }, 403);
  await request("seller", "POST", path, { id, data, expectedRevision: 0 }, 200);
  await request("seller", "POST", path, { id, data, expectedRevision: 0 }, 409);
  Object.assign(data, { companyId: "21", item: "P1" });
  await request("seller", "POST", path, { id, data, expectedRevision: 1 }, 200);
  assert.equal(
    (await request("seller", "GET", path, null, 200)).plans[0].revision,
    2,
  );
  for (const orderNo of ["SO-A", "SO-B"]) {
    const order = {
      forecastId: id,
      forecastRevision: 2,
      companyId: "21",
      orderNo,
      customerOrder: { salesOrderNo: orderNo },
      orderDate: "2026-11-30",
      promisedDate: null,
      stage: "open",
      notes: "",
      prNumber: "",
      lines: [
        {
          id: "a",
          partNumber: "P1",
          unit: "pcs",
          orderedQty: 2000,
          onHandQty: null,
          allocatedQty: null,
          stockAsOf: null,
        },
      ],
      shipments: [],
    };
    await request(
      "seller",
      "POST",
      base,
      { id: randomUUID(), data: order },
      201,
    );
  }
  await request("seller", "POST", path, { id, data, expectedRevision: 2 }, 409);
});

test("Sales Engineer forecast -> Sales Admin Actual and receipt -> Sales Manager -> D365 Test", async (t) => {
  let header, line;
  const posts = [];
  const { request } = await fixture(
    t,
    { SO_TEST_CLIENT_ID: "fixture", SO_TEST_CLIENT_SECRET: "fixture" },
    async (req) => {
      const u = new URL(req.url);
      if (u.hostname === "login.microsoftonline.com")
        return Response.json({ access_token: "fixture" });
      assert.equal(u.hostname, "ddc-test.sandbox.operations.dynamics.com");
      const entity = u.pathname.split("/").pop();
      if (req.method === "POST") {
        posts.push(entity);
        const data = await req.json();
        if (entity === "SalesOrderHeadersV2")
          header = { ...data, SalesOrderNumber: "SSO-FIXTURE" };
        else line = data;
        return Response.json(header, { status: 201 });
      }
      return Response.json({
        value:
          entity === "ReleasedProductsV2"
            ? [{ ItemNumber: "P1", SalesUnitSymbol: "EA" }]
            : entity === "CustomersV3"
              ? [
                  {
                    CustomerAccount: "C1",
                    OnHoldStatus: "No",
                    InvoiceAccount: "C1",
                  },
                ]
              : entity === "CustomerPostalAddresses"
                ? [{ AddressLocationId: "L1", AddressStreet: "Farm" }]
                : [entity === "SalesOrderLines" ? line : header].filter(
                    Boolean,
                  ),
      });
    },
  );
  const id = randomUUID(),
    path = base + "/so-requests";
  const data = {
    season: "2027",
    customer: "Test customer",
    companyId: "21",
    item: "P1",
    description: "Part",
    unit: "EA",
    qty: 5000,
    invoice: "",
    delivery: "",
  };
  await request(
    "engineer",
    "POST",
    base + "/forecasts",
    { id, data, expectedRevision: 0 },
    200,
  );
  const body = {
    id: randomUUID(),
    forecastId: id,
    revision: 1,
    qty: 2000,
    receiptDate: "2099-01-15",
    confirmation: "Phone",
    delivery: "Farm",
    account: "C1",
    location: "L1",
    invoiceAccount: "C1",
    site: "S",
    warehouse: "W",
  };
  for (const role of ["viewer", "seller", "engineer", "manager"])
    await request(role, "POST", path, body, 403);
  await request("salesAdmin", "POST", path, { ...body, receiptDate: "" }, 400);
  await request(
    "salesAdmin",
    "POST",
    path,
    { ...body, receiptDate: "2026-02-30" },
    400,
  );
  await request("salesAdmin", "POST", path, body, 201);
  await request("salesAdmin", "POST", path, { ...body, id: randomUUID() }, 409);
  await request(
    "engineer",
    "POST",
    base + "/forecasts",
    { id, data, expectedRevision: 1 },
    409,
  );
  const [row] = (await request("manager", "GET", path, null, 200)).requests;
  assert.equal(row.status, "pending");
  assert.equal(row.erp_so, null);
  assert.equal(row.body.qty, 2000);
  const decision = { id: body.id, action: "approve", reason: "" };
  for (const role of ["seller", "salesAdmin", "reviewer"])
    await request(role, "POST", path, decision, 403);
  assert.equal(posts.length, 0);
  await request("manager", "POST", path, decision, 200);
  await request("manager", "POST", path, decision, 409);
  assert.deepEqual(posts, ["SalesOrderHeadersV2", "SalesOrderLines"]);
  assert.equal(header.RequestedReceiptDate, "2099-01-15T12:00:00Z");
  assert.equal(line.RequestedReceiptDate, header.RequestedReceiptDate);
  assert.equal(line.OrderedSalesQuantity, 2000);
  assert.equal(
    (await request("engineer", "GET", path, null, 200)).requests[0].erp_so,
    "SSO-FIXTURE",
  );
  const trace = (await request("seller", "GET", base, null, 200)).testOrders;
  assert.equal(trace.length, 1);
  assert.equal(trace[0].so, "SSO-FIXTURE");
  assert.equal(trace[0].forecast, 5000);
  assert.equal(trace[0].actual, 2000);
  assert.equal(trace[0].manager, "manager");
  assert.equal(trace[0].receipt, "2099-01-15");
  const another = { ...body, id: randomUUID(), qty: 100 };
  await request("salesAdmin", "POST", path, another, 201);
  await request(
    "manager",
    "POST",
    path,
    { id: another.id, action: "reject", reason: "Review quantity" },
    200,
  );
  assert.equal(posts.length, 2);
});

test("test SO evidence is searchable without production order counts or own-only leaks", async (t) => {
  const { db, request } = await fixture(t);
  await db
    .prepare("INSERT INTO crm_test_so_trace VALUES(?,?,NULL,?,?)")
    .bind(
      "SSO2690042",
      "CRM-2612180212184ABC",
      "2026-12-18",
      JSON.stringify({ qty: 1, item: "1DD02210" }),
    )
    .run();
  const response = await request("admin", "GET", base, null, 200);
  assert.equal(response.records.length, 0);
  assert.equal(response.testOrders[0].so, "SSO2690042");
  await db
    .prepare("UPDATE crm_collections SET body=? WHERE name='role_permissions'")
    .bind(
      JSON.stringify([
        {
          role_key: "sales_rep",
          resource: "sales_orders",
          action: "read",
          scope: "own",
        },
      ]),
    )
    .run();
  assert.equal(
    (await request("seller", "GET", base, null, 200)).testOrders.length,
    0,
  );
});

test("Isolated production contract: explicit approval, mapped customer, separate ledger", async (t) => {
  let header, line;
  const posts = [];
  const { db, request } = await fixture(
    t,
    {
      SO_PRODUCTION_WRITE_ENABLED: true,
      SO_WRITE_CLIENT_ID: "fixture",
      SO_WRITE_CLIENT_SECRET: "fixture",
    },
    async (req) => {
      const u = new URL(req.url);
      if (u.hostname === "login.microsoftonline.com")
        return Response.json({ access_token: "fixture" });
      assert.equal(u.hostname, "ddcthailand.operations.dynamics.com");
      const entity = u.pathname.split("/").pop();
      if (req.method === "POST") {
        posts.push(entity);
        const data = await req.json();
        if (entity === "SalesOrderHeadersV2")
          header = {
            ...data,
            SalesOrderNumber: "SSO-FIXTURE",
            SalesOrderStatus: "Backorder",
            OrderCreationDateTime: new Date().toISOString(),
          };
        else line = data;
        return Response.json(header, { status: 201 });
      }
      return Response.json({
        value:
          entity === "ReleasedProductsV2"
            ? [{ ItemNumber: "P1", SalesUnitSymbol: "EA" }]
            : entity === "CustomersV3"
              ? [
                  {
                    CustomerAccount: "C1",
                    OnHoldStatus: "No",
                    InvoiceAccount: "C1",
                  },
                ]
              : entity === "CustomerPostalAddresses"
                ? [{ AddressLocationId: "L1", AddressStreet: "Farm" }]
                : [entity === "SalesOrderLines" ? line : header].filter(
                    Boolean,
                  ),
      });
    },
  );
  const id = randomUUID(),
    path = base + "/so-requests";
  const data = {
    season: "2027",
    customer: "Test customer",
    companyId: "21",
    item: "P1",
    description: "Part",
    unit: "EA",
    qty: 5000,
    invoice: "",
    delivery: "",
  };
  await request(
    "engineer",
    "POST",
    base + "/forecasts",
    { id, data, expectedRevision: 0 },
    200,
  );
  const body = {
    id: randomUUID(),
    forecastId: id,
    revision: 1,
    qty: 2000,
    receiptDate: "2099-01-15",
    confirmation: "Phone",
    delivery: "Farm",
    account: "C1",
    location: "L1",
    invoiceAccount: "C1",
    site: "S",
    warehouse: "W",
  };

  body.environment = "production";
  await request("salesAdmin", "POST", path, body, 409);
  await db
    .prepare("UPDATE crm_collections SET body=? WHERE name='companies'")
    .bind(
      JSON.stringify([
        {
          id: 21,
          sales_id: 1000009,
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
  await request("salesAdmin", "POST", path, body, 201);
  const decision = { id: body.id, action: "approve", reason: "QA" };
  await request("manager", "POST", path, decision, 409);
  await request("admin", "POST", path, decision, 409);
  await request(
    "manager",
    "POST",
    path,
    { ...decision, environment: "production" },
    409,
  );
  assert.equal(posts.length, 0);
  await request(
    "manager",
    "POST",
    path,
    {
      ...decision,
      environment: "production",
      acknowledgement: "PRODUCTION:" + body.id,
    },
    200,
  );
  assert.equal(posts.length, 2);
  assert.equal(header.SalesOrderName, undefined);
  assert.equal(
    (await request("engineer", "GET", base + "/erp-orders", null, 200)).rows[0]
      .forecast_id,
    id,
  );
  assert.equal(
    (await request("engineer", "GET", base, null, 200)).testOrders.length,
    0,
  );
});

test("Sales Admin groups forecasts of one customer into one multi-line D365 Test SO", async (t) => {
  let header;
  const lines = [];
  const posts = [];
  const { db, request } = await fixture(
    t,
    { SO_TEST_CLIENT_ID: "fixture", SO_TEST_CLIENT_SECRET: "fixture" },
    async (req) => {
      const u = new URL(req.url);
      if (u.hostname === "login.microsoftonline.com")
        return Response.json({ access_token: "fixture" });
      assert.equal(u.hostname, "ddc-test.sandbox.operations.dynamics.com");
      const entity = u.pathname.split("/").pop();
      if (req.method === "POST") {
        posts.push(entity);
        const data = await req.json();
        if (entity === "SalesOrderHeadersV2")
          header = { ...data, SalesOrderNumber: "SSO-MULTI" };
        else lines.push(data);
        return Response.json(header, { status: 201 });
      }
      const filter = u.searchParams.get("$filter") ?? "";
      const item = /ItemNumber eq '([^']+)'/.exec(filter)?.[1];
      return Response.json({
        value:
          entity === "ReleasedProductsV2"
            ? [{ ItemNumber: item, SalesUnitSymbol: "EA" }]
            : entity === "CustomersV3"
              ? [
                  {
                    CustomerAccount: "C1",
                    OnHoldStatus: "No",
                    InvoiceAccount: "C1",
                  },
                ]
              : entity === "CustomerPostalAddresses"
                ? [{ AddressLocationId: "L1", AddressStreet: "Farm" }]
                : entity === "SalesOrderLines"
                  ? lines
                  : [header].filter(Boolean),
      });
    },
  );
  await db
    .prepare("UPDATE crm_collections SET body=? WHERE name='companies'")
    .bind(
      JSON.stringify([
        { id: 21, name: "Test customer" },
        { id: 99, name: "Other customer" },
      ]),
    )
    .run();
  const path = base + "/so-requests";
  const make = async (item, qty, companyId = "21") => {
    const id = randomUUID();
    await request(
      "engineer",
      "POST",
      base + "/forecasts",
      {
        id,
        expectedRevision: 0,
        data: {
          season: "2027",
          customer: "Test customer",
          companyId,
          item,
          description: "Part " + item,
          unit: "EA",
          qty,
          invoice: "",
          delivery: "",
        },
      },
      200,
    );
    return id;
  };
  const a = await make("P1", 3000);
  const b = await make("P2", 2000);
  const other = await make("P3", 10, "99");
  const body = {
    id: randomUUID(),
    forecastId: a,
    revision: 1,
    qty: 2500,
    receiptDate: "2099-01-15",
    confirmation: "Phone",
    delivery: "Farm",
    account: "C1",
    location: "L1",
    invoiceAccount: "C1",
    site: "S",
    warehouse: "W",
    extra: [{ forecastId: b, revision: 1, qty: 2000 }],
  };
  // Another customer's forecast cannot join; a forecast cannot appear twice.
  await request(
    "salesAdmin",
    "POST",
    path,
    { ...body, extra: [{ forecastId: other, revision: 1, qty: 1 }] },
    409,
  );
  await request(
    "salesAdmin",
    "POST",
    path,
    { ...body, extra: [{ forecastId: a, revision: 1, qty: 1 }] },
    400,
  );
  await request("salesAdmin", "POST", path, body, 201);
  // The grouped second forecast is locked: no second request, no edit.
  await request(
    "salesAdmin",
    "POST",
    path,
    { ...body, id: randomUUID(), forecastId: b, qty: 1, extra: [] },
    409,
  );
  const [row] = (await request("manager", "GET", path, null, 200)).requests;
  assert.deepEqual(
    row.body.lines.map((l) => [l.item, l.forecast, l.qty]),
    [
      ["P1", 3000, 2500],
      ["P2", 2000, 2000],
    ],
  );
  await request(
    "manager",
    "POST",
    path,
    { id: body.id, action: "approve", reason: "" },
    200,
  );
  assert.deepEqual(posts, [
    "SalesOrderHeadersV2",
    "SalesOrderLines",
    "SalesOrderLines",
  ]);
  assert.deepEqual(
    lines.map((l) => [l.ItemNumber, l.OrderedSalesQuantity]),
    [
      ["P1", 2500],
      ["P2", 2000],
    ],
  );
  assert.equal(
    (await request("seller", "GET", path, null, 200)).requests[0].erp_so,
    "SSO-MULTI",
  );
  const [trace] = (await request("seller", "GET", base, null, 200)).testOrders;
  assert.equal(trace.forecast, 5000);
  assert.equal(trace.actual, 4500);
  assert.equal(trace.lines.length, 2);
});

const mockD365 = () => {
  const state = { header: undefined, lines: [], posts: [] };
  state.fetch = async (req) => {
    const u = new URL(req.url);
    if (u.hostname === "login.microsoftonline.com")
      return Response.json({ access_token: "fixture" });
    assert.equal(u.hostname, "ddc-test.sandbox.operations.dynamics.com");
    const entity = u.pathname.split("/").pop();
    if (req.method === "POST") {
      state.posts.push(entity);
      const data = await req.json();
      if (entity === "SalesOrderHeadersV2")
        state.header = { ...data, SalesOrderNumber: "SSO-ZERO" };
      else state.lines.push(data);
      return Response.json(state.header, { status: 201 });
    }
    const item = /ItemNumber eq '([^']+)'/.exec(
      u.searchParams.get("$filter") ?? "",
    )?.[1];
    const values = {
      ReleasedProductsV2: [{ ItemNumber: item, SalesUnitSymbol: "EA" }],
      CustomersV3: [
        { CustomerAccount: "C1", OnHoldStatus: "No", InvoiceAccount: "C1" },
      ],
      CustomerPostalAddresses: [
        { AddressLocationId: "L1", AddressStreet: "Farm" },
      ],
      SalesOrderLines: state.lines,
    };
    return Response.json({
      value: values[entity] ?? [state.header].filter(Boolean),
    });
  };
  return state;
};

test("Super Admin sees all SO queues but each workflow step requires an independent actor", async (t) => {
  const d365 = mockD365();
  const { request } = await fixture(
    t,
    { SO_TEST_CLIENT_ID: "fixture", SO_TEST_CLIENT_SECRET: "fixture" },
    d365.fetch,
  );
  const path = base + "/so-requests";
  const load = async (who) => request(who, "GET", path, null, 200);
  for (const [who, admin, manager] of [
    ["admin", true, true],
    ["manager", false, true],
    ["salesAdmin", true, false],
    ["engineer", false, false],
    ["seller", false, false],
  ]) {
    const queue = await load(who);
    assert.deepEqual([queue.admin, queue.manager], [admin, manager]);
  }
  const submit = async (who) => {
    const forecastId = randomUUID();
    await request(
      who,
      "POST",
      base + "/forecasts",
      {
        id: forecastId,
        expectedRevision: 0,
        data: {
          season: "2027",
          customer: "Farm",
          companyId: "21",
          item: "P1",
          description: "Part",
          unit: "EA",
          qty: 5,
          invoice: "",
          delivery: "Farm",
        },
      },
      200,
    );
    return {
      id: randomUUID(),
      forecastId,
      revision: 1,
      qty: 5,
      receiptDate: "2099-01-15",
      confirmation: "Phone",
      delivery: "Farm",
      account: "C1",
      location: "L1",
      invoiceAccount: "C1",
      site: "S",
      warehouse: "W",
    };
  };
  const own = await submit("admin"),
    confirmed = await submit("seller"),
    independent = await submit("engineer");
  const { plans } = await request(
    "admin",
    "GET",
    base + "/forecasts",
    null,
    200,
  );
  assert.equal(plans.length, 3);
  assert.deepEqual(
    plans.filter((p) => p.canEdit).map((p) => p.id),
    [own.forecastId],
  );
  await request("admin", "POST", path, own, 409);
  await request("salesAdmin", "POST", path, own, 201);
  await request(
    "admin",
    "POST",
    path,
    { action: "lookup", forecastId: confirmed.forecastId, account: "C1" },
    200,
  );
  await request("admin", "POST", path, confirmed, 201);
  await request("salesAdmin", "POST", path, independent, 201);
  const { requests } = await load("admin");
  assert.equal(requests.length, 3);
  assert.deepEqual(
    requests.filter((r) => r.canReview).map((r) => r.id),
    [independent.id],
  );
  for (const { id } of [own, confirmed]) {
    for (const action of ["approve", "reject"]) {
      await request("admin", "POST", path, { id, action, reason: "QA" }, 409);
    }
  }
  assert.equal(d365.posts.length, 0);
  const approve = { id: independent.id, action: "approve", reason: "QA" };
  await request("admin", "POST", path, approve, 200);
  await request("admin", "POST", path, approve, 409);
  assert.deepEqual(d365.posts, ["SalesOrderHeadersV2", "SalesOrderLines"]);
  const done = (await load("admin")).requests.find(
    (r) => r.id === independent.id,
  );
  assert.equal(done.reviewed_by, "admin");
  assert.equal(done.canReview, false);
});

test("Actual 0 lines need a reason, stay in CRM and are not sent to D365", async (t) => {
  const d365 = mockD365();
  const { request } = await fixture(
    t,
    { SO_TEST_CLIENT_ID: "fixture", SO_TEST_CLIENT_SECRET: "fixture" },
    d365.fetch,
  );
  const path = base + "/so-requests";
  const make = async (who, item, qty, batch) => {
    const id = randomUUID();
    await request(
      who,
      "POST",
      base + "/forecasts",
      {
        id,
        expectedRevision: 0,
        data: {
          season: "2027",
          customer: "Test customer",
          companyId: "21",
          item,
          description: "Part " + item,
          unit: "EA",
          qty,
          invoice: "",
          delivery: "",
          ...(batch && { batch }),
        },
      },
      200,
    );
    return id;
  };
  const batch = randomUUID();
  const a = await make("engineer", "P1", 300, batch);
  const b = await make("engineer", "P2", 200, batch);
  const plans = (
    await request("engineer", "GET", base + "/forecasts", null, 200)
  ).plans;
  assert.deepEqual(
    plans.map((p) => p.data.batch),
    [batch, batch],
  );
  const body = {
    id: randomUUID(),
    forecastId: a,
    revision: 1,
    qty: 250,
    receiptDate: "2099-01-15",
    confirmation: "Phone",
    delivery: "Farm",
    account: "C1",
    location: "L1",
    invoiceAccount: "C1",
    site: "S",
    warehouse: "W",
    extra: [
      { forecastId: b, revision: 1, qty: 0, reason: "Customer cancelled" },
    ],
  };
  await request(
    "salesAdmin",
    "POST",
    path,
    { ...body, extra: [{ forecastId: b, revision: 1, qty: 0 }] },
    400,
  );
  await request(
    "salesAdmin",
    "POST",
    path,
    { ...body, qty: 0, lineReason: "x" },
    400,
  );
  await request("salesAdmin", "POST", path, body, 201);
  const [row] = (await request("manager", "GET", path, null, 200)).requests;
  assert.deepEqual(
    row.body.lines.map((l) => [l.item, l.qty, l.reason]),
    [
      ["P1", 250, undefined],
      ["P2", 0, "Customer cancelled"],
    ],
  );
  await request(
    "manager",
    "POST",
    path,
    { id: body.id, action: "approve", reason: "" },
    200,
  );
  assert.deepEqual(d365.posts, ["SalesOrderHeadersV2", "SalesOrderLines"]);
  assert.deepEqual(
    d365.lines.map((l) => [l.ItemNumber, l.OrderedSalesQuantity]),
    [["P1", 250]],
  );
  const [trace] = (await request("seller", "GET", base, null, 200)).testOrders;
  assert.equal(trace.actual, 250);
  assert.equal(trace.forecast, 500);
});

test("Sales Admin can key in a forecast but another Sales Admin must confirm it", async (t) => {
  const d365 = mockD365();
  const { request } = await fixture(
    t,
    { SO_TEST_CLIENT_ID: "fixture", SO_TEST_CLIENT_SECRET: "fixture" },
    d365.fetch,
  );
  const id = randomUUID();
  await request(
    "salesAdmin",
    "POST",
    base + "/forecasts",
    {
      id,
      expectedRevision: 0,
      data: {
        season: "2027",
        customer: "Test customer",
        companyId: "21",
        item: "P1",
        description: "LINE order",
        unit: "EA",
        qty: 5,
        invoice: "",
        delivery: "",
      },
    },
    200,
  );
  const [plan] = (
    await request("salesAdmin", "GET", base + "/forecasts", null, 200)
  ).plans;
  assert.equal(plan.channel, "web");
  assert.equal(plan.canEdit, true);
  const body = {
    id: randomUUID(),
    forecastId: id,
    revision: 1,
    qty: 5,
    receiptDate: "2099-01-15",
    confirmation: "LINE",
    delivery: "Farm",
    account: "C1",
    location: "L1",
    invoiceAccount: "C1",
    site: "S",
    warehouse: "W",
  };
  await request("salesAdmin", "POST", base + "/so-requests", body, 409);
  await request("salesAdmin2", "POST", base + "/so-requests", body, 201);
});

test("forecast keeps the optional customer requested date and rejects invalid dates", async (t) => {
  const { request } = await fixture(t);
  const path = base + "/forecasts";
  const data = {
    season: "2027",
    customer: "Farm",
    companyId: "",
    item: "P1",
    description: "Part",
    unit: "pcs",
    qty: 12,
    invoice: "",
    delivery: "Gate 2",
  };
  const id = randomUUID();
  await request(
    "seller",
    "POST",
    path,
    { id, expectedRevision: 0, data: { ...data, requestedDate: "2099-01-15" } },
    200,
  );
  await request(
    "seller",
    "POST",
    path,
    {
      id: randomUUID(),
      expectedRevision: 0,
      data: { ...data, requestedDate: "2099-02-30" },
    },
    400,
  );
  const plans = (await request("seller", "GET", path, null, 200)).plans;
  assert.equal(plans.length, 1);
  assert.equal(plans[0].id, id);
  assert.equal(plans[0].data.requestedDate, "2099-01-15");
  assert.equal(plans[0].data.delivery, "Gate 2");
});

test("only Super Admin can delete SO requests; soft delete with audit, D365 untouched", async (t) => {
  const d365 = mockD365();
  const { db, request } = await fixture(
    t,
    { SO_TEST_CLIENT_ID: "fixture", SO_TEST_CLIENT_SECRET: "fixture" },
    d365.fetch,
  );
  const path = base + "/so-requests";
  const data = {
    season: "2027",
    customer: "Farm",
    companyId: "21",
    item: "P1",
    description: "Part",
    unit: "EA",
    qty: 5,
    invoice: "",
    delivery: "Farm",
  };
  const plan = async () => {
    const id = randomUUID();
    await request(
      "seller",
      "POST",
      base + "/forecasts",
      { id, expectedRevision: 0, data },
      200,
    );
    return id;
  };
  const confirm = (forecastId, extra = []) => ({
    id: randomUUID(),
    forecastId,
    revision: 1,
    qty: 5,
    receiptDate: "2099-01-15",
    confirmation: "Phone",
    delivery: "Farm",
    account: "C1",
    location: "L1",
    invoiceAccount: "C1",
    site: "S",
    warehouse: "W",
    extra: extra.map((id) => ({ forecastId: id, revision: 1, qty: 5 })),
  });
  const ids = async () =>
    (await request("admin", "GET", base + "/forecasts", null, 200)).plans.map(
      (p) => p.id,
    );
  const queue = () => request("admin", "GET", path, null, 200);
  const remove = (who, forecastIds, expected) =>
    request(who, "POST", path, { action: "delete", forecastIds }, expected);

  const issued = await plan(),
    first = await plan(),
    second = await plan(),
    waiting = await plan();
  const done = confirm(issued);
  await request("salesAdmin", "POST", path, done, 201);
  await request(
    "manager",
    "POST",
    path,
    { id: done.id, action: "approve", reason: "" },
    200,
  );
  const pair = confirm(first, [second]);
  await request("salesAdmin", "POST", path, pair, 201);

  assert.equal((await queue()).canDelete, true);
  assert.equal(
    (await request("manager", "GET", path, null, 200)).canDelete,
    false,
  );
  for (const who of ["seller", "salesAdmin", "manager", "reviewer", "engineer"])
    await remove(who, [waiting], 403);
  await remove(null, [waiting], 401);
  assert.equal((await ids()).length, 4);

  // A group goes as a whole, even when only one of its lines is named.
  await remove("admin", [second], 200);
  await remove("admin", [waiting], 200);
  assert.deepEqual(await ids(), [issued]);
  assert.deepEqual(
    (await queue()).requests.map((r) => r.id),
    [done.id],
  );
  await remove("admin", [waiting], 404);
  await remove("admin", [randomUUID()], 404);
  await request(
    "manager",
    "POST",
    path,
    { id: pair.id, action: "approve", reason: "" },
    409,
  );
  await request("salesAdmin", "POST", path, confirm(waiting), 409);
  await request(
    "seller",
    "POST",
    base + "/forecasts",
    { id: waiting, expectedRevision: 1, data },
    409,
  );

  const posts = d365.posts.length;
  await remove("admin", [issued], 200);
  assert.equal(d365.posts.length, posts);
  assert.deepEqual(await ids(), []);
  assert.deepEqual((await queue()).requests, []);
  for (const table of ["crm_test_so_trace", "crm_so_requests"])
    assert.ok(
      (await db.prepare(`SELECT count(*) AS n FROM ${table}`).first("n")) > 0,
      "rows are kept in " + table,
    );
  const { results } = await db
    .prepare(
      "SELECT actor_username,actor_role,target,detail_json,created_at FROM crm_audit_logs WHERE action='so_request_delete' ORDER BY id",
    )
    .all();
  assert.equal(results.length, 3);
  assert.equal(results[2].actor_username, "admin");
  assert.equal(results[2].actor_role, "super_admin");
  assert.equal(results[2].target, "so-request/" + done.id);
  assert.ok(results[2].created_at);
  const detail = JSON.parse(results[2].detail_json);
  assert.deepEqual(detail.forecastIds, [issued]);
  assert.equal(detail.requests[0].erp_so, "SSO-ZERO");
  assert.equal(detail.customer, "Farm");

  const busy = await plan();
  const stuck = confirm(busy);
  await request("salesAdmin", "POST", path, stuck, 201);
  await db
    .prepare("UPDATE crm_so_requests SET status='sending' WHERE id=?")
    .bind(stuck.id)
    .run();
  await remove("admin", [busy], 409);
  assert.deepEqual(await ids(), [busy]);
});
