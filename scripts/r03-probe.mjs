import { format, parseEnv } from "node:util";
import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";
const host = "https://ddcthailand.operations.dynamics.com";
const env = parseEnv(
  (
    await readFile(
      process.env.USERPROFILE +
        "/.codex/skills/d365fo-connection/.env.production",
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
import { writeFileSync } from "node:fs";
const report = (...values) => process.stdout.write(format(...values) + "\n");
const d1 = (sql) =>
  JSON.parse(
    execFileSync(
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
      { maxBuffer: 5000000 },
    ),
  ).map((x) => x.results);
const [counts, items, orders, grants, roles] = d1(
  "SELECT name,json_array_length(body) n FROM crm_collections;SELECT json_extract(j.value,'$.part_number') item FROM crm_collections c,json_each(c.body) j WHERE c.name='products';SELECT json_extract(j.value,'$.partNumber') item,json_extract(o.body,'$.customerOrder.salesOrderNo') so FROM crm_fulfillment_orders o,json_each(o.body,'$.lines') j; SELECT body FROM crm_collections WHERE name='role_permissions';SELECT role_key,count(*) n FROM crm_accounts WHERE disabled=0 GROUP BY role_key",
);
const codes = [
  ...new Set(
    items.map((x) => x.item).filter((x) => /^[A-Za-z0-9._-]{1,40}$/.test(x)),
  ),
];
report(
  "products",
  items.length,
  "valid unique",
  codes.length,
  "order matches",
  orders.filter((o) => codes.includes(o.item)).length,
);
const stats = {
  counts,
  roles,
  grants: JSON.parse(grants[0].body)
    .filter((x) =>
      [
        "sales_rep",
        "sales_manager",
        "sales_engineer",
        "sales_admin",
        "engineering",
      ].includes(x.role_key),
    )
    .map((x) => [x.role_key, x.resource, x.action, x.scope]),
  codes: codes.length,
  orderMatched: orders.filter((o) => codes.includes(o.item)).length,
  reads: {},
};
const save = () =>
  writeFileSync("../outputs/R03-Audit/live.json", JSON.stringify(stats));
save();
for (const [entity, filter, select] of [
  ["Customers", "dataAreaId eq 'ddc'", "CustomerAccount"],
  ["DVReleasedProducts", "dataAreaId eq 'ddc'", "ItemNumber"],
  [
    "DDCInventOnHandDetails",
    "dataAreaId eq 'ddc'",
    "ItemNumber,PhysicalInventoryQuantity",
  ],
  [
    "SalesLineCDREntities",
    "SysDataAreaId eq 'ddc'",
    "ItemId,SalesId,RemainSalesPhysical",
  ],
  ["SalesOrderHeadersV2", "dataAreaId eq 'ddc'", "SalesOrderNumber"],
  ["SalesOrderLines", "dataAreaId eq 'ddc'", "SalesOrderNumber,ItemNumber"],
  ["SalesInvoiceHeadersV2", "dataAreaId eq 'ddc'", "InvoiceNumber"],
]) {
  try {
    const r = await fetch(
      host +
        "/data/" +
        entity +
        "?cross-company=true&$filter=" +
        encodeURIComponent(filter) +
        "&$top=1&$select=" +
        select,
      {
        headers: { Authorization: "Bearer " + token },
        signal: AbortSignal.timeout(18000),
      },
    );
    stats.reads[entity] = [r.status, r.ok ? (await r.json()).value.length : 0];
  } catch {
    stats.reads[entity] = ["timeout", 0];
  }
  report(entity, stats.reads[entity]);
  save();
}
const so = [
  ...new Set(orders.map((x) => x.so).filter((x) => /^SSO[0-9]+$/.test(x))),
];
const h = await read(
  "SalesOrderHeadersV2",
  "(" + so.map((x) => "SalesOrderNumber eq '" + x + "'").join(" or ") + ")",
  "SalesOrderNumber,SalesOrderStatus",
  20,
);
report("SO", so.length, h.length);
stats.so = h.length;
save();
