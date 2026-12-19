import assert from "node:assert/strict";
import { pbkdf2Sync, randomBytes, randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { convertV4MiniflareOptions, Miniflare } from "miniflare";
import { chromium } from "playwright";
import { verifyDashboardBrowser } from "./verify-dashboard-browser.mjs";
import { verifyDashboardCharts } from "./verify-dashboard-charts.mjs";
import { verifyFulfillmentViews } from "./verify-fulfillment-views.mjs";

// Exercise the production bundle against disposable workerd and D1 instances.
const repo = fileURLToPath(new URL("../", import.meta.url));
const assets = path.resolve(
  repo,
  process.env.DDC_FULFILLMENT_ASSETS || "dist-cloudflare",
);
const operationsOnly = process.env.DDC_OPERATIONS_TEST === "1";
const queueOnly = process.env.DDC_QUEUE_TEST === "1";
const catalogOnly = process.env.DDC_CATALOG_TEST === "1";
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
      bindings: { ERP_READ_ENABLED: false },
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

// The reference views and the operational workflow each need an empty register.
await runSuite(true);
if (
  !queueOnly &&
  !catalogOnly &&
  !operationsOnly &&
  process.env.DDC_FULFILLMENT_ONLY !== "1"
)
  await runSuite(false);

async function runSuite(viewsOnly) {
  const runtime = createRuntime();
  let browser;
  try {
    browser = await chromium.launch({ headless: true });
    await exercisePages(runtime, browser, viewsOnly);
  } finally {
    await browser?.close();
    await runtime.dispose();
  }
}

async function exercisePages(runtime, browser, viewsOnly) {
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
  const btn = (p, name) => p.getByRole("button", { name, exact: true });
  const label = (p, name) => p.getByLabel(name, { exact: true });
  if (queueOnly) {
    const { verifyQueue } = await import("./verify-queue.mjs");
    await verifyQueue({ signIn, base, db });
    assert.deepEqual(failures, []);
    return;
  }
  if (catalogOnly) {
    const { verifyCatalogMedia } = await import("./verify-catalog-media.mjs");
    await verifyCatalogMedia({ signIn, base, db, repo });
    assert.deepEqual(failures, []);
    return;
  }
  if (operationsOnly) {
    const { verifyOperations } = await import("./verify-operations.mjs");
    await verifyOperations({ signIn, base, db, repo });
    assert.deepEqual(failures, []);
    return;
  }
  if (viewsOnly) {
    const page = await signIn("sales-qa", "super_admin", {
      width: 1586,
      height: 992,
    });
    await verifyFulfillmentViews(page, base, db);
    const reader = await signIn("review-qa", "read_only", {
      width: 1024,
      height: 768,
    });
    await reader.locator(".ff-table").waitFor();
    assert.equal(await btn(reader, "เปิดงานใหม่").count(), 0);
    await btn(reader, "ร้านตัวอย่างอะไหล่").click();
    await reader.locator(".ff-detail .ff-lines").waitFor();
    assert.equal(await btn(reader, "แก้ไขงาน").count(), 0);
    assert.equal(await btn(reader, "ตรวจสอบสต็อก").count(), 0);
    process.stdout.write(
      "PASS: read-only order browsing without create, edit or stock entry controls\n",
    );
    if (process.env.DDC_WORKSPACE_AUDIT) {
      const { verifyWorkspaceUx } = await import("./verify-workspace-ux.mjs");
      const workspace = await signIn("workspace-qa", "super_admin", {
        width: 1440,
        height: 900,
      });
      await verifyWorkspaceUx(
        workspace,
        reader,
        base,
        process.env.DDC_WORKSPACE_AUDIT,
      );
    }
    assert.deepEqual(failures, []);
    return;
  }
  const admin = await signIn("workflow-approver", "super_admin", {
    width: 1440,
    height: 1000,
  });
  const sales = await signIn("workflow-sales", "sales_rep", {
    width: 390,
    height: 844,
  });
  await btn(sales, "เปิดงานใหม่").click();
  assert.equal(await label(sales, "สถานะ PR").inputValue(), "unassessed");
  const company = sales.getByRole("combobox", { name: /^ลูกค้า \*/ });
  await company.locator("option").nth(1).waitFor({ state: "attached" });
  const companyId = await company
    .locator("option")
    .nth(1)
    .getAttribute("value");
  await company.selectOption(companyId);
  await label(sales, "เลขที่ Order *").fill("QA-DELIVERY-01");
  await label(sales, "วันที่รับ Order *").fill("2025-06-01");
  await label(sales, "กำหนดถึงลูกค้าตามสัญญา").fill("2025-06-06");
  await label(sales, "คาดว่าจะถึงลูกค้าล่าสุด (ETA)").fill("2025-06-08");
  await label(sales, "รหัสพาร์ท *").fill("QA-PART");
  await label(sales, "จำนวนสั่ง *").fill("10");
  await label(sales, "หน่วย *").fill("pcs");
  await label(sales, "คงคลังที่ตรวจนับ").fill("12");
  await label(sales, "จัดสรรสะสมให้งานนี้").fill("6");
  await label(sales, "วันที่ตรวจสต็อก").fill("2025-06-01");
  await label(sales, "สถานะ PR").selectOption("draft");
  await label(sales, "เลขที่ PR").fill("QA-PR-01");
  await sales.getByLabel(/จำนวนขอซื้อ/).fill("4");

  async function mutate(page, name, method) {
    const [response] = await Promise.all([
      page.waitForResponse(
        (r) =>
          new URL(r.url()).pathname.startsWith("/api/crm/fulfillment") &&
          r.request().method() === method,
      ),
      btn(page, name).click(),
    ]);
    const result = await response.json();
    assert.ok(response.ok(), result.error ?? String(response.status()));
    return result.record;
  }
  const original = await mutate(sales, "บันทึกงาน", "POST");
  assert.equal(original.data.lines[0].prQty, 4);
  const openOrder = base + "/#/fulfillment?order=" + original.id;
  const edit = (p) => btn(p, "แก้ไขงาน").click();
  const save = (p) => mutate(p, "บันทึกงาน", "PUT");
  await edit(sales);
  await label(sales, "สถานะ PR").selectOption("submitted");
  assert.equal((await save(sales)).data.prStatus, "submitted");
  await admin.goto(openOrder);
  await admin.reload();
  await admin.getByRole("tab", { name: "จัดซื้อ PR / PO" }).click();
  await btn(admin, "อนุมัติ PR").click();
  await label(admin, "ความเห็นผู้อนุมัติ").fill(
    "Checked shortage against the requisition",
  );
  const approved = await mutate(admin, "ยืนยันอนุมัติ PR", "POST");
  assert.equal(approved.data.prStatus, "approved");
  await sales.reload();
  await edit(sales);
  await label(sales, "สถานะ PR").selectOption("ordered");
  await label(sales, "เลขที่ PO").fill("QA-PO-01");
  await save(sales);
  await edit(sales);
  await label(sales, "สถานะ PR").selectOption("received");
  await label(sales, "จัดสรรสะสมให้งานนี้").fill("10");
  await btn(sales, "เพิ่มเที่ยวส่ง").click();
  await label(sales, "เลขใบส่งของ / Tracking *").fill("QA-DN-01");
  await label(sales, "จำนวนที่ส่ง *").fill("6");
  await label(sales, "วันที่ส่งจริง *").fill("2025-06-04");
  await label(sales, "วันที่ลูกค้ารับจริง").fill("2025-06-05");
  await save(sales);
  await sales.getByText("ลูกค้ารับบางส่วน", { exact: true }).first().waitFor();
  await edit(sales);
  await btn(sales, "เพิ่มเที่ยวส่ง").click();
  await label(sales, "เลขใบส่งของ / Tracking *").nth(1).fill("QA-DN-02");
  await label(sales, "จำนวนที่ส่ง *").nth(1).fill("4");
  await label(sales, "วันที่ส่งจริง *").nth(1).fill("2025-06-07");
  await label(sales, "วันที่ลูกค้ารับจริง").nth(1).fill("2025-06-08");
  await save(sales);
  await admin.reload();
  await admin.getByRole("tab", { name: "การจัดส่ง", exact: true }).click();
  await admin.getByText("ลูกค้ารับครบ", { exact: true }).first().waitFor();
  for (const [name, duration] of [
    ["ตามสัญญา", "5 วัน"],
    ["คาดการณ์", "7 วัน"],
    ["ใช้จริงถึงรับครบ", "7 วัน"],
    ["เลยกำหนดสัญญา", "2 วัน"],
  ]) {
    const value = admin
      .locator("dt")
      .filter({ hasText: new RegExp("^" + name + "$") })
      .locator("+ dd");
    assert.equal(await value.textContent(), duration);
  }
  const record = (
    await (
      await admin.request.get(base + "/api/crm/fulfillment/" + original.id)
    ).json()
  ).record;
  assert.deepEqual(
    record.data.shipments.map((s) => s.quantity),
    [6, 4],
  );
  assert.equal(record.data.prStatus, "received");
  assert.equal(record.revision, 6);
  await admin
    .locator(`a[href$="/companies/${encodeURIComponent(companyId)}/show"]`)
    .first()
    .click();
  await admin
    .getByRole("link", { name: "ติดตามออเดอร์ลูกค้ารายนี้", exact: true })
    .click();
  await btn(admin, "สรุปสต็อกตามพาร์ท").click();
  const stock = admin.getByRole("region", { name: "Stock ตามรหัสสินค้า" });
  await stock.getByText("QA-PART · pcs", { exact: true }).waitFor();
  await admin.keyboard.press("Escape");
  await admin.getByRole("dialog").waitFor({ state: "hidden" });
  await verifyDashboardBrowser(admin, base);
  await verifyDashboardCharts(admin, sales, base, db);
  const december = "/#/?from=2026-12-01&to=2026-12-31";
  const linked = await signIn(
    "chart-review",
    "super_admin",
    { width: 390, height: 844 },
    december,
  );
  const linkedPair = linked.getByTestId("dashboard-chart-pair");
  await linkedPair
    .getByRole("button", { name: /2026-12.*ไม่มีข้อมูลบิล/ })
    .waitFor();
  await linkedPair.getByRole("table").waitFor();
  assert.equal(linked.url(), base + december);
  assert.equal(
    await linkedPair.getByRole("button", { name: /2026-11/ }).count(),
    0,
  );
  assert.ok(
    await linked.evaluate(
      () =>
        globalThis.document.documentElement.scrollWidth <=
        globalThis.innerWidth,
    ),
    "Mobile billing comparison overflows horizontally",
  );
  process.stdout.write(
    "PASS: December dashboard link survives sign-in and both series fit a 390px viewport\n",
  );
  assert.ok(
    await sales.evaluate(
      () =>
        globalThis.document.documentElement.scrollWidth <=
        globalThis.innerWidth,
    ),
    "Mobile content overflows horizontally",
  );
  assert.deepEqual(failures, []);
  process.stdout.write(
    "PASS: three browser sessions, mobile order entry, separate PR approval, PO, two receipts, 7 calendar days to receipt, 2 days late, shared reload and six D1 revisions\n",
  );
}
