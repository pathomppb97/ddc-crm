import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { stockByPart, type StockOrder } from "@/ddc/domain/stockByPart";
import { isImportedOrder } from "@/ddc/domain/fulfillment";
import { dateText, Field, Metric, selectStyle, useText } from "./presentation";
import { matchesOrderReference, orderIdentity } from "./register";

const pageSize = 15;

export function StockByPart({
  orders,
  customer,
  onOpen,
}: {
  orders: readonly StockOrder[];
  customer?: (id: string) => string;
  onOpen: (id: string) => void;
}) {
  const t = useText();
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [limit, setLimit] = useState(pageSize);
  const groups = useMemo(() => stockByPart(orders), [orders]);
  const query = search.trim().toLocaleLowerCase();
  const sources = new Map(
    orders.map(({ id, data }) => {
      const name =
        customer?.(data.companyId) ??
        `${t("ลูกค้า", "Customer")} #${data.companyId}`;
      const { title, subtitle } = orderIdentity(data, name, t);
      return [
        id,
        {
          label: isImportedOrder(data.orderNo)
            ? [title, subtitle].join(" · ")
            : title,
          match: !!query && matchesOrderReference(data, name, query),
        },
      ];
    }),
  );
  const visible = groups.filter((group) => {
    if (
      filter === "short" &&
      !(group.shortageKnownQty && group.shortageKnownQty > 0)
    )
      return false;
    if (filter === "pending" && !group.unknownAllocationLines) return false;
    if (filter === "check" && !group.stock.conflict) return false;
    return (
      !query ||
      group.partNumber.toLowerCase().includes(query) ||
      group.lines.some(
        (line) =>
          sources.get(line.orderId)?.match ||
          line.stockLocation?.toLowerCase().includes(query),
      )
    );
  });
  const unknown = t("ยังไม่ทราบ", "Unknown");
  const qty = (n: number | null) =>
    n === null
      ? unknown
      : n.toLocaleString(t("th-TH", "en-GB"), { maximumFractionDigits: 3 });
  const partiallyKnown = (n: number | null, missing: number) =>
    n !== null && missing
      ? t(`${qty(n)} ที่ยืนยันแล้ว`, `${qty(n)} confirmed`)
      : qty(n);
  return (
    <section
      className="min-w-0 space-y-4 pt-3"
      aria-label={t("Stock ตามรหัสสินค้า", "Stock by part number")}
    >
      <p className="text-sm text-muted-foreground">
        {t(
          "รวมยอด Order และยอดจัดสรรจากงานที่แสดง แยกตามรหัสสินค้าและหน่วย ยอดตรวจนับใช้รายงานล่าสุดของแต่ละตำแหน่งคลัง",
          "Order and allocation totals cover the displayed orders by part and unit. Physical counts use the latest report for each warehouse location.",
        )}
      </p>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field
          label={t(
            "ค้นหาด้วยสินค้า ลูกค้า เลขออเดอร์ หรือคลัง",
            "Find parts by product, customer, order or location",
          )}
        >
          <Input
            type="search"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setLimit(pageSize);
            }}
          />
        </Field>
        <Field label={t("กรองตามสถานะสต็อก", "Stock filter")}>
          <select
            className={selectStyle}
            value={filter}
            onChange={(event) => {
              setFilter(event.target.value);
              setLimit(pageSize);
            }}
          >
            <option value="all">{t("ทั้งหมด", "All parts")}</option>
            <option value="short">
              {t("ยืนยันว่ายังขาดการจัดสรร", "Confirmed allocation shortage")}
            </option>
            <option value="pending">
              {t("รอยืนยันการจัดสรร", "Allocation unknown")}
            </option>
            <option value="check">
              {t("ยอดตรวจนับต้องตรวจสอบ", "Conflicting physical counts")}
            </option>
          </select>
        </Field>
      </div>
      {!visible.length && (
        <p className="py-3 text-sm">
          {t("ไม่พบสินค้าที่ตรงกับตัวกรอง", "No parts match these filters.")}
        </p>
      )}
      {visible.slice(0, limit).map((group) => {
        const scopes = group.stock.locations;
        const physical = group.stock.conflict
          ? t("ยอดขัดกัน · ตรวจสอบ", "Conflicting counts")
          : scopes.length > 1
            ? t(`${scopes.length} ตำแหน่งคลัง`, `${scopes.length} locations`)
            : qty(group.stock.quantity);
        return (
          <article key={group.key} className="rounded-md border text-sm">
            <div className="px-4 py-3">
              <h3 className="break-all font-semibold">
                {group.partNumber} · {group.unit}
              </h3>
              <dl className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
                <Metric
                  label={t("ยอดสั่ง", "Ordered")}
                  value={qty(group.orderedQty)}
                />
                <Metric
                  label={t("ค้างส่งออก", "Awaiting dispatch")}
                  value={qty(group.toShipQty)}
                />
                <Metric
                  label={t("จัดสรรแล้วรอส่ง", "Reserved to dispatch")}
                  value={partiallyKnown(
                    group.reservedKnownQty,
                    group.unknownAllocationLines,
                  )}
                />
                <Metric
                  label={t("ยังขาดการจัดสรร", "Allocation shortage")}
                  value={partiallyKnown(
                    group.shortageKnownQty,
                    group.unknownAllocationLines,
                  )}
                />
                <Metric
                  label={t("ยอดตรวจนับล่าสุด", "Reported on hand")}
                  value={physical}
                />
              </dl>
              {group.unknownAllocationLines > 0 && (
                <span className="mt-3 block text-xs">
                  {t(
                    `รอยืนยันการจัดสรรอีก ${group.unknownAllocationLines} บรรทัด`,
                    `Allocation pending on ${group.unknownAllocationLines} line(s)`,
                  )}
                </span>
              )}
            </div>
            <details>
              <summary className="cursor-pointer px-4 pb-3 font-medium">
                {t("ดูแหล่งข้อมูลจาก", "View reports from")} {group.orderCount}{" "}
                {t("Order", "order(s)")}
              </summary>
              <div className="space-y-4 border-t p-4 text-sm">
                {!!scopes.length && (
                  <div>
                    <h3 className="font-medium">
                      {t(
                        "ยอดตรวจนับล่าสุดแยกตามตำแหน่งคลัง",
                        "Latest physical count per location",
                      )}
                    </h3>
                    <ul className="mt-1 space-y-1 text-muted-foreground">
                      {scopes.map((scope) => (
                        <li key={JSON.stringify(scope.location)}>
                          {scope.location ||
                            t(
                              "ไม่ได้ระบุตำแหน่งคลัง",
                              "Location unspecified",
                            )}{" "}
                          · {dateText(scope.date, t)} ·{" "}
                          {scope.conflict
                            ? t(
                                "รายงานวันเดียวกันมียอดต่างกัน",
                                "Same-date reports disagree",
                              )
                            : `${qty(scope.quantity)} ${group.unit}`}
                          {" · "}
                          {scope.observations}{" "}
                          {t("รายการที่รายงาน", "report(s)")}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                {group.lines.map((line) => (
                  <div
                    key={JSON.stringify([line.orderId, line.lineId])}
                    className="grid gap-2 border-t pt-2 sm:grid-cols-[minmax(8rem,1fr)_3fr]"
                  >
                    <button
                      type="button"
                      className="w-fit max-w-full text-left font-medium text-primary underline underline-offset-2 [overflow-wrap:anywhere]"
                      onClick={() => onOpen(line.orderId)}
                    >
                      {sources.get(line.orderId)?.label}
                    </button>
                    <dl className="grid grid-cols-2 gap-2 text-xs sm:grid-cols-3">
                      <Metric
                        label={t("รอส่ง / จำนวนสั่ง", "To dispatch / ordered")}
                        value={
                          qty(line.toShipQty) + " / " + qty(line.orderedQty)
                        }
                      />
                      <Metric
                        label={t("ยังขาดการจัดสรร", "Allocation shortage")}
                        value={qty(line.shortageQty)}
                      />
                      <Metric
                        label={t("ยอดตรวจนับ", "Reported count")}
                        value={
                          line.onHandQty === null
                            ? unknown
                            : `${qty(line.onHandQty)} · ${line.stockLocation || t("ไม่ระบุคลัง", "Unspecified location")} · ${dateText(line.stockAsOf, t)}`
                        }
                      />
                    </dl>
                  </div>
                ))}
              </div>
            </details>
          </article>
        );
      })}
      {visible.length > limit && (
        <Button
          type="button"
          variant="outline"
          onClick={() => setLimit(limit + pageSize)}
        >
          {t("แสดงสินค้าเพิ่มเติม", "Show more parts")} (
          {visible.length - limit})
        </Button>
      )}
    </section>
  );
}
