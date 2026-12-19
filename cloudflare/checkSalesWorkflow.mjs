import { fixture } from "./workerdFixture.mjs";
import { format, parseEnv } from "node:util";
import { readFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import assert from "node:assert/strict";
const report = (...values) => process.stdout.write(format(...values) + "\n");
const host = "https://ddc-test.sandbox.operations.dynamics.com";
const multi = process.argv.includes("--multi");
// Fixed ids keep every run idempotent: a second run only reads back.
const id = multi
  ? "26121911-0500-4abc-9000-000000000002"
  : "26121802-1218-4abc-9000-000000000001";
const ref = "CRM-" + id.replaceAll("-", "").slice(0, 16).toUpperCase();
const env = parseEnv(
  (
    await readFile(
      process.env.USERPROFILE + "/.codex/skills/d365fo-connection/.env.test",
      "utf8",
    )
  ).trim(),
);
assert.equal(new URL(env.D365FO_RESOURCE).origin, host);
const auth = await fetch(
  "https://login.microsoftonline.com/" +
    env.D365FO_TENANT_ID +
    "/oauth2/v2.0/token",
  {
    method: "POST",
    redirect: "error",
    body: new URLSearchParams({
      client_id: env.D365FO_CLIENT_ID,
      client_secret: env.D365FO_CLIENT_SECRET,
      scope: host + "/.default",
      grant_type: "client_credentials",
    }),
  },
);
assert.equal(auth.status, 200);
const token = (await auth.json()).access_token;
async function read(entity, filter, select, top = 2) {
  const r = await fetch(
    host +
      "/data/" +
      entity +
      "?cross-company=true&$filter=" +
      encodeURIComponent("dataAreaId eq 'ddc' and " + filter) +
      "&$select=" +
      select +
      "&$top=" +
      top,
    { redirect: "error", headers: { Authorization: "Bearer " + token } },
  );
  assert.equal(r.status, 200, entity + " lookup");
  return (await r.json()).value;
}

const lookup = () =>
  read(
    "SalesOrderHeadersV2",
    "CustomerRequisitionNumber eq '" + ref + "'",
    "SalesOrderNumber,OrderingCustomerAccountNumber,RequestedReceiptDate,SalesOrderStatus",
  );
const [source] = await read(
  "SalesOrderHeadersV2",
  "SalesOrderNumber eq 'SSO2690041'",
  "OrderingCustomerAccountNumber,DeliveryAddressLocationId,InvoiceCustomerAccountNumber",
);
const [sample] = await read(
  "SalesOrderLines",
  "SalesOrderNumber eq 'SSO2690041'",
  "ItemNumber,SalesUnitSymbol,ShippingSiteId,ShippingWarehouseId",
);
const [second] = multi
  ? await read(
      "SalesOrderLines",
      "ItemNumber ne '" +
        sample.ItemNumber +
        "' and ShippingSiteId eq '" +
        sample.ShippingSiteId +
        "' and ShippingWarehouseId eq '" +
        sample.ShippingWarehouseId +
        "'",
      "ItemNumber,SalesUnitSymbol",
      1,
    )
  : [];
if (multi) assert.ok(second, "second Test item");
const wanted = [
  { item: sample.ItemNumber, unit: sample.SalesUnitSymbol, qty: 1 },
  ...(multi
    ? [{ item: second.ItemNumber, unit: second.SalesUnitSymbol, qty: 2 }]
    : []),
];
const receiptDate = "2026-12-28";
const path = "/api/crm/fulfillment";
if (!(await lookup()).length && process.argv.includes("--submit")) {
  let dispose;
  try {
    const { request } = await fixture(
      { after: (f) => (dispose = f) },
      {
        SO_TEST_CLIENT_ID: env.D365FO_CLIENT_ID,
        SO_TEST_CLIENT_SECRET: env.D365FO_CLIENT_SECRET,
      },
    );
    const forecastId = randomUUID();
    const secondId = randomUUID();
    const data = {
      season: "2026",
      customer: "Test customer",
      companyId: "21",
      item: sample.ItemNumber,
      description: "CRM TEST",
      unit: sample.SalesUnitSymbol,
      qty: 5,
      invoice: "",
      delivery: "Test default",
    };
    await request(
      "seller",
      "POST",
      path + "/forecasts",
      { id: forecastId, data, expectedRevision: 0 },
      200,
    );
    if (multi)
      await request(
        "seller",
        "POST",
        path + "/forecasts",
        {
          id: secondId,
          data: {
            ...data,
            item: second.ItemNumber,
            unit: second.SalesUnitSymbol,
            qty: 3,
          },
          expectedRevision: 0,
        },
        200,
      );
    report("Sales forecast lines", multi ? 2 : 1);
    const body = {
      id,
      forecastId,
      revision: 1,
      qty: 1,
      receiptDate,
      confirmation: "SIMULATION ONLY - NO CUSTOMER CONTACT",
      delivery: "Test default",
      invoiceAccount:
        source.InvoiceCustomerAccountNumber ||
        source.OrderingCustomerAccountNumber,
      account: source.OrderingCustomerAccountNumber,
      location: source.DeliveryAddressLocationId,
      site: sample.ShippingSiteId,
      warehouse: sample.ShippingWarehouseId,
      ...(multi && { extra: [{ forecastId: secondId, revision: 1, qty: 2 }] }),
    };
    await request("salesAdmin", "POST", path + "/so-requests", body, 201);
    report("Sales Admin Actual", body.qty, receiptDate);
    assert.equal((await lookup()).length, 0);
    const result = await request(
      "manager",
      "POST",
      path + "/so-requests",
      { id, action: "approve", reason: "Sandbox integration test" },
      "inspect",
    );
    report("Manager result", result);
    const [r] = (
      await request("seller", "GET", path + "/so-requests", null, 200)
    ).requests;
    report("CRM", r.status, r.erp_so, r.erp_header);
  } finally {
    await dispose?.();
  }
}
const rows = await lookup();
report("D365 Test", ref, "headers", rows.length);
assert.equal(rows.length, 1);
const h = rows[0];
assert.ok(
  h.OrderingCustomerAccountNumber === source.OrderingCustomerAccountNumber,
);
assert.match(h.SalesOrderNumber, /^[A-Za-z0-9_-]+$/);
const lines = await read(
  "SalesOrderLines",
  "SalesOrderNumber eq '" + h.SalesOrderNumber + "'",
  "ItemNumber,SalesUnitSymbol,OrderedSalesQuantity,RequestedReceiptDate,SalesOrderLineStatus",
);
report(h.SalesOrderNumber, h.SalesOrderStatus, h.RequestedReceiptDate);
for (const l of lines)
  report(
    " line",
    l.ItemNumber,
    l.OrderedSalesQuantity,
    l.SalesUnitSymbol,
    l.RequestedReceiptDate,
    l.SalesOrderLineStatus,
  );
assert.equal(lines.length, wanted.length);
const key = (l) => [l.item, Number(l.qty), l.unit].join("|");
assert.deepEqual(
  lines
    .map((l) =>
      key({
        item: l.ItemNumber,
        qty: l.OrderedSalesQuantity,
        unit: l.SalesUnitSymbol,
      }),
    )
    .sort(),
  wanted.map(key).sort(),
);
for (const l of lines)
  assert.equal(l.RequestedReceiptDate.slice(0, 10), receiptDate);
assert.equal(h.RequestedReceiptDate.slice(0, 10), receiptDate);
