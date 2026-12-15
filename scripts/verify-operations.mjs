import assert from "node:assert/strict";
import { Buffer } from "node:buffer";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";

const workspacePath = "/api/crm/workspace";
const visitCollections = ["activities", "action_items", "activity_photos"];
const isResponse =
  (path, method = "GET") =>
  (response) =>
    new URL(response.url()).pathname === path &&
    response.request().method() === method;
const button = (page, name) => page.getByRole("button", { name, exact: true });
const report = (message) => process.stdout.write(`PASS: ${message}\n`);

async function workspace(page, base) {
  const response = await page.request.get(base + workspacePath);
  assert.equal(response.status(), 200);
  const payload = await response.json();
  assert.ok(payload.seeded && Number.isSafeInteger(payload.actorId));
  assert.ok(
    payload.collectionRevisions && Number.isSafeInteger(payload.revision),
  );
  return payload;
}

async function readCollection(db, name) {
  const row = await db
    .prepare("SELECT body,revision FROM crm_collections WHERE name = ?")
    .bind(name)
    .first();
  assert.ok(row, "Missing collection " + name);
  return { rows: JSON.parse(row.body), revision: row.revision };
}

async function verifyImage(page, src) {
  const image = page.locator(`img[src="${src}"]`).first();
  await image.waitFor({ state: "attached" });
  await image.scrollIntoViewIfNeeded();
  assert.ok(
    await image.evaluate(async (element) => {
      await element.decode();
      return element.naturalWidth > 0 && element.naturalHeight > 0;
    }),
  );
}

async function assertRejectedPatch(page, base, data, status) {
  const response = await page.request.patch(base + workspacePath, {
    headers: { Origin: base },
    data,
  });
  assert.equal(response.status(), status);
  const reason = await response.json();
  assert.doesNotMatch(String(reason.error), /origin not allowed/i);
}

// The caller provisions a new loopback Worker and in-memory D1 for every run.
export async function verifyOperations({ signIn, base, db, repo }) {
  assert.equal(new URL(base).hostname, "127.0.0.1");
  const desktop = { width: 1440, height: 960 };
  const admin = await signIn("ops-admin", "super_admin", desktop);
  const sales = await signIn("ops-sales", "sales_rep", {
    width: 390,
    height: 844,
  });
  const reader = await signIn("ops-reader", "read_only", {
    width: 1024,
    height: 850,
  });
  const before = await workspace(sales, base);
  assert.equal(before.roleKey, "sales_rep");
  const marker = "Visit-" + randomUUID();
  const outcome = "Follow-up-" + randomUUID();
  const dueDate = new Date(Date.now() + 7 * 86400000)
    .toISOString()
    .slice(0, 10);
  const draftKey = "ddc_field_visit_draft_v2:" + before.actorId;
  const draft = () =>
    sales.evaluate(
      (key) => JSON.parse(globalThis.localStorage.getItem(key) ?? "null"),
      draftKey,
    );
  const visitUrl = base + "/#/field-visit";
  await reader.goto(visitUrl);
  await reader
    .getByText("บัญชีนี้ไม่มีสิทธิ์บันทึกการเข้าพบ", { exact: true })
    .waitFor();
  assert.equal(await reader.locator("#visit-summary").count(), 0);
  await sales.goto(visitUrl);
  await sales.locator("#visit-customer-search").fill("CL-R034");
  await sales.locator("#visit-section-1").getByText(/SPK/).first().click();
  await sales
    .getByLabel("สถานที่หรือพิกัด", { exact: true })
    .fill("14.12345, 100.54321");
  await sales.locator("#visit-summary").fill(marker);
  await sales.locator("#visit-outcome").fill(outcome);
  await sales.locator("#visit-follow-up").fill(dueDate);
  const [upload] = await Promise.all([
    sales.waitForResponse(isResponse("/api/media/upload", "POST")),
    sales
      .locator('#visit-section-6 input[type="file"][multiple]')
      .setInputFiles(path.join(repo, "src/ddc/layout/ddc-logo.png")),
  ]);
  assert.ok(
    upload.ok(),
    "Authenticated image upload failed with " + upload.status(),
  );
  const media = await upload.json();
  assert.equal(media.storage, "d1");
  assert.ok(media.url.startsWith("/api/media/media/d1-field-visits/"));
  await verifyImage(sales, media.url);
  const privateImage = await sales.request.get(base + media.url);
  assert.equal(privateImage.status(), 200);
  assert.match(privateImage.headers()["content-type"], /^image\/jpeg/);
  const imageBytes = await privateImage.body();
  assert.ok(imageBytes.length > 0);
  const unsigned = await fetch(base + media.url, { redirect: "manual" });
  assert.equal(unsigned.status, 401);
  await unsigned.body?.cancel();
  const local = await draft();
  assert.equal(local.summary, marker);
  assert.equal(local.followUpDate, dueDate);
  assert.equal(local.photos[0].src, media.url);
  assert.ok(
    before.db.companies.some(
      (row) => String(row.id) === String(local.companyId),
    ),
  );
  const timeline =
    base + "/#/timeline?companyId=" + encodeURIComponent(local.companyId);
  await admin.goto(timeline);
  await admin.locator(".field-filter-row input").first().fill(marker);
  assert.equal(await admin.getByText(marker, { exact: false }).count(), 0);
  report(
    "Three isolated sessions, protected field form, existing customer and authenticated private JPEG upload",
  );

  const patches = [];
  sales.on("request", (request) => {
    if (
      new URL(request.url()).pathname === workspacePath &&
      request.method() === "PATCH"
    )
      patches.push(request.postDataJSON());
  });
  const save = button(sales, "บันทึกการเข้าพบ");
  const submit = async () => {
    const [response] = await Promise.all([
      sales.waitForResponse(isResponse(workspacePath, "PATCH"), {
        timeout: 45000,
      }),
      save.click(),
    ]);
    return response;
  };
  let rejectOnce = true;
  const simulateFailure = async (route) => {
    if (rejectOnce && route.request().method() === "PATCH") {
      rejectOnce = false;
      return route.fulfill({
        status: 503,
        json: { error: "Temporary test write failure" },
      });
    }
    return route.continue();
  };
  await sales.route(base + workspacePath, simulateFailure);
  const failure = await submit();
  assert.equal(failure.status(), 503);
  await sales.unroute(base + workspacePath, simulateFailure);
  await sales.locator('#visit-section-7 [role="alert"]').first().waitFor();
  assert.equal(patches.length, 1);
  assert.equal(await sales.locator("#visit-summary").inputValue(), marker);
  assert.equal(await sales.locator("#visit-follow-up").inputValue(), dueDate);
  assert.deepEqual(await draft(), local);
  for (const name of visitCollections) {
    const persisted = await readCollection(db, name);
    assert.equal(persisted.revision, before.collectionRevisions[name]);
    assert.ok(
      JSON.stringify(persisted.rows) === JSON.stringify(before.db[name]),
      name + " changed after the simulated failure",
    );
  }
  report(
    "One failed PATCH leaves all three collections unchanged and retains the complete employee draft",
  );

  // Retry in the same tab. A leaked speculative write would produce duplicate rows.
  const success = await submit();
  if (!success.ok()) {
    const error = await success.json();
    assert.fail(
      `Visit returned ${success.status()}: ${String(error.error).slice(0, 200)}`,
    );
  }
  const result = await success.json();
  await sales.locator(".field-customer-tabs").waitFor({ timeout: 45000 });
  assert.equal(patches.length, 2);
  const sent = patches[1];
  assert.equal(sent.actorId, before.actorId);
  assert.equal(sent.roleKey, "sales_rep");
  assert.equal(sent.expectedRevision, before.revision);
  assert.equal(result.revision, before.revision + 1);
  assert.equal(await draft(), null);
  assert.ok(sales.url().includes(`/companies/${local.companyId}/show`));
  const saved = {};
  for (const name of visitCollections) {
    assert.ok(
      Object.hasOwn(sent.changes, name),
      name + " missing from the single visit PATCH",
    );
    assert.equal(
      sent.collectionRevisions[name],
      before.collectionRevisions[name],
    );
    const persisted = await readCollection(db, name);
    assert.equal(persisted.revision, before.collectionRevisions[name] + 1);
    assert.equal(persisted.rows.length, before.db[name].length + 1);
    saved[name] = persisted.rows;
  }
  const visit = saved.activities.find((row) => row.discussion === marker);
  const reminder = saved.action_items.find(
    (row) => row.description === outcome,
  );
  const photo = saved.activity_photos.find(
    (row) => row.image_src === media.url,
  );
  assert.ok(visit && reminder && photo);
  for (const row of [visit, reminder, photo]) {
    assert.equal(String(row.company_id), String(local.companyId));
    assert.equal(String(row.sales_id), String(before.actorId));
  }
  assert.equal(visit.checkin_lat, 14.12345);
  assert.equal(visit.checkin_lng, 100.54321);
  assert.equal(visit.outcome, outcome);
  assert.equal(visit.follow_up_date, dueDate);
  assert.equal(reminder.due_date, dueDate);
  assert.equal(reminder.status, "open");
  assert.equal(reminder.activity_id, visit.id);
  assert.equal(photo.activity_id, visit.id);
  assert.equal(
    (await readCollection(db, "companies")).revision,
    before.collectionRevisions.companies,
  );
  report(
    "Mobile visit, GPS, follow-up and photo committed once, in a single revision and a single successful PATCH",
  );

  // Verify an already open list observes the commit without navigation or reload.
  await admin.evaluate(() =>
    globalThis.window.dispatchEvent(new Event("ddc:workspace-check")),
  );
  await admin
    .getByText(marker, { exact: false })
    .first()
    .waitFor({ timeout: 45000 });
  await verifyImage(admin, media.url);
  await sales.goto(timeline);
  await sales.reload();
  await sales
    .getByText(marker, { exact: false })
    .first()
    .waitFor({ timeout: 45000 });
  await verifyImage(sales, media.url);
  report(
    "An open administrator timeline refreshed, and a separate employee reload decoded the persisted image",
  );

  const restricted = await workspace(reader, base);
  assert.equal(restricted.roleKey, "read_only");
  assert.equal(
    (await reader.request.get(base + "/api/crm/export")).status(),
    403,
  );
  assert.equal(restricted.revision, result.revision);
  const changedActivities = saved.activities.map((row) =>
    row.id === visit.id ? { ...row, discussion: "Rejected-" + marker } : row,
  );
  const edit = (snapshot) => ({
    actorId: snapshot.actorId,
    roleKey: snapshot.roleKey,
    expectedRevision: snapshot.revision,
    collectionRevisions: {
      activities: snapshot.collectionRevisions.activities,
    },
    changes: { activities: changedActivities },
  });
  await assertRejectedPatch(reader, base, edit(restricted), 403);
  await assertRejectedPatch(sales, base, edit(before), 409);
  const unchanged = await readCollection(db, "activities");
  assert.equal(unchanged.revision, restricted.collectionRevisions.activities);
  assert.ok(
    unchanged.rows.some(
      (row) => row.id === visit.id && row.discussion === marker,
    ),
  );
  report(
    "The Worker denied a current-revision read-only write (403) and a stale same-collection update (409)",
  );

  await sales.goto(base + "/#/lan-account");
  const profileName = sales.locator('input[name="first_name"]');
  await profileName.fill("  Field operator  ");
  assert.equal(await sales.locator(".aa-users").count(), 0);
  const [profileSave] = await Promise.all([
    sales.waitForResponse(isResponse("/api/lan-accounts/profile", "POST")),
    button(sales, "บันทึกข้อมูลส่วนตัว").click(),
  ]);
  assert.equal(profileSave.status(), 200);
  await sales
    .getByText("บันทึกข้อมูลส่วนตัวเรียบร้อยแล้ว", { exact: true })
    .waitFor();
  await sales.reload();
  assert.equal(await profileName.inputValue(), "Field operator");
  await sales.goto(base + "/#/permissions");
  await sales
    .getByText("เฉพาะผู้ดูแลระบบสูงสุดเท่านั้นที่ดูตารางสิทธิ์ได้", {
      exact: true,
    })
    .waitFor();
  assert.equal(await sales.locator(".aa-matrix").count(), 0);
  report(
    "Employee profile changes survived reload and direct role management remained restricted",
  );

  await admin.goto(base + "/#/permissions");
  await admin.locator(".aa-matrix").waitFor();
  assert.equal(await admin.locator(".aa-matrix select").count(), 0);
  await admin.locator(".aa-roles select").selectOption("read_only");
  await admin.getByLabel("ค้นหาประเภทข้อมูล", { exact: true }).fill("ลูกค้า");
  const customers = admin
    .locator(".aa-matrix tbody tr")
    .filter({ hasText: "ลูกค้า" })
    .first();
  await customers.waitFor();
  assert.equal(await customers.locator('[data-scope="all"]').count(), 1);
  assert.equal(await customers.locator('[data-scope="none"]').count(), 6);
  await admin.locator('a[href*="lan-account?manage=1"]').click();
  const employee = admin
    .locator(".aa-users li")
    .filter({ hasText: "ops-reader" });
  await employee.waitFor();
  assert.equal(
    await admin.getByLabel("กรองตามบทบาท", { exact: true }).inputValue(),
    "read_only",
  );
  assert.equal(await admin.locator(".aa-users li").count(), 1);
  await employee.locator("select").selectOption("sales_rep");
  const dialog = admin.getByRole("dialog");
  await dialog.waitFor();
  const [managed] = await Promise.all([
    admin.waitForResponse(isResponse("/api/lan-accounts/manage", "POST")),
    button(dialog, "เปลี่ยนระดับสิทธิ์").click(),
  ]);
  assert.equal(managed.status(), 200);
  await dialog.waitFor({ state: "hidden" });
  await admin
    .getByLabel("กรองตามบทบาท", { exact: true })
    .selectOption("sales_rep");
  assert.equal(await employee.locator("select").inputValue(), "sales_rep");
  const list = await admin.request.get(base + "/api/lan-accounts/users");
  assert.equal(list.status(), 200);
  const users = await list.json();
  assert.equal(
    users.find((user) => user.username === "ops-reader")?.roleKey,
    "sales_rep",
  );
  assert.equal(
    (await reader.request.get(base + "/api/lan-accounts/session")).status(),
    401,
  );
  report(
    "The static role matrix linked to real account management, saved a role change and revoked the prior session",
  );

  const context = { base, db, admin, sales, visit, reminder };
  await verifyCalendar(context);
  const winner = await verifyCommitIsolation(context);
  await verifyBackup(admin, media, imageBytes, visit, winner);
}

async function verifyCalendar({ base, db, admin, sales, visit, reminder }) {
  const tasks = await readCollection(db, "action_items");
  // Model an imported follow-up whose original owner has no active login.
  const fixture = {
    id: Math.max(30000, ...tasks.rows.map((item) => Number(item.id) || 0)) + 1,
    description: "[AG27-A1] Assignment " + randomUUID(),
    company_id: visit.company_id,
    due_date: reminder.due_date,
    sales_id: 3,
    status: "open",
  };
  await db.batch([
    db
      .prepare(
        "UPDATE crm_collections SET body=json_insert(body,'$[#]',json(?)), revision=revision+1 WHERE name='action_items'",
      )
      .bind(JSON.stringify(fixture)),
    db.prepare(
      "UPDATE crm_meta SET value=CAST(value AS INTEGER)+1 WHERE key='revision'",
    ),
  ]);
  const before = await readCollection(db, "action_items");
  assert.equal(before.rows.length, tasks.rows.length + 1);
  async function findTask(page) {
    await page.goto(base + "/#/calendar");
    await page.reload();
    await page
      .locator("summary")
      .filter({ hasText: "งานติดตามรอมอบหมาย" })
      .click();
    await page
      .getByLabel("ค้นหางานรอมอบหมาย", { exact: true })
      .fill(fixture.description);
    const row = page
      .locator("details li")
      .filter({ hasText: fixture.description });
    await row.waitFor();
    return row;
  }
  const ownOnly = await findTask(sales);
  assert.equal(await button(ownOnly, "มอบหมาย").count(), 0);
  const pending = await findTask(admin);
  const requests = [];
  const observe = (request) => {
    if (
      new URL(request.url()).pathname === workspacePath &&
      request.method() === "PATCH"
    )
      requests.push(request.postDataJSON());
  };
  admin.on("request", observe);
  try {
    const dialog = admin.getByRole("dialog", { name: "มอบหมายงานติดตาม" });
    const choose = async () => {
      await button(pending, "มอบหมาย").click();
      await dialog.waitFor();
      assert.ok(await button(dialog, "ยืนยันมอบหมาย").isDisabled());
      await dialog
        .getByRole("combobox", { name: "ผู้รับผิดชอบใหม่" })
        .selectOption(String(visit.sales_id));
    };
    await choose();
    await button(dialog, "ยกเลิก").click();
    await dialog.waitFor({ state: "hidden" });
    assert.equal(requests.length, 0);
    assert.equal(
      (await readCollection(db, "action_items")).revision,
      before.revision,
    );
    await choose();
    const [committed] = await Promise.all([
      admin.waitForResponse(isResponse(workspacePath, "PATCH"), {
        timeout: 45000,
      }),
      button(dialog, "ยืนยันมอบหมาย").click(),
    ]);
    assert.equal(committed.status(), 200);
    await dialog.waitFor({ state: "hidden" });
    await pending.waitFor({ state: "detached" });
    assert.equal(requests.length, 1);
    assert.deepEqual(Object.keys(requests[0].changes), ["action_items"]);
    assert.equal(requests[0].collectionRevisions.action_items, before.revision);
    const after = await readCollection(db, "action_items");
    assert.equal(after.revision, before.revision + 1);
    assert.equal(after.rows.length, before.rows.length);
    const reassigned = after.rows.find((row) => row.id === fixture.id);
    assert.equal(reassigned.sales_id, visit.sales_id);
    assert.equal(reassigned.description, fixture.description);
    assert.equal(reassigned.due_date, fixture.due_date);
    assert.equal(reassigned.status, fixture.status);
    const persisted = await workspace(sales, base);
    assert.equal(
      persisted.db.action_items.find((item) => item.id === fixture.id)
        ?.sales_id,
      visit.sales_id,
    );
  } finally {
    admin.off("request", observe);
  }
  report(
    "Calendar assignment was hidden for own-only staff. Cancellation wrote nothing, and confirmation reassigned a synthetic pending task in one PATCH",
  );
}

function patchAs(page, base, snapshot, changes) {
  return page.request.patch(base + workspacePath, {
    headers: { Origin: base },
    data: {
      actorId: snapshot.actorId,
      roleKey: snapshot.roleKey,
      expectedRevision: snapshot.revision,
      collectionRevisions: Object.fromEntries(
        Object.keys(changes).map((name) => [
          name,
          snapshot.collectionRevisions[name],
        ]),
      ),
      changes,
    },
  });
}

async function patchAuditCount(db) {
  return db
    .prepare(
      "SELECT COUNT(*) AS total FROM crm_audit_logs WHERE action='workspace_patch'",
    )
    .first("total");
}

async function verifyCommitIsolation({
  base,
  db,
  admin,
  sales,
  visit,
  reminder,
}) {
  const [a, b] = await Promise.all([
    workspace(admin, base),
    workspace(sales, base),
  ]);
  assert.equal(a.roleKey, "super_admin");
  assert.equal(b.roleKey, "sales_rep");
  assert.notEqual(a.actorId, b.actorId);
  assert.equal(a.revision, b.revision);
  assert.equal(
    a.collectionRevisions.activities,
    b.collectionRevisions.activities,
  );
  const patchCount = await patchAuditCount(db);
  const editVisit = (view, discussion) =>
    view.db.activities.map((row) =>
      row.id === visit.id ? { ...row, discussion } : row,
    );
  // The first edit is allowed. The second tries to transfer a task the salesperson can only edit as its owner.
  const invalid = await patchAs(sales, base, b, {
    activities: editVisit(b, "Rollback-" + randomUUID()),
    action_items: b.db.action_items.map((row) =>
      row.id === reminder.id ? { ...row, sales_id: a.actorId } : row,
    ),
  });
  assert.equal(invalid.status(), 403);
  assert.equal((await invalid.json()).collection, "action_items");
  for (const name of ["activities", "action_items"]) {
    const persisted = await readCollection(db, name);
    assert.equal(persisted.revision, b.collectionRevisions[name]);
    assert.ok(
      JSON.stringify(persisted.rows) === JSON.stringify(b.db[name]),
      "A rejected cross-collection write changed " + name,
    );
  }
  const current = await sales.request.get(base + workspacePath + "/revision");
  assert.equal((await current.json()).revision, b.revision);
  assert.equal(await patchAuditCount(db), patchCount);
  report(
    "A valid sales visit edit followed by a forbidden owner transfer returned 403 with no row, revision or audit changes",
  );

  // Send both updates before awaiting either response, using independent browser sessions.
  const writers = [
    { page: admin, view: a, value: "Admin-" + randomUUID() },
    { page: sales, view: b, value: "Sales-" + randomUUID() },
  ];
  const responses = await Promise.all(
    writers.map(({ page, view, value }) =>
      patchAs(page, base, view, { activities: editVisit(view, value) }),
    ),
  );
  assert.deepEqual(
    responses.map((response) => response.status()).sort((x, y) => x - y),
    [200, 409],
  );
  const index = responses.findIndex((response) => response.status() === 200);
  const winner = writers[index];
  const success = await responses[index].json();
  const conflict = await responses[1 - index].json();
  assert.deepEqual(conflict.conflictingCollections, ["activities"]);
  assert.equal(success.revision, a.revision + 1);
  assert.equal(
    success.collectionRevisions.activities,
    a.collectionRevisions.activities + 1,
  );
  const persisted = await readCollection(db, "activities");
  assert.equal(persisted.revision, success.collectionRevisions.activities);
  assert.equal(
    persisted.rows.find((row) => row.id === visit.id)?.discussion,
    winner.value,
  );
  assert.equal(await patchAuditCount(db), patchCount + 1);
  const [adminAfter, salesAfter] = await Promise.all([
    workspace(admin, base),
    workspace(sales, base),
  ]);
  for (const view of [adminAfter, salesAfter]) {
    assert.equal(view.revision, success.revision);
    assert.equal(
      view.db.activities.find((row) => row.id === visit.id)?.discussion,
      winner.value,
    );
  }
  report(
    "Concurrent writes from two sessions at the same revision returned exactly 200 and 409, with one stored winner and one new audit event",
  );

  const auditUrl = base + "/api/crm/audit-logs?limit=50";
  const logs = await admin.request.get(auditUrl);
  assert.equal(logs.status(), 200);
  const winners = (await logs.json()).logs.filter(
    (row) =>
      row.action === "workspace_patch" && row.revision === success.revision,
  );
  assert.equal(winners.length, 1);
  const event = winners[0];
  assert.equal(String(event.actor_id), String(winner.view.actorId));
  const changes = JSON.parse(event.detail_json).changes;
  assert.equal(changes.length, 1);
  assert.equal(changes[0].table_name, "activities");
  assert.equal(changes[0].record_id, String(visit.id));
  assert.equal(changes[0].action, "UPDATE");
  assert.deepEqual(changes[0].changed_fields, ["discussion"]);
  const projected = adminAfter.db.audit_log.find(
    (row) => row.id === `history-${event.id}-0`,
  );
  assert.equal(projected?.record_id, String(visit.id));
  assert.equal(projected?.actor_sales_id, winner.view.actorId);
  assert.equal((salesAfter.db.audit_log ?? []).length, 0);
  assert.equal((await sales.request.get(auditUrl)).status(), 403);
  await admin.goto(base + "/#/lan-account");
  await button(admin, "โหลดประวัติการแก้ไข (Audit Log)").click();
  const entry = admin
    .locator(".aa-scroll tbody tr")
    .filter({ hasText: event.actor_username })
    .filter({ hasText: "workspace_patch" })
    .filter({
      has: admin.getByRole("cell", {
        name: String(success.revision),
        exact: true,
      }),
    });
  await entry.first().waitFor();
  report(
    "The admin audit API, workspace history and audit screen agree on the winning revision. Sales receives no audit rows and HTTP 403 from the audit endpoint",
  );
  return { revision: success.revision, value: winner.value };
}

async function verifyBackup(admin, media, imageBytes, visit, winner) {
  const [download] = await Promise.all([
    admin.waitForEvent("download", { timeout: 45000 }),
    button(admin, "ดาวน์โหลดข้อมูลพร้อมไฟล์แนบ (JSON)").click(),
  ]);
  try {
    assert.equal(await download.failure(), null);
    const snapshot = JSON.parse(await readFile(await download.path(), "utf8"));
    assert.equal(snapshot.revision, winner.revision);
    assert.equal(
      snapshot.collections.activities.find((row) => row.id === visit.id)
        ?.discussion,
      winner.value,
    );
    assert.equal(snapshot.mediaManifest.length, 1);
    assert.equal(snapshot.mediaFiles.length, 1);
    const manifest = snapshot.mediaManifest[0];
    assert.equal(manifest.media_key, media.key);
    assert.equal(manifest.content_type, "image/jpeg");
    assert.equal(manifest.byte_size, imageBytes.length);
    const file = snapshot.mediaFiles[0];
    assert.equal(file.key, media.key);
    const prefix = "data:image/jpeg;base64,";
    assert.ok(file.dataUrl.startsWith(prefix));
    assert.ok(
      Buffer.from(file.dataUrl.slice(prefix.length), "base64").equals(
        imageBytes,
      ),
      "The backup JPEG differs from the original private download",
    );
  } finally {
    await download.delete();
  }
  report(
    "The browser's JSON export includes the winning revision and a byte-identical private JPEG. The read-only session was denied export (403)",
  );
}
