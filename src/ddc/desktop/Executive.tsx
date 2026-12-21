import { useState } from "react";
import { CanAccess } from "ra-core";
import { Link, useLocation, useSearchParams } from "react-router";
import {
  CalendarDays,
  ChartColumnIncreasing,
  ChevronRight,
  Coins,
  FileSpreadsheet,
  FileText,
  Layers,
  Package,
  Plus,
  SquareCheckBig,
  Target,
  TriangleAlert,
  Users,
  ChartNoAxesColumn,
  SlidersHorizontal,
} from "lucide-react";
import type {
  DashboardSalesTrendModel,
  TrendDocument,
} from "../domain/dashboardSalesTrend";
import type { DashboardEvidenceResponse } from "../domain/dashboardEvidenceTypes";
import type { FilteredProductDemand } from "../domain/dashboardProductDemand";
import { useText } from "../features/fulfillment/presentation";
import { useBangkokDate } from "../features/useFollowUps";
import "./executive.css";

type Props = {
  model: DashboardSalesTrendModel | null;
  demand: FilteredProductDemand;
  report?: DashboardEvidenceResponse;
  customers?: number;
  customerLink: string;
  ungrouped?: number;
  groupLink: string;
  overdue?: number;
  taskCount?: number;
  onExport?: () => void;
  showInvoices: () => void;
  showSurvey: () => void;
  onPeriod: (start: string, end: string) => void;
};
const number = (x?: number | null) =>
  x == null ? "—" : x.toLocaleString("en-US", { maximumFractionDigits: 3 });
const money = (x?: number | null) =>
  x == null
    ? "—"
    : "฿" +
      x.toLocaleString("en-US", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });
const compact = (x: number) =>
  Math.abs(x) >= 100000
    ? (x / 1000000).toFixed(2) + "M"
    : Math.abs(x) >= 1000
      ? (x / 1000).toFixed(1) + "K"
      : number(x);
const colors = [
  "#007334",
  "#86d592",
  "#b1da51",
  "#eeaf41",
  "#4da0ac",
  "#6352a0",
];

function ranked(rows: TrendDocument[], by: "customerName" | "partNumber") {
  const groups = new Map<
    string,
    { name: string; total: number; units: Map<string, number> }
  >();
  for (const row of rows) {
    const key =
      (by === "customerName"
        ? row.linkedCompanyId || row.customerCode
        : row.partNumber) ||
      row[by] ||
      "—";
    const item = groups.get(key) ?? {
      name: row[by] || key,
      total: 0,
      units: new Map<string, number>(),
    };
    item.total += Math.round(row.valueExVat * 100);
    item.units.set(
      row.unit,
      (item.units.get(row.unit) ?? 0) + Math.round(row.quantity * 1000),
    );
    groups.set(key, item);
  }
  return [...groups]
    .map(([key, v]) => ({ key, ...v, total: v.total / 100 }))
    .sort((a, b) => b.total - a.total);
}
function BillingChart({
  model,
  show,
  analysis,
}: {
  model: Props["model"];
  show: () => void;
  analysis: boolean;
}) {
  const t = useText();
  const [quarter, setQuarter] = useState(false);
  const [cursor, setCursor] = useState<string>();
  const points = new Map<string, { name: string; value: number }>();
  for (const m of model?.months ?? []) {
    if (m.netInvoicedExVat === null) continue;
    const key = quarter
      ? m.from.slice(0, 4) + " Q" + Math.ceil(Number(m.from.slice(5, 7)) / 3)
      : m.from;
    const month = new Date(m.from + "T12:00:00Z").toLocaleString(
      t("th-TH", "en-US"),
      {
        month: "short",
        year: (model?.months.length ?? 0) > 12 ? "2-digit" : undefined,
        timeZone: "Asia/Bangkok",
      },
    );
    const point = points.get(key) ?? { name: quarter ? key : month, value: 0 };
    point.value += m.netInvoicedExVat;
    points.set(key, point);
  }
  const items = [...points];
  const peak = Math.max(...items.map(([, p]) => p.value), 1);
  const bottom = Math.min(0, ...items.map(([, p]) => p.value));
  const step = Math.pow(10, Math.floor(Math.log10(peak - bottom))) / 10;
  const scale = Math.ceil((peak - bottom) / step / 7) * step;
  const range = scale * 7;
  const focus =
    cursor && points.has(cursor)
      ? cursor
      : items.find(([, p]) => p.value === peak)?.[0];
  return (
    <section className="ag-card ex-chart">
      <div className="ag-flex">
        <h2 className="ag-caption mr-auto">
          <ChartColumnIncreasing />
          {quarter
            ? t("ยอดออกบิลรายไตรมาส", "Quarterly billing")
            : t("ยอดออกบิลรายเดือน", "Monthly billing")}
        </h2>
        {analysis && (
          <button className="ex-period" onClick={() => setQuarter(!quarter)}>
            {quarter ? t("รายเดือน", "Monthly") : t("รายไตรมาส", "Quarterly")}
          </button>
        )}
      </div>
      {items.length ? (
        <div className="ex-plot">
          <div className="ex-y">
            {Array.from({ length: 8 }, (_, i) => (
              <span key={i}>{compact(bottom + (7 - i) * scale)}</span>
            ))}
          </div>
          <div className="ex-bars" onMouseLeave={() => setCursor(undefined)}>
            {items.map(([key, p]) => (
              <button
                key={key}
                type="button"
                onClick={show}
                onFocus={() => setCursor(key)}
                onBlur={() => setCursor(undefined)}
                onMouseEnter={() => setCursor(key)}
                title={
                  key +
                  " · " +
                  money(p.value) +
                  (analysis
                    ? ""
                    : t(" · % เทียบกับเดือนสูงสุด", " · % of peak month"))
                }
                aria-label={key + " " + money(p.value)}
              >
                <i
                  data-peak={key === focus}
                  style={{
                    height: (Math.abs(p.value) / range) * 100 + "%",
                    bottom:
                      ((Math.min(0, p.value) - bottom) / range) * 100 + "%",
                  }}
                >
                  <strong>
                    {key === focus || analysis || bottom < 0
                      ? compact(p.value)
                      : Math.round((100 * p.value) / peak) + "%"}
                  </strong>
                </i>
                <span>{p.name}</span>
              </button>
            ))}
          </div>
        </div>
      ) : (
        <p>
          {t(
            "ไม่มีข้อมูลบิลที่ยืนยันได้ในช่วงนี้",
            "No verified billing in this period",
          )}
        </p>
      )}
    </section>
  );
}
function Demand({
  demand,
  show,
}: {
  demand: FilteredProductDemand;
  show: () => void;
}) {
  const t = useText();
  const counts = new Map<string, number>();
  for (const row of demand.requirements ?? []) {
    const name = row.family || t("ยังไม่ระบุ", "Unspecified");
    counts.set(name, (counts.get(name) ?? 0) + 1);
  }
  const groups = [...counts].sort((a, b) => b[1] - a[1]);
  const total = demand.requirements?.length;
  let pct = 0;
  const gradient = groups
    .map(([, n], i) => {
      const start = pct;
      pct += (n / (total || 1)) * 100;
      return colors[i % colors.length] + " " + start + "% " + pct + "%";
    })
    .join(",");
  return (
    <section className="ag-card ex-demand">
      <h2 className="ag-caption">
        <Layers />
        {t("ความต้องการสินค้า", "Product demand")}
      </h2>
      <button type="button" onClick={show} className="ex-ring-area">
        <span
          className="ex-ring"
          style={{
            background: gradient
              ? "conic-gradient(" + gradient + ")"
              : undefined,
          }}
        >
          <span>
            <b>{number(total)}</b>
            {t("รายการ", "records")}
          </span>
        </span>
        <span className="ex-legend">
          {groups.length
            ? groups.map(([name, n], i) => (
                <span key={name}>
                  <i style={{ background: colors[i % colors.length] }} />
                  <span>
                    {name}
                    <b>
                      {n} {t("รายการ", "records")} ·{" "}
                      {Math.round((100 * n) / (total || 1))}%
                    </b>
                  </span>
                </span>
              ))
            : t("ไม่มีรายการสำรวจที่แสดงได้", "No survey records to show")}
        </span>
      </button>
    </section>
  );
}
export function Executive({
  model,
  report,
  demand,
  customerLink,
  customers,
  groupLink,
  ungrouped,
  overdue,
  taskCount,
  onExport,
  onPeriod,
  showSurvey,
  showInvoices,
}: Props) {
  const t = useText();
  const today = useBangkokDate();
  const [params] = useSearchParams();
  const analysis = useLocation().pathname === "/analytics";
  const year = Number((params.get("from") || today).slice(0, 4)),
    current = Number(today.slice(0, 4));
  const years = [
    ...new Set([
      year,
      current + 1,
      current,
      current - 1,
      current - 2,
      current - 3,
      2026,
    ]),
  ]
    .filter(Number.isFinite)
    .sort((a, b) => b - a);
  const totals = model?.totals;
  const billed = totals?.netInvoicedExVat;
  const billedRows = (totals?.rows ?? []).filter(
    (r) => r.kind !== "open_order",
  );
  const buyers = ranked(billedRows, "customerName"),
    parts = ranked(billedRows, "partNumber");
  const metric = (key: string) => report?.metrics.find((m) => m.key === key);
  const promised = metric("ordersPromised");
  const missing =
    promised?.value != null && promised.denominator != null
      ? promised.denominator - promised.value
      : null;
  const more = () => {
    const element = document.getElementById("ag-reports");
    element?.focus({ preventScroll: true });
    if (element)
      window.scrollTo({
        top: element.getBoundingClientRect().top + window.scrollY - 88,
      });
  };
  const dates = model?.coverage.invoices;
  const read = t("ข้อมูลถึง", "Through");
  const families = Object.entries(totals?.invoiceQtyByUnit ?? {});
  const tiles = analysis
    ? [
        {
          icon: Package,
          name: t("จำนวนหน่วยขาย", "Billed quantity"),
          value:
            families.map(([unit, n]) => number(n) + " " + unit).join(" · ") ||
            "—",
        },
        {
          icon: Users,
          name: t("ลูกค้าที่ซื้อ", "Billed customers"),
          value: number(billed == null ? null : buyers.length),
        },
        {
          icon: Coins,
          name: t("เฉลี่ยสุทธิต่อบิล", "Net per invoice"),
          value: money(
            billed != null && totals?.invoiceCount
              ? billed / totals.invoiceCount
              : null,
          ),
        },
        {
          icon: FileText,
          name: t("ใบแจ้งหนี้", "Invoices"),
          value: number(totals?.invoiceCount),
        },
      ]
    : [
        {
          icon: Users,
          name: t("ลูกค้าทั้งหมด", "Customers"),
          value: number(customers),
          to: customerLink,
        },
        {
          icon: Package,
          name: t("งานส่งมอบที่เปิดอยู่", "Open deliveries"),
          value: number(metric("openOrders")?.value),
          to: "/fulfillment?status=open",
        },
        {
          icon: Target,
          name: t("งานติดตาม", "Follow-ups"),
          value: number(taskCount),
          to:
            "/action_items?filter=" +
            encodeURIComponent(
              JSON.stringify({ "status@in": "(open,in_progress)" }),
            ),
        },
      ];
  return (
    <div className={"ag-layout ex-board" + (analysis ? " ex-analysis" : "")}>
      <div className="ag-flex ex-top">
        <h1 className="ag-title">
          {analysis
            ? t("วิเคราะห์ยอดขาย", "Sales analytics")
            : t("แดชบอร์ดผู้บริหาร", "Executive dashboard")}
        </h1>
        <select
          aria-label={t("ปีรายงาน", "Year")}
          value={year}
          onChange={(e) => {
            const y = e.target.value;
            onPeriod(
              y + "-01-01",
              Number(y) === current ? today : y + "-12-31",
            );
          }}
        >
          {years.map((y) => (
            <option key={y} value={y}>
              {t("ปี " + (y + 543), String(y))}
            </option>
          ))}
        </select>
        <button
          className="ex-filter"
          onClick={more}
          aria-label={t("ตัวกรองและรายละเอียด", "Filters and details")}
        >
          <SlidersHorizontal />
          {params.size > 0 && t("ตัวกรอง", "Filters")}
        </button>
        <button
          type="button"
          className="ag-alt ml-auto"
          disabled={!onExport}
          onClick={onExport}
        >
          <FileSpreadsheet />
          {t("ส่งออก Excel", "Export Excel")}
        </button>
        {analysis ? (
          <button className="ag-primary" onClick={showInvoices}>
            <ChartNoAxesColumn />
            {t("รายงานละเอียด", "Detailed report")}
          </button>
        ) : (
          <CanAccess action="create" resource="activities">
            <Link to="/field-visit" className="ag-primary">
              <Plus />
              {t("บันทึกเข้าพบลูกค้า", "Log customer visit")}
            </Link>
          </CanAccess>
        )}
      </div>
      <div className="ex-kpis">
        <button
          className="ag-hero"
          onClick={showInvoices}
          disabled={billed == null}
        >
          <span>
            <FileText />
            {t("ยอดออกบิลสุทธิก่อน VAT", "Net billed before VAT")}
          </span>
          <strong>{money(billed)}</strong>
          <small>
            {dates && billed != null
              ? read +
                " " +
                (totals && totals.to < dates.to ? totals.to : dates.to)
              : t("ยังไม่มีข้อมูลที่ยืนยันได้", "No verified data")}
          </small>
        </button>
        {tiles.map(({ icon: Icon, name, value, ...rest }) => {
          const content = (
            <>
              <span>
                <Icon />
                {name}
              </span>
              <strong>{value}</strong>
            </>
          );
          return "to" in rest &&
            typeof rest.to === "string" &&
            value !== "—" ? (
            <Link key={name} to={rest.to} className="ag-card">
              {content}
            </Link>
          ) : (
            <div key={name} className="ag-card">
              {content}
            </div>
          );
        })}
      </div>
      <div className="ex-figures">
        <BillingChart model={model} show={showInvoices} analysis={analysis} />
        {analysis ? (
          <section className="ag-card ex-buyers">
            <h2 className="ag-caption">
              <Users />
              {t("ลูกค้ายอดซื้อสูงสุด", "Top customers")}
            </h2>
            {buyers.slice(0, 5).map((item, i) => (
              <div key={item.key}>
                <b>{i + 1}</b>
                <span>
                  {item.name}
                  <meter
                    min={0}
                    max={Math.max(buyers[0].total, 1)}
                    value={Math.max(item.total, 0)}
                  />
                </span>
                <strong>{money(item.total)}</strong>
              </div>
            ))}
            {!buyers.length && <p>{t("ไม่มีรายการ", "No entries")}</p>}
          </section>
        ) : (
          <Demand demand={demand} show={showSurvey} />
        )}
      </div>
      {analysis ? (
        <section className="ag-card ex-products">
          <h2 className="ag-caption">
            <Package />
            {t("ยอดขายตามสินค้า", "Product sales")}
          </h2>
          <table className="ag-sheet">
            <thead>
              <tr>
                <th>#</th>
                <th>{t("สินค้า", "Item")}</th>
                <th>{t("ยอดสุทธิก่อน VAT", "Net before VAT")}</th>
                <th>{t("สัดส่วนยอดขาย", "Revenue share")}</th>
                <th>{t("จำนวนหน่วย", "Quantity")}</th>
              </tr>
            </thead>
            <tbody>
              {parts.map((p, i) => (
                <tr key={p.key}>
                  <td>{i + 1}</td>
                  <td>{p.name}</td>
                  <td>
                    <strong>{money(p.total)}</strong>
                  </td>
                  <td>
                    {billed ? ((100 * p.total) / billed).toFixed(1) + "%" : "—"}
                  </td>
                  <td>
                    {[...p.units]
                      .map(([u, n]) => number(n / 1000) + " " + u)
                      .join(" · ")}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!parts.length && <p>{t("ไม่มีรายการ", "No entries")}</p>}
        </section>
      ) : (
        <section className="ag-card ex-follow">
          <h2 className="ag-caption">
            <SquareCheckBig />
            {t("งานที่ต้องติดตาม", "Follow-up required")}
          </h2>
          {[
            {
              Icon: TriangleAlert,
              to: "/calendar?view=overdue",
              text: t("งานติดตามเกินกำหนด", "Overdue follow-ups"),
              value: overdue,
            },
            {
              Icon: CalendarDays,
              to: "/fulfillment?status=promiseMissing",
              text: t(
                "ออเดอร์ที่ยังไม่มีวันส่งมอบ",
                "Orders without a promised date",
              ),
              value: missing,
            },
            {
              Icon: Users,
              to: groupLink,
              text: t(
                "ลูกค้าที่ยังไม่ได้จัดกลุ่ม",
                "Customers awaiting classification",
              ),
              value: ungrouped,
            },
          ].map(({ Icon, to, text, value }) =>
            value == null ? null : (
              <Link key={to} to={to}>
                <Icon />
                {text}
                <b>{number(value)}</b>
                <ChevronRight />
              </Link>
            ),
          )}
        </section>
      )}
      <button
        className="ex-detail"
        type="button"
        onClick={more}
        id="ag-reports"
      >
        <SlidersHorizontal />
        {t(
          "ตัวกรอง รายงานเพิ่มเติม และข้อมูล D365",
          "Filters, more reports and D365",
        )}
      </button>
    </div>
  );
}
