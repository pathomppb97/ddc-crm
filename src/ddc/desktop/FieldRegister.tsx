import { useState, type ReactNode } from "react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { BulkAssign } from "../features/BulkAssign";
import { canOwnFollowUp } from "../features/followUpAssignment";
import {
  CanAccess,
  useGetIdentity,
  type RaRecord,
  useCanAccess,
  useListContext,
} from "ra-core";
import { Link } from "react-router";
import {
  ArrowLeft,
  Calendar,
  ContactRound,
  Map as MapIcon,
  MapPin,
  Plus,
  RefreshCcw,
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
import { useCustomerBilling } from "../features/field/customer360/useCustomerBilling";
import type { ResourceDef } from "../resources/schema";
import { FieldMachine } from "./FieldMachine";
import { FieldSamples } from "./FieldSamples";
import { provinceName } from "./provinceNames";
import "./Field.css";

export function FieldRegister({
  def,
  children,
  preview = false,
}: {
  def: ResourceDef;
  children: ReactNode;
  preview?: boolean;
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
  const advanced = preview ? (
    children
  ) : (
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
  const { canAccess: canVisit } = useCanAccess({
    resource: "activities",
    action: "create",
  });
  const { data: all = [] } = useRows("companies");
  const { data: staff = [] } = useRows("sales");
  const { identity } = useGetIdentity();
  const { canAccess: transfer } = useCanAccess({
    resource: "companies",
    action: "update",
    record: { id: "unassigned", sales_id: null },
  });
  const manage =
    transfer &&
    ["super_admin", "system_admin", "sales_manager"].includes(
      identity?.roleKey,
    );
  const [selected, setSelected] = useState<string[]>([]);
  const [batch, setBatch] = useState<RaRecord[]>([]);
  const checked = all.filter((row) => selected.includes(String(row.id)));
  const pageIds = data.map((row) => String(row.id));
  const pageChecked =
    pageIds.length > 0 && pageIds.every((id) => selected.includes(id));
  const sales = staff.filter(
    (s) =>
      ["sales_rep", "sales_engineer"].includes(s.role_key) && canOwnFollowUp(s),
  );
  const { data: activities = [] } = useRows("activities");
  const billing = useCustomerBilling();
  const selectedProvince = provinceName(filterValues.province);
  const provinces = [
    ...new Set<string>(all.map((row) => row.province).filter(Boolean)),
  ].sort((a, b) => a.localeCompare(b, locale));
  const change = (key: string, value: string) =>
    setFilters(withFilter(filterValues, key, value), displayedFilters);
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
          <Link
            to={
              selectedProvince
                ? "/coverage?province=" + encodeURIComponent(selectedProvince)
                : "/coverage"
            }
          >
            <MapIcon />
            Map
          </Link>
        </div>
      </div>
      {manage && (
        <div className="flex flex-wrap items-center gap-3 rounded-xl border bg-background p-3">
          <button
            type="button"
            className={filterValues.ownerMissing ? "ag-primary" : "fd-control"}
            aria-pressed={!!filterValues.ownerMissing}
            onClick={() => {
              setSelected([]);
              change("ownerMissing", filterValues.ownerMissing ? "" : "yes");
            }}
          >
            {t("ยังไม่มีผู้รับผิดชอบ", "Unassigned")}
          </button>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              className="size-4 accent-green-800"
              checked={pageChecked}
              disabled={!pageIds.length}
              onChange={() =>
                setSelected(
                  pageChecked
                    ? selected.filter((id) => !pageIds.includes(id))
                    : [...new Set([...selected, ...pageIds])],
                )
              }
            />
            {t("เลือกทั้งหน้านี้", "Select page")}
          </label>
          {selected.length > 0 && (
            <button
              type="button"
              className="fd-control"
              onClick={() => setSelected([])}
            >
              {t("ล้างที่เลือก", "Clear selection")}
            </button>
          )}
          <button
            type="button"
            className="ag-primary ml-auto disabled:opacity-50"
            disabled={!checked.length || checked.length !== selected.length}
            onClick={() => setBatch(checked)}
          >
            {t("มอบหมายให้ Sales", "Assign to Sales")} ({checked.length})
          </button>
          <Dialog
            open={batch.length > 0}
            onOpenChange={(open) => {
              if (!open) setBatch([]);
            }}
          >
            <DialogContent
              className="max-h-[85vh] overflow-y-auto sm:max-w-xl"
              aria-describedby={undefined}
            >
              <DialogTitle>
                {t("มอบหมายลูกค้า", "Assign customers")} ({batch.length})
              </DialogTitle>
              <div className="max-h-28 overflow-auto">
                {batch.map((row) => (
                  <p key={row.id}>
                    {customerHeading(row.name, locale)} ·{" "}
                    {row.customer_code || "#" + row.id}
                  </p>
                ))}
              </div>
              {sales.length ? (
                <BulkAssign
                  resource="companies"
                  rows={batch}
                  staff={sales}
                  done={() => {
                    setBatch([]);
                    setSelected([]);
                  }}
                />
              ) : (
                <p>
                  {t(
                    "ไม่พบบัญชี Sales ที่พร้อมรับมอบหมาย",
                    "No eligible Sales accounts",
                  )}
                </p>
              )}
            </DialogContent>
          </Dialog>
        </div>
      )}
      <section className="fd-directory ag-card" data-visit={!!canVisit}>
        {billing.state !== "disabled" && (
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-sm">
            <span role="status">
              {t("ยอดออกบิลสุทธิก่อน VAT", "Net billed before VAT")} ·{" "}
              {billing.notice}
            </span>
            {billing.canRefresh && (
              <button
                type="button"
                className="fd-detail-action disabled:opacity-60"
                disabled={billing.busy}
                onClick={billing.refresh}
              >
                <RefreshCcw aria-hidden="true" size={15} />
                {billing.busy
                  ? t("กำลังอ่าน…", "Refreshing…")
                  : t("อ่านยอด D365 ใหม่", "Refresh billing")}
              </button>
            )}
          </div>
        )}
        <div className={cards ? "fd-cards" : "fd-rows"}>
          {!cards && (
            <div className="fd-row fd-head">
              <span>{t("ลูกค้า", "Customer")}</span>
              <span>{t("จังหวัด", "Province")}</span>
              <span>{t("ประเภทลูกค้า", "Customer group")}</span>
              <span>{t("ยอดออกบิล (บาท)", "Net billed (THB)")}</span>
              <span>{t("ติดต่อล่าสุด", "Last contact")}</span>
              <span>{t("ผู้ดูแล", "Owner")}</span>
              <span className="fd-action-title">
                {t("ดำเนินการ", "Actions")}
              </span>
            </div>
          )}
          {data.map((row) => {
            const group = resolveForCompany(row);
            const owner = staff.find(
              (item) =>
                item.disabled === false &&
                String(item.id) === String(row.sales_id),
            );
            const last = latest.get(String(row.id)) || row.last_activity_at;
            const bill = billing.bills.get(String(row.id));
            const name = customerHeading(row.name, locale);
            const label = [name, row.customer_code || "#" + row.id].join(" · ");
            return (
              <div className="fd-row" key={row.id}>
                <span title={name}>
                  {manage && (
                    <input
                      type="checkbox"
                      className="relative z-[1] size-4 shrink-0 accent-green-800"
                      aria-label={t("เลือก", "Select") + " " + label}
                      checked={selected.includes(String(row.id))}
                      onChange={(e) =>
                        setSelected(
                          e.target.checked
                            ? [...selected, String(row.id)]
                            : selected.filter((id) => id !== String(row.id)),
                        )
                      }
                    />
                  )}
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
                  {bill ? formatMoney(bill.cents / 100, locale) : "—"}
                  {bill?.shared && (
                    <small>{t("ใช้รหัสร่วม", "Shared account")}</small>
                  )}
                </strong>
                <span>
                  <Calendar />
                  {last ? dateText(last, t) : "—"}
                </span>
                <span>
                  {manage ? (
                    <button
                      type="button"
                      className="relative z-[1] text-left font-semibold text-green-800 underline underline-offset-4"
                      aria-label={t("มอบหมาย", "Assign") + " " + label}
                      onClick={() => setBatch([row])}
                    >
                      {owner
                        ? (salesName(owner) || owner.username) +
                          " · " +
                          t("เปลี่ยน", "Change")
                        : t("มอบหมาย", "Assign")}
                    </button>
                  ) : (
                    <>
                      <User />
                      {salesName(owner) || owner?.username || "—"}
                    </>
                  )}
                </span>
                <div className="fd-row-actions">
                  <Link
                    className="fd-open-customer"
                    aria-label={t("ดูข้อมูล", "Details") + " " + label}
                    to={"/companies/" + encodeURIComponent(row.id) + "/show"}
                  >
                    <ContactRound aria-hidden="true" />
                    {t("ดูข้อมูล", "Details")}
                  </Link>
                  {canVisit && (
                    <Link
                      className="fd-log-visit"
                      aria-label={t("บันทึกเข้าพบ", "Log visit") + " " + label}
                      to={
                        "/field-visit?companyId=" + encodeURIComponent(row.id)
                      }
                    >
                      <MapPin aria-hidden="true" />
                      {t("บันทึกเข้าพบ", "Log visit")}
                    </Link>
                  )}
                </div>
              </div>
            );
          })}
        </div>
        <ListPagination
          className="fd-pagination"
          rowsPerPageOptions={[5, 7, 10, 25, 50]}
        />
      </section>
    </>
  );
}
