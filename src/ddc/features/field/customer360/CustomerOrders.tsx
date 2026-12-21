import { useState } from "react";
import { useGetIdentity } from "ra-core";
import { useQuery } from "@tanstack/react-query";
import { RefreshCcw, ChevronRight, Search } from "lucide-react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { ERP_READ_ENABLED } from "../../../featureFlags";
import { summarizeSalesPeriod } from "../../../domain/salesEvidenceTotals";
import { useCustomerBilling } from "./useCustomerBilling";
import type { DashboardHistoryRow } from "../../../providers/useDashboardHistory";
import { formatMoney, useDdcLocale } from "../../../ui/labels";
import { erpRequest } from "../../erpReadClient";
import { dateText, useText } from "../../fulfillment/presentation";
import { ReportIssueButton } from "../../serviceCases/ServiceCaseSo";
import { useCompanyErpOrders } from "./c360Data";
import { purchaseHistory, type ErpOrder } from "./c360Model";

const button =
  "inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border bg-card px-3 text-sm font-semibold text-primary hover:bg-accent";
type Company = { companyId: string | number };
type Line = {
  LineNumber: number;
  ItemNumber: string;
  OrderedSalesQuantity: number;
  SalesUnitSymbol: string;
  SalesOrderLineStatus: string;
};

function OrderLines({
  order,
  companyId,
  close,
}: { order: ErpOrder; close: () => void } & Company) {
  const t = useText();
  const { identity } = useGetIdentity();
  const query = useQuery({
    queryKey: ["customer-order-lines", identity?.id, order.account, order.so],
    queryFn: ({ signal }) =>
      erpRequest<{ result: { lines: Line[] } }>(
        `bridge?domain=lines&companyId=${encodeURIComponent(companyId)}&account=${encodeURIComponent(order.account)}&ref=${encodeURIComponent(order.so)}`,
        { signal },
      ),
    enabled: !!identity && ERP_READ_ENABLED,
    gcTime: 0,
    retry: false,
    refetchOnWindowFocus: false,
    meta: { persist: false },
  });
  const rows = query.data?.result.lines;
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) close();
      }}
    >
      <DialogContent
        className="max-h-[86dvh] overflow-auto sm:max-w-3xl"
        aria-describedby={undefined}
      >
        <DialogTitle>
          {t("ใบสั่งขาย", "Sales order")} · {order.so}
        </DialogTitle>
        <div className="grid grid-cols-2 gap-2 rounded-xl bg-muted p-4 text-sm">
          <strong>{order.account}</strong>
          <strong>{order.status}</strong>
          <span>
            {t("วันที่สร้าง", "Created")} · {dateText(order.created_at, t)}
          </span>
          <span>
            {t("เลขอ้างอิงลูกค้า", "Customer reference")} ·{" "}
            {order.reference || "—"}
          </span>
        </div>
        {query.isError || !ERP_READ_ENABLED ? (
          <p role="alert">
            {t("อ่านรายการสินค้าจาก D365 ไม่ได้", "Could not read D365 lines")}{" "}
            {ERP_READ_ENABLED && (
              <button className={button} onClick={() => void query.refetch()}>
                {t("ลองอีกครั้ง", "Retry")}
              </button>
            )}
          </p>
        ) : !rows ? (
          <p role="status">{t("กำลังอ่าน D365…", "Reading D365…")}</p>
        ) : rows.length ? (
          <table className="ag-sheet">
            <thead>
              <tr>
                <th>{t("รหัสสินค้า", "Item code")}</th>
                <th>{t("จำนวนที่สั่ง", "Quantity ordered")}</th>
                <th>{t("สถานะ", "Status")}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.LineNumber}>
                  <td>{row.ItemNumber}</td>
                  <td>
                    {row.OrderedSalesQuantity ?? "—"} {row.SalesUnitSymbol}
                  </td>
                  <td>{row.SalesOrderLineStatus}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p>
            {t("ไม่พบรายการสินค้าในใบนี้", "No lines returned for this order")}
          </p>
        )}
        <div className="flex justify-between gap-3">
          <ReportIssueButton so={order.so} companyId={companyId} />
          <button type="button" className={button} onClick={close}>
            {t("ปิด", "Close")}
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function CustomerOrders({
  companyId,
  account,
  compact = false,
}: Company & { account?: string | null; compact?: boolean }) {
  const t = useText();
  const erp = useCompanyErpOrders(companyId, account, true);
  const [selected, setSelected] = useState<ErpOrder>();
  const [expanded, expand] = useState(false);
  const { d365 } = purchaseHistory(erp.rows, account, []);
  const available = !!erp.page;
  const since = erp.page?.sync?.since;
  const time = erp.page?.readAt || erp.page?.lastRun;
  if (!account?.trim())
    return (
      <p className="c360-card p-4">
        {t("ยังไม่ได้ผูกรหัสลูกค้า D365", "No D365 customer account linked")}
      </p>
    );
  if (erp.unassigned)
    return (
      <p className="c360-card p-4" role="status">
        {t(
          "ดูประวัติได้เฉพาะลูกค้าที่ได้รับมอบหมายใน CRM กรุณาติดต่อผู้จัดการเพื่อตรวจสอบผู้รับผิดชอบ",
          "Order history is limited to assigned customers. Ask your manager to check ownership.",
        )}
      </p>
    );
  const limit = compact ? 5 : 10;
  return (
    <section className="c360-card space-y-3 p-4" data-customer-orders>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="c360-section">
          {t("ใบสั่งขาย D365", "D365 sales orders")}{" "}
          {available &&
            (!erp.fallback || d365.length > 0) &&
            "(" + d365.length + (erp.more ? "+" : "") + ")"}
        </h3>
        <button
          type="button"
          disabled={erp.busy}
          className={button}
          onClick={erp.refresh}
        >
          <RefreshCcw size={16} />
          {t("อ่านใหม่", "Refresh")}
        </button>
      </div>
      <p className="text-sm text-muted-foreground">
        {account} ·{" "}
        {erp.fallback
          ? t("ทะเบียน SO ใน CRM", "CRM order register")
          : t("D365 Production · ทุกปี", "D365 Production · All years")}
        {time && " · " + dateText(time, t, true)}
      </p>
      {erp.fallback && (
        <p className="rounded-lg bg-muted p-3 text-sm" role="status">
          {erp.denied
            ? t(
                "บัญชีนี้ไม่มีสิทธิ์อ่านประวัติ D365 โดยตรง แสดงเฉพาะทะเบียน SO ที่ CRM ซิงก์ไว้",
                "Direct D365 history access denied. Showing synchronized orders only.",
              )
            : t(
                "อ่านประวัติเต็มจาก D365 ไม่ได้ ข้อมูลสำรองครอบคลุมเฉพาะช่วงที่ CRM ซิงก์ไว้",
                "Full D365 history unavailable. The register only covers synchronized orders.",
              )}
          {since &&
            " · " +
              t("ซิงก์ล่าสุดตั้งแต่ ", "Last sync from ") +
              dateText(since, t)}
        </p>
      )}
      {!available && erp.isPending ? (
        <p role="status">
          {t("กำลังตรวจสอบประวัติ…", "Checking order history…")}
        </p>
      ) : erp.error ? (
        <p role="alert">
          {t(
            "โหลดประวัติไม่ครบ กรุณาอ่านใหม่",
            "Could not load all orders. Refresh to retry.",
          )}
        </p>
      ) : !d365.length ? (
        <p>
          {erp.fallback
            ? t(
                "ไม่พบ SO ในทะเบียนช่วงนี้",
                "No orders in the synchronized period",
              )
            : t(
                "D365 ไม่พบใบสั่งขายที่ใช้รหัสนี้เป็นผู้สั่งซื้อ",
                "No D365 orders for this ordering account",
              )}
        </p>
      ) : null}
      <div className="grid divide-y">
        {(expanded ? d365 : d365.slice(0, limit)).map((o) => (
          <button
            type="button"
            className="flex min-h-12 flex-wrap items-center gap-3 rounded-lg px-2 py-2 text-left text-sm hover:bg-accent"
            key={o.so}
            onClick={() => setSelected(o)}
            aria-haspopup="dialog"
          >
            <strong className="min-w-30 text-primary">{o.so}</strong>
            <span>{dateText(o.created_at, t)}</span>
            <span className="rounded-md bg-muted px-2 py-1">{o.status}</span>
            <span className="ml-auto flex items-center gap-1 font-semibold text-primary">
              {t("ดูสินค้า", "View lines")} <ChevronRight size={16} />
            </span>
          </button>
        ))}
      </div>
      {d365.length > limit && !expanded ? (
        <button className={button} onClick={() => expand(true)}>
          {t("แสดงทั้งหมดที่โหลดแล้ว", "Show all loaded")} ({d365.length})
        </button>
      ) : erp.more ? (
        <button
          className={button}
          onClick={() => {
            expand(true);
            erp.next();
          }}
          disabled={erp.busy}
        >
          {t("โหลดรายการเก่ากว่า", "Load earlier orders")}
        </button>
      ) : null}
      {selected && (
        <OrderLines
          companyId={companyId}
          order={selected}
          close={() => setSelected(undefined)}
        />
      )}
    </section>
  );
}

type DocFilter = "all" | "invoice" | "credit_note";

function CustomerBillList({ rows }: { rows: DashboardHistoryRow[] }) {
  const locale = useDdcLocale();
  const t = useText();
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<DocFilter>("all");
  const [limit, setLimit] = useState(10);
  const groups = new Map<string, DashboardHistoryRow[]>();
  for (const row of rows) {
    const key = row.kind + "-" + (row.documentKey ?? row.documentNo);
    const lines = groups.get(key) ?? [];
    lines.push(row);
    groups.set(key, lines);
  }
  const term = search.trim().toLocaleLowerCase();
  const matches = [...groups]
    .filter(
      ([, lines]) =>
        (filter === "all" || lines[0].kind === filter) &&
        (!term ||
          lines.some((row) =>
            [
              row.documentNo,
              row.orderNo,
              row.itemName,
              row.partNumber,
              row.date,
            ].some((value) => value?.toLocaleLowerCase().includes(term)),
          )),
    )
    .sort(
      ([, a], [, b]) =>
        b[0].date.localeCompare(a[0].date) ||
        b[0].documentNo.localeCompare(a[0].documentNo),
    );
  const totals = summarizeSalesPeriod(rows);
  const types = [
    ["all", t("ทั้งหมด", "All"), groups.size],
    ["invoice", t("ใบแจ้งหนี้", "Invoices"), totals.invoiceCount],
    ["credit_note", t("ใบลดหนี้", "Credit notes"), totals.creditNoteCount],
  ] as const;
  const hint = t(
    "ค้นหาเลขที่เอกสาร SO หรือสินค้า",
    "Find document, SO or product",
  );
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div
          role="group"
          aria-label={t("ประเภทเอกสาร", "Document type")}
          className="flex flex-wrap gap-1 rounded-xl bg-muted p-1"
        >
          {types.map(([key, label, count]) => (
            <button
              key={key}
              type="button"
              className="min-h-9 cursor-pointer rounded-lg px-3 text-sm font-medium hover:bg-card aria-pressed:bg-emerald-800 aria-pressed:text-white"
              aria-pressed={filter === key}
              onClick={() => {
                setFilter(key);
                setLimit(10);
              }}
            >
              {label} ({count})
            </button>
          ))}
        </div>
        <label className="flex min-h-10 w-full items-center gap-2 rounded-lg border px-3 text-sm focus-within:ring-2 sm:w-80">
          <Search size={17} aria-hidden="true" />
          <input
            type="search"
            value={search}
            className="min-w-0 flex-1"
            placeholder={hint}
            aria-label={hint}
            onChange={(e) => {
              setSearch(e.target.value);
              setLimit(10);
            }}
          />
        </label>
      </div>
      {!matches.length && (
        <p className="text-sm" role="status">
          {t(
            "ไม่พบเอกสารที่ตรงกับคำค้นและตัวกรอง",
            "No documents match the current search and filter.",
          )}
        </p>
      )}
      <div className="divide-y">
        {matches.slice(0, limit).map(([key, lines]) => {
          const first = lines[0];
          const credit = first.kind === "credit_note";
          const total = summarizeSalesPeriod(lines).netInvoicedExVat;
          const orders = [
            ...new Set(lines.map((row) => row.orderNo).filter(Boolean)),
          ].join(", ");
          return (
            <details key={key} className="group py-1 text-sm">
              <summary className="flex min-h-12 cursor-pointer list-none flex-wrap items-center gap-3 rounded-lg p-2 hover:bg-accent">
                <ChevronRight
                  className="shrink-0 group-open:rotate-90"
                  size={16}
                  aria-hidden="true"
                />
                <span
                  className={
                    credit
                      ? "font-semibold text-destructive"
                      : "font-semibold text-emerald-800 dark:text-emerald-300"
                  }
                >
                  {credit
                    ? t("ใบลดหนี้", "Credit note")
                    : t("ใบแจ้งหนี้", "Invoice")}
                </span>
                <strong className="wrap-anywhere">{first.documentNo}</strong>
                <time dateTime={first.date}>{dateText(first.date, t)}</time>
                {orders && (
                  <span className="wrap-anywhere text-muted-foreground">
                    {orders}
                  </span>
                )}
                <strong
                  className={
                    "ml-auto tabular-nums" +
                    (total < 0 ? " text-destructive" : "")
                  }
                >
                  ฿{formatMoney(total, locale)}
                </strong>
              </summary>
              <ul className="divide-y rounded-md bg-muted px-4">
                {lines.map((l) => (
                  <li
                    key={l.id}
                    className="flex flex-wrap items-center justify-between gap-3 py-3"
                  >
                    <span className="min-w-0 flex-1 basis-48 wrap-anywhere">
                      <strong>{l.partNumber || "—"}</strong>
                      {l.itemName &&
                        l.itemName !== l.partNumber &&
                        " · " + l.itemName}
                    </span>
                    <span>
                      {l.quantity.toLocaleString(
                        locale === "th" ? "th-TH" : "en-US",
                        { maximumFractionDigits: 6 },
                      )}{" "}
                      {l.unit}
                    </span>
                    <span className="min-w-28 text-right tabular-nums">
                      ฿{formatMoney(l.valueExVat, locale)}
                      {l.lineBeforeAdjustment != null && (
                        <small className="block text-muted-foreground">
                          {t(
                            "ก่อนเฉลี่ยส่วนลดท้ายบิล",
                            "Before document discount allocation",
                          )}{" "}
                          ฿{formatMoney(l.lineBeforeAdjustment, locale)}
                        </small>
                      )}
                    </span>
                  </li>
                ))}
              </ul>
            </details>
          );
        })}
      </div>
      {matches.length > limit && (
        <button
          className={button}
          type="button"
          onClick={() => setLimit((n) => n + 10)}
        >
          {t("ดูเอกสารเพิ่มเติม", "Show more documents")} (
          {matches.length - limit})
        </button>
      )}
    </>
  );
}

export function BillingDocuments({ companyId }: Company) {
  const t = useText(),
    locale = useDdcLocale();
  const { state, notice, bill, busy, refresh, canRefresh } =
    useCustomerBilling(companyId);
  if (state === "disabled" || state === "denied") return null;
  return (
    <section className="c360-card space-y-3 p-4" data-customer-bills>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="c360-section">
          {t("ใบแจ้งหนี้และใบลดหนี้ D365", "D365 invoices and credit notes")}
        </h3>
        {canRefresh && (
          <button
            type="button"
            disabled={busy}
            className={button}
            onClick={refresh}
          >
            <RefreshCcw size={16} aria-hidden="true" />
            {busy
              ? t("กำลังอ่าน…", "Refreshing…")
              : t("อ่านยอด D365 ใหม่", "Refresh billing")}
          </button>
        )}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p
          className="text-sm text-muted-foreground"
          role={state === "unavailable" ? "alert" : "status"}
        >
          {notice}
        </p>
        {bill && (
          <div className="flex flex-wrap items-baseline gap-2 text-sm">
            {t("ยอดสุทธิทั้งหมดก่อน VAT", "Total before VAT")}
            <strong className="text-xl tabular-nums">
              ฿{formatMoney(bill.cents / 100, locale)}
            </strong>
          </div>
        )}
      </div>
      {bill?.shared && (
        <p className="rounded-md bg-muted p-2 text-sm">
          {t(
            "ยอดนี้รวมทั้งรหัส D365 ที่ใช้ร่วมกันหลายรายใน CRM กรุณานับยอดเพียงครั้งเดียว",
            "This total covers one D365 account linked to several CRM records. Count it once.",
          )}
        </p>
      )}
      {bill &&
        (bill.rows.length ? (
          <CustomerBillList key={companyId} rows={bill.rows} />
        ) : (
          <p className="text-sm">
            {t(
              "ไม่พบใบแจ้งหนี้หรือใบลดหนี้ของรหัสลูกค้านี้",
              "No D365 invoices or credit notes for this account.",
            )}
          </p>
        ))}
    </section>
  );
}
