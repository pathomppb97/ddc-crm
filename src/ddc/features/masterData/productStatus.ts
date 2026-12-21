/**
 * Product master status for the products register. D365 data comes first
 * (custom_fields.d365_master, written by the ERP sync when available); an
 * item whose name carries "(ยกเลิก)" is always shown as inactive.
 */

export type ProductState = "active" | "inactive" | "unknown";

export interface ProductStatusView {
  state: ProductState;
  /** Why the state was chosen. */
  reason: "cancelled_name" | "d365" | "none";
  /** Raw D365 status text, when synced. */
  d365Status: string | null;
  /** When the D365 values were last checked (ISO date or date-time). */
  syncedAt: string | null;
  environment: string | null;
}

interface ProductLike {
  name?: unknown;
  name_en?: unknown;
  custom_fields?: {
    d365_master?: Record<string, unknown> | null;
  } | null;
  [key: string]: unknown;
}

/** "(ยกเลิก)" with ASCII or full-width brackets and optional spaces. */
const CANCELLED = /[(（]\s*ยกเลิก\s*[)）]/;

export const isCancelledName = (name: unknown): boolean =>
  CANCELLED.test(String(name ?? ""));

const INACTIVE =
  /inactive|blocked|stopp?ed|discontinued|obsolete|ยกเลิก|ระงับ|เลิกใช้/i;
const ACTIVE = /^(active|released|enabled|ใช้งาน|yes|true)$/i;

const text = (value: unknown): string | null => {
  const result = typeof value === "string" ? value.trim() : "";
  return result ? result : null;
};

const firstText = (
  source: Record<string, unknown>,
  keys: readonly string[],
): string | null => {
  for (const key of keys) {
    const value = text(source[key]);
    if (value) return value;
  }
  return null;
};

export function d365StateOf(status: string | null): ProductState {
  if (!status) return "unknown";
  if (INACTIVE.test(status)) return "inactive";
  return ACTIVE.test(status) ? "active" : "unknown";
}

export function productStatus(record: ProductLike): ProductStatusView {
  const master = record?.custom_fields?.d365_master ?? null;
  const d365Status = master
    ? firstText(master, ["item_status", "status", "lifecycle_state"])
    : null;
  const syncedAt = master
    ? firstText(master, ["checked_on", "synced_at", "updated_at"])
    : null;
  const environment = master ? text(master.environment) : null;
  if (isCancelledName(record?.name) || isCancelledName(record?.name_en))
    return {
      state: "inactive",
      reason: "cancelled_name",
      d365Status,
      syncedAt,
      environment,
    };
  const state = d365StateOf(d365Status);
  return {
    state,
    reason: state === "unknown" ? "none" : "d365",
    d365Status,
    syncedAt,
    environment,
  };
}
