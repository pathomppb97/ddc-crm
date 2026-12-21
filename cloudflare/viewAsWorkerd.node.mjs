import assert from "node:assert/strict";
import { test } from "node:test";
import { fixture } from "./workerdFixture.mjs";
import { DEFAULT_ROLE_KEYS } from "../src/ddc/domain/defaultPermissions.ts";

const session = "/api/lan-accounts/session";
const workspace = "/api/crm/workspace";
const seller = "user:1000001";

async function setup(t) {
  const { db, request } = await fixture(t, { ERP_READ_ENABLED: true });
  return {
    db,
    request: (name, method, path, body, expected, target) =>
      request(
        name,
        method,
        target === undefined ? path : "/api/view-as/" + target + path.slice(4),
        body,
        expected,
      ),
  };
}

test("admin preview uses the target's actual scope and never changes the session", async (t) => {
  const { db, request } = await setup(t);
  await db
    .prepare(
      "INSERT INTO crm_meta(key,value) VALUES ('seeded','true'),('revision','9')",
    )
    .run();
  await db
    .prepare(
      "INSERT INTO crm_collections(name,body,updated_at) VALUES('notifications',?,0)",
    )
    .bind(
      JSON.stringify([
        { id: 1, recipient_sales_id: 1000001 },
        { id: 2, recipient_sales_id: 1000002 },
      ]),
    )
    .run();
  const admin = await request("admin", "GET", session, null, 200);
  for (const path of [
    session,
    "/api/lan-accounts/profile",
    workspace,
    workspace + "/revision",
    "/api/crm/fulfillment",
    "/api/crm/fulfillment/so-requests",
  ]) {
    const real = await request("seller", "GET", path, null, 200);
    const preview = await request("admin", "GET", path, null, 200, seller);
    assert.deepEqual(preview, real, path);
  }
  const other = await request(
    "admin",
    "GET",
    workspace,
    null,
    200,
    "user:1000002",
  );
  assert.deepEqual(
    other.db.notifications.map((n) => n.id),
    [2],
  );
  await request("admin", "HEAD", "/api/crm/fulfillment", null, 200, seller);
  await request("admin", "GET", "/api/lan-accounts/users", null, 403, seller);
  await request(
    "admin",
    "GET",
    "/api/erp/bridge?domain=customer-orders&companyId=21&ref=DEB0141011",
    null,
    403,
    seller,
  );
  for (const role of DEFAULT_ROLE_KEYS.filter((r) => r !== "super_admin")) {
    const view = await request(
      "admin",
      "GET",
      session,
      null,
      200,
      "role:" + role,
    );
    assert.equal(view.roleKey, role);
    assert.ok(view.id < 0);
  }
  const generic = await request(
    "admin",
    "GET",
    workspace,
    null,
    200,
    "role:sales_rep",
  );
  assert.equal(generic.db.notifications.length, 0);
  assert.deepEqual(await request("admin", "GET", session, null, 200), admin);
});

test("preview rejects nonadmins, stale or invalid targets, and writes including auth and uploads", async (t) => {
  const { db, request } = await setup(t);
  await request(null, "GET", session, null, 401, seller);
  for (const name of ["seller", "reviewer", "manager", "salesAdmin"]) {
    await request(name, "GET", session, null, 403, "role:system_admin");
    await request(name, "GET", workspace, null, 403, seller);
    await request(name, "GET", "/api/media/sample", null, 403, seller);
  }
  for (const target of [
    "role:super_admin",
    "role:bogus",
    "user:1000005",
    "user:1",
    "user:-1",
    "user:1000001.0",
    "user:999999999",
    "",
  ]) {
    await request("admin", "GET", session, null, 403, target);
  }
  for (const [method, path] of [
    ["POST", "/api/lan-accounts/logout"],
    ["POST", "/api/lan-accounts/login"],
    ["POST", "/api/lan-accounts/manage"],
    ["PATCH", workspace],
    ["PUT", "/api/crm/fulfillment/1"],
    ["POST", "/api/media/upload"],
    ["DELETE", "/api/media/sample"],
    ["POST", "/api/erp/connect"],
  ]) {
    const result = await request("admin", method, path, {}, 403, seller);
    assert.equal(result.code, "preview_read_only");
  }
  await db
    .prepare("UPDATE crm_accounts SET role_key='sales_manager' WHERE id=1")
    .run();
  assert.equal(
    (await request("admin", "GET", session, null, 200, seller)).roleKey,
    "sales_manager",
  );
  await db.prepare("UPDATE crm_accounts SET disabled=1 WHERE id=1").run();
  await request("admin", "GET", workspace, null, 403, seller);
  assert.equal(
    (await request("admin", "GET", session, null, 200)).roleKey,
    "super_admin",
  );
});
