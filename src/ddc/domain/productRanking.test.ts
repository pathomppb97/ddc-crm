import { expect, it } from "vitest";
import type { SalesEvidenceRow } from "./salesEvidence";
import { rankProducts } from "./productRanking";

const row = (
  partNumber: string,
  quantity: number,
  valueExVat: number,
  more: Partial<SalesEvidenceRow> = {},
) =>
  ({
    partNumber,
    itemName: partNumber,
    unit: "EA",
    quantity,
    openQty: null,
    valueExVat,
    valuation: "invoiced",
    ...more,
  }) as SalesEvidenceRow;

const rows = [
  row("A", 10, 100.1),
  row("B", 500, 50),
  row("A", 5, 50.2),
  row("A", -2, -20),
];

it("nets credit notes and ranks by value", () => {
  expect(
    rankProducts(rows, "value").map((p) => [p.partNumber, p.quantity, p.value]),
  ).toEqual([
    ["A", 13, 130.3],
    ["B", 500, 50],
  ]);
});

it("ranks by quantity", () => {
  expect(rankProducts(rows, "quantity")[0].partNumber).toBe("B");
});

it("counts the open quantity and leaves an unpriced product without a value", () => {
  const [product] = rankProducts(
    [row("C", 10, 0, { openQty: 4, valuation: "unpriced" })],
    "value",
  );
  expect([product.quantity, product.value]).toEqual([4, null]);
});
