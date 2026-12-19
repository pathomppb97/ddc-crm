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
                ? [{}]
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
      page.setDefaultTimeout(5500);
      return page;
    };
  const p = await sign("super_admin");
  await seedViews(db);
  await p.reload();
  await p.locator("#ff-list-title").waitFor();

  const { writeFileSync } = await import("node:fs");
  const routes = [
    "",
    "companies",
    "companies/create",
    "field-visit",
    "calendar",
    "action_items/create",
    "customer_samples",
    "deals",
    "rfqs/create",
    "quotations/create",
    "fulfillment",
    "service_cases/create",
    "dev_projects/create",
    "dev_project_samples/create",
    "products/create",
    "catalog",
    "machine_models/create",
    "dealer_networks/create",
    "permissions",
    "lan-account",
    "erp-integration",
  ];
  const out = {};
  const jobs = ["sales_rep", "sales_engineer", "sales_admin", "sales_manager"];
  for (const role of jobs) {
    const page = await sign(role);
    out[role] = [];
    for (const route of routes) {
      try {
        await page.goto(base + "/#/" + route);
        await page.waitForTimeout(500);
        const result = await page.evaluate(() => {
          const m =
            globalThis.document.querySelector("main") ||
            globalThis.document.body;
          return {
            title: m.innerText.trim().slice(0, 80),
            inputs: m.querySelectorAll(
              "input:not([type=hidden]),textarea,select",
            ).length,
            actions: [...m.querySelectorAll("button")]
              .map((x) => x.innerText)
              .filter((a) =>
                /บันทึก|ส่งคำ|สร้าง|เพิ่มข้อมูล|สมัคร|อนุมัติ|Forecast/.test(a),
              )
              .slice(0, 4),
          };
        });
        out[role].push({ route, to: page.url().split("#/")[1], ...result });
      } catch {
        out[role].push({ route, error: true });
      }
    }
    report(role, out[role].length);
    writeFileSync("../outputs/R03-Audit/roles-final.json", JSON.stringify(out));
    await page.close();
  }
}
let header, line;
await runSuite(true);
