import { parseEnv } from "node:util";
import { readFile } from "node:fs/promises";

import assert from "node:assert/strict";
const host = "https://ddc-test.sandbox.operations.dynamics.com";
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

import { execFileSync } from "node:child_process";
function run(sql) {
  const data = execFileSync(
    process.execPath,
    [
      "node_modules/wrangler/bin/wrangler.js",
      "d1",
      "execute",
      "ddc-crm-main",
      "--remote",
      "--json",
      "--command",
      sql,
    ],
    { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] },
  );
  return JSON.parse(data)[0].results;
}
const safe = (v) => {
  assert.match(v, /^[a-zA-Z0-9_.:-]+$/);
  return v;
};
const snapshots = [];
for (const [so, reference, sourceForecast] of [
  ["SSO2690041", "CRMTEST-20261218-01", 1],
  ["SSO2690042", "CRM-2612180212184ABC", 5],
]) {
  const headers = await read(
    "SalesOrderHeadersV2",
    "CustomerRequisitionNumber eq '" + reference + "'",
    "SalesOrderNumber,OrderingCustomerAccountNumber,SalesOrderStatus,RequestedReceiptDate",
  );
  assert.equal(headers.length, 1);
  const h = headers[0];
  assert.equal(h.SalesOrderNumber, so);
  const lines = await read(
    "SalesOrderLines",
    "SalesOrderNumber eq '" + so + "'",
    "ItemNumber,OrderedSalesQuantity,SalesUnitSymbol,SalesOrderLineStatus,RequestedReceiptDate",
  );
  assert.equal(lines.length, 1);
  const l = lines[0];
  assert.equal(l.ItemNumber, "1DD02210");
  assert.equal(Number(l.OrderedSalesQuantity), 1);
  assert.equal(l.SalesUnitSymbol, "EA");
  const receipt = safe(h.RequestedReceiptDate.slice(0, 10));
  assert.equal(receipt, l.RequestedReceiptDate.slice(0, 10));
  const evidence = {
    account: safe(h.OrderingCustomerAccountNumber),
    item: l.ItemNumber,
    qty: 1,
    unit: l.SalesUnitSymbol,
    receipt,
    status: safe(h.SalesOrderStatus),
    lineStatus: safe(l.SalesOrderLineStatus),
    sourceForecast,
    ...(so === "SSO2690042" ? { actual: 1 } : {}),
  };
  snapshots.push({ so, reference, evidence });
  console.warn(
    "ERP Test",
    so,
    reference,
    l.ItemNumber,
    1,
    l.SalesUnitSymbol,
    receipt,
    h.SalesOrderStatus,
  );
}
if (process.argv.includes("--apply")) {
  const values = snapshots
    .map(
      ({ so, reference, evidence }) =>
        "('" +
        so +
        "','" +
        reference +
        "','" +
        new Date().toISOString() +
        "','" +
        JSON.stringify(evidence) +
        "')",
    )
    .join(",");
  run(
    "INSERT INTO crm_test_so_trace(so,reference,checked_at,evidence) VALUES " +
      values +
      " ON CONFLICT(so) DO NOTHING",
  );
}
if (process.argv.includes("--apply") || process.argv.includes("--check")) {
  const rows = run(
    "SELECT so,reference,evidence FROM crm_test_so_trace WHERE request_id IS NULL AND so IN ('SSO2690041','SSO2690042') ORDER BY so",
  );
  assert.equal(rows.length, 2);
  for (const [i, r] of rows.entries()) {
    assert.equal(r.so, snapshots[i].so);
    assert.equal(r.reference, snapshots[i].reference);
    assert.ok(
      JSON.stringify(JSON.parse(r.evidence)) ===
        JSON.stringify(snapshots[i].evidence),
    );
    console.warn("CRM D1 verified", r.so);
  }
}
