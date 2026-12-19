/**
 * Service case rules shared by the list, the SO link field and the
 * "แจ้งปัญหา" button. The SO link lives in the existing JSON column
 * `custom_fields.so_number`, so no database migration is needed.
 */

export const SO_FIELD = "custom_fields.so_number";

export type CaseStatus =
  | "open"
  | "investigating"
  | "corrective_action"
  | "awaiting_customer"
  | "closed"
  | "cancelled";

export const CASE_STATUSES: readonly CaseStatus[] = [
  "open",
  "investigating",
  "corrective_action",
  "awaiting_customer",
  "closed",
  "cancelled",
];

export type CaseTabId = "all" | "open" | "working" | "waiting" | "done";

export interface CaseTab {
  id: CaseTabId;
  th: string;
  en: string;
  statuses: CaseStatus[] | null;
}

export const CASE_TABS: readonly CaseTab[] = [
  { id: "all", th: "ทั้งหมด", en: "All", statuses: null },
  { id: "open", th: "เปิดใหม่", en: "New", statuses: ["open"] },
  {
    id: "working",
    th: "กำลังดำเนินการ",
    en: "In progress",
    statuses: ["investigating", "corrective_action"],
  },
  {
    id: "waiting",
    th: "รอลูกค้า",
    en: "Awaiting customer",
    statuses: ["awaiting_customer"],
  },
  {
    id: "done",
    th: "ปิดแล้ว/ยกเลิก",
    en: "Closed/cancelled",
    statuses: ["closed", "cancelled"],
  },
];

const sameSet = (a: readonly unknown[], b: readonly unknown[]) =>
  a.length === b.length && a.every((value) => b.includes(value));

/** The tab matching the current list filter (unknown filters fall back to "all"). */
export function tabForFilter(status: unknown): CaseTabId {
  if (status == null || status === "") return "all";
  const values = Array.isArray(status) ? status : [status];
  return (
    CASE_TABS.find((tab) => tab.statuses && sameSet(tab.statuses, values))
      ?.id ?? "all"
  );
}

/** Rows per tab, counted from the statuses of all visible cases. */
export function countByTab(
  rows: readonly { status?: unknown }[],
): Record<CaseTabId, number> {
  const counts = { all: 0, open: 0, working: 0, waiting: 0, done: 0 };
  for (const row of rows) {
    counts.all += 1;
    const tab = CASE_TABS.find((item) =>
      item.statuses?.includes(row.status as CaseStatus),
    );
    if (tab) counts[tab.id] += 1;
  }
  return counts;
}

export const isClosedStatus = (status: unknown) =>
  status === "closed" || status === "cancelled";

/** A case is overdue when it is still open after its reply due date (Bangkok day). */
export function isOverdue(
  row: { status?: unknown; due_date?: unknown; [key: string]: unknown },
  today: string,
): boolean {
  if (isClosedStatus(row.status)) return false;
  const due = String(row.due_date ?? "").slice(0, 10);
  return /^\d{4}-\d{2}-\d{2}$/.test(due) && due < today;
}

const SO_PATTERN = /^[A-Z0-9][A-Z0-9_\-/]{2,29}$/;

/** Upper-cases and strips spaces; null when empty. Does not validate. */
export function normalizeSoNumber(value: unknown): string | null {
  const text = String(value ?? "")
    .replace(/\s+/g, "")
    .toUpperCase();
  return text ? text : null;
}

export const isValidSoNumber = (value: unknown): boolean => {
  const so = normalizeSoNumber(value);
  return so === null || SO_PATTERN.test(so);
};

/** Linked SO number of a case, if any. */
export function caseSoNumber(row: {
  custom_fields?: { so_number?: unknown } | null;
  [key: string]: unknown;
}): string | null {
  const so = normalizeSoNumber(row?.custom_fields?.so_number);
  return so && SO_PATTERN.test(so) ? so : null;
}

/** Bangkok calendar date (YYYY-MM-DD) of an instant. */
export function bangkokDay(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Bangkok",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

/**
 * Creation link of a service case prefilled with the SO, the customer and
 * today's date. react-admin reads the `source` query parameter as defaults.
 */
export function reportIssueLink(options: {
  so: string;
  companyId?: string | number | null;
  subject?: string;
  today?: string;
}): string {
  const so = normalizeSoNumber(options.so);
  const prefill: Record<string, unknown> = {
    received_date: options.today ?? bangkokDay(),
    status: "open",
  };
  if (so) prefill.custom_fields = { so_number: so };
  const company = options.companyId;
  if (company != null && company !== "")
    // Company ids are numeric in the workspace; keep other ids as given.
    prefill.company_id =
      typeof company === "string" && /^\d+$/.test(company)
        ? Number(company)
        : company;
  if (options.subject) prefill.subject = options.subject;
  return `/service_cases/create?source=${encodeURIComponent(
    JSON.stringify(prefill),
  )}`;
}
