import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { fixture } from "./workerdFixture.mjs";

const url = "/api/crm/dashboard-history";
function company(id, code, owner) {
  return {
    id,
    sales_id: owner,
    name: "Customer " + id,
    custom_fields: {
      d365_master: {
        company: "ddc",
        environment: "production",
        customer_account: code,
      },
    },
  };
}
const headers = [
  [11, "A", "A", "I-1", "2021-01-01", 107, 7, 110, 10],
  [12, "A", "A", "C-1", "2021-03-01", -10.7, -0.7, -10, 0],
  [13, "B", "B", "I-2", "2021-05-01", 214, 14, 200, 0],
  [14, "A", "B", "I-3", "2021-06-01", 214, 14, 200, 0],
  [15, "OTHER", "A", "I-4", "2021-10-01", 214, 14, 200, 0],
].map(
  ([
    SourceKey,
    OrderAccount,
    InvoiceAccount,
    InvoiceId,
    date,
    InvoiceAmountMST,
    SumTaxMST,
    SalesBalanceMST,
    EndDiscMST,
  ]) => ({
    dataAreaId: "ddc",
    SourceKey,
    OrderAccount,
    InvoiceAccount,
    InvoiceId,
    InvoiceDate: date + "T12:00:00Z",
    SalesId: "SO-" + SourceKey,
    InvoiceAmountMST,
    SumTaxMST,
    SalesBalanceMST,
    EndDiscMST,
    SumMarkupMST: 0,
  }),
);
const lines = headers.flatMap((h) =>
  (h.SourceKey === 11 ? [10, 100] : [h.SalesBalanceMST]).map((value, i) => ({
    dataAreaId: "ddc",
    SourceKey: String(h.SourceKey * 100 + i),
    ParentRecId: String(h.SourceKey),
    InvoiceId: h.InvoiceId,
    InvoiceDate: h.InvoiceDate,
    SalesId: h.SalesId,
    ItemId: "PART-" + i,
    Name: "Test item",
    LineNum: i + 1,
    Qty: value > 0 ? 1 : -1,
    SalesUnit: "EA",
    LineAmountMST: String(value),
  })),
);
async function setup(t) {
  const calls = [];
  let failure = "";
  const { db, request } = await fixture(
    t,
    {
      ERP_READ_ENABLED: true,
      ERP_TENANT_ID: "b9313e4a-150a-4e58-80cc-70b179e603f5",
      ERP_CLIENT_ID: randomUUID(),
      ERP_CLIENT_SECRET: randomUUID(),
    },
    async (req) => {
      const u = new URL(req.url);
      if (u.hostname === "login.microsoftonline.com")
        return Response.json({
          access_token: randomUUID(),
          expires_in: 3600,
          token_type: "Bearer",
        });
      assert.equal(req.method, "GET");
      assert.equal(u.hostname, "ddcthailand.operations.dynamics.com");
      const q = u.searchParams;
      const filter = q.get("$filter");
      assert.equal(q.get("cross-company"), "true");
      assert.equal(q.get("$count"), "true");
      assert.equal(q.get("$orderby"), "SourceKey");
      // Open sales order lines have their own tests.
      if (u.pathname.endsWith("/SalesLineCDREntities"))
        return Response.json({ "@odata.count": 0, value: [] });
      assert.ok(filter.startsWith("dataAreaId eq 'ddc' and "));
      calls.push(filter);
      if (
        u.pathname.endsWith("/CustInvoiceTransBiEntities") &&
        failure === "transient"
      ) {
        failure = "";
        return new Response(null, { status: 502 });
      }
      const first = u.pathname.endsWith("/CustInvoiceJourBiEntities");
      if (first)
        assert.match(filter, /InvoiceDate le \d{4}-\d{2}-\d{2}T23:59:59Z/);
      else assert.ok(u.pathname.endsWith("/CustInvoiceTransBiEntities"));
      const all = first
        ? headers.filter(
            (h) =>
              filter.includes("OrderAccount eq '" + h.OrderAccount + "'") ||
              filter.includes("InvoiceAccount eq '" + h.InvoiceAccount + "'"),
          )
        : lines.filter((l) =>
            filter.includes("ParentRecId eq " + l.ParentRecId),
          );
      const skip = Number(q.get("$skip") || 0);
      const value = all.slice(skip, skip + 2).map((row) => ({ ...row }));
      if (!first && failure === "denied")
        return new Response(null, { status: 403 });
      if (!first && failure === "wrong-company") value[0].dataAreaId = "other";
      if (!first && failure === "mismatch") value[0].LineAmountMST = "37.22";
      if (!first && failure === "short" && skip > 0) value.length = 0;
      if (!first && failure === "wrong-parent") value[0].ParentRecId = "8888";
      return Response.json({ "@odata.count": all.length, value });
    },
  );
  const write = (name, rows) =>
    db
      .prepare(
        "INSERT INTO crm_collections (name,body,updated_at) VALUES(?,?,0) ON CONFLICT(name) DO UPDATE SET body=excluded.body",
      )
      .bind(name, JSON.stringify(rows))
      .run();
  await write("companies", [
    company(21, "A", 1000001),
    company(22, "B", 1000002),
    company(23, "A", 1000001),
  ]);
  await write("product_hierarchy_nodes", [{ id: 11, level: "family" }]);
  await write("products", [{ id: 55, part_number: "PART-1", node_id: 11 }]);
  await write(
    "role_permissions",
    ["sales_rep", "sales_engineer"].flatMap((role_key) =>
      ["reports", "customers", "sales_orders"].map((resource) => ({
        role_key,
        resource,
        scope: "all",
        action: "read",
      })),
    ),
  );
  return {
    load: (name, path = url) => request(name, "GET", path, null, 200),
    write,
    request,
    calls,
    fail: (value) => (failure = value),
  };
}

test("D365 journals and lines reconcile across pages, duplicates, credits and header discounts", async (t) => {
  const { load } = await setup(t);
  const data = await load("admin");
  assert.equal(data.billing.status, "live");
  assert.ok(Date.parse(data.billing.fetchedAt));
  const docs = data.rows.filter((r) => r.kind !== "open_order");
  assert.equal(docs.length, 6);
  assert.equal(data.coverage.invoices.from, "2021-01-01");
  assert.ok(docs.every((r) => r.sourceId === "D365"));
  assert.equal(data.summary.invoiceCount, 4);
  assert.equal(data.summary.creditNoteCount, 1);
  assert.equal(data.summary.netInvoicedExVat, 690);
  const items = docs.filter((r) => r.documentNo === "I-1");
  assert.deepEqual(
    items.map((r) => r.valueExVat),
    [9.09, 90.91],
  );
  assert.deepEqual(items[0].linkedCompanyIds, ["21", "23"]);
  assert.equal(items[1].productFamilyId, "11");
  assert.equal(items[0].lineBeforeAdjustment, 10);
  assert.equal(docs.find((r) => r.documentNo === "I-3").linkedCompanyId, "22");
  assert.equal(docs.find((r) => r.documentNo === "I-4").linkedCompanyId, "21");
});
test("assigned sales and View As see only permitted accounts, without general ERP access", async (t) => {
  const { load, request, write, calls } = await setup(t);
  const data = await load("seller", url + "?account=B&companyId=22");
  assert.equal(data.access.invoices, "own");
  assert.equal(data.billing.status, "live");
  assert.deepEqual(data.billing.linkedCompanyIds, ["21", "23"]);
  assert.equal(data.summary.netInvoicedExVat, 290);
  assert.ok(
    calls.every(
      (q) => !q.includes("'B'") && !q.includes("eq 13") && !q.includes("eq 14"),
    ),
  );
  const preview = await load(
    "admin",
    "/api/view-as/user:1000001/crm/dashboard-history",
  );
  assert.deepEqual(preview.rows, data.rows);
  assert.equal((await load("other")).summary.netInvoicedExVat, 200);
  assert.equal((await load("engineer")).billing.status, "unlinked");
  await write("companies", [
    company(21, "A", 1000001),
    company(22, "A", 1000002),
  ]);
  assert.equal((await load("seller")).billing.status, "unlinked");
  await write("companies", [company(21, "A", 1000009)]);
  assert.equal((await load("engineer")).billing.status, "live");
  await write("role_field_permissions", [
    {
      role_key: "sales_engineer",
      resource: "erp_documents",
      access_level: "masked",
    },
  ]);
  assert.equal((await load("engineer")).access.invoices, null);
  await request(null, "GET", url, null, 401);
  await request("admin", "POST", url, {}, 405);
});
test("a transient line failure retries the same page once without counting a journal twice", async (t) => {
  const { load, fail, calls } = await setup(t);
  fail("transient");
  const data = await load("admin");
  assert.equal(data.billing.status, "live");
  assert.equal(data.summary.netInvoicedExVat, 690);
  assert.equal(
    calls.filter((filter) => filter.includes("ParentRecId")).length,
    4,
  );
});
test("D365 denial, partial reads, unexpected scope or totals never fall back to file billing", async (t) => {
  const { load, fail } = await setup(t);
  for (const value of [
    "denied",
    "short",
    "wrong-company",
    "wrong-parent",
    "mismatch",
  ]) {
    fail(value);
    const data = await load("admin");
    assert.equal(data.billing.status, "unavailable", value);
    assert.equal(data.coverage.invoices, null);
    assert.ok(data.rows.every((r) => r.kind === "open_order"));
  }
});
