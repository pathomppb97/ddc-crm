import { parseEnv } from "node:util";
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

import { fixture } from "../cloudflare/workerdFixture.mjs";
let dispose;
try {
  const { request } = await fixture(
    { after: (fn) => (dispose = fn) },
    {
      ERP_READ_ENABLED: true,
      ERP_CLIENT_ID: env.D365FO_CLIENT_ID,
      ERP_CLIENT_SECRET: env.D365FO_CLIENT_SECRET,
      ERP_TENANT_ID: env.D365FO_TENANT_ID,
    },
  );
  const chain = await request(
    "admin",
    "GET",
    "/api/erp/bridge?domain=chain&ref=SSO2620668",
    null,
    "inspect",
  );
  console.warn(
    "Worker read",
    chain.status,
    chain.environment,
    chain.errors,
    chain.error,
  );
  assert.equal(chain.status, 200);
  console.warn(
    "document counts",
    Object.fromEntries(
      Object.entries(chain.result).map(([k, v]) => [k, v.length]),
    ),
  );
  assert.equal(chain.result.so.length, 1);
  assert.ok(
    chain.result.delivery.some(
      (l) =>
        l.ItemId === "1DD05028" &&
        l.PackingSlipId === "SPK2625669" &&
        Number(l.Qty) === 16,
    ),
  );
  assert.ok(
    chain.result.invoice.some(
      (l) =>
        l.ItemId === "1DD05028" &&
        l.InvoiceId === "IB2601457" &&
        Number(l.Qty) === 16,
    ),
  );
  const inventory = await request(
    "admin",
    "GET",
    "/api/erp/inventory?items=1DD05012,1DD05026,1DD05028",
    null,
    200,
  );
  assert.ok(!inventory.snapshot);
  console.warn("Direct inventory", inventory.rows.length, inventory.readAt);
} finally {
  await dispose?.();
}
