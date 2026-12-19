/**
 * Role-based navigation gating and SO-request entry links. UI-only: the
 * server permission seeds stay the enforcement point.
 */

/** Master-data resources managed only by super_admin (owner decision). */
export const MASTER_DATA_RESOURCES: ReadonlySet<string> = new Set([
  "business_models",
  "territories",
  "pipelines",
  "master_options",
  "custom_field_definitions",
  "approval_rules",
  "product_hierarchy_nodes",
  "manufacturers",
  "brands",
  "product_machine_applications",
]);

/** Sidebar group shown only to super_admin ("การตั้งค่าระบบ"). */
export const SUPER_ADMIN_GROUP = "admin";

export const isSuperAdmin = (roleKey: unknown) => roleKey === "super_admin";

interface GatedItem {
  resource: string;
}

/**
 * Hide the settings group and master-data editing pages from everyone but
 * super_admin. Direct routes are untouched.
 */
export function gateModulesForRole<
  M extends { group: string; items: I[] },
  I extends GatedItem,
>(modules: M[], roleKey: unknown): M[] {
  if (isSuperAdmin(roleKey)) return modules;
  return modules
    .filter((m) => m.group !== SUPER_ADMIN_GROUP)
    .map((m) => ({
      ...m,
      items: m.items.filter((i) => !MASTER_DATA_RESOURCES.has(i.resource)),
    }))
    .filter((m) => m.items.length > 0);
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
