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
  orders: ["จำนวน SO ค้างส่ง", "Open sales orders"],
  openValue: ["มูลค่า SO ค้างส่งก่อน VAT", "Open order value before VAT"],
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
    case "openValue":
      return period.openValue;
  }
}
export function relevant(row: TrendDocument, measure: SalesTrendMeasure) {
  return measure === "invoices"
    ? row.kind !== "open_order"
    : row.kind === "open_order";
}

export function isOpenMeasure(measure: SalesTrendMeasure): boolean {
  return measure === "orders" || measure === "openValue";
}

/** Open orders cover every ship date. Other measures follow the selected period. */
export function viewOf(
  model: DashboardSalesTrendModel,
  measure: SalesTrendMeasure,
): Pick<DashboardSalesTrendModel, "totals" | "months"> {
  return isOpenMeasure(measure) ? model.open : model;
}
