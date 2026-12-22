import { jsonResponse } from "./http.ts";
import {
  buildReport,
  FA_GROUPS,
  requestStatus,
  type FaGroup,
  type FaLine,
} from "../src/ddc/domain/forecastActual.ts";

type Account = { id: number; username: string; role_key: string };
type Access = (
  action: "read" | "create" | "update" | "approve",
  owner?: number | "all",
) => boolean;

/** Roles that review the whole team; everyone else sees their own forecasts. */
const TEAM_ROLES = ["sales_manager", "sales_admin", "super_admin"];
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const DEMO = "demo.";

type RequestRow = {
  id: string;
  status: string;
  created_at: string;
  requested_by: string;
  forecast_id: string;
  body: string;
};
type ForecastRow = {
  id: string;
  owner_id: number;
  /** Username of the forecast owner (the seller), when the account exists. */
  owner_name: string | null;
  updated_by: string;
  body: string;
};
type StoredLine = {
  forecastId?: unknown;
  item?: unknown;
  description?: unknown;
  unit?: unknown;
  forecast?: unknown;
  qty?: unknown;
  reason?: unknown;
};

const text = (value: unknown) =>
  typeof value === "string" ? value : value == null ? "" : String(value);
const num = (value: unknown) =>
  typeof value === "number" && Number.isFinite(value) ? value : null;
const parse = (body: string): Record<string, unknown> | null => {
  try {
    const value = JSON.parse(body);
    return value && typeof value === "object" && !Array.isArray(value)
      ? value
      : null;
  } catch {
    return null;
  }
};
const invalid = (message: string) =>
  jsonResponse(400, { code: "invalid_report", error: message });

/** Resolves the report scope from the CRM role and the sales_orders grants. */
export function reportScope(account: Account, can: Access) {
  if (TEAM_ROLES.includes(account.role_key) && can("read", "all")) return "all";
  return can("read", account.id) ? "own" : null;
}

/** Turns stored requests into one line per forecast, joined to its forecast. */
export function linesOf(
  requests: RequestRow[],
  forecasts: Map<string, ForecastRow>,
): FaLine[] {
  const lines: FaLine[] = [];
  for (const row of requests) {
    const status = requestStatus(row.status);
    if (!status) continue;
    const body = parse(row.body);
    // An unreadable body carries no lines; never count it as Actual 0.
    if (!body) continue;
    const stored: StoredLine[] =
      Array.isArray(body.lines) && body.lines.length
        ? (body.lines as StoredLine[])
        : [
            {
              forecastId: row.forecast_id,
              item: body.item,
              description: body.description,
              unit: body.unit,
              qty: body.qty,
              reason: body.lineReason,
            },
          ];
    stored.forEach((line, index) => {
      const forecastId = text(line.forecastId) || null;
      const source = forecasts.get(forecastId ?? row.forecast_id);
      const plan = (source && parse(source.body)) || {};
      // The seller is the forecast owner; updated_by may be a manager's edit.
      const seller =
        source?.owner_name || source?.updated_by || text(body.requestedBy);
      lines.push({
        requestId: row.id,
        lineNo: index + 1,
        forecastId,
        status,
        createdAt: row.created_at,
        receiptDate: text(body.receiptDate),
        item: text(line.item) || text(plan.item),
        description: text(line.description) || text(plan.description),
        unit: text(line.unit) || text(plan.unit),
        companyId: text(plan.companyId) || text(body.companyId),
        customer:
          text(plan.customer) || text(body.customer) || text(body.erpCustomer),
        sellerId: source?.owner_id ?? null,
        seller,
        forecast: num(line.forecast) ?? num(plan.qty),
        actual: num(line.qty) ?? 0,
        reason: text(line.reason),
        environment: body.environment === "production" ? "production" : "test",
        demo:
          seller.startsWith(DEMO) ||
          text(source?.updated_by).startsWith(DEMO) ||
          text(row.requested_by).startsWith(DEMO),
      });
    });
  }
  return lines;
}

/** GET /api/crm/fulfillment/forecast-actual — read-only aggregation. */
export async function handleForecastActual(
  request: Request,
  url: URL,
  db: D1Database,
  account: Account,
  can: Access,
): Promise<Response> {
  if (request.method !== "GET")
    return jsonResponse(405, { code: "method", error: "GET required" });
  const scope = reportScope(account, can);
  if (!scope)
    return jsonResponse(403, {
      code: "forbidden",
      error: "Your CRM role does not allow this action.",
    });
  const params = url.searchParams;
  const group = (params.get("group") || "item") as FaGroup;
  if (!FA_GROUPS.includes(group)) return invalid("Unknown group.");
  const company = params.get("company")?.trim() || null;
  if (company && company.length > 160) return invalid("Invalid customer.");
  const from = params.get("from") || null;
  const to = params.get("to") || null;
  if ((from && !DATE.test(from)) || (to && !DATE.test(to)))
    return invalid("Dates must be YYYY-MM-DD.");

  const all = scope === "all";
  const { results: requests } = await db
    .prepare(
      `SELECT r.id,r.status,r.created_at,r.requested_by,r.forecast_id,r.body
       FROM crm_so_requests r JOIN crm_forecasts f ON f.id=r.forecast_id
       WHERE (?1=1 OR f.owner_id=?2)
         AND NOT EXISTS(SELECT 1 FROM crm_so_deleted d WHERE d.forecast_id=r.forecast_id)
       ORDER BY r.created_at`,
    )
    .bind(Number(all), account.id)
    .all<RequestRow>();
  const { results: plans } = await db
    .prepare(
      `SELECT f.id,f.owner_id,a.username AS owner_name,f.updated_by,f.body
       FROM crm_forecasts f LEFT JOIN crm_accounts a ON a.id=f.owner_id
       WHERE (?1=1 OR f.owner_id=?2)
         AND NOT EXISTS(SELECT 1 FROM crm_so_deleted d WHERE d.forecast_id=f.id)
         AND f.id IN (
         SELECT r.forecast_id FROM crm_so_requests r
         UNION SELECT json_extract(l.value,'$.forecastId')
         FROM crm_so_requests r, json_each(
           CASE WHEN json_valid(r.body) THEN r.body ELSE '{}' END,'$.lines') l)`,
    )
    .bind(Number(all), account.id)
    .all<ForecastRow>();
  const forecasts = new Map(plans.map((p) => [p.id, p]));
  const viewerDemo = account.username.startsWith(DEMO);
  const lines = linesOf(requests, forecasts).filter(
    (line) =>
      (viewerDemo || !line.demo) &&
      // Own scope: every line must belong to a forecast of this seller.
      (all || line.sellerId === account.id),
  );
  return jsonResponse(
    200,
    buildReport(lines, {
      group,
      scope,
      company,
      from,
      to,
      generatedAt: new Date().toISOString(),
    }),
  );
}
