import { format } from "node:util";
import assert from "node:assert/strict";
import { pbkdf2Sync, randomBytes, randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { convertV4MiniflareOptions, Miniflare } from "miniflare";
import { chromium } from "playwright";
const report = (...values) => process.stdout.write(format(...values) + "\n");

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
        ERP_READ_ENABLED: false,
        SO_TEST_CLIENT_ID: "mock",
        SO_TEST_CLIENT_SECRET: "mock",
      },
      outboundService: async (req) => {
        const u = new URL(req.url);
        if (u.hostname === "login.microsoftonline.com")
          return Response.json({ access_token: "fixture" });
        assert.equal(u.hostname, "ddc-test.sandbox.operations.dynamics.com");
        const entity = u.pathname.split("/").pop();
        if (req.method === "POST") {
          const data = await req.json();
          if (entity === "SalesOrderHeadersV2")
            header = { ...data, SalesOrderNumber: "QA-MOCK-R03" };
          else line = data;
          return Response.json(header, { status: 201 });
        }
        return Response.json({
          value:
            entity === "ReleasedProductsV2"
              ? [{ ItemNumber: "P1", SalesUnitSymbol: "EA" }]
              : entity === "CustomersV3"
                ? [
                    {
                      CustomerAccount: "QA1",
                      InvoiceAccount: "QA1",
                      OnHoldStatus: "No",
                      SiteId: "S",
                      WarehouseId: "W",
                    },
                  ]
                : entity === "CustomerPostalAddresses"
                  ? [{ AddressLocationId: "L1", AddressStreet: "Sample" }]
                  : [entity === "SalesOrderLines" ? line : header].filter(
                      Boolean,
                    ),
        });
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

const names = [
  "โรงงานน้ำตาลตัวอย่าง",
  "บริษัท ตัวอย่างแทรกเตอร์",
  "อู่รถตัดอ้อย QA Part & Service",
  "บริษัท ตัวอย่าง แมชชีนเนอรี่",
  "ร้านตัวอย่างอะไหล่",
];
const numbers = [
  "LINE-20261212-1057",
  "LINE-20261211-1754",
  "LINE-20261211-1533",
  "LINE-20261209-1602",
  "LINE-20261208-1942",
];
const products = [
  ["ใบมีดตัดโคนอ้อย 5 มม. 20°", 50],
  ["ใบมีดสับท่อน CASE 65×845×8 มม.", 16],
  ["ใบมีดตัดโคนอ้อย 4 มม. (รอยืนยันมุม)", 50],
];

async function seedViews(db) {
  const owner = await db
    .prepare("SELECT id FROM crm_accounts WHERE username = 'sales-qa'")
    .first("id");
  assert.ok(owner);
  const records = Array.from({ length: 16 }, (_, i) => {
    const date = numbers[i]?.slice(5, 13);
    const orderDate = date
      ? date.replace(/^(\d{4})(\d{2})(\d{2})$/, "$1-$2-$3")
      : new Date(Date.UTC(2026, 11, 12 - i)).toISOString().slice(0, 10);
    const items =
      i === 4
        ? products
        : i === 0
          ? [["ใบมีดตัดโคนอ้อย 5 มม. 16°", 2000]]
          : Array.from({ length: [1, 1, 4, 2][i] ?? 1 }, (_, j) => [
              j
                ? `ชิ้นส่วน QA-${i}-${j}`
                : i === 1
                  ? "Safety CASE FG17"
                  : "ใบมีดตัดโคนอ้อย",
              10 + j,
            ]);
    return {
      orderNo: numbers[i] ?? `QA-FULFILLMENT-${i}`,
      orderDate,
      stage: i === 8 ? "on_hold" : "open",
      companyId: String(90000 + i),
      promisedDate: i === 10 ? "2026-12-22" : null,
      etaDate: null,
      notes:
        i === 0
          ? "LINE • บันทึกต้นทางสำหรับทดสอบ"
          : "บันทึกตรวจสอบหน้ารายละเอียด",
      customerOrder:
        i === 0
          ? {
              contact: "คุณตัวอย่าง",
              deliveryRequest: "ต้นเดือน ม.ค. 2570",
              requirements:
                "สลักโลโก้กลุ่มตัวอย่างด้วยเลเซอร์บนใบมีดทั้ง 2,000 ใบ",
              nextStep:
                "ติดตามการขึ้นทะเบียนผู้ขายและใบสั่งซื้อจากลูกค้า (PO) ก่อนจัดส่ง",
            }
          : i === 3
            ? { salesOrderNo: "SSO-042", contact: "คุณทดสอบ" }
            : i === 4
              ? {
                  contact: "คุณตัวอย่างร้าน",
                  deliveryRequest: "ประมาณ 20–21 ธ.ค. 2569",
                  requirements: "ทดลองใช้และเพิ่มใบมีด 4 มม. 50 ใบ",
                  nextStep: "ยืนยันมุมใบมีดก่อนจัดสินค้า",
                }
              : undefined,
      prStatus: "unassessed",
      prNumber: "",
      poNumber: "",
      shipments: [],
      lines: items.map(([partNumber, orderedQty], index) => ({
        id: `qa-${i}-${index}`,
        partNumber,
        orderedQty,
        unit: "pcs",
        allocatedQty: null,
        onHandQty: null,
        stockAsOf: null,
        prQty: null,
      })),
    };
  });
  await db.batch(
    records.flatMap((order, i) => {
      const id = randomUUID();
      const company = {
        id: Number(order.companyId),
        name: names[i] ?? `ลูกค้าทดสอบ ${i}`,
      };
      return [
        db
          .prepare(
            "UPDATE crm_collections SET body=json_insert(body,'$[#]',json(?)) WHERE name='companies'",
          )
          .bind(JSON.stringify(company)),
        db
          .prepare(
            `INSERT INTO crm_fulfillment_orders
        (id, order_no_key, owner_id, revision, body, updated_at, updated_by, mutation_id)
        VALUES (?, ?, ?, 1, ?, '2026-12-15T02:49:00Z', 'sales-qa', ?)`,
          )
          .bind(id, order.orderNo, owner, JSON.stringify(order), randomUUID()),
        db
          .prepare(
            `INSERT INTO crm_fulfillment_history
        (order_id, revision, action, actor_id, actor_username, body, created_at)
        SELECT id, revision, 'order_created', owner_id, updated_by, body, updated_at
        FROM crm_fulfillment_orders WHERE id=?`,
          )
          .bind(id),
      ];
    }),
  );
  return records;
}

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

async function exercisePages(runtime, browser, _viewsOnly) {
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
  await seedViews(db);
  await p.reload();
  await p.locator("#ff-list-title").waitFor();
  await p.getByRole("button", { name: /บันทึกออเดอร์เดิม/ }).click();
  report(
    "08",
    await p
      .locator("main input:visible,main select:visible,main textarea:visible")
      .count(),
  );
  await p.reload();
  await p
    .getByRole("button", { name: /สรุปสต็อก/ })
    .first()
    .click();
  report(
    "09",
    await p
      .getByRole("dialog")
      .innerText()
      .then((s) => s.slice(0, 65)),
  );
  await p.goto(base + "/#/work?step=05.01");
  await p.locator(".wc-step").first().waitFor();
  assert.equal(await p.locator(".wc-step").count(), 6);
  await p.goto(base + "/#/work");
  await p.locator(".wc-inbox a.wc-item").first().waitFor();
  assert.equal(
    await p.locator("main aside,main input[type=search],.wc-route").count(),
    0,
  );
  await p.mouse.move(0, 0);
  await p.screenshot({
    path: "../outputs/R03-Audit/inbox.png",
    fullPage: true,
  });
  await p.getByRole("button", { name: /ส่งมอบ 16/ }).click();
  assert.equal(await p.locator("a.wc-item").count(), 10);
  await p.locator(".wc-inbox a.wc-item").first().click();
  await p.locator(".ff-detail").waitFor();
  await p.goto(base + "/#/work");
  await p.locator("a.wc-item").first().waitFor();
  await p.setViewportSize({ width: 390, height: 844 });
  await p.waitForTimeout(300);
  await p.screenshot({
    path: "../outputs/R03-Audit/inbox-mobile.png",
    fullPage: false,
  });
  report(
    "Mobile overflow",
    await p.evaluate(
      () =>
        globalThis.document.documentElement.scrollWidth - globalThis.innerWidth,
    ),
  );
  const sales = await sign("sales_rep");
  await sales.getByRole("button", { name: "คำร้อง SO", exact: true }).click();
  await sales.getByRole("button", { name: /\+ คำร้อง/ }).click();
  const form = sales
    .locator("form")
    .filter({ has: sales.locator("#fc-products") });
  await form.locator("select option").nth(1).waitFor({ state: "attached" });
  await form.locator("select").selectOption({ index: 1 });
  for (const [i, v] of [
    [2, "Test address"],
    [3, "QA"],
    [4, "P1"],
    [5, "Fixture"],
    [6, "5"],
    [7, "EA"],
  ])
    await form.locator("fieldset input").nth(i).fill(v);
  await form.getByRole("button", { name: /ส่งคำร้อง/ }).click();
  await sales.locator("article").first().waitFor();
  report(
    "Sales sent forecast",
    await db.prepare("SELECT COUNT(*) FROM crm_forecasts").first("COUNT(*)"),
  );
  const admin = await sign("sales_admin");
  await admin.getByRole("button", { name: "คำร้อง SO", exact: true }).click();
  report("admin view", (await admin.locator("main").innerText()).slice(0, 350));
  for (const [k, v] of Object.entries({
    qty: "1",
    date: "2027-03-21",
    confirmation: "QA call",
    account: "QA1",
  }))
    await admin.locator("article [name=" + k + "]").fill(v);
  await admin
    .getByRole("button", { name: "ตรวจ D365 Test", exact: true })
    .click();
  await admin.locator("article select[name=location]").selectOption("L1");
  await admin.locator("article input[type=checkbox]").check();
  await admin.locator("article form button").last().click();
  await admin
    .locator("article")
    .getByText(/รอ Sales Manager/)
    .first()
    .waitFor();
  report("admin sent, no ERP post", !!header);
  const manager = await sign("sales_manager");
  await manager.getByRole("button", { name: "คำร้อง SO", exact: true }).click();
  manager.on("dialog", async (d) => d.accept());
  await manager.locator("button[value=approve]").click();
  await manager.getByText(/ERP TEST SO: QA-MOCK-R03/).waitFor();
  report("approved", line.OrderedSalesQuantity, line.RequestedReceiptDate);
  await manager.getByRole("button", { name: "ทะเบียนและจัดส่ง" }).click();
  await manager.locator("summary").filter({ hasText: "QA-MOCK-R03" }).waitFor();
  report(
    "trace before reload",
    await manager.locator("summary").filter({ hasText: "QA-MOCK-R03" }).count(),
  );
  await sales.reload();
  await sales.getByText(/ERP TEST SO: QA-MOCK-R03/).waitFor();
  await sales.getByRole("button", { name: "ทะเบียนและจัดส่ง" }).click();
  await sales.locator("summary").filter({ hasText: "QA-MOCK-R03" }).waitFor();
  report(
    "trace after reload",
    await sales.locator("summary").filter({ hasText: "QA-MOCK-R03" }).count(),
    "register",
    await db
      .prepare("select count(*) n from crm_fulfillment_orders")
      .first("n"),
  );
  report("errors", failures.length);
}
let header, line;
await runSuite(true);
