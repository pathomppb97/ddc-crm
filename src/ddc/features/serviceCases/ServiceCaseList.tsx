import {
  CanAccess,
  RecordContextProvider,
  useGetList,
  useListContext,
  type RaRecord,
} from "ra-core";
import { SalesLink } from "../../desktop/SalesLink";
import { Link } from "react-router";
import { Plus, SearchX, ShieldCheck } from "lucide-react";
import { ExportButton } from "@/components/admin/export-button";
import { FilterButton } from "@/components/admin/filter-form";
import { List } from "@/components/admin/list";
import { ReferenceField } from "@/components/admin/reference-field";
import { SearchInput } from "@/components/admin/search-input";
import { TopToolbar } from "@/components/atomic-crm/layout/TopToolbar";
import { Button } from "@/components/ui/button";
import { getResourceDef } from "../../resources/registry";
import { SalesRegister } from "../../desktop/SalesDetails";
import { useDesktop } from "../../desktop/useDesktop";
import { FieldInput } from "../../ui/FieldInput";
import { dateText, useText } from "../fulfillment/presentation";
import { CaseStatusBadge, OverdueBadge, PriorityText } from "./CaseBadges";
import {
  bangkokDay,
  CASE_TABS,
  caseSoNumber,
  countByTab,
  isOverdue,
  tabForFilter,
} from "./serviceCaseLogic";

const def = getResourceDef("service_cases");
const FILTER_FIELDS = (def?.fields ?? []).filter(
  (field) => field.filter && field.source !== "status",
);

/** Complaints register with status tabs, SO link and overdue (SLA) flags. */
export const ServiceCaseList = () => {
  const t = useText();
  const desktop = useDesktop();
  const hint = t(
    "เลขที่เรื่อง หัวข้อ หรือเลขอ้างอิง",
    "Case no., subject or ref",
  );
  return (
    <section className="ddc-resource-list">
      <List
        disableBreadcrumb={desktop}
        title={<CaseHeading />}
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
        actions={<CaseActions />}
      >
        <SalesRegister def={def!}>
          <CaseTabs />
          <CaseRows />
        </SalesRegister>
      </List>
    </section>
  );
};

function CaseHeading() {
  const t = useText();
  const desktop = useDesktop();
  const { total, isPending } = useListContext();
  if (desktop)
    return (
      <span className="ag-title">
        {t("บริการและข้อร้องเรียน", "Service & claims")}
      </span>
    );
  return (
    <span className="ddc-register-title">
      {t("ข้อร้องเรียนและงานบริการ", "Complaints and service cases")}
      {!isPending && total != null && <span>{total.toLocaleString()}</span>}
    </span>
  );
}

function CaseActions() {
  const t = useText();
  return (
    <TopToolbar className="min-w-0 flex-wrap">
      {FILTER_FIELDS.length ? <FilterButton /> : null}
      <CanAccess resource="service_cases" action="export">
        <ExportButton className="min-h-11 cursor-pointer" />
      </CanAccess>
      <CanAccess resource="service_cases" action="create">
        <Button
          className="min-h-11 gap-2"
          nativeButton={false}
          render={<Link to="/service_cases/create" />}
        >
          <Plus aria-hidden="true" />
          {t("รับเรื่องใหม่", "New case")}
        </Button>
      </CanAccess>
    </TopToolbar>
  );
}

function CaseTabs() {
  const t = useText();
  const { filterValues, displayedFilters, setFilters } = useListContext();
  const { status, ...others } = filterValues ?? {};
  const active = tabForFilter(status);
  // Counts follow the other filters but ignore the status tab itself.
  const { data } = useGetList("service_cases", {
    filter: others,
    pagination: { page: 1, perPage: 1000 },
    sort: { field: "id", order: "ASC" },
  });
  const counts = data ? countByTab(data) : null;
  return (
    <div
      role="tablist"
      aria-label={t("สถานะเรื่อง", "Case status")}
      className="flex gap-1.5 overflow-x-auto pb-2"
    >
      {CASE_TABS.map((tab) => (
        <Button
          key={tab.id}
          type="button"
          role="tab"
          aria-selected={active === tab.id}
          variant={active === tab.id ? "secondary" : "ghost"}
          className="min-h-11 shrink-0 gap-1.5"
          onClick={() =>
            setFilters(
              tab.statuses ? { ...others, status: tab.statuses } : others,
              // Keep the other filter inputs on screen while switching tabs.
              displayedFilters ?? {},
            )
          }
        >
          {t(tab.th, tab.en)}
          {counts ? (
            <span className="rounded-full bg-muted px-1.5 text-xs tabular-nums text-muted-foreground">
              {counts[tab.id]}
            </span>
          ) : null}
        </Button>
      ))}
    </div>
  );
}

function CaseRows() {
  const t = useText();
  const { data, isPending, error, refetch, filterValues, setFilters } =
    useListContext();
  if (isPending)
    return (
      <p className="ddc-empty" role="status">
        {t("กำลังโหลดข้อร้องเรียน…", "Loading cases…")}
      </p>
    );
  if (error)
    return (
      <div className="ddc-empty" role="alert">
        {t("โหลดข้อมูลไม่สำเร็จ", "Cases could not be loaded")}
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
          <ShieldCheck aria-hidden="true" />
        )}
        <strong>
          {filtered
            ? t("ไม่มีเรื่องในสถานะหรือตัวกรองนี้", "No cases match")
            : t("ยังไม่มีข้อร้องเรียน", "No cases yet")}
        </strong>
        <span>
          {t(
            "รับเรื่องใหม่ได้จากปุ่มด้านบน หรือกด “แจ้งปัญหา” จากหน้า SO",
            "Log a case above, or use “Report issue” on an SO",
          )}
        </span>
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
  const today = bangkokDay();
  return (
    <ul className="divide-y rounded-xl border bg-card">
      {data.map((record) => (
        <RecordContextProvider key={record.id} value={record}>
          <CaseRow record={record} today={today} />
        </RecordContextProvider>
      ))}
    </ul>
  );
}

function CaseRow({ record, today }: { record: RaRecord; today: string }) {
  const t = useText();
  const desktop = useDesktop();
  const so = caseSoNumber(record);
  return (
    <li className="grid gap-2 p-4 md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_auto] md:items-center">
      <div className="min-w-0">
        <Link
          to={`/service_cases/${encodeURIComponent(String(record.id))}/show`}
          className="flex min-h-11 flex-col justify-center rounded-md hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          <span className="text-xs text-muted-foreground tabular-nums">
            {record.case_no || t("ยังไม่มีเลขที่", "No case no.")}
          </span>
          <span className="truncate font-semibold">
            {record.subject || "—"}
          </span>
        </Link>
        <p className="truncate text-sm">
          <ReferenceField
            source="company_id"
            reference="companies"
            link={desktop ? "show" : false}
          />
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <CaseStatusBadge status={record.status} />
        <PriorityText priority={record.priority} />
        {so ? (
          <span className="rounded-md border px-2 py-0.5 text-xs tabular-nums">
            SO {so}
          </span>
        ) : null}
      </div>
      <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground md:justify-end">
        <span>
          {t("รับเรื่อง", "Received")}{" "}
          {record.received_date ? dateText(record.received_date, t) : "—"}
        </span>
        {record.due_date ? (
          <span>
            · {t("กำหนดตอบ", "Due")} {dateText(record.due_date, t)}
          </span>
        ) : null}
        {isOverdue(record, today) ? <OverdueBadge /> : null}
        {desktop && (
          <SalesLink
            resource="service_cases"
            id={record.id}
            label={t("ดูเคส", "View case")}
          />
        )}
      </div>
    </li>
  );
}
