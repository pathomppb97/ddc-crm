import assert from "node:assert/strict";
import { mkdir, readFile } from "node:fs/promises";
import path from "node:path";

const output = process.env.DDC_CATALOG_CAPTURES;
const releaseSkus = process.env.DDC_CATALOG_SKUS?.split(",").map((s) =>
  s.trim(),
);
const viewports = {
  desktop: { width: 1536, height: 1000 },
  mobile: { width: 390, height: 844 },
};
const productCards = ".field-products > [data-slot=card]";
const zoom = (scope, sku) =>
  scope.getByRole("button", { name: "ขยายภาพ " + sku, exact: true });

async function checkImage(image) {
  await image.scrollIntoViewIfNeeded();
  const metrics = await image.evaluate(async (img) => {
    await img.decode();
    const { width, height } = img.getBoundingClientRect();
    return {
      url: img.currentSrc,
      decoded: img.naturalWidth > 0 && img.naturalHeight > 0,
      fit: globalThis.getComputedStyle(img).objectFit,
      width,
      height,
    };
  });
  assert.ok(
    metrics.decoded && metrics.width > 0 && metrics.height > 0,
    "Invisible or undecodable catalog image",
  );
  assert.equal(metrics.fit, "contain", "The part must not be cropped");
  return metrics.url;
}

async function capture(page, view, screen) {
  await page.evaluate(() => globalThis.document.fonts.ready.then(() => true));
  assert.ok(
    await page.evaluate(
      () =>
        globalThis.document.documentElement.scrollWidth <=
        globalThis.innerWidth + 1,
    ),
    "Horizontal overflow on " + view + " " + screen,
  );
  if (!output) return;
  await page.screenshot({
    path: path.join(output, "catalog-" + screen + "-" + view + ".png"),
    animations: "disabled",
  });
}

async function inspectZoom(page, opener, entry, sku, url, view) {
  await opener.click();
  const dialog = page.getByRole("dialog");
  await dialog.waitFor();
  assert.equal(await checkImage(dialog.locator("img")), url);
  const description = await dialog
    .locator("[data-slot=dialog-description]")
    .innerText();
  assert.ok(
    description.includes(entry.source) && description.includes(sku),
    "Incorrect origin for " + sku,
  );
  assert.doesNotMatch(description, /[\\/]/);
  if (view) await capture(page, view, "zoom");
  await page.keyboard.press("Escape");
  await dialog.waitFor({ state: "hidden" });
}

async function verifyAsset({ page, base, repo, entry, sku, url }) {
  const resource = new URL(url);
  assert.equal(resource.origin, base);
  assert.ok(resource.pathname.startsWith("/assets/"));
  assert.equal(path.parse(entry.file).name, sku);
  assert.equal(path.basename(entry.file), entry.file);
  assert.equal(entry.file, sku + ".webp");
  const expectedFile = path.join(
    repo,
    "src/ddc/assets/part-renders",
    entry.file,
  );
  const expected = await readFile(expectedFile);
  const authenticated = await page.request.get(url);
  assert.equal(authenticated.status(), 200, sku);
  assert.match(authenticated.headers()["content-type"], /^image\/webp\b/);
  assert.ok(
    (await authenticated.body()).equals(expected),
    "Asset differs from original for " + sku,
  );
  await authenticated.dispose();
  // Node fetch does not inherit Playwright's signed-in browser cookies.
  const anonymous = await fetch(url, { redirect: "manual" });
  assert.equal(anonymous.status, 401, "Unsigned access to " + sku);
  await anonymous.body?.cancel();
}

// Runs against a disposable local Worker and D1 database initialized by the caller.
export async function verifyCatalogMedia({ signIn, base, db, repo }) {
  assert.equal(new URL(base).hostname, "127.0.0.1");
  const records = JSON.parse(
    await readFile(
      path.join(repo, "src/ddc/features/catalogMedia.json"),
      "utf8",
    ),
  );
  const skus = Object.keys(records).sort();
  assert.equal(skus.length, 45);
  if (releaseSkus) assert.deepEqual(skus, [...releaseSkus].sort());
  const sample = skus[0];
  const entry = records[sample];
  if (output) await mkdir(output, { recursive: true });
  for (const [view, viewport] of Object.entries(viewports)) {
    const page = await signIn("catalog-" + view, "super_admin", viewport);
    // The disposable seed can include SKUs introduced since the shared database was initialized.
    const seed = JSON.parse(
      await db
        .prepare("SELECT body FROM crm_collections WHERE name = 'products'")
        .first("body"),
    );
    const products = releaseSkus
      ? seed.filter((p) => releaseSkus.includes(p.part_number))
      : seed;
    const expected = products.map((p) => p.part_number).sort();
    if (releaseSkus) assert.deepEqual(expected, [...releaseSkus].sort());
    if (products.length !== seed.length) {
      await db
        .prepare("UPDATE crm_collections SET body = ? WHERE name = 'products'")
        .bind(JSON.stringify(products))
        .run();
      await page.reload();
    }
    const totalParts = products.length;
    const missing = totalParts - skus.length;
    const failures = [];
    page.on("response", (response) => {
      if (
        response.request().resourceType() === "image" &&
        response.status() >= 400
      )
        failures.push([new URL(response.url()).pathname, response.status()]);
    });
    await page.goto(base + "/#/catalog");
    const cards = page.locator(productCards);
    const filter = page.getByRole("combobox", {
      name: "สถานะภาพสินค้า",
      exact: true,
    });
    await cards.first().waitFor();
    assert.deepEqual(
      (await cards.locator("span.font-mono").allTextContents()).sort(),
      expected,
    );
    assert.equal(await cards.count(), totalParts);
    assert.equal(await filter.inputValue(), "all");
    assert.ok(
      (await filter.locator("option[value=all]").innerText()).includes(
        skus.length + "/" + totalParts,
      ),
    );
    assert.equal(
      await cards.getByText("รอภาพสินค้า", { exact: true }).count(),
      missing,
    );
    const order = page.getByRole("combobox", {
      name: "การเรียงสินค้า",
      exact: true,
    });
    assert.equal(await order.inputValue(), "images");
    assert.equal(
      await cards
        .nth(skus.length - 1)
        .locator("img")
        .count(),
      1,
    );
    if (missing)
      assert.equal(await cards.nth(skus.length).locator("img").count(), 0);
    await checkImage(cards.first().locator("img"));
    await page.locator(".field-catalog h1").scrollIntoViewIfNeeded();
    await capture(page, view, "all");
    await order.selectOption("code");
    assert.deepEqual(
      await cards.locator("span.font-mono").allTextContents(),
      expected,
    );
    await order.selectOption("images");
    for (const [kind, count] of [
      ["cad", 8],
      ["illustration", 37],
    ]) {
      await filter.selectOption(kind);
      assert.equal(await cards.count(), count);
      assert.deepEqual(
        (await cards.locator("span.font-mono").allTextContents()).sort(),
        skus.filter((sku) => records[sku].kind === kind),
      );
      await checkImage(cards.first().locator("img"));
      await capture(page, view, kind);
    }
    await filter.selectOption("available");
    assert.equal(await cards.count(), skus.length);
    assert.deepEqual(
      (
        await cards
          .locator("img")
          .evaluateAll((images) => images.map((image) => image.alt))
      ).sort(),
      skus,
    );
    const cardFor = (sku) => cards.filter({ has: zoom(page, sku) });
    const imageUrls = new Map();
    for (const sku of skus) {
      const card = cardFor(sku);
      assert.equal(await card.count(), 1, sku);
      const url = await checkImage(card.locator("img"));
      imageUrls.set(sku, url);
      if (view === "desktop")
        await verifyAsset({ page, base, repo, entry: records[sku], sku, url });
    }
    assert.equal(
      await cards.getByText("โหลดภาพไม่ได้", { exact: true }).count(),
      0,
    );
    await page.locator(".field-catalog h1").scrollIntoViewIfNeeded();
    await capture(page, view, "available");
    const sampleUrl = imageUrls.get(sample);
    await inspectZoom(page, zoom(page, sample), entry, sample, sampleUrl, view);
    await filter.selectOption("missing");
    assert.equal(await cards.count(), missing);
    assert.equal(await cards.locator("img").count(), 0);
    assert.equal(
      await cards.getByText("รอภาพสินค้า", { exact: true }).count(),
      missing,
    );
    await page
      .getByRole("button", { name: "ล้างตัวกรอง", exact: true })
      .click();
    assert.equal(await filter.inputValue(), "all");
    assert.equal(await cards.count(), totalParts);
    await filter.selectOption("available");
    await cardFor(sample)
      .getByRole("link", { name: "ดูสเปคและรายละเอียด", exact: true })
      .click();
    const detail = page.getByRole("button", { name: entry.name, exact: true });
    assert.equal(await checkImage(detail.locator("img")), sampleUrl);
    await page
      .getByText(entry.source + " · " + sample, { exact: true })
      .waitFor();
    await capture(page, view, "detail");
    await inspectZoom(page, detail, entry, sample, sampleUrl);
    await page.goto(base + "/#/catalog");
    await cards.first().waitFor();
    await filter.selectOption("available");
    await cardFor(sample)
      .getByLabel("เพิ่ม " + sample + " ในบันทึก", { exact: true })
      .click();
    await page
      .getByRole("searchbox", { name: "ค้นหาพาร์ท", exact: true })
      .fill(sample);
    const visit = zoom(page, sample);
    assert.equal(await checkImage(visit.locator("img")), sampleUrl);
    await capture(page, view, "visit");
    await inspectZoom(page, visit, entry, sample, sampleUrl);
    assert.deepEqual(failures, []);
    process.stdout.write(
      `PASS: ${view} catalog ${totalParts} parts, 8 STEP and 37 illustrative renders, ${missing} awaiting images, no image errors, zoom, detail and visit\n`,
    );
    if (view === "desktop")
      process.stdout.write(
        `PASS: ${skus.length} catalog files matched source bytes and returned 401 without a session\n`,
      );
    await page.context().close();
  }
}
