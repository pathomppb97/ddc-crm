import type { SalesEvidenceRow } from "./salesEvidence";

export interface RankedProduct {
  key: string;
  partNumber: string;
  itemName: string;
  unit: string;
  quantity: number;
  /** Null when no line of the product carries a price. */
  value: number | null;
}
export type RankBy = "value" | "quantity";

/** Net quantity and value per product and unit; credit notes subtract. */
export function rankProducts(
  rows: readonly SalesEvidenceRow[],
  by: RankBy,
): RankedProduct[] {
  const totals = new Map<string, RankedProduct>();
  for (const row of rows) {
    const key = JSON.stringify([row.partNumber || row.itemName, row.unit]);
    const found = totals.get(key);
    const priced = row.valuation !== "unpriced";
    const cents =
      Math.round((found?.value ?? 0) * 100) +
      (priced ? Math.round(row.valueExVat * 100) : 0);
    totals.set(key, {
      key,
      partNumber: row.partNumber,
      itemName: row.itemName,
      unit: row.unit,
      quantity: (found?.quantity ?? 0) + (row.openQty ?? row.quantity),
      value: priced || found?.value != null ? cents / 100 : null,
    });
  }
  return [...totals.values()].sort(
    (a, b) =>
      (by === "value"
        ? (b.value ?? -Infinity) - (a.value ?? -Infinity)
        : b.quantity - a.quantity) || a.partNumber.localeCompare(b.partNumber),
  );
}
