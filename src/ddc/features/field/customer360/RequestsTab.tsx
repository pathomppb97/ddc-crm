import { ClipboardPlus, FileText } from "lucide-react";
import { Link } from "react-router";
import { Button } from "@/components/ui/button";
import { StatusBadge, type StatusTone } from "../../../ui/StatusBadge";
import { EmptyState, ErrorState } from "../../../ui/StateViews";
import { formatThaiDate } from "../../../ui/thaiDate";
import { soRequestLink } from "../../../layout/navAccess";
import { useText } from "../../fulfillment/presentation";
import type { Stage } from "../../fulfillment/requests/groups";
import { fmt, stageLabel } from "../../fulfillment/requests/stage";
import { ReportIssueButton } from "../../serviceCases/ServiceCaseSo";
import { useCompanyErpOrders, useCompanyRequests } from "./c360Data";
import { useDdcLocale } from "../../../ui/labels";
import { purchaseHistory } from "./c360Model";

const STAGE_STATUS: Record<Stage, StatusTone> = {
  awaiting: "info",
  cocheck: "review",
  opening: "progress",
  verify: "danger",
  issued: "success",
  returned: "returned",
};

/** Link-styled shared Button for "ขอเปิด SO". */
export function RequestSoButton({ to, label }: { to: string; label?: string }) {
  const t = useText();
  return (
    <Button
      variant="outline"
      className="min-h-11 gap-2"
      nativeButton={false}
      render={<Link to={to} />}
    >
      <ClipboardPlus aria-hidden="true" />
      {label ?? t("ขอเปิด SO", "Request SO")}
    </Button>
  );
}

export function RequestsTab({
  companyId,
  account,
  canCreate,
}: {
  companyId: string | number;
  account?: string | null;
  canCreate: boolean;
}) {
  const t = useText();
  const locale = useDdcLocale();
  const { groups, isLoading, isError, retry } = useCompanyRequests(
    companyId,
    true,
  );
  const erp = useCompanyErpOrders(account, true);
  const { d365 } = purchaseHistory(erp.data?.rows ?? [], account, []);
  return (
    <div className="space-y-3">
      {canCreate && (
        <RequestSoButton to={soRequestLink({ company: companyId })} />
      )}
      <h3 className="text-sm font-semibold">
        {t("คำขอเปิด SO ของลูกค้ารายนี้", "SO requests for this customer")}
      </h3>
      {isError ? (
        <ErrorState onRetry={retry} />
      ) : isLoading ? (
        <p className="text-sm text-muted-foreground" role="status">
          {t("กำลังโหลด…", "Loading…")}
        </p>
      ) : groups.length === 0 ? (
        <EmptyState
          icon={FileText}
          title={t("ยังไม่มีคำขอ SO", "No SO requests yet")}
        />
      ) : (
        <ul className="space-y-2">
          {groups.map((g) => (
            <li
              key={g.key}
              className="space-y-1.5 rounded-xl border p-3 text-sm"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <StatusBadge
                  label={stageLabel(g.stage, t)}
                  tone={STAGE_STATUS[g.stage]}
                />
                <span className="text-xs text-muted-foreground">
                  {formatThaiDate(
                    g.request?.created_at ?? g.plans[0]?.createdAt,
                    locale,
                  )}
                </span>
              </div>
              <p>
                {t("Forecast", "Forecast")} {fmt(g.forecastTotal)}
                {g.actualTotal != null &&
                  ` · ${t("Actual", "Actual")} ${fmt(g.actualTotal)}`}
                {` · ${g.lines.length} ${t("รายการ", "lines")}`}
              </p>
              {g.request?.erp_so && (
                <div className="flex flex-wrap items-center gap-2">
                  <strong>{g.request.erp_so}</strong>
                  <ReportIssueButton
                    so={g.request.erp_so}
                    companyId={companyId}
                  />
                </div>
              )}
              <Link
                className="text-primary underline"
                to={`/fulfillment?tab=requests&request=${encodeURIComponent(g.key)}`}
              >
                {t("เปิดคำขอ", "Open request")}
              </Link>
            </li>
          ))}
        </ul>
      )}
      <h3 className="pt-2 text-sm font-semibold">
        {t("ใบสั่งขาย D365", "D365 sales orders")}
      </h3>
      {!account ? (
        <p className="text-sm text-muted-foreground">
          {t("ยังไม่ได้ผูกรหัสลูกค้า D365", "No D365 customer account linked")}
        </p>
      ) : erp.isError ? (
        <ErrorState onRetry={() => void erp.refetch()} />
      ) : (
        <ul className="space-y-2">
          {d365.slice(0, 10).map((o) => (
            <li
              key={o.so}
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border p-3 text-sm"
            >
              <span>
                <strong>{o.so}</strong> · {o.status} ·{" "}
                {formatThaiDate(o.created_at, locale)}
              </span>
              <ReportIssueButton so={o.so} companyId={companyId} />
            </li>
          ))}
          {erp.data && d365.length === 0 && (
            <li className="text-sm text-muted-foreground">
              {t("ยังไม่มีใบสั่งขายใน D365", "No D365 sales orders")}
            </li>
          )}
        </ul>
      )}
    </div>
  );
}
