import { Receipt } from "lucide-react";
import { EmptyState, ErrorState } from "../../../ui/StateViews";
import { formatThaiDate } from "../../../ui/thaiDate";
import { useDdcLocale } from "../../../ui/labels";
import { useText } from "../../fulfillment/presentation";
import { ReportIssueButton } from "../../serviceCases/ServiceCaseSo";
import { useCompanyErpOrders, useCompanyRows } from "./c360Data";
import { purchaseHistory } from "./c360Model";
import { SourceLabel } from "./ExcelTabs";

const clean = (v: unknown) =>
  typeof v === "string" && v.trim() ? v.replace(/\n/g, " / ") : "—";

/** D365 sales orders first; Excel season figures shown apart and never summed. */
export function PurchasesTab({
  companyId,
  account,
}: {
  companyId: string | number;
  account?: string | null;
}) {
  const t = useText();
  const locale = useDdcLocale();
  const erp = useCompanyErpOrders(account, true);
  const excel = useCompanyRows("customer_purchase_history", companyId);
  const history = purchaseHistory(erp.data?.rows ?? [], account, excel);
  return (
    <div className="space-y-3">
      <h3 className="c360-section">
        {t("ใบสั่งขายจริงจาก D365", "Actual D365 sales orders")} (
        {history.d365Count})
      </h3>
      {!account ? (
        <p className="text-sm text-muted-foreground">
          {t("ยังไม่ได้ผูกรหัสลูกค้า D365", "No D365 customer account linked")}
        </p>
      ) : erp.isError ? (
        <ErrorState onRetry={() => void erp.refetch()} />
      ) : history.d365.length === 0 ? (
        <EmptyState
          icon={Receipt}
          title={t("ยังไม่มีใบสั่งขายใน D365", "No D365 sales orders")}
        />
      ) : (
        <ul className="space-y-2">
          {history.d365.map((o) => (
            <li
              key={o.so}
              className="c360-card flex min-h-11 flex-wrap items-center justify-between gap-2 p-3 text-sm"
            >
              <span>
                <strong>{o.so}</strong> · {o.status} ·{" "}
                {formatThaiDate(o.created_at, locale)}
              </span>
              <ReportIssueButton so={o.so} companyId={companyId} />
            </li>
          ))}
        </ul>
      )}
      {history.excel.length > 0 && (
        <section
          aria-label={t("ข้อมูลอ้างอิงจาก Excel", "Excel reference data")}
          className="c360-excel space-y-2 p-4 text-sm"
        >
          <h3 className="font-semibold">
            {t(
              "ข้อมูลอ้างอิงจาก Excel (ไม่ใช่ยอดซื้อจริง)",
              "Excel reference data (not actual purchases)",
            )}
          </h3>
          <p className="c360-muted text-xs">
            {t(
              "ตัวเลขฤดูกาลจาก Excel ใช้อ้างอิงเท่านั้น ไม่ใช่ยอดซื้อจริง และไม่ถูกรวมกับใบสั่งขาย D365",
              "Excel season figures are reference only, not real purchases, and are never added to D365 orders",
            )}
          </p>
          <ul className="space-y-1.5">
            {history.excel.map((r) => (
              <li key={String(r.id)}>
                {t("ฤดู", "Season")} {clean(r.season)} ·{" "}
                {clean(r.specification_raw)} · {clean(r.quantity_raw)}{" "}
                {t("ชิ้น", "pcs")}
                <div>
                  <SourceLabel row={r} />
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
