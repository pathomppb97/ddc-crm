import assert from "node:assert/strict";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { test } from "node:test";
import worker from "./worker.ts";

const origin = "https://crm.example.test";
const tenantId = "b9313e4a-150a-4e58-80cc-70b179e603f5";
const dataOrigin = "https://ddcthailand.operations.dynamics.com";
const random = () => randomBytes(32).toString("hex");

function fixture(t, erpReadEnabled) {
  const db = new DatabaseSync(":memory:");
  t.after(() => db.close());
  db.exec("PRAGMA foreign_keys=ON");
  db.exec(readFileSync(new URL("./schema.sql", import.meta.url), "utf8"));
  const env = {
    ...(erpReadEnabled === undefined
      ? {}
      : { ERP_READ_ENABLED: erpReadEnabled }),
    DB: {
      prepare(sql) {
        const statement = db.prepare(sql);
        return {
          bind(...args) {
            return {
              all: () => ({ results: statement.all(...args) }),
              first: () => statement.get(...args),
              run: () => ({
                meta: { changes: statement.run(...args).changes },
              }),
            };
          },
        };
      },
    },
    ASSETS: {
      fetch() {
        throw Error("Tests should never serve private assets");
      },
    },
  };
  const crmSession = (role) => {
    const account = db
      .prepare(
        "INSERT INTO crm_accounts(username, role_key, salt, hash, created_at, updated_at) VALUES (?, ?, '', '', 0, 0)",
      )
      .run(randomUUID(), role);
    const token = random();
    const tokenHash = createHash("sha256").update(token).digest("hex");
    db.prepare(
      "INSERT INTO crm_sessions(token, account_id, expires) VALUES (?, ?, ?)",
    ).run(
      tokenHash,
      account.lastInsertRowid,
      Math.floor(Date.now() / 1000) + 3600,
    );
    return {
      cookie: `__Host-ddc_crm_session=${token}`,
      id: account.lastInsertRowid,
    };
  };
  const grantRole = (role, entries) => {
    const rows = entries.map(([resource, action = "read", scope = "all"]) => ({
      resource,
      role_key: role,
      action,
      scope,
    }));
    db.prepare(
      `INSERT INTO crm_collections(name,body,updated_at) VALUES ('role_permissions', ?, 0)
      ON CONFLICT(name) DO UPDATE SET body = excluded.body`,
    ).run(JSON.stringify(rows));
  };
  const configure = () =>
    Object.assign(env, {
      ERP_CLIENT_ID: randomUUID(),
      ERP_CLIENT_SECRET: random(),
      ERP_TENANT_ID: tenantId,
    });
  const route = (
    path,
    { method = "GET", cookie, body, source = origin } = {},
  ) => {
    const headers = new Headers({
      Origin: source,
      "Content-Type": "application/json",
    });
    if (cookie) headers.set("Cookie", cookie);
    return worker.fetch(
      new Request(origin + path, {
        method,
        headers,
        body: body === undefined ? undefined : JSON.stringify(body),
      }),
      env,
      { waitUntil: () => {} },
    );
  };
  return { db, route, configure, grantRole, crmSession };
}

test("unauthenticated ERP requests are gated and cross-origin mutations are rejected", async (t) => {
  const { route } = fixture(t);
  for (const [method, path] of [
    ["GET", "status"],
    ["GET", "read?domain=products"],
    ["POST", "connect"],
    ["POST", "complete"],
    ["POST", "disconnect"],
    ["GET", "unknown"],
  ]) {
    assert.equal((await route("/api/erp/" + path, { method })).status, 401);
  }
  assert.equal(
    (
      await route("/api/erp/status", {
        cookie: `__Host-ddc_crm_session=${random()}`,
      })
    ).status,
    401,
  );
  assert.equal(
    (
      await route("/api/erp/connect", {
        method: "POST",
        source: "https://other.example.test",
      })
    ).status,
    403,
  );
  assert.equal((await route("/assets/private.js")).status, 401);
  const login = await route("/");
  assert.equal(login.status, 200);
  assert.match(login.headers.get("Content-Type"), /text\/html/);
});

test("missing or non-boolean enablement suspends every ERP route even for a configured super admin", async (t) => {
  const upstream = t.mock.method(globalThis, "fetch", () =>
    assert.fail("Unexpected external request"),
  );
  for (const flag of [undefined, false, "true"]) {
    const { route, configure, crmSession } = fixture(t, flag);
    configure();
    const { cookie } = crmSession("super_admin");
    for (const [method, path] of [
      ["GET", "/api/erp"],
      ["GET", "/api/erp/"],
      ["GET", "/api/erp/status"],
      ["GET", "/api/erp/read?domain=products"],
      ["GET", "/api/erp/read?domain=customers"],
      ["GET", "/api/erp/read?domain=stock"],
      ["POST", "/api/erp/connect"],
      ["POST", "/api/erp/complete"],
      ["POST", "/api/erp/disconnect"],
      ["GET", "/api/erp/unknown"],
    ]) {
      assert.equal((await route(path, { method })).status, 401);
      const result = await route(path, { method, cookie });
      assert.equal(result.status, 404);
      assert.equal((await result.json()).code, "erp_disabled");
    }
  }
  assert.equal(upstream.mock.callCount(), 0);
});

test("integration access and each dataset require a current CRM read grant covering all records", async (t) => {
  const { db, route, configure, grantRole, crmSession } = fixture(t, true);
  const role = "sales_engineer";
  const { cookie, id } = crmSession(role);
  const admin = crmSession("super_admin");
  const blockedNetwork = t.mock.method(globalThis, "fetch", () => {
    throw Error("Unexpected external call");
  });
  assert.equal((await route("/api/erp/status", { cookie })).status, 403);
  grantRole(role, [["erp_integration", "update"], ["products"]]);
  assert.equal(
    (await route("/api/erp/read?domain=products", { cookie })).status,
    403,
  );
  grantRole(role, [
    ["erp_integration"],
    ["products", "read", "own"],
    ["customers", "update"],
  ]);
  for (const domain of ["products", "customers", "stock"]) {
    assert.equal(
      (await route("/api/erp/read?domain=" + domain, { cookie })).status,
      403,
    );
  }
  assert.deepEqual(await (await route("/api/erp/status", { cookie })).json(), {
    configured: false,
    mode: "application",
  });
  assert.equal(
    (await route("/api/erp/read?domain=stock", { cookie: admin.cookie }))
      .status,
    503,
  );
  configure();
  assert.deepEqual(await (await route("/api/erp/status", { cookie })).json(), {
    configured: true,
    mode: "application",
  });
  for (const path of ["connect", "complete", "disconnect"]) {
    assert.equal(
      (await route("/api/erp/" + path, { method: "POST", cookie })).status,
      404,
    );
  }
  assert.equal(
    (await route("/api/erp/read?domain=unlisted", { cookie })).status,
    400,
  );
  grantRole(role, []);
  assert.equal((await route("/api/erp/status", { cookie })).status, 403);
  db.prepare("UPDATE crm_accounts SET disabled=1 WHERE id=?").run(id);
  assert.equal((await route("/api/erp/status", { cookie })).status, 401);
  assert.equal(blockedNetwork.mock.callCount(), 0);
});

test("authorized CRM accounts use the application's credential; ERP denials do not switch identity", async (t) => {
  const { db, route, configure, grantRole, crmSession } = fixture(t, true);
  const settings = configure();
  const role = "sales_engineer";
  const employee = crmSession(role);
  const teammate = crmSession(role);
  grantRole(role, [["erp_integration"], ["products"]]);
  let erpStatus = 200;
  let tokenRequests = 0;
  let token = random();
  let reads = 0;
  t.mock.method(globalThis, "fetch", async (url, init) => {
    if (
      String(url) ===
      `https://login.microsoftonline.com/${tenantId}/oauth2/v2.0/token`
    ) {
      tokenRequests++;
      const form = new URLSearchParams(init.body);
      assert.equal(form.get("grant_type"), "client_credentials");
      assert.equal(form.get("client_secret"), settings.ERP_CLIENT_SECRET);
      assert.equal(form.get("scope"), dataOrigin + "/.default");
      token = random();
      return Response.json({
        token_type: "Bearer",
        access_token: token,
        expires_in: 3600,
      });
    }
    const target = new URL(url);
    assert.equal(target.origin, dataOrigin);
    assert.equal(target.pathname, "/data/DVReleasedProducts");
    assert.equal(init.method, "GET");
    assert.equal(
      new Headers(init.headers).get("Authorization"),
      "Bearer " + token,
    );
    assert.match(target.searchParams.get("$filter"), /dataAreaId eq 'ddc'/);
    reads++;
    if (erpStatus !== 200) return new Response(null, { status: erpStatus });
    return Response.json({
      value: target.searchParams.get("$filter").includes(" gt ")
        ? []
        : [
            {
              dataAreaId: "ddc",
              ItemNumber: "ITEM-1",
              ProductNumber: "P1",
              ProductName: "Test product",
              PrivateField: "omit",
            },
          ],
    });
  });
  const read = (e) =>
    route("/api/erp/read?domain=products", { cookie: e.cookie });
  const first = await read(employee);
  assert.equal(first.status, 200);
  const data = await first.json();
  assert.deepEqual(data.rows, [
    { productNumber: "P1", productName: "Test product" },
  ]);
  assert.equal(data.company, "ddc");
  assert.equal(new Date(data.readAt).toISOString(), data.readAt);
  assert.equal((await read(teammate)).status, 200);
  assert.equal(tokenRequests, 1);
  assert.equal(
    db.prepare("SELECT count(*) AS n FROM crm_erp_grants").get().n,
    0,
  );
  erpStatus = 403;
  const prev = reads;
  assert.equal((await read(employee)).status, 403);
  assert.equal(reads, prev + 1);
  assert.equal(tokenRequests, 1);
  erpStatus = 401;
  const denied = await read(employee);
  assert.equal(denied.status, 403);
  assert.equal((await denied.json()).code, "erp_service_identity_rejected");
  assert.equal(tokenRequests, 2);
  grantRole(role, [["erp_integration"]]);
  const end = reads;
  assert.equal((await read(employee)).status, 403);
  assert.equal(reads, end);
});
