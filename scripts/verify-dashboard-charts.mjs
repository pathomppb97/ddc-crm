import assert from "node:assert/strict";
import ExcelJS from "exceljs";

export async function verifyDashboardCharts(admin, sales, base, db) {
  const fullPeriod = base + "/#/?from=2026-01-01&to=2026-12-10";
  await admin.goto(fullPeriod);
  const trend = admin.getByRole("region", {
    name: "แนวโน้มยอดขายรายเดือน",
    exact: true,
  });
  const demand = admin.getByRole("region", {
    name: "ความต้องการสินค้าที่บันทึก",
    exact: true,
  });
  const indicators = admin.getByRole("region", {
    name: "ตัวชี้วัดตามตัวกรอง",
    exact: true,
  });
  const salesMeasure = trend.getByRole("combobox", { name: "ข้อมูลที่แสดง" });
  await trend.getByRole("button", { name: /2026-03.*1,130,961/ }).waitFor();
  assert.match(await indicators.innerText(), /6,285,889\.6/);
  const surveySelect = demand.getByRole("combobox", {
    name: "แหล่งความต้องการสินค้า",
  });
  await surveySelect.selectOption("survey");
  await demand.getByText("Basecutter Blade", { exact: true }).waitFor();
  assert.match(await demand.innerText(), /97\s*รายการสำรวจ.*78/s);
  assert.match(await demand.innerText(), /Basecutter Blade\s*78\s*รายการ/);
  assert.match(await demand.innerText(), /Chopper Blade\s*19\s*รายการ/);
  const graphPair = admin.getByTestId("dashboard-chart-pair");
  await graphPair.scrollIntoViewIfNeeded();
  await admin.evaluate(() => globalThis.document.fonts.ready);
  assert.ok(
    (await graphPair.locator("[style*='width']").count()) >= 12,
    "Both charts must render data marks.",
  );
  if (process.env.DDC_CRM_CHART_PROOF) {
    await graphPair.screenshot({
      path: process.env.DDC_CRM_CHART_PROOF,
      animations: "disabled",
    });
  }
  await trend.getByRole("button", { name: /2026-03.*1,130,961/ }).click();
  await trend
    .getByText(/CSV แถว/)
    .first()
    .waitFor();
  await demand.getByText("ดูรายการต้นทาง", { exact: true }).click();
  assert.match(
    await demand
      .getByRole("link", { name: /รายการสำรวจ/ })
      .first()
      .getAttribute("href"),
    /customer_requirements\/[^/]+\/show/,
  );
  await salesMeasure.selectOption("orders");
  await trend.getByRole("button", { name: /2026-11.*0 Order/ }).waitFor();
  await admin.goto(base + "/#/?from=2026-03-01&to=2026-03-31");
  await salesMeasure.selectOption("invoices");
  await trend.getByRole("button", { name: /2026-03.*1,130,961/ }).waitFor();
  assert.equal(await trend.getByRole("button", { name: /2026-02/ }).count(), 0);
  assert.match(await indicators.innerText(), /1,130,961/);
  const [download] = await Promise.all([
    admin.waitForEvent("download"),
    admin.getByRole("button", { name: /Excel/i }).click(),
  ]);
  const book = new ExcelJS.Workbook();
  await book.xlsx.readFile(await download.path());
  const rows = book.worksheets
    .flatMap((sheet) => sheet.getSheetValues())
    .filter(Array.isArray);
  assert.ok(
    rows.some(
      (row) =>
        row.includes(1_130_961) &&
        row.some((cell) => String(cell).includes("2026-03")),
    ),
    "The filtered workbook must contain the numeric March invoice total.",
  );
  await admin.goto(base + "/#/?from=2030-01-01&to=2030-02-01");
  await trend.getByRole("button", { name: /2030-01/ }).waitFor();
  assert.doesNotMatch(await trend.innerText(), /0 THB\b/);
  const companyId = await db
    .prepare(
      "SELECT json_extract(body,'$[0].id') FROM crm_collections WHERE name='companies'",
    )
    .first("json_extract(body,'$[0].id')");
  const productId = await db
    .prepare(
      "SELECT json_extract(body,'$[0].id') FROM crm_collections WHERE name='products'",
    )
    .first("json_extract(body,'$[0].id')");
  assert.ok(companyId != null && productId != null);
  const visitId = "test-demand-visit";
  const insert = (collection, record) =>
    db
      .prepare(
        "UPDATE crm_collections SET body=json_insert(body,'$[#]',json(?)) WHERE name=?",
      )
      .bind(JSON.stringify(record), collection);
  await db.batch([
    insert("activities", {
      id: visitId,
      company_id: companyId,
      status: "completed",
      activity_type_code: "onsite_visit",
      start_at: "2028-02-10T18:00:00Z",
    }),
    insert("activity_products", {
      id: "test-demand-a",
      activity_id: visitId,
      product_id: productId,
      quantity: 13,
      uom: "pcs",
    }),
    insert("activity_products", {
      id: "test-demand-b",
      activity_id: visitId,
      product_id: "removed-test-part",
      quantity: 4,
      uom: "pcs",
    }),
  ]);
  await admin.goto(base + "/#/?from=2028-02-11&to=2028-02-11");
  await admin.reload();
  await surveySelect.selectOption("visits");
  await demand.getByText("17 pcs", { exact: true }).waitFor();
  await demand
    .getByText("รหัสสินค้าไม่พบในแคตตาล็อก", { exact: true })
    .waitFor();
  await demand.getByText("ดูรายการต้นทาง", { exact: true }).click();
  assert.equal(
    await demand.getByRole("link", { name: /เปิดการเยี่ยม/ }).count(),
    2,
  );
  assert.match(
    await demand
      .getByRole("link", { name: /เปิดการเยี่ยม/ })
      .first()
      .getAttribute("href"),
    /activities\/test-demand-visit\/show/,
  );
  await sales.goto(fullPeriod);
  const mobile = sales.getByRole("region", {
    name: "แนวโน้มยอดขายรายเดือน",
    exact: true,
  });
  await mobile.getByRole("combobox").waitFor();
  const history = await (
    await sales.request.get(base + "/api/crm/dashboard-history")
  ).json();
  assert.equal(history.access.invoices, null);
  assert.equal(await mobile.locator("option[value='invoices']").count(), 0);
  await mobile.getByRole("button", { name: /2026-11.*0 Order/ }).waitFor();
  assert.ok(
    await sales.evaluate(
      () =>
        globalThis.document.documentElement.scrollWidth <=
        globalThis.innerWidth,
    ),
    "The mobile dashboard extends beyond the viewport.",
  );
  process.stdout.write(
    "PASS: original chart slots, actual March net, 97 sourced survey rows, dated visit demand with an unmatched part, drilldowns, period changes, numeric Excel readback and restricted mobile chart\n",
  );

  // Only populate the disposable D1 instance after testing the original empty register.
  const masked = process.env.DDC_CRM_LINE_SAMPLE;
  const sample = masked
    ? JSON.parse(masked)
    : [
        ["2026-11-30", "open", [["ใบมีด QA", "pcs", 50]]],
        [
          "2026-12-01",
          "in_progress",
          [
            ["ใบมีด QA", "pcs", 12],
            ["QA CASE", "pcs", 9],
          ],
        ],
        [
          "2026-12-07",
          "on_hold",
          [
            ["ใบมีด QA", "pcs", 5],
            ["QA KIT", "set", 4],
          ],
        ],
      ];
  const december = sample.filter(([date]) => date.startsWith("2026-12-"));
  const itemCount = december.reduce((n, [, , items]) => n + items.length, 0);
  const quantities = masked
    ? { blade: 7982, pcs: 72, set: 114 }
    : { blade: 17, pcs: 9, set: 4 };
  const ownerId = await db
    .prepare("SELECT id FROM crm_accounts WHERE username='workflow-approver'")
    .first("id");
  await db.batch(
    sample.map(([orderDate, stage, items], index) => {
      const id = "test-line-" + index;
      const orderNo = "LINE-QA-" + index;
      const body = {
        orderNo,
        orderDate,
        stage,
        companyId: String(companyId),
        promisedDate: null,
        etaDate: null,
        notes: "",
        prNumber: "",
        poNumber: "",
        prStatus: "unassessed",
        shipments:
          !masked && index === 0
            ? [
                {
                  id: "dispatch",
                  lineId: id + "-0",
                  quantity: 20,
                  shippedDate: "2026-12-08",
                  receivedDate: null,
                  reference: "QA",
                },
              ]
            : [],
        lines: items.map(([partNumber, unit, orderedQty], i) => ({
          id: id + "-" + i,
          partNumber,
          unit,
          orderedQty,
          allocatedQty: null,
          onHandQty: null,
          stockAsOf: null,
        })),
      };
      return db
        .prepare(
          `INSERT INTO crm_fulfillment_orders
         (id,order_no_key,owner_id,revision,body,updated_at,updated_by,mutation_id)
         VALUES (?,?,?,1,?,'2026-12-15T00:00:00Z','workflow-approver',?)`,
        )
        .bind(id, orderNo, ownerId, JSON.stringify(body), id);
    }),
  );

  const decPeriod = base + "/#/?from=2026-12-01&to=2026-12-31";
  const decemberRow = trend.getByRole("button", {
    name: new RegExp(`2026-12.*${december.length}.*ไม่มีข้อมูลบิล`),
  });
  async function capturePair(path) {
    assert.equal(await salesMeasure.inputValue(), "line");
    assert.equal(await surveySelect.inputValue(), "line");
    assert.equal(
      await graphPair.locator('a[href*="/fulfillment?order="]:visible').count(),
      0,
    );
    if (!path) return;
    await graphPair.scrollIntoViewIfNeeded();
    await admin.mouse.move(0, 0);
    await admin.evaluate(async () => {
      await globalThis.document.fonts.ready;
      globalThis.document.activeElement?.blur();
    });
    await graphPair.screenshot({ path, animations: "disabled" });
  }
  await admin.goto(base + "/#/?from=2026-01-01&to=2026-12-15");
  await admin.reload();
  if (!masked) {
    const summary = admin
      .locator("summary")
      .filter({ hasText: /ส่งจริงตามทะเบียน LINE.*2026-12.*20 pcs/ });
    await summary.click();
    await admin
      .getByText(/ส่ง 2026-12-08.*20 pcs.*LINE-QA-0.*2026-11-30/)
      .waitFor();
    await summary.click();
  }
  await decemberRow.waitFor();
  await trend.getByRole("button", { name: /2026-03.*1,130,961/ }).waitFor();
  assert.equal(
    await trend.getByRole("button", { name: /2026-\d\d/ }).count(),
    12,
  );
  await demand.getByText(new RegExp(`^${sample.length} ออเดอร์`)).waitFor();
  assert.match(
    await indicators.innerText(),
    new RegExp(`ออเดอร์ลูกค้า\\s*${sample.length} ออเดอร์`),
  );
  assert.match(await indicators.innerText(), /6,285,889\.6/);
  await capturePair(process.env.DDC_CRM_LINE_PROOF);

  await admin.goto(decPeriod);
  await trend.getByText(/2026-12-01 – 2026-12-31/).waitFor();
  await decemberRow.waitFor();
  assert.equal(await trend.getByRole("button", { name: /2026-11/ }).count(), 0);
  assert.doesNotMatch(await trend.innerText(), /0(?:\.00)? THB\b/);
  assert.match(
    await indicators.innerText(),
    new RegExp(`ออเดอร์ลูกค้า\\s*${december.length} ออเดอร์`),
  );
  assert.match(await indicators.innerText(), /ยอดออกบิลสุทธิก่อน VAT\s*—/);
  const byDay = trend.locator("tbody tr");
  const dates = [...new Set(december.map(([date]) => date))].sort();
  assert.equal(await byDay.count(), dates.length);
  for (const [i, date] of dates.entries()) {
    const matches = december.filter(([d]) => d === date);
    assert.deepEqual(await byDay.nth(i).locator("th,td").allTextContents(), [
      date,
      String(matches.length),
      String(matches.flatMap(([, , lines]) => lines).length),
    ]);
  }
  assert.deepEqual(await trend.locator("tfoot td").allTextContents(), [
    String(december.length),
    String(itemCount),
  ]);
  await demand
    .getByRole("button", { name: /ใบมีด.*ใบ/ })
    .first()
    .waitFor();
  await demand
    .getByRole("button", { name: "ตามหน่วยนับ", exact: true })
    .click();
  const units = { blade: "ใบ", pcs: "ชิ้น", set: "ชุด" };
  for (const [unit, qty] of Object.entries(quantities)) {
    await demand
      .getByRole("button", {
        name: qty.toLocaleString("th-TH") + " " + units[unit],
        exact: true,
      })
      .waitFor();
  }
  await capturePair(process.env.DDC_CRM_DEC_PROOF);

  await decemberRow.click();
  const orderLink = 'a[href*="/fulfillment?order=test-line-"]:visible';
  await trend.locator(orderLink).first().waitFor();
  await demand.locator("summary").first().click();
  await demand.locator(orderLink).first().waitFor();
  const [decDownload] = await Promise.all([
    admin.waitForEvent("download"),
    admin.getByRole("button", { name: /Excel/i }).click(),
  ]);
  const decBook = new ExcelJS.Workbook();
  await decBook.xlsx.readFile(await decDownload.path());
  const decRows = decBook.worksheets[0]
    .getSheetValues()
    .filter((row) => row?.[4] === "2026-12-01 – 2026-12-31");
  assert.deepEqual(
    Object.fromEntries(
      decRows
        .filter((row) => row[1].includes("ออเดอร์ลูกค้า"))
        .map(([, , value, unit]) => [unit, value]),
    ),
    { orders: december.length, lines: itemCount, ...quantities },
  );
  if (!masked)
    assert.ok(
      decRows.some(
        (r) =>
          r[1] === "กลุ่มสินค้า · ใบมีด" && r[2] === 17 && r[3] === "blade",
      ),
    );
  const invoice = decRows.find(
    (row) => row[1] === "ยอดสุทธิใบแจ้งหนี้หลังใบลดหนี้",
  );
  assert.equal(invoice?.[3], "THB");
  assert.equal(
    invoice[2] ?? "",
    "",
    "Missing December billing must remain blank.",
  );
  assert.equal(invoice[5], "none");
  await indicators
    .getByRole("button", { name: /ยอดออกบิลสุทธิก่อน VAT/ })
    .click();
  assert.equal(await salesMeasure.inputValue(), "invoices");
  await trend.getByRole("button", { name: /2026-12.*นอกช่วงเอกสาร/ }).waitFor();
  await indicators.getByRole("button", { name: /ออเดอร์ลูกค้า/ }).click();
  await decemberRow.waitFor();
  await admin.getByRole("button", { name: "เดือนนี้", exact: true }).click();
  const params = new URLSearchParams(new URL(admin.url()).hash.split("?")[1]);
  assert.equal(params.get("from"), params.get("to").slice(0, 8) + "01");

  await sales.goto(decPeriod);
  await sales.reload();
  await mobile
    .getByRole("button", {
      name: new RegExp(`2026-12.*${december.length}`),
    })
    .waitFor();
  assert.equal(await mobile.getByRole("combobox").inputValue(), "line");
  assert.doesNotMatch(await mobile.innerText(), /ออกบิลสุทธิ|ไม่มีข้อมูลบิล/);
  assert.equal(sales.viewportSize().width, 390);
  assert.ok(
    await sales.evaluate(
      () =>
        globalThis.document.documentElement.scrollWidth <=
        globalThis.innerWidth,
    ),
    "The mobile LINE dashboard extends beyond the viewport.",
  );
  process.stdout.write(
    `PASS: LINE chart and products, ${december.length} December orders / ${itemCount} lines, separate numeric quantities, unchanged March net, missing December billing, fulfillment links, Excel and restricted 390px layout\n`,
  );
}
