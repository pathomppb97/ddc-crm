import type { StatusTone } from "../../../ui/StatusBadge";
import { soRequestLink } from "../../../layout/navAccess";
import type { RequestGroup } from "../../fulfillment/requests/groups";

/** Customer 360 tabs, in display order. Kept in the URL as ?c360=<tab>. */
export const C360_TABS = [
  "requests",
  "forecast",
  "timeline",
  "contacts",
  "fleet",
  "requirements",
  "samples",
  "purchases",
  "capacity",
  "photos",
] as const;

export type C360Tab = (typeof C360_TABS)[number];

export const C360_PARAM = "c360";

/** Tabs that read order data and need fulfillment access. */
const ORDER_TABS: C360Tab[] = ["requests", "forecast", "purchases"];

export function availableTabs(canReadOrders: boolean): C360Tab[] {
  return C360_TABS.filter((tab) => canReadOrders || !ORDER_TABS.includes(tab));
}

/** Tab from the URL, falling back to the first available tab. */
export function tabFromParams(
  params: URLSearchParams,
  available: readonly C360Tab[],
): C360Tab {
  const value = params.get(C360_PARAM);
  return available.find((tab) => tab === value) ?? available[0] ?? "timeline";
}

/** Request groups belonging to one company, newest activity first. */
export function companyGroups(
  groups: RequestGroup[],
  companyId: string | number,
): RequestGroup[] {
  const id = String(companyId);
  const time = (g: RequestGroup) =>
    g.request?.created_at ?? g.plans[0]?.createdAt ?? "";
  return groups
    .filter((g) => String(g.companyId) === id)
    .sort((a, b) => time(b).localeCompare(time(a)));
}

/** Link that opens a new SO request prefilled from a blade requirement. */
export function requirementRequestLink(
  companyId: string | number,
  requirement: Record<string, unknown>,
): string {
  const code = [requirement.item_code, requirement.specification_raw]
    .map((v) => (typeof v === "string" ? v.trim() : ""))
    .find(Boolean);
  return soRequestLink({ company: companyId, item: code ? code : null });
}

export type SampleStatus = { th: string; en: string; tone: StatusTone };

/** Result badge derived from the imported sample dates. */
export function sampleStatus(sample: Record<string, unknown>): SampleStatus {
  const has = (key: string) =>
    typeof sample[key] === "string" && String(sample[key]).trim() !== "";
  if (has("result_raw") || has("testing_date_raw"))
    return { th: "ทดสอบแล้ว", en: "Tested", tone: "success" };
  if (has("sample_date_raw"))
    return {
      th: "ส่งตัวอย่างแล้ว รอผลทดสอบ",
      en: "Sent, awaiting test",
      tone: "progress",
    };
  return {
    th: "ไม่มีวันที่ในต้นฉบับ",
    en: "No date in source",
    tone: "neutral",
  };
}

/** Samples ordered for a timeline: newest recorded date text first, undated last. */
export function sampleTimeline<T extends Record<string, unknown>>(
  samples: T[],
): T[] {
  const key = (s: T) =>
    String(s.testing_date_raw ?? s.sample_date_raw ?? "").trim();
  return [...samples].sort((a, b) => {
    const ka = key(a),
      kb = key(b);
    if (!ka || !kb) return ka ? -1 : kb ? 1 : 0;
    return kb.localeCompare(ka);
  });
}

export type ErpOrder = {
  so: string;
  account: string;
  customer?: string;
  reference?: string;
  status: string;
  created_at: string;
  receipt?: string;
};

/**
 * Purchase history keeps D365 orders and Excel reference rows apart: only
 * D365 orders count as real purchases, Excel rows are never added to them.
 */
export function purchaseHistory<T>(
  orders: ErpOrder[],
  account: string | null | undefined,
  excelRows: T[],
) {
  const code = (account ?? "").trim().toUpperCase();
  const d365 = code
    ? orders
        .filter((o) => o.account.toUpperCase() === code)
        .sort((a, b) => b.created_at.localeCompare(a.created_at))
    : [];
  return { d365, d365Count: d365.length, excel: excelRows };
}
