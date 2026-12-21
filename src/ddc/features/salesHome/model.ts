import type { RequestGroup, RequestStage } from "../workCenterItems";

/** Four request steps: Sales request, Actual confirm, Manager check, D365 SO. */
export type StepState = "done" | "current" | "todo";

/** Index of the step currently waiting, 4 when the SO is issued. */
const currentStep: Record<RequestStage, number> = {
  confirm: 1,
  returned: 1,
  pending: 2,
  sending: 3,
  verify: 3,
  issued: 4,
};

export function requestSteps(stage: RequestStage): StepState[] {
  const at = currentStep[stage];
  return [0, 1, 2, 3].map((i) =>
    i < at ? "done" : i === at ? "current" : "todo",
  );
}

export type HomeTask = {
  id: string;
  companyId: string | null;
  title: string;
  detail: string;
  due: string;
};

export type HomeRequest = {
  key: string;
  customer: string;
  summary: string;
  stage: RequestStage;
  reason: string;
  so: string;
  date: string;
};

export type SalesHomeData = {
  returned: HomeRequest[];
  todayTasks: HomeTask[];
  requests: HomeRequest[];
  issuedThisMonth: number;
};

type TaskRow = {
  id: unknown;
  company_id?: unknown;
  description?: string | null;
  due_date?: string | null;
};

const toRequest = (g: RequestGroup): HomeRequest => {
  const head = g.plans[0];
  const more = g.plans.length > 1 ? " +" + (g.plans.length - 1) : "";
  return {
    key: g.key,
    customer: head.data.customer,
    summary: head.data.description + more,
    stage: g.stage,
    reason: (g.stage === "returned" && g.request?.reason) || "",
    so: g.request?.erp_so ?? "",
    date: (g.request?.reviewed_at || g.request?.created_at || "").slice(0, 10),
  };
};

/**
 * Derives the Sales home view from real request groups and the caller's
 * open follow-ups (already filtered to the caller). Returned requests come
 * first; tasks due today (or overdue) follow.
 */
export function buildSalesHome(
  groups: RequestGroup[],
  tasks: TaskRow[],
  today: string,
  customer: (id: unknown) => string,
): SalesHomeData {
  const all = groups.map(toRequest);
  const order = (r: HomeRequest) => (r.stage === "issued" ? 1 : 0);
  const requests = [...all].sort(
    (a, b) => order(a) - order(b) || b.date.localeCompare(a.date),
  );
  const month = today.slice(0, 7);
  return {
    returned: all.filter((r) => r.stage === "returned"),
    todayTasks: tasks
      .filter((r) => !!r.due_date && r.due_date <= today)
      .map((r) => ({
        id: String(r.id),
        companyId: r.company_id == null ? null : String(r.company_id),
        title: customer(r.company_id),
        detail: r.description || "#" + String(r.id),
        due: r.due_date ?? "",
      }))
      .sort((a, b) => a.due.localeCompare(b.due)),
    requests,
    issuedThisMonth: all.filter(
      (r) => r.stage === "issued" && r.date.startsWith(month),
    ).length,
  };
}
