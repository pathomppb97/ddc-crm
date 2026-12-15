import { describe, expect, it } from "vitest";
import {
  bangkokToday,
  isImportedOrder,
  parseFulfillmentOrder,
  prBasisChanged,
  summarizeFulfillment,
  validatePrTransition,
} from "./fulfillment";
import type { FulfillmentOrder, FulfillmentShipment } from "./fulfillment";

const today = "2026-12-10";
const makeOrder = (): FulfillmentOrder => ({
  orderNo: "SO-1",
  companyId: "42",
  orderDate: "2026-12-01",
  promisedDate: "2026-12-07",
  etaDate: "2026-12-09",
  stage: "in_progress",
  notes: "",
  prNumber: "",
  poNumber: "",
  prStatus: "not_required",
  lines: [
    {
      id: "a",
      partNumber: "P1",
      unit: "pcs",
      orderedQty: 10,
      allocatedQty: null,
      onHandQty: null,
      stockAsOf: null,
    },
  ],
  shipments: [],
});

function dispatch(
  id: string,
  quantity: number,
  receivedDate: string | null,
): FulfillmentShipment {
  return {
    id,
    lineId: "a",
    reference: "DN-1",
    quantity,
    shippedDate: "2026-12-03",
    receivedDate,
  };
}

describe("order tracking", () => {
  it("keeps the customer's requested timing and purchase reference independent of internal purchasing and commitments", () => {
    const customerOrder = {
      contact: "คุณเอ",
      deliveryRequest: "ต้นเดือน ม.ค. 2570",
      requirements: "สลักโลโก้ 2,000 ใบ",
      nextStep: "ตรวจเอกสารเปิดใบสั่งขาย",
      salesOrderNo: "SSO-17",
      customerPoNumber: "CUSTOMER-PO-1",
    };
    const order = parseFulfillmentOrder(
      {
        ...makeOrder(),
        customerOrder,
        promisedDate: null,
        etaDate: null,
        prStatus: "unassessed",
      },
      today,
    );
    expect(order.customerOrder).toEqual(customerOrder);
    expect(order.poNumber).toBe("");
    expect(summarizeFulfillment(order, today)).toMatchObject({
      plannedLeadDays: null,
      estimatedLeadDays: null,
      daysLate: null,
    });
    expect(() =>
      parseFulfillmentOrder(
        { ...order, customerOrder: { contact: "x".repeat(161) } },
        today,
      ),
    ).toThrow();
    expect(isImportedOrder("LINE-20261201-CALL")).toBe(true);
    expect(isImportedOrder("SO-900")).toBe(false);
  });
  it("keeps an unassessed order open and preserves explicit prior assessments", () => {
    const original = makeOrder();
    const order = parseFulfillmentOrder(
      { ...original, prStatus: undefined, stage: "open" },
      today,
    );
    expect(order.prStatus).toBe("unassessed");
    expect(summarizeFulfillment(order, today).jobStatus).toBe("open");
    expect(parseFulfillmentOrder(original, today).prStatus).toBe(
      "not_required",
    );
    expect(validatePrTransition("unassessed", "not_required")).toBe(true);
    expect(validatePrTransition("unassessed", "draft")).toBe(true);
    expect(validatePrTransition("unassessed", "submitted")).toBe(false);
    expect(validatePrTransition("not_required", "draft")).toBe(true);
    expect(() =>
      parseFulfillmentOrder({ ...order, prNumber: "PR-1" }, today),
    ).toThrow();
    expect(() =>
      parseFulfillmentOrder({ ...order, poNumber: "PO-1" }, today),
    ).toThrow();
    order.lines[0].prQty = 1;
    expect(() => parseFulfillmentOrder(order, today)).toThrow();
  });
  it("binds the positive requested quantities to the PR and keeps the purchase unit explicit", () => {
    const order = makeOrder();
    order.prStatus = "submitted";
    order.prNumber = "PR-1";
    expect(() => parseFulfillmentOrder(order, today)).toThrow(/จำนวนขอซื้อ/);
    order.lines[0].prQty = 11;
    expect(() => parseFulfillmentOrder(order, today)).toThrow(/ไม่เกินยอดสั่ง/);
    order.lines[0].prQty = 3;
    const submitted = parseFulfillmentOrder(order, today);
    expect(submitted.lines[0]).toMatchObject({
      prQty: 3,
      orderedQty: 10,
      unit: "pcs",
    });
    order.lines[0].prQty = 1;
    expect(prBasisChanged(submitted, order)).toBe(true);
    order.prStatus = "not_required";
    expect(() => parseFulfillmentOrder(order, today)).toThrow(/สถานะร่าง PR/);
  });

  it("reports actual purchasing or dispatch progress and preserves an explicit hold until completion", () => {
    const order = makeOrder();
    order.stage = "open";
    expect(summarizeFulfillment(order, today).jobStatus).toBe("open");
    order.prStatus = "submitted";
    expect(summarizeFulfillment(order, today).jobStatus).toBe("in_progress");
    order.prStatus = "not_required";
    order.shipments = [dispatch("x", 10, null)];
    expect(summarizeFulfillment(order, today).jobStatus).toBe("in_progress");
    order.stage = "on_hold";
    expect(summarizeFulfillment(order, today).jobStatus).toBe("on_hold");
    order.shipments[0].receivedDate = "2026-12-09";
    expect(summarizeFulfillment(order, today).jobStatus).toBe("delivered");
  });
  it("separates unconfirmed allocation, confirmed zero and dated physical stock", () => {
    const order = makeOrder();
    const line = order.lines[0];
    line.onHandQty = 22;
    line.stockAsOf = "2026-12-01";
    expect(summarizeFulfillment(order, today).lines[0].shortageQty).toBeNull();
    line.allocatedQty = 0;
    expect(summarizeFulfillment(order, today).lines[0].shortageQty).toBe(10);
    line.allocatedQty = 6;
    order.shipments = [dispatch("x", 4, null)];
    const result = summarizeFulfillment(
      parseFulfillmentOrder(order, today),
      today,
    );
    expect(result.lines[0]).toMatchObject({
      shortageQty: 4,
      reservedRemainingQty: 2,
      toShipQty: 6,
      toReceiveQty: 10,
      inTransitQty: 4,
    });
    expect(result.deliveryStatus).toBe("partially_shipped");
  });

  it("keeps planned, estimated, elapsed and actual days distinct across partial receipts", () => {
    const order = makeOrder();
    order.shipments = [
      dispatch("a1", 4, "2026-12-04"),
      dispatch("a2", 6, null),
    ];
    expect(summarizeFulfillment(order, today)).toMatchObject({
      deliveryStatus: "partially_received",
      jobStatus: "in_progress",
      finalReceiptDate: null,
      plannedLeadDays: 6,
      estimatedLeadDays: 8,
      actualLeadDays: null,
      elapsedDays: 9,
      daysLate: 3,
    });
    order.shipments[1].receivedDate = "2026-12-08";
    expect(summarizeFulfillment(order, today)).toMatchObject({
      deliveryStatus: "delivered",
      jobStatus: "delivered",
      finalReceiptDate: "2026-12-08",
      plannedLeadDays: 6,
      actualLeadDays: 7,
      elapsedDays: 7,
      daysLate: 1,
    });
  });

  it("uses Bangkok calendar boundaries and counts a same-day final receipt as zero days", () => {
    expect(bangkokToday(new Date("2026-12-09T16:59:59Z"))).toBe("2026-12-09");
    expect(bangkokToday(new Date("2026-12-09T17:00:00Z"))).toBe("2026-12-10");
    const order = makeOrder();
    order.promisedDate = null;
    order.etaDate = null;
    order.shipments = [
      { ...dispatch("x", 10, order.orderDate), shippedDate: order.orderDate },
    ];
    expect(
      summarizeFulfillment(parseFulfillmentOrder(order, today), today),
    ).toMatchObject({
      daysLate: null,
      plannedLeadDays: null,
      estimatedLeadDays: null,
      actualLeadDays: 0,
    });
  });

  it("does not close an order while any ordered line lacks a customer receipt", () => {
    const order = makeOrder();
    order.lines.push({
      ...order.lines[0],
      id: "b",
      orderedQty: 1,
      unit: "box",
    });
    order.shipments = [dispatch("x", 10, "2026-12-06")];
    expect(summarizeFulfillment(order, today).jobStatus).toBe("in_progress");
    order.shipments.push({ ...dispatch("y", 1, "2026-12-05"), lineId: "b" });
    expect(summarizeFulfillment(order, today).finalReceiptDate).toBe(
      "2026-12-06",
    );
  });

  it("adds fractional lots exactly and distinguishes fully dispatched from delivered", () => {
    const order = makeOrder();
    order.lines[0].orderedQty = 0.3;
    order.shipments = [dispatch("x", 0.1, null), dispatch("y", 0.2, null)];
    const result = summarizeFulfillment(
      parseFulfillmentOrder(order, today),
      today,
    );
    expect(result.deliveryStatus).toBe("in_transit");
    expect(result.lines[0]).toMatchObject({
      toShipQty: 0,
      shortageQty: 0,
      inTransitQty: 0.3,
    });
    expect(result.actualLeadDays).toBeNull();
  });

  it.each<[string, (order: FulfillmentOrder) => void]>([
    [
      "missing required customer",
      (o) => {
        o.companyId = " ";
      },
    ],
    [
      "invalid calendar day",
      (o) => {
        o.orderDate = "2026-02-29";
      },
    ],
    [
      "future order date",
      (o) => {
        o.orderDate = "2027-01-01";
      },
    ],
    [
      "customer promise predating order",
      (o) => {
        o.promisedDate = "2026-11-30";
      },
    ],
    [
      "future stock observation",
      (o) => {
        o.lines[0].stockAsOf = "2026-12-11";
      },
    ],
    [
      "undated zero observation",
      (o) => {
        o.lines[0].onHandQty = 0;
      },
    ],
    [
      "allocation exceeding order",
      (o) => {
        o.lines[0].allocatedQty = 11;
        o.lines[0].stockAsOf = today;
      },
    ],
    [
      "allocation excluding already dispatched units",
      (o) => {
        o.lines[0].allocatedQty = 2;
        o.lines[0].stockAsOf = today;
        o.shipments = [dispatch("x", 3, null)];
      },
    ],
    [
      "unsupported precision",
      (o) => {
        o.lines[0].orderedQty = 1.0001;
      },
    ],
    [
      "zero order",
      (o) => {
        o.lines[0].orderedQty = 0;
      },
    ],
    [
      "duplicate lines",
      (o) => {
        o.lines.push({ ...o.lines[0] });
      },
    ],
    [
      "duplicate shipment ID",
      (o) => {
        o.shipments = [dispatch("x", 2, null), dispatch("x", 1, null)];
      },
    ],
    [
      "shipment referencing absent line",
      (o) => {
        o.shipments = [{ ...dispatch("x", 1, null), lineId: "other" }];
      },
    ],
    [
      "over-shipment",
      (o) => {
        o.shipments = [dispatch("x", 6, null), dispatch("y", 5, null)];
      },
    ],
    [
      "future dispatch",
      (o) => {
        o.shipments = [
          { ...dispatch("x", 1, null), shippedDate: "2026-12-11" },
        ];
      },
    ],
    [
      "receipt before dispatch",
      (o) => {
        o.shipments = [dispatch("x", 1, "2026-12-02")];
      },
    ],
    [
      "future receipt",
      (o) => {
        o.shipments = [dispatch("x", 1, "2026-12-11")];
      },
    ],
    [
      "PR submission without reference",
      (o) => {
        o.prStatus = "submitted";
      },
    ],
    [
      "PO issuance without reference",
      (o) => {
        o.prNumber = "PR-1";
        o.prStatus = "ordered";
      },
    ],
  ])("rejects %s", (_reason, change) => {
    const order = makeOrder();
    change(order);
    expect(() => parseFulfillmentOrder(order, today)).toThrow();
  });

  it("protects the ordered PR scope across edits while permitting line reordering and stock updates", () => {
    const original = makeOrder();
    original.lines.push({ ...original.lines[0], id: "b", partNumber: "P2" });
    const edited = structuredClone(original);
    edited.lines.reverse();
    edited.lines[0].onHandQty = 20;
    edited.poNumber = "PO-2";
    expect(prBasisChanged(original, edited)).toBe(false);
    edited.lines[0].unit = "box";
    expect(prBasisChanged(original, edited)).toBe(true);
    expect(
      prBasisChanged(original, { ...original, companyId: "new-company" }),
    ).toBe(true);
    expect(prBasisChanged(original, { ...original, prNumber: "new-PR" })).toBe(
      true,
    );
  });

  it("requires submission, explicit decision and PO stages in sequence, with a revision path", () => {
    expect(validatePrTransition("not_required", "approved")).toBe(false);
    expect(validatePrTransition("draft", "submitted")).toBe(true);
    expect(validatePrTransition("submitted", "ordered")).toBe(false);
    expect(validatePrTransition("submitted", "rejected")).toBe(true);
    expect(validatePrTransition("rejected", "draft")).toBe(true);
    expect(validatePrTransition("submitted", "approved")).toBe(true);
    expect(validatePrTransition("approved", "received")).toBe(false);
    expect(validatePrTransition("approved", "ordered")).toBe(true);
    expect(validatePrTransition("ordered", "received")).toBe(true);
    expect(validatePrTransition("received", "draft")).toBe(false);
  });
});
