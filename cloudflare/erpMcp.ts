const endpoint = "https://ddcthailand.operations.dynamics.com/mcp";
const company = "ddc";
const maxRows = 50;
const protocols = ["2025-11-25", "2025-06-18", "2025-03-26"];
const sqlRead = "data_find_entities_sql";
const odataRead = "data_find_entities";
type ReadTool = typeof sqlRead | typeof odataRead;
type ObjectValue = Record<string, unknown>;
type ReadPlan = { name: ReadTool; args: ObjectValue };

// Source: the DDC environment's /data/$metadata. Every source has a company key.
const datasets = {
  products: {
    set: "DVReleasedProducts",
    type: "DVReleasedProduct",
    key: "ProductNumber",
    pageKey: "ItemNumber",
    value: "ProductName",
    outKey: "productNumber",
    outValue: "productName",
  },
  customers: {
    set: "Customers",
    type: "Customer",
    key: "CustomerAccount",
    pageKey: "CustomerAccount",
    value: "Name",
    outKey: "customerAccount",
    outValue: "customerName",
  },
  stock: {
    set: "DDCInventOnHandDetails",
    type: "DDCInventOnHandDetail",
    key: "ItemNumber",
    pageKey: "ItemNumber",
    value: "PhysicalInventoryQuantity",
    outKey: "itemNumber",
    outValue: "onHandQuantity",
  },
} as const;

export type ErpDataset = keyof typeof datasets;

export class ErpMcpError extends Error {
  readonly status: number;
  readonly code: string;
  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

function unsupported(): never {
  throw new ErpMcpError(
    502,
    "erp_schema_unsupported",
    "The ERP MCP read contract is unsupported.",
  );
}

function failed(): never {
  throw new ErpMcpError(
    502,
    "erp_read_failed",
    "ERP could not complete this read.",
  );
}

function object(value: unknown): value is ObjectValue {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parse(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return unsupported();
  }
}

function timedOut(): never {
  throw new ErpMcpError(
    504,
    "erp_timeout",
    "ERP did not respond before the read timed out.",
  );
}

function interrupted(): never {
  throw new ErpMcpError(
    503,
    "erp_stream_interrupted",
    "The ERP read stream was interrupted. Retry this page.",
  );
}

// An upstream may leave its body open beyond its response headers. Bound the
// entire session, including stream consumption and any server-requested delay.
async function bounded<T>(
  signal: AbortSignal,
  run: () => Promise<T>,
): Promise<T> {
  signal.throwIfAborted();
  let rejectOnAbort!: () => void;
  const abort = new Promise<never>((_, reject) => {
    rejectOnAbort = () => reject(signal.reason);
    signal.addEventListener("abort", rejectOnAbort, { once: true });
  });
  try {
    return await Promise.race([run(), abort]);
  } finally {
    signal.removeEventListener("abort", rejectOnAbort);
  }
}

type ResumeState = { lastEventId: string; retryMs: number; bytes: number };

// Streamable HTTP can return either JSON or an SSE stream that stays open after the reply.
async function readReply(
  response: Response,
  id: number,
  state: ResumeState,
  signal: AbortSignal,
): Promise<ObjectValue | undefined> {
  const type = response.headers
    .get("Content-Type")
    ?.split(";")[0]
    .trim()
    .toLowerCase();
  if (
    !response.body ||
    (type !== "text/event-stream" && type !== "application/json")
  )
    return unsupported();
  const reader = response.body.getReader();
  const cancel = () => {
    void reader.cancel().catch(() => undefined);
  };
  signal.addEventListener("abort", cancel, { once: true });
  const decoder = new TextDecoder();
  let buffer = "";
  let trailingCR = false;
  function result(text: string): ObjectValue | undefined {
    const packet = parse(text);
    if (!object(packet) || packet.jsonrpc !== "2.0") return unsupported();
    if (!Object.hasOwn(packet, "id") && typeof packet.method === "string")
      return;
    if (packet.id !== id) return unsupported();
    if (Object.hasOwn(packet, "error")) return failed();
    return object(packet.result) ? packet.result : unsupported();
  }
  try {
    for (;;) {
      signal.throwIfAborted();
      const { value, done } = await reader.read();
      state.bytes += value?.length ?? 0;
      if (state.bytes > 1_048_576) return unsupported();
      const chunk = decoder.decode(value, { stream: !done });
      if (type === "application/json") {
        buffer += chunk;
        if (done) return result(buffer) ?? unsupported();
      } else {
        const raw: string = (trailingCR ? "\r" : "") + chunk;
        trailingCR = !done && raw.endsWith("\r");
        buffer += (trailingCR ? raw.slice(0, -1) : raw).replace(/\r\n?/g, "\n");
        let boundary: number;
        while ((boundary = buffer.indexOf("\n\n")) >= 0) {
          const event = buffer.slice(0, boundary);
          buffer = buffer.slice(boundary + 2);
          const parts: string[] = [];
          for (const line of event.split("\n")) {
            const separator = line.indexOf(":");
            const field = separator < 0 ? line : line.slice(0, separator);
            const fieldValue =
              separator < 0 ? "" : line.slice(separator + 1).replace(/^ /, "");
            if (field === "data") parts.push(fieldValue);
            if (field === "id") {
              if (fieldValue.length > 512 || /[^ -~]/.test(fieldValue))
                return unsupported();
              state.lastEventId = fieldValue;
            }
            if (field === "retry" && /^\d+$/.test(fieldValue))
              state.retryMs = Math.min(30_000, Number(fieldValue));
          }
          const data = parts.join("\n");
          if (data) {
            const reply = result(data);
            if (reply) return reply;
          }
        }
        if (done) return;
      }
    }
  } finally {
    signal.removeEventListener("abort", cancel);
    cancel();
  }
}

async function withSession<T>(
  accessToken: string,
  action: (
    call: (method: string, params: ObjectValue) => Promise<ObjectValue>,
  ) => Promise<T>,
  callerSignal?: AbortSignal,
): Promise<T> {
  const headers = new Headers({
    Authorization: `Bearer ${accessToken}`,
    "Content-Type": "application/json",
    Accept: "application/json, text/event-stream",
  });
  const timeout = AbortSignal.timeout(30_000);
  const signal = callerSignal
    ? AbortSignal.any([callerSignal, timeout])
    : timeout;
  let id = 0;
  function checkStatus(response: Response) {
    if (!response.ok) {
      void response.body?.cancel().catch(() => undefined);
      // workerd supports manual redirects. Never forward the user's bearer
      // credential or session ID to a target named in a Location header.
      if (response.status >= 300 && response.status < 400)
        throw new ErpMcpError(
          502,
          "erp_redirect_rejected",
          "ERP returned an unexpected redirect.",
        );
      if (response.status === 401)
        throw new ErpMcpError(
          401,
          "erp_auth_required",
          "Reconnect your ERP account.",
        );
      if (response.status === 403)
        throw new ErpMcpError(
          403,
          "erp_access_denied",
          "ERP denied access for this application or user.",
        );
      if (response.status === 429)
        throw new ErpMcpError(
          429,
          "erp_rate_limited",
          "ERP is temporarily rate limiting reads.",
        );
      if (response.status === 504) return timedOut();
      if (response.status === 503)
        throw new ErpMcpError(
          503,
          "erp_unavailable",
          "ERP is temporarily unavailable.",
        );
      return failed();
    }
  }
  async function post(
    method: string,
    params: ObjectValue,
    notification = false,
  ): Promise<ObjectValue> {
    signal.throwIfAborted();
    const requestId = ++id;
    let response = await fetch(endpoint, {
      method: "POST",
      headers,
      redirect: "manual",
      signal,
      body: JSON.stringify({
        jsonrpc: "2.0",
        ...(notification ? {} : { id: requestId }),
        method,
        params,
      }),
    });
    checkStatus(response);
    if (notification) {
      void response.body?.cancel().catch(() => undefined);
      return {};
    }
    if (method === "initialize") {
      const sessionId = response.headers.get("Mcp-Session-Id");
      if (sessionId) headers.set("Mcp-Session-Id", sessionId);
    }
    const state: ResumeState = { lastEventId: "", retryMs: 1000, bytes: 0 };
    for (let attempt = 0; ; attempt++) {
      try {
        const result = await readReply(response, requestId, state, signal);
        if (result) return result;
      } catch (error) {
        // A broken response body is resumable only after a complete event ID.
        if (
          !(error instanceof TypeError) ||
          signal.aborted ||
          !state.lastEventId
        )
          throw error;
      }
      if (!state.lastEventId || attempt >= 2) return interrupted();
      await new Promise<void>((resolve, reject) => {
        signal.throwIfAborted();
        const abort = () => {
          clearTimeout(timer);
          reject(signal.reason);
        };
        const timer = setTimeout(() => {
          signal.removeEventListener("abort", abort);
          resolve();
        }, state.retryMs);
        signal.addEventListener("abort", abort, { once: true });
      });
      const resumeHeaders = new Headers(headers);
      resumeHeaders.set("Accept", "text/event-stream");
      resumeHeaders.set("Last-Event-ID", state.lastEventId);
      response = await fetch(endpoint, {
        method: "GET",
        headers: resumeHeaders,
        redirect: "manual",
        signal,
      });
      checkStatus(response);
    }
  }
  try {
    return await bounded(signal, async () => {
      const init = await post("initialize", {
        protocolVersion: protocols[0],
        capabilities: {},
        clientInfo: { name: "DDC-CRM", version: "1.0" },
      });
      if (
        typeof init.protocolVersion !== "string" ||
        !protocols.includes(init.protocolVersion) ||
        !object(init.capabilities) ||
        !object(init.capabilities.tools)
      )
        return unsupported();
      headers.set("MCP-Protocol-Version", init.protocolVersion);
      await post("notifications/initialized", {}, true);
      return await action(post);
    });
  } catch (error) {
    if (callerSignal?.aborted)
      throw new ErpMcpError(
        499,
        "erp_read_cancelled",
        "The ERP read was cancelled.",
      );
    if (timeout.aborted) return timedOut();
    if (error instanceof ErpMcpError) throw error;
    return failed();
  } finally {
    // End only this short-lived MCP transport session. No ERP entity is deleted.
    if (headers.has("Mcp-Session-Id") && !signal.aborted) {
      try {
        const cleanup = AbortSignal.any([signal, AbortSignal.timeout(2000)]);
        const response = await bounded(cleanup, () =>
          fetch(endpoint, {
            method: "DELETE",
            headers,
            redirect: "manual",
            signal: cleanup,
          }),
        );
        void response.body?.cancel().catch(() => undefined);
      } catch {
        /* Servers may expire sessions or omit explicit termination. */
      }
    }
  }
}

type Call = (method: string, params: ObjectValue) => Promise<ObjectValue>;

async function readTools(call: Call): Promise<Map<ReadTool, ObjectValue>> {
  const tools = new Map<ReadTool, ObjectValue>();
  const cursors = new Set<string>();
  let cursor: string | undefined;
  do {
    const page = await call("tools/list", cursor ? { cursor } : {});
    if (!Array.isArray(page.tools)) return unsupported();
    for (const tool of page.tools) {
      if (!object(tool) || (tool.name !== sqlRead && tool.name !== odataRead))
        continue;
      if (!object(tool.inputSchema) || tools.has(tool.name))
        return unsupported();
      if (
        object(tool.annotations) &&
        (tool.annotations.destructiveHint === true ||
          tool.annotations.readOnlyHint === false)
      )
        continue;
      tools.set(tool.name, tool.inputSchema);
    }
    if (page.nextCursor === undefined || page.nextCursor === null) break;
    if (
      typeof page.nextCursor !== "string" ||
      !page.nextCursor ||
      cursors.has(page.nextCursor) ||
      cursors.size >= 15
    )
      return unsupported();
    cursor = page.nextCursor;
    cursors.add(cursor);
  } while (cursor);
  return tools;
}

// Match the advertised input schema before selecting a tool. Every argument is
// built from constants, a checked integer, and an escaped key literal.
function buildPlan(
  tools: Map<ReadTool, ObjectValue>,
  dataset: ErpDataset,
  limit: number,
  after?: string,
): ReadPlan {
  const def = datasets[dataset];
  const stock = dataset === "stock";
  const fields = [
    ...new Set([
      "dataAreaId",
      def.key,
      stock ? "OnHandTotal" : def.value,
      def.pageKey,
    ]),
  ];
  const literal =
    after === undefined ? undefined : "'" + after.replaceAll("'", "''") + "'";
  const filter =
    "dataAreaId eq 'ddc'" +
    (literal ? ` and ${def.pageKey} gt ${literal}` : "");
  const predicate =
    "dataAreaId = 'ddc'" + (literal ? ` AND ${def.pageKey} > ${literal}` : "");
  const group = `filter(${filter})/groupby((dataAreaId,${def.key}),aggregate(${def.value} with sum as OnHandTotal))`;
  const select = stock
    ? `dataAreaId, ${def.key}, SUM(${def.value}) AS OnHandTotal`
    : fields.join(", ");
  const sql = `SELECT TOP ${limit} ${select} FROM ${def.set} WHERE ${predicate}${stock ? ` GROUP BY dataAreaId, ${def.key}` : ""} ORDER BY ${def.pageKey}`;
  for (const name of [sqlRead, odataRead] as const) {
    const schema = tools.get(name);
    if (!schema || schema.type !== "object" || !object(schema.properties))
      continue;
    const properties = schema.properties;
    const args: ObjectValue = {};
    function set(
      keys: string[],
      value: string | number,
      type: "string" | "integer" = "string",
    ): boolean {
      const matches = keys.filter((k) => {
        const parameter = properties[k];
        if (!object(parameter)) return false;
        const types = Array.isArray(parameter.type)
          ? parameter.type
          : [parameter.type];
        return (
          types.includes(type) ||
          (type === "integer" && types.includes("number"))
        );
      });
      if (matches.length !== 1) return false;
      args[matches[0]] = value;
      return true;
    }
    if (Object.hasOwn(properties, "companyId") && !set(["companyId"], company))
      continue;
    set(["entitySetName", "entitySet", "collectionName"], def.set);
    set(["entityType", "entityTypeName"], def.type);
    let matched: boolean;
    if (name === sqlRead) {
      matched = set(
        ["query", "sqlQuery", "queryString", "sqlStatement", "sql"],
        sql,
      );
    } else {
      const hasEntity =
        Object.keys(args).some((k) => k !== "companyId") ||
        set(["entityName"], def.set);
      const params = new URLSearchParams(
        stock
          ? { $apply: group }
          : { $filter: filter, $select: fields.join(",") },
      );
      params.set("$orderby", def.pageKey);
      params.set("$top", String(limit));
      const query = set(
        [
          "odataQuery",
          "odataQueryOptions",
          "queryOptions",
          "queryString",
          "query",
        ],
        params.toString(),
      );
      let separate = false;
      if (!query) {
        const projection = stock
          ? set(["apply", "$apply"], group)
          : set(["filter", "$filter"], filter) &&
            set(["select", "$select"], fields.join(","));
        separate =
          projection &&
          set(["top", "$top"], limit, "integer") &&
          set(["orderBy", "orderby", "$orderby"], def.pageKey);
      }
      matched = hasEntity && (query || separate);
    }
    const required = schema.required ?? [];
    if (
      matched &&
      Array.isArray(required) &&
      required.every((k) => typeof k === "string" && Object.hasOwn(args, k))
    )
      return { name, args };
  }
  return unsupported();
}

function records(result: ObjectValue): unknown[] {
  if (result.isError === true) return failed();
  function unwrap(value: unknown, depth = 0): unknown[] | undefined {
    if (Array.isArray(value)) return value;
    if (depth > 2 || !object(value)) return;
    for (const [key, child] of Object.entries(value)) {
      if (
        ![
          "value",
          "rows",
          "records",
          "entities",
          "data",
          "results",
          "result",
        ].includes(key.toLowerCase())
      )
        continue;
      const rows = unwrap(child, depth + 1);
      if (rows) return rows;
    }
  }
  const structured = unwrap(result.structuredContent);
  if (structured) return structured;
  if (!Array.isArray(result.content)) return unsupported();
  const blocks = result.content.filter(object);
  // Microsoft may put a human-readable summary before an embedded JSON result.
  for (const block of blocks) {
    if (block.type !== "resource" || !object(block.resource)) continue;
    const { mimeType, text } = block.resource;
    if (
      typeof mimeType !== "string" ||
      mimeType.split(";")[0].trim().toLowerCase() !== "application/json" ||
      typeof text !== "string"
    )
      continue;
    const rows = unwrap(parse(text));
    if (rows) return rows;
  }
  for (const { type, text } of blocks) {
    if (type !== "text" || typeof text !== "string") continue;
    try {
      const rows = unwrap(JSON.parse(text));
      if (rows) return rows;
    } catch {
      /* Human-readable summary or warning. */
    }
  }
  return unsupported();
}

export async function discoverErpMcp(
  accessToken: string,
  signal?: AbortSignal,
): Promise<{ readTool: string }> {
  return withSession(
    accessToken,
    async (call) => ({
      readTool: buildPlan(await readTools(call), "products", 1).name,
    }),
    signal,
  );
}

function validKey(key: unknown): key is string {
  return (
    typeof key === "string" &&
    key.length > 0 &&
    key.length <= 256 &&
    !/[\p{Cc}\p{Cs}\u2028\u2029]/u.test(key)
  );
}

export async function readErpMcp(
  accessToken: string,
  dataset: ErpDataset,
  limit = 25,
  after?: string,
  signal?: AbortSignal,
): Promise<{
  company: "ddc";
  dataset: ErpDataset;
  rows: Record<string, string | number>[];
  nextCursor: string | null;
}> {
  if (
    !Object.hasOwn(datasets, dataset) ||
    !Number.isSafeInteger(limit) ||
    limit < 1 ||
    limit > maxRows ||
    (after !== undefined && !validKey(after))
  ) {
    throw new ErpMcpError(
      400,
      "invalid_erp_read",
      "Choose a supported dataset, page size from 1 to 50, and a valid continuation key.",
    );
  }
  const def = datasets[dataset];
  return withSession(
    accessToken,
    async (call) => {
      const tools = await readTools(call);
      const seen = new Set(after === undefined ? [] : [after]);
      async function loadPage(size: number, cursor?: string) {
        const plan = buildPlan(tools, dataset, size, cursor);
        const rows = records(
          await call("tools/call", { name: plan.name, arguments: plan.args }),
        );
        if (rows.length > size) return unsupported();
        return rows.map((row) => {
          if (
            !object(row) ||
            typeof row.dataAreaId !== "string" ||
            row.dataAreaId.toLowerCase() !== company
          )
            return unsupported();
          const id = row[def.key];
          const value = row[dataset === "stock" ? "OnHandTotal" : def.value];
          const key = row[def.pageKey];
          if (!validKey(key) || !validKey(id) || seen.has(key))
            return unsupported();
          seen.add(key);
          if (dataset === "stock") {
            if (
              (typeof value !== "number" || !Number.isFinite(value)) &&
              (typeof value !== "string" ||
                value.length > 80 ||
                !/^-?\d+(?:\.\d+)?$/.test(value))
            )
              return unsupported();
          } else if (typeof value !== "string" || value.length > 4096)
            return unsupported();
          return {
            key,
            fields: {
              [def.outKey]: id,
              [def.outValue]: value as string | number,
            },
          };
        });
      }
      const page = await loadPage(Math.min(limit + 1, maxRows), after);
      const visible = page.slice(0, limit);
      const lastKey = visible.at(-1)?.key;
      // Some ERP versions return fewer records than requested. Only an empty
      // scoped continuation or an empty first page establishes the end.
      const hasMore =
        lastKey !== undefined &&
        (page.length > limit || (await loadPage(1, lastKey)).length > 0);
      return {
        company,
        dataset,
        rows: visible.map((row) => row.fields),
        nextCursor: hasMore ? lastKey : null,
      };
    },
    signal,
  );
}
