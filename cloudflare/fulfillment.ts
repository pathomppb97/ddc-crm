import {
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
    actorId: account.id,
    permissions: { create: can("create", account.id) },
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
        VALUES (?,?,?,?,?,?,?,?,?) ON CONFLICT DO NOTHING`,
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
  if (before) {
    // Clients opened before the upgrade can still save a stock or shipment edit.
    if (before.customerOrder && !data.customerOrder) {
      data.customerOrder = before.customerOrder;
    }
    const failure = checkChange(before, data);
    if (failure) return failure;
  } else if (hasSubmittedPr(data.prStatus)) {
    return invalid("Create the order before submitting a PR.");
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
