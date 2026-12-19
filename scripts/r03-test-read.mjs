import { format, parseEnv } from "node:util";
import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";
const report = (...values) => process.stdout.write(format(...values) + "\n");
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
async function _read(entity, filter, select, top = 2) {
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

for (const entity of [
  "CustomersV3",
  "ReleasedProductsV2",
  "CustomerPostalAddresses",
  "CustomerPostalAddressesV2",
]) {
  const r = await fetch(
    host +
      "/data/" +
      entity +
      "?cross-company=true&$filter=dataAreaId eq 'ddc'&$top=1",
    { headers: { Authorization: "Bearer " + token } },
  );
  report(
    entity,
    r.status,
    r.ok
      ? Object.keys((await r.json()).value[0] ?? {}).filter((k) =>
          /OrganizationName|NameAlias|AccountNumber|CustomerAccount|AddressLocationId|LocationId|AddressCity|AddressStreet$|InvoiceAccount|WarehouseId|SiteId|OnHoldStatus|IsPrimary|IsLocation|SalesUnitSymbol/.test(
            k,
          ),
        )
      : [],
  );
}
