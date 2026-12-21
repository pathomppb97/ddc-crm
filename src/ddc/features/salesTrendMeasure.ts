import type {
  DashboardSalesTrendModel,
  TrendDocument,
} from "../domain/dashboardSalesTrend";

export const measures = {
  line: [
    "ออเดอร์ลูกค้าและยอดขายที่ออกบิลแล้ว",
    "Customer orders and billed sales",
  ],
  invoices: ["ยอดสุทธิใบแจ้งหนี้หลังใบลดหนี้", "Net invoiced after credits"],
  orders: ["จำนวน SO ค้างในรายงาน", "Open orders in export"],
  verified: ["มูลค่า SO ตามราคาขายย้อนหลัง", "Open value at historical prices"],
  estimated: ["มูลค่า SO ราคาประมาณ", "Open value at estimated prices"],
} as const;

export type SalesTrendMeasure = keyof typeof measures;
type Period = DashboardSalesTrendModel["totals"];
export function valueIn(period: Period, measure: SalesTrendMeasure) {
  switch (measure) {
    case "line":
      return period.lineOrderCount;
    case "invoices":
      return period.netInvoicedExVat;
    case "orders":
      return period.openOrderCount;
    case "verified":
      return period.openVerifiedValue;
    case "estimated":
      return period.openEstimatedValue;
  }
}
export function relevant(row: TrendDocument, measure: SalesTrendMeasure) {
  if (measure === "invoices") return row.kind !== "open_order";
  if (row.kind !== "open_order") return false;
  return (
    measure === "orders" ||
    row.valuation ===
      (measure === "verified" ? "verified_price" : "estimated_price")
  );
}
