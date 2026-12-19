import { bangkokToday } from "./bangkokDay.ts";

export type Row = { id: string | number; [key: string]: unknown };
// Match only the reviewed import identities and original dates.
const closedSamples = new Set(
  [
    [1, 1, 1, "Nov/24/25", "Jan/26"],
    [2, 8, 8, "Nov/17/25", "Nov/17/25"],
    [3, 10, 10, "Jan/15/26", "46048"],
    [4, 11, 11, "Jan/16/26", "Jan/26"],
    [5, 12, 12, "Jan/16/26", "Jan/26"],
    [6, 16, 16, "Jan/14/26", null],
    [7, 17, 17, "Feb/11/26", "Feb/26"],
    [8, 18, 18, "Feb/21/26", "Feb/26"],
    [9, 19, 19, "Jan/17/26", "Jan/26"],
    [10, 21, 21, "Jan/26\nJan/20/26", "Jan/26\nJan/26"],
    [11, 22, 22, "Nov/24/25\nJan/12/26", "Jan/26\nJan/26"],
    [12, 29, 29, "Dec/12/25\nJan/16-26", "Jan/26\nJan/26"],
    [13, 30, 30, "Dec/12/25", "Jan/26"],
    [14, 39, 39, "Jan/22/26", "Jan/26"],
    [15, 40, 40, "Jan/23/26", "Jan/26"],
    [16, 43, 43, "Dec/10/25", "Jan/26"],
    [17, 46, 46, "Dec/01/25", "Jan/26"],
    [18, 48, 48, "Dec/10/25", "Jan/26"],
    [19, 60, 60, "Mar/10/26", "Mar/26"],
    [20, 63, 63, "Dec/05/25", "Dec/25"],
    [21, 64, 64, "Feb/21/26", "Feb/26"],
    [22, 66, 66, "Dec/18/25", "Jan/26"],
    [23, 67, 67, "Dec/13/25", "Jan/26"],
    [24, 73, 73, "Dec/13/25", "Jan/26"],
    [25, 77, 77, "Dec/18/25", "Jan/26"],
    [26, 85, 85, "Mar/21/26", "Mar/26"],
    [27, 86, 86, "Mar/21/26", "Mar/26"],
    [28, 88, 88, "Dec/03/25", "Jan/26"],
    [29, 90, 90, "Oct/07/26", null],
    [30, 96, 96, "Dec/02/25", "Dec/25"],
    [31, 99, 99, "Mar/13/26", "Mar/26"],
    [32, 101, 101, "Dec/02/25", "Jan/26"],
    [33, 104, 104, "Jan/20/26", "Jan/26"],
    [34, 106, 106, "Dec//01/25", "Dec/25"],
    [35, 107, 107, "Dec/01/25", "Dec/25"],
    [36, 108, 108, "Dec/02/25", "Jan/26"],
    [37, 112, 112, "Dec/09/25", "Jan/26"],
    [38, 116, 116, "Dec/03/25", "Jan/26"],
    [39, 118, 118, "Dec/04/25", "Dec/25"],
  ].map((row) => JSON.stringify(row)),
);
export function closedSample(row: Row) {
  return closedSamples.has(
    JSON.stringify([
      Number(row.id),
      Number(row.source_id),
      Number(row.company_id),
      row.sample_date_raw,
      row.testing_date_raw,
    ]),
  );
}
export const isOpen = (r: Row) =>
  r.status === "open" || r.status === "in_progress";
export function taskKind(r: Row) {
  const description = String(r.description ?? "");
  if (/^\[AG27-C\d+\]/.test(description)) return "plan";
  if (
    /^\[AG27-A\d+\]/.test(description) ||
    r.company_id == null ||
    !String(r.company_id).trim()
  )
    return "internal";
  return "customer";
}
export function validDay(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value))
    return false;
  const ms = Date.parse(value + "T00:00:00Z");
  return (
    Number.isFinite(ms) && new Date(ms).toISOString().slice(0, 10) === value
  );
}
export function overdueTasks<T extends Row>(
  rows: T[],
  owner?: string | number,
  today = bangkokToday(),
) {
  return rows.filter(
    (r) =>
      isOpen(r) &&
      validDay(r.due_date) &&
      r.due_date < today &&
      (owner == null || String(r.sales_id) === String(owner)),
  );
}
export type Decision = "follow" | "pause" | "close";
export type Trial = "pending" | "testing" | "passed" | "failed" | "not_tested";
export type TrialReview = {
  sampleId: string;
  status: Trial;
  spec: string;
  lot: string;
  evidence: string;
  reviewer: string;
};
export function validReview(value: unknown): value is TrialReview {
  if (!value || typeof value !== "object") return false;
  const r = value as TrialReview;
  const filled = (s: unknown) => typeof s === "string" && s.trim().length > 0;
  return (
    filled(r.sampleId) &&
    ["pending", "testing", "passed", "failed", "not_tested"].includes(
      r.status,
    ) &&
    [r.spec, r.lot, r.evidence, r.reviewer].every(
      (v) => typeof v === "string" && v.length <= 500,
    ) &&
    (!["testing", "passed", "failed"].includes(r.status) ||
      (filled(r.spec) && filled(r.lot))) &&
    (!["passed", "failed"].includes(r.status) ||
      (filled(r.evidence) && filled(r.reviewer)))
  );
}
export function validDecision(
  decision: unknown,
  date: unknown,
  result: unknown,
  today = bangkokToday(),
) {
  return (
    typeof result === "string" &&
    !!result.trim() &&
    (decision === "close"
      ? !date
      : (decision === "pause" || decision === "follow") &&
        validDay(date) &&
        date >= today)
  );
}
export function reviewState(samples: Row[], activities: Row[]) {
  const bySample = new Map<string, Row>();
  const keys = new Map(
    samples.map((s) => [String(s.id), String(s.company_id)]),
  );
  for (const a of activities) {
    const review = a.trial_review;
    if (
      a.status !== "completed" ||
      !validReview(review) ||
      keys.get(review.sampleId) !== String(a.company_id)
    )
      continue;
    const older = bySample.get(review.sampleId);
    if (!older || String(a.start_at) > String(older.start_at))
      bySample.set(review.sampleId, a);
  }
  const tested = new Set<string>(),
    incomplete = new Set<string>(),
    all = new Set<string>();
  for (const s of samples) {
    const review = bySample.get(String(s.id))?.trial_review as
      TrialReview | undefined;
    const company = String(s.company_id);
    all.add(company);
    if (review && ["testing", "passed", "failed"].includes(review.status)) {
      tested.add(company);
      if (review.status === "testing") incomplete.add(company);
    }
  }
  return {
    archived: new Set(
      samples
        .filter((s) => closedSample(s) && !bySample.has(String(s.id)))
        .map((s) => String(s.id)),
    ),
    bySample,
    tested: tested.size,
    verified: tested.size - incomplete.size,
    unknown: all.size - tested.size,
  };
}
export function commercialStats(rfqs: Row[], quotes: Row[], now = Date.now()) {
  const first = new Map<string, number>(),
    latest = new Map<string, Row>();
  for (const q of quotes) {
    const key = String(q.quotation_no || q.id);
    const prev = latest.get(key);
    if (!prev || Number(q.revision ?? 0) > Number(prev.revision ?? 0))
      latest.set(key, q);
    const sent = Date.parse(String(q.sent_at));
    if (q.rfq_id != null && Number.isFinite(sent) && sent <= now) {
      const id = String(q.rfq_id);
      first.set(id, Math.min(sent, first.get(id) ?? Infinity));
    }
  }
  const days: number[] = [],
    pending: { id: Row["id"]; age: number }[] = [];
  for (const r of rfqs) {
    const receivedDay = validDay(r.received_date) ? r.received_date : undefined;
    if (!receivedDay || receivedDay > bangkokToday(new Date(now))) continue;
    const elapsed = (end: number) =>
      (Date.parse(bangkokToday(new Date(end))) - Date.parse(receivedDay)) /
      86400000;
    const sent = first.get(String(r.id));
    if (sent === undefined) pending.push({ id: r.id, age: elapsed(now) });
    else if (elapsed(sent) >= 0) days.push(elapsed(sent));
  }
  days.sort((a, b) => a - b);
  const mid = Math.floor(days.length / 2);
  const resolved = Array.from(latest.values()).filter(
    (q) => q.status === "accepted" || q.status === "declined",
  );
  return {
    median: days.length
      ? (days[mid] + days[Math.floor((days.length - 1) / 2)]) / 2
      : null,
    pending,
    accepted: resolved.filter((q) => q.status === "accepted").length,
    decided: resolved.length,
  };
}

export function monthlyOutlook(deals: Row[], stages: Row[], staff: Row[]) {
  const groups = new Map<
    string,
    {
      month: string;
      owner: string;
      currency: string;
      amount: number;
      weighted: number;
      ids: Row["id"][];
    }
  >();
  const incomplete: Row[] = [];
  const active = new Set(
    staff.filter((s) => s.disabled === false).map((s) => String(s.id)),
  );
  for (const d of deals) {
    if (
      d.archived_at ||
      d.closed_at ||
      ["won", "lost"].includes(String(d.stage))
    )
      continue;
    const stage = stages.find(
      (s) =>
        s.code === d.stage && String(s.pipeline_id) === String(d.pipeline_id),
    );
    if (stage && stage.stage_type !== "open") continue;
    const probability = d.probability ?? stage?.probability;
    const currency = String(d.currency ?? "")
        .trim()
        .toUpperCase(),
      owner = String(d.sales_id);
    const date = String(d.expected_closing_date ?? "").slice(0, 10);
    if (
      !stage ||
      !active.has(owner) ||
      !validDay(date) ||
      !currency ||
      d.company_id == null ||
      typeof d.amount !== "number" ||
      !Number.isFinite(d.amount) ||
      d.amount < 0 ||
      typeof probability !== "number" ||
      !Number.isFinite(probability) ||
      probability < 0 ||
      probability > 100
    ) {
      incomplete.push(d);
      continue;
    }
    const month = date.slice(0, 7),
      key = JSON.stringify([month, owner, currency]);
    const bucket = groups.get(key) ?? {
      month,
      owner,
      currency,
      amount: 0,
      weighted: 0,
      ids: [],
    };
    bucket.amount += d.amount;
    bucket.weighted += (d.amount * probability) / 100;
    bucket.ids.push(d.id);
    groups.set(key, bucket);
  }
  return {
    groups: [...groups.values()].sort((a, b) => a.month.localeCompare(b.month)),
    incomplete,
  };
}
