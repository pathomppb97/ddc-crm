import { useState } from "react";
import {
  CalendarDays,
  ChevronDown,
  ChevronRight,
  FileText,
  FileMinus2,
  Search,
  Inbox,
} from "lucide-react";
import type {
  DashboardSalesTrendModel,
  TrendDocument,
} from "../domain/dashboardSalesTrend";
import { DashboardLineTrend } from "../features/DashboardLineTrend";
import {
  DashboardSourceTag,
  SalesLineReference,
} from "../features/DashboardSourceTag";
import {
  dateText,
  useText,
  type Translate,
} from "../features/fulfillment/presentation";
import {
  isOpenMeasure,
  relevant,
  valueIn,
  viewOf,
  type SalesTrendMeasure,
} from "../features/salesTrendMeasure";
import { ProductRanking } from "./ProductRanking";
import "./monthly-sales.css";

type Period = DashboardSalesTrendModel["totals"];
type ListView = "documents" | "products";
type BillKind = "invoice" | "credit_note";
type Props = {
  model: DashboardSalesTrendModel;
  choices: SalesTrendMeasure[];
  measure: SalesTrendMeasure;
  onMeasure: (key: SalesTrendMeasure, month?: string) => void;
  selected: string | null;
  onMonth: (from: string) => void;
};
const count = (n: number) =>
  n.toLocaleString("en-US", { maximumFractionDigits: 4 });
const money = (value: number | null) =>
  value == null
    ? "—"
    : (value < 0 ? "−" : "") +
      "฿" +
      Math.abs(value).toLocaleString("en-US", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });
const display = (value: number | null, measure: SalesTrendMeasure) =>
  value === null ? "—" : measure === "orders" ? count(value) : money(value);
function dates(p: Pick<Period, "from" | "to">, t: Translate) {
  return p.from === p.to
    ? dateText(p.from, t)
    : dateText(p.from, t) + " – " + dateText(p.to, t);
}
function monthName(p: Period, t: Translate, short = false) {
  const f = new Intl.DateTimeFormat(t("th-TH", "en-GB"), {
    timeZone: "UTC",
    month: short ? "short" : "long",
    year: "numeric",
  });
  const from = f.format(new Date(p.from));
  return p.from.slice(0, 7) === p.to.slice(0, 7)
    ? from
    : from + " – " + f.format(new Date(p.to));
}

// Group lines for reading while preserving each row's original date and reference.
function byDocument(rows: TrendDocument[]) {
  const docs = new Map<
    string,
    { key: string; first: TrendDocument; lines: TrendDocument[]; cents: number }
  >();
  for (const row of rows) {
    const key =
      row.documentKey ??
      JSON.stringify([
        row.kind,
        row.kind === "open_order" ? row.orderNo : row.documentNo,
        row.customerCode,
      ]);
    const doc = docs.get(key) ?? { key, first: row, lines: [], cents: 0 };
    doc.lines.push(row);
    doc.cents += Math.round(row.valueExVat * 100);
    docs.set(key, doc);
  }
  return [...docs.values()].sort(
    (a, b) =>
      b.first.date.localeCompare(a.first.date) ||
      a.first.documentNo.localeCompare(b.first.documentNo),
  );
}

function SourceDocuments({
  period,
  measure,
  reason,
  single,
  view,
  onView,
  kind,
  onAll,
}: {
  period: Period;
  measure: SalesTrendMeasure;
  reason: string;
  single: boolean;
  view: ListView;
  onView: (view: ListView) => void;
  /** Set when a total was opened: only that document type, all months. */
  kind: BillKind | null;
  onAll: () => void;
}) {
  const t = useText();
  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState(20);
  const value = valueIn(period, measure);
  const lines = period.rows.filter(
    (row) => relevant(row, measure) && (!kind || row.kind === kind),
  );
  const docs = byDocument(lines);
  const needle = query.trim().toLocaleLowerCase();
  const matches = needle
    ? docs.filter((doc) =>
        doc.lines.some((row) =>
          [
            row.documentNo,
            row.orderNo,
            row.customerName,
            row.customerCode,
            row.partNumber,
            row.itemName,
          ].some((v) => v?.toLocaleLowerCase().includes(needle)),
        ),
      )
    : docs;
  const hint = t(
    "ค้นหาเลขที่เอกสาร ลูกค้า หรือสินค้า",
    "Search document, customer or product",
  );
  return (
    <section
      className="ms-docs"
      aria-label={t("เอกสารรายเดือน", "Monthly documents")}
    >
      <div className="ms-caption" aria-live="polite">
        <h3>
          {kind
            ? kind === "invoice"
              ? t("ใบแจ้งหนี้", "Invoices")
              : t("ใบลดหนี้", "Credit notes")
            : !single
              ? monthName(period, t)
              : view === "products"
                ? t("สินค้าขายดี", "Top products")
                : t("รายการเอกสาร", "Documents")}
        </h3>
        {value !== null && (
          <span>
            {needle && count(matches.length) + " / "}
            {count(docs.length)} {t("เอกสาร", "documents")}
          </span>
        )}
      </div>
      {kind && (
        <div className="ms-views">
          <button type="button" onClick={onAll}>
            {t("ดูเอกสารทั้งหมด", "Show all documents")}
          </button>
        </div>
      )}
      {docs.length > 0 && !kind && (
        <div
          className="ms-views"
          role="group"
          aria-label={t("มุมมองรายการ", "List view")}
        >
          {(
            [
              ["documents", t("เอกสาร", "Documents")],
              ["products", t("สินค้าขายดี", "Top products")],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              aria-pressed={view === key}
              onClick={() => onView(key)}
            >
              {label}
            </button>
          ))}
        </div>
      )}
      {docs.length > 0 && view === "documents" && (
        <label className="ms-find">
          <Search size={17} aria-hidden="true" />
          <input
            type="search"
            value={query}
            aria-label={hint}
            placeholder={hint}
            onChange={(e) => {
              setQuery(e.target.value);
              setLimit(20);
            }}
          />
        </label>
      )}
      {view === "products" && docs.length > 0 ? (
        <ProductRanking rows={lines} />
      ) : !matches.length ? (
        <div className="ms-empty" role="status">
          <Inbox size={30} aria-hidden="true" />
          <b>
            {value === null
              ? reason
              : needle
                ? t("ไม่พบเอกสารที่ค้นหา", "No matching documents")
                : t(
                    "ไม่มีรายการที่ตรงกับตัวกรอง",
                    "No documents match these filters",
                  )}
          </b>
          {value === null && (
            <p>
              {t(
                "ไม่สามารถสรุปยอดในเดือนนี้ได้",
                "No total is available for this period.",
              )}
            </p>
          )}
          {needle && (
            <button type="button" onClick={() => setQuery("")}>
              {t("ล้างการค้นหา", "Clear search")}
            </button>
          )}
        </div>
      ) : (
        <div className="ms-list" key={needle}>
          {matches.slice(0, limit).map(({ key, first, lines, cents }) => {
            const credit = first.kind === "credit_note";
            const Icon = credit ? FileMinus2 : FileText;
            const label = credit
              ? t("ใบลดหนี้", "Credit note")
              : first.kind === "invoice"
                ? t("ใบแจ้งหนี้", "Invoice")
                : t("SO ค้างส่ง", "Open SO");
            return (
              <details key={key} className="ms-doc" data-credit={credit}>
                <summary>
                  <Icon aria-hidden="true" size={18} />
                  <span className="ms-identity">
                    <b>{first.customerName || first.customerCode}</b>
                    <span>
                      {credit && <em>{label} </em>}
                      {first.documentNo || first.orderNo}
                    </span>
                  </span>
                  <span className="ms-number">
                    <b>
                      {lines.every((row) => row.valuation === "unpriced")
                        ? "—"
                        : money(cents / 100)}
                    </b>
                    <span>{dateText(first.date, t)}</span>
                  </span>
                  <ChevronDown size={16} aria-hidden="true" />
                </summary>
                <div className="ms-lines">
                  <strong>
                    {label} · {count(lines.length)} {t("รายการ", "lines")}
                  </strong>
                  {lines.map((row) => (
                    <div key={row.id}>
                      <b>
                        {row.partNumber}{" "}
                        {row.itemName &&
                          row.itemName !== row.partNumber &&
                          " · " + row.itemName}
                      </b>
                      <span>
                        {row.kind === "open_order"
                          ? t("ค้างส่ง", "Open")
                          : t("จำนวน", "Quantity")}{" "}
                        {count(row.openQty ?? row.quantity)} {row.unit} ·{" "}
                        {row.valuation === "unpriced"
                          ? "—"
                          : money(row.valueExVat)}
                      </span>
                      <small>
                        {dateText(row.date, t)} ·{" "}
                        <SalesLineReference row={row} t={t} />
                      </small>
                    </div>
                  ))}
                </div>
              </details>
            );
          })}
          {matches.length > limit && (
            <button
              type="button"
              className="ms-more"
              onClick={() => setLimit((v) => v + 20)}
            >
              {t("ดูเพิ่ม", "Show more")} ({count(matches.length - limit)})
            </button>
          )}
        </div>
      )}
    </section>
  );
}

function Overview({
  period,
  measure,
  overdue,
  kind,
  onKind,
}: {
  overdue: DashboardSalesTrendModel["open"]["overdue"];
  period: Period;
  measure: SalesTrendMeasure;
  kind: BillKind | null;
  onKind: (kind: BillKind) => void;
}) {
  const t = useText();
  const billed = measure === "invoices";
  const current = billed
    ? t("ยอดออกบิลสุทธิก่อน VAT", "Net billed before VAT")
    : measure === "orders"
      ? t("จำนวน SO ค้างส่ง", "Open sales orders")
      : t("มูลค่า SO ค้างส่งก่อน VAT", "Open order value before VAT");
  return (
    <section
      className="ms-overview"
      aria-label={t("ยอดรวมตามช่วงที่เลือก", "Selected period totals")}
    >
      <div>
        <span>{current}</span>
        <strong>{display(valueIn(period, measure), measure)}</strong>
      </div>
      {billed ? (
        <>
          {(
            [
              [
                "invoice",
                t("ใบแจ้งหนี้", "Invoices"),
                period.invoiceCount,
                period.invoiceExVat,
              ],
              [
                "credit_note",
                t("ใบลดหนี้", "Credit notes"),
                period.creditNoteCount,
                period.creditExVat,
              ],
            ] as const
          ).map(([key, label, documents, value]) => (
            <button
              key={key}
              type="button"
              aria-pressed={kind === key}
              disabled={!documents}
              onClick={() => onKind(key)}
            >
              <span>
                {label}
                {documents != null && " (" + count(documents) + ")"}
                {!!documents && <ChevronRight aria-hidden="true" size={15} />}
              </span>
              <b className={value && value < 0 ? "ms-red" : undefined}>
                {money(value)}
              </b>
            </button>
          ))}
        </>
      ) : measure === "orders" ? (
        <>
          <div>
            <span>{t("มูลค่าก่อน VAT", "Value before VAT")}</span>
            <b>{money(period.openValue)}</b>
          </div>
          <div>
            <span>{t("รายการเลยกำหนดส่ง", "Overdue lines")}</span>
            <b className={overdue?.lines ? "ms-red" : undefined}>
              {overdue ? count(overdue.lines) : "—"}
            </b>
          </div>
        </>
      ) : (
        <>
          <div>
            <span>{t("จำนวน SO", "Sales orders")}</span>
            <b>
              {period.openOrderCount === null
                ? "—"
                : count(period.openOrderCount)}
            </b>
          </div>
          <div>
            <span>
              {t("รายการสินค้า", "Line items")}
              {!!period.openUnpricedLineCount &&
                " · " +
                  t("ไม่มีราคา ", "No price ") +
                  count(period.openUnpricedLineCount)}
            </span>
            <b>
              {period.openLineCount === null
                ? "—"
                : count(period.openLineCount)}
            </b>
          </div>
        </>
      )}
    </section>
  );
}
export function MonthlySalesPopup({
  model,
  choices,
  measure,
  onMeasure,
  selected,
  onMonth,
}: Props) {
  const t = useText();
  // Kept here so the choice survives a change of month.
  const [view, setView] = useState<ListView>("documents");
  const [picked, setPicked] = useState<BillKind | null>(null);
  const { totals, months } = viewOf(model, measure);
  const labels = {
    invoices: t("ยอดออกบิลสุทธิ", "Net billed"),
    line: t("ออเดอร์ลูกค้า", "Customer orders"),
    orders: t("SO ค้างส่ง", "Open SOs"),
    openValue: t("มูลค่า SO ค้างส่ง", "Open SO value"),
  };
  const bill = measure === "invoices";
  const kind = bill ? picked : null;
  const source = bill ? "invoices" : "orders";
  const coverage = model.coverage[source];
  // Live D365 source behind the figures on screen.
  const live = isOpenMeasure(measure)
    ? model.openOrders
    : model.access.invoices
      ? model.billing
      : undefined;
  const reason = (p: Period) =>
    live?.status === "unavailable"
      ? t("อ่าน D365 ไม่สำเร็จ", "D365 unavailable")
      : live?.status === "unlinked"
        ? t("ยังไม่ผูก D365", "No D365 link")
        : !coverage
          ? t("ไม่ทราบช่วงเอกสาร", "Unknown date range")
          : p.to < coverage.from || p.from > coverage.to
            ? live
              ? t("นอกช่วง D365", "Outside D365 dates")
              : t("ไม่มีข้อมูลในไฟล์", "Outside source dates")
            : p.openUnpricedLineCount
              ? t("ไม่มีราคา", "No price")
              : t("ยืนยันตัวกรองไม่ได้", "Unresolved filters");
  // Open orders start at the earliest ship date, where late lines are.
  const recent = isOpenMeasure(measure) ? months : [...months].reverse();
  const current =
    months.find((m) => m.from === selected) ??
    recent.find((m) => m.rows.some((row) => relevant(row, measure))) ??
    recent.find((m) => valueIn(m, measure) != null) ??
    months[0];
  const values = months.map((m) => valueIn(m, measure) ?? 0);
  const below = Math.abs(Math.min(0, ...values)),
    span = below + Math.max(0, ...values) || 1;
  const multi = months.length > 1;
  return (
    <div className="ms-report">
      <div className="ms-toolbar">
        <div
          role="group"
          aria-label={t("ข้อมูลที่แสดง", "Sales measure")}
          className="ms-measures"
        >
          {(["invoices", "line", "orders", "openValue"] as const)
            .filter((k) => choices.includes(k))
            .map((k) => (
              <button
                key={k}
                type="button"
                aria-pressed={measure === k}
                onClick={() => onMeasure(k)}
              >
                {labels[k]}
              </button>
            ))}
        </div>
        <span>
          <CalendarDays aria-hidden="true" size={16} />
          {dates(totals, t)}
        </span>
      </div>
      {measure === "line" ? (
        <div className="ms-compared">
          <DashboardLineTrend
            model={model}
            onOpenBills={(month) => onMeasure("invoices", month)}
          />
        </div>
      ) : (
        <>
          <Overview
            period={totals}
            measure={measure}
            overdue={model.open.overdue}
            kind={kind}
            onKind={(next) => {
              setPicked(next === kind ? null : next);
              setView("documents");
            }}
          />
          <div className={"ms-body" + (multi ? "" : " ms-single")}>
            {multi && (
              <section
                className="ms-periods"
                aria-label={t(
                  "เลือกเดือนเพื่อดูเอกสาร",
                  "Select a month to view documents",
                )}
              >
                <div className="ms-caption">
                  <h3>{t("เลือกเดือน", "Select month")}</h3>
                  <span>
                    {measure === "orders"
                      ? t("จำนวน SO", "SO count")
                      : t("ยอดก่อน VAT (บาท)", "Before VAT (THB)")}
                  </span>
                </div>
                <div className="ms-months">
                  {months.map((m, i) => {
                    const value = valueIn(m, measure);
                    const partial =
                      (bill ? m.invoiceCoverage : m.openCoverage) === "partial";
                    const extra =
                      partial && coverage && value !== null
                        ? m.to > coverage.to
                          ? t("ถึง ", "To ") +
                            dateText(coverage.to, t).replace(/\s\d{4}$/, "")
                          : t("บางส่วน", "Partial")
                        : "";
                    return (
                      <button
                        key={m.from}
                        type="button"
                        className="ms-month"
                        aria-pressed={!kind && m === current}
                        onClick={() => {
                          setPicked(null);
                          onMonth(m.from);
                        }}
                        title={
                          dates(m, t) +
                          (partial
                            ? " · " + t("ข้อมูลบางส่วน", "Partial coverage")
                            : "")
                        }
                      >
                        <span>{monthName(m, t, true)}</span>
                        <small>{extra}</small>
                        <span className="ms-plot" aria-hidden="true">
                          {value !== null && (
                            <span>
                              {below > 0 && (
                                <i
                                  style={{ left: (100 * below) / span + "%" }}
                                />
                              )}
                              {!!value && (
                                <b
                                  data-negative={value < 0}
                                  style={{
                                    left:
                                      (100 * (below + Math.min(0, values[i]))) /
                                        span +
                                      "%",
                                    width:
                                      (100 * Math.abs(values[i])) / span + "%",
                                  }}
                                />
                              )}
                            </span>
                          )}
                        </span>
                        {value === null ? (
                          <em>{reason(m)}</em>
                        ) : (
                          <b className={value < 0 ? "ms-red" : undefined}>
                            {display(value, measure)}
                          </b>
                        )}
                        <ChevronRight aria-hidden="true" size={15} />
                      </button>
                    );
                  })}
                </div>
              </section>
            )}
            {current && (
              <SourceDocuments
                key={measure + current.from + current.to + kind}
                period={kind ? totals : current}
                measure={measure}
                reason={reason(current)}
                single={!multi}
                view={view}
                onView={setView}
                kind={kind}
                onAll={() => setPicked(null)}
              />
            )}
          </div>
        </>
      )}
      <footer>
        {live ? (
          <DashboardSourceTag
            kind="d365"
            asOf={live.status === "live" ? live.fetchedAt : null}
            t={t}
          />
        ) : measure === "line" ? (
          <DashboardSourceTag kind="crm" t={t} />
        ) : (
          <DashboardSourceTag kind="snapshot" asOf={model.asOf} t={t} />
        )}
        {live && (
          <span>
            {t(
              "เฉพาะบัญชีลูกค้าที่ผูก D365 ใน CRM",
              "Only CRM accounts linked to D365",
            )}
          </span>
        )}
        {measure !== "line" && (
          <>
            <span>
              {bill
                ? live
                  ? t("ช่วงที่อ่านจาก D365", "D365 coverage")
                  : t("วันที่ใบแจ้งหนี้และใบลดหนี้", "Invoice and credit dates")
                : t(
                    "กำหนดส่งที่ขอ ทุกช่วงวันที่",
                    "All requested ship dates",
                  )}{" "}
              ·{" "}
              {coverage
                ? dates(coverage, t)
                : t("ไม่ทราบช่วงเอกสาร", "Unknown date range")}
            </span>
            {model.access[source] === "own" && (
              <span>
                {t("เฉพาะลูกค้าที่มีสิทธิ์ดู", "Assigned accounts only")}
              </span>
            )}
            {model.accountFilter && (
              <span>
                {t(
                  "กรองตามข้อมูลและผู้รับผิดชอบปัจจุบัน",
                  "Filtered by current attributes and owner",
                )}
              </span>
            )}
            {totals.unresolved > 0 && (
              <span>
                {t("ยืนยันตัวกรองไม่ได้", "Unresolved lines")} ·{" "}
                {count(totals.unresolved)}
              </span>
            )}
          </>
        )}
      </footer>
    </div>
  );
}
