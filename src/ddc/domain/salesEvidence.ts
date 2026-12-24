import { summarizeSalesPeriod } from "./salesEvidenceTotals.ts";
import archive from "../data/salesEvidence.json" with { type: "json" };

export interface SalesEvidenceRow {
  id: string;
  kind: "open_order" | "invoice" | "credit_note";
  companyId: string;
  productId: string;
  customerCode: string;
  customerName: string;
  partNumber: string;
  itemName: string;
  orderNo: string;
  documentNo: string;
  date: string;
  unit: string;
  quantity: number;
  openQty: number | null;
  valueExVat: number;
  valuation:
    | "invoiced"
    | "order_price"
    | "unpriced"
    // Archived export rows only.
    | "verified_price"
    | "estimated_price";
  priceBasis: string;
  period: string;
  sourceId: "INT-01" | "INT-02" | "INT-03" | "D365";
  documentKey?: string;
  linkedCompanyIds?: string[];
  lineBeforeAdjustment?: number;
  sourceFile: string;
  sourceRow: number;
  workbookRow: number | null;
  corroboratingBladesRow: number | null;
}

export const salesEvidenceAsOf = archive.asOf;
export const salesEvidenceCoverage = archive.coverage;
export const salesEvidenceRows: readonly SalesEvidenceRow[] =
  archive.rows as SalesEvidenceRow[];
export const salesEvidenceCatalog = archive.catalog;
export type SalesEvidenceCatalog = typeof salesEvidenceCatalog;

export function summarizeSalesEvidence(rows: readonly SalesEvidenceRow[]) {
  const byMonth = new Map<string, SalesEvidenceRow[]>();
  for (const row of rows) {
    const month = byMonth.get(row.period);
    if (month) month.push(row);
    else byMonth.set(row.period, [row]);
  }
  return {
    ...summarizeSalesPeriod(rows),
    periods: [...byMonth.keys()].sort().map((month) => ({
      month,
      ...summarizeSalesPeriod(byMonth.get(month)!),
    })),
  };
}
