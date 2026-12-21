import { ErpMcpError, type ErpDataset } from "./erpMcp.ts";

const origin = "https://ddcthailand.operations.dynamics.com";
const company = "ddc";
const stockBatchSize = 500;
const maxStockBatches = 16;
const maxResponseBytes = 1024 * 1024;

// Entity sets, fields and composite keys were checked against DDC's /data/$metadata.
const sources = {
  products: {
    set: "DVReleasedProducts",
    key: "ItemNumber",
    fields: ["dataAreaId", "ItemNumber", "ProductNumber", "ProductName"],
    order: ["ItemNumber"],
  },
  customers: {
    set: "Customers",
    key: "CustomerAccount",
    fields: ["dataAreaId", "CustomerAccount", "Name"],
    order: ["CustomerAccount"],
  },
  stock: {
    set: "DDCInventOnHandDetails",
    key: "ItemNumber",
    fields: [
      "dataAreaId",
      "ItemNumber",
      "InventoryDimensionId",
      "PhysicalInventoryQuantity",
    ],
    order: ["ItemNumber", "InventoryDimensionId"],
  },
} as const;

export type Entity = Record<string, unknown>;
type PublicRow = Record<string, string | number>;
type Page = { rows: PublicRow[]; nextCursor: string | null };

function invalidResponse(): never {
  throw new ErpMcpError(
    502,
    "erp_odata_contract",
    "ERP returned an unexpected OData response.",
  );
}

function record(value: unknown): value is Entity {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function validKey(value: unknown): value is string {
  return (
    typeof value === "string" &&
    value.length > 0 &&
    value.length <= 256 &&
    !/[\p{Cc}\p{Cs}\u2028\u2029]/u.test(value)
  );
}

function key(row: Entity, field: string): string {
  const value = row[field];
  return validKey(value) ? value : invalidResponse();
}

function label(row: Entity, field: string): string {
  const value = row[field];
  return typeof value === "string" && value.length <= 4096
    ? value
    : invalidResponse();
}

function inventoryDimension(row: Entity): string {
  return row.InventoryDimensionId === ""
    ? ""
    : key(row, "InventoryDimensionId");
}

// F&O rejects ordered string comparisons ("not Queryable"), so pages are
// addressed by a raw upstream row offset sent as $skip.
const maxOffset = 100_000_000;
function parseOffset(cursor: string | undefined): number | undefined {
  if (cursor === undefined) return 0;
  if (!/^\d{1,9}$/.test(cursor)) return undefined;
  const offset = Number(cursor);
  return offset <= maxOffset ? offset : undefined;
}

const decimalFields = new Set([
  "AvailablePhysicalQuantity",
  "PhysicalInventoryQuantity",
  "RemainSalesPhysical",
]);

async function jsonBody(
  response: Response,
  signal: AbortSignal,
): Promise<unknown> {
  if (
    !response.body ||
    response.headers.get("Content-Type")?.split(";")[0].trim().toLowerCase() !==
      "application/json"
  )
    return invalidResponse();
  const reader = response.body.getReader();
  const cancel = () => {
    void reader.cancel().catch(() => undefined);
  };
  signal.addEventListener("abort", cancel, { once: true });
  try {
    const decoder = new TextDecoder("utf-8", { fatal: true, ignoreBOM: false });
    let bytes = 0;
    let text = "";
    for (;;) {
      signal.throwIfAborted();
      const { done, value } = await reader.read();
      if (done) break;
      bytes += value.length;
      if (bytes > maxResponseBytes) return invalidResponse();
      text += decoder.decode(value, { stream: true });
    }
    text += decoder.decode();
    // Some F&O builds return decimal JSON number tokens even when IEEE754Compatible
    // is requested. Preserve the original numeric lexeme before decimal summation.
    return JSON.parse(
      text,
      (name: string, value: unknown, context?: { source?: string }) => {
        if (decimalFields.has(name) && typeof value === "number")
          return (
            context?.source ??
            (Number.isSafeInteger(value) ? String(value) : invalidResponse())
          );
        return value;
      },
    ) as unknown;
  } catch (error) {
    if (signal.aborted || error instanceof ErpMcpError) throw error;
    return invalidResponse();
  } finally {
    signal.removeEventListener("abort", cancel);
    cancel();
  }
}

type Load = (top: number, skip: number) => Promise<Entity[]>;

async function readMaster(
  domain: "products" | "customers",
  load: Load,
  limit: number,
  offset: number,
): Promise<Page> {
  const idField = sources[domain].key;
  const records = await load(limit + 1, offset);
  const seen = new Set<string>();
  const rows = records.map((row) => {
    const id = key(row, idField);
    if (seen.has(id)) return invalidResponse();
    seen.add(id);
    const fields: PublicRow =
      domain === "products"
        ? {
            productNumber: key(row, "ProductNumber"),
            productName: label(row, "ProductName"),
          }
        : { customerAccount: id, customerName: label(row, "Name") };
    return { id, fields };
  });
  const visible = rows.slice(0, limit);
  const end = offset + visible.length;
  if (rows.length > limit)
    return { rows: visible.map((row) => row.fields), nextCursor: String(end) };
  // A service may cap $top; an empty continuation verifies the end.
  const next = visible.length ? await load(1, end) : [];
  if (next.length && seen.has(key(next[0], idField))) return invalidResponse();
  return {
    rows: visible.map((row) => row.fields),
    nextCursor: next.length ? String(end) : null,
  };
}

// F&O quantities are Edm.Decimal. Keep up to all 38 fractional digits during addition.
const scale = 38;
export function decimal(value: unknown): bigint {
  if (typeof value !== "string" || value.length > 96) return invalidResponse();
  const match = /^(-?)(\d+)(?:\.(\d+))?(?:[eE]([+-]?\d{1,2}))?$/.exec(value);
  if (!match) return invalidResponse();
  const fraction = match[3] ?? "";
  const shift = scale - fraction.length + Number(match[4] ?? 0);
  if (shift < 0 || shift > 76) return invalidResponse();
  return BigInt(match[1] + match[2] + fraction) * 10n ** BigInt(shift);
}

export function quantity(total: bigint): string {
  const digits = (total < 0n ? -total : total)
    .toString()
    .padStart(scale + 1, "0");
  const fraction = digits.slice(-scale).replace(/0+$/, "");
  return (
    (total < 0n ? "-" : "") +
    digits.slice(0, -scale) +
    (fraction ? "." + fraction : "")
  );
}

async function readStock(
  load: Load,
  limit: number,
  offset: number,
): Promise<Page> {
  const rows: PublicRow[] = [];
  const finished = new Set<string>();
  const dimensions = new Set<string>();
  let item: string | undefined;
  let total = 0n;
  // Raw upstream position of the next unread row and of the current item's first row.
  let position = offset;
  let itemStart = offset;
  const finish = () => {
    if (item !== undefined) {
      rows.push({ itemNumber: item, onHandQuantity: quantity(total) });
      finished.add(item);
    }
  };
  for (let batch = 0; batch < maxStockBatches; batch++) {
    const records = await load(stockBatchSize, position);
    if (!records.length) {
      finish();
      return { rows, nextCursor: null };
    }
    for (const row of records) {
      const nextItem = key(row, "ItemNumber");
      const nextDimension = inventoryDimension(row);
      if (finished.has(nextItem)) return invalidResponse();
      if (nextItem !== item) {
        finish();
        if (rows.length === limit)
          return { rows, nextCursor: String(position) };
        item = nextItem;
        itemStart = position;
        total = 0n;
        dimensions.clear();
      }
      if (dimensions.has(nextDimension)) return invalidResponse();
      dimensions.add(nextDimension);
      total += decimal(row.PhysicalInventoryQuantity);
      position++;
    }
  }
  // One row after the scan proves whether the final group is complete,
  // including an item whose final dimension exactly consumes the budget.
  const [more] = await load(1, position);
  if (!more) {
    finish();
    return { rows, nextCursor: null };
  }
  const nextItem = key(more, "ItemNumber");
  if (finished.has(nextItem)) return invalidResponse();
  if (nextItem !== item) {
    finish();
    return { rows, nextCursor: String(position) };
  }
  if (dimensions.has(inventoryDimension(more))) return invalidResponse();
  // Resume at the unfinished item. A partial item is never published.
  if (rows.length) return { rows, nextCursor: String(itemStart) };
  throw new ErpMcpError(
    503,
    "erp_stock_scan_limit",
    "ERP stock for this item exceeds the configured per-read dimension limit.",
  );
}

export interface ODataQuery {
  set: string;
  filter: string;
  fields: readonly string[];
  order?: readonly string[];
  top: number;
  skip: number;
  /** CDR entities expose the company as SysDataAreaId instead of dataAreaId. */
  companyField?: string;
  /** Opt in for reads that must reconcile every page with the server count. */
  onCount?: (count: number) => void;
}

/** One read-only GET against F&O, scoped to company ddc across companies. */
export async function odataGet(
  accessToken: string,
  signal: AbortSignal,
  q: ODataQuery,
): Promise<Entity[]> {
  signal.throwIfAborted();
  const url = new URL("/data/" + q.set, origin);
  // Without cross-company F&O reads only the service user's default company,
  // which silently returns zero rows when that default is not ddc.
  url.searchParams.set("cross-company", "true");
  url.searchParams.set("$filter", q.filter);
  if (q.onCount) url.searchParams.set("$count", "true");
  url.searchParams.set("$select", q.fields.join(","));
  if (q.order) url.searchParams.set("$orderby", q.order.join(","));
  url.searchParams.set("$top", String(q.top));
  if (q.skip > 0) url.searchParams.set("$skip", String(q.skip));
  const response = await fetch(url, {
    method: "GET",
    redirect: "manual",
    signal,
    headers: {
      Authorization: "Bearer " + accessToken,
      Accept: "application/json;odata.metadata=minimal;IEEE754Compatible=true",
    },
  });
  if (!response.ok) {
    if (response.status === 403) {
      const reader = response.body?.getReader();
      let reason = "unclassified";
      try {
        const text = new TextDecoder()
          .decode((await reader?.read())?.value?.slice(0, 4096))
          .toLowerCase();
        reason =
          /ip address|geo.block|access from this location|ip forbidden|network access/.test(
            text,
          )
            ? "network_policy"
            : /no user|user mapping|not mapped|not registered|does not exist in/.test(
                  text,
                )
              ? "identity_mapping"
              : /privilege|permission|unauthorized|not authorized/.test(text)
                ? "permission"
                : /html/.test(text)
                  ? "edge_denial"
                  : "unclassified";
      } catch {
        reason = "no_body";
      } finally {
        void reader?.cancel().catch(() => undefined);
      }
      console.warn(
        JSON.stringify({ event: "erp_odata_denial", entity: q.set, reason }),
      );
    } else void response.body?.cancel().catch(() => undefined);
    if (response.status === 401)
      throw new ErpMcpError(
        401,
        "erp_service_auth_rejected",
        "ERP rejected the CRM application identity.",
      );
    if (response.status === 403)
      throw new ErpMcpError(
        403,
        "erp_access_denied",
        "ERP denied this application access to the requested data.",
      );
    if (response.status >= 300 && response.status < 400)
      throw new ErpMcpError(
        502,
        "erp_redirect_rejected",
        "ERP returned an unexpected redirect.",
      );
    if (
      (q.onCount && response.status >= 500) ||
      response.status === 429 ||
      response.status === 503 ||
      response.status === 504
    )
      throw new ErpMcpError(
        response.status,
        "erp_unavailable",
        "The ERP service is temporarily unavailable.",
      );
    throw new ErpMcpError(
      502,
      "erp_read_failed",
      "ERP could not complete the requested OData read.",
    );
  }
  const body = await jsonBody(response, signal);
  if (
    !record(body) ||
    !Array.isArray(body.value) ||
    body.value.length > q.top ||
    (!body.value.length && body["@odata.nextLink"])
  )
    return invalidResponse();
  if (q.onCount) {
    const count = body["@odata.count"];
    if (
      typeof count !== "number" &&
      !(typeof count === "string" && /^\d+$/.test(count))
    )
      return invalidResponse();
    if (
      !Number.isSafeInteger(Number(count)) ||
      Number(count) < q.skip + body.value.length
    )
      return invalidResponse();
    q.onCount(Number(count));
  }
  const companyField = q.companyField ?? "dataAreaId";
  return body.value.map((row) => {
    if (
      !record(row) ||
      typeof row[companyField] !== "string" ||
      String(row[companyField]).toLowerCase() !== company
    )
      return invalidResponse();
    return row;
  });
}

export async function readErpOData(
  accessToken: string,
  domain: ErpDataset,
  pageSize = 25,
  after?: string,
  callerSignal?: AbortSignal,
): Promise<{
  company: "ddc";
  dataset: ErpDataset;
  rows: PublicRow[];
  nextCursor: string | null;
}> {
  if (
    !Object.hasOwn(sources, domain) ||
    !Number.isSafeInteger(pageSize) ||
    pageSize < 1 ||
    pageSize > 50 ||
    parseOffset(after) === undefined
  ) {
    throw new ErpMcpError(
      400,
      "invalid_erp_read",
      "Choose a supported dataset, page size from 1 to 50, and a valid continuation key.",
    );
  }
  const source = sources[domain];
  const offset = parseOffset(after)!;
  const deadline = AbortSignal.timeout(30_000);
  const signal = callerSignal
    ? AbortSignal.any([callerSignal, deadline])
    : deadline;
  const load = (top: number, skip: number): Promise<Entity[]> =>
    odataGet(accessToken, signal, {
      set: source.set,
      filter: "dataAreaId eq 'ddc'",
      fields: source.fields,
      order: source.order,
      top,
      skip,
    });
  let onAbort: (() => void) | undefined;
  try {
    signal.throwIfAborted();
    const aborted = new Promise<never>((_, reject) => {
      onAbort = () => reject(signal.reason);
      signal.addEventListener("abort", onAbort, { once: true });
    });
    const page = await Promise.race([
      aborted,
      domain === "stock"
        ? readStock(load, pageSize, offset)
        : readMaster(domain, load, pageSize, offset),
    ]);
    return { company, dataset: domain, ...page };
  } catch (error) {
    if (callerSignal?.aborted)
      throw new ErpMcpError(
        499,
        "erp_read_cancelled",
        "The ERP read was cancelled.",
      );
    if (deadline.aborted)
      throw new ErpMcpError(
        504,
        "erp_timeout",
        "ERP did not respond before the read timed out.",
      );
    if (error instanceof ErpMcpError) throw error;
    throw new ErpMcpError(
      502,
      "erp_unavailable",
      "The ERP service could not be reached.",
    );
  } finally {
    if (onAbort) signal.removeEventListener("abort", onAbort);
  }
}
