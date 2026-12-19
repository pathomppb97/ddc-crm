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

  const p = await signIn("sales-qa", "super_admin", {
    width: 1440,
    height: 900,
  });
  await p.locator("#ff-list-title").waitFor();
  await seedViews(db);
  const id = await db
    .prepare("SELECT id FROM crm_fulfillment_orders LIMIT 1")
    .first("id");
  const ids = Object.fromEntries(
    (
      await db
        .prepare(
          "SELECT name,json_extract(body,'$[0].id') as id FROM crm_collections",
        )
        .all()
    ).results.map((r) => [r.name, r.id]),
  );
  const { writeFileSync } = await import("node:fs");
  const { files } = JSON.parse(await readFile("../outputs/R03-Audit/map.json"));
  const out = [];
  const routes = [
    "login",
    "",
    "fulfillment",
    ...Array(5).fill("fulfillment?order=" + id),
    "fulfillment",
    "fulfillment",
    "field-visit",
    "timeline",
    "catalog",
    "calendar",
    "profile",
    "settings",
    "import",
    "changelog",
    "permissions",
    "lan-account",
  ];
  const snap = async (page) =>
    page.evaluate(() => {
      const root =
        globalThis.document.querySelector("[role=dialog]") ||
        globalThis.document.querySelector("main") ||
        globalThis.document.body;
      const fields = [
        ...root.querySelectorAll(
          "input:not([type=hidden]),select,textarea,[role=combobox]",
        ),
      ].filter((e) => e.getClientRects().length);
      return {
        text: root.innerText.slice(0, 160),
        fields: fields.map(
          (e) =>
            e.labels?.[0]?.innerText?.split("\n")[0]?.slice(0, 60) ||
            e.getAttribute("aria-label") ||
            e.placeholder ||
            e.name ||
            e.type,
        ),
        required: fields.filter(
          (e) => e.required || e.getAttribute("aria-required") === "true",
        ).length,
        buttons: [...root.querySelectorAll("button,a")]
          .filter((e) => e.getClientRects().length)
          .map((e) => e.innerText || e.title || e.getAttribute("aria-label"))
          .filter(Boolean)
          .slice(0, 20),
        overflow:
          globalThis.document.documentElement.scrollWidth >
          globalThis.innerWidth + 1,
      };
    });
  for (const [i, file] of files.entries()) {
    let route = routes[i],
      page = p;
    if (i >= 20) {
      const [, name, num] = file.split("-");
      route =
        name +
        ["", "", "/create", "/" + ids[name] + "/show", "/" + ids[name]][num];
      if (+num >= 3 && ids[name] == null) {
        out.push({ file, route: name + "/:id", error: "No fixture ID" });
        continue;
      }
    }
    try {
      if (i === 0) {
        page = await browser.newPage();
        await page.goto(base);
        await page.locator("input[name=username]").waitFor();
      } else {
        if (i === 1 || i === 2 || i === 3 || i === 8 || i > 9) {
          await p.goto(base + "/#/" + route);
          if (i === 2 || i === 8 || i === 9) await p.reload();
          await p.waitForTimeout(i < 10 ? 950 : 350);
        }
        if (i === 9) {
          await p.goto(base + "/#/fulfillment");
          await p.reload();
        }
        if (i === 3) await p.locator(".ff-detail").waitFor({ timeout: 4000 });
        if (i >= 4 && i <= 6)
          await p
            .getByRole("tab", {
              name: ["จัดซื้อ PR / PO", "การจัดส่ง", "บันทึกและประวัติ"][i - 4],
            })
            .click({ timeout: 2000 });
        if (i === 7 || i === 8 || i === 9)
          await p
            .getByRole("button", {
              name: [/แก้ไขงาน/, /บันทึกออเดอร์เดิม/, /สรุปสต็อก/][i - 7],
            })
            .first()
            .click({ timeout: 2500 });
        await p.waitForTimeout(140);
      }
      let v = await snap(page);
      if (
        !v.text.trim() ||
        /กำลังโหลด/.test(v.text) ||
        (i >= 20 && /-[24]-/.test(file) && !v.fields.length)
      ) {
        await page.waitForTimeout(700);
        v = await snap(page);
      }
      out.push({
        file,
        route: i === 3 || (i >= 4 && i <= 7) ? "fulfillment?order=:id" : route,
        actual: page.url().split("#/")[1]?.replace(id, ":id"),
        ...v,
      });
      if (i === 9) await p.keyboard.press("Escape");
    } catch (e) {
      out.push({ file, route, error: e.message.split("\n")[0] });
    }
    writeFileSync(
      "../outputs/R03-Audit/final.json",
      JSON.stringify({ out, failures }),
    );
    if (i % 20 === 0) report(i, file, out.at(-1).fields?.length);
  }
}
await runSuite(true);
