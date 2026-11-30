/* global indexedDB */
import fs from "node:fs/promises";
import crypto from "node:crypto";
import assert from "node:assert/strict";
import { chromium } from "playwright";

const base = process.argv[2] ?? "http://127.0.0.1:5180";
const source = JSON.parse(
  await fs.readFile("src/ddc/data/machineModels.json", "utf8"),
);
const sales = JSON.parse(
  await fs.readFile("src/ddc/data/agriculture2027.json", "utf8"),
);
const browser = await chromium.launch({ headless: true });
const context = await browser.newContext({
  viewport: { width: 1440, height: 1000 },
});
const page = await context.newPage();
const errors = [];
page.on("pageerror", (error) => errors.push(error.message));
try {
  await page.goto(`${base}/#/products/10001/show`);
  await page.getByText("1DD05011", { exact: true }).first().waitFor();
  const photo = `data:image/png;base64,${(await page.screenshot({ clip: { x: 0, y: 0, width: 16, height: 16 } })).toString("base64")}`;
  await page.evaluate(
    async ({ version, photo }) => {
      const { generateAgricultureData } =
        await import("/src/ddc/demo/agricultureData.ts");
      const db = generateAgricultureData();
      db.machine_models = [];
      db.manufacturers = [];
      db.document_references = db.document_references.filter(
        (row) => row.entity_type !== "machine_models",
      );
      const part = db.products.find((row) => row.id === 10001);
      part.description = "Preserved edit before machine recovery";
      part.custom_fields.photo_images = [
        {
          id: "preserved-photo",
          name: "existing-before-recovery.png",
          src: photo,
          added_at: "2026-11-26T00:00:00Z",
        },
      ];
      await new Promise((resolve, reject) => {
        const request = indexedDB.open("ddc-agriculture-crm-local-v1", 1);
        request.onsuccess = () => {
          const database = request.result;
          const transaction = database.transaction("workspace", "readwrite");
          transaction
            .objectStore("workspace")
            .put({ revision: 3, sourceVersion: version, db }, "current");
          transaction.oncomplete = () => {
            database.close();
            resolve();
          };
          transaction.onabort = () => reject(transaction.error);
        };
        request.onerror = () => reject(request.error);
      });
    },
    { version: sales.source_version, photo },
  );
  await page.goto(`${base}/#/machine_models?perPage=100`);
  await page.reload();
  await page.locator("tbody tr").last().waitFor();
  assert.equal(
    await page.locator("tbody tr").count(),
    source.summary.model_families,
  );
  const rows = await page.locator("tbody tr").allTextContents();
  for (const model of source.tables.machine_models)
    assert.ok(
      rows.some((text) => text.includes(model.model_name)),
      `Missing model ${model.model_name}`,
    );
  await fs.mkdir("output/playwright/machine-recovery", { recursive: true });
  await page.screenshot({
    path: "output/playwright/machine-recovery/models-restored.png",
    fullPage: true,
  });
  const first = source.tables.machine_models[0];
  await page.goto(`${base}/#/machine_models/${first.id}/show`);
  await page.getByText(first.model_name, { exact: true }).first().waitFor();
  await page.getByText("เอกสารอ้างอิง", { exact: true }).waitFor();
  await page.goto(`${base}/#/products/10001/show`);
  await page.getByAltText("existing-before-recovery.png").waitFor();
  await page
    .getByText("Preserved edit before machine recovery", { exact: true })
    .waitFor();
  await page.reload();
  await page.getByAltText("existing-before-recovery.png").waitFor();
  for (const sourceFile of source.sources) {
    const response = await page.request.get(`${base}${sourceFile.url}`);
    assert.equal(response.status(), 200);
    assert.equal(
      crypto
        .createHash("sha256")
        .update(await response.body())
        .digest("hex"),
      sourceFile.sha256,
    );
  }
  assert.deepEqual(errors, []);
  const receipt = {
    base,
    source_version: source.version,
    ...source.summary,
    all_model_rows_rendered: true,
    model_source_documents_visible: true,
    legacy_saved_photo_preserved: true,
    legacy_part_edit_preserved: true,
    preserved_after_reload: true,
    source_hashes_verified: source.sources.length,
    page_errors: errors,
  };
  await fs.writeFile(
    "docs/ddc/machine-model-ui-verification.json",
    `${JSON.stringify(receipt, null, 2)}\n`,
  );
  process.stdout.write(`${JSON.stringify(receipt, null, 2)}\n`);
} finally {
  await context.close();
  await browser.close();
}
