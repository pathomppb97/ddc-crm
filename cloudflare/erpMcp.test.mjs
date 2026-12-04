import assert from "node:assert/strict";
import { test } from "node:test";
import { discoverErpMcp, readErpMcp } from "./erpMcp.ts";

const sqlTool = {
  name: "data_find_entities_sql",
  inputSchema: {
    type: "object",
    properties: { companyId: { type: "string" }, sqlQuery: { type: "string" } },
    required: ["companyId", "sqlQuery"],
  },
};

const odataTool = {
  name: "data_find_entities",
  inputSchema: {
    type: "object",
    properties: {
      entitySetName: { type: "string" },
      queryOptions: { type: "string" },
    },
    required: ["entitySetName", "queryOptions"],
  },
};

function server(
  t,
  {
    tools = [sqlTool],
    rows = [],
    pages = [rows],
    sse = false,
    stream,
    output,
  } = {},
) {
  const calls = [];
  let pageNumber = 0;
  let pending;
  t.mock.method(globalThis, "fetch", async (url, init) => {
    assert.equal(url, "https://ddcthailand.operations.dynamics.com/mcp");
    assert.equal(init.redirect, "manual");
    assert.equal(init.headers.get("Authorization"), "Bearer test-access");
    if (init.method === "DELETE") {
      assert.equal(init.headers.get("Mcp-Session-Id"), "test-session");
      return new Response(null, { status: 204 });
    }
    if (init.method === "GET") {
      assert.equal(init.headers.get("Mcp-Session-Id"), "test-session");
      assert.equal(init.headers.get("MCP-Protocol-Version"), "2025-06-18");
      assert.equal(init.headers.get("Accept"), "text/event-stream");
      assert.equal(init.headers.get("Last-Event-ID"), "resume-id");
      calls.push({ method: "resume" });
      if (stream === "redirect")
        return new Response(null, {
          status: 307,
          headers: { Location: "https://other.example.invalid/erp" },
        });
      if (stream === "denied")
        return new Response("private detail", { status: 403 });
      return new Response(
        stream === "loop"
          ? "id: resume-id\rretry: 1\rdata:\r\r"
          : "event: message\rdata: " + pending + "\r\r",
        { headers: { "Content-Type": "text/event-stream" } },
      );
    }
    const message = JSON.parse(init.body);
    calls.push(message);
    let result;
    if (message.method === "initialize") {
      result = { protocolVersion: "2025-06-18", capabilities: { tools: {} } };
    } else {
      assert.equal(init.headers.get("MCP-Protocol-Version"), "2025-06-18");
      assert.equal(init.headers.get("Mcp-Session-Id"), "test-session");
      switch (message.method) {
        case "notifications/initialized":
          assert.equal(message.id, undefined);
          return new Response(null, { status: 202 });
        case "tools/list":
          result = message.params.cursor
            ? { tools }
            : { tools: [{ name: "data_delete_entities" }], nextCursor: "next" };
          break;
        case "tools/call":
          result = output ?? {
            content: [
              {
                type: "text",
                text: JSON.stringify({
                  Results: { Rows: pages[pageNumber++] ?? [] },
                }),
              },
            ],
          };
          break;
        default:
          assert.fail("Unexpected protocol method");
      }
    }
    const reply = JSON.stringify({ jsonrpc: "2.0", id: message.id, result });
    if (stream && message.method === "tools/call") {
      pending = reply;
      return new Response(
        stream === "unprimed"
          ? ": finished\n\n"
          : "id: resume-id\nretry: 1\ndata:\n\n",
        { headers: { "Content-Type": "text/event-stream" } },
      );
    }
    if (sse && message.method === "tools/call") {
      return new Response(
        new ReadableStream({
          start(controller) {
            controller.enqueue(
              new TextEncoder().encode(
                ": keep-alive\r\n\r\nevent: message\r\ndata: " + reply + "\r",
              ),
            );
            controller.enqueue(new TextEncoder().encode("\n\r\n"));
          },
        }),
        { headers: { "Content-Type": "text/event-stream" } },
      );
    }
    return new Response(reply, {
      headers: {
        "Content-Type": "application/json",
        "Mcp-Session-Id": "test-session",
      },
    });
  });
  return calls;
}

test("discovers only a supported read tool, even across paginated tool lists", async (t) => {
  const calls = server(t);
  assert.deepEqual(await discoverErpMcp("test-access"), {
    readTool: sqlTool.name,
  });
  assert.ok(!calls.some((call) => call.method === "tools/call"));
});

test("reads only projected DDC customer fields from an open event stream", async (t) => {
  const calls = server(t, {
    sse: true,
    rows: [
      {
        dataAreaId: "DDC",
        CustomerAccount: "100",
        Name: "Example",
        OtherField: "omit",
      },
    ],
  });
  const result = await readErpMcp("test-access", "customers", 1);
  assert.deepEqual(result.rows, [
    { customerAccount: "100", customerName: "Example" },
  ]);
  assert.deepEqual(calls.find((call) => call.method === "tools/call").params, {
    name: sqlTool.name,
    arguments: {
      companyId: "ddc",
      sqlQuery:
        "SELECT TOP 2 dataAreaId, CustomerAccount, Name FROM Customers WHERE dataAreaId = 'ddc' ORDER BY CustomerAccount",
    },
  });
});

test("aggregates all inventory dimensions on the server before limiting item groups", async (t) => {
  const calls = server(t, {
    rows: [{ dataAreaId: "ddc", ItemNumber: "A", OnHandTotal: "15.125" }],
  });
  const result = await readErpMcp("test-access", "stock", 10);
  assert.deepEqual(result.rows, [
    { itemNumber: "A", onHandQuantity: "15.125" },
  ]);
  assert.match(
    calls.find((call) => call.method === "tools/call").params.arguments
      .sqlQuery,
    /SUM\(PhysicalInventoryQuantity\) AS OnHandTotal FROM DDCInventOnHandDetails WHERE dataAreaId = 'ddc' GROUP BY dataAreaId, ItemNumber/,
  );
});

test("uses only a scoped, bounded OData read on servers advertising the older tool", async (t) => {
  const calls = server(t, { tools: [odataTool] });
  await readErpMcp("test-access", "products", 2);
  const args = calls.at(-1).params.arguments;
  const options = new URLSearchParams(args.queryOptions);
  assert.equal(args.entitySetName, "DVReleasedProducts");
  assert.equal(options.get("$filter"), "dataAreaId eq 'ddc'");
  assert.equal(
    options.get("$select"),
    "dataAreaId,ProductNumber,ProductName,ItemNumber",
  );
  assert.equal(options.get("$top"), "3");
});

test("rejects unrecognized required inputs and destructive tool annotations", async (t) => {
  const invalid = {
    ...sqlTool,
    inputSchema: { ...sqlTool.inputSchema, required: ["executable"] },
  };
  const calls = server(t, {
    tools: [invalid, { ...odataTool, annotations: { destructiveHint: true } }],
  });
  await assert.rejects(readErpMcp("test-access", "products"), {
    code: "erp_schema_unsupported",
  });
  assert.ok(!calls.some((call) => call.method === "tools/call"));
});

test("rejects a mixed-company result atomically", async (t) => {
  server(t, {
    rows: [
      {
        dataAreaId: "ddc",
        ItemNumber: "A",
        ProductNumber: "A",
        ProductName: "Allowed",
      },
      {
        dataAreaId: "other",
        ItemNumber: "B",
        ProductNumber: "B",
        ProductName: "Other company",
      },
    ],
  });
  await assert.rejects(readErpMcp("test-access", "products"), {
    code: "erp_schema_unsupported",
  });
});

test("rejects out-of-scope input before sending any request", async (t) => {
  const fetch = t.mock.method(globalThis, "fetch", () =>
    assert.fail("unexpected request"),
  );
  for (const [dataset, limit] of [
    ["stock", "1; SELECT"],
    ["stock", 51],
    ["companies", 1],
    ["__proto__", 1],
  ]) {
    await assert.rejects(readErpMcp("test-access", dataset, limit), {
      code: "invalid_erp_read",
    });
  }
  assert.equal(fetch.mock.callCount(), 0);
});

test("sanitizes upstream access denials", async (t) => {
  t.mock.method(
    globalThis,
    "fetch",
    () => new Response("private-upstream-message", { status: 403 }),
  );
  await assert.rejects(readErpMcp("test-access", "products"), (error) => {
    assert.equal(error.code, "erp_access_denied");
    assert.ok(!error.message.includes("private-upstream-message"));
    return true;
  });
});

const product = (item, productNumber = "P") => ({
  dataAreaId: "ddc",
  ItemNumber: item,
  ProductNumber: productNumber,
  ProductName: "Sample",
});

test("returns a verified continuation on the unique item key, including duplicate display numbers", async (t) => {
  const calls = server(t, {
    pages: [[product("A"), product("B"), product("C")], [product("C")], []],
  });
  const first = await readErpMcp("test-access", "products", 2);
  assert.equal(first.nextCursor, "B");
  assert.equal(first.rows.length, 2);
  assert.ok(
    first.rows.every(
      (row) => row.productNumber === "P" && !("ItemNumber" in row),
    ),
  );
  const second = await readErpMcp(
    "test-access",
    "products",
    2,
    first.nextCursor,
  );
  assert.equal(second.rows.length, 1);
  assert.equal(second.nextCursor, null);
  const queries = calls
    .filter((call) => call.method === "tools/call")
    .map((call) => call.params.arguments.sqlQuery);
  assert.match(queries[1], /AND ItemNumber > 'B' ORDER BY ItemNumber$/);
  assert.match(queries[2], /AND ItemNumber > 'C' ORDER BY ItemNumber$/);
});

test("probes ERP when its response is capped below the requested limit", async (t) => {
  server(t, { pages: [[product("A")], [product("B")], [product("B")], []] });
  const first = await readErpMcp("test-access", "products", 25);
  assert.equal(first.nextCursor, "A");
  const last = await readErpMcp("test-access", "products", 1, first.nextCursor);
  assert.equal(last.rows.length, 1);
  assert.equal(last.nextCursor, null);
});

test("escapes a cursor as a single literal for SQL and sends companyId only when available", async (t) => {
  const queryOnly = {
    ...sqlTool,
    inputSchema: {
      type: "object",
      properties: { sqlQuery: { type: "string" } },
      required: ["sqlQuery"],
    },
  };
  const calls = server(t, { tools: [queryOnly] });
  const result = await readErpMcp("test-access", "stock", 1, "O'Brien & 20%");
  assert.equal(result.nextCursor, null);
  const args = calls.at(-1).params.arguments;
  assert.equal(args.companyId, undefined);
  assert.match(
    args.sqlQuery,
    /WHERE dataAreaId = 'ddc' AND ItemNumber > 'O''Brien & 20%' GROUP BY dataAreaId, ItemNumber ORDER BY ItemNumber$/,
  );
});

test("escapes the OData cursor before encoding it as a query option", async (t) => {
  const calls = server(t, { tools: [odataTool] });
  await readErpMcp("test-access", "products", 2, "O'Brien & 20%");
  const options = new URLSearchParams(
    calls.at(-1).params.arguments.queryOptions,
  );
  assert.equal(
    options.get("$filter"),
    "dataAreaId eq 'ddc' and ItemNumber gt 'O''Brien & 20%'",
  );
  assert.equal(options.get("$orderby"), "ItemNumber");
  assert.deepEqual(
    [...options.keys()],
    ["$filter", "$select", "$orderby", "$top"],
  );
});

test("rejects a stalled continuation and invalid cursor input", async (t) => {
  const calls = server(t, { pages: [[product("A")]] });
  for (const badKey of ["", "key\n", "a".repeat(257), ["A"], "\ud800"]) {
    await assert.rejects(readErpMcp("test-access", "products", 2, badKey), {
      code: "invalid_erp_read",
    });
  }
  assert.equal(calls.length, 0);
  await assert.rejects(readErpMcp("test-access", "products", 2, "A"), {
    code: "erp_schema_unsupported",
  });
});

test("resumes a primed ERP stream with a bounded GET and never repeats the read POST", async (t) => {
  const calls = server(t, { stream: "resumable" });
  assert.deepEqual((await readErpMcp("test-access", "products")).rows, []);
  assert.equal(calls.filter((call) => call.method === "tools/call").length, 1);
  assert.equal(calls.filter((call) => call.method === "resume").length, 1);
});

test("a stream without an event ID is never replayed", async (t) => {
  const calls = server(t, { stream: "unprimed" });
  await assert.rejects(readErpMcp("test-access", "products"), {
    status: 503,
    code: "erp_stream_interrupted",
  });
  assert.equal(calls.filter((call) => call.method === "resume").length, 0);
});

test("bounds repeated ERP reconnects", async (t) => {
  const calls = server(t, { stream: "loop" });
  await assert.rejects(readErpMcp("test-access", "products"), {
    status: 503,
    code: "erp_stream_interrupted",
  });
  assert.equal(calls.filter((call) => call.method === "tools/call").length, 1);
  assert.equal(calls.filter((call) => call.method === "resume").length, 2);
});

test("a denial during stream resumption stops the request immediately", async (t) => {
  const calls = server(t, { stream: "denied" });
  await assert.rejects(readErpMcp("test-access", "products"), {
    status: 403,
    code: "erp_access_denied",
  });
  assert.equal(calls.filter((call) => call.method === "resume").length, 1);
  assert.equal(calls.filter((call) => call.method === "tools/call").length, 1);
});

test("never follows an MCP redirect during either initialization or stream resumption", async (t) => {
  const fetch = t.mock.method(globalThis, "fetch", (url, init) => {
    assert.equal(url, "https://ddcthailand.operations.dynamics.com/mcp");
    assert.equal(init.redirect, "manual");
    return new Response(null, {
      status: 302,
      headers: { Location: "https://other.example.invalid/erp" },
    });
  });
  await assert.rejects(discoverErpMcp("test-access"), {
    status: 502,
    code: "erp_redirect_rejected",
  });
  assert.equal(fetch.mock.callCount(), 1);
  fetch.mock.restore();
  const calls = server(t, { stream: "redirect" });
  await assert.rejects(readErpMcp("test-access", "products"), {
    status: 502,
    code: "erp_redirect_rejected",
  });
  assert.equal(calls.filter((call) => call.method === "resume").length, 1);
  assert.equal(calls.filter((call) => call.method === "tools/call").length, 1);
});

test("the overall deadline bounds a stalled response body and its slow cancellation", async (t) => {
  const controller = new AbortController();
  t.mock.method(AbortSignal, "timeout", () => controller.signal);
  let cancelled = false;
  t.mock.method(
    globalThis,
    "fetch",
    async () =>
      new Response(
        new ReadableStream({
          start() {
            setTimeout(
              () => controller.abort(new Error("simulated upstream delay")),
              5,
            );
          },
          cancel() {
            cancelled = true;
            return new Promise(() => {});
          },
        }),
        { headers: { "Content-Type": "application/json" } },
      ),
  );
  await assert.rejects(discoverErpMcp("test-access"), {
    status: 504,
    code: "erp_timeout",
  });
  assert.ok(cancelled);
});

test("passes down cancellation from a closed dashboard request", async (t) => {
  const controller = new AbortController();
  t.mock.method(globalThis, "fetch", async (_url, init) => {
    setTimeout(() => controller.abort(), 5);
    return new Promise((_, reject) =>
      init.signal.addEventListener("abort", () => reject(init.signal.reason)),
    );
  });
  await assert.rejects(
    readErpMcp("test-access", "products", 25, undefined, controller.signal),
    { status: 499, code: "erp_read_cancelled" },
  );
});

test("prefers an embedded JSON result over a human summary", async (t) => {
  server(t, {
    output: {
      content: [
        { type: "text", text: "[ERP summary] Query returned no records" },
        {
          type: "resource",
          resource: {
            mimeType: "application/json; charset=utf-8",
            text: '{"value":[]}',
          },
        },
      ],
    },
  });
  assert.deepEqual((await readErpMcp("test-access", "customers")).rows, []);
});
