import type { FieldDef, Label, ResourceDef } from "../resources/schema";
import { boundToDay, dateRangeBounds, type DateRange } from "./thaiDate";

export type FilterValues = Record<string, unknown>;

/**
 * Status-like select offered as chips: "status" first, else the first select
 * filter. Pass `enabled: false` when the page already has its own chip row.
 */
export function chipField(
  def: ResourceDef,
  enabled = true,
): FieldDef | undefined {
  if (!enabled) return undefined;
  const selects = def.fields.filter(
    (f) => f.filter && f.type === "select" && (f.choices?.length ?? 0) > 0,
  );
  return selects.find((f) => f.source === "status") ?? selects[0];
}

/** Date column the Thai date range filters on: a date filter first, else the first listed date. */
export function dateField(def: ResourceDef): FieldDef | undefined {
  const dates = def.fields.filter(
    (f) => f.type === "date" || f.type === "datetime",
  );
  return dates.find((f) => f.filter) ?? dates.find((f) => f.list);
}

/** Filters still handled by the "more filters" menu (not search, chips or dates). */
export function advancedFilterFields(
  def: ResourceDef,
  chips = true,
): FieldDef[] {
  const chip = chipField(def, chips);
  const date = dateField(def);
  return def.fields.filter(
    (f) => f.filter && f !== chip && f.source !== date?.source,
  );
}

const isEmpty = (value: unknown) =>
  value == null || value === "" || (Array.isArray(value) && !value.length);

/** Sets one filter; an empty value removes the key. */
export function withFilter(
  values: FilterValues,
  key: string,
  value: unknown,
): FilterValues {
  const next = { ...values };
  if (isEmpty(value)) delete next[key];
  else next[key] = value;
  return next;
}

export function rangeFromFilters(
  values: FilterValues,
  field: FieldDef,
): DateRange {
  return {
    from: boundToDay(values[`${field.source}@gte`]),
    to: boundToDay(values[`${field.source}@lte`]),
  };
}

/** Stores a Bangkok calendar range as @gte / @lte bounds on the field. */
export function withRange(
  values: FilterValues,
  field: FieldDef,
  range: DateRange,
): FilterValues {
  const bounds = dateRangeBounds(
    range,
    field.type === "datetime" ? "datetime" : "date",
  );
  return withFilter(
    withFilter(values, `${field.source}@gte`, bounds.gte),
    `${field.source}@lte`,
    bounds.lte,
  );
}

export function hasFilters(values: FilterValues | undefined): boolean {
  return Object.values(values ?? {}).some((v) => !isEmpty(v));
}

/** Where a generic list reads its rows from, for the freshness label. */
export function listSource(def: ResourceDef): Label {
  return def.group === "erp" || def.name.startsWith("erp_")
    ? { th: "D365 (สำเนาใน CRM)", en: "D365 (CRM copy)" }
    : { th: "CRM", en: "CRM" };
}
