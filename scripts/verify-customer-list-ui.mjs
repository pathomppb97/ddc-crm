/* global document */
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import { chromium } from "playwright";

const source = JSON.parse(
  await fs.readFile(
    new URL("../src/ddc/data/customerList.json", import.meta.url),
    "utf8",
  ),
);
const base = process.argv[2] ?? "http://127.0.0.1:5180";
const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
const errors = [];
const checks = [];
const normalize = (text) => text.replace(/\s+/g, " ").trim();
page.on("pageerror", (error) => errors.push(error.message));

try {
  for (const table of [
    "companies",
    "contacts",
    "customer_fleets",
    "customer_requirements",
    "customer_samples",
    "customer_purchase_history",
    "customer_source_rows",
  ]) {
    await page.goto(`${base}/#/${table}?perPage=200`);
    const expected = source.tables[table];
    const selector =
      table === "contacts"
        ? 'main a[href^="#/contacts/"][href$="/show"]'
        : "tbody tr";
    await page.locator(selector).last().waitFor();
    await page.waitForFunction(
      ({ selector, count }) =>
        document.querySelectorAll(selector).length === count,
      { selector, count: expected.length },
    );
    if (table !== "contacts" && table !== "companies") {
      for (const id of new Set(expected.map((row) => row.company_id))) {
        const company = source.tables.companies.find((row) => row.id === id);
        await page.getByText(company.name, { exact: true }).first().waitFor();
      }
    }
    const actual = (await page.locator(selector).allTextContents()).map(
      normalize,
    );
    assert.equal(actual.length, expected.length, table);
    for (const row of expected) {
      const company = source.tables.companies.find(
        (c) => c.id === row.company_id,
      );
      const values =
        table === "companies"
          ? [row.customer_code, row.name, row.province]
          : table === "contacts"
            ? [row.first_name]
            : [
                company.name,
                ...Object.entries(row)
                  .filter(
                    ([key]) =>
                      key.endsWith("_raw") ||
                      key === "product_family" ||
                      key === "season",
                  )
                  .map(([, value]) => value)
                  .filter((v) => v != null),
              ];
      assert.ok(
        actual.some((rendered) =>
          values.every((value) => rendered.includes(normalize(String(value)))),
        ),
        `${table} missing source record ${row.id}`,
      );
    }
    checks.push({
      resource: table,
      rendered_rows: actual.length,
      matching_records: expected.length,
    });
  }
  await page.goto(`${base}/#/companies/1/show`);
  await page.getByText("รถตัดอ้อยจาก Excel", { exact: true }).waitFor();
  for (const heading of [
    "ความต้องการใบมีด",
    "ตัวอย่างและการทดสอบ",
    "ปริมาณตามฤดูกาล",
    "ข้อมูลต้นฉบับ Excel",
  ])
    await page.getByText(heading, { exact: true }).waitFor();
  await page.goto(`${base}/#/customer_source_rows/1/show`);
  await page.getByText("ค่าต้นฉบับ A–AJ", { exact: true }).waitFor();
  assert.ok((await page.locator("main").innerText()).includes("082-771-0432"));
  await page.reload();
  await page.getByText("ค่าต้นฉบับ A–AJ", { exact: true }).waitFor();
  assert.deepEqual(errors, []);
  const result = {
    checked_at: new Date().toISOString(),
    base_url: base,
    source_sha256: source.source_sha256,
    checks,
    company_relationship_sections: "passed",
    raw_phone_readback: "passed",
    baseline_reload: "passed",
    page_errors: errors,
  };
  await fs.writeFile(
    new URL("../docs/ddc/customer-list-ui-verification.json", import.meta.url),
    JSON.stringify(result, null, 2) + "\n",
  );
  process.stdout.write(JSON.stringify(result, null, 2) + "\n");
} finally {
  await browser.close();
}
