import { lineItemUnit } from "@/ddc/domain/dashboardSalesTrend";
import {
  isImportedOrder,
  summarizeFulfillment,
  type FulfillmentOrder,
} from "@/ddc/domain/fulfillment";
import type { FulfillmentRecord, TestOrder } from "./client";
import { dateText, type Translate } from "./presentation";

export function orderIdentity(
  data: FulfillmentOrder,
  customer: string,
  t: Translate,
) {
  const imported = isImportedOrder(data.orderNo);
  const { contact, salesOrderNo } = data.customerOrder ?? {};
  const reference =
    salesOrderNo && !isImportedOrder(salesOrderNo)
      ? salesOrderNo
      : t("สั่งเมื่อ", "Ordered") + " " + dateText(data.orderDate, t);
  return {
    title: imported ? customer : data.orderNo,
    subtitle: (imported ? [contact, reference] : [customer, contact])
      .filter(Boolean)
      .join(" · "),
  };
}

export function matchesOrderReference(
  data: FulfillmentOrder,
  customer: string,
  query: string,
) {
  const order = data.customerOrder;
  return [
    customer,
    data.companyId,
    data.orderNo,
    data.orderDate,
    data.prNumber,
    data.poNumber,
    order?.contact,
    order?.salesOrderNo,
    order?.customerPoNumber,
    order?.deliveryRequest,
    order?.requirements,
    order?.nextStep,
    ...data.shipments.map((shipment) => shipment.reference),
  ].some((value) => value?.toLocaleLowerCase().includes(query));
}

export function orderQuantityText(
  lines: FulfillmentOrder["lines"],
  t: Translate,
) {
  const totals = new Map<string, number>();
  for (const line of lines) {
    const unit = lineItemUnit(line);
    const key = /^sets?$/i.test(unit) ? "set" : unit;
    totals.set(
      key,
      (totals.get(key) ?? 0) + Math.round(line.orderedQty * 1000),
    );
  }
  return [...totals]
    .map(([unit, thousandths]) => {
      const qty = thousandths / 1000;
      const label =
        unit === "blade"
          ? t("ใบ", qty === 1 ? "blade" : "blades")
          : unit === "pcs"
            ? t("ชิ้น", qty === 1 ? "pc" : "pcs")
            : unit === "set"
              ? t("ชุด", qty === 1 ? "set" : "sets")
              : unit;
      return (
        qty.toLocaleString(t("th-TH", "en-GB"), {
          maximumFractionDigits: 3,
        }) +
        " " +
        label
      );
    })
    .join(" · ");
}

type View =
  | "all"
  | "open"
  | "purchasing"
  | "allocated"
  | "short"
  | "unchecked"
  | "approval"
  | "hold"
  | "approved"
  | "rejected"
  | "ordered"
  | "received"
  | "atRisk"
  | "partialReceipt"
  | "late"
  | "transit"
  | "complete";
type CoverageView =
  | "stockMissing"
  | "promiseMissing"
  | "allocationMissing"
  | "prUnknown"
  | "etaMissing"
  | "approvalGranted"
  | "dispatched";
export type RegisterView = View | CoverageView;

export function orderRow(record: FulfillmentRecord) {
  const summary = summarizeFulfillment(record.data);
  return {
    record,
    summary,
    short: summary.lines.some((l) => (l.shortageQty ?? 0) > 0),
    unchecked: summary.lines.some((l) => l.shortageQty === null),
  };
}
export type OrderRow = ReturnType<typeof orderRow>;

export function matches(v: RegisterView, item: OrderRow) {
  switch (v) {
    case "open":
      return item.summary.jobStatus !== "delivered";
    case "purchasing":
      return (
        item.summary.jobStatus !== "delivered" &&
        ["draft", "submitted", "approved", "ordered"].includes(
          item.record.data.prStatus,
        )
      );
    case "allocated":
      return (
        item.summary.jobStatus !== "on_hold" &&
        item.summary.lines.some((l) => l.toShipQty > 0) &&
        !item.short &&
        !item.unchecked
      );
    case "stockMissing":
      return item.record.data.lines.some(
        (line) => line.onHandQty == null || !line.stockAsOf,
      );
    case "promiseMissing":
      return !item.record.data.promisedDate;
    case "allocationMissing":
      return item.record.data.lines.some((line) => line.allocatedQty == null);
    case "prUnknown":
      return item.record.data.prStatus === "unassessed";
    case "etaMissing":
      return !item.record.data.etaDate;
    case "approvalGranted":
      return ["approved", "ordered", "received"].includes(
        item.record.data.prStatus,
      );
    case "dispatched":
      return item.summary.lines.some((line) => line.shippedQty > 0);
    case "short":
      return item.short;
    case "unchecked":
      return item.unchecked;
    case "approval":
      return item.record.data.prStatus === "submitted";
    case "hold":
      return item.summary.jobStatus === "on_hold";
    case "approved":
    case "rejected":
    case "ordered":
    case "received":
      return item.record.data.prStatus === v;
    case "partialReceipt":
      return item.summary.deliveryStatus === "partially_received";
    case "atRisk":
      return (
        item.summary.jobStatus !== "delivered" &&
        !!item.record.data.promisedDate &&
        !!item.record.data.etaDate &&
        item.record.data.etaDate > item.record.data.promisedDate
      );
    case "late":
      return (
        (item.summary.daysLate ?? 0) > 0 &&
        item.summary.jobStatus !== "delivered"
      );
    case "transit":
      return item.summary.lines.some((line) => line.inTransitQty > 0);
    case "complete":
      return item.summary.jobStatus === "delivered";
    default:
      return true;
  }
}

export type OrderSort = "newest" | "oldest" | "due" | "updated";

export function compareOrders(sort: OrderSort, a: OrderRow, b: OrderRow) {
  const left = a.record.data;
  const right = b.record.data;
  if (sort === "updated") {
    const delta = b.record.updatedAt.localeCompare(a.record.updatedAt);
    if (delta) return delta;
  }
  if (sort === "due") {
    if (!left.promisedDate && right.promisedDate) return 1;
    if (left.promisedDate && !right.promisedDate) return -1;
    const delta = left.promisedDate?.localeCompare(right.promisedDate ?? "");
    if (delta) return delta;
  }
  const byOrder =
    left.orderDate.localeCompare(right.orderDate) ||
    left.orderNo.localeCompare(right.orderNo, "th", { numeric: true });
  return sort === "oldest" ? byOrder : -byOrder;
}

export function nextAction(
  { record, summary, short, unchecked }: OrderRow,
  t: Translate,
) {
  if (summary.jobStatus === "delivered")
    return { tab: "delivery", label: t("ดูการรับ", "Receipt") } as const;
  if (summary.jobStatus === "on_hold")
    return { tab: "history", label: t("ดูบันทึก", "Notes") } as const;
  if (summary.lines.some((line) => line.inTransitQty > 0))
    return { tab: "delivery", label: t("ติดตามส่ง", "Track") } as const;
  if (
    ["draft", "submitted", "approved", "ordered", "rejected"].includes(
      record.data.prStatus,
    )
  )
    return {
      tab: "procurement",
      label:
        record.data.prStatus === "ordered"
          ? t("ติดตาม PO", "View PO")
          : t("ตรวจ PR", "View PR"),
    } as const;
  if (short || unchecked)
    return { tab: "stock", label: t("ตรวจยอด", "Check stock") } as const;
  return { tab: "delivery", label: t("ดูการจัดส่ง", "Delivery") } as const;
}

export function pageNumbers(page: number, count: number) {
  const length = Math.min(5, count);
  const first = Math.max(1, Math.min(page - 2, count - length + 1));
  return Array.from({ length }, (_, i) => first + i);
}

export function findTestOrders(
  rows: TestOrder[],
  query: string,
  company: string | null,
) {
  const q = query.trim().toLocaleLowerCase();
  return rows.filter(
    (r) =>
      (!company || r.companyId === company) &&
      [
        r.so,
        r.reference,
        r.customer,
        r.account,
        r.item,
        r.forecastId && "REQ-" + r.forecastId.slice(0, 8),
      ].some((v) => v?.toLocaleLowerCase().includes(q)),
  );
}
