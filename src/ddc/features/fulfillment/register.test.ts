import { describe, expect, it } from "vitest";
import type { FulfillmentOrder } from "@/ddc/domain/fulfillment";
import type { FulfillmentRecord } from "./client";
import {
  compareOrders,
  matches,
  matchesOrderReference,
  nextAction,
  orderIdentity,
  orderQuantityText,
  orderRow,
  pageNumbers,
} from "./register";

const line = {
  id: "line",
  partNumber: "P1",
  unit: "pcs",
  orderedQty: 15,
  allocatedQty: null,
  onHandQty: null,
  stockAsOf: null,
};
const testOrder: FulfillmentRecord = {
  id: "order",
  ownerId: 1,
  revision: 1,
  updatedBy: "test",
  updatedAt: "2026-01-03T00:00:00Z",
  canEdit: false,
  canApprove: false,
  submittedBy: null,
  data: {
    orderNo: "SO-17",
    orderDate: "2026-01-01",
    stage: "open",
    companyId: "1",
    promisedDate: null,
    etaDate: null,
    prNumber: "",
    poNumber: "",
    prStatus: "unassessed",
    notes: "",
    lines: [line],
    shipments: [],
  },
};
const row = (patch: Partial<FulfillmentOrder> = {}) =>
  orderRow({ ...testOrder, data: { ...testOrder.data, ...patch } });
const tab = (patch: Partial<FulfillmentOrder>) =>
  nextAction(row(patch), (_, en) => en).tab;

describe("Fulfillment register", () => {
  it("distinguishes allocated orders awaiting dispatch from missing balances, holds and orders in transit", () => {
    const lines = [{ ...line, allocatedQty: 15 }];
    expect(matches("allocated", row())).toBe(false);
    expect(matches("allocated", row({ lines }))).toBe(true);
    expect(matches("allocated", row({ lines, stage: "on_hold" }))).toBe(false);
    const shipments = [
      {
        id: "s",
        lineId: "line",
        quantity: 15,
        reference: "DN",
        shippedDate: "2026-01-03",
        receivedDate: null,
      },
    ];
    expect(matches("allocated", row({ lines, shipments }))).toBe(false);
    expect(matches("purchasing", row({ prStatus: "ordered" }))).toBe(true);
    expect(matches("purchasing", row({ prStatus: "received" }))).toBe(false);
  });
  it("identifies imports by customer, contact and a genuine sales order or the order date", () => {
    const en = (_: string, text: string) => text;
    const name = "Test farm";
    const imported = { ...testOrder.data, orderNo: "LINE-20260101-1010" };
    expect(orderIdentity(imported, name, en)).toEqual({
      title: name,
      subtitle: "Ordered 1 Jan 2026",
    });
    expect(
      orderIdentity(
        {
          ...imported,
          customerOrder: { contact: "Test buyer", salesOrderNo: "SO-450" },
        },
        name,
        en,
      ),
    ).toEqual({
      title: name,
      subtitle: "Test buyer · SO-450",
    });
    expect(
      orderIdentity(
        {
          ...imported,
          customerOrder: { salesOrderNo: imported.orderNo },
        },
        name,
        en,
      ).subtitle,
    ).not.toContain("LINE-");
    expect(orderIdentity(testOrder.data, name, en)).toEqual({
      title: "SO-17",
      subtitle: name,
    });
  });
  it("finds customer instructions and historical references without deriving a promise from free text", () => {
    const imported = row({
      orderNo: "LINE-20260101-1010",
      customerOrder: {
        contact: "Test buyer",
        salesOrderNo: "SO-345",
        customerPoNumber: "PO-BUY-12",
        deliveryRequest: "Before 2 January",
        requirements: "pack individually",
        nextStep: "confirm size",
      },
      prNumber: "PR-12",
      poNumber: "PO-PUR-32",
      shipments: [
        {
          id: "s1",
          lineId: "line",
          reference: "DN-22",
          shippedDate: "2026-01-02",
          quantity: 1,
          receivedDate: null,
        },
      ],
    });
    for (const query of [
      "farm",
      "buyer",
      "2026-01-01",
      "line-20260101-1010",
      "so-345",
      "po-buy-12",
      "january",
      "individually",
      "confirm size",
      "pr-12",
      "po-pur-32",
      "dn-22",
    ]) {
      expect(
        matchesOrderReference(imported.record.data, "Test Farm", query),
      ).toBe(true);
    }
    expect(
      matchesOrderReference(imported.record.data, "Test Farm", "unrelated"),
    ).toBe(false);
    expect(matches("promiseMissing", imported)).toBe(true);
    expect(matches("late", imported)).toBe(false);
    expect(matches("atRisk", imported)).toBe(false);
  });
  it("totals like units while keeping blades, other parts, sets and weight distinct", () => {
    const blade = { ...line, partNumber: "ใบมีดตัดโคนอ้อย", orderedQty: 1000 };
    const lines = [
      blade,
      { ...blade, unit: "PCS", partNumber: "ใบมีดสับท่อน" },
      { ...line, unit: "SET", orderedQty: 1 },
      line,
      { ...line, unit: "kg", orderedQty: 0.1 },
      { ...line, unit: "kg", orderedQty: 0.205 },
    ];
    expect(orderQuantityText(lines, (th) => th)).toBe(
      "2,000 ใบ · 1 ชุด · 15 ชิ้น · 0.305 kg",
    );
    expect(orderQuantityText(lines, (_, en) => en)).toBe(
      "2,000 blades · 1 set · 15 pcs · 0.305 kg",
    );
  });
  it("sorts by receipt date and then order number, with unknown due dates last", () => {
    const orders = [
      row(),
      row({ orderNo: "SO-21", promisedDate: "2026-01-16" }),
      row({
        orderNo: "SO-5",
        orderDate: "2026-01-03",
        promisedDate: "2026-01-15",
      }),
    ];
    const sorted = (mode: Parameters<typeof compareOrders>[0]) =>
      [...orders]
        .sort((a, b) => compareOrders(mode, a, b))
        .map((item) => item.record.data.orderNo);
    expect(sorted("newest")).toEqual(["SO-5", "SO-21", "SO-17"]);
    expect(sorted("oldest")).toEqual(["SO-17", "SO-21", "SO-5"]);
    expect(sorted("due")).toEqual(["SO-5", "SO-21", "SO-17"]);
    orders[0].record.updatedAt = "2026-02-01T00:00:00Z";
    expect(sorted("updated")[0]).toBe("SO-17");
  });
  it("keeps unknown allocation separate from confirmed shortage and zero on hand", () => {
    const known = row({
      lines: [
        { ...line, allocatedQty: 0, onHandQty: 0, stockAsOf: "2026-01-02" },
      ],
    });
    expect(matches("unchecked", row())).toBe(true);
    expect(matches("short", row())).toBe(false);
    expect(matches("stockMissing", known)).toBe(false);
    expect(matches("short", known)).toBe(true);
    expect(matches("unchecked", known)).toBe(false);
    expect(matches("late", row())).toBe(false);
    expect(matches("open", row({ stage: "on_hold" }))).toBe(true);
  });
  it("opens the relevant tab for outstanding actions and completed deliveries", () => {
    expect(tab({})).toBe("stock");
    expect(tab({ stage: "on_hold" })).toBe("history");
    expect(tab({ prStatus: "submitted", prNumber: "PR-25" })).toBe(
      "procurement",
    );
    expect(
      tab({
        lines: [
          { ...line, allocatedQty: 15, onHandQty: 15, stockAsOf: "2026-01-02" },
        ],
      }),
    ).toBe("delivery");
    const dispatch = {
      id: "DN1",
      lineId: "line",
      reference: "DN",
      quantity: 15,
      shippedDate: "2026-01-05",
      receivedDate: null,
    };
    expect(tab({ shipments: [dispatch] })).toBe("delivery");
    const complete = row({
      shipments: [{ ...dispatch, receivedDate: "2026-01-06" }],
    });
    expect(matches("open", complete)).toBe(false);
    expect(matches("complete", complete)).toBe(true);
    expect(nextAction(complete, (_, en) => en).tab).toBe("delivery");
  });
  it("keeps the active page visible for both short and long registers", () => {
    expect(pageNumbers(1, 4)).toEqual([1, 2, 3, 4]);
    expect(pageNumbers(8, 18)).toEqual([6, 7, 8, 9, 10]);
    expect(pageNumbers(18, 18)).toEqual([14, 15, 16, 17, 18]);
  });
});
