import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID, pbkdf2Sync, randomBytes } from "node:crypto";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { createCrmServer } from "../scripts/crm-mcp.mjs";
import { fixture } from "./workerdFixture.mjs";
const client = () => new Client({ name: "crm-contract", version: "1.0" });
test("CRM stdio: read-only discovery, no unconfigured data", async () => {
  const connection = new StdioClientTransport({
    command: process.execPath,
    args: ["scripts/crm-mcp.mjs"],
    env: { DDC_CRM_USER: "", DDC_CRM_PASSWORD: "", DDC_CRM_WRITE: "" },
  });
  const c = client();
  try {
    await c.connect(connection);
    const all = (await c.listTools()).tools;
    assert.equal(all.length, 18);
    assert.ok(all.every((t) => t.annotations.readOnlyHint));
    assert.equal(
      (await c.callTool({ name: "crm_status", arguments: {} })).isError,
      true,
    );
  } finally {
    await c.close();
  }
});
test("CRM MCP login, read scope, projection, limited forecast creation and logout", async (t) => {
  const { db, request, runtime } = await fixture(t);
  const password = randomUUID(),
    salt = randomBytes(16).toString("hex");
  await db
    .prepare("UPDATE crm_accounts SET salt=?,hash=? WHERE username='seller'")
    .bind(
      salt,
      pbkdf2Sync(password, salt, 100000, 32, "sha256").toString("hex"),
    )
    .run();
  await request(null, "GET", "/api/crm/v1/companies", null, 401);
  await request("seller", "GET", "/api/crm/v1/crm_accounts", null, 404);
  await request("seller", "GET", "/api/crm/v1/companies?limit=100", null, 400);
  await request("seller", "POST", "/api/crm/v1/companies", {}, 405);
  const { server, logout } = createCrmServer({
    username: "seller",
    password,
    write: true,
    transport: (url, opts) => runtime.dispatchFetch(url, opts),
  });
  const [s, c] = InMemoryTransport.createLinkedPair(),
    m = client();
  await server.connect(s);
  await m.connect(c);
  try {
    const invoke = (name, args = {}) => m.callTool({ name, arguments: args });
    const result = await invoke("crm_companies", { q: "Test customer" });
    assert.ok(!result.isError, result.content[0].text);
    assert.equal(JSON.parse(result.content[0].text).total, 1);
    assert.equal((await invoke("crm_account_roles")).isError, true);
    const data = {
      requestId: randomUUID(),
      companyId: "21",
      customer: "Test customer",
      item: "P1",
      description: "Test",
      qty: 5,
      unit: "EA",
      season: "2027",
      confirm: "SUBMIT_FORECAST",
    };
    assert.ok(!(await invoke("crm_submit_forecast", data)).isError);
    assert.equal((await invoke("crm_submit_forecast", data)).isError, true);
    assert.equal(
      JSON.parse((await invoke("crm_forecasts")).content[0].text).length,
      1,
    );
    assert.equal(
      JSON.parse((await invoke("crm_so_requests")).content[0].text).length,
      0,
    );
    await logout();
    assert.equal((await invoke("crm_companies")).isError, true);
  } finally {
    await m.close();
    await server.close();
  }
});

test("Agent, Sales Admin and Manager share CRM persistence; no double approval or direct production write", async (t) => {
  let header, line;
  const posts = [];
  const { db, request, runtime } = await fixture(
    t,
    { SO_TEST_CLIENT_ID: "fixture", SO_TEST_CLIENT_SECRET: "fixture" },
    async (req) => {
      const u = new URL(req.url);
      if (u.hostname === "login.microsoftonline.com")
        return Response.json({ access_token: "fixture" });
      assert.equal(u.hostname, "ddc-test.sandbox.operations.dynamics.com");
      const entity = u.pathname.split("/").pop();
      if (req.method === "POST") {
        posts.push(entity);
        const data = await req.json();
        if (entity === "SalesOrderHeadersV2")
          header = { ...data, SalesOrderNumber: "SSO-FIXTURE" };
        else line = data;
        return Response.json(header, { status: 201 });
      }
      return Response.json({
        value:
          entity === "ReleasedProductsV2"
            ? [{ ItemNumber: "P1", SalesUnitSymbol: "EA" }]
            : entity === "CustomersV3"
              ? [
                  {
                    CustomerAccount: "C1",
                    OnHoldStatus: "No",
                    InvoiceAccount: "C1",
                  },
                ]
              : entity === "CustomerPostalAddresses"
                ? [{ AddressLocationId: "L1", AddressStreet: "Farm" }]
                : [entity === "SalesOrderLines" ? line : header].filter(
                    Boolean,
                  ),
      });
    },
  );

  async function login(username) {
    const password = randomUUID(),
      salt = randomBytes(16).toString("hex");
    await db
      .prepare("UPDATE crm_accounts SET salt=?,hash=? WHERE username=?")
      .bind(
        salt,
        pbkdf2Sync(password, salt, 100000, 32, "sha256").toString("hex"),
        username,
      )
      .run();
    const { server } = createCrmServer({
      username,
      password,
      write: true,
      workflow: true,
      transport: (url, opts) => runtime.dispatchFetch(url, opts),
    });
    const [s, c] = InMemoryTransport.createLinkedPair(),
      m = client();
    await server.connect(s);
    await m.connect(c);
    t.after(async () => {
      await m.close();
      await server.close();
    });
    return async (name, args = {}) => {
      const response = await m.callTool({ name, arguments: args });
      return response.isError
        ? response.content[0].text
        : JSON.parse(response.content[0].text);
    };
  }
  await db
    .prepare(
      "UPDATE crm_accounts SET username='salesadmin' WHERE username='salesAdmin'",
    )
    .run();
  const seller = await login("seller"),
    admin = await login("salesadmin"),
    manager = await login("manager");
  const forecastId = randomUUID(),
    id = randomUUID();
  assert.equal(
    (
      await seller("crm_submit_forecast", {
        requestId: forecastId,
        companyId: "21",
        customer: "Test customer",
        item: "P1",
        description: "Part",
        unit: "EA",
        qty: 5,
        season: "2027",
        confirm: "SUBMIT_FORECAST",
      })
    ).id,
    forecastId,
  );
  const plans = await request(
    "seller",
    "GET",
    "/api/crm/fulfillment/forecasts",
    null,
    200,
  );
  assert.equal(plans.plans[0].channel, "mcp");
  const addresses = await admin("crm_get_delivery_addresses", {
    forecastId,
    account: "C1",
  });
  assert.equal(addresses.locations[0].id, "L1");
  const actual = {
    id,
    forecastId,
    revision: 1,
    qty: 1,
    receiptDate: "2099-01-15",
    account: "C1",
    site: "S",
    warehouse: "W",
    location: "L1",
    invoiceAccount: "C1",
    confirmation: "QA",
    confirm: "CUSTOMER_CONFIRMED",
  };
  assert.match(await seller("crm_confirm_actual", actual), /403/);
  assert.match(
    await admin("crm_confirm_actual", { ...actual, environment: "production" }),
    /403/,
  );
  assert.equal((await admin("crm_confirm_actual", actual)).id, id);
  assert.equal((await manager("crm_pending_approvals"))[0].id, id);
  const action = { id, confirm: "APPROVE_TEST_SO", reason: "QA" };
  assert.match(await admin("crm_approve_test_so", action), /403/);
  assert.equal(posts.length, 0);
  assert.equal(
    (await manager("crm_approve_test_so", action)).so,
    "SSO-FIXTURE",
  );
  assert.match(await manager("crm_approve_test_so", action), /409/);
  assert.equal(posts.length, 2);
  assert.equal(
    (await seller("crm_order_sync_status", { id }))[0].erp_so,
    "SSO-FIXTURE",
  );
  assert.equal(
    (await request("seller", "GET", "/api/crm/fulfillment", null, 200))
      .testOrders.length,
    1,
  );
});
