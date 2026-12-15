import { useState } from "react";
import { Link } from "react-router";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import type {
  DashboardLineOrder,
  DashboardPartEvidence,
} from "../domain/dashboardEvidenceTypes";
import type { FilteredProductDemand } from "../domain/dashboardProductDemand";
import { DashboardLineProducts } from "./DashboardLineProducts";
import { useText, type Translate } from "./fulfillment/presentation";

function partLabel(row: DashboardPartEvidence, t: Translate) {
  if (row.match === "unmatched")
    return t("รหัสสินค้าไม่พบในแคตตาล็อก", "Product ID missing from catalog");
  if (row.match === "unavailable")
    return t("ข้อมูลแคตตาล็อกอยู่นอกสิทธิ์", "Catalog detail unavailable");
  return (
    [row.partNumber, row.label]
      .filter((name, index, names) => name && names.indexOf(name) === index)
      .join(" · ") ||
    (row.match === "custom"
      ? t("พาร์ทตามคำขอ", "Custom part")
      : t("ไม่ได้ระบุสินค้า", "Unspecified part"))
  );
}

function RankedBars({
  rows,
  unit,
  format,
}: {
  rows: [string, number][];
  unit: string;
  format: (n: number) => string;
}) {
  const max = Math.max(1, ...rows.map(([, value]) => value));
  return (
    <ol className="space-y-3">
      {rows.slice(0, 8).map(([label, value]) => (
        <li key={label} className="space-y-1">
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span className="min-w-0 break-words leading-snug">{label}</span>
            <strong className="shrink-0 tabular-nums">
              {format(value)} {unit}
            </strong>
          </div>
          <div
            aria-hidden="true"
            className="h-2 overflow-hidden rounded-sm bg-muted"
          >
            <div
              className="h-full rounded-sm bg-primary"
              style={{ width: `${(value / max) * 100}%` }}
            />
          </div>
        </li>
      ))}
    </ol>
  );
}

export type DemandSource = "line" | "visits" | "survey" | "interest";
export function DashboardProductDemand({
  model,
  lineOrders,
  lineUnresolved = 0,
  status,
  onRetry,
  period,
  interest,
  remote,
  selected,
  onSelect,
}: {
  model: FilteredProductDemand;
  lineOrders?: DashboardLineOrder[] | null;
  lineUnresolved?: number;
  status: "loading" | "error" | "denied" | "ready";
  onRetry: () => void;
  period: string;
  interest: [string, number][];
  remote: boolean;
  selected: DemandSource | null;
  onSelect: (source: DemandSource) => void;
}) {
  const t = useText();
  const fmt = (n: number) =>
    n.toLocaleString(t("th-TH", "en-GB"), { maximumFractionDigits: 4 });
  const [selectedUnit, setSelectedUnit] = useState("");
  const [page, setPage] = useState(0);
  const orders = remote && status === "ready" ? lineOrders : null;
  const defaultSource =
    orders && (orders.length || lineUnresolved)
      ? "line"
      : model.visitParts?.length
        ? "visits"
        : model.requirements?.length
          ? "survey"
          : interest.length || !remote
            ? "interest"
            : model.visitParts !== null
              ? "visits"
              : model.requirements !== null
                ? "survey"
                : "visits";
  const view =
    (selected === "interest" && !interest.length && remote) ||
    (selected === "line" && !orders)
      ? defaultSource
      : (selected ?? defaultSource);
  const units = [...model.unitTotals.keys()].sort();
  const unit = units.includes(selectedUnit) ? selectedUnit : (units[0] ?? "");
  const amounts = new Map<string, number>();
  const add = (name: string, value: number) =>
    amounts.set(name, (amounts.get(name) ?? 0) + value);
  if (view === "visits") {
    for (const row of model.visitParts ?? []) {
      if (row.quantity !== null && row.uom?.trim().toLowerCase() === unit)
        add(partLabel(row, t), row.quantity);
    }
  } else if (view === "survey") {
    for (const row of model.requirements ?? [])
      add(row.family || t("ไม่ระบุกลุ่มสินค้า", "Family unspecified"), 1);
  } else if (view === "interest") {
    for (const [name, count] of interest) add(name, count);
  }
  const ranked = [...amounts.entries()].sort(
    (a, b) => b[1] - a[1] || a[0].localeCompare(b[0]),
  );
  const title = t("ความต้องการสินค้าที่บันทึก", "Recorded product demand");
  const pages = Math.ceil(
    (view === "visits"
      ? (model.visitParts?.length ?? 0)
      : (model.requirements?.length ?? 0)) / 10,
  );
  const currentPage = Math.min(page, Math.max(0, pages - 1));
  const available =
    view === "visits"
      ? model.visitParts !== null
      : view === "survey"
        ? model.requirements !== null
        : true;
  const source = t("แหล่งความต้องการสินค้า", "Product demand source");
  return (
    <Card role="region" aria-label={title} className="min-w-0 gap-3">
      <CardHeader className="gap-3 pb-0">
        <CardTitle className="text-base font-semibold">{title}</CardTitle>
        <label className="grid min-w-0 gap-1 text-sm font-medium">
          {source}
          <select
            aria-label={source}
            className="ddc-select w-full max-w-full"
            value={view}
            onChange={(e) => {
              onSelect(e.target.value as DemandSource);
              setPage(0);
            }}
          >
            {orders && (
              <option value="line">
                {t("สินค้าที่ลูกค้าสั่งซื้อ", "Products ordered by customers")}
              </option>
            )}
            {remote && (
              <>
                <option value="visits">
                  {t("รายการจากการเยี่ยมลูกค้า", "Visit demand lines")}
                </option>
                <option value="survey">
                  {t("ความต้องการจากแบบสำรวจ", "Survey requirements")}
                </option>
              </>
            )}
            {(interest.length > 0 || !remote) && (
              <option value="interest">
                {t("ความสนใจจากโปรไฟล์ลูกค้า", "Customer profile interests")}
              </option>
            )}
          </select>
        </label>
      </CardHeader>
      <CardContent className="min-w-0 space-y-4">
        {view === "line" ? (
          <DashboardLineProducts
            orders={orders ?? []}
            unresolved={lineUnresolved}
            period={period}
          />
        ) : view === "visits" ? (
          <p className="text-xs text-muted-foreground">
            {t("ตามวันที่เยี่ยมลูกค้า", "By visit date")} · {period}
          </p>
        ) : view === "survey" ? (
          <p className="text-xs text-muted-foreground">
            {t(
              "แบบสำรวจไม่มีวันที่ จึงแสดงทุกช่วงเวลา ภายใต้ตัวกรองลูกค้าและสินค้า",
              "Undated survey records across all dates, with customer and product filters applied",
            )}
          </p>
        ) : (
          <p className="text-xs text-muted-foreground">
            {t(
              "จากกลุ่มสินค้าที่ระบุในโปรไฟล์ลูกค้าปัจจุบัน",
              "Current product family assignments on customer profiles",
            )}
          </p>
        )}
        {view === "line" ? null : !available ? (
          <p role="status" className="rounded-md bg-muted/50 p-3 text-sm">
            {status === "loading"
              ? t("กำลังอ่านข้อมูล…", "Loading demand records…")
              : status === "denied"
                ? t(
                    "บัญชีนี้ไม่มีสิทธิ์อ่านแหล่งข้อมูลนี้",
                    "Your account has no access to this source",
                  )
                : status === "error"
                  ? t(
                      "อ่านข้อมูลความต้องการสินค้าไม่สำเร็จ",
                      "Product demand could not be loaded",
                    )
                  : t(
                      "ไม่มีข้อมูลแหล่งนี้ที่บัญชีอ่านได้",
                      "This source is unavailable to your account",
                    )}
            {status === "error" && (
              <Button size="sm" variant="link" onClick={onRetry}>
                {t("ลองอีกครั้ง", "Retry")}
              </Button>
            )}
          </p>
        ) : (
          <>
            {view === "visits" && (
              <div className="rounded-md border bg-muted/25 px-3 py-2.5">
                {unit && (
                  <p className="text-lg font-semibold tabular-nums">
                    {fmt(model.unitTotals.get(unit) ?? 0)} {unit}
                  </p>
                )}
                <p className="text-xs text-muted-foreground">
                  {t("ความต้องการจากการเยี่ยม", "Visit demand")} ·{" "}
                  {fmt(model.visitParts?.length ?? 0)}{" "}
                  {t("รายการ จาก", "lines from")} {fmt(model.visitCount)}{" "}
                  {t("การเยี่ยม", "visits")}
                </p>
                {units.length > 1 && (
                  <label className="mt-2 flex items-center gap-2 text-xs">
                    {t("หน่วย", "Unit")}{" "}
                    <select
                      aria-label={t("หน่วยความต้องการสินค้า", "Demand unit")}
                      className="ddc-select"
                      value={unit}
                      onChange={(e) => setSelectedUnit(e.target.value)}
                    >
                      {units.map((u) => (
                        <option key={u}>{u}</option>
                      ))}
                    </select>
                  </label>
                )}
              </div>
            )}
            {view === "survey" && (
              <p className="rounded-md border bg-muted/25 px-3 py-2.5 text-sm">
                <strong className="text-lg tabular-nums">
                  {fmt(model.requirements?.length ?? 0)}
                </strong>{" "}
                {t("รายการสำรวจ จากลูกค้า", "survey records from")}{" "}
                {fmt(model.surveyCustomers)} {t("ราย", "customers")}
              </p>
            )}
            {ranked.length ? (
              <RankedBars
                rows={ranked}
                unit={view === "visits" ? unit : t("รายการ", "records")}
                format={fmt}
              />
            ) : (
              <p className="text-sm text-muted-foreground">
                {view === "visits"
                  ? t(
                      "ยังไม่มีปริมาณพร้อมหน่วยจากการเยี่ยมในช่วงและตัวกรองที่เลือก",
                      "No visit quantity with a unit matches this period and these filters",
                    )
                  : t(
                      "ไม่มีรายการตรงกับตัวกรอง",
                      "No records match these filters",
                    )}
              </p>
            )}
            {ranked.length > 8 && (
              <p className="text-xs text-muted-foreground">
                {t("แสดง 8 อันดับแรกจาก", "Top 8 of")} {fmt(ranked.length)}
              </p>
            )}
            {view === "visits" && model.unquantified > 0 && (
              <p className="text-xs">
                {t("รอระบุจำนวนหรือหน่วย", "Missing quantity or unit")} ·{" "}
                {model.unquantified} {t("รายการ", "lines")}
              </p>
            )}
            {view === "visits" && model.undated > 0 && (
              <p className="text-xs">
                {t(
                  "ไม่รวมรายการที่ไม่มีวันที่เยี่ยม",
                  "Undated visit lines excluded",
                )}{" "}
                · {model.undated}
              </p>
            )}
            {(view === "visits"
              ? model.visitMissingFamily
              : view === "survey"
                ? model.surveyMissingFamily
                : 0) > 0 && (
              <p className="text-xs">
                {t(
                  "รายการที่ยังจับคู่กลุ่มสินค้าไม่ได้อยู่นอกผลลัพธ์",
                  "Records without a verified product family are outside this result",
                )}
              </p>
            )}
            {view !== "interest" && pages > 0 && (
              <details className="border-t pt-3">
                <summary className="cursor-pointer text-sm font-medium text-primary underline underline-offset-2">
                  {t("ดูรายการต้นทาง", "View source records")}
                </summary>
                <ul className="mt-2 divide-y text-xs">
                  {view === "visits"
                    ? model.visitParts
                        ?.slice(currentPage * 10, currentPage * 10 + 10)
                        .map((row) => (
                          <li key={row.id} className="space-y-1 py-2">
                            <p className="break-words">
                              {partLabel(row, t)} ·{" "}
                              {row.quantity === null
                                ? t("ยังไม่มีจำนวน", "Quantity unknown")
                                : fmt(row.quantity)}{" "}
                              {row.uom ?? t("ไม่ระบุหน่วย", "Unit unspecified")}
                            </p>
                            <Link
                              className="text-primary underline"
                              to={`/activities/${encodeURIComponent(row.activityId)}/show`}
                            >
                              {t("เปิดการเยี่ยม", "Open visit")} · {row.date} ·
                              #{row.activityId}
                            </Link>
                          </li>
                        ))
                    : model.requirements
                        ?.slice(currentPage * 10, currentPage * 10 + 10)
                        .map((row) => (
                          <li key={row.id} className="py-2">
                            <Link
                              className="text-primary underline"
                              to={`/customer_requirements/${encodeURIComponent(row.id)}/show`}
                            >
                              {row.family ||
                                t(
                                  "ไม่ระบุกลุ่มสินค้า",
                                  "Family unspecified",
                                )}{" "}
                              · {t("รายการสำรวจ", "Survey record")} #{row.id}
                            </Link>
                          </li>
                        ))}
                </ul>
                {pages > 1 && (
                  <div className="flex items-center gap-2 pt-2 text-xs">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={currentPage === 0}
                      onClick={() => setPage(currentPage - 1)}
                    >
                      {t("ก่อนหน้า", "Previous")}
                    </Button>
                    {currentPage + 1} / {pages}
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={currentPage + 1 >= pages}
                      onClick={() => setPage(currentPage + 1)}
                    >
                      {t("ถัดไป", "Next")}
                    </Button>
                  </div>
                )}
              </details>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}
