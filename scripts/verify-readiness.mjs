import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

export async function verifyReadiness({ page, admin, base, read, actor }) {
  assert.equal(new URL(base).hostname, "127.0.0.1");
  const go = async (p, view) => {
    await p.goto(base + "/#/calendar?view=" + view);
    await p.reload();
  };
  const button = (p, name) => p.getByRole("button", { name }).first();
  const checkWidth = async (p) =>
    assert.ok(
      await p.evaluate(
        () =>
          globalThis.document.documentElement.scrollWidth <=
          globalThis.innerWidth + 1,
      ),
    );
  const patch = (p) =>
    p.waitForResponse((r) => r.request().method() === "PATCH");
  const tasks = await read("action_items"),
    companies = await read("companies");
  const samples = await read("customer_samples");
  const snapshot = await read("customer_requirements");
  const selected = companies
    .filter((c) => Number(c.sales_id) < 1000000)
    .slice(0, 2);
  assert.equal(selected.length, 2);
  await go(admin, "quality");
  await button(admin, /ลูกค้าขาดผู้ดูแล/).waitFor();
  for (const c of selected)
    await admin
      .getByRole("checkbox", { name: "#" + c.id, exact: true })
      .check();
  await admin.getByLabel(/มอบหมายให้/).selectOption(String(actor));
  await button(admin, /ตรวจรายชื่อ/).click();
  assert.deepEqual(await read("companies"), companies);
  const [response] = await Promise.all([
    patch(admin),
    button(admin, /ยืนยันมอบหมาย/).click(),
  ]);
  assert.equal(response.status(), 200);
  const after = await read("companies");
  assert.equal(
    after.filter(
      (c) => selected.some((s) => s.id === c.id) && c.sales_id === actor,
    ).length,
    2,
  );
  assert.deepEqual(await read("action_items"), tasks);
  await admin.reload();
  await admin.getByText(/ประวัติโอนล่าสุด/).click();
  await admin
    .getByText(new RegExp("companies #" + selected[0].id + " "))
    .first()
    .waitFor();
  await button(admin, /งานขาดผู้รับผิดชอบ/).click();
  const checks = admin.locator('input[type=checkbox][aria-label^="#"]');
  await checks.first().check();
  await checks.nth(1).check();
  const [download] = await Promise.all([
    admin.waitForEvent("download"),
    button(admin, /ส่งออก CSV/).click(),
  ]);
  const csv = await readFile(await download.path(), "utf8");
  await download.delete();
  assert.equal(csv.split("\r\n").length, 3);
  assert.ok(csv.includes("tasks,") || csv.includes('"tasks"'));
  await admin.getByLabel(/มอบหมายให้/).selectOption(String(actor));
  await button(admin, /ตรวจรายชื่อ/).click();
  const [updated] = await Promise.all([
    patch(admin),
    button(admin, /ยืนยันมอบหมาย/).click(),
  ]);
  assert.equal(updated.status(), 200);
  assert.equal(
    (await read("action_items")).filter((r) => r.sales_id === actor).length,
    tasks.filter((r) => r.sales_id === actor).length + 2,
  );
  for (const route of ["quality-export", "owner-history"]) {
    const res =
      route === "quality-export"
        ? await page.request.post(base + "/api/crm/" + route, {
            headers: { Origin: base },
            data: { scope: "owners", ids: ["1"] },
          })
        : await page.request.get(base + "/api/crm/" + route);
    assert.equal(res.status(), 403);
  }
  process.stdout.write(
    "PASS bulk account and task assignment, no preview mutation, history, CSV readback and restricted endpoints\n",
  );
  await go(page, "quality");
  await button(page, /คู่ที่อาจซ้ำ/).click();
  await checkWidth(page);
  await go(page, "development");
  await button(page, /ทุกความต้องการ.*78/).waitFor();
  await button(page, /ตัวอย่าง · ไม่พบออเดอร์/).waitFor();
  for (const width of [360, 390, 430, 820, 1440]) {
    await page.setViewportSize({ width, height: 840 });
    await checkWidth(page);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await button(page, /ยืนยันความต้องการ/).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("เส้นทางการขาย").selectOption("development");
  for (const [label, value] of [
    ["ผู้ประสานงาน", "Buyer"],
    ["ปัญหา / ความต้องการ", "Replacement"],
    ["รหัสสินค้า / สเปก", "PartA"],
    ["ช่วงเวลาซื้อ", "Q1"],
    ["ผลการคุย / เหตุผล", "Fixture qualification"],
  ])
    await dialog.getByLabel(label, { exact: true }).fill(value);
  await dialog.getByLabel("ดำเนินการต่อ").selectOption("close");
  const [outcome] = await Promise.all([
    patch(page),
    button(page, /บันทึกผล/).click(),
  ]);
  assert.equal(outcome.status(), 200);
  await page.reload();
  await page
    .getByLabel("สถานะติดตาม", { exact: true })
    .selectOption("qualified");
  await page
    .getByText(/Fixture qualification/)
    .first()
    .waitFor();
  assert.equal(await page.getByRole("article").count(), 1);
  assert.deepEqual(await read("customer_samples"), samples);
  assert.deepEqual(await read("customer_requirements"), snapshot);
  assert.equal((await read("deals")).length, 0);
  process.stdout.write(
    "PASS responsive widths 360/390/430/820/1440, 78 demand accounts, qualification persisted with imports unchanged\n",
  );
}
