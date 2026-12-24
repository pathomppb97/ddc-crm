import assert from "node:assert/strict";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { convertV4MiniflareOptions, Miniflare } from "miniflare";

const origin = "https://crm.example.test";
const load = (path) => readFile(new URL(path, import.meta.url), "utf8");

export async function fixture(t, bindings = {}, outboundService) {
  const bundle = await build({
    entryPoints: [fileURLToPath(new URL("./worker.ts", import.meta.url))],
    format: "esm",
    platform: "browser",
    bundle: true,
    write: false,
    logLevel: "silent",
  });
  const runtime = new Miniflare(
    convertV4MiniflareOptions({
      bindings,
      ...(outboundService ? { outboundService } : {}),
      modules: true,
      script: bundle.outputFiles[0].text,
      rootPath: tmpdir(),
      name: "ddc-crm-worker-test",
      host: "127.0.0.1",
      port: 0,
      cf: false,
      enableDevRegistry: false,
      unsafeEphemeralDurableObjects: true,
      compatibilityDate: "2026-11-30",
      compatibilityFlags: ["nodejs_compat"],
      d1Databases: { DB: randomUUID() },
    }),
  );
  t.after(() => runtime.dispose());
  const db = await runtime.getD1Database("DB");
  const schema = await load("./schema.sql");
  const migration =
    (await load("./migrations/0004_fulfillment.sql")).trim() +
    "\n\n" +
    (await load("./migrations/0005_forecasts.sql")).trim() +
    "\n\n" +
    (await load("./migrations/0006_so_requests.sql")).trim() +
    "\n\n" +
    (await load("./migrations/0007_test_so_trace.sql")).trim() +
    "\n\n" +
    (await load("./migrations/0008_inventory_cache.sql")).trim() +
    "\n\n" +
    (await load("./migrations/0009_erp_sales_orders.sql")).trim() +
    "\n\n" +
    (await load("./migrations/0010_so_request_delete.sql")).trim() +
    "\n\n" +
    (await load("./migrations/0011_erp_delivery.sql")).trim();
  assert.ok(
    schema
      .replaceAll("\r\n", "\n")
      .trimEnd()
      .endsWith(migration.replaceAll("\r\n", "\n")),
    "fresh schema matches the additive migration",
  );
  for (const statement of (schema + "\n" + migration)
    .split(";")
    .filter((s) => s.trim())) {
    await db.prepare(statement).run();
  }
  const tokens = {};
  for (const [index, [name, role]] of Object.entries({
    seller: "sales_rep",
    other: "sales_rep",
    manager: "sales_manager",
    reviewer: "system_admin",
    admin: "super_admin",
    viewer: "read_only",
    restricted: "marketing",
    salesAdmin: "sales_admin",
    engineer: "sales_engineer",
    salesAdmin2: "sales_admin",
  }).entries()) {
    const id = index + 1;
    tokens[name] = randomBytes(32).toString("hex");
    await db
      .prepare(
        "INSERT INTO crm_accounts(id,username,role_key,salt,hash,created_at,updated_at) VALUES (?,?,?,'','',0,0)",
      )
      .bind(id, name, role)
      .run();
    await db
      .prepare(
        "INSERT INTO crm_sessions(token,account_id,expires) VALUES(?,?,?)",
      )
      .bind(
        createHash("sha256").update(tokens[name]).digest("hex"),
        id,
        Math.floor(Date.now() / 1000) + 3600,
      )
      .run();
  }
  const ref = JSON.parse(await load("../src/ddc/demo/referenceData.json"));
  for (const [name, rows] of [
    ["role_permissions", ref.role_permissions],
    ["companies", [{ id: 21, name: "Test customer" }]],
  ]) {
    await db
      .prepare(
        "INSERT INTO crm_collections(name,body,updated_at) VALUES(?,?,0)",
      )
      .bind(name, JSON.stringify(rows))
      .run();
  }
  const request = async (name, method, path, body, expected) => {
    const response = await runtime.dispatchFetch(origin + path, {
      method,
      headers: {
        Origin: origin,
        ...(name ? { Cookie: "__Host-ddc_crm_session=" + tokens[name] } : {}),
        ...(body ? { "Content-Type": "application/json" } : {}),
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
    const text = await response.text();
    if (expected === "inspect")
      return { status: response.status, ...JSON.parse(text) };
    if (Array.isArray(expected)) {
      assert.ok(
        expected.includes(response.status),
        method + " " + path + ": " + text,
      );
      return response.status;
    }
    assert.equal(response.status, expected, method + " " + path + ": " + text);
    return text ? JSON.parse(text) : undefined;
  };
  return { db, request, runtime };
}
