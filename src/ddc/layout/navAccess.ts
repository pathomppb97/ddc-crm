/**
 * Role-based navigation gating and SO-request entry links. UI-only: the
 * server permission seeds stay the enforcement point.
 */

import type { Label } from "../resources/schema";
import { ListChecks, Plus } from "lucide-react";
import { NAV_ITEMS, REQUESTS_PATH, roleKind } from "./roleNav";

/** Master-data resources managed only by super_admin (owner decision). */
export const MASTER_DATA_RESOURCES: ReadonlySet<string> = new Set([
  "business_models",
  "territories",
  "pipelines",
  "pipeline_stages",
  "master_options",
  "custom_field_definitions",
  "approval_rules",
  "product_hierarchy_nodes",
  "manufacturers",
  "brands",
  "machine_models",
  "product_machine_applications",
]);

/**
 * Resources never linked from the menu. Routes keep working: Customer 360
 * tabs, the visits hub (activities) and the settings hub reach them.
 */
export const NAV_HIDDEN_RESOURCES: ReadonlySet<string> = new Set([
  "deals",
  "leads",
  "dealer_networks",
  "activities",
  "customer_source_rows",
  "customer_fleets",
  "customer_requirements",
  "customer_samples",
  "customer_purchase_history",
]);

/** "ลูกค้าและเครือข่าย" lists only customers and contacts. */
export const CUSTOMER_GROUP_RESOURCES: ReadonlySet<string> = new Set([
  "companies",
  "contacts",
]);

/** Customer documents for field sales and the combined Super Admin menu. */
export const QUOTE_RESOURCES: ReadonlySet<string> = new Set([
  "rfqs",
  "quotations",
]);
export const QUOTES_GROUP = "quotes";
export const QUOTES_LABEL: Label = {
  th: "เอกสารเสนอลูกค้า",
  en: "Customer quotes",
};

/** Sidebar group shown only to super_admin ("การตั้งค่าระบบ"). */
export const SUPER_ADMIN_GROUP = "admin";

export const isSuperAdmin = (roleKey: unknown) => roleKey === "super_admin";

interface GatedItem {
  resource: string;
  label?: Label;
}

const mentionsExcel = (label?: Label) =>
  !!label && /excel/i.test(`${label.th} ${label.en}`);

export function isNavHidden(item: GatedItem) {
  return (
    NAV_HIDDEN_RESOURCES.has(item.resource) ||
    MASTER_DATA_RESOURCES.has(item.resource) ||
    item.resource.startsWith("fulfillment_status_") ||
    mentionsExcel(item.label)
  );
}

/**
 * Secondary menu ("ทุกเมนู") for a role. Master data moves to the
 * super_admin settings hub, the admin group is super_admin only and RFQ /
 * quotations become their own group for Sales, Sales Engineer and Super Admin.
 */
export function gateModulesForRole<
  M extends { group: string; items: I[]; label?: Label },
  I extends GatedItem,
>(modules: M[], roleKey: unknown): M[] {
  const admin = isSuperAdmin(roleKey);
  const quotes: I[] = [];
  const gated = modules
    .filter((m) => admin || m.group !== SUPER_ADMIN_GROUP)
    .map((m) => ({
      ...m,
      items: m.items.filter((i) => {
        if (QUOTE_RESOURCES.has(i.resource)) {
          quotes.push(i);
          return false;
        }
        if (m.group === "customers")
          return CUSTOMER_GROUP_RESOURCES.has(i.resource);
        return !isNavHidden(i);
      }),
    }))
    .filter((m) => m.items.length > 0);
  if ((admin || roleKind(roleKey) === "sales") && quotes.length)
    gated.unshift({
      group: QUOTES_GROUP,
      label: QUOTES_LABEL,
      items: quotes,
    } as unknown as M);
  return gated;
}

/** Roles allowed to create forecasts / open an SO request. */
export const FORECAST_CREATOR_ROLES: ReadonlySet<string> = new Set([
  "sales_rep",
  "sales_engineer",
  "sales_admin",
  "sales_manager",
  "super_admin",
]);

export const canCreateSoRequest = (roleKey: unknown) =>
  typeof roleKey === "string" && FORECAST_CREATOR_ROLES.has(roleKey);

/** Deep link into the new SO request form (contract C5). */
export function soRequestLink(prefill: {
  company?: string | number | null;
  item?: string | null;
}): string {
  const params = new URLSearchParams({ tab: "requests", new: "1" });
  if (prefill.company != null && prefill.company !== "")
    params.set("company", String(prefill.company));
  if (prefill.item) params.set("item", prefill.item);
  return `/fulfillment?${params.toString()}`;
}

// Desktop Super Admin needs separate destinations for the three queues that
// normally share one role-dependent landing page.
export const adminRequests = [
  {
    to: soRequestLink({}),
    label: { th: "สร้างคำขอ SO", en: "New SO request" },
    resource: "fulfillment",
    icon: Plus,
  },
  { ...NAV_ITEMS.myRequests, to: REQUESTS_PATH + "&queue=mine" },
  { ...NAV_ITEMS.requestQueue, to: REQUESTS_PATH + "&queue=awaiting" },
  {
    ...NAV_ITEMS.cocheck,
    label: { th: "ตรวจร่วม / ตรวจ ERP", en: "Co-check / verify ERP" },
    to: REQUESTS_PATH + "&queue=cocheck",
  },
  {
    to: REQUESTS_PATH,
    label: { th: "คำขอ SO ทั้งหมด", en: "All SO requests" },
    resource: "fulfillment",
    icon: ListChecks,
  },
];

export function activeAdminRequest(params: URLSearchParams) {
  if (params.get("new") === "1") return soRequestLink({});
  const path = REQUESTS_PATH + "&queue=" + params.get("queue");
  return adminRequests.some((item) => item.to === path) ? path : REQUESTS_PATH;
}
