import { inventoryCode } from "./inventoryCode";
import { useId, useState } from "react";
import { ChevronRight, Layers } from "lucide-react";
import { lineItemUnit } from "@/ddc/domain/dashboardSalesTrend";
import type {
  FulfillmentLine,
  summarizeFulfillment,
} from "@/ddc/domain/fulfillment";
import type { FulfillmentRecord } from "./client";
import { dateText, Metric, useText } from "./presentation";
import { useCanAccess } from "ra-core";
import {
  useErpCatalogDemand,
  type ErpCatalogDemand,
} from "../useErpCatalogDemand";

type Summary = ReturnType<typeof summarizeFulfillment>;
type Amounts = {
  orderedQty: number;
  onHandQty: number | null;
  shippedQty: number;
  receivedQty: number;
  toShipQty: number;
  reservedRemainingQty: number | null;
  shortageQty: number | null;
};

/** D365 on-hand for a line, matched by item code; null when unknown or unlinked. */
function erpOnHand(demand: ErpCatalogDemand, line: FulfillmentLine) {
  if (demand.status !== "ready") return null;
  const stock = demand.byItem.get(inventoryCode(line.partNumber))?.stock;
  return stock == null ? null : Number(stock);
}

function totalsByUnit(
  lines: FulfillmentLine[],
  summary: Summary,
  onHand: (number | null)[],
) {
  const groups = new Map<string, number[]>();
  lines.forEach((line, index) => {
    const unit = lineItemUnit(line);
    const indices = groups.get(unit) ?? [];
    indices.push(index);
    groups.set(unit, indices);
  });
  return Array.from(groups, ([unit, indices]) => {
    // Repeated items would count the same D365 balance twice.
    const uniqueParts = new Set(
      indices.map((i) => inventoryCode(lines[i].partNumber).toLowerCase()),
    );
    const canTotalStock =
      uniqueParts.size === indices.length &&
      indices.every((i) => onHand[i] !== null);
    const sum = (amount: (index: number) => number) =>
      indices.reduce((total, i) => total + Math.round(amount(i) * 1000), 0) /
      1000;
    return {
      unit,
      count: indices.length,
      orderedQty: sum((i) => lines[i].orderedQty),
      onHandQty: canTotalStock ? sum((i) => onHand[i]!) : null,
      shippedQty: sum((i) => summary.lines[i].shippedQty),
      receivedQty: sum((i) => summary.lines[i].receivedQty),
      toShipQty: sum((i) => summary.lines[i].toShipQty),
      reservedRemainingQty: indices.every(
        (i) => summary.lines[i].reservedRemainingQty !== null,
      )
        ? sum((i) => summary.lines[i].reservedRemainingQty!)
        : null,
      shortageQty: indices.every((i) => summary.lines[i].shortageQty !== null)
        ? sum((i) => summary.lines[i].shortageQty!)
        : null,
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
  desktop = false,
}: {
  record: FulfillmentRecord;
  summary: Summary;
  desktop?: boolean;
}) {
  const t = useText();
  const id = useId();
  const { lines } = record.data;
  const [expanded, setExpanded] = useState<string | null>(null);
  const { canAccess: canReadErp } = useCanAccess({
    resource: "erp_integration",
    action: "list",
  });
  const demand = useErpCatalogDemand(
    !!canReadErp,
    lines.map((l) => inventoryCode(l.partNumber)),
  );
  const onHand = lines.map((line) => erpOnHand(demand, line));
  const unlinked = lines.filter(
    (line) =>
      demand.status === "ready" &&
      !demand.byItem.has(inventoryCode(line.partNumber)),
  ).length;
  const totals = totalsByUnit(lines, summary, onHand);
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
    ...(desktop
      ? ([
          ["reservedRemainingQty", t("จองรอส่ง", "Reserved")],
          ["shortageQty", t("ขาดจัดสรร", "Shortage")],
        ] as const)
      : []),
  ] as const;
  function cells(amounts: Amounts) {
    return columns.map(([key, label]) => (
      <td
        key={key}
        className={
          key === "toShipQty" && amounts.toShipQty > 0
            ? "ff-to-ship"
            : key === "shortageQty" && (amounts.shortageQty ?? 0) > 0
              ? "od-short"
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
        <h2 id={id}>
          {desktop && <Layers aria-hidden="true" />}
          {t("รายการสินค้า", "Order items")}
        </h2>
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
          const code = inventoryCode(line.partNumber);
          const balance =
            demand.status === "ready" ? demand.byItem.get(code) : undefined;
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
                    {code && code !== line.partNumber && (
                      <small className="ml-2 text-muted-foreground">
                        {code}
                      </small>
                    )}
                    {mixed && (
                      <span className="ff-stock-unit">
                        {" "}
                        · {displayUnit(lineItemUnit(line))}
                      </span>
                    )}
                  </button>
                </th>
                {cells({ ...line, ...totals, onHandQty: onHand[i] })}
                <td aria-hidden="true">
                  <ChevronRight />
                </td>
              </tr>
              {open && (
                <tr id={controls} className="ff-breakdown">
                  <td colSpan={columns.length + 2}>
                    <dl>
                      <Metric
                        label={t("หน่วย", "Unit")}
                        value={displayUnit(lineItemUnit(line))}
                      />
                      <Metric
                        label={t("รหัสสินค้า D365", "D365 item")}
                        value={
                          demand.status === "ready" &&
                          demand.byItem.has(inventoryCode(line.partNumber))
                            ? inventoryCode(line.partNumber)
                            : t("ยังไม่ผูกรหัส", "Not linked")
                        }
                      />
                      <Metric
                        label={t("คงคลัง FG", "FG on hand")}
                        value={qty(
                          balance?.fg == null ? null : Number(balance.fg),
                        )}
                      />
                      <Metric
                        label={t("พร้อมใช้ FG", "FG available")}
                        value={qty(
                          balance?.fgAvailable == null
                            ? null
                            : Number(balance.fgAvailable),
                        )}
                      />
                      <Metric
                        label={t(
                          "พร้อมใช้ทุกคลัง",
                          "Available across warehouses",
                        )}
                        value={qty(
                          balance?.available == null
                            ? null
                            : Number(balance.available),
                        )}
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
          {demand.status === "ready" && demand.snapshot && (
            <strong className="text-amber-800">
              {t("ข้อมูลสำรอง ไม่ใช่ Live · ", "Snapshot, not live · ")}
              {demand.sourceError === "erp_access_denied" ? "D365 403 · " : ""}
            </strong>
          )}
          {demand.status === "disabled"
            ? t(
                "— คงคลังมาจาก D365 บัญชีนี้ยังไม่มีสิทธิ์อ่าน",
                "— On hand comes from D365; this account cannot read it",
              )
            : demand.status === "loading"
              ? t("กำลังอ่านคงคลังจาก D365…", "Reading D365 on hand…")
              : demand.status === "error"
                ? t(
                    "อ่านคงคลังจาก D365 ไม่สำเร็จ: ",
                    "D365 on hand unavailable: ",
                  ) + demand.message
                : (unlinked > 0
                    ? t(
                        `— ${unlinked} รายการยังไม่ผูกรหัสสินค้า D365 · `,
                        `— ${unlinked} line(s) not linked to a D365 item · `,
                      )
                    : "") +
                  (demand.readAt
                    ? t(
                        "คงคลังรวมทุกคลัง D365 · กดสินค้าเพื่อดู FG · อ่านเมื่อ ",
                        "D365 on hand, all warehouses · select item for FG · read ",
                      )
                    : "") +
                  (demand.readAt
                    ? new Date(demand.readAt).toLocaleString(
                        t("th-TH", "en-GB"),
                        {
                          timeZone: "Asia/Bangkok",
                        },
                      )
                    : "")}
        </span>
        <span>
          {t("อัปเดตโดย", "Updated by")} {record.updatedBy} ·{" "}
          {dateText(record.updatedAt, t, true)}
        </span>
      </footer>
    </section>
  );
}
