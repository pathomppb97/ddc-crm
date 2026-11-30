import assert from "node:assert/strict";
import fs from "node:fs/promises";
import crypto from "node:crypto";
import { chromium } from "playwright";

const base = process.argv[2] ?? "http://127.0.0.1:5180";
const source = JSON.parse(
  await fs.readFile("src/ddc/data/agriculture2027.json", "utf8"),
);
const browser = await chromium.launch({ headless: true });
const context = await browser.newContext({
  viewport: { width: 1440, height: 1000 },
});
const page = await context.newPage();
const errors = [];
page.on("pageerror", (error) => errors.push(error.message));
const receipt = { base, checks: [], source_version: source.source_version };
try {
  for (const [resource, expected] of [
    ["companies", 177],
    ["products", 47],
    ["action_items", 36],
  ]) {
    await page.goto(`${base}/#/${resource}?perPage=200`);
    await page.locator("tbody tr").last().waitFor();
    assert.equal(
      await page.locator("tbody tr").count(),
      expected,
      `${resource} rendered count`,
    );
    receipt.checks.push({ resource, rendered_rows: expected });
  }
  await page.goto(`${base}/#/products/10001/show`);
  await page
    .getByText("รูปถ่ายชิ้นงาน / Part photos", { exact: true })
    .waitFor();
  await page.getByText("1DD05011", { exact: true }).first().waitFor();
  await page
    .getByText("Agriculture 2027 · SKU source · 1DD05011", { exact: true })
    .waitFor();
  await page
    .getByText("Agriculture 2027 · 60M budget proposal (not actual sales)", {
      exact: true,
    })
    .waitFor();
  receipt.checks.push({ product_source_and_budget_references: "passed" });
  await page.goto(`${base}/#/products/10001`);
  await page
    .locator('input[type="file"]')
    .first()
    .waitFor({ state: "attached" });
  receipt.edit_form_snapshot = (await page.locator("main").innerText()).slice(
    0,
    2200,
  );
  assert.equal(await page.locator('input[type="file"]').count(), 2);
  const png = await page.screenshot({
    clip: { x: 0, y: 0, width: 16, height: 16 },
  });
  await page.locator('input[type="file"]').nth(0).setInputFiles({
    name: "verification-photo.png",
    mimeType: "image/png",
    buffer: png,
  });
  await page.getByAltText("verification-photo.png").waitFor();
  await page.locator('input[type="file"]').nth(1).setInputFiles({
    name: "verification-cad.png",
    mimeType: "image/png",
    buffer: png,
  });
  await page.getByAltText("verification-cad.png").waitFor();
  await page.getByRole("button", { name: /บันทึก|Save/ }).click();
  await page.waitForURL(/products\/10001\/show/);
  await page.reload();
  await page.getByAltText("verification-photo.png").waitFor();
  await page.getByAltText("verification-cad.png").waitFor();
  receipt.checks.push({
    actual_form_save_and_browser_reload: "passed",
    categories: ["photo_images", "cad_images"],
  });
  for (const file of source.source_files) {
    const response = await page.request.get(`${base}${file.url}`);
    assert.equal(response.status(), 200, file.relative);
    assert.equal(
      crypto
        .createHash("sha256")
        .update(await response.body())
        .digest("hex"),
      file.sha256,
      file.relative,
    );
  }
  receipt.checks.push({
    served_source_hashes_verified: source.source_files.length,
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.reload();
  await page.getByAltText("verification-photo.png").waitFor();
  receipt.checks.push({ simulated_mobile_part_gallery: "passed" });
  await fs.mkdir("output/playwright", { recursive: true });
  await page.screenshot({
    path: "output/playwright/agriculture-part-mobile.png",
    fullPage: true,
  });
  assert.deepEqual(errors, []);
  receipt.page_errors = errors;
  await fs.writeFile(
    "docs/ddc/agriculture-2027-ui-verification.json",
    `${JSON.stringify(receipt, null, 2)}\n`,
  );
  process.stdout.write(`${JSON.stringify(receipt, null, 2)}\n`);
} finally {
  await context.close();
  await browser.close();
}
