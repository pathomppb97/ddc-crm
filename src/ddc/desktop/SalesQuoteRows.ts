import { lineTotal, quotationTotal } from "../domain/quotationWorkflow";

export interface SalesQuoteRow {
  key: number;
  productId: string;
  description: string;
  quantity: string;
  uom: string;
  price: string;
}

export const emptyQuoteRow = (key: number): SalesQuoteRow => ({
  key,
  productId: "",
  description: "",
  quantity: "",
  uom: "pcs",
  price: "",
});

export function quotePreview(rows: SalesQuoteRow[]) {
  const lines = rows.map((row) => {
    const quantity = Number(row.quantity);
    const unit_price = Number(row.price);
    const complete =
      Number.isFinite(quantity) &&
      quantity > 0 &&
      row.price.trim() !== "" &&
      Number.isFinite(unit_price) &&
      unit_price >= 0;
    const line = { quantity, unit_price, discount_percent: 0 };
    return {
      untouched:
        !row.productId &&
        !row.description.trim() &&
        !row.price.trim() &&
        !row.quantity.trim() &&
        row.uom === "pcs",
      amount:
        complete && Number.isFinite(lineTotal(line)) ? lineTotal(line) : null,
      value: {
        ...line,
        description: row.description.trim(),
        uom: row.uom.trim(),
      },
      productId: row.productId,
    };
  });
  const active = lines.filter((x) => !x.untouched);
  const invalid = lines.findIndex(
    (x) =>
      !x.untouched &&
      (x.amount == null || !x.value.description || !x.value.uom),
  );
  const total =
    active.length && invalid < 0
      ? quotationTotal(active.map((x) => x.value))
      : null;
  return { lines, active, invalid, total };
}
