import { usePreview } from "@/ddc/desktop/preview";
import { OrderPreviewLink } from "./OrderPreviewLink";
import { OrderDisclosure } from "./OrderDisclosure";
import { useText } from "./presentation";
import { groupTestOrders, type TraceRow } from "./testOrderGroups";
export function TestOrderTrace({
  rows,
  query,
}: {
  rows: TraceRow[];
  query: string;
}) {
  const t = useText();
  const preview = usePreview();
  if (!rows.length) return null;
  const date = (value: string) =>
    new Date(value).toLocaleString(t("th-TH", "en-GB"), {
      timeZone: "Asia/Bangkok",
    });
  const groups = groupTestOrders(rows);
  return (
    <section
      aria-label="D365 Test"
      className="mx-3 my-3 rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-slate-900"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <strong>
          D365 TEST · {groups.length} {t("ใบ", "orders")}
        </strong>
        <span>
          {t(
            "แยกจากยอดขายจริงและสต็อก",
            "Excluded from sales and stock totals",
          )}
        </span>
      </div>
      {groups.map(({ head: r, lines, forecast, actual }) => (
        <OrderDisclosure
          key={r.so + query}
          source="D365 TEST"
          inline={!!query && groups.length === 1}
          open={!!query}
          className="mt-2 rounded-md border border-amber-200 bg-white px-3 py-2"
          label={
            <>
              <strong>{r.so}</strong> · {lines.length} {t("รายการ", "lines")} ·{" "}
              {t("วันรับตาม ERP", "ERP receipt date")} {r.receipt} · {r.status}
            </>
          }
        >
          <div className="mt-3 space-y-1 break-words border-t pt-2">
            <p>
              {r.forecastId
                ? "REQ-" +
                  r.forecastId.slice(0, 8).toUpperCase() +
                  " · " +
                  r.customer
                : t(
                    "นำเข้าย้อนหลังจากการทดสอบ CRM ในเครื่อง ไม่ใช่คำร้องของพนักงานบนเว็บ",
                    "Imported from a local CRM test, not a hosted employee request",
                  )}
            </p>
            <p>Customer Account: {r.account} · Company: ddc</p>
            <p>
              Customer Requisition: <strong>{r.reference}</strong>
            </p>
            <ul aria-label={t("รายการใน SO", "SO lines")}>
              {lines.map((l, i) => (
                <li key={l.item + i}>
                  {l.item} x{l.qty} {l.unit}
                  {l.forecast != null && " (Forecast " + l.forecast + ")"}
                </li>
              ))}
            </ul>
            <p>
              Forecast: {forecast ?? "—"} · Actual: {actual} · Line:{" "}
              {r.lineStatus}
            </p>
            {r.forecastId && (
              <p>
                Sales: {r.seller} → Sales Admin: {r.salesAdmin}{" "}
                {r.confirmedAt && date(r.confirmedAt)} → Sales Manager:{" "}
                {r.manager} {r.approvedAt && date(r.approvedAt)}
              </p>
            )}
            <p>
              {t("ตรวจเทียบ ERP Test เมื่อ", "ERP Test checked at")}{" "}
              {date(r.checkedAt)} (Bangkok)
            </p>
            <div className="flex flex-wrap gap-4 pt-1">
              {preview ? (
                <OrderPreviewLink
                  className="underline"
                  to={"/fulfillment?so=" + encodeURIComponent(r.so)}
                >
                  {t("ลิงก์รายการใน CRM", "CRM permalink")}
                </OrderPreviewLink>
              ) : (
                <a
                  className="underline"
                  href={"#/fulfillment?so=" + encodeURIComponent(r.so)}
                >
                  {t("ลิงก์รายการใน CRM", "CRM permalink")}
                </a>
              )}
              <a
                className="underline"
                href="https://ddc-test.sandbox.operations.dynamics.com/?cmp=ddc&mi=SalesTableListPage"
                target="_blank"
                rel="noreferrer"
              >
                {t("เปิด ERP Test แล้วค้นหา", "Open ERP Test and search")}{" "}
                {r.so} ↗
              </a>
            </div>
          </div>
        </OrderDisclosure>
      ))}
    </section>
  );
}
