import { CircleSlash } from "lucide-react";
import type { FaZero } from "@/ddc/domain/forecastActual";
import { dateText, type Translate } from "../fulfillment/presentation";
import { StatusCount } from "./ForecastActualList";

/** Lines the customer confirmed at 0, with the Sales Admin's reason. */
export function ForecastActualZero({
  lines,
  total,
  t,
}: {
  lines: FaZero[];
  total: number;
  t: Translate;
}) {
  if (!total) return null;
  return (
    <details className="rounded-lg border bg-card">
      <summary className="flex min-h-11 cursor-pointer items-center gap-2 rounded-lg px-3 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
        <CircleSlash className="size-4 text-orange-700" aria-hidden="true" />
        {t(
          `Actual 0 พร้อมเหตุผล (${total} รายการ)`,
          `Actual 0 with reasons (${total} lines)`,
        )}
      </summary>
      <ul className="flex flex-col divide-y border-t">
        {lines.map((line, index) => (
          <li
            key={`${line.requestId}-${index}`}
            className="flex flex-col gap-1 px-3 py-2 text-sm"
          >
            <span className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-medium">
                {line.item}
                {line.description && (
                  <span className="font-normal text-muted-foreground">
                    {" · " + line.description}
                  </span>
                )}
              </span>
              <StatusCount status={line.status} t={t} />
            </span>
            <span className="text-xs text-muted-foreground">
              {[
                line.customer,
                line.seller,
                t("วันรับที่ขอ ", "Receipt ") +
                  dateText(line.receiptDate || null, t),
              ]
                .filter(Boolean)
                .join(" · ")}
            </span>
            <span>
              {t("เหตุผล: ", "Reason: ")}
              {line.reason || t("ไม่ระบุเหตุผล", "No reason recorded")}
            </span>
          </li>
        ))}
      </ul>
      {total > lines.length && (
        <p className="border-t px-3 py-2 text-xs text-muted-foreground">
          {t(
            `แสดง ${lines.length} จาก ${total} รายการล่าสุดตามวันรับ`,
            `Showing ${lines.length} of ${total} by latest receipt date`,
          )}
        </p>
      )}
    </details>
  );
}
