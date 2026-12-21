import { z } from "zod";
import { bangkokToday } from "./bangkokDay.ts";
export { bangkokToday };

const dayMs = 86_400_000;

function utcDay(date: string): number {
  return Date.parse(date + "T00:00:00.000Z");
}

function isCalendarDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const ms = utcDay(value);
  return (
    Number.isFinite(ms) && new Date(ms).toISOString().slice(0, 10) === value
  );
}

const date = z
  .string()
  .refine(isCalendarDate, "กรุณาระบุวันที่ที่มีอยู่จริง (YYYY-MM-DD)");
const key = z.string().trim().min(1, "กรุณากรอกข้อมูล").max(160);
const quantity = z
  .number()
  .nonnegative()
  .max(999_999_999)
  .refine(
    (value) => value === Number(value.toFixed(3)),
    "จำนวนรองรับทศนิยมสูงสุด 3 ตำแหน่ง",
  );

const lineSchema = z.object({
  id: key,
  partNumber: key,
  unit: z.string().trim().min(1, "กรุณาระบุหน่วย").max(40),
  orderedQty: quantity.refine((value) => value > 0, "ยอดสั่งต้องมากกว่า 0"),
  prQty: quantity.nullish(),
  allocatedQty: quantity.nullable(),
  onHandQty: quantity.nullable(),
  stockLocation: z.string().trim().max(160).nullish(),
  stockAsOf: date.nullable(),
});

const shipmentSchema = z.object({
  id: key,
  lineId: key,
  reference: key,
  quantity: quantity.refine((value) => value > 0, "จำนวนส่งต้องมากกว่า 0"),
  shippedDate: date,
  receivedDate: date.nullable(),
});

// Keep informal delivery windows separate from contractual dates and ETA.
const customerOrderSchema = z.object({
  contact: z.string().trim().max(160).optional(),
  deliveryRequest: z.string().trim().max(240).optional(),
  requirements: z.string().trim().max(1200).optional(),
  nextStep: z.string().trim().max(800).optional(),
  salesOrderNo: z.string().trim().max(160).optional(),
  customerPoNumber: z.string().trim().max(160).optional(),
});

export function isImportedOrder(orderNo: string): boolean {
  return /^LINE-/i.test(orderNo.trim());
}

export const forecastSchema = z.object({
  season: key,
  companyId: z.string().trim().max(160),
  customer: key,
  item: z.string().trim().max(160),
  description: key,
  unit: key,
  qty: quantity.refine((v) => v > 0),
  invoice: z.string().trim().max(160),
  delivery: z.string().trim().max(240),
  /** Shared by all forecasts submitted together in one Sales form. */
  batch: z.string().uuid().optional(),
  /** Date the customer asked to receive the goods; defaults the Sales Admin receipt date. */
  requestedDate: date.optional(),
});
export type Forecast = z.output<typeof forecastSchema>;
export type Plan = {
  channel?: string;
  createdAt?: string;
  requestedBy?: string;
  id: string;
  revision: number;
  data: Forecast;
  canEdit: boolean;
};
const orderSchema = z.object({
  forecastId: z.string().uuid().optional(),
  forecastRevision: z.number().int().positive().optional(),
  review: z
    .object({
      owner: key,
      date,
      reason: z.string().trim().max(500),
      releaseBy: z.string().trim().max(160),
    })
    .optional(),
  quotation: z
    .object({
      id: key,
      number: key,
      revision: z.number().int().nonnegative(),
      reason: z.string().trim().max(500),
    })
    .optional(),
  orderNo: key,
  companyId: key,
  customerOrder: customerOrderSchema.optional(),
  orderDate: date,
  promisedDate: date.nullable(),
  etaDate: date.nullable().default(null),
  stage: z.enum(["open", "in_progress", "on_hold"]),
  notes: z.string().trim().max(4000),
  prNumber: z.string().trim().max(160),
  poNumber: z.string().trim().max(160).default(""),
  prStatus: z
    .enum([
      "unassessed",
      "not_required",
      "draft",
      "submitted",
      "approved",
      "rejected",
      "ordered",
      "received",
    ])
    .default("unassessed"),
  lines: z
    .array(lineSchema)
    .min(1, "กรุณาระบุสินค้าอย่างน้อยหนึ่งรายการ")
    .max(500),
  shipments: z.array(shipmentSchema).max(2000),
});

export type FulfillmentOrder = z.output<typeof orderSchema>;
export type FulfillmentLine = z.output<typeof lineSchema>;
export type FulfillmentShipment = z.output<typeof shipmentSchema>;
export type PrStatus = FulfillmentOrder["prStatus"];

const transitions: Record<PrStatus, readonly PrStatus[]> = {
  unassessed: ["not_required", "draft"],
  not_required: ["draft"],
  draft: ["not_required", "submitted"],
  submitted: ["draft", "approved", "rejected"],
  rejected: ["draft"],
  approved: ["ordered"],
  ordered: ["received"],
  received: [],
};

export function validatePrTransition(from: PrStatus, to: PrStatus): boolean {
  return from === to || transitions[from].includes(to);
}

export function hasSubmittedPr(status: PrStatus): boolean {
  return (
    status !== "unassessed" && status !== "not_required" && status !== "draft"
  );
}

export function prBasisChanged(
  before: FulfillmentOrder,
  after: FulfillmentOrder,
): boolean {
  if (
    before.orderNo !== after.orderNo ||
    before.companyId !== after.companyId ||
    before.prNumber !== after.prNumber ||
    before.lines.length !== after.lines.length
  )
    return true;
  const original = new Map(before.lines.map((line) => [line.id, line]));
  return after.lines.some((line) => {
    const previous = original.get(line.id);
    return (
      !previous ||
      line.partNumber !== previous.partNumber ||
      line.unit !== previous.unit ||
      line.orderedQty !== previous.orderedQty ||
      (line.prQty ?? 0) !== (previous.prQty ?? 0)
    );
  });
}

// Integer thousandths keep split lots exact when the order unit is fractional.
function thousandths(value: number): number {
  return Math.round(value * 1000);
}

function shipmentTotals(shipments: FulfillmentShipment[]) {
  const totals = new Map<string, { shipped: number; received: number }>();
  for (const shipment of shipments) {
    const line = totals.get(shipment.lineId) ?? { shipped: 0, received: 0 };
    const amount = thousandths(shipment.quantity);
    line.shipped += amount;
    if (shipment.receivedDate) line.received += amount;
    totals.set(shipment.lineId, line);
  }
  return totals;
}

export function parseFulfillmentOrder(
  value: unknown,
  today = bangkokToday(),
): FulfillmentOrder {
  const result = orderSchema.safeParse(value);
  if (!result.success) {
    const issue = result.error.issues[0];
    throw new Error(
      [issue.path.join("."), issue.message].filter(Boolean).join(" — "),
    );
  }
  const order = result.data;
  if (
    order.review &&
    order.stage === "on_hold" &&
    (!order.review.reason || !order.review.releaseBy)
  )
    throw new Error("ระบุเหตุผลพักและผู้ปลดเงื่อนไข");
  if (order.orderDate > today)
    throw new Error("วันที่รับ Order ต้องไม่เกินวันนี้");
  if (
    [order.promisedDate, order.etaDate].some(
      (due) => due && due < order.orderDate,
    )
  ) {
    throw new Error("กำหนดถึงลูกค้าต้องไม่ก่อนวันที่รับ Order");
  }
  const hasRequestedItems = order.lines.some((line) => (line.prQty ?? 0) > 0);
  if (order.prStatus === "unassessed" && (order.prNumber || order.poNumber)) {
    throw new Error("กรุณาประเมินความจำเป็นต้องเปิด PR ก่อนระบุเลข PR หรือ PO");
  }
  if (
    (order.prStatus === "not_required" || order.prStatus === "unassessed") &&
    hasRequestedItems
  ) {
    throw new Error("กรุณาเลือกสถานะร่าง PR เมื่อมีจำนวนขอซื้อ");
  }
  if (hasSubmittedPr(order.prStatus)) {
    if (!order.prNumber) throw new Error("กรุณาระบุเลข PR ก่อนส่งอนุมัติ");
    if (!hasRequestedItems)
      throw new Error(
        "กรุณาระบุจำนวนขอซื้ออย่างน้อยหนึ่งรายการก่อนส่งอนุมัติ PR",
      );
  }
  if (["ordered", "received"].includes(order.prStatus) && !order.poNumber) {
    throw new Error("กรุณาระบุเลข PO เพื่อยืนยันขั้นตอนจัดซื้อ");
  }
  const lineIds = new Set(order.lines.map((line) => line.id));
  if (lineIds.size !== order.lines.length)
    throw new Error("รหัสบรรทัดสินค้าซ้ำ");
  const shipmentIds = new Set<string>();
  for (const shipment of order.shipments) {
    if (shipmentIds.has(shipment.id)) throw new Error("รหัสรายการส่งสินค้าซ้ำ");
    shipmentIds.add(shipment.id);
    if (!lineIds.has(shipment.lineId))
      throw new Error("รายการส่งต้องอ้างอิงบรรทัดสินค้าใน Order");
    if (
      shipment.shippedDate < order.orderDate ||
      shipment.shippedDate > today
    ) {
      throw new Error("วันที่ส่งจริงต้องอยู่ระหว่างวันที่รับ Order และวันนี้");
    }
    if (
      shipment.receivedDate &&
      (shipment.receivedDate < shipment.shippedDate ||
        shipment.receivedDate > today)
    ) {
      throw new Error("วันที่ลูกค้ารับจริงต้องอยู่ระหว่างวันที่ส่งและวันนี้");
    }
  }
  const totals = shipmentTotals(order.shipments);
  for (const line of order.lines) {
    line.prQty ??= null;
    if (line.prQty !== null && line.prQty > line.orderedQty) {
      throw new Error(
        `${line.partNumber} — จำนวนที่ขอซื้อสำหรับงานนี้ต้องไม่เกินยอดสั่ง`,
      );
    }
    const shipped = totals.get(line.id)?.shipped ?? 0;
    if (shipped > thousandths(line.orderedQty)) {
      throw new Error(`${line.partNumber} — จำนวนส่งรวมเกินยอดสั่ง`);
    }
    if (
      line.allocatedQty !== null &&
      (line.allocatedQty > line.orderedQty ||
        thousandths(line.allocatedQty) < shipped)
    ) {
      throw new Error(
        `${line.partNumber} — ยอดจัดสรรสะสมต้องรวมจำนวนที่ส่งแล้วและไม่เกินยอดสั่ง`,
      );
    }
    if (
      (line.onHandQty !== null || line.allocatedQty !== null) &&
      !line.stockAsOf
    ) {
      throw new Error(
        `${line.partNumber} — กรุณาระบุวันที่ยืนยันยอดสต็อกหรือยอดจัดสรร`,
      );
    }
    if (line.stockAsOf && line.stockAsOf > today) {
      throw new Error(
        `${line.partNumber} — วันที่ยืนยันยอดสต็อกต้องไม่เกินวันนี้`,
      );
    }
  }
  return order;
}

type DeliveryStatus =
  | "not_shipped"
  | "partially_shipped"
  | "in_transit"
  | "partially_received"
  | "delivered";

function calendarDays(from: string, to: string): number {
  return (utcDay(to) - utcDay(from)) / dayMs;
}

export function summarizeFulfillment(
  order: FulfillmentOrder,
  today = bangkokToday(),
) {
  const totals = shipmentTotals(order.shipments);
  const lines = order.lines.map((line) => {
    const ordered = thousandths(line.orderedQty);
    const { shipped, received } = totals.get(line.id) ?? {
      shipped: 0,
      received: 0,
    };
    const allocated =
      line.allocatedQty === null ? null : thousandths(line.allocatedQty);
    return {
      lineId: line.id,
      shippedQty: shipped / 1000,
      receivedQty: received / 1000,
      toShipQty: (ordered - shipped) / 1000,
      toReceiveQty: (ordered - received) / 1000,
      inTransitQty: (shipped - received) / 1000,
      reservedRemainingQty:
        shipped === ordered
          ? 0
          : allocated === null
            ? null
            : (allocated - shipped) / 1000,
      shortageQty:
        shipped === ordered
          ? 0
          : allocated === null
            ? null
            : (ordered - allocated) / 1000,
    };
  });
  let deliveryStatus: DeliveryStatus = "not_shipped";
  if (lines.length && lines.every((line) => line.toReceiveQty === 0))
    deliveryStatus = "delivered";
  else if (lines.some((line) => line.receivedQty > 0))
    deliveryStatus = "partially_received";
  else if (lines.length && lines.every((line) => line.toShipQty === 0))
    deliveryStatus = "in_transit";
  else if (lines.some((line) => line.shippedQty > 0))
    deliveryStatus = "partially_shipped";

  let finalReceiptDate: string | null = null;
  if (deliveryStatus === "delivered") {
    for (const { receivedDate } of order.shipments) {
      if (
        receivedDate &&
        (!finalReceiptDate || receivedDate > finalReceiptDate)
      )
        finalReceiptDate = receivedDate;
    }
  }
  const end = finalReceiptDate ?? today;
  let jobStatus: FulfillmentOrder["stage"] | "delivered" = order.stage;
  if (deliveryStatus === "delivered") jobStatus = "delivered";
  else if (
    jobStatus === "open" &&
    (order.shipments.length > 0 ||
      hasSubmittedPr(order.prStatus) ||
      order.lines.some((line) => (line.allocatedQty ?? 0) > 0))
  )
    jobStatus = "in_progress";
  return {
    lines,
    deliveryStatus,
    jobStatus,
    finalReceiptDate,
    plannedLeadDays: order.promisedDate
      ? calendarDays(order.orderDate, order.promisedDate)
      : null,
    estimatedLeadDays: order.etaDate
      ? calendarDays(order.orderDate, order.etaDate)
      : null,
    actualLeadDays: finalReceiptDate
      ? calendarDays(order.orderDate, finalReceiptDate)
      : null,
    elapsedDays: calendarDays(order.orderDate, end),
    daysLate: order.promisedDate
      ? Math.max(0, calendarDays(order.promisedDate, end))
      : null,
  };
}
