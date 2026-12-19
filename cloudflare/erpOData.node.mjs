import assert from "node:assert/strict";
import { test } from "node:test";
import { readErpOData } from "./erpOData.ts";

const host = "https://ddcthailand.operations.dynamics.com";
const product = (item, number = item) => ({
  dataAreaId: "ddc",
  ItemNumber: item,
  ProductNumber: number,
  ProductName: "Example",
  unrequested: "discard",
});
const stock = (item, dim, quantity) => ({
  dataAreaId: "ddc",
  ItemNumber: item,
  InventoryDimensionId: dim,
  PhysicalInventoryQuantity: quantity,
});
function fixture(t, pages) {
  const calls = [];
  t.mock.method(globalThis, "fetch", async (url, init) => {
    assert.equal(url.origin, host);
    assert.equal(init.method, "GET");
    assert.equal(init.redirect, "manual");
    assert.equal(init.headers.Authorization, "Bearer fixture");
    assert.equal(url.searchParams.get("cross-company"), "true");
    assert.equal(url.searchParams.get("$filter"), "dataAreaId eq 'ddc'");
    assert.ok(url.searchParams.has("$top"));
    assert.ok(url.searchParams.has("$orderby"));
    assert.ok(url.searchParams.has("$select"));
    calls.push(url);
    const response = pages[calls.length - 1];
    assert.notEqual(response, undefined);
    return response instanceof Response
      ? response
      : Response.json(Array.isArray(response) ? { value: response } : response);
  });
  return calls;
}

test("page products by company/item while exposing only product number and name", async (t) => {
  const calls = fixture(t, [
    [product("I1", "P"), product("I2", "P"), product("I3")],
    [product("I3")],
    [],
  ]);
  const first = await readErpOData("fixture", "products", 2);
  assert.deepEqual(first, {
    company: "ddc",
    dataset: "products",
    rows: [
      { productNumber: "P", productName: "Example" },
      { productNumber: "P", productName: "Example" },
    ],
    nextCursor: "2",
  });
  const last = await readErpOData("fixture", "products", 2, first.nextCursor);
  assert.equal(last.nextCursor, null);
  assert.equal(last.rows.length, 1);
  assert.equal(calls[0].pathname, "/data/DVReleasedProducts");
  assert.equal(calls[0].searchParams.get("$orderby"), "ItemNumber");
  assert.equal(calls[0].searchParams.has("$skip"), false);
  assert.equal(calls[1].searchParams.get("$skip"), "2");
  assert.equal(calls[1].searchParams.get("$top"), "3");
});

test("confirms server-capped and exactly full customer pages without following nextLink", async (t) => {
  const customer = (account) => ({
    dataAreaId: "DDC",
    CustomerAccount: account,
    Name: "Example",
  });
  const calls = fixture(t, [
    {
      value: [customer("A")],
      "@odata.nextLink": "https://example.invalid/private",
    },
    [customer("B")],
    [customer("B")],
    [],
  ]);
  const first = await readErpOData("fixture", "customers", 25);
  assert.deepEqual(first.rows, [
    { customerAccount: "A", customerName: "Example" },
  ]);
  assert.equal(first.nextCursor, "1");
  const last = await readErpOData("fixture", "customers", 1, "1");
  assert.equal(last.nextCursor, null);
  assert.ok(calls.every((url) => url.pathname === "/data/Customers"));
  assert.equal(calls[1].searchParams.get("$top"), "1");
  assert.equal(calls[1].searchParams.get("$skip"), "1");
  assert.equal(calls[2].searchParams.get("$skip"), "1");
  assert.equal(calls[3].searchParams.get("$skip"), "2");
});

test("sums every stock dimension across upstream pages exactly before applying the item limit", async (t) => {
  const calls = fixture(t, [
    [stock("A", "", "12345678901234567890.10001"), stock("A", "D1", "-0.05")],
    [stock("A", "D2", 0.1), stock("A", "D3", 0.2)],
    [stock("B", "D0", "1.45"), stock("B", "D1", "2.13")],
    [stock("B", "D0", "1.45"), stock("B", "D1", "2.13")],
    [],
  ]);
  const first = await readErpOData("fixture", "stock", 1);
  assert.deepEqual(first.rows, [
    { itemNumber: "A", onHandQuantity: "12345678901234567890.35001" },
  ]);
  assert.equal(first.nextCursor, "4");
  assert.equal(calls[0].pathname, "/data/DDCInventOnHandDetails");
  assert.equal(
    calls[0].searchParams.get("$select"),
    "dataAreaId,ItemNumber,InventoryDimensionId,PhysicalInventoryQuantity",
  );
  assert.equal(calls[1].searchParams.get("$skip"), "2");
  assert.equal(calls[2].searchParams.get("$skip"), "4");
  assert.equal(calls[0].searchParams.has("$apply"), false);
  const second = await readErpOData("fixture", "stock", 1, first.nextCursor);
  assert.deepEqual(second.rows, [{ itemNumber: "B", onHandQuantity: "3.58" }]);
  assert.equal(second.nextCursor, null);
  assert.equal(calls[3].searchParams.get("$skip"), "4");
  assert.equal(calls[4].searchParams.get("$skip"), "6");
});

test("stock scan budget emits only complete groups and a continuation before the unfinished group", async (t) => {
  const pages = Array.from({ length: 17 }, (_, index) => [
    stock("B", String(index).padStart(2, "0"), 1),
  ]);
  pages[0].unshift(stock("A", "D", 5));
  const calls = fixture(t, pages);
  const page = await readErpOData("fixture", "stock", 25);
  assert.deepEqual(page.rows, [{ itemNumber: "A", onHandQuantity: "5" }]);
  // Resume at B's first raw row so its partial total is never published.
  assert.equal(page.nextCursor, "1");
  assert.equal(calls.length, 17);
});

test("refuses to return a partial total for an item exceeding the scan budget", async (t) => {
  const calls = fixture(
    t,
    Array.from({ length: 17 }, (_, i) => [
      stock("A", String(i).padStart(2, "0"), 1),
    ]),
  );
  await assert.rejects(readErpOData("fixture", "stock"), {
    code: "erp_stock_scan_limit",
  });
  assert.equal(calls.length, 17);
});

test("the final dimension exactly on the scan boundary produces its complete total", async (t) => {
  const pages = Array.from({ length: 16 }, (_, i) => [
    stock("A", String(i).padStart(2, "0"), 1),
  ]);
  fixture(t, [...pages, [], ...pages, [stock("B", "D", 5)]]);
  const end = await readErpOData("fixture", "stock");
  assert.deepEqual(end.rows, [{ itemNumber: "A", onHandQuantity: "16" }]);
  assert.equal(end.nextCursor, null);
  const next = await readErpOData("fixture", "stock");
  assert.deepEqual(next.rows, end.rows);
  assert.equal(next.nextCursor, "16");
});

test("rejects repeated resource keys, mixed-company responses and malformed quantities", async (t) => {
  const calls = fixture(t, [
    [product("A"), product("A")],
    [product("A")],
    [product("A")],
    [stock("A", "D", 1)],
    [stock("A", "D", 2)],
    [{ ...product("A"), dataAreaId: "other" }],
    [stock("A", "D", "not a quantity")],
    { value: [], "@odata.nextLink": "https://example.invalid" },
  ]);
  for (const domain of [
    "products",
    "products",
    "stock",
    "products",
    "stock",
    "customers",
  ]) {
    await assert.rejects(readErpOData("fixture", domain), {
      code: "erp_odata_contract",
    });
  }
  assert.equal(calls.length, 8);
});

test("accepts only numeric offset cursors and sends them as $skip", async (t) => {
  const calls = fixture(t, [[]]);
  await readErpOData("fixture", "customers", 25, "40");
  assert.equal(calls[0].searchParams.get("$filter"), "dataAreaId eq 'ddc'");
  assert.deepEqual(
    [...calls[0].searchParams.keys()],
    ["cross-company", "$filter", "$select", "$orderby", "$top", "$skip"],
  );
  assert.equal(calls[0].searchParams.get("$skip"), "40");
  for (const [domain, size, cursor] of [
    ["other", 1],
    ["stock", 0],
    ["stock", 51],
    ["products", 2, "bad\nkey"],
    ["customers", 1, "O'Brien"],
    ["customers", 1, "-1"],
    ["customers", 1, "1.5"],
    ["customers", 1, "1000000000"],
    ["products", 1, "100000001"],
  ]) {
    await assert.rejects(readErpOData("fixture", domain, size, cursor), {
      status: 400,
    });
  }
  assert.equal(calls.length, 1);
});

test("denied identities, throttling and redirects terminate the read without fallback", async (t) => {
  const codes = [401, 403, 307, 429];
  const calls = fixture(
    t,
    codes.map(
      (status) =>
        new Response("sensitive upstream detail", {
          status,
          headers: { Location: "https://example.invalid/elsewhere" },
        }),
    ),
  );
  for (const status of codes) {
    await assert.rejects(
      readErpOData("fixture", "products"),
      (error) =>
        error.status === (status === 307 ? 502 : status) &&
        !error.message.includes("sensitive"),
    );
  }
  assert.equal(calls.length, 4);
});

test("request cancellation and a stalled upstream are bounded", async (t) => {
  const stuck = t.mock.method(globalThis, "fetch", () => new Promise(() => {}));
  const caller = new AbortController();
  const pending = readErpOData(
    "fixture",
    "stock",
    25,
    undefined,
    caller.signal,
  );
  caller.abort();
  await assert.rejects(pending, { status: 499, code: "erp_read_cancelled" });
  const deadline = new AbortController();
  t.mock.method(AbortSignal, "timeout", () => deadline.signal);
  const slow = readErpOData("fixture", "stock");
  deadline.abort();
  await assert.rejects(slow, { status: 504, code: "erp_timeout" });
  assert.equal(stuck.mock.callCount(), 2);
});
