import { bangkokToday } from "../../../domain/fulfillment";
import type { Translate } from "../presentation";
import type { ProductOption } from "./products";

/** One editable Forecast line of the Sales request form. */
export type LineDraft = {
  key: string;
  item: string;
  description: string;
  unit: string;
  qty: string;
};

export type LineField = "item" | "description" | "unit" | "qty";
export type LineErrors = Partial<Record<LineField, string>>;

const MAX_QTY = 999_999_999;

export function newLine(item = ""): LineDraft {
  return {
    key: crypto.randomUUID(),
    item,
    description: "",
    unit: "",
    qty: "",
  };
}

/** Fills code, description and unit from the picked catalog product. */
export function applyProduct(line: LineDraft, product: ProductOption) {
  return {
    ...line,
    item: product.code,
    description: product.name || line.description,
    unit: product.unit || line.unit,
  };
}

/** Per-line inline validation: description and unit required, qty a whole number above 0. */
export function lineErrors(line: LineDraft, t: Translate): LineErrors {
  const errors: LineErrors = {};
  if (!line.description.trim())
    errors.description = t("กรอกชื่อรายการ", "Enter a description");
  if (!line.unit.trim()) errors.unit = t("กรอกหน่วย", "Enter a unit");
  const qty = line.qty.trim();
  if (!qty) errors.qty = t("กรอกจำนวน Forecast", "Enter the Forecast qty");
  else if (!/^\d+$/.test(qty) || Number(qty) <= 0 || Number(qty) > MAX_QTY)
    errors.qty = t(
      "จำนวนต้องเป็นจำนวนเต็มมากกว่า 0",
      "Qty must be a whole number above 0",
    );
  return errors;
}

export const hasLineErrors = (lines: LineDraft[], t: Translate) =>
  lines.some((l) => Object.keys(lineErrors(l, t)).length > 0);

/** Requested receipt date is optional but cannot be before today (Bangkok). */
export function requestedDateError(
  value: string,
  t: Translate,
  today = bangkokToday(),
): string {
  if (!value) return "";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value))
    return t("วันที่ไม่ถูกต้อง", "Invalid date");
  return value < today
    ? t("เลือกวันที่ตั้งแต่วันนี้เป็นต้นไป", "Choose today or later")
    : "";
}
