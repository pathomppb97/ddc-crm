import assert from "node:assert/strict";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { convertV4MiniflareOptions, Miniflare } from "miniflare";

// Keep both upstreams inside the simulator. Real workerd parses the outgoing
// request options before dispatching to these fixtures, unlike a Node fetch spy.
async function exerciseErp(t, erpReadEnabled) {
  const crm = "https://crm.example.test";
  const erp = "https://ddcthailand.operations.dynamics.com";
  const tenant = "b9313e4a-150a-4e58-80cc-70b179e603f5";
  const tokenEndpoint = `https://login.microsoftonline.com/${tenant}/oauth2/v2.0/token`;
  const clientId = randomUUID();
  const random = () => randomBytes(32).toString("hex");
  const clientSecret = random() + " +&%";
  const accessToken = random();
  const session = random();
  const tokenRequests = [];
  let erpStatus = 200;
  let unexpectedUpstreams = 0;
  const erpRequests = [];
  const datasets = [
    [
      "products",
      "DVReleasedProducts",
      { ItemNumber: "I1", ProductNumber: "P1", ProductName: "Product" },
      { productNumber: "P1", productName: "Product" },
    ],
    [
      "customers",
      "Customers",
      { CustomerAccount: "C1", Name: "Customer" },
      { customerAccount: "C1", customerName: "Customer" },
    ],
    [
      "stock",
      "DDCInventOnHandDetails",
      {
        ItemNumber: "I1",
        InventoryDimensionId: "D1",
        PhysicalInventoryQuantity: "12.25",
      },
      { itemNumber: "I1", onHandQuantity: "12.25" },
    ],
  ];
  async function upstream(request) {
    if (request.url === tokenEndpoint) {
      assert.equal(request.method, "POST");
      assert.match(
        request.headers.get("content-type"),
        /application\/x-www-form-urlencoded/,
      );
      const form = new URLSearchParams(await request.text());
      assert.equal(form.get("grant_type"), "client_credentials");
      assert.equal(form.get("client_id"), clientId);
      assert.equal(form.get("client_secret"), clientSecret);
      assert.equal(form.get("scope"), erp + "/.default");
      assert.ok(!form.has("code") && !form.has("refresh_token"));
      tokenRequests.push("client_credentials");
      return Response.json({
        access_token: accessToken,
        token_type: "Bearer",
        expires_in: 3600,
      });
    }
    const url = new URL(request.url);
    const ds = datasets.find(([, set]) => url.pathname === "/data/" + set);
    if (url.origin !== erp || !ds) {
      unexpectedUpstreams++;
      return new Response(null, { status: 403 });
    }
    assert.equal(request.headers.get("Authorization"), "Bearer " + accessToken);
    assert.equal(request.method, "GET");
    const filter = url.searchParams.get("$filter");
    assert.match(filter, /dataAreaId eq 'ddc'/);
    erpRequests.push(ds[0]);
    if (erpStatus === 307)
      return Response.redirect(
        "https://elsewhere.example.invalid/redirect",
        307,
      );
    if (erpStatus !== 200) return new Response(null, { status: erpStatus });
    return Response.json({
      value: url.searchParams.has("$skip")
        ? []
        : [{ ...ds[2], dataAreaId: "ddc", Extra: "discard" }],
    });
  }
  const bundle = await build({
    entryPoints: [fileURLToPath(new URL("./worker.ts", import.meta.url))],
    format: "esm",
    platform: "browser",
    bundle: true,
    write: false,
    logLevel: "silent",
  });
  const runtime = new Miniflare(
    convertV4MiniflareOptions({
      modules: true,
      script: bundle.outputFiles[0].text,
      rootPath: tmpdir(),
      name: "ddc-erp-runtime-test",
      host: "127.0.0.1",
      port: 0,
      cf: false,
      enableDevRegistry: false,
      unsafeEphemeralDurableObjects: true,
      compatibilityDate: "2026-11-30",
      compatibilityFlags: ["nodejs_compat"],
      d1Databases: { DB: randomUUID() },
      bindings: {
        ERP_READ_ENABLED: erpReadEnabled,
        ERP_TENANT_ID: tenant,
        ERP_CLIENT_ID: clientId,
        ERP_CLIENT_SECRET: clientSecret,
      },
      outboundService: upstream,
    }),
  );
  t.after(() => runtime.dispose());
  const db = await runtime.getD1Database("DB");
  const schema = await readFile(
    new URL("./schema.sql", import.meta.url),
    "utf8",
  );
  for (const sql of schema.split(";").filter((statement) => statement.trim()))
    await db.prepare(sql).run();
  const role = "sales_engineer";
  await db
    .prepare(
      "INSERT INTO crm_accounts(id,username,role_key,salt,hash,created_at,updated_at) VALUES (1,'runtime-test',?,'','',0,0)",
    )
    .bind(role)
    .run();
  await db
    .prepare("INSERT INTO crm_sessions(token,account_id,expires) VALUES(?,1,?)")
    .bind(
      createHash("sha256").update(session).digest("hex"),
      Math.floor(Date.now() / 1000) + 3600,
    )
    .run();
  const grants = [
    "erp_integration",
    "products",
    "customers",
    "erp_documents",
  ].map((resource) => ({
    role_key: role,
    resource,
    action: "read",
    scope: "all",
  }));
  await db
    .prepare(
      "INSERT INTO crm_collections(name,body,updated_at) VALUES ('role_permissions',?,0)",
    )
    .bind(JSON.stringify(grants))
    .run();
  const route = (path) =>
    runtime.dispatchFetch(crm + "/api/erp/" + path, {
      headers: { Cookie: "__Host-ddc_crm_session=" + session },
    });
  if (!erpReadEnabled) {
    for (const path of [
      "status",
      ...datasets.map(([domain]) => "read?domain=" + domain),
    ]) {
      const response = await route(path);
      assert.equal(response.status, 404);
      assert.equal((await response.json()).code, "erp_disabled");
      assert.equal(
        (await runtime.dispatchFetch(crm + "/api/erp/" + path)).status,
        401,
      );
    }
    assert.equal(tokenRequests.length, 0);
    assert.equal(erpRequests.length, 0);
    assert.equal(unexpectedUpstreams, 0);
    return;
  }
  assert.deepEqual(await (await route("status")).json(), {
    configured: true,
    mode: "application",
  });
  const pages = await Promise.all(
    datasets.map(async ([domain, , , expected]) => {
      const reply = await route("read?domain=" + domain);
      assert.equal(reply.status, 200);
      const page = await reply.json();
      assert.deepEqual(page.rows, [expected]);
      assert.equal(page.nextCursor, null);
      return page;
    }),
  );
  assert.equal(pages.length, 3);
  assert.ok(tokenRequests.length >= 1 && tokenRequests.length <= 3);
  const fetched = tokenRequests.length;
  await route("read?domain=products");
  assert.equal(tokenRequests.length, fetched);
  erpStatus = 403;
  const before = erpRequests.length;
  assert.equal((await route("read?domain=customers")).status, 403);
  assert.equal(erpRequests.length, before + 1);
  assert.equal(tokenRequests.length, fetched);
  erpStatus = 307;
  assert.equal((await route("read?domain=products")).status, 502);
  assert.equal(unexpectedUpstreams, 0);
}

test("workerd suspends ERP for a signed-in employee before any outbound request", (t) =>
  exerciseErp(t, false));
test("workerd serves an explicitly enabled ERP integration using application credentials", (t) =>
  exerciseErp(t, true));

test("inventory only: enforce grants, cache successful reads and expire failed live fallback", async (t) => {
  const { fixture } = await import("./workerdFixture.mjs");
  let denied = false;
  const { db, request } = await fixture(
    t,
    {
      ERP_READ_ENABLED: true,
      ERP_TENANT_ID: "b9313e4a-150a-4e58-80cc-70b179e603f5",
      ERP_CLIENT_ID: randomUUID(),
      ERP_CLIENT_SECRET: randomUUID(),
    },
    async (r) => {
      if (new URL(r.url).hostname === "login.microsoftonline.com")
        return Response.json({
          access_token: randomUUID(),
          expires_in: 3600,
          token_type: "Bearer",
        });
      assert.equal(new URL(r.url).pathname, "/data/DDCInventOnHandDetails");
      return denied
        ? new Response(null, { status: 403 })
        : Response.json({
            value: [
              {
                dataAreaId: "ddc",
                ItemNumber: "ABC",
                WarehouseId: "FG",
                InventoryDimensionId: "D",
                PhysicalInventoryQuantity: 7,
                AvailablePhysicalQuantity: 4,
              },
            ],
          });
    },
  );
  const path = "/api/erp/inventory?items=ABC";
  await request(null, "GET", path, null, 401);
  await request("restricted", "GET", path, null, 403);
  await request("admin", "GET", path + "%27", null, 400);
  const live = await request("admin", "GET", path, null, 200);
  assert.equal(live.rows[0].fg, "7");
  denied = true;
  const old = await request("admin", "GET", path, null, 200);
  assert.equal(old.snapshot, true);
  assert.equal(old.sourceError, "erp_access_denied");
  assert.equal(old.rows[0].fgAvailable, "4");
  await request("restricted", "GET", path, null, 403);
  await db.prepare("UPDATE crm_inventory_cache SET read_at='2000-01-01'").run();
  await request("admin", "GET", path, null, 403);
});
