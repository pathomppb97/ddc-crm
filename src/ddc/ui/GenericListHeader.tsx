import { useEffect, useState } from "react";
import {
  FilterContext,
  useCanAccess,
  useCreatePath,
  useListContext,
} from "ra-core";
import { Link } from "react-router";
import { FileSpreadsheet, Plus, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FilterButton, FilterForm } from "@/components/admin/filter-form";
import type { ImportResource } from "../domain/importValidation";
import { ImportDialog, useExcelExport } from "../features/SpreadsheetImport";
import type { ResourceDef } from "../resources/schema";
import { FieldInput } from "./FieldInput";
import { FilterBar } from "./FilterBar";
import { useLabel } from "./labels";
import {
  advancedFilterFields,
  chipField,
  dateField,
  listSource,
  rangeFromFilters,
  withFilter,
  withRange,
} from "./listFilters";
import { PageHeader, type OverflowAction } from "./PageHeader";

/** Time the list rows were last read, for the freshness label. */
function useFetchedAt() {
  const { isFetching, isPending } = useListContext();
  const [at, setAt] = useState<number | null>(null);
  const settled = !isFetching && !isPending;
  useEffect(() => {
    if (settled) setAt(Date.now());
  }, [settled]);
  return at;
}

/** Title row of a generic list: count, freshness, one create button, import/export in the menu. */
export function GenericListHeader({
  def,
  importResource,
}: {
  def: ResourceDef;
  importResource?: ImportResource;
}) {
  const { total, isPending } = useListContext();
  const label = useLabel();
  const createPath = useCreatePath();
  const fetchedAt = useFetchedAt();
  const excel = useExcelExport(def);
  const [importing, setImporting] = useState(false);
  const resource = def.name;
  const create = useCanAccess({ resource, action: "create" }).canAccess;
  const canExport = useCanAccess({ resource, action: "export" }).canAccess;
  const importable = useCanAccess({ resource, action: "import" }).canAccess;
  const canCreate = Boolean(create) && !def.readOnly;
  const canImport = Boolean(importable && importResource);

  const overflow: OverflowAction[] = [];
  if (canImport)
    overflow.push({
      key: "import",
      label: label({ th: "นำเข้าจาก Excel / CSV", en: "Import Excel / CSV" }),
      icon: Upload,
      onSelect: () => setImporting(true),
    });
  if (canExport && excel.available)
    overflow.push({
      key: "export",
      label: excel.busy
        ? label({ th: "กำลังส่งออก…", en: "Exporting…" })
        : label({ th: "ส่งออก Excel", en: "Export Excel" }),
      icon: FileSpreadsheet,
      disabled: excel.busy || !total,
      onSelect: () => void excel.exportRows(),
    });

  return (
    <>
      <PageHeader
        title={label(def.label.many)}
        count={isPending ? null : (total ?? null)}
        freshness={{ at: fetchedAt, source: label(listSource(def)) }}
        primary={
          canCreate ? (
            <Button
              nativeButton={false}
              className="min-h-11"
              render={
                <Link to={createPath({ resource: def.name, type: "create" })} />
              }
            >
              <Plus aria-hidden="true" />
              {label({ th: "เพิ่ม", en: "New" })}
              <span className="hidden sm:inline">{label(def.label.one)}</span>
            </Button>
          ) : null
        }
        overflow={overflow}
      />
      {importing && importResource ? (
        <ImportDialog
          resource={importResource}
          onClose={() => setImporting(false)}
        />
      ) : null}
    </>
  );
}

/** Search, status chips and Thai date range bound to the ra-core list filters (URL synced). */
export function GenericListFilters({
  def,
  hint,
  chips = true,
}: {
  def: ResourceDef;
  hint: string;
  /** False when the page renders its own chip row (e.g. customer groups) */
  chips?: boolean;
}) {
  const { filterValues = {}, setFilters, displayedFilters } = useListContext();
  const label = useLabel();
  const chip = chipField(def, chips);
  const date = dateField(def);
  const advanced = advancedFilterFields(def, chips);
  const set = (next: Record<string, unknown>) =>
    setFilters(next, displayedFilters, false);
  const advancedInputs = advanced.map((f) => (
    <FieldInput key={f.source} field={f} asFilter />
  ));
  return (
    <FilterContext.Provider value={advancedInputs}>
      <FilterBar
        search={
          def.searchFields?.length
            ? {
                value: String(filterValues.q ?? ""),
                placeholder: hint,
                onChange: (q) => set(withFilter(filterValues, "q", q)),
              }
            : undefined
        }
        chips={
          chip
            ? {
                label: label(chip.label),
                value:
                  (filterValues[chip.source] as string | undefined) ?? null,
                options: (chip.choices ?? []).map((c) => ({
                  id: c.id,
                  label: label(c.label),
                })),
                onChange: (value) =>
                  set(withFilter(filterValues, chip.source, value)),
              }
            : undefined
        }
        dateRange={
          date
            ? {
                label: label(date.label),
                value: rangeFromFilters(filterValues, date),
                onChange: (range) => set(withRange(filterValues, date, range)),
              }
            : undefined
        }
        extra={
          advanced.length ? (
            <FilterButton className="ddc-filter-bar__more" />
          ) : undefined
        }
      >
        {advanced.length ? <FilterForm /> : null}
      </FilterBar>
    </FilterContext.Provider>
  );
}
