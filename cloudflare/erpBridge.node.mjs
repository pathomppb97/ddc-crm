import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { fixture } from "./workerdFixture.mjs";
test("CRM ERP bridge enforces rights and links references without upstream writes", async (t) => {
  const calls = [];
  const { request } = await fixture(
    t,
    {
      ERP_READ_ENABLED: true,
      ERP_TENANT_ID: "b9313e4a-150a-4e58-80cc-70b179e603f5",
      ERP_CLIENT_ID: randomUUID(),
      ERP_CLIENT_SECRET: randomUUID(),
    },
    async (r) => {
      const u = new URL(r.url);
      if (u.hostname === "login.microsoftonline.com")
        return Response.json({
          access_token: randomUUID(),
          token_type: "Bearer",
          expires_in: 3600,
        });
      assert.equal(r.method, "GET");
      assert.equal(u.hostname, "ddcthailand.operations.dynamics.com");
      const e = u.pathname.split("/").pop();
      calls.push(e);
      const company =
        e === "PurchaseRequisitionLinesV2"
          ? "BuyingLegalEntityId"
          : "dataAreaId";
      assert.ok(
        u.searchParams.get("$filter").startsWith(company + " eq 'ddc' and "),
      );
      if (e === "CustInvoiceTransBiEntities")
        return new Response(null, { status: 403 });
      return Response.json({
        value: [
          {
            [company]: "ddc",
            SalesOrderNumber: "SSO9",
            CustomerAccount: "C1",
            OrderingCustomerAccountNumber: "C1",
            SalesId: "SSO9",
            ItemNumber: "A1",
            InventRefId: "SSO9",
            PurchReqId: "R1",
            RequisitionNumber: "R1",
            PrivateField: "hidden",
          },
        ],
      });
    },
  );
  const path = "/api/erp/bridge?domain=chain&ref=SSO9";
  await request(null, "GET", path, null, 401);
  await request("restricted", "GET", path, null, 403);
  await request("admin", "POST", path, {}, 404);
  await request("admin", "GET", path + "%27", null, 400);
  assert.equal(calls.length, 0);
  const r = await request("admin", "GET", path, null, 200);
  assert.equal(r.result.pr[0].RequisitionNumber, "R1");
  assert.equal(r.result.delivery[0].SalesId, "SSO9");
  assert.equal(r.errors.invoice, "erp_access_denied");
  assert.equal(calls.length, 9);
  assert.ok(!JSON.stringify(r).includes("hidden"));
});
