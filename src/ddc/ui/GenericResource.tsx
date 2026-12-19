import {
  createContext,
  useContext,
  useState,
  type ComponentType,
  type ReactNode,
} from "react";
import {
  CanAccess,
  useCanAccess,
  useCreatePath,
  useRecordContext,
  RecordContextProvider,
  useListContext,
  useResourceContext,
  useTranslate,
  type RaRecord,
} from "ra-core";
import { Link } from "react-router";
import {
  Plus,
  ChevronRight,
  Rows3,
  ListFilter,
  SearchX,
  RotateCcw,
} from "lucide-react";
import { Create } from "@/components/admin/create";
import { CreateButton } from "@/components/admin/create-button";
import { DataTable } from "@/components/admin/data-table";
import { DeleteButton } from "@/components/admin/delete-button";
import { Edit } from "@/components/admin/edit";
import { EditButton } from "@/components/admin/edit-button";
import { ExportButton } from "@/components/admin/export-button";
import { FilterButton } from "@/components/admin/filter-form";
import { List } from "@/components/admin/list";
import { SearchInput } from "@/components/admin/search-input";
import { Show } from "@/components/admin/show";
import { SimpleForm, FormToolbar } from "@/components/admin/simple-form";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { TopToolbar } from "@/components/atomic-crm/layout/TopToolbar";
import type { FieldDef, ResourceDef } from "../resources/schema";
import { getResourceDef } from "../resources/registry";
import { ChildSections } from "./ChildSection";
import { FieldInput } from "./FieldInput";
import { FieldValue } from "./FieldValue";
import { useLabel, useDdcLocale, customerHeading } from "./labels";
import {
  designRows,
  isDesignPreview,
  canvasTarget,
  DesignHeading,
  columnSize,
  blockSize,
  groupsFor,
  usePageDesign,
  type Panel,
} from "../pages/pageDesign";

function useDesignedFields(def: ResourceDef, panel: Panel) {
  const design = usePageDesign(def.name);
  const fields = new Map(def.fields.map((f) => [f.source, f]));
  const defaults = groupsFor(def.name).find((g) => g.key === panel)?.rows;
  if (!defaults || !design[panel])
    return {
      design,
      fields: def.fields.filter((f) =>
        panel === "form" ? !f.readOnly : f.list,
      ),
    };
  return {
    design,
    fields: designRows(defaults, design[panel])
      .filter((row) => row.visible)
      .map((row) => {
        const f = fields.get(row.id)!;
        const label =
          row.label === f.label.th ? f.label : { th: row.label, en: row.label };
        return { ...f, label, wide: row.wide };
      }),
  };
}

export interface ResourceExtensions {
  /** Extra buttons in the list toolbar (import, Excel export...) */
  listActions?: ComponentType;
  /** Panel rendered at the top of the show page (workflow actions, warnings) */
  showPanel?: ComponentType;
  /** Extra content below the creation form fields (duplicate warning...) */
  formExtras?: ComponentType;
  /** Rows that may not be edited any more (e.g. locked quotations) */
  isLocked?: (record: RaRecord) => boolean;
  /** Replaces the list content (e.g. calendar) when it returns a node */
  listAside?: ReactNode;
}

const FormFields = ({
  def,
  mode,
}: {
  def: ResourceDef;
  mode: "create" | "edit";
}) => {
  const { design, fields } = useDesignedFields(def, "form");
  const translate = useTranslate();
  const grid =
    design.columns === 1
      ? ""
      : design.columns === 3
        ? "md:grid-cols-3"
        : "md:grid-cols-2";
  return (
    <div
      className={`ddc-entry-grid grid w-full min-w-0 gap-x-8 gap-y-5 ${grid}`}
    >
      <p className="col-span-full text-xs leading-relaxed text-muted-foreground">
        {translate("ddc.input.form_hint")}
      </p>
      {fields
        .filter((f) => !f.readOnly && !(mode === "create" && f.hideOnCreate))
        .map((f) => {
          const size = design.form?.find((row) => row.id === f.source);
          return (
            <div
              key={f.source}
              {...canvasTarget(def.name, "form", f.source)}
              style={blockSize(size)}
              className={[
                "min-w-0",
                (f.wide ?? (f.type === "textarea" || f.type === "json"))
                  ? "md:col-span-full"
                  : "",
                size?.height ? "ddc-sized-field" : "",
              ].join(" ")}
            >
              <FieldInput field={f} />
            </div>
          );
        })}
    </div>
  );
};

const parentRedirect =
  (def: ResourceDef) =>
  (_resource?: string, id?: unknown, data?: Record<string, unknown>) => {
    // Documents return to the record they are attached to
    if (data?.entity_type && data?.entity_id != null) {
      return `${String(data.entity_type)}/${String(data.entity_id)}/show`;
    }
    if (def.parent && data?.[def.parent.target] != null) {
      return `${def.parent.resource}/${String(data[def.parent.target])}/show`;
    }
    return `${def.name}/${String(id)}/show`;
  };

const defaultValuesOf = (def: ResourceDef) =>
  Object.fromEntries(
    def.fields
      .filter((f) => f.defaultValue !== undefined)
      .map((f) => [f.source, f.defaultValue]),
  );

export const makeGenericCreate = (
  def: ResourceDef,
  ext: ResourceExtensions = {},
) => {
  const GenericCreate = () => (
    <Create redirect={parentRedirect(def)}>
      <SimpleForm
        defaultValues={defaultValuesOf(def)}
        className="ddc-record-form max-w-5xl"
        toolbar={<FormToolbar className="ddc-save-bar" />}
      >
        <FormFields def={def} mode="create" />
        {ext.formExtras ? <ext.formExtras /> : null}
      </SimpleForm>
    </Create>
  );
  return GenericCreate;
};

export const makeGenericEdit = (
  def: ResourceDef,
  ext: ResourceExtensions = {},
) => {
  const GenericEdit = () => (
    <Edit
      title={<FormRecordTitle def={def} />}
      redirect={parentRedirect(def)}
      mutationMode="pessimistic"
    >
      <SimpleForm
        className="ddc-record-form max-w-5xl"
        toolbar={<FormToolbar className="ddc-save-bar" />}
      >
        <FormFields def={def} mode="edit" />
        {ext.formExtras ? <ext.formExtras /> : null}
      </SimpleForm>
    </Edit>
  );
  return GenericEdit;
};

/** Long source notes remain in the field; the heading uses only its first line. */
function FormRecordTitle({ def }: { def: ResourceDef }) {
  const record = useRecordContext();
  const label = useLabel();
  const locale = useDdcLocale();
  const value = record?.[def.recordRepresentation];
  const rawFirstLine = String(
    def.name === "companies" &&
      record &&
      (!value || /^ERP_Code_/i.test(String(value)))
      ? [record.customer_code, customerHeading(value, locale)]
          .filter(Boolean)
          .join(" · ")
      : (value ?? ""),
  )
    .split(/\r?\n/)[0]
    .trim();
  const text =
    rawFirstLine.length > 80 ? `${rawFirstLine.slice(0, 77)}...` : rawFirstLine;
  return (
    <span className="line-clamp-2" title={text}>
      {label(def.label.one)} {text}
    </span>
  );
}

const ShowActions = ({
  def,
  ext,
}: {
  def: ResourceDef;
  ext: ResourceExtensions;
}) => {
  const record = useRecordContext();
  const locked = record && ext.isLocked ? ext.isLocked(record) : false;
  const { canAccess: canEdit } = useCanAccess({
    resource: def.name,
    action: "edit",
    record,
  });
  const { canAccess: canDelete } = useCanAccess({
    resource: def.name,
    action: "delete",
    record,
  });
  if (def.readOnly) return null;
  return (
    <TopToolbar className="min-w-0 flex-wrap">
      {canEdit && !locked ? <EditButton /> : null}
      {canDelete && !locked ? (
        <DeleteButton
          redirect={
            def.parent && record?.[def.parent.target] != null
              ? `/${def.parent.resource}/${String(record[def.parent.target])}/show`
              : "list"
          }
        />
      ) : null}
    </TopToolbar>
  );
};

/** True when the record shown may not be changed any more (children included). */
export const ParentLockedContext = createContext(false);

const ShowBody = ({
  def,
  ext,
}: {
  def: ResourceDef;
  ext: ResourceExtensions;
}) => {
  const label = useLabel();
  const record = useRecordContext();
  const locked = Boolean(record && ext.isLocked?.(record));
  return (
    <ParentLockedContext.Provider value={locked}>
      <div className="flex flex-col gap-4">
        {ext.showPanel ? <ext.showPanel /> : null}
        <ChildSections
          def={def}
          details={
            <Card>
              <CardContent className="pt-6">
                <dl className="ddc-record-fields grid gap-x-8 md:grid-cols-2 xl:grid-cols-3">
                  {def.fields.map((f) => (
                    <div
                      key={f.source}
                      className={
                        f.wide || f.type === "textarea" || f.type === "json"
                          ? "md:col-span-2 xl:col-span-3"
                          : ""
                      }
                    >
                      <dt className="text-xs font-medium text-muted-foreground">
                        {label(f.label)}
                      </dt>
                      <dd className="mt-0.5 text-sm">
                        <FieldValue field={f} />
                      </dd>
                    </div>
                  ))}
                </dl>
              </CardContent>
            </Card>
          }
        />
      </div>
    </ParentLockedContext.Provider>
  );
};

export const makeGenericShow = (
  def: ResourceDef,
  ext: ResourceExtensions = {},
) => {
  const GenericShow = () => (
    <Show
      title={
        def.name === "companies" ? <FormRecordTitle def={def} /> : undefined
      }
      actions={<ShowActions def={def} ext={ext} />}
    >
      <ShowBody def={def} ext={ext} />
    </Show>
  );
  return GenericShow;
};

const ListActions = ({
  def,
  ext,
}: {
  def: ResourceDef;
  ext: ResourceExtensions;
}) => (
  <TopToolbar className="min-w-0 flex-wrap">
    {def.fields.some((f) => f.filter) ? <FilterButton /> : null}
    {ext.listActions ? <ext.listActions /> : null}
    <CanAccess resource={def.name} action="export">
      <ExportButton />
    </CanAccess>
    {!def.readOnly ? (
      <CanAccess resource={def.name} action="create">
        <CreateButton />
      </CanAccess>
    ) : null}
  </TopToolbar>
);

function RegisterHeading({ def }: { def: ResourceDef }) {
  const { total, isPending } = useListContext();
  const label = useLabel();
  return (
    <span className="ddc-register-title">
      {label(def.label.many)}
      {!isPending && total != null && <span>{total.toLocaleString()}</span>}
    </span>
  );
}

function RegisterTools({
  expanded,
  onChange,
}: {
  expanded: boolean;
  onChange?: (expanded: boolean) => void;
}) {
  const { setFilters, filterValues, total, isPending, error, refetch } =
    useListContext();
  const filtered = Object.values(filterValues ?? {}).some(
    (v) => v != null && v !== "",
  );
  const label = useLabel();
  if (isPending)
    return (
      <p className="ddc-empty" role="status">
        {label({ th: "กำลังโหลดข้อมูล…", en: "Loading records…" })}
      </p>
    );
  if (error)
    return (
      <div role="alert" className="ddc-empty">
        {label({
          th: "โหลดข้อมูลไม่สำเร็จ",
          en: "Records could not be loaded",
        })}
        <Button variant="outline" onClick={() => void refetch()}>
          {label({ th: "ลองอีกครั้ง", en: "Retry" })}
        </Button>
      </div>
    );
  return (
    <>
      {(filtered || onChange) && (
        <div className="ddc-register-tools">
          {filtered && (
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setFilters({}, {})}
            >
              <RotateCcw />
              {label({ th: "ล้างตัวกรองทั้งหมด", en: "Clear all filters" })}
            </Button>
          )}
          {onChange && !!total && (
            <button
              type="button"
              className="ddc-view-switch hidden md:inline-flex"
              aria-pressed={expanded}
              onClick={() => onChange(!expanded)}
            >
              {expanded ? <ListFilter /> : <Rows3 />}
              {expanded
                ? label({ th: "ดูคอลัมน์หลัก", en: "Key columns" })
                : label({ th: "ดูทุกคอลัมน์", en: "All columns" })}
            </button>
          )}
        </div>
      )}
      {total === 0 && (
        <div className="ddc-empty" role="status">
          <SearchX aria-hidden="true" />
          <strong>
            {filtered
              ? label({
                  th: "ไม่พบรายการที่ตรงกับตัวกรอง",
                  en: "No matching records",
                })
              : label({ th: "ยังไม่มีรายการ", en: "No records yet" })}
          </strong>
          {filtered && (
            <span>
              {label({
                th: "ลองเปลี่ยนคำค้นหรือเลือกกลุ่มอื่น",
                en: "Try another search or change the filters",
              })}
            </span>
          )}
        </div>
      )}
    </>
  );
}

function MobileRecords({
  def,
  fields,
}: {
  def: ResourceDef;
  fields: FieldDef[];
}) {
  const { data } = useListContext();
  const label = useLabel();
  const first =
    fields.find((f) => f.source === def.recordRepresentation) ?? fields[0];
  return (
    <div className="ddc-record-cards md:hidden">
      {data?.map((record) => (
        <RecordContextProvider key={record.id} value={record}>
          <article>
            <Link to={`/${def.name}/${encodeURIComponent(record.id)}/show`}>
              <span>
                {
                  String(
                    record[first?.source ?? def.recordRepresentation] ||
                      record[def.recordRepresentation] ||
                      label(def.label.one) + " #" + record.id,
                  ).split("\n")[0]
                }
              </span>
              <ChevronRight aria-hidden="true" />
            </Link>
            <dl>
              {fields
                .filter(
                  (f) =>
                    f !== first &&
                    record[f.source] != null &&
                    record[f.source] !== "",
                )
                .slice(0, 4)
                .map((f) => (
                  <div key={f.source}>
                    <dt>{label(f.label)}</dt>
                    <dd>
                      <FieldValue field={f} />
                    </dd>
                  </div>
                ))}
            </dl>
          </article>
        </RecordContextProvider>
      ))}
    </div>
  );
}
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
function CustomerName() {
  const row = useRecordContext();
  const locale = useDdcLocale();
  if (!row) return null;
  const name = String(row.name ?? "");
  return (
    <div className="ddc-contact-name">
      <strong>{customerHeading(name, locale)}</strong>
      {row.custom_fields?.d365_master?.customer_account &&
        row.custom_fields.d365_master.customer_account !==
          row.customer_code && (
          <small>D365: {row.custom_fields.d365_master.customer_account}</small>
        )}
      {(row.customer_code || /^ERP_Code_/i.test(name)) && (
        <small>{row.customer_code || name.replace(/^ERP_Code_/i, "")}</small>
      )}
    </div>
  );
}

export const makeGenericList = (
  def: ResourceDef,
  ext: ResourceExtensions = {},
) => {
  const GenericList = () => {
    const label = useLabel();
    const { fields, design } = useDesignedFields(def, "table");
    const [expanded, setExpanded] = useState(false);
    const compact =
      def.name === "companies" && !design.table?.length && !isDesignPreview;
    const visibleFields =
      compact && !expanded
        ? keyCustomerFields.flatMap((source) =>
            fields.filter((f) => f.source === source),
          )
        : fields;
    const hint =
      def.name === "companies"
        ? label({
            th: "ชื่อ รหัสลูกค้า จังหวัด หรือเบอร์โทร",
            en: "Name, customer ID, province or phone",
          })
        : label({ th: "ค้นหาในรายการ", en: "Search this list" });
    const filters = [
      ...(def.searchFields?.length
        ? [
            <SearchInput
              key="q"
              source="q"
              alwaysOn
              placeholder={hint}
              aria-label={hint}
              className="ddc-list-query"
            />,
          ]
        : []),
      ...def.fields
        .filter((f) => f.filter)
        .map((f) => <FieldInput key={f.source} field={f} asFilter />),
    ];
    return (
      <section className="ddc-resource-list">
        <List
          title={<RegisterHeading def={def} />}
          sort={def.sort}
          filters={filters}
          actions={<ListActions def={def} ext={ext} />}
          perPage={25}
        >
          {ext.listAside}
          <RegisterTools
            expanded={expanded}
            onChange={compact ? setExpanded : undefined}
          />
          {def.name !== "companies" && (
            <MobileRecords def={def} fields={fields} />
          )}
          <div className="hidden md:block">
            <DataTable rowClick="show" empty={null} bulkActionButtons={false}>
              {visibleFields.map((f) => (
                <DataTable.Col
                  key={f.source}
                  source={f.source}
                  designTarget={canvasTarget(def.name, "table", f.source)}
                  headerHeight={design.headerHeight}
                  columnStyle={columnSize(
                    design.table?.find((row) => row.id === f.source)?.width,
                  )}
                  label={label(f.label)}
                  disableSort={f.type === "json"}
                  render={() =>
                    compact && !expanded && f.source === "name" ? (
                      <CustomerName />
                    ) : def.name === "companies" && f.source === "province" ? (
                      <CustomerProvince field={f} />
                    ) : (
                      <FieldValue field={f} />
                    )
                  }
                />
              ))}
            </DataTable>
          </div>
        </List>
      </section>
    );
  };
  return GenericList;
};

/** Button opening the creation form of a child record, prefilled with its parent. */
export const AddChildButton = ({
  resource,
  target,
  label,
}: {
  resource: string;
  target: string;
  label?: string;
}) => {
  const record = useRecordContext();
  const createPath = useCreatePath();
  const parentResource = useResourceContext();
  const { canAccess } = useCanAccess({ resource, action: "create" });
  const { canAccess: canEditParent } = useCanAccess({
    resource: parentResource ?? resource,
    action: "edit",
    record,
  });
  const parentLocked = useContext(ParentLockedContext);
  if (!record || !canAccess || !canEditParent || parentLocked) return null;
  const prefill: Record<string, unknown> = { [target]: record.id };
  const childDef = getResourceDef(resource);
  if (childDef) {
    for (const shared of ["company_id", "contact_id", "deal_id", "rfq_id"]) {
      if (
        shared !== target &&
        record[shared] != null &&
        childDef.fields.some((f) => f.source === shared)
      ) {
        prefill[shared] = record[shared];
      }
    }
  }
  const to = `${createPath({ resource, type: "create" })}?source=${encodeURIComponent(
    JSON.stringify(prefill),
  )}`;
  return (
    <Button
      variant="outline"
      size="sm"
      nativeButton={false}
      render={<Link to={to} />}
    >
      <Plus className="size-4" />
      {label}
    </Button>
  );
};

export const SectionCard = ({
  title,
  action,
  children,
}: {
  title: string;
  action?: ReactNode;
  children: ReactNode;
}) => (
  <Card>
    <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0">
      <CardTitle className="text-base">
        <DesignHeading>{title}</DesignHeading>
      </CardTitle>
      {action}
    </CardHeader>
    <CardContent>{children}</CardContent>
  </Card>
);

export const makeGenericResource = (
  def: ResourceDef,
  ext: ResourceExtensions = {},
) => ({
  list: def.childOnly ? undefined : makeGenericList(def, ext),
  create: def.readOnly ? undefined : makeGenericCreate(def, ext),
  edit: def.readOnly ? undefined : makeGenericEdit(def, ext),
  show: makeGenericShow(def, ext),
  icon: def.icon,
  recordRepresentation: (record: Record<string, unknown>) => {
    const firstLine = String(record?.[def.recordRepresentation] ?? "")
      .split(/\r?\n/)[0]
      .trim();
    return firstLine.length > 80 ? `${firstLine.slice(0, 77)}...` : firstLine;
  },
});
