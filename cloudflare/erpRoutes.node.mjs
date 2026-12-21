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
      value: target.searchParams.has("$skip")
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

test("customer history reads mapped accounts beyond the register window and enforces scope", async (t) => {
  const { db, route, configure, grantRole, crmSession } = fixture(t, true);
  configure();
  const role = "system_admin";
  const user = crmSession(role);
  const req = (query = "ref=QA0001") =>
    route("/api/erp/bridge?domain=customer-orders&" + query, user);
  const path = "/api/erp/bridge?domain=customer-orders&ref=QA0001";
  assert.equal((await route(path)).status, 401);
  grantRole(role, [["erp_integration"], ["sales_orders"]]);
  assert.equal((await req()).status, 403);
  grantRole(role, [["erp_integration"], ["sales_orders"], ["customers"]]);
  assert.equal((await req()).status, 404);
  db.prepare(
    "INSERT INTO crm_collections(name,body,updated_at) VALUES ('companies', ?, 0)",
  ).run(
    JSON.stringify([
      {
        custom_fields: {
          d365_master: {
            company: "ddc",
            environment: "production",
            customer_account: "QA0001",
          },
        },
      },
    ]),
  );
  assert.equal((await req("ref=QA0001&offset=-1")).status, 400);
  assert.equal((await req("ref=QA0001%27")).status, 400);
  let mismatch = false;
  const reads = [];
  t.mock.method(globalThis, "fetch", async (url, init) => {
    const target = new URL(url);
    if (target.hostname === "login.microsoftonline.com")
      return Response.json({
        token_type: "Bearer",
        access_token: random(),
        expires_in: 3600,
      });
    reads.push([target, init.method]);
    return Response.json({
      value: Array.from(
        { length: target.searchParams.has("$skip") ? 1 : 51 },
        (_, i) => ({
          dataAreaId: "ddc",
          SalesOrderNumber:
            "TEST" + (i + Number(target.searchParams.get("$skip"))),
          OrderingCustomerAccountNumber: mismatch ? "OTHER" : "QA0001",
          OrderCreationDateTime: "2022-11-03T01:00:00Z",
          SalesOrderStatus: "Invoiced",
          PrivateField: "omit",
        }),
      ),
    });
  });
  const res = await req();
  assert.equal(res.status, 200);
  const result = await res.json();
  assert.equal(result.rows.length, 50);
  assert.equal(result.more, true);
  assert.equal(result.rows[0].created_at, "2022-11-03T01:00:00Z");
  assert.equal(result.rows[0].PrivateField, undefined);
  const second = await (await req("ref=QA0001&offset=50")).json();
  assert.equal(second.rows[0].so, "TEST50");
  assert.equal(second.more, false);
  assert.equal(reads[0][0].pathname, "/data/SalesOrderHeadersV2");
  assert.equal(
    reads[0][0].searchParams.get("$filter"),
    "dataAreaId eq 'ddc' and OrderingCustomerAccountNumber eq 'QA0001'",
  );
  assert.equal(reads[0][1], "GET");
  mismatch = true;
  assert.equal((await req()).status, 502);
});

test("field sales order history checks current ownership and the SO account on every read", async (t) => {
  const { db, route, configure, grantRole, crmSession } = fixture(t, true);
  configure();
  const alice = crmSession("sales_rep"),
    bob = crmSession("sales_engineer");
  grantRole("sales_rep", [["customers"], ["sales_orders"]]);
  const assign = (id) =>
    db
      .prepare(
        "INSERT OR REPLACE INTO crm_collections(name,body,updated_at) VALUES ('companies',?,0)",
      )
      .run(
        JSON.stringify([
          {
            id: 21,
            sales_id: id ? 1000000 + id : null,
            custom_fields: {
              d365_master: {
                company: "ddc",
                environment: "production",
                customer_account: "C1",
              },
            },
          },
        ]),
      );
  const req = (user, domain = "customer-orders&ref=C1", id = 21) =>
    route("/api/erp/bridge?companyId=" + id + "&domain=" + domain, user);
  let calls = 0;
  t.mock.method(globalThis, "fetch", async (url) => {
    const target = new URL(url);
    if (target.hostname === "login.microsoftonline.com")
      return Response.json({
        token_type: "Bearer",
        access_token: random(),
        expires_in: 3600,
      });
    calls++;
    const wrong = target.searchParams.get("$filter").includes("OTHER");
    return Response.json({
      value: [
        {
          dataAreaId: "ddc",
          SalesOrderNumber: wrong ? "OTHER" : "OLD",
          OrderingCustomerAccountNumber: wrong ? "C2" : "C1",
          OrderCreationDateTime: "2018-01-02T00:00:00Z",
          SalesOrderStatus: "Invoiced",
          LineNumber: 1,
          ItemNumber: "ABC",
        },
      ],
    });
  });
  assign(null);
  assert.equal((await req(alice)).status, 403);
  assign(alice.id);
  assert.equal((await req(bob)).status, 403);
  assert.equal((await req(alice, undefined, 22)).status, 403);
  assert.equal((await req(alice, "customer-orders&ref=C2")).status, 403);
  assert.equal(calls, 0);
  assert.equal((await (await req(alice)).json()).rows[0].so, "OLD");
  assert.equal((await req(alice, "lines&account=C1&ref=OTHER")).status, 403);
  assert.equal((await req(alice, "lines&account=C1&ref=OLD")).status, 200);
  assert.equal((await req(alice, "chain&ref=OLD")).status, 403);
  assign(bob.id);
  assert.equal((await req(alice)).status, 403);
  assert.equal((await req(bob)).status, 200);
});
