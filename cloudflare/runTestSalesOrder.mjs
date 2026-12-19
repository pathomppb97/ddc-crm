import { fixture } from "./workerdFixture.mjs";
import { format, parseEnv } from "node:util";
import { readFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import assert from "node:assert/strict";
const report = (...values) => process.stdout.write(format(...values) + "\n");
const host = "https://ddc-test.sandbox.operations.dynamics.com";
const ref = "CRMTEST-20261218-01";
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
    "SalesOrderNumber,OrderingCustomerAccountNumber,SalesOrderStatus,CustomerRequisitionNumber,dataAreaId",
  );
const existing = await lookup();
assert.ok(existing.length <= 1);
const sample = (
  await read(
    "SalesOrderLines",
    "ItemNumber eq '1DD02210'",
    "SalesOrderNumber,ItemNumber,SalesUnitSymbol,ShippingSiteId,ShippingWarehouseId,ProductSizeId,ProductStyleId,ProductColorId,ProductConfigurationId",
    20,
  )
).find(
  (x) =>
    x.ShippingSiteId &&
    x.ShippingWarehouseId &&
    !x.ProductSizeId &&
    !x.ProductStyleId &&
    !x.ProductColorId &&
    !x.ProductConfigurationId &&
    x.SalesUnitSymbol === "EA",
);
assert.ok(sample, "No suitable simple item");
assert.match(sample.SalesOrderNumber, /^[A-Za-z0-9_-]+$/);
const [source] = await read(
  "SalesOrderHeadersV2",
  "SalesOrderNumber eq '" + sample.SalesOrderNumber + "'",
  "OrderingCustomerAccountNumber",
);
assert.ok(source?.OrderingCustomerAccountNumber);
let dispose;
try {
  const { db, request } = await fixture(
    { after: (f) => (dispose = f) },
    { SO_SANDBOX_TOKEN: token },
  );
  await db
    .prepare("UPDATE crm_collections SET body=? WHERE name='companies'")
    .bind(
      JSON.stringify([
        {
          id: 21,
          name: "Sandbox customer",
          sandboxAccount: source.OrderingCustomerAccountNumber,
        },
      ]),
    )
    .run();
  const base = "/api/crm/fulfillment",
    id = randomUUID(),
    fid = randomUUID();
  const plan = {
    season: "2026",
    customer: "Sandbox customer",
    companyId: "21",
    item: sample.ItemNumber,
    description: "CRM TEST",
    unit: sample.SalesUnitSymbol,
    qty: 1,
    invoice: "",
    delivery: "",
  };
  await request(
    "admin",
    "POST",
    base + "/forecasts",
    { id: fid, data: plan, expectedRevision: 0 },
    200,
  );
  const data = {
    forecastId: fid,
    forecastRevision: 1,
    companyId: "21",
    orderNo: ref,
    customerOrder: { salesOrderNo: ref },
    orderDate: "2026-12-18",
    promisedDate: null,
    stage: "open",
    notes: "CRM TEST",
    prNumber: "",
    lines: [
      {
        id: "1",
        partNumber: plan.item,
        unit: plan.unit,
        orderedQty: 1,
        onHandQty: null,
        allocatedQty: null,
        stockAsOf: null,
        stockLocation: sample.ShippingSiteId + "/" + sample.ShippingWarehouseId,
      },
    ],
    shipments: [],
  };
  await request("admin", "POST", base, { id, data }, 201);
  report("CRM Forecast 200 / order 201", ref, plan.item, plan.qty, plan.unit);
  if (!existing.length && process.argv.includes("--submit")) {
    const result = await request(
      "admin",
      "POST",
      base + "/" + id + "/erp-test",
      {},
      "inspect",
    );
    report("CRM sandbox transfer", result);
  }
  const rows = await lookup();
  report("ERP readback headers", rows.length);
  if (!rows.length) process.exitCode = 1;
  else {
    const h = rows[0];
    assert.equal(
      h.OrderingCustomerAccountNumber,
      source.OrderingCustomerAccountNumber,
    );
    assert.match(h.SalesOrderNumber, /^[A-Za-z0-9_-]+$/);
    const lines = await read(
      "SalesOrderLines",
      "SalesOrderNumber eq '" + h.SalesOrderNumber + "'",
      "SalesOrderNumber,LineNumber,ItemNumber,OrderedSalesQuantity,SalesUnitSymbol,SalesOrderLineStatus,dataAreaId",
    );
    report(
      h.SalesOrderNumber,
      h.SalesOrderStatus,
      h.CustomerRequisitionNumber,
      lines,
    );
    assert.equal(lines.length, 1);
    assert.equal(lines[0].ItemNumber, plan.item);
    assert.equal(lines[0].OrderedSalesQuantity, 1);
    assert.equal(lines[0].SalesUnitSymbol, plan.unit);
  }
} finally {
  await dispose?.();
}
