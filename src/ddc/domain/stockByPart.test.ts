import { describe, expect, it } from "vitest";
import type { FulfillmentLine } from "./fulfillment";
import { stockByPart, type StockOrder } from "./stockByPart";

function row(id: string, overrides: Partial<FulfillmentLine> = {}): StockOrder {
  return {
    id,
    data: {
      orderNo: "SO-" + id,
      companyId: "42",
      orderDate: "2026-12-01",
      promisedDate: null,
      etaDate: null,
      stage: "open",
      notes: "",
      prStatus: "not_required",
      prNumber: "",
      poNumber: "",
      lines: [
        {
          id: "1",
          partNumber: "P1",
          unit: "pcs",
          orderedQty: 10,
          allocatedQty: null,
          onHandQty: null,
          stockAsOf: null,
          ...overrides,
        },
      ],
      shipments: [],
    },
  };
}

describe("stock across orders", () => {
  it("keeps SKU and unit boundaries, with confirmed subtotal and unknown-allocation coverage", () => {
    const records = [
      row("1", {
        allocatedQty: 2,
        orderedQty: 5,
        onHandQty: 99,
        stockAsOf: "2026-12-02",
      }),
      row("2", { orderedQty: 8 }),
      row("3", { unit: "box", orderedQty: 3 }),
      row("4", { partNumber: "P2", orderedQty: 1 }),
    ];
    const parts = stockByPart(records);
    expect(parts).toHaveLength(3);
    expect(
      parts.find((p) => p.partNumber === "P1" && p.unit === "pcs"),
    ).toMatchObject({
      orderCount: 2,
      orderedQty: 13,
      toShipQty: 13,
      reservedKnownQty: 2,
      shortageKnownQty: 3,
      unknownAllocationLines: 1,
    });
    expect(parts.find((p) => p.unit === "box")?.shortageKnownQty).toBeNull();
  });

  it("deduplicates identical dated counts, isolates scope, and exposes conflicting latest evidence", () => {
    const records = [
      row("1", { stockLocation: "A", stockAsOf: "2026-12-03", onHandQty: 8 }),
      row("2", { stockLocation: "A", stockAsOf: "2026-12-03", onHandQty: 8 }),
      row("3", { stockLocation: "A", stockAsOf: "2026-12-02", onHandQty: 4 }),
    ];
    expect(stockByPart(records)[0].stock).toMatchObject({
      quantity: 8,
      conflict: false,
      locations: [{ observations: 2, date: "2026-12-03" }],
    });
    records.push(
      row("4", { stockLocation: "A", stockAsOf: "2026-12-03", onHandQty: 9 }),
    );
    records.push(
      row("5", { stockLocation: "B", stockAsOf: "2026-12-04", onHandQty: 6 }),
    );
    records.push(row("6", { stockAsOf: "2026-12-05", onHandQty: 7 }));
    const group = stockByPart(records)[0];
    expect(group.stock.quantity).toBeNull();
    expect(group.stock.conflict).toBe(true);
    expect(group.stock.locations).toMatchObject([
      { location: null, quantity: 7 },
      { location: "B", quantity: 6 },
      { location: "A", quantity: null, conflict: true, observations: 3 },
    ]);
    expect(group.lines.map((l) => l.orderNo)).toContain("SO-4");
  });

  it("calculates outstanding quantities after dispatch, preserving unit precision and completed lines", () => {
    const first = row("1", { orderedQty: 0.3, allocatedQty: 0.3 });
    const second = row("2", { orderedQty: 0.2 });
    first.data.shipments = [
      {
        id: "a",
        lineId: "1",
        reference: "DN1",
        shippedDate: "2026-12-02",
        receivedDate: null,
        quantity: 0.1,
      },
    ];
    second.data.shipments = [{ ...first.data.shipments[0], quantity: 0.2 }];
    expect(stockByPart([first, second])[0]).toMatchObject({
      orderedQty: 0.5,
      toShipQty: 0.2,
      reservedKnownQty: 0.2,
      shortageKnownQty: 0,
      unknownAllocationLines: 0,
    });
  });

  it("keeps confirmed zero on hand from an unknown current stock observation", () => {
    const order = row("a", {
      stockLocation: "Store",
      stockAsOf: "2026-12-02",
      onHandQty: 0,
    });
    const allocationOnly = row("b", {
      stockLocation: "Store",
      stockAsOf: "2026-12-03",
      allocatedQty: 3,
    });
    expect(stockByPart([order, allocationOnly])[0].stock).toMatchObject({
      quantity: 0,
      locations: [{ date: "2026-12-02" }],
    });
    expect(stockByPart([allocationOnly])[0].stock).toMatchObject({
      quantity: null,
      locations: [],
    });
  });
});
