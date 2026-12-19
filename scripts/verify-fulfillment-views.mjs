import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import path from "node:path";

// Synthetic customers and orders for the disposable workerd instance only.
// Keep the reference dates, line counts and quantities stable across runs.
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

async function capture(page, name) {
  await page.mouse.move(0, 0);
  const bounds = await page.evaluate(async () => {
    const { document } = globalThis;
    await document.fonts.ready;
    document.activeElement?.blur();
    globalThis.scrollTo(0, 0);
    const content = document.querySelector(".ff-page");
    return {
      viewport: globalThis.innerWidth,
      document: document.documentElement.scrollWidth,
      pageWidth: content.clientWidth,
      pageScroll: content.scrollWidth,
    };
  });
  assert.ok(
    bounds.document <= bounds.viewport &&
      bounds.pageScroll <= bounds.pageWidth + 1,
    `${name ?? page.url()} overflows horizontally: ${JSON.stringify(bounds)}`,
  );
  if (name && process.env.DDC_FULFILLMENT_CAPTURES) {
    await page.screenshot({
      path: path.resolve(process.env.DDC_FULFILLMENT_CAPTURES, name + ".png"),
      fullPage: bounds.viewport > 390,
      animations: "disabled",
    });
  }
}

async function checkFilterWidths(page) {
  for (const width of [320, 360, 390, 550, 768, 1024, 1280, 1536, 1920]) {
    await page.setViewportSize({ width, height: 844 });
    const clipped = await page
      .locator(".ff-filters select")
      .evaluateAll(async (selects) => {
        await globalThis.document.fonts.ready;
        const canvas = globalThis.document
          .createElement("canvas")
          .getContext("2d");
        return selects.flatMap((select) => {
          const css = globalThis.getComputedStyle(select);
          canvas.font = `${css.fontWeight} ${css.fontSize} ${css.fontFamily}`;
          const space =
            select.clientWidth -
            parseFloat(css.paddingLeft) -
            parseFloat(css.paddingRight);
          return [...select.options]
            .filter((option) => canvas.measureText(option.text).width > space)
            .map((option) => option.text);
        });
      });
    assert.deepEqual(
      clipped,
      [],
      `Clipped filter options at ${width}px: ${clipped.join(", ")}`,
    );
    await capture(page);
  }
}

export async function verifyFulfillmentViews(page, base, db) {
  const records = await seedViews(db);
  await page.clock.setFixedTime(new Date("2026-12-15T03:18:00Z"));
  await page.reload();
  const button = (name) => page.getByRole("button", { name, exact: true });
  const tab = (name) => page.getByRole("tab", { name });
  const filter = page.getByLabel("กรองตามสถานะ", { exact: true });
  const sort = page.getByLabel("เรียงลำดับ", { exact: true });
  const search = page.getByRole("searchbox", { name: "ค้นหางาน", exact: true });
  const rows = page.locator(".ff-table tbody tr");
  const detail = page.locator(".ff-detail");
  const lines = detail.locator(".ff-lines");
  const firstOrder = async (index) =>
    rows
      .first()
      .getByText(names[index] ?? records[index].orderNo, { exact: true })
      .waitFor();
  await firstOrder(0);
  await rows.last().getByText(names[4], { exact: true }).waitFor();
  assert.equal(await rows.count(), 5);
  for (const [i, name] of names.entries()) {
    const text = await rows.nth(i).innerText();
    assert.ok(text.includes(name));
    assert.ok(!text.includes("LINE-"));
  }
  assert.match(await rows.first().innerText(), /2,000/);
  assert.match(await rows.first().innerText(), /ต้นเดือน ม.ค. 2570/);
  assert.ok(await button("ก่อนหน้า").isDisabled());
  await capture(page, "orders-desktop");
  const metric = (key) => page.locator(`[data-metric="${key}"]`);
  const result = page.locator("#ff-list-title span");
  for (const [key, expected] of Object.entries({
    open: 16,
    hold: 1,
    short: 0,
    unchecked: 16,
    approval: 0,
    prUnknown: 16,
    late: 0,
    promiseMissing: 15,
  })) {
    assert.equal(
      await metric(key).locator("strong").innerText(),
      String(expected),
    );
  }
  await page.goto(base + "/#/fulfillment?status=promiseMissing");
  await page
    .locator('[data-metric="promiseMissing"][aria-pressed="true"]')
    .waitFor();
  assert.equal(await filter.inputValue(), "promiseMissing");
  assert.equal(await result.innerText(), "15 จาก 16");
  assert.match(await rows.first().innerText(), /ยังไม่ระบุวันตามสัญญา/);
  await page.setViewportSize({ width: 1536, height: 700 });
  await capture(page, "orders-filtered");
  await page.setViewportSize({ width: 390, height: 844 });
  await capture(page, "orders-filtered-mobile");
  await checkFilterWidths(page);
  await page.setViewportSize({ width: 1586, height: 992 });
  await search.fill("FG17");
  await firstOrder(1);
  assert.equal(await result.innerText(), "1 จาก 16");
  await button("ล้างตัวกรอง").click();
  await firstOrder(0);
  await result.filter({ hasText: /^16$/ }).waitFor();
  assert.equal(await result.innerText(), "16");
  assert.equal(await search.inputValue(), "");
  assert.equal(await filter.inputValue(), "all");
  await metric("hold").click();
  await firstOrder(8);
  assert.equal(await rows.count(), 1);
  await metric("hold").click();
  await firstOrder(0);
  await page.goto(
    base + "/#/fulfillment?companyId=90000&status=promiseMissing",
  );
  await button("ล้างตัวกรอง").click();
  const customerFilter = page.getByRole("combobox", {
    name: "Customer snapshot",
  });
  assert.equal(await customerFilter.inputValue(), "90000");
  assert.equal(await rows.count(), 1);
  assert.equal(await metric("open").locator("strong").innerText(), "1");
  await customerFilter.selectOption("");
  await rows.nth(4).waitFor();
  process.stdout.write(
    "PASS: eight register counts, dashboard deep link, requested timing, combined search and reset, on-hold toggle\n",
  );
  for (const [term, index] of [
    ["คุณตัวอย่างร้าน", 4],
    ["SSO-042", 3],
    [numbers[0], 0],
    ["สลักโลโก้", 0],
  ]) {
    await search.fill(term);
    await firstOrder(index);
    assert.equal(await rows.count(), 1);
  }
  await search.fill("");
  await button(names[0]).click();
  await detail.getByRole("heading", { name: names[0], exact: true }).waitFor();
  await lines.locator("tfoot").waitFor();
  for (const width of [1536, 390]) {
    await page.setViewportSize({ width, height: width === 390 ? 844 : 1024 });
    const text = await detail.innerText();
    for (const expected of [
      "คุณตัวอย่าง",
      "2,000",
      "ต้นเดือน ม.ค. 2570",
      "สลักโลโก้",
      "ขึ้นทะเบียนผู้ขาย",
    ])
      assert.ok(text.includes(expected), expected);
    assert.ok(!text.includes("LINE"));
    await capture(page, width === 390 ? "customer-mobile" : "customer-desktop");
  }
  await page.setViewportSize({ width: 1586, height: 992 });
  await tab("การจัดส่ง").click();
  assert.ok((await detail.innerText()).includes("ต้นเดือน ม.ค. 2570"));
  await tab("บันทึกและประวัติ").click();
  await detail.locator("summary").first().waitFor();
  assert.ok(!(await detail.innerText()).includes("LINE-"));
  await button("แก้ไขงาน").click();
  assert.equal(
    await page.getByLabel("ผู้ติดต่อของลูกค้า", { exact: true }).inputValue(),
    "คุณตัวอย่าง",
  );
  assert.equal(
    await page.getByLabel("กำหนดส่งที่ลูกค้าขอ", { exact: true }).inputValue(),
    "ต้นเดือน ม.ค. 2570",
  );
  await button("ยกเลิก").click();
  await button("กลับทะเบียนงาน").click();
  await firstOrder(0);
  await page.keyboard.press("Control+k");
  await page.locator(".ddc-search input:focus").waitFor();
  await page.keyboard.press("Escape");
  await page.locator(".ddc-search input:focus").waitFor({ state: "detached" });
  await page.locator('[data-metric="short"]').click();
  await page.getByText("ไม่พบงานที่ตรงกับตัวกรอง", { exact: true }).waitFor();
  assert.equal(await filter.inputValue(), "short");
  await page.locator('[data-metric="short"]').click();
  await firstOrder(0);
  await button("หน้า 2").click();
  await firstOrder(5);
  await button("ถัดไป").click();
  await firstOrder(10);
  await button("หน้า 4").click();
  await firstOrder(15);
  assert.equal(await rows.count(), 1);
  assert.ok(await button("ถัดไป").isDisabled());
  await button("ก่อนหน้า").click();
  await firstOrder(10);
  await search.fill("FG17");
  await firstOrder(1);
  assert.equal(await rows.count(), 1);
  await search.fill(names[4]);
  await firstOrder(4);
  await search.fill("");
  await filter.selectOption("hold");
  await firstOrder(8);
  assert.equal(await rows.count(), 1);
  await filter.selectOption("all");
  await sort.selectOption("oldest");
  await firstOrder(15);
  await sort.selectOption("due");
  await firstOrder(10);
  await sort.selectOption("newest");
  await firstOrder(0);
  await Promise.all([
    page.waitForResponse(
      (r) =>
        r.url() === base + "/api/crm/fulfillment" &&
        r.request().method() === "GET" &&
        r.status() === 200,
    ),
    button("รีเฟรช").click(),
  ]);
  await page.setViewportSize({ width: 1536, height: 1024 });
  await button(names[4]).click();
  await detail.getByRole("heading", { name: names[4] }).waitFor();
  await lines.locator("tfoot").waitFor();
  assert.equal(await lines.locator("tbody").count(), 3);
  assert.match(
    await lines.locator("tfoot").innerText(),
    /116\s+—\s+0\s+0\s+116/,
  );
  await capture(page, "order-detail-desktop");
  const expand = lines.getByRole("button", { name: /ใบมีดตัดโคนอ้อย 5/ });
  await expand.click();
  assert.equal(await expand.getAttribute("aria-expanded"), "true");
  await expand.click();
  await tab("จัดซื้อ PR / PO").click();
  await detail.getByText("สถานะ PR", { exact: true }).waitFor();
  await tab("การจัดส่ง").click();
  await detail.getByText("ยังไม่มีรายการจัดส่ง", { exact: true }).waitFor();
  await tab("บันทึกและประวัติ").click();
  await detail
    .getByText(/v1.*เปิดงาน.*sales-qa/)
    .first()
    .waitFor();
  await tab(/สินค้าและสต็อก/).click();
  await button("ตรวจสอบสต็อก").click();
  const stockInput = page
    .getByLabel("คงคลังที่ตรวจนับ", { exact: true })
    .first();
  assert.equal(await stockInput.inputValue(), "");
  assert.ok(
    await stockInput.evaluate((element) => element.matches(":focus")),
    "The stock action should focus the first missing count.",
  );
  await button("ยกเลิก").click();
  await button("กลับทะเบียนงาน").click();
  await firstOrder(0);
  for (const [width, height] of [
    [1152, 820],
    [1024, 768],
    [820, 1024],
    [768, 900],
  ]) {
    await page.setViewportSize({ width, height });
    await capture(page);
    await button(names[4]).click();
    await lines.locator("tfoot").waitFor();
    await capture(page);
    if (width === 1152 || width === 820) {
      const inlineLabel = lines
        .locator("tfoot")
        .getByText("สั่งซื้อ", { exact: true });
      assert.equal(await inlineLabel.count(), 1);
      assert.equal(
        await inlineLabel.isVisible(),
        width === 820,
        `Unexpected inline quantity label at ${width}px`,
      );
    }
    await button("กลับทะเบียนงาน").click();
    await firstOrder(0);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await rows.last().getByText(names[4], { exact: true }).waitFor();
  await capture(page, "orders-mobile");
  await button("เมนูหลัก").click();
  const drawer = page.getByRole("dialog");
  await drawer.getByRole("link", { name: "ออเดอร์และการส่งมอบ" }).click();
  await drawer.waitFor({ state: "hidden" });
  await rows
    .last()
    .getByRole("button", { name: /ตรวจยอด/ })
    .click();
  await detail.getByRole("heading", { name: names[4] }).waitFor();
  await tab(/สินค้าและสต็อก/).waitFor();
  await capture(page, "order-detail-mobile");
  await page.setViewportSize({ width: 390, height: 1290 });
  await capture(page, "order-detail-mobile-full");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.reload();
  await detail.getByRole("heading", { name: names[4] }).waitFor();
  await button("กลับทะเบียนงาน").click();
  await firstOrder(0);
  await page.setViewportSize({ width: 1440, height: 950 });
  await page.getByRole("button", { name: /เมนูผู้ใช้/ }).click();
  await page.getByRole("menuitem", { name: "โหมดสี" }).hover();
  await page.getByRole("menuitemradio", { name: "มืด" }).click();
  await page.locator("html.dark").waitFor({ state: "attached" });
  await button("เปลี่ยนภาษา / Language").click();
  await page.getByRole("menuitem", { name: "English" }).click();
  await page.getByRole("heading", { name: "Order fulfillment" }).waitFor();
  await capture(page, "orders-english-dark");
  await checkFilterWidths(page);
  await page.setViewportSize({ width: 1440, height: 950 });
  await button(names[4]).click();
  await tab(/Products & stock/).waitFor();
  await capture(page, "order-detail-english-dark");
  process.stdout.write(
    "PASS: 768/820/1024/1152px layouts, inline quantity labels, KPI toggle, first missing stock input focus, mobile navigation, Ctrl+K, dark mode and English labels\n",
  );
  const register = await (
    await page.request.get(base + "/api/crm/fulfillment")
  ).json();
  assert.equal(register.records.length, 16);
  assert.ok(register.records.every(({ revision }) => revision === 1));
  const original = register.records.find(
    ({ data }) => data.orderNo === numbers[0],
  );
  await button("Back to register").click();
  await button(names[0]).click();
  await button("Edit order").click();
  await page
    .locator('[name="customerOrder.customerPoNumber"]')
    .fill("BUYER-042");
  await page.locator('[name="customerOrder.nextStep"]').fill("Confirm artwork");
  const save = page.waitForResponse(
    (r) =>
      r.url().endsWith("/fulfillment/" + original.id) &&
      r.request().method() === "PUT",
  );
  await button("Save order").click();
  assert.equal((await save).status(), 200);
  await detail.getByText("BUYER-042", { exact: true }).first().waitFor();
  await page.reload();
  await detail.getByText("BUYER-042", { exact: true }).first().waitFor();
  const edited = (
    await (
      await page.request.get(base + "/api/crm/fulfillment/" + original.id)
    ).json()
  ).record;
  assert.deepEqual(edited.data, {
    ...original.data,
    customerOrder: {
      ...original.data.customerOrder,
      customerPoNumber: "BUYER-042",
      nextStep: "Confirm artwork",
    },
  });
  assert.equal(edited.revision, 2);
  process.stdout.write(
    "PASS: customer timing, legacy reference search, separate customer PO and next action saved and reloaded with original data preserved\n",
  );
  process.stdout.write(
    "PASS: 16 isolated orders, 5 per page, search, filters, ordering, refresh, 3 lines / 116 pieces, unknown stock, four tabs, edit cancellation, detail reload and 390px layout\n",
  );
}
