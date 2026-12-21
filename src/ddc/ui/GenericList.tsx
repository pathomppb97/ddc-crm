import { ActionTracker } from "../desktop/ActionItems";
import { useDesktop } from "../desktop/useDesktop";
import { FieldRegister } from "../desktop/FieldRegister";
import { SalesRegister } from "../desktop/SalesDetails";
import { useEffect, useState } from "react";
import {
  ListBase,
  RecordContextProvider,
  useCanAccess,
  useCreatePath,
  useListContext,
  useRecordContext,
  type RaRecord,
} from "ra-core";
import { Link } from "react-router";
import { ListFilter, Plus, RotateCcw, Rows3, SearchX } from "lucide-react";
import { DataTable } from "@/components/admin/data-table";
import { ListPagination } from "@/components/admin/list-pagination";
import { Button } from "@/components/ui/button";
import type { FieldDef, ResourceDef } from "../resources/schema";
import {
  canvasTarget,
  columnSize,
  isDesignPreview,
  reportPreviewRecord,
} from "../pages/pageDesign";
import { CustomerListName } from "../features/field/CustomerListName";
import { FieldValue } from "./FieldValue";
import { GenericListFilters, GenericListHeader } from "./GenericListHeader";
import type { ResourceExtensions } from "./GenericResource";
import { useLabel } from "./labels";
import { hasFilters } from "./listFilters";
import { resourcePurpose } from "./resourcePurpose";
import { ResponsiveList, type ListColumn } from "./ResponsiveList";
import { EmptyState, ErrorState } from "./StateViews";
import { useDesignedFields } from "./useDesignedFields";

const keyCustomerFields = [
  "name",
  "customer_group_id",
  "province",
  "territory_id",
  "sales_id",
  "last_activity_at",
];

function CustomerProvince({ field }: { field: FieldDef }) {
  const row = useRecordContext();
  const label = useLabel();
  return /^unknown$/i.test(String(row?.province)) ? (
    <span className="text-muted-foreground">
      {label({ th: "ไม่ระบุ", en: "Unknown" })}
    </span>
  ) : (
    <FieldValue field={field} />
  );
}

function PreviewRecord({ resource }: { resource: string }) {
  const { data, isPending } = useListContext();
  const id = data?.[0]?.id;
  useEffect(() => {
    if (!isPending) reportPreviewRecord(resource, id);
  }, [resource, id, isPending]);
  return null;
}

/** Empty, filtered-empty, loading and error states of a generic list. */
function ListState({ def }: { def: ResourceDef }) {
  const { isPending, error, refetch, total, filterValues, setFilters } =
    useListContext();
  const label = useLabel();
  const createPath = useCreatePath();
  const { canAccess: canCreate } = useCanAccess({
    resource: def.name,
    action: "create",
  });
  if (isPending)
    return (
      <p className="ddc-empty" role="status">
        {label({ th: "กำลังโหลดข้อมูล…", en: "Loading records…" })}
      </p>
    );
  if (error) return <ErrorState onRetry={() => void refetch()} />;
  if (total !== 0) return null;
  if (hasFilters(filterValues))
    return (
      <EmptyState
        icon={SearchX}
        title={label({
          th: "ไม่พบรายการที่ตรงกับตัวกรอง",
          en: "No matching records",
        })}
        description={label({
          th: "ลองเปลี่ยนคำค้นหรือเลือกกลุ่มอื่น",
          en: "Try another search or change the filters",
        })}
        action={
          <Button
            variant="outline"
            className="min-h-11"
            onClick={() => setFilters({}, {})}
          >
            <RotateCcw aria-hidden="true" />
            {label({ th: "ล้างตัวกรองทั้งหมด", en: "Clear all filters" })}
          </Button>
        }
      />
    );
  const allowCreate = canCreate && !def.readOnly;
  return (
    <EmptyState
      icon={def.icon}
      title={label({
        th: `ยังไม่มี${def.label.many.th}`,
        en: `No ${def.label.many.en.toLowerCase()} yet`,
      })}
      description={
        <>
          {label(resourcePurpose(def))}{" "}
          {allowCreate
            ? label({
                th: "เริ่มด้วยปุ่ม “เพิ่ม” ด้านล่าง",
                en: "Start with the New button below.",
              })
            : label({
                th: "รายการจะแสดงที่นี่เมื่อมีข้อมูล",
                en: "Records appear here once there is data.",
              })}
        </>
      }
      action={
        allowCreate ? (
          <Button
            nativeButton={false}
            className="min-h-11"
            render={
              <Link to={createPath({ resource: def.name, type: "create" })} />
            }
          >
            <Plus aria-hidden="true" />
            {label({ th: "เพิ่ม", en: "New" })} {label(def.label.one)}
          </Button>
        ) : undefined
      }
    />
  );
}

export function GenericListBody({
  def,
  ext,
}: {
  def: ResourceDef;
  ext: ResourceExtensions;
}) {
  const label = useLabel();
  const { data = [], total, isPending, error } = useListContext();
  const { fields, design } = useDesignedFields(def, "table");
  const [expanded, setExpanded] = useState(false);
  const compact =
    def.name === "companies" && !design.table?.length && !isDesignPreview;
  const shownSources = new Set(
    compact && !expanded ? keyCustomerFields : fields.map((f) => f.source),
  );
  const columns: ListColumn<RaRecord>[] = fields.map((f) => ({
    key: f.source,
    header: label(f.label),
    primary: f.source === def.recordRepresentation,
    isEmpty: (row) => row[f.source] == null || row[f.source] === "",
    render: () =>
      compact && !expanded && f.source === "name" ? (
        <CustomerListName />
      ) : def.name === "companies" && f.source === "province" ? (
        <CustomerProvince field={f} />
      ) : (
        <FieldValue field={f} />
      ),
  }));
  const ready = !isPending && !error && Boolean(total);
  return (
    <>
      {ext.listAside}
      <ListState def={def} />
      {ready && compact && (
        <div className="ddc-register-tools hidden md:flex">
          <button
            type="button"
            className="ddc-view-switch inline-flex min-h-11"
            aria-pressed={expanded}
            onClick={() => setExpanded(!expanded)}
          >
            {expanded ? <ListFilter /> : <Rows3 />}
            {expanded
              ? label({ th: "ดูคอลัมน์หลัก", en: "Key columns" })
              : label({ th: "ดูทุกคอลัมน์", en: "All columns" })}
          </button>
        </div>
      )}
      {ready && (
        <ResponsiveList
          label={label(def.label.many)}
          columns={columns}
          rows={data}
          rowKey={(row) => String(row.id)}
          rowHref={(row) => `/${def.name}/${encodeURIComponent(row.id)}/show`}
          wrapRow={(row, node) => (
            <RecordContextProvider value={row}>{node}</RecordContextProvider>
          )}
          cards={def.name !== "companies"}
          desktop={
            <DataTable rowClick="show" empty={null} bulkActionButtons={false}>
              {columns
                .filter((c) => shownSources.has(c.key))
                .map((c) => (
                  <DataTable.Col
                    key={c.key}
                    source={c.key}
                    designTarget={canvasTarget(def.name, "table", c.key)}
                    headerHeight={design.headerHeight}
                    columnStyle={columnSize(
                      design.table?.find((row) => row.id === c.key)?.width,
                    )}
                    label={c.header}
                    disableSort={
                      fields.find((f) => f.source === c.key)?.type === "json"
                    }
                    render={(record: RaRecord) => c.render(record)}
                  />
                ))}
            </DataTable>
          }
        />
      )}
    </>
  );
}

export const makeGenericList = (
  def: ResourceDef,
  ext: ResourceExtensions = {},
) => {
  const GenericList = () => {
    const desktop = useDesktop();
    const tracker = desktop && !isDesignPreview && def.name === "action_items";
    const body = <GenericListBody def={def} ext={ext} />;
    const pageSizes: Record<string, number> = {
      companies: 7,
      customer_samples: 8,
      action_items: 10,
      machine_models: 5,
    };
    const perPage =
      desktop && !isDesignPreview ? (pageSizes[def.name] ?? 25) : 25;
    const Register =
      def.name === "dev_projects" ? SalesRegister : FieldRegister;
    const label = useLabel();
    const hint =
      def.name === "companies"
        ? label({
            th: "ชื่อ รหัสลูกค้า จังหวัด หรือเบอร์โทร",
            en: "Name, customer ID, province or phone",
          })
        : label({ th: "ค้นหาในรายการ", en: "Search this list" });
    return (
      <section className="ddc-resource-list">
        <ListBase sort={def.sort} perPage={perPage}>
          <Register def={def}>
            {isDesignPreview && <PreviewRecord resource={def.name} />}
            <GenericListHeader def={def} importResource={ext.importResource} />
            <GenericListFilters
              def={def}
              hint={hint}
              chips={ext.statusChips !== false}
            />
            <div className="my-2 min-w-0">
              {tracker ? <ActionTracker>{body}</ActionTracker> : body}
            </div>
            <ListPagination />
          </Register>
        </ListBase>
      </section>
    );
  };
  return GenericList;
};
