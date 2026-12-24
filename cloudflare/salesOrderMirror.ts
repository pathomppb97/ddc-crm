import { odataGet, type Entity } from "./erpOData.ts";
import { validRef } from "./erpBridge.ts";
import { jsonResponse } from "./http.ts";

const fields = [
  "dataAreaId",
  "SalesOrderNumber",
  "OrderingCustomerAccountNumber",
  "CustomerRequisitionNumber",
  "SalesOrderStatus",
  "OrderCreationDateTime",
  "RequestedReceiptDate",
];
// The register synchronizes recent and open orders. Customer history reads older headers
// on demand without persisting them or expanding the scheduled sync window.
export async function readCustomerOrderPage(
  token: string,
  signal: AbortSignal,
  account: string,
  offset: number,
) {
  if (
    !validRef(account) ||
    !Number.isSafeInteger(offset) ||
    offset < 0 ||
    offset > 1000000
  )
    throw Error("Invalid order history scope");
  const headers = await odataGet(token, signal, {
    set: "SalesOrderHeadersV2",
    filter:
      "dataAreaId eq 'ddc' and OrderingCustomerAccountNumber eq '" +
      account +
      "'",
    fields,
    order: ["OrderCreationDateTime desc", "SalesOrderNumber"],
    top: 51,
    skip: offset,
  });
  const seen = new Set<string>();
  const rows = headers.map((h) => {
    const so = String(h.SalesOrderNumber ?? "");
    if (
      h.OrderingCustomerAccountNumber !== account ||
      !validRef(so) ||
      seen.has(so) ||
      !h.SalesOrderStatus ||
      !Number.isFinite(Date.parse(String(h.OrderCreationDateTime)))
    )
      throw Error("Unexpected ERP order");
    seen.add(so);
    return {
      so,
      account,
      reference: String(h.CustomerRequisitionNumber ?? ""),
      status: String(h.SalesOrderStatus),
      created_at: String(h.OrderCreationDateTime),
      receipt: String(h.RequestedReceiptDate ?? ""),
    };
  });
  return { rows: rows.slice(0, 50), more: rows.length > 50 };
}

export function mirrorStatement(
  db: D1Database,
  h: Entity,
  requestId: string | null = null,
) {
  const so = String(h.SalesOrderNumber ?? ""),
    account = String(h.OrderingCustomerAccountNumber ?? "");
  if (
    !validRef(so) ||
    !validRef(account) ||
    !h.OrderCreationDateTime ||
    !h.SalesOrderStatus
  )
    throw Error("Invalid ERP header");
  return db
    .prepare(
      `INSERT INTO crm_erp_sales_orders(so,account,reference,status,created_at,receipt,checked_at,request_id)
VALUES(?,?,?,?,?,?,?,?) ON CONFLICT(so) DO UPDATE SET account=excluded.account,reference=excluded.reference,status=excluded.status,receipt=excluded.receipt,checked_at=excluded.checked_at,request_id=coalesce(excluded.request_id,crm_erp_sales_orders.request_id)
WHERE crm_erp_sales_orders.request_id IS NULL OR (crm_erp_sales_orders.account=excluded.account AND crm_erp_sales_orders.reference=excluded.reference AND (excluded.request_id IS NULL OR excluded.request_id=crm_erp_sales_orders.request_id))`,
    )
    .bind(
      so,
      account,
      String(h.CustomerRequisitionNumber ?? ""),
      String(h.SalesOrderStatus),
      String(h.OrderCreationDateTime),
      String(h.RequestedReceiptDate ?? ""),
      new Date().toISOString(),
      requestId,
    );
}
const deliveryFields = [
  "DeliveryAddressName",
  "DeliveryAddressStreet",
  "DeliveryAddressCity",
  "FormattedDelveryAddress",
];

const text = (value: unknown): string | null =>
  String(value ?? "")
    .replace(/\s+/g, " ")
    .trim() || null;

/** A name without a street is not a delivery address. */
function deliveryStatement(db: D1Database, h: Entity) {
  const street = text(h.DeliveryAddressStreet);
  const address =
    street &&
    (text(h.FormattedDelveryAddress) ??
      [street, text(h.DeliveryAddressCity)].filter(Boolean).join(" "));
  return db
    .prepare(
      `INSERT INTO crm_erp_delivery(so,name,address,checked_at) VALUES(?,?,?,?)
ON CONFLICT(so) DO UPDATE SET name=excluded.name,address=excluded.address,checked_at=excluded.checked_at`,
    )
    .bind(
      String(h.SalesOrderNumber),
      text(h.DeliveryAddressName),
      address,
      new Date().toISOString(),
    );
}

const BACKORDER = "Microsoft.Dynamics.DataEntities.SalesStatus'Backorder'";
const STALE_ORDERS_PER_READ = 15;

export async function syncSalesOrders(
  db: D1Database,
  token: string,
  signal: AbortSignal,
) {
  const accounts = (
    await db
      .prepare(
        "SELECT DISTINCT json_extract(j.value,'$.custom_fields.d365_master.customer_account') AS id FROM crm_collections c,json_each(c.body) j WHERE c.name='companies' AND json_extract(j.value,'$.custom_fields.d365_master.environment')='production' AND json_extract(j.value,'$.custom_fields.d365_master.company')='ddc' ORDER BY id",
      )
      .all<{ id: string }>()
  ).results
    .map((x) => x.id)
    .filter((id) => id && validRef(id));
  const since =
    new Date(Date.now() - 90 * 86400000).toISOString().slice(0, 10) +
    "T00:00:00Z";
  const headers = new Map<string, Entity>();
  for (let i = 0; i < accounts.length; i += 15) {
    const chunk = accounts.slice(i, i + 15);
    const filter =
      "dataAreaId eq 'ddc' and (OrderCreationDateTime ge " +
      since +
      " or SalesOrderStatus eq " +
      BACKORDER +
      ") and (" +
      chunk
        .map((x) => "OrderingCustomerAccountNumber eq '" + x + "'")
        .join(" or ") +
      ")";
    for (let skip = 0; ; skip += 250) {
      if (skip >= 2500) throw Error("Sales order page limit");
      const rows = await odataGet(token, signal, {
        set: "SalesOrderHeadersV2",
        filter,
        fields: [...fields, ...deliveryFields],
        order: ["OrderCreationDateTime desc", "SalesOrderNumber"],
        top: 250,
        skip,
      });
      for (const row of rows) {
        if (!chunk.includes(String(row.OrderingCustomerAccountNumber)))
          throw Error("Unexpected account");
        headers.set(String(row.SalesOrderNumber), row);
      }
      if (rows.length < 250) break;
    }
  }
  const recent = headers.size;
  // An older order leaves the read above once it is no longer open. Read it by
  // number until D365 reports a final status, so the register cannot go stale.
  const stale = (
    await db
      .prepare(
        "SELECT s.so FROM crm_erp_sales_orders s LEFT JOIN crm_erp_delivery d ON d.so=s.so WHERE (s.status NOT IN ('Invoiced','Canceled') OR d.so IS NULL) AND s.account IN (SELECT value FROM json_each(?)) ORDER BY s.so",
      )
      .bind(JSON.stringify(accounts))
      .all<{ so: string }>()
  ).results
    .map((row) => row.so)
    .filter((so) => validRef(so) && !headers.has(so));
  for (let i = 0; i < stale.length; i += STALE_ORDERS_PER_READ) {
    const chunk = stale.slice(i, i + STALE_ORDERS_PER_READ);
    const rows = await odataGet(token, signal, {
      set: "SalesOrderHeadersV2",
      filter:
        "dataAreaId eq 'ddc' and (" +
        chunk.map((so) => "SalesOrderNumber eq '" + so + "'").join(" or ") +
        ")",
      fields: [...fields, ...deliveryFields],
      order: ["SalesOrderNumber"],
      top: STALE_ORDERS_PER_READ,
      skip: 0,
    });
    for (const row of rows) {
      if (!chunk.includes(String(row.SalesOrderNumber)))
        throw Error("Unexpected order");
      headers.set(String(row.SalesOrderNumber), row);
    }
  }
  const values = [...headers.values()];
  for (let i = 0; i < values.length; i += 50)
    await db.batch(
      values
        .slice(i, i + 50)
        .flatMap((h) => [mirrorStatement(db, h), deliveryStatement(db, h)]),
    );
  return { accounts: accounts.length, orders: recent, since };
}
export async function listMirrored(
  db: D1Database,
  url: URL,
  owners: Map<string, Set<string>> | null = null,
  links = owners,
) {
  const accounts = owners ? [...owners.keys()] : null;
  const q = (url.searchParams.get("q") || "").trim().toUpperCase(),
    offset = Number(url.searchParams.get("offset") ?? 0);
  if (q.length > 100 || !Number.isSafeInteger(offset) || offset < 0)
    return jsonResponse(400, { error: "Invalid search" });
  const rows = await db
    .prepare(
      `WITH names AS (SELECT json_extract(j.value,'$.custom_fields.d365_master.customer_account') AS code,max(json_extract(j.value,'$.custom_fields.d365_master.customer_name')) AS customer FROM crm_collections c,json_each(c.body) j WHERE c.name='companies' GROUP BY code)
SELECT s.*,n.customer,r.forecast_id,o.id AS tracking_id,d.name AS delivery_name,d.address AS delivery_address FROM crm_erp_sales_orders s JOIN names n ON n.code=s.account
LEFT JOIN crm_erp_delivery d ON d.so=s.so
LEFT JOIN crm_so_requests r ON r.id=s.request_id
LEFT JOIN crm_fulfillment_orders o ON o.id=(SELECT id FROM crm_fulfillment_orders WHERE upper(json_extract(body,'$.customerOrder.salesOrderNo'))=s.so OR order_no_key=s.so LIMIT 1)
WHERE (? IS NULL OR s.account IN (SELECT value FROM json_each(?))) AND instr(upper(s.so||' '||s.account||' '||s.reference||' '||coalesce(n.customer,'')),?)>0 ORDER BY s.created_at DESC,s.so LIMIT 51 OFFSET ?`,
    )
    .bind(
      accounts ? JSON.stringify(accounts) : null,
      JSON.stringify(accounts),
      q,
      offset,
    )
    .all();
  const health = await db
    .prepare("SELECT value FROM crm_meta WHERE key='inventory_bridge_health'")
    .first<string>("value");
  const h = health ? JSON.parse(health) : {};
  return jsonResponse(200, {
    rows: rows.results.slice(0, 50).map((row) => {
      const ids = links?.get(String(row.account));
      if (ids?.size === 1) return { ...row, companyId: [...ids][0] };
      if (!owners && ids && ids.size > 1)
        return { ...row, companyIds: [...ids] };
      return row;
    }),
    more: rows.results.length > 50,
    lastRun: h.started,
    sync: h.salesMirror ?? null,
  });
}
