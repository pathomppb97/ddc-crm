/** Pure helpers for the visits hub (calendar / list / timeline) and follow-ups. */
import { isCustomerFollowUp } from "../workCenterItems";
import { shiftDate } from "../field/fieldOverview";
import { bangkokToday } from "../../domain/bangkokDay";

export { isCustomerFollowUp };

export type VisitsView = "calendar" | "list" | "timeline";
export const VISITS_VIEWS: VisitsView[] = ["calendar", "list", "timeline"];
/**
 * Search param for the hub switch. `?view=` is already used by the calendar's
 * sales queues (today / overdue / unassigned / quality / development).
 */
export const VISITS_MODE_PARAM = "mode";

/**
 * Route note for the nav ticket: both paths render <VisitsHub> with the given
 * default view, so #/calendar and #/timeline keep working. The list view is
 * #/calendar?mode=list. #/activities stays the generic resource list
 * (create/show/edit pages) and is not part of the hub.
 */
export const VISITS_ROUTES: { path: string; view: VisitsView }[] = [
  { path: "/calendar", view: "calendar" },
  { path: "/timeline", view: "timeline" },
];

export function parseView(
  value: string | null | undefined,
  fallback: VisitsView,
): VisitsView {
  return VISITS_VIEWS.includes(value as VisitsView)
    ? (value as VisitsView)
    : fallback;
}

/** Deep link that opens a new SO request for a company. */
export function soRequestPath(companyId: string | number) {
  return `/fulfillment?tab=requests&new=1&company=${encodeURIComponent(String(companyId))}`;
}

export type FollowUpTab = "mine" | "overdue" | "week";
export type FollowUp = {
  id: string | number;
  company_id?: unknown;
  description?: unknown;
  title?: unknown;
  due_date?: string | null;
  status?: string | null;
  sales_id?: unknown;
};

/** Monday..Sunday bounds (YYYY-MM-DD) of the week containing `today`. */
export function weekBounds(today: string) {
  const weekday = (new Date(today + "T00:00:00Z").getUTCDay() + 6) % 7;
  const start = shiftDate(today, -weekday);
  return { start, end: shiftDate(start, 6) };
}

const isOpen = (f: FollowUp) =>
  f.status == null || f.status === "open" || f.status === "in_progress";

/**
 * Splits open customer follow-ups into the three tabs. `today` is the
 * Bangkok calendar day (YYYY-MM-DD).
 */
export function followUpBuckets(
  items: FollowUp[],
  userId: unknown,
  today: string,
): Record<FollowUpTab, FollowUp[]> {
  const { start, end } = weekBounds(today);
  const open = items
    .filter(isOpen)
    .filter(isCustomerFollowUp)
    .sort((a, b) =>
      String(a.due_date ?? "9999").localeCompare(String(b.due_date ?? "9999")),
    );
  return {
    mine: open.filter(
      (f) => userId != null && String(f.sales_id) === String(userId),
    ),
    overdue: open.filter((f) => !!f.due_date && f.due_date < today),
    week: open.filter(
      (f) => !!f.due_date && f.due_date >= start && f.due_date <= end,
    ),
  };
}

export const COVERAGE_LIMIT = 20;
type CompanyLike = { id: unknown; name?: unknown } & Record<string, unknown>;
/** Ranking keys, most important first: open deals, company size, contacts. */
const RANK_FIELDS = ["nb_deals", "size", "nb_contacts"];
const num = (v: unknown) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};

/** Ranks companies by deals, size, contacts (desc), then name; caps unless `all`. */
export function rankCoverage<T extends CompanyLike>(list: T[], all: boolean) {
  const ranked = [...list].sort((a, b) => {
    for (const k of RANK_FIELDS) {
      const d = num(b[k]) - num(a[k]);
      if (d) return d;
    }
    return String(a.name ?? "").localeCompare(String(b.name ?? ""), "th");
  });
  return all ? ranked : ranked.slice(0, COVERAGE_LIMIT);
}

/** Thai short date with Buddhist year, e.g. "24 พ.ย. 2569". */
export function thaiDate(value: string | Date | null | undefined) {
  if (!value) return "";
  const d =
    typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)
      ? new Date(`${value}T12:00:00+07:00`)
      : new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  const months = [
    "ม.ค.",
    "ก.พ.",
    "มี.ค.",
    "เม.ย.",
    "พ.ค.",
    "มิ.ย.",
    "ก.ค.",
    "ส.ค.",
    "ก.ย.",
    "ต.ค.",
    "พ.ย.",
    "ธ.ค.",
  ];
  const [y, m, day] = bangkokToday(d).split("-").map(Number);
  return `${day} ${months[m - 1]} ${y + 543}`;
}
