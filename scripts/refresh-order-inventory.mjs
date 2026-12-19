import { homedir } from "node:os";
import { join } from "node:path";
import assert from "node:assert/strict";
import { summarizeInventory } from "../cloudflare/erpDemand.ts";
import { inventoryCode } from "../src/ddc/features/fulfillment/inventoryCode.ts";
import { execFileSync } from "node:child_process";
const sql = (q) =>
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
        q,
      ],
      { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] },
    ),
  )[0].results;
const lines = sql(
  "SELECT json_extract(j.value,'$.partNumber') part FROM crm_fulfillment_orders o,json_each(o.body,'$.lines') j",
);
const codes = [
  ...new Set(lines.map((l) => inventoryCode(l.part)).filter(Boolean)),
];
assert.ok(codes.length > 0 && codes.length <= 100);
const kit =
  process.env.DDC_D365_KIT ||
  join(homedir(), ".codex", "skills", "d365fo-connection");
const interpreter =
  process.env.DDC_D365_PYTHON ||
  join(
    homedir(),
    ".cache",
    "codex-runtimes",
    "codex-primary-runtime",
    "dependencies",
    "python",
    "python.exe",
  );
const rows = [];
for (let i = 0; i < codes.length; i += 15) {
  const items = codes.slice(i, i + 15);
  assert.ok(items.every((x) => /^[A-Za-z0-9._-]{1,40}$/.test(x)));
  const filter =
    "(" + items.map((x) => "ItemNumber eq '" + x + "'").join(" or ") + ")";
  let raw;
  try {
    raw = execFileSync(
      interpreter,
      [
        join(kit, "scripts", "d365_connection.py"),
        "get",
        "--env",
        "production",
        "--env-file",
        join(kit, ".env.production"),
        "--company",
        "ddc",
        "--entity",
        "DDCInventOnHandDetails",
        "--select",
        "dataAreaId,ItemNumber,InventoryDimensionId,WarehouseId,PhysicalInventoryQuantity,AvailablePhysicalQuantity",
        "--filter",
        filter,
        "--orderby",
        "ItemNumber,InventoryDimensionId",
        "--all",
      ],
      {
        encoding: "utf8",
        maxBuffer: 16000000,
        timeout: 90000,
        stdio: ["ignore", "pipe", "pipe"],
      },
    );
  } catch {
    throw Error("IT D365 connector failed; no snapshot published");
  }
  const payload = JSON.parse(raw, (key, v) =>
    ["PhysicalInventoryQuantity", "AvailablePhysicalQuantity"].includes(key) &&
    typeof v === "number"
      ? String(v)
      : v,
  );
  assert.ok(
    Array.isArray(payload.value) &&
      payload.value.length > 0 &&
      !payload["@odata.nextLink"],
  );
  assert.equal(payload["@odata.count"], payload.value.length);
  const dimensions = new Set();
  for (const r of payload.value) {
    assert.ok(r.dataAreaId === "ddc" && items.includes(r.ItemNumber));
    dimensions.add(JSON.stringify([r.ItemNumber, r.InventoryDimensionId]));
  }
  assert.equal(dimensions.size, payload.value.length);
  console.warn(
    "IT connector rows / declared",
    dimensions.size,
    payload["@odata.count"],
  );
  rows.push(...summarizeInventory(items, payload.value));
}
if (process.argv.includes("--compare")) {
  const prior = sql("SELECT item,payload FROM crm_inventory_cache");
  const compared = rows.filter((r) =>
    prior.some(
      (a) =>
        a.item === r.itemNumber &&
        JSON.stringify(JSON.parse(a.payload)) === JSON.stringify(r),
    ),
  );
  console.warn("CRM matches", compared.length, "of", rows.length);
  console.warn(
    rows.filter((r) =>
      ["1DD05012", "1DD05026", "1DD05028"].includes(r.itemNumber),
    ),
  );
}

const now = new Date().toISOString();
console.warn(
  "order lines",
  lines.length,
  "mapped",
  lines.filter((l) => inventoryCode(l.part)).length,
  "distinct",
  codes.length,
  "with stock",
  rows.filter((r) => r.stock != null).length,
  now,
);
if (process.argv.includes("--apply")) {
  const text = JSON.stringify(rows);
  assert.ok(!text.includes("'"));
  sql(
    "INSERT INTO crm_inventory_cache(item,read_at,payload) SELECT json_extract(value,'$.itemNumber'),'" +
      now +
      "',value FROM json_each('" +
      text +
      "') WHERE 1 ON CONFLICT(item) DO UPDATE SET read_at=excluded.read_at,payload=excluded.payload WHERE excluded.read_at>crm_inventory_cache.read_at",
  );
  const result = sql(
    "SELECT item,payload FROM crm_inventory_cache WHERE read_at='" + now + "'",
  );
  assert.equal(result.length, rows.length);
  for (const row of result)
    assert.deepEqual(
      JSON.parse(row.payload),
      rows.find((r) => r.itemNumber === row.item),
    );
  console.warn("verified", result.length);
}
