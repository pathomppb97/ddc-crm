// Read-only preview of what the customer address sync would change.
// Usage: node scripts/preview-customer-addresses.mjs <env-file> <out.csv>
import { execFileSync } from "node:child_process";
import { readFile, writeFile } from "node:fs/promises";
import { parseEnv } from "node:util";
import {
  accountOf,
  planCustomerAddresses,
  readD365Addresses,
} from "../cloudflare/customerAddresses.ts";

const [envFile, out] = process.argv.slice(2);
if (!envFile || !out) throw Error("Usage: <env-file> <out.csv>");
const env = parseEnv(await readFile(envFile, "utf8"));
const collection = (name) => {
  const stdout = execFileSync(
    process.execPath,
    [
      "node_modules/wrangler/bin/wrangler.js",
      "d1",
      "execute",
      "ddc-crm-main",
      "--remote",
      "--json",
      "--command",
      `SELECT body FROM crm_collections WHERE name='${name}'`,
    ],
    { encoding: "utf8", maxBuffer: 16 * 1024 * 1024 },
  );
  return JSON.parse(JSON.parse(stdout)[0].results[0]?.body ?? "[]");
};

const resource = new URL(env.D365FO_RESOURCE).origin;
if (resource !== "https://ddcthailand.operations.dynamics.com")
  throw Error("Unexpected D365 host");
const auth = await fetch(
  `https://login.microsoftonline.com/${env.D365FO_TENANT_ID}/oauth2/v2.0/token`,
  {
    method: "POST",
    body: new URLSearchParams({
      grant_type: "client_credentials",
      client_id: env.D365FO_CLIENT_ID,
      client_secret: env.D365FO_CLIENT_SECRET,
      scope: resource + "/.default",
    }),
  },
);
if (!auth.ok) throw Error("Token request failed: " + auth.status);
const token = (await auth.json()).access_token;

const companies = collection("companies");
const accounts = [...new Set(companies.flatMap((c) => accountOf(c) ?? []))];
const plan = planCustomerAddresses(
  companies,
  collection("company_addresses"),
  [],
  await readD365Addresses(token, AbortSignal.timeout(60000), accounts.sort()),
);
const names = new Map(companies.map((c) => [c.id, c.name]));
const filled = new Set(plan.filled.map((c) => c.id));
const cell = (v) => '"' + String(v ?? "").replaceAll('"', '""') + '"';
const lines = [
  [
    "customer_id",
    "customer",
    "type",
    "primary",
    "fills_customer_address",
    "address",
    "crm_city",
    "d365_city",
    "province",
    "zipcode",
  ],
  ...plan.added.map((a) => [
    a.company_id,
    names.get(a.company_id),
    a.address_type,
    a.is_primary ? "yes" : "",
    a.is_primary && filled.has(a.company_id) ? "yes" : "",
    a.address,
    companies.find((c) => c.id === a.company_id)?.city,
    a.city,
    a.province,
    a.zipcode,
  ]),
];
await writeFile(
  out,
  "\uFEFF" + lines.map((row) => row.map(cell).join(",")).join("\r\n"),
);
const summary = {
  linkedAccounts: accounts.length,
  customersWithAddress: new Set(plan.added.map((a) => a.company_id)).size,
  addresses: plan.added.length,
  customerBlocksFilled: plan.filled.length,
  cityDiffers: lines
    .slice(1)
    .filter((r) => r[6] && r[7] && !r[7].includes(r[6])).length,
};
process.stdout.write(JSON.stringify(summary) + "\n");
