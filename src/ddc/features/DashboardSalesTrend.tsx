import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useDdcLocale } from "../ui/labels";
import { DashboardLineTrend } from "./DashboardLineTrend";
import type { DashboardSalesTrendModel } from "../domain/dashboardSalesTrend";
import {
  measures,
  valueIn,
  relevant,
  isOpenMeasure,
  viewOf,
  type SalesTrendMeasure,
} from "./salesTrendMeasure";
import { SalesLineReference } from "./DashboardSourceTag";
import { MonthlySalesPopup } from "../desktop/MonthlySalesPopup";
export type { SalesTrendMeasure } from "./salesTrendMeasure";
type Period = DashboardSalesTrendModel["totals"];

export function DashboardSalesTrend({
  model,
  initialMonth,
  popup = false,
  measure: controlledMeasure,
  onMeasureChange,
}: {
  model: DashboardSalesTrendModel;
  popup?: boolean;
  initialMonth?: string | null;
  measure?: SalesTrendMeasure | null;
  onMeasureChange?: (measure: SalesTrendMeasure) => void;
}) {
  const locale = useDdcLocale();
  const t = (th: string, en: string) => (locale === "th" ? th : en);
  const n = (v: number) =>
    v.toLocaleString(locale === "th" ? "th-TH" : "en-GB", {
      maximumFractionDigits: 2,
    });
  const amount = (v: number) =>
    v.toLocaleString(locale === "th" ? "th-TH" : "en-GB", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  const [localMeasure, setLocalMeasure] = useState<SalesTrendMeasure | null>(
    null,
  );
  const preferred =
    controlledMeasure === undefined ? localMeasure : controlledMeasure;
  const [selected, setSelected] = useState<string | null>(initialMonth ?? null);
  const [limit, setLimit] = useState(8);
  const choices = (Object.keys(measures) as SalesTrendMeasure[]).filter(
    (key) =>
      key === "line"
        ? model.totals.lineOrders !== null
        : key === "invoices"
          ? model.access.invoices
          : model.access.orders,
  );
  const defaultKey: SalesTrendMeasure =
    model.totals.lineOrders?.length || model.totals.lineUnresolved
      ? "line"
      : model.access.invoices &&
          (model.totals.rows.some((r) => r.kind !== "open_order") ||
            !model.access.orders)
        ? "invoices"
        : "orders";
  const measure =
    preferred && choices.includes(preferred) ? preferred : defaultKey;
  const selectMeasure = (
    next: SalesTrendMeasure,
    month: string | null = null,
  ) => {
    if (controlledMeasure === undefined) setLocalMeasure(next);
    onMeasureChange?.(next);
    setSelected(month);
    setLimit(8);
  };
  if (popup)
    return (
      <MonthlySalesPopup
        model={model}
        measure={measure}
        choices={choices}
        onMeasure={selectMeasure}
        selected={selected}
        onMonth={setSelected}
      />
    );
  const isInvoice = measure === "invoices";
  const { totals, months } = viewOf(model, measure);
  const source = isInvoice ? model.billing : model.openOrders;
  const currency = measure === "orders" ? t("Order", "orders") : "THB";
  const window = isInvoice ? model.coverage.invoices : model.coverage.orders;
  const missingLabel = (period: Period) => {
    if (source?.status === "unavailable")
      return t("อ่าน D365 ไม่สำเร็จ", "D365 unavailable");
    if (source?.status === "unlinked")
      return t("ยังไม่ผูก D365", "No D365 link");
    if (!window) return t("ไม่ทราบช่วงเอกสาร", "Date coverage unknown");
    if (period.to < window.from || period.from > window.to)
      return t("นอกช่วงเอกสาร", "Outside source dates");
    if (period.openUnpricedLineCount) return t("ไม่มีราคา", "No price");
    return t("ยืนยันตัวกรองไม่ได้", "Filter match unresolved");
  };
  const values = months.map((m) => valueIn(m, measure) ?? 0);
  const negative = Math.abs(Math.min(0, ...values)),
    positive = Math.max(0, ...values);
  const totalScale = negative + positive || 1;
  const zero = (100 * negative) / totalScale;
  const detail = months.find((m) => m.from === selected);
  const documents = detail?.rows.filter((row) => relevant(row, measure)) ?? [];
  const sourceTitle = isInvoice
    ? (model.billing ? "D365 · " : "") +
      t("วันที่ใบแจ้งหนี้ / ใบลดหนี้", "Invoice / credit note dates")
    : (source ? "D365 · " : "") +
      t("SO ค้างส่งทุกกำหนดส่ง", "Open orders for all ship dates");
  return (
    <section
      className="min-w-0 space-y-3"
      aria-label={t("แนวโน้มยอดขายรายเดือน", "Monthly sales trend")}
    >
      <label className="grid gap-1 text-sm font-medium">
        {t("ข้อมูลที่แสดง", "Sales measure")}
        <select
          className="ddc-select w-full"
          value={measure}
          onChange={(e) => selectMeasure(e.target.value as SalesTrendMeasure)}
        >
          {choices.map((key) => (
            <option key={key} value={key}>
              {key === "line" && !model.access.invoices
                ? t("ออเดอร์ลูกค้า", "Customer orders")
                : measures[key][locale === "th" ? 0 : 1]}
            </option>
          ))}
        </select>
      </label>
      {measure === "line" ? (
        <DashboardLineTrend
          model={model}
          onOpenBills={(month) => selectMeasure("invoices", month)}
        />
      ) : (
        <>
          <p className="text-xs text-muted-foreground">
            {sourceTitle} ·{" "}
            {window
              ? window.from + " – " + window.to
              : t("ยังไม่มีช่วงวันที่ที่ตรวจสอบได้", "No verified date window")}
            {!isOpenMeasure(measure) && (
              <>
                . {t("ช่วงที่เลือก", "Selected period")} {totals.from} –{" "}
                {totals.to}
              </>
            )}
          </p>
          {(isInvoice ? model.access.invoices : model.access.orders) ===
            "own" && (
            <p className="text-xs text-muted-foreground">
              {t(
                "ยอดที่แสดงครอบคลุมลูกค้าที่บัญชีนี้มีสิทธิ์ดู",
                "Totals cover accounts within your assigned scope.",
              )}
            </p>
          )}
          {model.accountFilter && (
            <p className="text-xs">
              {t(
                "กรองตามข้อมูลและผู้รับผิดชอบลูกค้าใน CRM ปัจจุบัน",
                "Filtered by current CRM account attributes and ownership.",
              )}
            </p>
          )}
          {totals.unresolved > 0 && (
            <p className="text-xs">
              {t(
                "รายการที่ยืนยันเงื่อนไขตัวกรองไม่ได้",
                "Lines lacking a confirmed filter match",
              )}{" "}
              · {n(totals.unresolved)}
            </p>
          )}
          <div
            className={
              months.length > 13
                ? "max-h-[32rem] space-y-1 overflow-y-auto"
                : "space-y-1"
            }
            aria-label={measures[measure][locale === "th" ? 0 : 1]}
          >
            {months.map((month, i) => {
              const value = valueIn(month, measure);
              const label =
                month.from.slice(0, 7) === month.to.slice(0, 7)
                  ? month.from.slice(0, 7)
                  : month.from.slice(0, 7) + " – " + month.to.slice(0, 7);
              const partial =
                (isInvoice ? month.invoiceCoverage : month.openCoverage) ===
                "partial";
              const from =
                values[i] < 0 ? zero + (100 * values[i]) / totalScale : zero;
              return (
                <button
                  type="button"
                  key={month.from}
                  aria-pressed={selected === month.from}
                  className="grid w-full grid-cols-[minmax(5rem,auto)_minmax(2rem,1fr)_minmax(5rem,auto)] items-center gap-2 rounded px-1 py-1.5 text-left text-xs hover:bg-muted aria-pressed:bg-muted"
                  onClick={() => {
                    setSelected(selected === month.from ? null : month.from);
                    setLimit(8);
                  }}
                >
                  <span className="tabular-nums">
                    {label}
                    {partial ? " *" : ""}
                    {month.partialMonth && (
                      <small className="block text-muted-foreground">
                        {month.from.slice(5)} – {month.to.slice(5)}
                      </small>
                    )}
                  </span>
                  <span
                    aria-hidden="true"
                    className="relative block h-3 rounded-sm bg-muted/50"
                  >
                    {value !== null && (
                      <span
                        className="absolute inset-y-0 w-px bg-muted-foreground/30"
                        style={{ left: zero + "%" }}
                      />
                    )}
                    {value !== null && value !== 0 && (
                      <span
                        className={
                          value < 0
                            ? "absolute inset-y-0 rounded-sm bg-destructive"
                            : "absolute inset-y-0 rounded-sm bg-primary"
                        }
                        style={{
                          left: from + "%",
                          width: (100 * Math.abs(value)) / totalScale + "%",
                        }}
                      />
                    )}
                  </span>
                  <span className="text-right tabular-nums">
                    {value === null
                      ? missingLabel(month)
                      : (measure === "orders" ? n(value) : amount(value)) +
                        " " +
                        currency}
                  </span>
                </button>
              );
            })}
          </div>
          {months.some(
            (m) =>
              (isInvoice ? m.invoiceCoverage : m.openCoverage) === "partial",
          ) && (
            <p className="text-xs text-muted-foreground">
              {t(
                "* มีหลักฐานครอบคลุมบางส่วนของช่วงหรือยืนยันตัวกรองได้บางรายการ",
                "* Partial source dates or incomplete filter matches.",
              )}
            </p>
          )}
          {detail && (
            <div className="rounded-md border p-3 text-sm" aria-live="polite">
              <h4 className="font-medium">
                {detail.from} – {detail.to} · {n(documents.length)}{" "}
                {t("บรรทัดจากเอกสาร", "source lines")}
              </h4>
              {isInvoice &&
                detail.invoiceExVat !== null &&
                detail.creditExVat !== null && (
                  <p className="mt-1 text-xs text-muted-foreground">
                    {t("ใบแจ้งหนี้", "Invoices")} {n(detail.invoiceCount ?? 0)}{" "}
                    · {amount(detail.invoiceExVat)} THB
                    {" / "}
                    {t("ใบลดหนี้", "Credit notes")}{" "}
                    {n(detail.creditNoteCount ?? 0)} ·{" "}
                    {amount(detail.creditExVat)} THB
                  </p>
                )}
              {valueIn(detail, measure) === null && !documents.length && (
                <p>
                  {t(
                    "ไม่มีหลักฐานเพียงพอสำหรับแสดงยอดในช่วงและตัวกรองนี้",
                    "Insufficient coverage for this period and filter.",
                  )}
                </p>
              )}
              {valueIn(detail, measure) !== null && documents.length === 0 && (
                <p>
                  {t(
                    "ไม่พบเอกสารที่ตรงในช่วงข้อมูลที่ครอบคลุม",
                    "No matching documents in the covered dates.",
                  )}
                </p>
              )}
              <ul className="divide-y">
                {documents.slice(0, limit).map((row) => (
                  <li key={row.id} className="py-2">
                    <p className="break-words font-medium">
                      {row.documentNo} ·{" "}
                      {row.kind === "invoice"
                        ? t("ใบแจ้งหนี้", "Invoice")
                        : row.kind === "credit_note"
                          ? t("ใบลดหนี้", "Credit note")
                          : t("ออเดอร์ค้าง", "Open order")}
                    </p>
                    <p>
                      {row.customerName} · {row.partNumber} {row.itemName} ·{" "}
                      {row.date}
                    </p>
                    <p className="tabular-nums">
                      {row.kind === "open_order"
                        ? t("ยอดค้าง", "Open quantity")
                        : t("จำนวน", "Quantity")}{" "}
                      {n(row.openQty ?? row.quantity)} {row.unit}
                      {" · "}
                      {row.valuation === "unpriced"
                        ? "—"
                        : amount(row.valueExVat) + " THB"}{" "}
                      · <SalesLineReference row={row} t={t} />
                    </p>
                  </li>
                ))}
              </ul>
              {documents.length > limit && (
                <Button
                  variant="outline"
                  size="sm"
                  type="button"
                  onClick={() => setLimit(limit + 12)}
                >
                  {t("ดูบรรทัดถัดไป", "Show more lines")} (
                  {documents.length - limit})
                </Button>
              )}
            </div>
          )}
        </>
      )}
    </section>
  );
}
