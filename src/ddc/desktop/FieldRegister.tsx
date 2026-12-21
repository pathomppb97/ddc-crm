import { useState, type ReactNode } from "react";
import { CanAccess, useListContext } from "ra-core";
import { Link } from "react-router";
import {
  ArrowLeft,
  Calendar,
  ChevronRight,
  Map as MapIcon,
  MapPin,
  Plus,
  SlidersHorizontal,
  Table2,
  User,
  UsersRound,
} from "lucide-react";
import { ListPagination } from "@/components/admin/list-pagination";
import { useDesktop } from "./useDesktop";
import { isDesignPreview } from "../pages/pageDesign";
import { FilterBar } from "../ui/FilterBar";
import { withFilter } from "../ui/listFilters";
import { customerHeading, formatMoney, useDdcLocale } from "../ui/labels";
import { useRows } from "../features/useFollowUps";
import { dateText, useText } from "../features/fulfillment/presentation";
import {
  CustomerGroupBadge,
  useCustomerGroupOptions,
} from "../features/field/CustomerGroupBadge";
import {
  customerInitials,
  salesName,
} from "../features/field/customer360/c360View";
import { useDashboardHistory } from "../providers/useDashboardHistory";
import { remoteWorkspaceEnabled } from "../providers/remoteWorkspace";
import type { ResourceDef } from "../resources/schema";
import { FieldMachine } from "./FieldMachine";
import { FieldSamples } from "./FieldSamples";
import "./Field.css";

export function FieldRegister({
  def,
  children,
}: {
  def: ResourceDef;
  children: ReactNode;
}) {
  const desktop = useDesktop();
  const t = useText();
  const [full, setFull] = useState(false);
  const { isPending, error, filterValues, setFilters, total } =
    useListContext();
  if (
    !desktop ||
    isDesignPreview ||
    !["companies", "customer_samples", "machine_models"].includes(def.name)
  )
    return children;
  if (full || error)
    return (
      <>
        <button
          type="button"
          className="fd-control"
          onClick={() => setFull(false)}
        >
          <ArrowLeft />
          {t("กลับมุมมองสรุป", "Back to overview")}
        </button>
        {children}
      </>
    );
  const advanced = (
    <button type="button" className="fd-control" onClick={() => setFull(true)}>
      <SlidersHorizontal />
      {t("ตัวกรองและตารางเต็ม", "Filters & full table")}
    </button>
  );
  const filters = Object.keys(filterValues ?? {}).length > 0;
  const tools = (
    <>
      {filters && (
        <button
          type="button"
          className="fd-control"
          onClick={() => setFilters({}, {})}
        >
          {t("ล้างตัวกรอง", "Clear filters")}
        </button>
      )}
      {advanced}
    </>
  );
  return (
    <div className="fd-screen">
      {def.name === "companies" ? (
        <Companies tools={tools} />
      ) : def.name === "machine_models" ? (
        <FieldMachine tools={tools} />
      ) : (
        <FieldSamples tools={tools} />
      )}
      {isPending && <p role="status">{t("กำลังโหลด…", "Loading…")}</p>}
      {!isPending && total === 0 && (
        <p role="status" className="ag-card p-8">
          {t("ไม่พบข้อมูลในรายการ", "No records found")}
        </p>
      )}
    </div>
  );
}

function Companies({ tools }: { tools: ReactNode }) {
  const locale = useDdcLocale();
  const t = useText();
  const [cards, setCards] = useState(false);
  const {
    data = [],
    total,
    filterValues = {},
    setFilters,
    displayedFilters,
  } = useListContext();
  const { resolveForCompany } = useCustomerGroupOptions();
  const { data: all = [] } = useRows("companies");
  const { data: staff = [] } = useRows("sales");
  const { data: activities = [] } = useRows("activities");
  const { data: history } = useDashboardHistory(remoteWorkspaceEnabled);
  const provinces = [
    ...new Set<string>(all.map((row) => row.province).filter(Boolean)),
  ].sort((a, b) => a.localeCompare(b, locale));
  const change = (key: string, value: string) =>
    setFilters(withFilter(filterValues, key, value), displayedFilters);
  const invoices = new Map<string, number>();
  for (const row of history?.rows ?? []) {
    if (
      !row.linkedCompanyId ||
      row.kind === "open_order" ||
      !Number.isFinite(row.valueExVat)
    )
      continue;
    const key = String(row.linkedCompanyId);
    invoices.set(
      key,
      (invoices.get(key) ?? 0) + Math.round(row.valueExVat * 100),
    );
  }
  const latest = new Map<string, string>();
  for (const activity of activities) {
    const key = String(activity.company_id);
    const date = activity.logged_at || activity.start_at;
    if (
      activity.status === "completed" &&
      date &&
      (!latest.has(key) || date > latest.get(key)!)
    )
      latest.set(key, date);
  }
  return (
    <>
      <header className="fd-top">
        <h1 className="ag-title">
          {t("ฐานข้อมูลลูกค้า", "Customer database")}
        </h1>
        {tools}
        <CanAccess resource="companies" action="create">
          <Link className="ag-primary" to="/companies/create">
            <Plus />
            {t("เพิ่มลูกค้า", "Add customer")}
          </Link>
        </CanAccess>
      </header>
      <div className="fd-count ag-hero">
        <UsersRound />
        <strong>{total?.toLocaleString() ?? "—"}</strong>
        {total === 1 ? "customer" : "customers"}
      </div>
      <div className="fd-controls">
        <FilterBar
          search={{
            value: String(filterValues.q ?? ""),
            placeholder: t(
              "ค้นหาชื่อลูกค้า หรือรหัสลูกค้า",
              "Customer name or code",
            ),
            onChange: (q) => change("q", q),
          }}
        />
        <label className="fd-control">
          <MapPin />
          <select
            aria-label={t("จังหวัด", "Province")}
            value={String(filterValues.province ?? "")}
            onChange={(e) => change("province", e.target.value)}
          >
            <option value="">{t("จังหวัด: ทั้งหมด", "All provinces")}</option>
            {provinces.map((p) => (
              <option key={p} value={p}>
                {p.toLowerCase() === "unknown" ? t("ไม่ระบุ", "Unknown") : p}
              </option>
            ))}
          </select>
        </label>
        <div
          className="fd-switch"
          role="group"
          aria-label={t("รูปแบบรายการ", "List view")}
        >
          <button
            type="button"
            aria-pressed={!cards}
            onClick={() => setCards(false)}
          >
            <Table2 />
            Table
          </button>
          <button
            type="button"
            aria-pressed={cards}
            onClick={() => setCards(true)}
          >
            <MapPin />
            Card
          </button>
          <Link to="/coverage">
            <MapIcon />
            Map
          </Link>
        </div>
      </div>
      <section className="fd-directory ag-card">
        <div className={cards ? "fd-cards" : "fd-rows"}>
          {!cards && (
            <div className="fd-row fd-head">
              <span>{t("ลูกค้า", "Customer")}</span>
              <span>{t("จังหวัด", "Province")}</span>
              <span>{t("ประเภทลูกค้า", "Customer group")}</span>
              <span>{t("ยอดออกบิล (บาท)", "Net billed (THB)")}</span>
              <span>{t("ติดต่อล่าสุด", "Last contact")}</span>
              <span>{t("ผู้ดูแล", "Owner")}</span>
            </div>
          )}
          {data.map((row) => {
            const group = resolveForCompany(row);
            const owner = staff.find(
              (item) => String(item.id) === String(row.sales_id),
            );
            const last = latest.get(String(row.id)) || row.last_activity_at;
            const amount = invoices.get(String(row.id));
            const name = customerHeading(row.name, locale);
            return (
              <Link
                className="fd-row"
                key={row.id}
                to={"/companies/" + encodeURIComponent(row.id) + "/show"}
              >
                <span title={name}>
                  <b className="fd-avatar">{customerInitials(row.name)}</b>
                  <strong>
                    {name}
                    <small>
                      {row.customer_code ||
                        String(row.name || "").match(
                          /^ERP_Code_(.+)/i,
                        )?.[1]}{" "}
                      {row.custom_fields?.d365_master?.customer_account &&
                      row.custom_fields.d365_master.customer_account !==
                        row.customer_code
                        ? " · D365 " +
                          row.custom_fields.d365_master.customer_account
                        : null}
                    </small>
                  </strong>
                </span>
                <span>
                  <MapPin />
                  {row.province && !/^unknown$/i.test(row.province)
                    ? row.province
                    : "—"}
                </span>
                <span>
                  {group.group ? (
                    <CustomerGroupBadge
                      code={group.group.code}
                      inferred={group.inferred}
                    />
                  ) : (
                    t("ยังไม่จัดกลุ่ม", "No group")
                  )}
                </span>
                <strong>
                  {amount == null ? "—" : formatMoney(amount / 100, locale)}
                </strong>
                <span>
                  <Calendar />
                  {last ? dateText(last, t) : "—"}
                </span>
                <span>
                  <User />
                  {salesName(owner) || owner?.username || "—"}
                </span>
                <ChevronRight />
              </Link>
            );
          })}
        </div>
        {history?.coverage.invoices && (
          <small className="fd-note">
            {t(
              "ยอดออกบิลสุทธิก่อน VAT ตามข้อมูลที่เข้าถึงได้",
              "Net billed ex VAT within your access",
            )}{" "}
            · {dateText(history.coverage.invoices.from, t)} –{" "}
            {dateText(history.coverage.invoices.to, t)}
          </small>
        )}
        <ListPagination
          className="fd-pagination"
          rowsPerPageOptions={[5, 7, 10, 25, 50]}
        />
      </section>
    </>
  );
}
