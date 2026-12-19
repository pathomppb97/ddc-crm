import assert from "node:assert/strict";

export async function verifyDashboardBrowser(page, base) {
  const historyResponse = page.waitForResponse(
    (response) =>
      new URL(response.url()).pathname === "/api/crm/dashboard-history" &&
      response.request().method() === "GET",
  );
  const overviewResponse = page.waitForResponse(
    (response) =>
      new URL(response.url()).pathname === "/api/crm/dashboard-evidence" &&
      response.request().method() === "GET",
  );
  await page.goto(base + "/#/");
  const [historyApi, overviewApi] = await Promise.all([
    historyResponse,
    overviewResponse,
  ]);
  assert.equal(historyApi.status(), 200);
  assert.equal(overviewApi.status(), 200);
  const history = await historyApi.json();
  const overview = await overviewApi.json();
  assert.equal(history.asOf, "2026-11-26");
  assert.equal(history.summary.openOrderCount, 19);
  assert.equal(history.summary.openLineCount, 38);
  assert.equal(
    history.summary.invoiceLineCount + history.summary.creditLineCount,
    125,
  );
  assert.equal(history.summary.netInvoicedExVat, 6_285_889.6);
  const operational = page.getByRole("region", {
    name: "สถานะงานและความครบถ้วนของข้อมูล",
    exact: true,
  });
  await operational
    .getByText("Order ในทะเบียนติดตาม · 1", { exact: true })
    .waitFor();
  const receipt = operational.getByRole("link", {
    name: /Lead time เฉลี่ยถึงลูกค้ารับครบ/,
  });
  assert.match(await receipt.innerText(), /7 วัน/);
  assert.match(
    await receipt.getAttribute("href"),
    /fulfillment\?status=complete$/,
  );
  assert.equal(
    overview.metrics.find((m) => m.key === "averageLeadDays").denominator,
    1,
  );
  const ledger = page.getByRole("region", {
    name: "ออเดอร์และยอดขายจากเอกสารต้นทาง",
    exact: true,
  });
  await ledger.getByText("6,285,889.60 ฿", { exact: true }).waitFor();
  await ledger.getByText("2,462,362.27 ฿", { exact: true }).waitFor();
  await ledger.getByText("2,065,041.64 ฿", { exact: true }).waitFor();
  await ledger.getByText(/ปิดงานถึง 30 พ.ย. 2569/).click();
  await ledger
    .getByText(/SSO2611578/)
    .first()
    .waitFor();
  await ledger.getByText(/ปิดงานถึง 30 พ.ย. 2569/).click();
  const openMetric = ledger
    .locator("dt")
    .filter({ hasText: "ออเดอร์ค้างหลังปิดงาน" });
  assert.equal(await openMetric.locator("+dd").innerText(), "19");
  assert.match(await openMetric.locator("~dd").last().innerText(), /38 บรรทัด/);
  await ledger.getByText(/ดูยอดรายเดือนและตรวจรายการต้นทาง/).click();
  await ledger
    .getByText("รายการที่ตรงกับตัวกรอง 163 / 163", { exact: true })
    .waitFor();
  const unmatched = history.rows.filter((row) => !row.linkedCompanyId).length;
  if (unmatched) {
    const missingCustomer = ledger.getByRole("checkbox", {
      name: /เฉพาะเอกสารที่รอยืนยันรหัสลูกค้า/,
    });
    await missingCustomer.check();
    await ledger
      .getByText(`รายการที่ตรงกับตัวกรอง ${unmatched} / 163`, { exact: true })
      .waitFor();
    await missingCustomer.uncheck();
  }
  const rows = ledger.getByRole("article");
  const first = await rows.first().innerText();
  await ledger.getByRole("button", { name: "ถัดไป", exact: true }).click();
  assert.notEqual(await rows.first().innerText(), first);
  await ledger
    .getByRole("combobox", { name: /ประเภทเอกสาร/ })
    .selectOption("open_order");
  await ledger
    .getByText("รายการที่ตรงกับตัวกรอง 38 / 163", { exact: true })
    .waitFor();
  const order = history.rows.find(
    (r) => r.kind === "open_order" && r.linkedCompanyId && !r.trackingId,
  );
  assert.ok(
    order,
    "The source report needs a matched CRM customer for its order handoff.",
  );
  const lines = history.rows.filter(
    (r) =>
      r.kind === "open_order" &&
      r.companyId === order.companyId &&
      r.orderNo === order.orderNo,
  );
  await ledger
    .getByRole("textbox", { name: /ค้นหาเลขเอกสาร/ })
    .fill(order.orderNo);
  await ledger
    .getByText(`รายการที่ตรงกับตัวกรอง ${lines.length} / 163`, { exact: true })
    .waitFor();
  const csv = rows.first().getByRole("link", { name: /CSV/ });
  const sourceResponse = await page.request.get(
    new URL(await csv.getAttribute("href"), base).href,
  );
  assert.ok(sourceResponse.ok());
  assert.ok(
    (await sourceResponse.text()).includes(order.orderNo),
    "The linked CSV must contain the selected order.",
  );
  await rows
    .first()
    .getByRole("link", { name: "ตรวจเพื่อเปิดงานจาก SO", exact: true })
    .click();
  const field = (name) => page.getByLabel(name, { exact: true });
  await field("เลขที่ Order *").waitFor();
  assert.equal(await field("เลขที่ Order *").inputValue(), order.orderNo);
  assert.equal(await field("ลูกค้า *").inputValue(), order.linkedCompanyId);
  assert.equal(await field("รหัสพาร์ท *").count(), lines.length);
  for (const [index, line] of lines.entries()) {
    assert.equal(
      await field("รหัสพาร์ท *").nth(index).inputValue(),
      line.partNumber,
    );
    assert.equal(
      Number(await field("จำนวนสั่ง *").nth(index).inputValue()),
      line.quantity,
    );
    assert.equal(await field("หน่วย *").nth(index).inputValue(), line.unit);
  }
  for (const name of [
    "วันที่รับ Order *",
    "กำหนดถึงลูกค้าตามสัญญา",
    "คาดว่าจะถึงลูกค้าล่าสุด (ETA)",
    "วันที่ตรวจสต็อก",
    "คงคลังที่ตรวจนับ",
    "จัดสรรสะสมให้งานนี้",
  ]) {
    assert.equal(await field(name).first().inputValue(), "", name);
  }
  assert.equal(await field("สถานะ PR").inputValue(), "unassessed");
  assert.equal(await field("วันที่ลูกค้ารับจริง").count(), 0);
  await page.getByRole("button", { name: "ยกเลิก", exact: true }).click();
  await page
    .getByRole("heading", { name: "ติดตามออเดอร์และการส่งมอบ", exact: true })
    .waitFor();
  const current = await (
    await page.request.get(base + "/api/crm/fulfillment")
  ).json();
  assert.equal(
    current.records.length,
    1,
    "Reviewing and canceling a sourced draft must not create an order.",
  );
  await page.goto(base + "/#/");
  await operational
    .getByText("Order ในทะเบียนติดตาม · 1", { exact: true })
    .waitFor();
  assert.ok(
    await page.evaluate(
      () =>
        globalThis.document.documentElement.scrollWidth <=
        globalThis.innerWidth,
    ),
    "Desktop dashboard content overflows horizontally",
  );
  process.stdout.write(
    "PASS: source dashboard 19 open orders / 38 lines, 125 invoice and credit lines, net THB 6,285,889.60, CSV readback, paged and searched source rows, linked unsaved draft with dates and stock unknown, live average 7 days\n",
  );
}
