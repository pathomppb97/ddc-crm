import { jsonResponse } from "./http.ts";
import { parseFulfillmentOrder } from "../src/ddc/domain/fulfillment.ts";
const base = "https://ddc-test.sandbox.operations.dynamics.com/data/";
export async function submitTestOrder(
  db: D1Database,
  row: { body: string; id: string; revision: number },
  token: string,
) {
  const order = parseFulfillmentOrder(JSON.parse(row.body));
  const ref = order.orderNo;
  const line = order.lines[0];
  if (
    !/^CRMTEST-[0-9]{8}-[0-9]{2}$/.test(ref) ||
    order.lines.length !== 1 ||
    line.orderedQty !== 1 ||
    !order.forecastId ||
    order.shipments.length ||
    row.revision !== 1
  )
    return jsonResponse(400, {
      error: "Only one-unit sandbox forecasts allowed",
    });
  const customer = await db
    .prepare(
      "SELECT json_extract(j.value,'$.sandboxAccount') AS account FROM crm_collections c,json_each(c.body) j WHERE c.name='companies' AND CAST(json_extract(j.value,'$.id') AS TEXT)=?",
    )
    .bind(order.companyId)
    .first<{ account: string }>();
  if (!customer?.account)
    return jsonResponse(400, { error: "Missing sandbox mapping" });
  const headers = {
    Authorization: "Bearer " + token,
    "Content-Type": "application/json",
    Accept: "application/json",
  };
  const filter =
    "dataAreaId eq 'ddc' and CustomerRequisitionNumber eq '" + ref + "'";
  const existing = await fetch(
    base +
      "SalesOrderHeadersV2?cross-company=true&$filter=" +
      encodeURIComponent(filter) +
      "&$select=SalesOrderNumber",
    { headers, redirect: "manual" },
  );
  if (!existing.ok)
    return jsonResponse(502, { stage: "lookup", status: existing.status });
  const matches = (
    await existing.json<{ value: { SalesOrderNumber: string }[] }>()
  ).value;
  if (matches.length)
    return jsonResponse(409, {
      stage: "already exists",
      so: matches[0].SalesOrderNumber,
    });
  const lock = await db
    .prepare(
      "INSERT OR IGNORE INTO crm_meta(key,value) SELECT ?,? WHERE EXISTS(SELECT 1 FROM crm_fulfillment_orders WHERE id=? AND revision=?)",
    )
    .bind("sandbox:" + ref, "pending", row.id, row.revision)
    .run();
  if (!lock.meta.changes)
    return jsonResponse(409, { stage: "already attempted" });
  async function post(entity: string, data: object) {
    return fetch(base + entity + "?cross-company=true", {
      method: "POST",
      redirect: "manual",
      headers,
      body: JSON.stringify({ dataAreaId: "ddc", ...data }),
    });
  }
  async function failure(r: Response, stage: string, so?: string) {
    const e = await r
      .json<{
        error?: { message?: string; innererror?: { message?: string } };
      }>()
      .catch(() => null);
    const reason = (e?.error?.innererror?.message || e?.error?.message || "")
      .split("at Microsoft.")[0]
      .slice(0, 450);
    return jsonResponse(502, { stage, status: r.status, so, reason });
  }
  const h = await post("SalesOrderHeadersV2", {
    OrderingCustomerAccountNumber: customer.account,
    CustomerRequisitionNumber: ref,
    SalesOrderName: "CRM TEST - DO NOT PROCESS",
    RequestedShippingDate: order.orderDate + "T12:00:00Z",
  });
  if (!h.ok) return failure(h, "header");
  const so = (await h.json<{ SalesOrderNumber: string }>()).SalesOrderNumber;
  if (!so) return jsonResponse(502, { stage: "missing SO number" });
  await db
    .prepare("UPDATE crm_meta SET value=? WHERE key=?")
    .bind(so, "sandbox:" + ref)
    .run();
  const l = await post("SalesOrderLines", {
    SalesOrderNumber: so,
    ItemNumber: line.partNumber,
    OrderedSalesQuantity: line.orderedQty,
    SalesUnitSymbol: line.unit,
    ShippingSiteId: line.stockLocation?.split("/")[0],
    ShippingWarehouseId: line.stockLocation?.split("/")[1],
  });
  if (!l.ok) return failure(l, "line", so);
  return jsonResponse(201, { so, header: h.status, line: l.status });
}
