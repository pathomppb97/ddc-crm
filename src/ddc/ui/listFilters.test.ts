import { describe, expect, it } from "vitest";
import type { FieldDef, ResourceDef } from "../resources/schema";
import {
  advancedFilterFields,
  chipField,
  dateField,
  hasFilters,
  listSource,
  rangeFromFilters,
  withFilter,
  withRange,
} from "./listFilters";
import { resourcePurpose } from "./resourcePurpose";

const f = (
  source: string,
  type: FieldDef["type"],
  extra: Partial<FieldDef> = {},
): FieldDef => ({ source, type, label: { th: source, en: source }, ...extra });

const choices = [{ id: "open", label: { th: "เปิด", en: "Open" } }];

const def = (fields: FieldDef[], extra: Partial<ResourceDef> = {}) =>
  ({
    name: "action_items",
    label: {
      one: { th: "งานติดตาม", en: "Follow-up" },
      many: { th: "งานติดตาม", en: "Follow-ups" },
    },
    recordRepresentation: "description",
    fields,
    ...extra,
  }) as ResourceDef;

describe("generic list filters", () => {
  it("prefers the status select for chips and keeps the rest as advanced filters", () => {
    const kind = f("kind", "select", { filter: true, choices });
    const status = f("status", "select", { filter: true, choices });
    const owner = f("sales_id", "reference", { filter: true });
    const due = f("due_date", "date", { list: true });
    const resource = def([kind, status, owner, due]);
    expect(chipField(resource)).toBe(status);
    expect(dateField(resource)).toBe(due);
    expect(advancedFilterFields(resource)).toEqual([kind, owner]);
    expect(chipField(def([owner]))).toBeUndefined();
    // A page with its own chip row keeps the status select in "more filters".
    expect(chipField(resource, false)).toBeUndefined();
    expect(advancedFilterFields(resource, false)).toEqual([
      kind,
      status,
      owner,
    ]);
    expect(dateField(def([owner]))).toBeUndefined();
  });

  it("stores ranges as @gte/@lte bounds and removes empty values", () => {
    const due = f("due_date", "date");
    const start = f("start_at", "datetime");
    let values = withRange({ q: "a" }, due, { from: "2026-12-01" });
    expect(values).toEqual({ q: "a", "due_date@gte": "2026-12-01" });
    expect(rangeFromFilters(values, due)).toEqual({
      from: "2026-12-01",
      to: undefined,
    });
    values = withRange(values, due, {});
    expect(values).toEqual({ q: "a" });
    values = withRange(values, start, { to: "2026-12-19" });
    expect(values["start_at@lte"]).toBe("2026-12-19T16:59:59.999Z");
    expect(rangeFromFilters(values, start).to).toBe("2026-12-19");
    expect(withFilter(values, "q", "")).not.toHaveProperty("q");
    expect(hasFilters({ q: "" })).toBe(false);
    expect(hasFilters({ status: "open" })).toBe(true);
  });

  it("names the data source and the page purpose", () => {
    expect(listSource(def([], { name: "erp_invoices" })).th).toBe(
      "D365 (สำเนาใน CRM)",
    );
    expect(listSource(def([])).en).toBe("CRM");
    expect(resourcePurpose(def([])).th).toContain("งานติดตามลูกค้า");
    expect(resourcePurpose(def([], { name: "unknown_rows" })).th).toBe(
      "หน้านี้รวบรวมรายการงานติดตามไว้ที่เดียว",
    );
  });
});
