import { CustomerOrders, BillingDocuments } from "./CustomerOrders";
import { useText } from "../../fulfillment/presentation";
import { useCompanyRows } from "./c360Data";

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
  const excel = useCompanyRows("customer_purchase_history", companyId);
  return (
    <div className="space-y-3">
      <CustomerOrders account={account} companyId={companyId} />
      <BillingDocuments companyId={companyId} />
      {excel.length > 0 && (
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
            {excel.map((r) => (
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
