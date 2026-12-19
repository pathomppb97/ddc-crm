import assert from "node:assert/strict";
import path from "node:path";
import { mkdir, writeFile } from "node:fs/promises";

const report = (...values) => process.stdout.write(values.join(" ") + "\n");

// Run only against the temporary Worker and D1 instance in verify-fulfillment.mjs.
export async function verifyWorkspaceUx(page, reader, base, output) {
  assert.ok(["127.0.0.1", "localhost"].includes(new URL(base).hostname));
  await mkdir(output, { recursive: true });
  const observations = [];
  const goto = async (route) => {
    await page.goto(base + "/#/" + route);
    await page.waitForFunction(
      () =>
        globalThis.document.querySelector("main")?.innerText?.trim().length > 1,
    );
    if (!route) {
      await page.locator(".ddc-kpi-tile").first().waitFor();
      await page.locator("#dashboard-monthly-sales").first().waitFor();
    } else if (route === "companies" || route === "products") {
      await page
        .locator(".ddc-resource-list tbody tr")
        .first()
        .waitFor({ state: "attached" });
    } else if (route === "calendar") {
      await page.locator(".calendar-month").waitFor();
    } else if (route === "lan-account") {
      await page.locator(".aa-users").waitFor();
    } else if (route === "permissions") {
      await page.locator(".aa-matrix").waitFor();
    }
    await page.waitForTimeout(240);
  };
  async function check(route, capture = false) {
    await page.evaluate(async () => {
      await globalThis.document.fonts.ready;
      globalThis.window.scrollTo(0, 0);
    });
    const item = await page.evaluate(() => {
      const main = globalThis.document.querySelector("main");
      return {
        width: globalThis.innerWidth,
        pageOverflow:
          globalThis.document.documentElement.scrollWidth -
          globalThis.innerWidth,
        mainOverflow: main.scrollWidth - main.clientWidth,
        error:
          /Something went wrong|Page not found|เกิดข้อผิดพลาดที่ไม่คาดคิด|ไม่พบหน้าที่/.test(
            main.innerText,
          ),
        content: main.innerText.trim().length > 1,
      };
    });
    observations.push({ route, ...item });
    if (capture || item.mainOverflow > 2 || item.error)
      await page.screenshot({
        path: path.join(
          output,
          route.replaceAll("/", "_") + "-" + item.width + ".png",
        ),
        animations: "disabled",
      });
    return item;
  }
  await page.locator(".ff-table").waitFor();
  const anonymous = await page.context().browser().newPage();
  await anonymous.goto(base);
  for (const width of [1440, 390]) {
    await anonymous.setViewportSize({ width, height: width > 600 ? 900 : 844 });
    await anonymous.screenshot({
      path: path.join(output, "login-" + width + ".png"),
    });
    assert.ok(
      await anonymous.evaluate(
        () =>
          globalThis.document.documentElement.scrollWidth <=
          globalThis.innerWidth,
      ),
    );
  }
  await anonymous.close();
  const sidebar = page.locator('[data-slot="sidebar-content"]');
  await sidebar.locator(".ddc-module-toggle").first().waitFor();
  const getLinks = () =>
    sidebar
      .locator("a[href]")
      .evaluateAll((links) => links.map((a) => a.hash.slice(2)));
  const routes = new Set(await getLinks());
  for (const button of await sidebar.locator(".ddc-module-toggle").all()) {
    await button.click();
    for (const route of await getLinks()) routes.add(route);
  }
  assert.ok(routes.size > 25);
  assert.ok(![...routes].some((r) => r.startsWith("erp")));
  const primary = new Set([
    "",
    "companies",
    "deals",
    "contacts",
    "leads",
    "field-visit",
    "calendar",
    "catalog",
    "timeline",
    "permissions",
    "lan-account",
    "products",
    "quotations",
    "settings",
    "import",
  ]);
  report("Checking", routes.size, "visible routes");
  for (const route of routes) {
    await goto(route);
    if (route === "") await page.locator(".sales-filters").waitFor();
    if (route === "companies")
      await page.locator(".ddc-contact-name").first().waitFor();
    if (route === "catalog") await page.locator(".field-products").waitFor();
    if (route === "calendar") await page.locator(".calendar-month").waitFor();
    await check(route || "dashboard", primary.has(route));
  }
  report("Completed route inventory");
  await goto("companies");
  const toggle = page.locator(".ddc-view-switch");
  await toggle.click();
  await page
    .locator("thead")
    .getByText("รหัสลูกค้า", { exact: true })
    .first()
    .waitFor();
  await toggle.click();
  const search = page.locator(".ddc-search input");
  await page.keyboard.press("Control+k");
  await search.fill("LINE-20261212-1057");
  const order = page.getByRole("option", { name: /โรงงานน้ำตาลตัวอย่าง/ });
  await order.waitFor();
  assert.doesNotMatch(await order.innerText(), /LINE-/);
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await page
    .locator(".ff-detail")
    .getByRole("heading", { name: "โรงงานน้ำตาลตัวอย่าง" })
    .waitFor();
  await search.fill("ปฏิทิน");
  await page
    .locator(".ddc-results")
    .getByRole("option", { name: /ปฏิทินกิจกรรม/ })
    .click();
  const days = page.locator(".calendar-month button");
  await days.nth(12).click();
  await page.locator(".calendar-agenda").waitFor();
  await page.locator('[data-sidebar="trigger"]').click();
  await page.locator('[data-slot="sidebar"][data-state="collapsed"]').waitFor();
  await page.locator('[data-sidebar="trigger"]').click();
  await goto("lan-account");
  await page.locator(".aa-users").waitFor();
  const account = page.locator(".aa-users li").filter({ hasText: "review-qa" });
  await page.getByLabel("ค้นหาบัญชี").fill("review-qa");
  await account.getByRole("button", { name: /รีเซ็ตรหัสผ่าน/ }).click();
  const dialog = page.getByRole("dialog");
  assert.equal(await dialog.locator("input[type=password]").count(), 2);
  await dialog.getByRole("button", { name: "ยกเลิก" }).click();
  await account.getByRole("button", { name: /ปิดบัญชี/ }).click();
  await dialog.getByRole("button", { name: "ยกเลิก" }).click();
  await goto("permissions");
  await page.locator(".aa-matrix").waitFor();
  await page.getByLabel("ค้นหาประเภทข้อมูล").fill("ลูกค้า");
  await reader.locator(".ddc-search input").fill("สิทธิ์ตามบทบาท");
  await reader.waitForTimeout(450);
  assert.equal(
    await reader
      .locator(
        '.ddc-results a[href*="permissions"],[data-slot=sidebar-content] a[href*="field-visit"]',
      )
      .count(),
    0,
  );
  await reader.keyboard.press("Escape");
  await goto("companies/create");
  await page.locator(".ddc-entry-grid").waitFor();
  await check("add-customer", true);
  await goto("companies");
  const filter = page.locator("input[name=q]").first();
  await filter.fill("no-match-ux-verification");
  await page.locator(".ddc-empty").waitFor();
  await page.getByRole("button", { name: "ล้างตัวกรองทั้งหมด" }).click();
  const first = page.locator(".ddc-resource-list tbody tr").first();
  await first.focus();
  await page.keyboard.press("Enter");
  await page.locator(".field-customer-tabs").waitFor();
  await check("customer-profile", true);
  for (const width of [390, 820]) {
    await page.setViewportSize({ width, height: 844 });
    for (const route of [
      "",
      "companies",
      "companies/create",
      "field-visit",
      "timeline",
      "calendar",
      "catalog",
      "leads",
      "products",
      "contacts",
      "deals",
      "lan-account",
      "permissions",
      "settings",
      "import",
    ]) {
      await goto(route);
      if (route === "field-visit")
        await page.locator(".visit-nav").waitFor({ state: "attached" });
      await check(route || "dashboard", true);
    }
    if (width === 390) {
      await page.locator(".ddc-mobile-bar button").click();
      await page
        .getByRole("dialog")
        .getByRole("link", { name: "ลูกค้า", exact: true })
        .click();
      await page.locator(".ddc-register-title").waitFor();
      await search.fill("สินค้า");
      await page.locator(".ddc-results").waitFor();
      await page.locator('.ddc-results [aria-busy="false"]').waitFor();
      await check("search", true);
      await page.keyboard.press("Escape");
    }
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await goto("field-visit");
  const saveVisit = page.getByRole("button", {
    name: "บันทึกการเข้าพบ",
    exact: true,
  });
  const customerSearch = page.locator("#visit-customer-search");
  await customerSearch.waitFor();
  await saveVisit.click();
  assert.ok(
    await customerSearch.evaluate(
      (n) => globalThis.document.activeElement === n,
    ),
  );
  await customerSearch.fill("CL-R034");
  await page.locator("#visit-section-1").getByText(/SPK/).first().click();
  const marker = "QA-DRAFT-621";
  const summary = page.locator("#visit-summary");
  await summary.fill(marker);
  await page.waitForTimeout(300);
  await page.reload();
  await summary.waitFor();
  assert.equal(await summary.inputValue(), marker);
  await saveVisit.click();
  await page.locator(".field-customer-tabs").waitFor();
  const companyId = page.url().match(/companies\/([^/]+)\/show/)?.[1];
  assert.ok(companyId);
  await goto("timeline?companyId=" + companyId);
  await page.reload();
  await page.getByText(marker, { exact: false }).first().waitFor();
  await page.locator(".field-filter-row input").first().fill(marker);
  await page.getByText(marker, { exact: false }).first().waitFor();
  await check("visit-after-reload", true);
  report(
    "PASS: mobile visit validation, local draft recovery, save to temporary Worker, history search after reload",
  );
  await writeFile(
    path.join(output, "workspace-coverage.json"),
    JSON.stringify(observations, null, 2),
  );
  const defects = observations.filter(
    (r) => r.error || !r.content || r.pageOverflow > 1 || r.mainOverflow > 2,
  );
  report(
    "Workspace layout results",
    observations.length,
    "views,",
    defects.length,
    "issues",
    JSON.stringify(defects),
  );
  assert.deepEqual(defects, []);
  report(
    "PASS: permitted navigation, customer columns, filters, keyboard order lookup, calendar, admin cancellation, read-only controls and mobile drawer",
  );
}
