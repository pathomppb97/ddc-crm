import { jsonResponse, readJsonObject } from "./http.ts";
import { forecastSchema, bangkokToday } from "../src/ddc/domain/fulfillment.ts";
import { z } from "zod";
type Actor = { id: number; username: string; role_key: string };
type Access = (
  action: "read" | "create" | "update" | "approve",
  owner?: number | "all",
) => boolean;
export type TestConfig = {
  client?: string;
  secret?: string;
  production?: { client: string; secret: string };
  live?: boolean;
};
const destination = (config: TestConfig) =>
  config.live
    ? "https://ddcthailand.operations.dynamics.com"
    : "https://ddc-test.sandbox.operations.dynamics.com";
const selectTarget = (
  config: TestConfig | undefined,
  target: unknown,
): TestConfig | undefined =>
  target === "production"
    ? config?.production
      ? { ...config.production, live: true }
      : undefined
    : config;
const key = z
  .string()
  .trim()
  .min(1)
  .max(60)
  .regex(/^[A-Za-z0-9._/-]+$/);
const MAX_LINES = 20;
const actualQty = z
  .number()
  .nonnegative()
  .max(999999999)
  .refine((v) => v === Number(v.toFixed(3)));
const confirmation = z
  .object({
    id: z.string().uuid(),
    environment: z.enum(["test", "production"]).default("test"),
    forecastId: z.string().uuid(),
    revision: z.number().int().positive(),
    qty: actualQty,
    lineReason: z.string().trim().max(240).optional(),
    delivery: z.string().trim().min(1).max(240),
    receiptDate: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .refine(
        (d) =>
          Number.isFinite(Date.parse(d)) &&
          new Date(d).toISOString().startsWith(d) &&
          d >= bangkokToday(),
      ),
    confirmation: z.string().trim().min(1).max(240),
    account: key,
    site: key,
    warehouse: key,
    location: key.optional(),
    invoiceAccount: key.optional(),
    extra: z
      .array(
        z
          .object({
            forecastId: z.string().uuid(),
            revision: z.number().int().positive(),
            qty: actualQty,
            reason: z.string().trim().max(240).optional(),
          })
          .strict(),
      )
      .max(MAX_LINES - 1)
      .default([]),
  })
  .strict();
type Line = {
  forecastId?: string;
  revision?: number;
  item: string;
  unit: string;
  description?: string;
  forecast?: number;
  qty: number;
  reason?: string;
};
type Details = Omit<z.infer<typeof confirmation>, "extra"> & {
  item: string;
  unit: string;
  customer: string;
  requestedBy: string;
  lines?: Line[];
};
/** Lines sent to D365: Actual 0 lines (customer changed the order) are kept in CRM only. */
const linesOf = (p: Details): Line[] =>
  (p.lines?.length
    ? p.lines
    : [{ item: p.item, unit: p.unit, qty: p.qty }]
  ).filter((l) => Number(l.qty) > 0);
const lineKey = (l: { item: unknown; qty: unknown; unit: unknown }) =>
  [l.item, Number(l.qty), l.unit].join("|");
const ACTIVE = "('pending','sending','verify')";
/** SQL: request r references any forecast id bound in the placeholders. */
const touches = (ids: string[]) => {
  const marks = ids.map(() => "?").join(",");
  return `(r.forecast_id IN (${marks}) OR EXISTS(SELECT 1 FROM json_each(r.body,'$.lines') l WHERE json_extract(l.value,'$.forecastId') IN (${marks})))`;
};
type Row = {
  id: string;
  owner_id: number;
  status: string;
  body: string;
  erp_header: string | null;
};

const fail = (status: number, error: string) => jsonResponse(status, { error });
/** SQL: the forecast in `column` has not been deleted from CRM. */
const kept = (column: string) =>
  `NOT EXISTS(SELECT 1 FROM crm_so_deleted d WHERE d.forecast_id=${column})`;

/**
 * Super Admin soft delete of a whole SO request: every request and forecast
 * linked to the named forecasts is hidden in CRM. Rows stay for audit, and D365
 * is never called.
 */
async function remove(
  db: D1Database,
  actor: Actor,
  body: Record<string, unknown>,
) {
  const input = z
    .object({
      action: z.literal("delete"),
      forecastIds: z
        .array(z.string().uuid())
        .min(1)
        .max(MAX_LINES * 2),
    })
    .strict()
    .safeParse(body);
  if (!input.success) return fail(400, "Choose a request to delete");
  const ids = new Set(input.data.forecastIds);
  const { results: forecasts } = await db
    .prepare(
      `SELECT id,body FROM crm_forecasts f WHERE ${kept("f.id")} AND id IN (SELECT value FROM json_each(?))`,
    )
    .bind(JSON.stringify([...ids]))
    .all<{ id: string; body: string }>();
  if (forecasts.length !== ids.size) return fail(404, "Request not found");
  const { results } = await db
    .prepare("SELECT id,forecast_id,status,erp_so,body FROM crm_so_requests")
    .all<Row & { forecast_id: string; erp_so: string | null }>();
  // Follow shared lines so no linked request or forecast reappears in a queue.
  const requests = new Map<string, (typeof results)[number]>();
  let grew = true;
  while (grew) {
    grew = false;
    for (const r of results) {
      if (requests.has(r.id)) continue;
      const linked = [
        r.forecast_id,
        ...((JSON.parse(r.body) as Details).lines ?? []).flatMap((l) =>
          l.forecastId ? [l.forecastId] : [],
        ),
      ];
      if (!linked.some((id) => ids.has(id))) continue;
      requests.set(r.id, r);
      linked.forEach((id) => ids.add(id));
      grew = true;
    }
  }
  const linked = [...requests.values()];
  const all = JSON.stringify([...ids]);
  const idle = `NOT EXISTS(SELECT 1 FROM crm_so_requests r WHERE r.status='sending' AND ${touches([...ids])})`;
  const at = new Date().toISOString();
  const [audit] = await db.batch([
    db
      .prepare(
        `INSERT INTO crm_audit_logs(actor_id,actor_username,actor_role,action,target,detail_json,created_at)
         SELECT ?,?,?,'so_request_delete',?,?,? WHERE ${idle}`,
      )
      .bind(
        String(1_000_000 + actor.id),
        actor.username,
        actor.role_key,
        "so-request/" + (linked[0]?.id ?? input.data.forecastIds[0]),
        JSON.stringify({
          channel: "web",
          customer: forecastSchema.parse(JSON.parse(forecasts[0].body))
            .customer,
          forecastIds: [...ids],
          requests: linked.map((r) => ({
            id: r.id,
            status: r.status,
            erp_so: r.erp_so ?? r.erp_header,
            environment: (JSON.parse(r.body) as Details).environment ?? "test",
          })),
        }),
        at,
        ...ids,
        ...ids,
      ),
    db
      .prepare(
        `INSERT OR IGNORE INTO crm_so_deleted(forecast_id,deleted_at,deleted_by)
         SELECT value,?,? FROM json_each(?) WHERE ${idle}`,
      )
      .bind(at, actor.username, all, ...ids, ...ids),
  ]);
  return audit.meta.changes
    ? jsonResponse(200, { deleted: true })
    : fail(409, "D365 is still processing this request");
}
async function connectTest(config: TestConfig) {
  const host = destination(config);
  const auth = await fetch(
    "https://login.microsoftonline.com/b9313e4a-150a-4e58-80cc-70b179e603f5/oauth2/v2.0/token",
    {
      method: "POST",
      redirect: "manual",
      body: new URLSearchParams({
        client_id: config.client!,
        client_secret: config.secret!,
        scope: host + "/.default",
        grant_type: "client_credentials",
      }),
    },
  );
  if (!auth.ok) throw Error();
  const token = (await auth.json<{ access_token: string }>()).access_token;
  const headers = {
    Authorization: "Bearer " + token,
    "Content-Type": "application/json",
    Accept: "application/json",
  };
  async function read(
    entity: string,
    filter: string,
    select: string,
    limit = 2,
  ) {
    const r = await fetch(
      host +
        "/data/" +
        entity +
        "?cross-company=true&$filter=" +
        encodeURIComponent("dataAreaId eq 'ddc' and " + filter) +
        "&$select=" +
        select +
        "&$top=" +
        limit,
      { headers, redirect: "manual" },
    );
    if (!r.ok) throw Error();
    return (await r.json<{ value: Record<string, string | number>[] }>()).value;
  }

  return { headers, read };
}
async function preflight(
  config: TestConfig,
  account: string,
  items: { item: string; unit: string }[],
) {
  const { read } = await connectTest(config);
  const [customers, products, addresses] = await Promise.all([
    read(
      "CustomersV3",
      "CustomerAccount eq '" + account + "'",
      "CustomerAccount,OrganizationName,NameAlias,InvoiceAccount,OnHoldStatus,SiteId,WarehouseId,DeliveryAddressLocationId,AddressLocationId",
    ),
    Promise.all(
      items.map(({ item }) =>
        read(
          "ReleasedProductsV2",
          "ItemNumber eq '" + item.replaceAll("'", "''") + "'",
          "ItemNumber,SalesUnitSymbol",
        ),
      ),
    ),
    read(
      "CustomerPostalAddresses",
      "CustomerAccountNumber eq '" + account + "'",
      "AddressLocationId,AddressStreet,AddressCity,AddressZipCode",
      100,
    ),
  ]);
  const c = customers[0];
  if (!c || c.CustomerAccount !== account)
    return { error: "ไม่พบบัญชีนี้ใน D365 Test / Account not found" };
  if (c.OnHoldStatus !== "No")
    return { error: "บัญชีถูกระงับ / Customer on hold" };
  for (const [i, { item, unit }] of items.entries()) {
    const p = products[i][0];
    if (!p || p.ItemNumber !== item)
      return { error: "ไม่พบสินค้าใน D365 Test / Item not found: " + item };
    if (p.SalesUnitSymbol !== unit)
      return {
        error:
          item +
          ": หน่วยขาย D365 Test คือ " +
          p.SalesUnitSymbol +
          " / Correct the forecast unit",
      };
  }
  const choices = addresses
    .filter((a) => a.AddressLocationId)
    .map((a) => ({
      id: String(a.AddressLocationId),
      address: [a.AddressStreet, a.AddressCity, a.AddressZipCode]
        .filter(Boolean)
        .join(" ")
        .trim(),
    }))
    .filter((a) => a.address);
  if (!choices.length)
    return { error: "ไม่มีสถานที่จัดส่งใน D365 Test / No verified address" };
  return {
    name: c.OrganizationName || c.NameAlias || account,
    account,
    invoice: c.InvoiceAccount || account,
    site: c.SiteId || "",
    warehouse: c.WarehouseId || "",
    locations: choices,
  };
}
async function sync(db: D1Database, row: Row, config: TestConfig) {
  const host = destination(config);
  const p = JSON.parse(row.body) as Details;
  const wanted = linesOf(p);
  const ref = "CRM-" + row.id.replaceAll("-", "").slice(0, 16).toUpperCase();
  let stage = "authentication";
  let header = row.erp_header;
  let detail = "";
  try {
    const { headers, read } = await connectTest(config);
    async function post(entity: string, data: object) {
      const r = await fetch(host + "/data/" + entity + "?cross-company=true", {
        method: "POST",
        headers,
        redirect: "manual",
        body: JSON.stringify({ dataAreaId: "ddc", ...data }),
      });
      if (!r.ok) {
        // Keep a short D365 message for Sales Admin / support; never headers or tokens.
        const body = await r.text().catch(() => "");
        let message = "";
        try {
          const e = JSON.parse(body)?.error;
          message = e?.innererror?.message || e?.message || "";
        } catch {
          message = "";
        }
        detail = (r.status + " " + message)
          .replace(/\s+/g, " ")
          .trim()
          .slice(0, 300);
        throw Error();
      }
      return r.json<{ SalesOrderNumber: string }>();
    }
    const lookup = () =>
      read(
        "SalesOrderHeadersV2",
        "CustomerRequisitionNumber eq '" + ref + "'",
        "SalesOrderNumber,OrderingCustomerAccountNumber,RequestedReceiptDate,SalesOrderStatus,DeliveryAddressLocationId,InvoiceCustomerAccountNumber,OrderCreationDateTime,CustomerRequisitionNumber",
      );
    stage = "lookup";
    let found = await lookup();
    if (found.length > 1) throw Error();
    if (!found.length && row.status === "pending") {
      stage = "customer";
      const master = await preflight(config, p.account, wanted);
      if (
        "error" in master ||
        p.invoiceAccount !== master.invoice ||
        !master.locations.some(
          (a) => a.id === p.location && a.address === p.delivery,
        )
      )
        throw Error();
      stage = "header";
      header = (
        await post("SalesOrderHeadersV2", {
          OrderingCustomerAccountNumber: p.account,
          CustomerRequisitionNumber: ref,
          ...(config.live
            ? {}
            : { SalesOrderName: "CRM TEST - DO NOT PROCESS" }),
          RequestedReceiptDate: p.receiptDate + "T12:00:00Z",
          DefaultShippingSiteId: p.site,
          DefaultShippingWarehouseId: p.warehouse,
          DeliveryAddressLocationId: p.location,
          InvoiceCustomerAccountNumber: p.invoiceAccount,
        })
      ).SalesOrderNumber;
      if (!header || !/^[A-Za-z0-9_-]+$/.test(header)) throw Error();
      await db
        .prepare("UPDATE crm_so_requests SET erp_header=? WHERE id=?")
        .bind(header, row.id)
        .run();
      stage = "line";
      // Sequential on purpose: a failure leaves 'verify' and is never resent.
      for (const l of wanted)
        await post("SalesOrderLines", {
          SalesOrderNumber: header,
          ItemNumber: l.item,
          OrderedSalesQuantity: l.qty,
          SalesUnitSymbol: l.unit,
          ShippingSiteId: p.site,
          ShippingWarehouseId: p.warehouse,
          RequestedReceiptDate: p.receiptDate + "T12:00:00Z",
        });
      found = await lookup();
    }
    stage = "readback";
    const h = found[0];
    if (
      found.length !== 1 ||
      (p.location && h.DeliveryAddressLocationId !== p.location) ||
      (p.invoiceAccount &&
        h.InvoiceCustomerAccountNumber !== p.invoiceAccount) ||
      h.OrderingCustomerAccountNumber !== p.account ||
      h.SalesOrderStatus === "Canceled" ||
      String(h.RequestedReceiptDate).slice(0, 10) !== p.receiptDate ||
      (header && h.SalesOrderNumber !== header)
    )
      throw Error();
    header = String(h.SalesOrderNumber);
    if (!/^[A-Za-z0-9_-]+$/.test(header)) throw Error();
    const lines = await read(
      "SalesOrderLines",
      "SalesOrderNumber eq '" + header + "'",
      "ItemNumber,OrderedSalesQuantity,SalesUnitSymbol,RequestedReceiptDate,SalesOrderLineStatus",
      wanted.length + 1,
    );
    const got = lines
      .map((l) =>
        lineKey({
          item: l.ItemNumber,
          qty: l.OrderedSalesQuantity,
          unit: l.SalesUnitSymbol,
        }),
      )
      .sort();
    if (
      lines.length !== wanted.length ||
      got.join("\n") !== wanted.map(lineKey).sort().join("\n") ||
      lines.some(
        (l) =>
          l.SalesOrderLineStatus === "Canceled" ||
          String(l.RequestedReceiptDate).slice(0, 10) !== p.receiptDate,
      )
    )
      throw Error();
    const l = lines[0];
    const { mirrorStatement } = await import("./salesOrderMirror.ts");
    await db.batch([
      db
        .prepare(
          "UPDATE crm_so_requests SET status='issued',erp_so=?,erp_header=?,reason=NULL WHERE id=?",
        )
        .bind(header, header, row.id),
      config.live
        ? mirrorStatement(db, h, row.id)
        : db
            .prepare(
              "INSERT INTO crm_test_so_trace(so,reference,request_id,checked_at,evidence) VALUES(?,?,?,?,?)",
            )
            .bind(
              header,
              ref,
              row.id,
              new Date().toISOString(),
              JSON.stringify({
                account: p.account,
                item: l.ItemNumber,
                qty: Number(l.OrderedSalesQuantity),
                unit: l.SalesUnitSymbol,
                receipt: p.receiptDate,
                status: h.SalesOrderStatus,
                lineStatus: l.SalesOrderLineStatus,
                actual: wanted.reduce((sum, x) => sum + x.qty, 0),
                ...((p.lines?.length ?? 0) > 1 && {
                  forecast: p.lines!.reduce(
                    (sum, x) => sum + (x.forecast ?? 0),
                    0,
                  ),
                  lines: p.lines,
                }),
              }),
            ),
    ]);
    return jsonResponse(200, { so: header });
  } catch {
    const status =
      ["authentication", "lookup", "customer", "item"].includes(stage) &&
      row.status === "pending"
        ? "pending"
        : "verify";
    await db
      .prepare("UPDATE crm_so_requests SET status=?,reason=? WHERE id=?")
      .bind(
        status,
        (config.live ? "D365 Production: " : "D365 Test: ") +
          stage +
          (detail ? " - " + detail : ""),
        row.id,
      )
      .run();
    return fail(
      502,
      (config.live ? "D365 Production: " : "D365 Test: ") + stage,
    );
  }
}
export async function handleRequests(
  req: Request,
  db: D1Database,
  actor: Actor,
  can: Access,
  config?: TestConfig,
) {
  // Combine the two review queues only in the normal CRM interface.
  // Neither capability waives the independent reviewer requirement.
  const channel = req.headers.get("X-DDC-Channel");
  const superAdmin =
    actor.role_key === "super_admin" && (channel === null || channel === "web");
  const admin = superAdmin || actor.role_key === "sales_admin";
  const manager =
    (superAdmin || actor.role_key === "sales_manager") && can("update", "all");
  const independent = (owner: number, seller: number) =>
    actor.id !== owner && actor.id !== seller;
  if (req.method === "GET") {
    const { results } = await db
      .prepare(
        "SELECT r.*, f.owner_id AS seller FROM crm_so_requests r JOIN crm_forecasts f ON f.id=r.forecast_id WHERE (f.owner_id=? OR ?=1) AND " +
          kept("r.forecast_id") +
          " ORDER BY r.created_at DESC",
      )
      .bind(actor.id, Number(can("read", "all")))
      .all<Row & { seller: number }>();
    return jsonResponse(200, {
      admin,
      manager,
      canDelete: superAdmin,
      productionEnabled: !!config?.production,
      enabled: !!config?.client && !!config?.secret,
      requests: results.map(({ seller, ...r }) => ({
        ...r,
        canReview:
          manager &&
          independent(r.owner_id, seller) &&
          (r.status === "pending" || r.status === "verify"),
        body: JSON.parse(r.body),
      })),
    });
  }
  if (req.method !== "POST") return fail(405, "POST required");
  const body = await readJsonObject(req, 4096);
  if (body instanceof Response) return body;
  if (body.action === "delete")
    return superAdmin
      ? remove(db, actor, body)
      : fail(403, "Super Admin required");
  if (body.action === "lookup") {
    if (!admin) return fail(403, "Sales Admin required");
    config = selectTarget(config, body.environment);
    if (!config?.client || !config.secret)
      return fail(503, "D365 Test not configured");
    if (config.live && actor.username.startsWith("demo."))
      return fail(403, "Demo is Test only");
    const input = z
      .object({
        forecastId: z.string().uuid(),
        account: key,
        extra: z
          .array(z.string().uuid())
          .max(MAX_LINES - 1)
          .optional(),
      })
      .safeParse(body);
    if (!input.success) return fail(400, "Check forecast and account");
    const ids = [
      ...new Set([input.data.forecastId, ...(input.data.extra ?? [])]),
    ];
    const items = [];
    for (const fid of ids) {
      const f = await db
        .prepare("SELECT body FROM crm_forecasts WHERE id=?")
        .bind(fid)
        .first<{ body: string }>();
      if (!f) return fail(404, "Forecast not found");
      items.push(forecastSchema.parse(JSON.parse(f.body)));
    }
    try {
      const test = await preflight(config, input.data.account, items);
      return "error" in test ? fail(422, test.error!) : jsonResponse(200, test);
    } catch {
      return fail(502, "D365 Test unavailable");
    }
  }
  if (body.action) {
    if (!manager) return fail(403, "Sales Manager required");
    const decision = z
      .object({
        environment: z.enum(["test", "production"]).optional(),
        acknowledgement: z.string().optional(),
        action: z.enum(["approve", "reject", "verify"]),
        id: z.string().uuid(),
        reason: z.string().trim().max(500),
      })
      .strict()
      .safeParse(body);
    if (
      !decision.success ||
      (decision.data.action === "reject" && !decision.data.reason)
    )
      return fail(400, "Provide a reason for return");
    const d = decision.data;
    const row = await db
      .prepare(
        "SELECT r.*,f.owner_id AS seller FROM crm_so_requests r JOIN crm_forecasts f ON f.id=r.forecast_id WHERE r.id=? AND " +
          kept("r.forecast_id"),
      )
      .bind(d.id)
      .first<Row & { seller: number }>();
    if (
      !row ||
      !independent(row.owner_id, row.seller) ||
      row.status !== (d.action === "verify" ? "verify" : "pending")
    )
      return fail(409, "Invalid stage or self-review");
    if (
      actor.username.startsWith("demo.") &&
      d.action === "approve" &&
      JSON.parse(row.body).environment === "production"
    )
      return fail(403, "Demo cannot issue real orders");
    const stored = JSON.parse(row.body) as Details;
    const envName = stored.environment ?? "test";
    if (
      d.action === "approve" &&
      ((d.environment ?? "test") !== envName ||
        (envName === "production" &&
          (d.acknowledgement !== "PRODUCTION:" + row.id ||
            req.headers.get("X-DDC-Channel") === "mcp")))
    )
      return fail(409, "Explicit CRM Production confirmation required");
    config = selectTarget(config, envName);
    if (d.action !== "reject" && (!config?.client || !config.secret))
      return fail(503, "D365 Test not configured");
    if (
      d.action === "approve" &&
      JSON.parse(row.body).receiptDate < bangkokToday()
    )
      return fail(409, "Return for a new receipt date");
    const result =
      d.action === "verify"
        ? await db
            .prepare(
              "UPDATE crm_so_requests SET status='sending' WHERE id=? AND status='verify'",
            )
            .bind(d.id)
            .run()
        : await db
            .prepare(
              "UPDATE crm_so_requests SET status=?,reviewed_by=?,reviewed_at=?,reason=? WHERE id=? AND status='pending' AND " +
                kept("crm_so_requests.forecast_id"),
            )
            .bind(
              d.action === "approve" ? "sending" : "rejected",
              actor.username,
              new Date().toISOString(),
              d.reason,
              d.id,
            )
            .run();
    if (!result.meta.changes) return fail(409, "Already processed");
    return d.action === "reject"
      ? jsonResponse(200, { saved: true })
      : sync(db, row, config!);
  }
  if (!admin) return fail(403, "Sales Admin required");
  const parsed = confirmation.safeParse(body);
  if (!parsed.success)
    return fail(400, "Check Actual, receipt date, confirmation and D365 codes");
  const { id, forecastId, revision, extra, lineReason, ...confirmed } =
    parsed.data;
  const entries = [{ qty: parsed.data.qty, reason: lineReason }, ...extra];
  if (
    !entries.some((e) => e.qty > 0) ||
    entries.some((e) => e.qty === 0 && !e.reason)
  )
    return fail(
      400,
      "Give a reason for every Actual 0 line; one line must be above 0",
    );
  const row = await db
    .prepare(
      "SELECT * FROM crm_forecasts WHERE id=? AND revision=? AND " +
        kept("crm_forecasts.id"),
    )
    .bind(forecastId, revision)
    .first<{ owner_id: number; body: string; updated_by: string }>();
  if (!row || row.owner_id === actor.id || !can("read", row.owner_id))
    return fail(409, "Reload forecast or use a separate Sales Admin");
  const plan = forecastSchema.parse(JSON.parse(row.body));
  const lines: Line[] = [
    {
      forecastId,
      revision,
      item: plan.item,
      unit: plan.unit,
      description: plan.description,
      forecast: plan.qty,
      qty: parsed.data.qty,
      ...(lineReason && { reason: lineReason }),
    },
  ];
  for (const e of extra) {
    if (lines.some((l) => l.forecastId === e.forecastId))
      return fail(400, "Each forecast can appear once");
    const other = await db
      .prepare(
        "SELECT * FROM crm_forecasts WHERE id=? AND revision=? AND " +
          kept("crm_forecasts.id"),
      )
      .bind(e.forecastId, e.revision)
      .first<{ owner_id: number; body: string; updated_by: string }>();
    const f = other && forecastSchema.parse(JSON.parse(other.body));
    if (
      !other ||
      !f ||
      other.owner_id !== row.owner_id ||
      other.updated_by.startsWith("demo.") !==
        row.updated_by.startsWith("demo.") ||
      f.companyId !== plan.companyId ||
      !f.item
    )
      return fail(
        409,
        "Group only current forecasts of the same seller and customer",
      );
    lines.push({
      forecastId: e.forecastId,
      revision: e.revision,
      item: f.item,
      unit: f.unit,
      description: f.description,
      forecast: f.qty,
      qty: e.qty,
      ...(e.reason && { reason: e.reason }),
    });
  }
  const ids = lines.map((l) => l.forecastId!);
  config = selectTarget(config, parsed.data.environment);
  if (parsed.data.environment === "production") {
    if (
      !config?.live ||
      actor.username.startsWith("demo.") ||
      row.updated_by.startsWith("demo.")
    )
      return fail(403, "Production is disabled for this request");
    const mapped = await db
      .prepare(
        "SELECT json_extract(j.value,'$.custom_fields.d365_master.customer_account') AS code FROM crm_collections c,json_each(c.body) j WHERE c.name='companies' AND CAST(json_extract(j.value,'$.id') AS TEXT)=?",
      )
      .bind(plan.companyId)
      .first<string>("code");
    if (!mapped || mapped !== parsed.data.account)
      return fail(409, "Verify the CRM Production customer mapping");
  }
  if (!plan.item || !plan.companyId)
    return fail(400, "Select customer and item first");
  if (!config?.client || !config.secret)
    return fail(503, "D365 Test not configured");
  let verified;
  try {
    verified = await preflight(
      config,
      parsed.data.account,
      lines.filter((l) => l.qty > 0),
    );
  } catch {
    return fail(502, "D365 Test unavailable");
  }
  if ("error" in verified) return fail(422, verified.error!);
  const address = verified.locations.find((a) => a.id === parsed.data.location);
  if (!address || parsed.data.invoiceAccount !== verified.invoice)
    return fail(
      422,
      "Verify delivery location and invoice account in D365 Test",
    );
  if (
    await db
      .prepare(
        `SELECT 1 FROM crm_so_requests r WHERE ${touches(ids)} AND r.status!='rejected' AND COALESCE(json_extract(r.body,'$.environment'),'test')<>?`,
      )
      .bind(...ids, ...ids, parsed.data.environment)
      .first()
  )
    return fail(409, "Keep TEST and Production forecasts separate.");
  const snapshot = JSON.stringify({
    ...plan,
    id,
    forecastId,
    revision,
    ...confirmed,
    lines,
    confirmedChannel:
      req.headers.get("X-DDC-Channel") === "mcp"
        ? "mcp"
        : req.headers.get("X-DDC-Channel") === "api"
          ? "api"
          : "web",
    requestedBy: row.updated_by,
    erpCustomer: verified.name,
    delivery: address.address,
  });
  const result = await db
    .prepare(
      "INSERT OR IGNORE INTO crm_so_requests(id,forecast_id,owner_id,requested_by,created_at,body) SELECT ?,?,?,?,?,? FROM crm_forecasts WHERE id=? AND revision=?" +
        extra
          .map(
            () =>
              " AND EXISTS(SELECT 1 FROM crm_forecasts WHERE id=? AND revision=?)",
          )
          .join("") +
        ` AND NOT EXISTS(SELECT 1 FROM crm_so_requests r WHERE r.status IN ${ACTIVE} AND ${touches(ids)})` +
        ` AND NOT EXISTS(SELECT 1 FROM crm_so_deleted WHERE forecast_id IN (${ids.map(() => "?").join(",")}))`,
    )
    .bind(
      id,
      forecastId,
      actor.id,
      actor.username,
      new Date().toISOString(),
      snapshot,
      forecastId,
      revision,
      ...extra.flatMap((e) => [e.forecastId, e.revision]),
      ...ids,
      ...ids,
      ...ids,
    )
    .run();
  return result.meta.changes
    ? jsonResponse(201, { id })
    : fail(409, "Pending confirmation or forecast changed");
}
