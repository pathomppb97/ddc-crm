import type { Plan } from "../../../domain/fulfillment";
import type { Queue, RequestRow } from "./types";

export type Stage =
  "awaiting" | "cocheck" | "opening" | "verify" | "issued" | "returned";

export type GroupLine = {
  plan: Plan;
  forecast: number;
  /** Confirmed quantity; undefined while no request covers the line. */
  actual?: number;
  reason?: string;
  so?: string;
};

export type RequestGroup = {
  key: string;
  plans: Plan[];
  lines: GroupLine[];
  /** Newest request covering this group, if any. */
  request?: RequestRow;
  stage: Stage;
  companyId: string;
  customer: string;
  requester: string;
  /** Customer requested date (YYYY-MM-DD) entered by Sales, if any. */
  requestedDate?: string;
  forecastTotal: number;
  actualTotal: number | null;
};

const ACTIVE = ["pending", "sending", "verify"];

/** Batch id shared by forecasts submitted together (C1); absent on legacy rows. */
export function batchOf(plan: Plan): string | undefined {
  const value = (plan.data as { batch?: unknown }).batch;
  return typeof value === "string" && value ? value : undefined;
}

export function requestForecastIds(r: RequestRow): string[] {
  const ids = [r.forecast_id];
  for (const l of r.body.lines ?? [])
    if (l.forecastId && !ids.includes(l.forecastId)) ids.push(l.forecastId);
  return ids;
}

export function stageOf(request?: RequestRow): Stage {
  if (!request) return "awaiting";
  switch (request.status) {
    case "pending":
      return "cocheck";
    case "sending":
      return "opening";
    case "verify":
      return "verify";
    case "issued":
      return "issued";
    case "rejected":
      return "returned";
    default:
      // Unknown statuses stay read-only rather than reopening the Actual form.
      return "verify";
  }
}

export const isActive = (r?: RequestRow) => !!r && ACTIVE.includes(r.status);

function lineOf(plan: Plan, request?: RequestRow): GroupLine {
  const base = { plan, forecast: plan.data.qty };
  if (!request) return base;
  const so = request.erp_so ?? undefined;
  const match = request.body.lines?.find((l) => l.forecastId === plan.id);
  if (match) return { ...base, actual: match.qty, reason: match.reason, so };
  if (!request.body.lines?.length && request.forecast_id === plan.id)
    return {
      ...base,
      actual: request.body.qty,
      reason: request.body.lineReason,
      so,
    };
  return base;
}

function makeGroup(
  key: string,
  plans: Plan[],
  request?: RequestRow,
): RequestGroup {
  const lines = plans.map((p) => lineOf(p, request));
  const first = plans[0];
  return {
    key,
    plans,
    lines,
    request,
    stage: stageOf(request),
    companyId: first.data.companyId,
    customer: first.data.customer,
    requester: first.requestedBy ?? "",
    requestedDate: plans.find((p) => p.data.requestedDate)?.data.requestedDate,
    forecastTotal: plans.reduce((s, p) => s + p.data.qty, 0),
    actualTotal: request
      ? lines.reduce((s, l) => s + (l.actual ?? 0), 0)
      : null,
  };
}

/**
 * One group per SO request: forecasts referenced by the newest request that
 * covers them, otherwise forecasts sharing a batch (or a lone forecast).
 */
export function buildGroups(plans: Plan[], requests: RequestRow[]) {
  const byId = new Map(plans.map((p) => [p.id, p]));
  const assigned = new Set<string>();
  const groups: RequestGroup[] = [];
  const keys = new Set<string>();
  const newest = [...requests].sort((a, b) =>
    b.created_at.localeCompare(a.created_at),
  );
  for (const r of newest) {
    const members = requestForecastIds(r)
      .filter((id) => !assigned.has(id))
      .map((id) => byId.get(id))
      .filter((p): p is Plan => !!p);
    if (!members.length) continue;
    members.forEach((p) => assigned.add(p.id));
    const primary = byId.get(r.forecast_id) ?? members[0];
    let key = batchOf(primary) ?? primary.id;
    if (keys.has(key)) key = r.id;
    keys.add(key);
    groups.push(makeGroup(key, members, r));
  }
  const rest = new Map<string, Plan[]>();
  for (const p of plans) {
    if (assigned.has(p.id)) continue;
    const key = batchOf(p) ?? p.id;
    rest.set(key, [...(rest.get(key) ?? []), p]);
  }
  for (const [batch, members] of rest) {
    const key = keys.has(batch) ? batch + ":open" : batch;
    keys.add(key);
    groups.push(makeGroup(key, members));
  }
  return groups;
}

export type Role = "admin" | "manager" | "seller" | "super";
export type QueueFilter = "all" | "mine" | "awaiting" | "cocheck";

export function queueFilter(value?: string | null): QueueFilter {
  return value === "mine" || value === "awaiting" || value === "cocheck"
    ? value
    : "all";
}

// A queue shows the full stage, including records requiring a different actor.
export function inQueue(group: RequestGroup, filter: QueueFilter) {
  switch (filter) {
    case "mine":
      return group.plans.some((p) => p.canEdit);
    case "awaiting":
      return group.stage === "awaiting" || group.stage === "returned";
    case "cocheck":
      return group.stage === "cocheck" || group.stage === "verify";
    case "all":
      return true;
  }
}

export function roleOf(queue?: Queue): Role {
  if (queue?.admin && queue.manager) return "super";
  if (queue?.admin) return "admin";
  if (queue?.manager) return "manager";
  return "seller";
}

/** True when the group's next step belongs to the user's role. */
export function isMine(group: RequestGroup, role: Role) {
  if (role === "seller") return inQueue(group, "mine");
  if (inQueue(group, "awaiting"))
    return (role === "admin" || role === "super") && !inQueue(group, "mine");
  if (!inQueue(group, "cocheck")) return false;
  if (role === "super")
    return group.request?.canReview === true && !inQueue(group, "mine");
  return role === "manager" && group.request?.canReview !== false;
}
