import { useState } from "react";
import { useGetIdentity } from "ra-core";
import { useQuery } from "@tanstack/react-query";
import { RefreshCcw, ChevronRight } from "lucide-react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { ERP_READ_ENABLED } from "../../../featureFlags";
import { summarizeSalesPeriod } from "../../../domain/salesEvidenceTotals";
import { remoteWorkspaceEnabled } from "../../../providers/remoteWorkspace";
import {
  useDashboardHistory,
  type DashboardHistoryRow,
} from "../../../providers/useDashboardHistory";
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

export function BillingDocuments({ companyId }: Company) {
  const t = useText(),
    locale = useDdcLocale();
  const history = useDashboardHistory(remoteWorkspaceEnabled);
  const rows =
    history.data?.rows.filter(
      (row) =>
        String(row.linkedCompanyId) === String(companyId) &&
        row.kind !== "open_order" &&
        Number.isFinite(row.valueExVat),
    ) ?? [];
  const period = history.data?.coverage.invoices;
  const groups = new Map<string, DashboardHistoryRow[]>();
  for (const row of rows) {
    const key = row.kind + "-" + row.documentNo;
    const group = groups.get(key) ?? [];
    group.push(row);
    groups.set(key, group);
  }
  const summary = summarizeSalesPeriod(rows);
  if (history.isError)
    return (
      <button className={button} onClick={() => void history.refetch()}>
        {t("อ่านประวัติการออกบิลอีกครั้ง", "Retry billing history")}
      </button>
    );
  if (!rows.length) return null;
  return (
    <section className="c360-card space-y-2 p-4" data-customer-bills>
      <div className="flex flex-wrap justify-between gap-2">
        <h3 className="c360-section">
          {t("เอกสารที่ใช้คำนวณยอดออกบิลสุทธิ", "Documents behind net billing")}
        </h3>
        <strong>฿{formatMoney(summary.netInvoicedExVat, locale)}</strong>
      </div>
      <p className="text-sm text-muted-foreground">
        {t("ข้อมูลย้อนหลังใน CRM ก่อน VAT", "CRM billing history before VAT")}
        {period &&
          " · " +
            dateText(period.from, t) +
            " – " +
            dateText(period.to, t)}{" "}
        · {t("ใบแจ้งหนี้", "Invoices")} {summary.invoiceCount} ·{" "}
        {t("ใบลดหนี้", "Credits")} {summary.creditNoteCount}
      </p>
      {[...groups]
        .sort((a, b) => b[1][0].date.localeCompare(a[1][0].date))
        .map(([key, lines]) => (
          <details key={key} className="rounded-lg border px-4 py-3 text-sm">
            <summary className="cursor-pointer">
              <strong>{lines[0].documentNo}</strong> ·{" "}
              {dateText(lines[0].date, t)} ·{" "}
              {[...new Set(lines.map((l) => l.orderNo).filter(Boolean))].join(
                ", ",
              )}
              <strong className="float-right">
                ฿
                {formatMoney(
                  summarizeSalesPeriod(lines).netInvoicedExVat,
                  locale,
                )}
              </strong>
            </summary>
            {lines.map((l) => (
              <p key={l.id} className="mt-2 border-t pt-2">
                {l.partNumber} · {l.itemName} · {l.quantity} {l.unit} · ฿
                {formatMoney(l.valueExVat, locale)}
              </p>
            ))}
          </details>
        ))}
    </section>
  );
}
