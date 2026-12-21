import { ActionDetails } from "../desktop/ActionItems";
import { useDesktop } from "../desktop/useDesktop";
import { SalesCase, SalesProject } from "../desktop/SalesDetails";
import { SalesQuote } from "../desktop/SalesQuote";
import {
  createContext,
  useContext,
  useState,
  type ComponentType,
  type ReactNode,
} from "react";
import {
  useCanAccess,
  useCreatePath,
  useRecordContext,
  useResourceContext,
  useTranslate,
  type RaRecord,
} from "ra-core";
import { Link } from "react-router";
import { Plus } from "lucide-react";
import { Create } from "@/components/admin/create";
import { DeleteButton } from "@/components/admin/delete-button";
import { Edit } from "@/components/admin/edit";
import { EditButton } from "@/components/admin/edit-button";
import { Show } from "@/components/admin/show";
import { SimpleForm, FormToolbar } from "@/components/admin/simple-form";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { TopToolbar } from "@/components/atomic-crm/layout/TopToolbar";
import type { ImportResource } from "../domain/importValidation";
import type { ResourceDef } from "../resources/schema";
import { getResourceDef } from "../resources/registry";
import { ChildSections } from "./ChildSection";
import { FieldInput } from "./FieldInput";
import { FieldValue } from "./FieldValue";
import { makeGenericList } from "./GenericList";
import { useLabel, useDdcLocale, customerHeading } from "./labels";
import {
  isDesignPreview,
  canvasTarget,
  DesignHeading,
  blockSize,
} from "../pages/pageDesign";
import { useDesignedFields } from "./useDesignedFields";

export { makeGenericList };

export interface ResourceExtensions {
  /** Spreadsheet import offered in the list overflow menu */
  importResource?: ImportResource;
  /** Panel rendered at the top of the show page (workflow actions, warnings) */
  showPanel?: ComponentType;
  /** Extra content below the creation form fields (duplicate warning...) */
  formExtras?: ComponentType;
  /** Rows that may not be edited any more (e.g. locked quotations) */
  isLocked?: (record: RaRecord) => boolean;
  /** Replaces the list content (e.g. calendar) when it returns a node */
  listAside?: ReactNode;
  /** Set false when listAside already offers its own chip row */
  statusChips?: boolean;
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
  const GenericCreate = () => {
    // Keep an open form mounted across viewport changes to preserve unsaved lines.
    const isWide = useDesktop();
    const [desktopEditor] = useState(isWide);
    return desktopEditor && !isDesignPreview && def.name === "quotations" ? (
      <SalesQuote def={def} />
    ) : (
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
  };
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
  const desktop = useDesktop();
  if (record && desktop && !isDesignPreview && def.name === "action_items")
    return <ActionDetails row={record} />;
  return (
    <ParentLockedContext.Provider value={locked}>
      <div className="flex flex-col gap-4">
        {desktop && record && def.name === "service_cases" && <SalesCase />}
        {desktop && record && def.name === "dev_projects" && <SalesProject />}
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
  const GenericShow = () => {
    const desktop = useDesktop(),
      label = useLabel();
    const field = desktop && ["companies", "products"].includes(def.name);
    const title =
      def.name === "action_items"
        ? label({ th: "รายละเอียดงานติดตาม", en: "Task details" })
        : def.name === "service_cases"
          ? label({ th: "บริการและข้อร้องเรียน", en: "Service & claims" })
          : def.name === "dev_projects"
            ? label({ th: "โครงการพัฒนาสินค้า", en: "Product development" })
            : null;
    return (
      <Show
        disableBreadcrumb={field || Boolean(desktop && title)}
        className={field ? "fd-show-heading" : undefined}
        title={
          field ? (
            def.name === "companies" ? (
              "Customer 360°"
            ) : (
              label({ th: "รายละเอียดสินค้า", en: "Product details" })
            )
          ) : desktop && title ? (
            <span className="ag-title">{title}</span>
          ) : def.name === "companies" ? (
            <FormRecordTitle def={def} />
          ) : undefined
        }
        actions={<ShowActions def={def} ext={ext} />}
      >
        <ShowBody def={def} ext={ext} />
      </Show>
    );
  };
  return GenericShow;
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
