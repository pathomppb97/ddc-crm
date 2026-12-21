import {
  CanAccess,
  RecordContextProvider,
  useListContext,
  useRecordContext,
  type RaRecord,
} from "ra-core";
import { Link } from "react-router";
import {
  CircleCheck,
  CircleHelp,
  CircleOff,
  PackageSearch,
  Plus,
  SearchX,
  type LucideIcon,
} from "lucide-react";
import { FilterButton } from "@/components/admin/filter-form";
import { List } from "@/components/admin/list";
import { ReferenceField } from "@/components/admin/reference-field";
import { SearchInput } from "@/components/admin/search-input";
import { TopToolbar } from "@/components/atomic-crm/layout/TopToolbar";
import { Button } from "@/components/ui/button";
import { getResourceDef } from "../../resources/registry";
import { FieldInput } from "../../ui/FieldInput";
import { PartImagesPanel } from "../PartImages";
import { makeImportExportActions } from "../SpreadsheetImport";
import { dateText, useText, type Translate } from "../fulfillment/presentation";
import { productStatus, type ProductStatusView } from "./productStatus";
import { useDesktop } from "../../desktop/useDesktop";
import { FieldProduct } from "../../desktop/FieldProduct";

const def = getResourceDef("products");
const FILTER_FIELDS = (def?.fields ?? []).filter((field) => field.filter);
const ImportExport = makeImportExportActions("products");

/** Products master register with D365 status and last sync time. */
export const ProductMasterList = () => {
  const t = useText();
  const hint = t("รหัส ชื่อ หรือวัสดุ", "Part number, name or material");
  return (
    <section className="ddc-resource-list">
      <List
        title={<ProductHeading />}
        sort={def?.sort}
        perPage={25}
        filters={[
          <SearchInput
            key="q"
            source="q"
            alwaysOn
            placeholder={hint}
            aria-label={hint}
            className="ddc-list-query"
          />,
          ...FILTER_FIELDS.map((field) => (
            <FieldInput key={field.source} field={field} asFilter />
          )),
        ]}
        actions={<ProductActions />}
      >
        <ProductRows />
      </List>
    </section>
  );
};

function ProductHeading() {
  const t = useText();
  const { total, isPending } = useListContext();
  return (
    <span className="ddc-register-title">
      {t("ข้อมูลหลักสินค้า", "Product master")}
      {!isPending && total != null && <span>{total.toLocaleString()}</span>}
    </span>
  );
}

function ProductActions() {
  const t = useText();
  return (
    <TopToolbar className="min-w-0 flex-wrap">
      {FILTER_FIELDS.length ? <FilterButton /> : null}
      <ImportExport />
      <CanAccess resource="products" action="create">
        <Button
          className="min-h-11 gap-2"
          nativeButton={false}
          render={<Link to="/products/create" />}
        >
          <Plus aria-hidden="true" />
          {t("เพิ่มสินค้า", "Add product")}
        </Button>
      </CanAccess>
    </TopToolbar>
  );
}

const STATE_LOOK: Record<
  ProductStatusView["state"],
  { icon: LucideIcon; tone: string; th: string; en: string }
> = {
  active: {
    icon: CircleCheck,
    tone: "bg-emerald-100 text-emerald-900",
    th: "ใช้งาน",
    en: "Active",
  },
  inactive: {
    icon: CircleOff,
    tone: "bg-muted text-muted-foreground",
    th: "ยกเลิก/ไม่ใช้งาน",
    en: "Inactive",
  },
  unknown: {
    icon: CircleHelp,
    tone: "bg-amber-100 text-amber-900",
    th: "ยังไม่ทราบสถานะ",
    en: "Status unknown",
  },
};

function statusSource(view: ProductStatusView, t: Translate) {
  if (view.reason === "cancelled_name")
    return t("ชื่อสินค้ามี “(ยกเลิก)”", "Name marked “(ยกเลิก)”");
  if (view.d365Status)
    return `D365${view.environment === "test" ? " TEST" : ""}: ${view.d365Status}`;
  return t("ยังไม่ซิงก์กับ D365", "Not synced with D365");
}

export function ProductStatusBadge({ view }: { view: ProductStatusView }) {
  const t = useText();
  const look = STATE_LOOK[view.state];
  const Icon = look.icon;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${look.tone}`}
    >
      <Icon className="size-3.5" aria-hidden="true" />
      {t(look.th, look.en)}
    </span>
  );
}

function ProductRows() {
  const t = useText();
  const { data, isPending, error, refetch, filterValues, setFilters } =
    useListContext();
  if (isPending)
    return (
      <p className="ddc-empty" role="status">
        {t("กำลังโหลดสินค้า…", "Loading products…")}
      </p>
    );
  if (error)
    return (
      <div className="ddc-empty" role="alert">
        {t("โหลดข้อมูลไม่สำเร็จ", "Products could not be loaded")}
        <Button
          variant="outline"
          className="min-h-11"
          onClick={() => void refetch()}
        >
          {t("ลองอีกครั้ง", "Retry")}
        </Button>
      </div>
    );
  if (!data?.length) {
    const filtered = Object.keys(filterValues ?? {}).length > 0;
    return (
      <div className="ddc-empty" role="status">
        {filtered ? (
          <SearchX aria-hidden="true" />
        ) : (
          <PackageSearch aria-hidden="true" />
        )}
        <strong>
          {filtered
            ? t("ไม่พบสินค้าที่ตรงกับตัวกรอง", "No matching products")
            : t("ยังไม่มีสินค้า", "No products yet")}
        </strong>
        {filtered ? (
          <Button
            variant="outline"
            className="min-h-11"
            onClick={() => setFilters({}, {})}
          >
            {t("ล้างตัวกรอง", "Clear filters")}
          </Button>
        ) : null}
      </div>
    );
  }
  return (
    <ul className="divide-y rounded-xl border bg-card">
      {data.map((record) => (
        <RecordContextProvider key={record.id} value={record}>
          <ProductRow record={record} />
        </RecordContextProvider>
      ))}
    </ul>
  );
}

function ProductRow({ record }: { record: RaRecord }) {
  const t = useText();
  const view = productStatus(record);
  const inactive = view.state === "inactive";
  return (
    <li
      className={`grid gap-2 p-4 md:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_minmax(0,1fr)] md:items-center ${
        inactive ? "bg-muted/40" : ""
      }`}
    >
      <Link
        to={`/products/${encodeURIComponent(String(record.id))}/show`}
        className="flex min-h-11 min-w-0 flex-col justify-center rounded-md hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        <span className="text-xs text-muted-foreground tabular-nums">
          {record.part_number || "—"}
        </span>
        <span
          className={`truncate font-semibold ${
            inactive ? "text-muted-foreground" : ""
          }`}
        >
          {record.name || "—"}
        </span>
      </Link>
      <p className="truncate text-sm">
        {record.node_id != null ? (
          <ReferenceField
            source="node_id"
            reference="product_hierarchy_nodes"
            link={false}
          />
        ) : (
          <span className="text-muted-foreground">
            {t("ยังไม่จัดตระกูล", "Not classified")}
          </span>
        )}
      </p>
      <div className="flex flex-col gap-1 text-sm md:items-end">
        <ProductStatusBadge view={view} />
        <span className="text-xs text-muted-foreground">
          {statusSource(view, t)}
          {view.syncedAt
            ? ` · ${t("ซิงก์", "Synced")} ${dateText(
                view.syncedAt,
                t,
                view.syncedAt.length > 10,
              )}`
            : ""}
        </span>
      </div>
    </li>
  );
}

/** Show-page panel: the same D365 status line as the register. */
export function ProductStatusPanel() {
  const record = useRecordContext();
  const t = useText();
  if (!record) return null;
  const view = productStatus(record);
  return (
    <div className="flex flex-wrap items-center gap-2 rounded-xl border bg-card p-4 text-sm">
      <span className="font-medium">{t("สถานะสินค้า", "Product status")}</span>
      <ProductStatusBadge view={view} />
      <span className="text-muted-foreground">
        {statusSource(view, t)}
        {view.syncedAt
          ? ` · ${t("ซิงก์ล่าสุด", "Last synced")} ${dateText(
              view.syncedAt,
              t,
              view.syncedAt.length > 10,
            )}`
          : ""}
      </span>
    </div>
  );
}

/** Product show panel: status line above the part images. */
export const ProductShowPanel = () =>
  useDesktop() ? (
    <PartImagesPanel
      details={<FieldProduct status={<ProductStatusPanel />} />}
    />
  ) : (
    <>
      <ProductStatusPanel />
      <PartImagesPanel />
    </>
  );
