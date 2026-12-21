import { useId, useState, type ReactNode } from "react";
import {
  CheckCircle2,
  CircleSlash,
  Database,
  FlaskConical,
  RefreshCw,
  Target,
  TrendingUp,
  User,
  type LucideIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  FA_GROUPS,
  type FaGroup,
  type FaReport,
} from "@/ddc/domain/forecastActual";
import {
  dateText,
  errorText,
  useText,
  type Translate,
} from "../fulfillment/presentation";
import { BarsLegend, ForecastActualBars } from "./ForecastActualBars";
import { ForecastActualList, StatusCount } from "./ForecastActualList";
import { ForecastActualZero } from "./ForecastActualZero";
import "./forecastActual.css";
import {
  groupText,
  hitRateText,
  qty,
  useForecastActual,
} from "./useForecastActual";

const COMPACT_ROWS = 5;

type Props = {
  /** Limits the report to one CRM customer (e.g. inside Customer 360). */
  companyId?: string;
  /** Smaller heading, top rows only; for embedding beside other content. */
  compact?: boolean;
  simplifyEmpty?: boolean;
  /** Optional receipt-date window (YYYY-MM-DD) from the dashboard period. */
  from?: string | null;
  to?: string | null;
};

function Tile({
  icon: Icon,
  label,
  value,
  hint,
}: {
  icon: LucideIcon;
  label: string;
  value: string;
  hint?: ReactNode;
}) {
  return (
    <div className="fa-tile">
      <span className="fa-tile-label">
        <Icon className="size-4" aria-hidden="true" />
        {label}
      </span>
      <span className="fa-tile-value">{value}</span>
      {hint && <span className="fa-tile-hint">{hint}</span>}
    </div>
  );
}

/** Where the numbers come from and when they were read. */
export function SourceLabel({ report, t }: { report: FaReport; t: Translate }) {
  return (
    <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
      <span className="inline-flex items-center gap-1">
        <Database className="size-3.5" aria-hidden="true" />
        {t("ที่มา: คำขอเปิด SO ใน CRM", "Source: CRM SO requests")}
        {" · "}
        {t("ข้อมูล ณ ", "as of ")}
        <time dateTime={report.generatedAt}>
          {dateText(report.generatedAt, t, true)}
        </time>
      </span>
      {report.environments.test > 0 && (
        <span className="inline-flex items-center gap-1 rounded border px-1.5 py-0.5 font-medium">
          <FlaskConical className="size-3.5" aria-hidden="true" />
          D365 TEST
        </span>
      )}
      {report.scope === "own" && (
        <span className="inline-flex items-center gap-1">
          <User className="size-3.5" aria-hidden="true" />
          {t("เฉพาะ Forecast ของฉัน", "My forecasts only")}
        </span>
      )}
      {report.demoIncluded && (
        <span className="inline-flex items-center gap-1">
          <FlaskConical className="size-3.5" aria-hidden="true" />
          {t("รวมข้อมูลทดลอง (demo)", "Includes demo data")}
        </span>
      )}
    </p>
  );
}

function Kpis({ report, t }: { report: FaReport; t: Translate }) {
  const { totals } = report;
  return (
    <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
      <Tile
        icon={Target}
        label={t("Forecast รวม", "Total Forecast")}
        value={qty(totals.forecast)}
        hint={t(
          `${qty(totals.lines)} รายการ จาก ${qty(totals.requests)} คำขอ`,
          `${qty(totals.lines)} lines in ${qty(totals.requests)} requests`,
        )}
      />
      <Tile
        icon={CheckCircle2}
        label={t("Actual รวม", "Total Actual")}
        value={qty(totals.actual)}
        hint={t("ยอดที่ลูกค้ายืนยัน", "Customer-confirmed quantity")}
      />
      <Tile
        icon={TrendingUp}
        label="Hit rate"
        value={hitRateText(totals.hitRate)}
        hint="Actual ÷ Forecast"
      />
      <Tile
        icon={CircleSlash}
        label="Actual 0"
        value={qty(totals.zeroCount)}
        hint={t("รายการที่ลูกค้ายกเลิก/ไม่สั่ง", "Lines the customer dropped")}
      />
    </div>
  );
}

export function ForecastActualPanel({
  companyId,
  compact = false,
  simplifyEmpty = false,
  from,
  to,
}: Props) {
  const t = useText();
  const [group, setGroup] = useState<FaGroup>("item");
  const [expanded, setExpanded] = useState(false);
  const titleId = useId();
  const query = useForecastActual({ group, companyId, from, to });
  const report = query.data;
  const Heading = compact ? "h3" : "h2";
  const rows = report?.groups ?? [];
  const shown = compact && !expanded ? rows.slice(0, COMPACT_ROWS) : rows;
  const groups = companyId
    ? FA_GROUPS.filter((g) => g !== "customer")
    : FA_GROUPS;

  return (
    <section aria-labelledby={titleId} className="fa-panel">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <Heading
            id={titleId}
            className={
              compact ? "text-base font-semibold" : "text-lg font-semibold"
            }
          >
            {t("Forecast เทียบ Actual", "Forecast vs Actual")}
          </Heading>
          <p className="text-sm text-muted-foreground">
            {t(
              "ยอดคาดการณ์ของ Sales เทียบยอดที่ลูกค้ายืนยัน ต่อบรรทัดคำขอเปิด SO",
              "Sales forecast against customer-confirmed quantity, per SO request line",
            )}
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          className="min-h-11 gap-1.5"
          disabled={query.isFetching}
          onClick={() => void query.refetch()}
        >
          <RefreshCw
            className={
              "size-4 " + (query.isFetching ? "motion-safe:animate-spin" : "")
            }
            aria-hidden="true"
          />
          {t("อ่านใหม่", "Refresh")}
        </Button>
      </div>

      <div
        role="group"
        aria-label={t("จัดกลุ่มตาม", "Group by")}
        className="fa-chips"
      >
        {groups.map((g) => (
          <button
            key={g}
            type="button"
            aria-pressed={group === g}
            className="fa-chip"
            onClick={() => {
              setGroup(g);
              setExpanded(false);
            }}
          >
            {groupText(g, t)}
          </button>
        ))}
        {report && rows.length > 0 && <BarsLegend t={t} />}
      </div>

      {query.isPending && (
        <p role="status" className="text-sm text-muted-foreground">
          {t("กำลังอ่าน Forecast และ Actual…", "Loading Forecast and Actual…")}
        </p>
      )}
      {query.isError && (
        <p role="alert" className="ddc-banner-error rounded-lg p-3 text-sm">
          {errorText(query.error, t)}
        </p>
      )}
      {report && (
        <>
          <SourceLabel report={report} t={t} />
          {(!simplifyEmpty || report.totals.lines > 0) && (
            <Kpis report={report} t={t} />
          )}
          {(!simplifyEmpty ||
            report.totals.requests > 0 ||
            report.totals.returned > 0) && (
            <div className="flex flex-wrap gap-x-4 gap-y-1">
              <StatusCount status="issued" count={report.totals.issued} t={t} />
              <StatusCount
                status="pending"
                count={report.totals.pending}
                t={t}
              />
              <StatusCount
                status="returned"
                count={report.totals.returned}
                t={t}
              />
            </div>
          )}
          {rows.length === 0 ? (
            <p className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
              {t(
                "ยังไม่มีคำขอเปิด SO ที่ Sales Admin บันทึก Actual ตัวเลขจะขึ้นที่นี่เมื่อมีการยืนยันยอดกับลูกค้า",
                "No SO request has an Actual yet. Figures appear here once Sales Admin confirms quantities with the customer.",
              )}
            </p>
          ) : (
            <>
              <ForecastActualBars rows={shown} group={group} t={t} />
              <details className="fa-details">
                <summary className="min-h-11 cursor-pointer py-2 text-sm font-medium">
                  {t("ดูตารางรายละเอียด", "Show detail table")}
                </summary>
                <ForecastActualList rows={shown} group={group} t={t} />
              </details>
              {compact && rows.length > COMPACT_ROWS && (
                <Button
                  type="button"
                  variant="ghost"
                  className="min-h-11 self-start"
                  onClick={() => setExpanded((v) => !v)}
                >
                  {expanded
                    ? t("แสดงน้อยลง", "Show less")
                    : t(
                        `แสดงทั้งหมด (${rows.length})`,
                        `Show all (${rows.length})`,
                      )}
                </Button>
              )}
            </>
          )}
          <p className="text-xs text-muted-foreground">
            {t(
              "Forecast/Actual รวมไม่นับคำขอที่ถูกส่งกลับ · นับคำขอล่าสุดของแต่ละ Forecast",
              "Totals exclude returned requests · the latest request per forecast counts",
            )}
            {group !== "item" &&
              t(" · ยอดรวมนับรวมทุกหน่วย", " · units are summed together")}
          </p>
          <ForecastActualZero
            lines={report.zeroActual}
            total={report.totals.zeroCount}
            t={t}
          />
        </>
      )}
    </section>
  );
}
