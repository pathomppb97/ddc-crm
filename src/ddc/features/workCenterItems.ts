import type { Plan } from "../domain/fulfillment";
import type { Queue } from "./fulfillment/ForecastPanel";

type Request = Queue["requests"][number];
export type RequestStage =
  "confirm" | "pending" | "sending" | "verify" | "issued" | "returned";
export type RequestGroup = {
  key: string;
  plans: Plan[];
  request?: Request;
  stage: RequestStage;
};

/** Thai / English stage labels shared with the fulfillment page (contract C4). */
export const stageLabels: Record<RequestStage, [string, string]> = {
  confirm: ["รอ Sales Admin ยืนยัน (Actual)", "Awaiting Actual"],
  pending: ["รอ Sales Manager ตรวจร่วม", "Awaiting co-check"],
  sending: ["กำลังเปิด SO ใน D365", "Opening SO"],
  verify: ["ต้องตรวจผล ERP", "ERP check needed"],
  issued: ["ออก SO แล้ว", "SO issued"],
  returned: ["ส่งกลับ Sales Admin", "Returned"],
};

const batchOf = (p: Plan) => (p.data as { batch?: string }).batch;
const touches = (r: Request, id: string) =>
  r.forecast_id === id || !!r.body.lines?.some((l) => l.forecastId === id);
const activeStage = (status: string): RequestStage =>
  status === "pending" || status === "sending" || status === "issued"
    ? status
    : "verify";

/**
 * Groups forecasts into SO request groups. A forecast covered by a
 * non-rejected request (as forecast_id or in body.lines) belongs to that
 * request's group; others group by batch ?? forecast id. Requests are
 * expected newest first, so the first touching request is the latest one.
 */
export function requestGroups(plans: Plan[], queue: Queue): RequestGroup[] {
  const groups = new Map<string, RequestGroup>();
  const byId = new Map(plans.map((p) => [p.id, p]));
  for (const p of plans) {
    const latest = queue.requests.find((r) => touches(r, p.id));
    if (latest && latest.status !== "rejected") {
      const head = byId.get(latest.forecast_id);
      const key = (head && batchOf(head)) ?? latest.forecast_id;
      const g = groups.get(key) ?? {
        key,
        plans: [],
        request: latest,
        stage: activeStage(latest.status),
      };
      g.plans.push(p);
      groups.set(key, g);
      continue;
    }
    const key = batchOf(p) ?? p.id;
    const g = groups.get(key) ?? { key, plans: [], stage: "confirm" };
    g.plans.push(p);
    if (latest) {
      g.stage = "returned";
      g.request ??= latest;
    }
    groups.set(key, g);
  }
  return [...groups.values()];
}

const devCode = /^\s*\[[A-Z0-9]+(?:-[A-Z0-9]+)*\]/i;
/** True for customer follow-ups; internal development items are excluded. */
export function isCustomerFollowUp(r: {
  company_id?: unknown;
  title?: unknown;
  description?: unknown;
}) {
  if (r.company_id == null || r.company_id === "") return false;
  return ![r.title, r.description].some(
    (v) => typeof v === "string" && devCode.test(v),
  );
}
