import { useId, useState } from "react";
import { ChevronRight } from "lucide-react";
import { lineItemUnit } from "@/ddc/domain/dashboardSalesTrend";
import type {
  FulfillmentLine,
  summarizeFulfillment,
} from "@/ddc/domain/fulfillment";
import type { FulfillmentRecord } from "./client";
import { dateText, Metric, useText } from "./presentation";

type Summary = ReturnType<typeof summarizeFulfillment>;
type Amounts = {
  orderedQty: number;
  onHandQty: number | null;
  shippedQty: number;
  receivedQty: number;
  toShipQty: number;
};

function totalsByUnit(lines: FulfillmentLine[], summary: Summary) {
  const groups = new Map<string, number[]>();
  lines.forEach((line, index) => {
    const unit = lineItemUnit(line);
    const indices = groups.get(unit) ?? [];
    indices.push(index);
    groups.set(unit, indices);
  });
  return Array.from(groups, ([unit, indices]) => {
    // Counts from different dates or repeated parts do not represent one stock balance.
    const asOf = lines[indices[0]].stockAsOf;
    const uniqueParts = new Set(
      indices.map((i) => lines[i].partNumber.toLowerCase()),
    );
    const canTotalStock =
      asOf &&
      uniqueParts.size === indices.length &&
      indices.every(
        (i) => lines[i].stockAsOf === asOf && lines[i].onHandQty !== null,
      );
    const sum = (amount: (index: number) => number) =>
      indices.reduce((total, i) => total + Math.round(amount(i) * 1000), 0) /
      1000;
    return {
      unit,
      count: indices.length,
      orderedQty: sum((i) => lines[i].orderedQty),
      onHandQty: canTotalStock ? sum((i) => lines[i].onHandQty!) : null,
      shippedQty: sum((i) => summary.lines[i].shippedQty),
      receivedQty: sum((i) => summary.lines[i].receivedQty),
      toShipQty: sum((i) => summary.lines[i].toShipQty),
    };
  });
}

function PartName({ name }: { name: string }) {
  // Highlight only an explicit line qualifier. Order notes can refer to a different item.
  const qualifier = name.match(
    /\s+\(?(รอยืนยัน[^()]*|รอระบุ[^()]*|pending confirmation[^()]*)\)?$/iu,
  );
  if (!qualifier) return name;
  return (
    <>
      {name.slice(0, qualifier.index)}{" "}
      <span className="ff-qualifier">{qualifier[1]}</span>
    </>
  );
}

export function OrderStock({
  record,
  summary,
}: {
  record: FulfillmentRecord;
  summary: Summary;
}) {
  const t = useText();
  const id = useId();
  const { lines } = record.data;
  const [expanded, setExpanded] = useState<string | null>(null);
  const totals = totalsByUnit(lines, summary);
  const mixed = totals.length > 1;
  const displayUnit = (unit: string) =>
    unit === "blade"
      ? t("ใบ", "blades")
      : /^pcs$/i.test(unit)
        ? t("ชิ้น", "pcs")
        : /^sets?$/i.test(unit)
          ? t("ชุด", "sets")
          : unit;
  const unknown = t("ยังไม่ทราบ", "Unknown");
  const number = new Intl.NumberFormat(t("th-TH", "en-GB"), {
    maximumFractionDigits: 3,
  });
  const qty = (amount: number | null | undefined) =>
    amount == null ? unknown : number.format(amount);
  const columns = [
    ["orderedQty", t("สั่งซื้อ", "Ordered")],
    ["onHandQty", t("คงคลัง", "On hand")],
    ["shippedQty", t("ส่งแล้ว", "Shipped")],
    ["receivedQty", t("รับแล้ว", "Received")],
    ["toShipQty", t("รอส่ง", "To ship")],
  ] as const;
  function cells(amounts: Amounts) {
    return columns.map(([key, label]) => (
      <td
        key={key}
        className={
          key === "toShipQty" && amounts.toShipQty > 0
            ? "ff-to-ship"
            : undefined
        }
      >
        <span className="ff-line-label" aria-hidden="true">
          {label}
        </span>
        {amounts[key] === null ? (
          <span aria-label={unknown}>—</span>
        ) : (
          qty(amounts[key])
        )}
      </td>
    ));
  }
  return (
    <section className="ff-panel ff-stock" aria-labelledby={id}>
      <header>
        <h2 id={id}>{t("รายการสินค้า", "Order items")}</h2>
        <span>
          {mixed
            ? t("แยกยอดตามหน่วย", "Totals by unit")
            : t("หน่วยเป็น", "Unit · ") + displayUnit(totals[0]?.unit ?? "")}
        </span>
      </header>
      <table className="ff-lines" aria-labelledby={id}>
        <thead>
          <tr>
            <th scope="col">{t("สินค้า", "Product")}</th>
            {columns.map(([key, label]) => (
              <th key={key} scope="col">
                {label}
              </th>
            ))}
            <th aria-hidden="true" />
          </tr>
        </thead>
        {lines.map((line, i) => {
          const totals = summary.lines[i];
          const open = expanded === line.id;
          const controls = id + "-" + i;
          return (
            <tbody key={line.id}>
              <tr className="ff-stock-row">
                <th scope="row">
                  <button
                    type="button"
                    aria-expanded={open}
                    aria-controls={open ? controls : undefined}
                    onClick={() => setExpanded(open ? null : line.id)}
                  >
                    <PartName name={line.partNumber} />
                    {mixed && (
                      <span className="ff-stock-unit">
                        {" "}
                        · {displayUnit(lineItemUnit(line))}
                      </span>
                    )}
                  </button>
                </th>
                {cells({ ...line, ...totals })}
                <td aria-hidden="true">
                  <ChevronRight />
                </td>
              </tr>
              {open && (
                <tr id={controls} className="ff-breakdown">
                  <td colSpan={7}>
                    <dl>
                      <Metric
                        label={t("หน่วย", "Unit")}
                        value={displayUnit(lineItemUnit(line))}
                      />
                      <Metric
                        label={t("สต็อก ณ วันที่", "Stock as of")}
                        value={dateText(line.stockAsOf, t)}
                      />
                      <Metric
                        label={t(
                          "คลัง / ตำแหน่งเก็บ",
                          "Warehouse / stock location",
                        )}
                        value={
                          line.stockLocation || t("ยังไม่ระบุ", "Not recorded")
                        }
                      />
                      <Metric
                        label={t("จำนวนขอซื้อใน PR", "PR requested quantity")}
                        value={qty(line.prQty)}
                      />
                      <Metric
                        label={t("จัดสรรสะสม", "Total committed")}
                        value={qty(line.allocatedQty)}
                      />
                      <Metric
                        label={t("จัดสรรแล้วยังไม่ส่ง", "Reserved to dispatch")}
                        value={qty(totals.reservedRemainingQty)}
                      />
                      <Metric
                        label={t("ยังขาดการจัดสรร", "Allocation shortage")}
                        value={qty(totals.shortageQty)}
                      />
                      <Metric
                        label={t("อยู่ระหว่างขนส่ง", "In transit")}
                        value={qty(totals.inTransitQty)}
                      />
                      <Metric
                        label={t("ค้างถึงลูกค้า", "Outstanding receipt")}
                        value={qty(totals.toReceiveQty)}
                      />
                    </dl>
                  </td>
                </tr>
              )}
            </tbody>
          );
        })}
        <tfoot>
          {totals.map((total) => (
            <tr key={total.unit}>
              <th scope="row">
                {t("รวม", "Total")} {total.count}{" "}
                {t("รายการ", total.count === 1 ? "item" : "items")}
                {mixed && " · " + displayUnit(total.unit)}
              </th>
              {cells(total)}
              <td aria-hidden="true" />
            </tr>
          ))}
        </tfoot>
      </table>
      <footer>
        <span>
          {lines.every((line) => line.onHandQty === null)
            ? t("— ยังไม่มีข้อมูลสต็อก", "— Stock not yet recorded")
            : totals.some((total) => total.onHandQty === null)
              ? t(
                  "— ไม่รวมยอดที่ข้อมูลไม่ครบ ตรวจต่างวัน หรือพาร์ทซ้ำ",
                  "— Incomplete counts, different dates or repeated parts prevent a stock total",
                )
              : t(
                  "ยอดคงคลังตามวันที่ตรวจแต่ละพาร์ท",
                  "Stock as counted on each part’s recorded date",
                )}
        </span>
        <span>
          {t("อัปเดตโดย", "Updated by")} {record.updatedBy} ·{" "}
          {dateText(record.updatedAt, t, true)}
        </span>
      </footer>
    </section>
  );
}
