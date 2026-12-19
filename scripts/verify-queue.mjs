import assert from "node:assert/strict";
export async function verifyQueue({ signIn, base, db }) {
  assert.equal(new URL(base).hostname, "127.0.0.1");
  const admin = await signIn("queue-admin", "super_admin", {
    width: 1366,
    height: 860,
  });
  const page = await signIn("queue-sales", "sales_rep", {
    width: 360,
    height: 800,
  });
  const read = async (name) =>
    JSON.parse(
      (
        await db
          .prepare("SELECT body FROM crm_collections WHERE name=?")
          .bind(name)
          .first()
      ).body,
    );
  const write = (name, rows) =>
    db
      .prepare(
        "UPDATE crm_collections SET body=?,revision=revision+1 WHERE name=?",
      )
      .bind(JSON.stringify(rows), name)
      .run();
  const samples = await read("customer_samples");
  const actor = (
    await (await page.request.get(base + "/api/crm/workspace")).json()
  ).actorId;
  const company = samples[0].company_id;
  const tasks = await read("action_items");
  const task = {
    id: 99001,
    sales_id: actor,
    company_id: company,
    status: "in_progress",
    due_date: "2025-01-01",
    description: "follow-test",
  };
  await write("action_items", [
    ...tasks,
    task,
    {
      ...task,
      id: 99002,
      status: "open",
      description: "future-test",
      due_date: "2099-01-01",
    },
  ]);
  const go = async (route) => {
    await page.goto(base + "/#/" + route);
    await page.reload();
  };
  const btn = (name) => page.getByRole("button", { name, exact: true }).first();
  const dialog = page.getByRole("dialog");
  const save = async () => {
    const [response] = await Promise.all([
      page.waitForResponse((r) => r.request().method() === "PATCH"),
      btn("บันทึกผล").click(),
    ]);
    assert.equal(response.status(), 200);
    await dialog.waitFor({ state: "hidden" });
  };
  const widths = async () =>
    assert.ok(
      await page.evaluate(
        () =>
          globalThis.document.documentElement.scrollWidth <=
          globalThis.innerWidth + 1,
      ),
    );
  page.setDefaultTimeout(9000);
  try {
    await go("");
    await page
      .getByRole("link", { name: /ของฉันเลยนัด/ })
      .first()
      .waitFor();
    await widths();
    await btn("การแจ้งเตือน").click();
    await page.getByRole("link", { name: /เกินกำหนด 1 รายการ/ }).click();
    await page.getByText("follow-test", { exact: true }).waitFor();
    assert.equal(
      await page.getByText("future-test", { exact: true }).count(),
      0,
    );
    await widths();
    await btn("บันทึกการคุย").click();
    await dialog.getByLabel("ช่องทาง").selectOption("line_chat");
    await dialog.getByLabel("ผลการคุย / เหตุผล").fill("contact-result");
    await dialog.getByLabel("ดำเนินการต่อ").selectOption("pause");
    await dialog.getByLabel("วันทบทวน").fill("2099-01-05");
    await save();
    const saved = await read("action_items"),
      activities = await read("activities");
    assert.equal(saved.find((x) => x.id === task.id).status, "done");
    assert.equal(
      saved.filter((x) => x.due_date === "2099-01-05" && x.sales_id === actor)
        .length,
      1,
    );
    assert.equal(
      activities.filter(
        (x) =>
          x.outcome === "contact-result" &&
          x.contact_decision === "pause" &&
          x.resolved_task_id === task.id,
      ).length,
      1,
    );
    process.stdout.write(
      "PASS 360px bell to exact overdue list and atomic LINE pause\n",
    );
    await go("calendar?view=samples");
    const reviewGroup = page.getByRole("combobox", { name: "กลุ่มติดตาม" });
    await reviewGroup.selectOption("closed");
    await page
      .getByText(/ปิดงานถึง พ.ย. 2569 · ไม่ระบุผลทดสอบ/)
      .first()
      .waitFor();
    await reviewGroup.selectOption("waiting");
    assert.equal(
      await page.getByRole("button", { name: "ทวนผลตัวอย่าง" }).count(),
      0,
    );
    await reviewGroup.selectOption("all");
    await btn("ทวนผลตัวอย่าง").waitFor();
    await widths();
    await btn("ทวนผลตัวอย่าง").click();
    await dialog.getByLabel("สถานะทดลอง").selectOption("passed");
    await dialog.getByLabel("รหัสสินค้า").fill("test-model");
    await dialog.getByLabel("ล็อตตัวอย่าง").fill("test-lot");
    await dialog.getByLabel("ผู้ทบทวนผล").fill("reviewer");
    await dialog.getByLabel("อ้างอิงหลักฐาน").fill("fixture-evidence");
    await dialog.getByLabel("ผลการคุย / เหตุผล").fill("sample-result");
    await dialog.getByLabel("ดำเนินการต่อ").selectOption("close");
    await save();
    await page.reload();
    await page.getByText("sample-result", { exact: true }).waitFor();
    assert.deepEqual(await read("customer_samples"), samples);
    assert.equal((await read("action_items")).length, saved.length);
    const review = (await read("activities")).find(
      (a) => a.outcome === "sample-result",
    );
    await go("companies/" + review.company_id + "/show");
    await btn("บันทึกการคุย").waitFor();
    await go("calendar?view=metrics");
    await page.getByText("1 / 1 · 100%", { exact: true }).first().waitFor();
    await widths();
    process.stdout.write(
      "PASS trial result persisted without task or import change, Customer 360, metrics\n",
    );
    await admin.goto(base + "/#/calendar?view=plan");
    await admin
      .getByRole("link", { name: /แผนลูกค้า.*20/ })
      .first()
      .waitFor();
    process.stdout.write("PASS account plans kept separate\n");
    await admin.goto(base + "/#/calendar?view=unassigned");
    await admin.reload();
    await admin
      .getByText(/ตรวจและโอนผู้ดูแลลูกค้า/)
      .first()
      .click();
    await admin.getByLabel("เลือกลูกค้าเพื่อโอน").selectOption(String(company));
    await admin.getByLabel("ผู้ดูแลใหม่").selectOption(String(actor));
    await Promise.all([
      admin.waitForResponse((r) => r.request().method() === "PATCH" && r.ok()),
      admin.getByRole("button", { name: /ยืนยันโอนลูกค้า/ }).click(),
    ]);
    assert.equal(
      (await read("companies")).find((c) => c.id === company).sales_id,
      actor,
    );
    process.stdout.write("PASS explicit manager handoff and persisted owner\n");
    const product = (await read("products")).find((p) => p.part_number);
    await write("quotations", [
      {
        id: 912,
        quotation_no: "QT-TEST",
        revision: 1,
        status: "accepted",
        sales_id: actor,
        subject: "Test quote",
        company_id: company,
        currency: "THB",
        total_amount: 40,
      },
    ]);
    await write("quotation_items", [
      {
        id: 923,
        quotation_id: 912,
        line_no: 1,
        product_id: product.id,
        quantity: 4,
        unit_price: 10,
        line_total: 40,
        description: "Part",
        uom: "pcs",
      },
    ]);
    await go("quotations/912/show");
    await page
      .getByText(/สร้างร่างออเดอร์จากฉบับตอบรับ/)
      .first()
      .click();
    await page.getByLabel("เลขติดตามออเดอร์").fill("QT-TEST-1");
    await page.getByLabel("วันที่รับออเดอร์").fill("2026-01-01");
    await btn("ยืนยันเปิดออเดอร์ใน CRM").click();
    await page.waitForURL(/fulfillment.*order=/);
    await page.getByText("QT-TEST R1", { exact: true }).first().waitFor();
    await page.reload();
    await page.getByText("QT-TEST R1", { exact: true }).first().waitFor();
    process.stdout.write(
      "PASS accepted quote to order with reference on reload\n",
    );
    const { verifyReadiness } = await import("./verify-readiness.mjs");
    await verifyReadiness({ page, admin, base, read, actor });
  } catch (e) {
    process.stderr.write(
      (await page.locator("body").innerText()).slice(-700) + "\n",
    );
    throw e;
  }
}
