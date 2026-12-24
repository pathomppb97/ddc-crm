import { Archive, Radio, RefreshCw } from "lucide-react";
import type { DashboardBilling } from "../domain/dashboardSalesTrend";
import { dateText, type Translate } from "./fulfillment/presentation";

/**
 * Freshness label for a dashboard figure: where it comes from and when it
 * was captured. Snapshot sources (exported files) must never read as live.
 */
export function DashboardSourceTag({
  kind,
  t,
  asOf,
}: {
  kind: "snapshot" | "crm" | "evidence" | "d365";
  t: Translate;
  /** YYYY-MM-DD or ISO time the figure was captured. */
  asOf?: string | null;
}) {
  const Icon = kind === "snapshot" ? Archive : Radio;
  const source =
    kind === "snapshot"
      ? t("ไฟล์ย้อนหลัง (อ้างอิง)", "Historical files (reference)")
      : kind === "d365"
        ? "D365 Production · DDC"
        : kind === "evidence"
          ? t("ทะเบียน CRM", "CRM registers")
          : t("ข้อมูล CRM ปัจจุบัน", "Current CRM data");
  return (
    <span
      data-testid="dashboard-source-tag"
      className="inline-flex flex-wrap items-center gap-1 text-[11px] leading-tight text-muted-foreground"
    >
      <Icon className="size-3" aria-hidden="true" />
      {source}
      {asOf && (
        <>
          {" · "}
          {t("ข้อมูล ณ ", "as of ")}
          <time dateTime={asOf}>{dateText(asOf, t, asOf.length > 10)}</time>
        </>
      )}
    </span>
  );
}

export function BillingNotice({
  billing,
  openOrders,
  failed,
  busy,
  onRetry,
  t,
}: {
  billing?: DashboardBilling;
  openOrders?: DashboardBilling;
  failed?: boolean;
  busy?: boolean;
  onRetry: () => void;
  t: Translate;
}) {
  const billingDown = failed || billing?.status === "unavailable";
  const ordersDown = failed || openOrders?.status === "unavailable";
  const unlinked =
    !billingDown &&
    !ordersDown &&
    (billing?.status === "unlinked" || openOrders?.status === "unlinked");
  if (!billingDown && !ordersDown && !unlinked) return null;
  return (
    <div
      className="ddc-banner-warning flex flex-wrap items-center justify-between gap-2 rounded-lg px-4 py-2.5 text-sm"
      role={unlinked ? "status" : "alert"}
    >
      <span>
        {unlinked
          ? t(
              "ไม่มีลูกค้าที่ผูกบัญชี D365 ในขอบเขตที่เลือก กรุณาตรวจตัวกรองและผู้รับผิดชอบ",
              "No D365 customers in this scope. Check customer links, filters and assignments.",
            )
          : billingDown && ordersDown
            ? t(
                "อ่านข้อมูลจาก D365 ไม่สำเร็จ จึงยังแสดงยอดออกบิลและ SO ค้างส่งไม่ได้",
                "D365 could not be read. Billing and open sales orders are unavailable.",
              )
            : ordersDown
              ? t(
                  "อ่าน SO ค้างส่งจาก D365 ไม่สำเร็จ จึงยังแสดงยอดค้างส่งไม่ได้",
                  "D365 open sales orders could not be read. Open order totals are unavailable.",
                )
              : t(
                  "อ่านใบแจ้งหนี้และใบลดหนี้จาก D365 ไม่สำเร็จ จึงยังแสดงยอดออกบิลไม่ได้",
                  "D365 invoices and credit notes could not be read. Billing totals are unavailable.",
                )}
      </span>
      <button
        type="button"
        className="inline-flex items-center gap-1.5 rounded-md border bg-card px-3 py-1.5 text-foreground"
        disabled={busy}
        onClick={onRetry}
      >
        <RefreshCw
          size={15}
          aria-hidden="true"
          className={busy ? "animate-spin" : undefined}
        />
        {busy ? t("กำลังอ่าน…", "Reading…") : t("ลองอีกครั้ง", "Retry")}
      </button>
    </div>
  );
}

export function SalesLineReference({
  row,
  t,
}: {
  row: {
    sourceId: string;
    sourceRow: number;
    orderNo: string;
    lineBeforeAdjustment?: number;
    valuation?: string;
  };
  t: Translate;
}) {
  if (row.sourceId === "D365")
    return (
      <>
        D365{row.orderNo && " · SO " + row.orderNo} · {t("บรรทัด", "line")}{" "}
        {row.sourceRow}
        {row.valuation === "unpriced" && <> · {t("ไม่มีราคา", "No price")}</>}
        {row.lineBeforeAdjustment != null && (
          <>
            {" "}
            ·{" "}
            {t(
              "หลังเฉลี่ยส่วนลดหรือปรับยอดท้ายบิล",
              "Includes allocated document adjustments",
            )}
          </>
        )}
      </>
    );
  return (
    <>
      {row.sourceId} · CSV {t("แถว", "row")} {row.sourceRow}
    </>
  );
}
