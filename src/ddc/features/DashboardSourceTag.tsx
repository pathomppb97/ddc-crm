import { Archive, Radio } from "lucide-react";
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
  kind: "snapshot" | "crm" | "evidence";
  t: Translate;
  /** YYYY-MM-DD or ISO time the figure was captured. */
  asOf?: string | null;
}) {
  const Icon = kind === "snapshot" ? Archive : Radio;
  const source =
    kind === "snapshot"
      ? t("ไฟล์ย้อนหลัง (อ้างอิง)", "Historical files (reference)")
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
