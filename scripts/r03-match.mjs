import { format, parseEnv } from "node:util";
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
const report = (...values) => process.stdout.write(format(...values) + "\n");
const [cust, items, orders] = JSON.parse(
  execFileSync(process.execPath, [
    "node_modules/wrangler/bin/wrangler.js",
    "d1",
    "execute",
    "ddc-crm-main",
    "--remote",
    "--json",
    "--command",
    "SELECT DISTINCT json_extract(j.value,'$.custom_fields.d365_master.customer_account') id FROM crm_collections c,json_each(c.body) j WHERE c.name='companies'; SELECT DISTINCT json_extract(j.value,'$.part_number') id FROM crm_collections c,json_each(c.body) j WHERE c.name='products'; SELECT DISTINCT json_extract(j.value,'$.partNumber') id FROM crm_fulfillment_orders c,json_each(c.body,'$.lines') j",
  ]),
).map((x) => x.results.map((r) => r.id).filter(Boolean));
for (const [table, key, values] of [
  ["CustomersV3", "CustomerAccount", cust],
  ["ReleasedProductsV2", "ItemNumber", items],
  [
    "ReleasedProductsV2",
    "ItemNumber",
    orders.filter((x) => /^[A-Za-z0-9._-]+$/.test(x)),
  ],
]) {
  let n = 0;
  for (let i = 0; i < values.length; i += 20) {
    const q = values.slice(i, i + 20);
    assert.ok(q.every((x) => /^[A-Za-z0-9._-]+$/.test(x)));
    n += (
      await read(
        table,
        "(" + q.map((x) => key + " eq '" + x + "'").join(" or ") + ")",
        key,
        50,
      )
    ).length;
  }
  report(table, values.length, n);
}
const [order] = await read(
  "SalesOrderHeadersV2",
  "SalesOrderNumber eq 'SSO2690042'",
  "OrderingCustomerAccountNumber,DeliveryAddressLocationId",
);
const addresses = await read(
  "CustomerPostalAddresses",
  "CustomerAccountNumber eq '" + order.OrderingCustomerAccountNumber + "'",
  "AddressLocationId,AddressStreet,AddressCity,AddressZipCode",
  100,
);
report(
  "address",
  addresses.length,
  addresses.some(
    (x) => x.AddressLocationId === order.DeliveryAddressLocationId,
  ),
);
const [acct] = await read(
  "CustomersV3",
  "CustomerAccount eq '" + order.OrderingCustomerAccountNumber + "'",
  "CustomerAccount,OrganizationName,NameAlias,InvoiceAccount,OnHoldStatus,SiteId,WarehouseId,DeliveryAddressLocationId,AddressLocationId",
);
report("account", !!acct, acct.OnHoldStatus, !!acct.SiteId, !!acct.WarehouseId);
