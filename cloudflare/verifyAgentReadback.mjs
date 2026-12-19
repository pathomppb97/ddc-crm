import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID, pbkdf2Sync, randomBytes } from "node:crypto";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";

import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { createCrmServer } from "../scripts/crm-mcp.mjs";
import { fixture } from "./workerdFixture.mjs";
const client = () => new Client({ name: "crm-contract", version: "1.0" });
import { parseEnv } from "node:util";
import { readFile } from "node:fs/promises";

const host = "https://ddc-test.sandbox.operations.dynamics.com";
const id = "26121802-1218-4abc-9000-000000000001";
const ref = "CRM-" + id.replaceAll("-", "").slice(0, 16).toUpperCase();
const env = parseEnv(
  (
    await readFile(
      process.env.USERPROFILE + "/.codex/skills/d365fo-connection/.env.test",
      "utf8",
    )
  ).trim(),
);
assert.equal(new URL(env.D365FO_RESOURCE).origin, host);
const auth = await fetch(
  "https://login.microsoftonline.com/" +
    env.D365FO_TENANT_ID +
    "/oauth2/v2.0/token",
  {
    method: "POST",
    redirect: "error",
    body: new URLSearchParams({
      client_id: env.D365FO_CLIENT_ID,
      client_secret: env.D365FO_CLIENT_SECRET,
      scope: host + "/.default",
      grant_type: "client_credentials",
    }),
  },
);
assert.equal(auth.status, 200);
const token = (await auth.json()).access_token;
async function read(entity, filter, select, top = 2) {
  const r = await fetch(
    host +
      "/data/" +
      entity +
      "?cross-company=true&$filter=" +
      encodeURIComponent("dataAreaId eq 'ddc' and " + filter) +
      "&$select=" +
      select +
      "&$top=" +
      top,
    { redirect: "error", headers: { Authorization: "Bearer " + token } },
  );
  assert.equal(r.status, 200, entity + " lookup");
  return (await r.json()).value;
}

const lookup = () =>
  read(
    "SalesOrderHeadersV2",
    "CustomerRequisitionNumber eq '" + ref + "'",
    "SalesOrderNumber,OrderingCustomerAccountNumber,RequestedReceiptDate,SalesOrderStatus",
  );
const [source] = await read(
  "SalesOrderHeadersV2",
  "SalesOrderNumber eq 'SSO2690041'",
  "OrderingCustomerAccountNumber,DeliveryAddressLocationId,InvoiceCustomerAccountNumber",
);
const [sample] = await read(
  "SalesOrderLines",
  "SalesOrderNumber eq 'SSO2690041'",
  "ItemNumber,SalesUnitSymbol,ShippingSiteId,ShippingWarehouseId",
);
const receiptDate = "2026-12-28";

test("MCP resolves an existing sandbox SO without posting any new D365 data", async (t) => {
  const path = "/api/crm/fulfillment";
  const existing = await lookup();
  assert.equal(existing.length, 1);
  let writes = 0;
  const { db, request, runtime } = await fixture(
    t,
    { SO_TEST_CLIENT_ID: "local", SO_TEST_CLIENT_SECRET: "fixture" },
    async (req) => {
      const u = new URL(req.url);
      if (u.hostname === "login.microsoftonline.com")
        return Response.json({ access_token: token });
      if (u.origin !== host || req.method !== "GET") {
        writes++;
        return new Response(null, { status: 403 });
      }
      const response = await fetch(u, {
        headers: { Authorization: "Bearer " + token },
        redirect: "error",
      });
      return Response.json(await response.json(), { status: response.status });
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

  const forecastId = randomUUID();
  const result = await seller("crm_submit_forecast", {
    requestId: forecastId,
    customer: "Test customer",
    companyId: "21",
    item: sample.ItemNumber,
    description: "QA",
    unit: sample.SalesUnitSymbol,
    season: "2026",
    qty: 5,
    confirm: "SUBMIT_FORECAST",
  });
  assert.equal(result.id, forecastId);
  const detail = await admin("crm_get_delivery_addresses", {
    forecastId,
    account: source.OrderingCustomerAccountNumber,
  });
  assert.ok(
    detail.locations?.some((a) => a.id === source.DeliveryAddressLocationId),
    "Location must match ERP Test",
  );
  const approval = await admin("crm_confirm_actual", {
    id,
    forecastId,
    revision: 1,
    qty: 1,
    receiptDate,
    account: source.OrderingCustomerAccountNumber,
    invoiceAccount: detail.invoice,
    site: sample.ShippingSiteId,
    warehouse: sample.ShippingWarehouseId,
    location: source.DeliveryAddressLocationId,
    confirmation: "QA replay only",
    confirm: "CUSTOMER_CONFIRMED",
  });
  assert.equal(approval.id, id);
  const response = await manager("crm_approve_test_so", {
    id,
    reason: "Verify existing Test order",
    confirm: "APPROVE_TEST_SO",
  });
  assert.equal(response.so, existing[0].SalesOrderNumber);
  const trace = (await request("seller", "GET", path, null, 200)).testOrders;
  assert.equal(trace.length, 1);
  assert.equal(trace[0].so, response.so);
  assert.equal(writes, 0);
  console.warn(
    "Verified MCP to D365 Test",
    response.so,
    "new ERP writes",
    writes,
  );
});
