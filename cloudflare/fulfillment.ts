import type { TestConfig } from "./soRequests.ts";
import { mayRead, subjectFor } from "./workspacePolicy.ts";
import { validateConversion } from "../src/ddc/domain/quoteBalance.ts";
import type { Row } from "../src/ddc/domain/followUp.ts";
import {
  forecastSchema,
  hasSubmittedPr,
  parseFulfillmentOrder,
  prBasisChanged,
  validatePrTransition,
  type FulfillmentOrder,
} from "../src/ddc/domain/fulfillment.ts";
import { jsonResponse, readJsonObject, SECURITY_HEADERS } from "./http.ts";

type Account = { id: number; username: string; role_key: string };
type Action = "read" | "create" | "update" | "approve";
type Grant = { action: Action; scope: "all" | "own" };
type OrderRow = {
  id: string;
  owner_id: number;
  revision: number;
  body: string;
  submitted_by: number | null;
  updated_at: string;
  updated_by: string;
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const LIST_SIZE = 80;
const HISTORY_SIZE = 30;
const error = (status: number, code: string, message: string) =>
  jsonResponse(status, { code, error: message });
const forbidden = () =>
  error(403, "forbidden", "Your CRM role does not allow this action.");
const stale = () =>
  error(
    409,
    "revision_conflict",
    "This order has changed. Reload before editing.",
  );
const invalid = (message: string) => error(400, "invalid_fulfillment", message);

async function loadAccess(db: D1Database, account: Account) {
  if (
    account.role_key === "sales_admin" ||
    account.role_key === "sales_engineer"
  )
    return (action: Action, owner?: number | "all") =>
      action === "read" ||
      (account.role_key === "sales_engineer" &&
        (action === "create" || action === "update") &&
        owner === account.id);
  const grants =
    account.role_key === "super_admin"
      ? []
      : (
          await db
            .prepare(
              `SELECT json_extract(p.value, '$.action') AS action, json_extract(p.value, '$.scope') AS scope
     FROM crm_collections c, json_each(c.body) p
     WHERE c.name = 'role_permissions' AND json_extract(p.value, '$.role_key') = ?
       AND json_extract(p.value, '$.resource') = 'sales_orders'`,
            )
            .bind(account.role_key)
            .all<Grant>()
        ).results;
  return (action: Action, owner?: number | "all") =>
    account.role_key === "super_admin" ||
    grants.some(
      (g) =>
        g.action === action &&
        (g.scope === "all" ||
          (g.scope === "own" && (owner === undefined || owner === account.id))),
    );
}

type Access = Awaited<ReturnType<typeof loadAccess>>;

function view(row: OrderRow, account: Account, can: Access) {
  const data = JSON.parse(row.body) as FulfillmentOrder;
  return {
    id: row.id,
    ownerId: row.owner_id,
    revision: row.revision,
    updatedAt: row.updated_at,
    updatedBy: row.updated_by,
    submittedBy: row.submitted_by,
    data,
    canEdit: can("update", row.owner_id),
    canApprove:
      data.prStatus === "submitted" &&
      row.submitted_by !== null &&
      row.submitted_by !== account.id &&
      can("approve", row.owner_id),
  };
}

async function listOrders(
  db: D1Database,
  url: URL,
  account: Account,
  can: Access,
) {
  const after = url.searchParams.get("after") ?? "";
  if (after && !UUID.test(after)) return invalid("Invalid page cursor.");
  const allOwners = can("read", "all");
  const { results } = await db
    .prepare(
      "SELECT * FROM crm_fulfillment_orders WHERE id > ? AND (? = 1 OR owner_id = ?) ORDER BY id LIMIT ?",
    )
    .bind(after, allOwners ? 1 : 0, account.id, LIST_SIZE + 1)
    .all<OrderRow>();
  const rows = results.slice(0, LIST_SIZE);
  return jsonResponse(200, {
    records: rows.map((row) => view(row, account, can)),
    testOrders: after
      ? []
      : (
          await db
            .prepare(
              `SELECT t.so,t.reference,t.checked_at AS checkedAt,t.evidence,r.forecast_id AS forecastId,
      json_extract(f.body,'$.companyId') AS companyId,json_extract(f.body,'$.customer') AS customer,
      json_extract(f.body,'$.qty') AS forecast,f.updated_by AS seller,r.requested_by AS salesAdmin,r.reviewed_by AS manager,
      r.created_at AS confirmedAt,r.reviewed_at AS approvedAt
      FROM crm_test_so_trace t LEFT JOIN crm_so_requests r ON r.id=t.request_id
      LEFT JOIN crm_forecasts f ON f.id=r.forecast_id
      WHERE ?=1 OR f.owner_id=? ORDER BY t.checked_at DESC,t.so DESC`,
            )
            .bind(Number(allOwners), account.id)
            .all<{ evidence: string }>()
        ).results.map(({ evidence, ...r }) => ({
          ...r,
          ...JSON.parse(evidence),
        })),
    actorId: account.id,
    permissions: {
      create: can("create", account.id),
      requestOnly: ["sales_rep", "sales_engineer"].includes(account.role_key),
    },
    nextAfter: results.length > LIST_SIZE ? rows[rows.length - 1].id : null,
  });
}

async function history(db: D1Database, url: URL, row: OrderRow) {
  const before = Number(url.searchParams.get("before") ?? row.revision + 1);
  if (!Number.isSafeInteger(before) || before < 1)
    return invalid("Invalid history cursor.");
  const { results } = await db
    .prepare(
      `SELECT revision, action, actor_username AS actor, created_at AS at, reason, body
     FROM crm_fulfillment_history WHERE order_id = ? AND revision < ? ORDER BY revision DESC LIMIT ?`,
    )
    .bind(row.id, before, HISTORY_SIZE + 1)
    .all<{
      revision: number;
      action: string;
      actor: string;
      at: string;
      reason: string | null;
      body: string;
    }>();
  const events = results
    .slice(0, HISTORY_SIZE)
    .map(({ body, ...event }) => ({ ...event, data: JSON.parse(body) }));
  return jsonResponse(200, {
    events,
    nextBefore:
      results.length > HISTORY_SIZE ? events[events.length - 1].revision : null,
  });
}

function checkChange(old: FulfillmentOrder, next: FulfillmentOrder) {
  const from = old.prStatus;
  const to = next.prStatus;
  if (to !== from && (to === "approved" || to === "rejected")) {
    return forbidden();
  }
  if (!validatePrTransition(from, to))
    return invalid("Invalid PR status transition.");
  const locked = hasSubmittedPr(from) && to !== "draft";
  if (locked && prBasisChanged(old, next))
    return invalid("The submitted PR scope is locked.");
  if (
    (from === "ordered" || from === "received") &&
    next.poNumber !== old.poNumber
  ) {
    return invalid("The linked purchase order is locked after ordering.");
  }
  return null;
}

async function save(
  db: D1Database,
  account: Account,
  can: Access,
  id: string,
  previous: OrderRow | null,
  data: FulfillmentOrder,
  action: string,
  reason: string | null,
) {
  const before = previous
    ? (JSON.parse(previous.body) as FulfillmentOrder)
    : null;
  const orderKey = data.orderNo.normalize("NFKC").trim().toUpperCase();
  const mutationId = crypto.randomUUID();
  let conversionCount = -1;
  let sourceRevision = "";
  if (!previous && data.quotation) {
    const subject = subjectFor(account);
    if (
      !["quotations", "quotation_items", "products"].every((name) =>
        mayRead(subject, name),
      )
    )
      return forbidden();
    const [sources, converted, revision] = await db.batch<
      Record<string, unknown>
    >([
      db.prepare(
        "SELECT name,body FROM crm_collections WHERE name IN ('quotations','quotation_items','products')",
      ),
      db
        .prepare(
          "SELECT body FROM crm_fulfillment_orders WHERE json_extract(body,'$.quotation.id')=?",
        )
        .bind(data.quotation.id),
      db.prepare("SELECT value FROM crm_meta WHERE key='revision'"),
    ]);
    const tables = new Map(
      sources.results.map((r) => [
        String(r.name),
        JSON.parse(String(r.body)) as Row[],
      ]),
    );
    conversionCount = converted.results.length;
    sourceRevision = String(revision.results[0]?.value);
    try {
      validateConversion(
        data,
        tables.get("quotations") ?? [],
        tables.get("quotation_items") ?? [],
        tables.get("products") ?? [],
        converted.results.map((r) => JSON.parse(String(r.body))),
      );
    } catch (cause) {
      return invalid(
        cause instanceof Error ? cause.message : "Invalid quotation",
      );
    }
  }
  let submittedBy = previous?.submitted_by ?? null;
  if (data.prStatus === "submitted" && before?.prStatus !== "submitted")
    submittedBy = account.id;
  if (!hasSubmittedPr(data.prStatus)) submittedBy = null;
  const row: OrderRow = {
    id,
    owner_id: previous?.owner_id ?? account.id,
    revision: (previous?.revision ?? 0) + 1,
    body: JSON.stringify(data),
    submitted_by: submittedBy,
    updated_at: new Date().toISOString(),
    updated_by: account.username,
  };
  const mutation = previous
    ? db
        .prepare(
          `UPDATE OR IGNORE crm_fulfillment_orders
        SET order_no_key=?,revision=?,body=?,submitted_by=?,updated_at=?,updated_by=?,mutation_id=?
        WHERE id=? AND revision=?`,
        )
        .bind(
          orderKey,
          row.revision,
          row.body,
          submittedBy,
          row.updated_at,
          row.updated_by,
          mutationId,
          id,
          previous.revision,
        )
    : db
        .prepare(
          `INSERT INTO crm_fulfillment_orders
        (id,order_no_key,owner_id,revision,body,submitted_by,updated_at,updated_by,mutation_id)
        SELECT ?,?,?,?,?,?,?,?,? WHERE (? IS NULL OR EXISTS (SELECT 1 FROM crm_forecasts WHERE id=? AND revision=? AND NOT EXISTS (SELECT 1 FROM crm_so_deleted d WHERE d.forecast_id=crm_forecasts.id))) AND (?=-1 OR (
          (SELECT value FROM crm_meta WHERE key='revision')=? AND
          (SELECT count(*) FROM crm_fulfillment_orders WHERE json_extract(body,'$.quotation.id')=?)=?
        )) ON CONFLICT DO NOTHING`,
        )
        .bind(
          id,
          orderKey,
          row.owner_id,
          row.revision,
          row.body,
          submittedBy,
          row.updated_at,
          row.updated_by,
          mutationId,
          data.forecastId ?? null,
          data.forecastId ?? null,
          data.forecastRevision ?? null,
          conversionCount,
          sourceRevision,
          data.quotation?.id ?? null,
          conversionCount,
        );
  // Both logs are conditional on this request winning the revision check. D1 rolls
  // back the complete batch if either insert fails.
  const [write] = await db.batch([
    mutation,
    db
      .prepare(
        `INSERT INTO crm_fulfillment_history
      (order_id,revision,action,actor_id,actor_username,reason,body,created_at)
      SELECT id,revision,?,?,updated_by,?,body,updated_at FROM crm_fulfillment_orders
      WHERE id=? AND mutation_id=?`,
      )
      .bind(action, account.id, reason, id, mutationId),
    db
      .prepare(
        `INSERT INTO crm_audit_logs
      (actor_id,actor_username,actor_role,action,target,revision,detail_json,created_at)
      SELECT ?,updated_by,?,?,?,revision,?,updated_at FROM crm_fulfillment_orders
      WHERE id=? AND mutation_id=?`,
      )
      .bind(
        String(1_000_000 + account.id),
        account.role_key,
        action,
        "fulfillment/" + id,
        JSON.stringify({ channel: "web", request_id: mutationId }),
        id,
        mutationId,
      ),
  ]);
  if (write.meta.changes === 0) {
    const duplicate = await db
      .prepare(
        "SELECT 1 FROM crm_fulfillment_orders WHERE order_no_key=? AND id<>?",
      )
      .bind(orderKey, id)
      .first();
    return duplicate
      ? error(
          409,
          "duplicate_order",
          "This order number is already registered.",
        )
      : stale();
  }
  return jsonResponse(previous ? 200 : 201, {
    record: view(row, account, can),
  });
}

export async function handleFulfillmentApi(
  request: Request,
  url: URL,
  db: D1Database,
  account: Account | null,
  sandboxToken?: string,
  testConfig?: TestConfig,
): Promise<Response> {
  const permissionProbe =
    url.pathname === "/api/crm/fulfillment" && request.method === "HEAD";
  if (!account)
    return permissionProbe
      ? new Response(null, { status: 401, headers: SECURITY_HEADERS })
      : error(401, "crm_auth_required", "Sign in to CRM.");
  const can = await loadAccess(db, account);
  if (permissionProbe)
    return new Response(null, {
      status: can("read") ? 200 : 403,
      headers: SECURITY_HEADERS,
    });
  if (!can("read")) return forbidden();
  const segments = url.pathname.split("/").slice(4);
  const [id, operation] = segments;
  if (
    id === "erp-orders" &&
    segments.length === 1 &&
    request.method === "GET"
  ) {
    if (
      !can("read", "all") ||
      ![
        "sales_manager",
        "sales_rep",
        "sales_engineer",
        "sales_admin",
        "super_admin",
        "system_admin",
      ].includes(account.role_key)
    )
      return forbidden();
    const { listMirrored } = await import("./salesOrderMirror.ts");
    const { isFieldSales, salesAccounts } = await import("./salesScope.ts");
    const customer = url.searchParams.get("companyId");
    const allowed = isFieldSales(account.role_key)
      ? new Map(
          [...(await salesAccounts(db, account.id))].filter(
            ([, ids]) => customer === null || ids.has(customer),
          ),
        )
      : null;
    // A Super Admin can open linked customers without narrowing the register.
    const links =
      account.role_key === "super_admin"
        ? await salesAccounts(db, "all")
        : allowed;
    return listMirrored(db, url, allowed, links);
  }
  if (id === "forecast-actual" && segments.length === 1) {
    const { handleForecastActual } = await import("./forecastActual.ts");
    return handleForecastActual(request, url, db, account, can);
  }
  if (id === "so-requests" && segments.length === 1) {
    const { handleRequests } = await import("./soRequests.ts");
    return handleRequests(request, db, account, can, testConfig);
  }
  if (id === "forecasts" && segments.length === 1) {
    if (request.method === "GET") {
      const { results } = await db
        .prepare(
          "SELECT f.*,o.channel,o.created_at FROM crm_forecasts f LEFT JOIN crm_so_origins o ON o.forecast_id=f.id WHERE (?=1 OR f.owner_id=?) AND NOT EXISTS(SELECT 1 FROM crm_so_deleted d WHERE d.forecast_id=f.id) ORDER BY f.updated_at DESC",
        )
        .bind(Number(can("read", "all")), account.id)
        .all<OrderRow>();
      return jsonResponse(200, {
        plans: results.map((r) => ({
          id: r.id,
          revision: r.revision,
          data: JSON.parse(r.body),
          requestedBy: r.updated_by,
          channel: (r as OrderRow & { channel?: string }).channel ?? "legacy",
          createdAt: (r as OrderRow & { created_at?: string }).created_at,
          canEdit:
            account.id === r.owner_id &&
            (account.role_key === "sales_admin" || can("update", r.owner_id)),
        })),
      });
    }
    if (request.method !== "POST") return invalid("Unsupported method");
    const body = await readJsonObject(request, 8192);
    if (body instanceof Response) return body;
    const parsed = forecastSchema.safeParse(body.data);
    if (!parsed.success || typeof body.id !== "string" || !UUID.test(body.id))
      return invalid("Check forecast fields and quantity.");
    const plan = parsed.data;
    const old = await db
      .prepare("SELECT * FROM crm_forecasts WHERE id=?")
      .bind(body.id)
      .first<OrderRow>();
    // Sales Admin may key in a forecast on behalf of a customer (e.g. a LINE order).
    const adminOwn =
      account.role_key === "sales_admin" &&
      (old?.owner_id ?? account.id) === account.id;
    if (
      !(
        adminOwn || can(old ? "update" : "create", old?.owner_id ?? account.id)
      ) ||
      !can("read", old?.owner_id ?? account.id)
    )
      return forbidden();
    if (old && old.owner_id !== account.id) return forbidden();
    if ((old?.revision ?? 0) !== body.expectedRevision) return stale();
    if (
      plan.companyId &&
      !(await db
        .prepare(
          "SELECT 1 FROM crm_collections c,json_each(c.body) j WHERE c.name='companies' AND CAST(json_extract(j.value,'$.id') AS TEXT)=?",
        )
        .bind(plan.companyId)
        .first())
    )
      return invalid("Unknown customer");
    const args = [
      JSON.stringify(plan),
      account.username,
      new Date().toISOString(),
      body.id,
    ];
    const result = old
      ? await db
          .prepare(
            "UPDATE crm_forecasts SET body=?, updated_by=?,updated_at=?,revision=revision+1 WHERE id=? AND revision=? AND NOT EXISTS (SELECT 1 FROM crm_so_requests WHERE forecast_id=?4 AND status!='rejected') AND NOT EXISTS (SELECT 1 FROM crm_so_requests r, json_each(r.body,'$.lines') l WHERE r.status!='rejected' AND json_extract(l.value,'$.forecastId')=?4) AND NOT EXISTS (SELECT 1 FROM crm_fulfillment_orders WHERE json_extract(body,'$.forecastId')=?) AND NOT EXISTS (SELECT 1 FROM crm_so_deleted WHERE forecast_id=?4)",
          )
          .bind(...args, old.revision, body.id)
          .run()
      : (
          await db.batch([
            db
              .prepare(
                "INSERT OR IGNORE INTO crm_forecasts(body,updated_by,updated_at,id,owner_id,revision) VALUES(?,?,?,?,?,1)",
              )
              .bind(...args, account.id),
            db
              .prepare(
                "INSERT INTO crm_so_origins(forecast_id,channel,created_at,actor) SELECT ?,?,?,? WHERE changes()=1",
              )
              .bind(
                body.id,
                request.headers.get("X-DDC-Channel") === "mcp"
                  ? "mcp"
                  : request.headers.get("X-DDC-Channel") === "api"
                    ? "api"
                    : "web",
                args[2],
                account.username,
              ),
          ])
        )[0];
    return result.meta.changes
      ? jsonResponse(200, { saved: true })
      : error(
          409,
          "forecast_locked",
          "Forecast changed or already linked to an SO.",
        );
  }
  if (segments.length > 2 || (id !== undefined && !UUID.test(id))) {
    return error(404, "not_found", "Order not found.");
  }
  if (!id && request.method === "GET") return listOrders(db, url, account, can);
  const previous = id
    ? await db
        .prepare("SELECT * FROM crm_fulfillment_orders WHERE id=?")
        .bind(id)
        .first<OrderRow>()
    : null;
  if (id && (!previous || !can("read", previous.owner_id))) {
    return error(404, "not_found", "Order not found.");
  }
  if (previous && operation === "erp-test" && request.method === "POST") {
    if (!sandboxToken || account.role_key !== "super_admin") return forbidden();
    const { submitTestOrder } = await import("./testSalesOrder.ts");
    return submitTestOrder(db, previous, sandboxToken);
  }
  if (previous && operation === "history" && request.method === "GET")
    return history(db, url, previous);
  if (previous && !operation && request.method === "GET") {
    return jsonResponse(200, { record: view(previous, account, can) });
  }
  const decision =
    previous && operation === "decision" && request.method === "POST";
  const edit = previous && operation === undefined && request.method === "PUT";
  const create = !id && request.method === "POST";
  if (!decision && !edit && !create)
    return error(405, "method_not_allowed", "Unsupported operation.");
  if (
    !can(
      decision ? "approve" : edit ? "update" : "create",
      previous?.owner_id ?? account.id,
    )
  )
    return forbidden();
  const body = await readJsonObject(request, 192 * 1024);
  if (body instanceof Response) return body;
  if (previous && previous.revision !== body.expectedRevision) return stale();
  if (decision && previous) {
    if (!view(previous, account, can).canApprove) return forbidden();
    if (body.decision !== "approved" && body.decision !== "rejected")
      return invalid("Invalid PR decision.");
    const reason = typeof body.reason === "string" ? body.reason.trim() : "";
    if (reason.length > 2000 || (body.decision === "rejected" && !reason))
      return invalid("Provide a decision reason (maximum 2,000 characters).");
    const data = JSON.parse(previous.body) as FulfillmentOrder;
    return save(
      db,
      account,
      can,
      previous.id,
      previous,
      { ...data, prStatus: body.decision },
      "pr_" + body.decision,
      reason || null,
    );
  }
  const recordId = id ?? body.id;
  if (typeof recordId !== "string" || !UUID.test(recordId))
    return invalid("Provide a valid order identifier.");
  let data: FulfillmentOrder;
  try {
    data = parseFulfillmentOrder(body.data);
  } catch (cause) {
    return invalid(
      cause instanceof Error ? cause.message : "Invalid order details.",
    );
  }
  const before = previous
    ? (JSON.parse(previous.body) as FulfillmentOrder)
    : null;
  if (before && before.forecastId !== data.forecastId)
    return invalid("Forecast link is locked.");
  if (!previous && data.forecastId && !sandboxToken) return forbidden();
  if (data.forecastId) {
    const row = await db
      .prepare("SELECT * FROM crm_forecasts WHERE id=?")
      .bind(data.forecastId)
      .first<OrderRow>();
    if (!row || !can("read", row.owner_id)) return forbidden();
    if (!previous && data.forecastRevision !== row.revision)
      return error(
        409,
        "forecast_changed",
        "Reload the forecast before conversion.",
      );
    const p = forecastSchema.parse(JSON.parse(row.body));
    if (
      !p.item ||
      !p.companyId ||
      p.companyId !== data.companyId ||
      data.lines.some((l) => l.partNumber !== p.item || l.unit !== p.unit) ||
      data.customerOrder?.salesOrderNo !== data.orderNo
    )
      return invalid(
        "Use the same SO number, customer, item and unit as the conversion.",
      );
  }
  if (before) {
    if (
      JSON.stringify(before.quotation) !== JSON.stringify(data.quotation) ||
      (before.quotation &&
        (before.companyId !== data.companyId ||
          before.orderNo !== data.orderNo ||
          before.lines.length !== data.lines.length ||
          before.lines.some((line, i) => {
            const updated = data.lines[i];
            return (
              line.id !== updated.id ||
              line.orderedQty !== updated.orderedQty ||
              line.unit !== updated.unit ||
              line.partNumber !== updated.partNumber
            );
          })))
    )
      return invalid("Source quotation and ordered lines are locked.");
    if (before.review && !data.review) data.review = before.review;
    // Clients opened before the upgrade can still save a stock or shipment edit.
    if (before.customerOrder && !data.customerOrder) {
      data.customerOrder = before.customerOrder;
    }
    const failure = checkChange(before, data);
    if (failure) return failure;
  } else if (hasSubmittedPr(data.prStatus)) {
    return invalid("Create the order before submitting a PR.");
  }
  if (data.review && data.review.owner !== before?.review?.owner) {
    const active = await db
      .prepare("SELECT 1 FROM crm_accounts WHERE disabled=0 AND username=?")
      .bind(data.review.owner)
      .first();
    if (!active) return invalid("Choose an active follow-up owner.");
  }
  if (before?.companyId !== data.companyId) {
    const customer = await db
      .prepare(
        `SELECT 1 FROM crm_collections c, json_each(c.body) company
      WHERE c.name='companies' AND CAST(json_extract(company.value,'$.id') AS TEXT)=? LIMIT 1`,
      )
      .bind(data.companyId)
      .first();
    if (!customer) return invalid("Choose an existing CRM customer.");
  }
  const action = !previous
    ? "order_created"
    : before?.prStatus !== data.prStatus
      ? "pr_" + data.prStatus
      : "order_updated";
  return save(db, account, can, recordId, previous, data, action, null);
}
