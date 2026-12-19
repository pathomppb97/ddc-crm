import assert from "node:assert/strict";
import { pbkdf2Sync, randomBytes, randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { convertV4MiniflareOptions, Miniflare } from "miniflare";
import { chromium } from "playwright";

// Exercise the production bundle against disposable workerd and D1 instances.
const repo = fileURLToPath(new URL("../", import.meta.url));
const assets = path.resolve(
  repo,
  process.env.DDC_FULFILLMENT_ASSETS || "dist-cloudflare",
);
const mime = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".woff2": "font/woff2",
};
await readFile(path.join(assets, "index.html"));
const bundle = await build({
  entryPoints: [path.join(repo, "cloudflare/worker.ts")],
  bundle: true,
  write: false,
  format: "esm",
  platform: "browser",
});
const createRuntime = () =>
  new Miniflare(
    convertV4MiniflareOptions({
      modules: true,
      script: bundle.outputFiles[0].text,
      rootPath: tmpdir(),
      name: "fulfillment-browser-check",
      port: 0,
      host: "127.0.0.1",
      cf: false,
      enableDevRegistry: false,
      unsafeEphemeralDurableObjects: true,
      compatibilityDate: "2026-11-30",
      compatibilityFlags: ["nodejs_compat"],
      d1Databases: { DB: randomUUID() },
      bindings: {
        ERP_READ_ENABLED: true,
        ERP_CLIENT_ID: it.D365FO_CLIENT_ID,
        ERP_TENANT_ID: it.D365FO_TENANT_ID,
        ERP_CLIENT_SECRET: it.D365FO_CLIENT_SECRET,
      },
      serviceBindings: {
        ASSETS: async (request) => {
          const pathname = decodeURIComponent(new URL(request.url).pathname);
          const file = path.resolve(
            assets,
            "." + (pathname === "/" ? "/index.html" : pathname),
          );
          if (!file.startsWith(assets + path.sep))
            return new Response(null, { status: 404 });
          try {
            return new Response(await readFile(file), {
              headers: {
                "Content-Type":
                  mime[path.extname(file)] ?? "application/octet-stream",
              },
            });
          } catch {
            return new Response(null, { status: 404 });
          }
        },
      },
    }),
  );

async function runSuite() {
  const runtime = createRuntime();
  let browser;
  try {
    browser = await chromium.launch({ headless: true });
    await exercisePages(runtime, browser);
  } finally {
    await browser?.close();
    await runtime.dispose();
  }
}

async function exercisePages(runtime, browser) {
  const db = await runtime.getD1Database("DB");
  const sql = await readFile(path.join(repo, "cloudflare/schema.sql"), "utf8");
  for (const statement of sql.split(";").filter((s) => s.trim()))
    await db.prepare(statement).run();
  const base = (await runtime.ready).origin;
  const failures = [];
  async function signIn(user, role, viewport, route = "/#/fulfillment") {
    const password = randomBytes(24).toString("hex");
    const salt = randomBytes(16).toString("hex");
    const hash = pbkdf2Sync(password, salt, 100000, 32, "sha256").toString(
      "hex",
    );
    await db
      .prepare(
        "INSERT INTO crm_accounts(username,role_key,salt,hash,created_at,updated_at) VALUES(?,?,?,?,0,0)",
      )
      .bind(user, role, salt, hash)
      .run();
    const context = await browser.newContext({ viewport });
    const page = await context.newPage();
    page.setDefaultTimeout(18000);
    page.on("pageerror", (err) => failures.push(err.message));
    await page.goto(base + route);
    await page.locator("input[name=username]").fill(user);
    await page.locator("input[name=password]").fill(password);
    await Promise.all([
      page.waitForResponse(
        (r) =>
          new URL(r.url()).pathname ===
            (route.startsWith("/#/?")
              ? "/api/crm/dashboard-history"
              : "/api/crm/fulfillment") &&
          r.request().method() === "GET" &&
          r.ok(),
        { timeout: 65000 },
      ),
      page.getByRole("button", { name: "เข้าสู่ระบบ", exact: true }).click(),
    ]);
    return page;
  }

  const vp = { width: 1440, height: 900 },
    sign = async (role) => {
      const page = await signIn(
        role === "super_admin" ? "sales-qa" : "audit-" + role.replace("_", "-"),
        role,
        vp,
      );
      await page.locator("#ff-list-title").waitFor();
      page.setDefaultTimeout(20000);
      return page;
    };
  const p = await sign("super_admin");

  const id = randomUUID();
  const order = {
    orderNo: "QA-READBACK",
    companyId: "1",
    orderDate: "2026-12-01",
    promisedDate: null,
    stage: "open",
    notes: "",
    prNumber: "",
    prStatus: "unassessed",
    customerOrder: { salesOrderNo: "SSO2620668" },
    lines: [
      {
        id: "L3",
        partNumber: "1DD05028",
        unit: "pcs",
        orderedQty: 16,
        allocatedQty: null,
        onHandQty: null,
        stockAsOf: null,
      },
    ],
    shipments: [],
  };
  await db
    .prepare(
      "INSERT INTO crm_fulfillment_orders (id,order_no_key,owner_id,revision,body,updated_at,updated_by,mutation_id) VALUES(?,?,1,1,?,?,?,?)",
    )
    .bind(
      id,
      order.orderNo,
      JSON.stringify(order),
      new Date().toISOString(),
      "QA",
      randomUUID(),
    )
    .run();
  const reads = {};
  p.on("response", (r) => {
    const u = new URL(r.url());
    if (u.pathname.startsWith("/api/erp/")) {
      reads[u.pathname] = (reads[u.pathname] ?? 0) + 1;
      console.warn(u.pathname, r.status());
    }
  });
  await p.goto(base + "/#/fulfillment?order=" + id);
  await p.reload();
  await p
    .getByText(/SPK2625669/)
    .first()
    .waitFor({ timeout: 55000 });
  await p
    .getByText(/คงคลังรวมทุกคลัง/)
    .first()
    .waitFor({ timeout: 45000 });
  assert.ok(!(await p.locator("main").innerText()).includes("ไม่ใช่ Live"));
  console.warn("Browser readback OK");
  await p.waitForTimeout(34000);
  assert.ok(reads["/api/erp/inventory"] >= 2);
  assert.deepEqual(failures, []);
  console.warn("Refresh OK", reads);
}
import { parseEnv } from "node:util";
const it = parseEnv(
  (
    await readFile(
      process.env.USERPROFILE +
        "/.codex/skills/d365fo-connection/.env.production",
      "utf8",
    )
  ).trim(),
);
assert.equal(
  new URL(it.D365FO_RESOURCE).origin,
  "https://ddcthailand.operations.dynamics.com",
);
await runSuite();
