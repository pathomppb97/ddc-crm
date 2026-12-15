import { describe, expect, it } from "vitest";
import {
  salesEvidenceAsOf,
  salesEvidenceCatalog,
  salesEvidenceRows,
  summarizeSalesEvidence,
} from "./salesEvidence";

describe("historical sales evidence", () => {
  it("reconciles issued invoices and credits independently of open-order estimates", () => {
    expect(salesEvidenceAsOf).toBe("2026-11-26");
    const summary = summarizeSalesEvidence(salesEvidenceRows);
    expect(summary).toMatchObject({
      invoiceCount: 97,
      creditNoteCount: 4,
      invoiceLineCount: 118,
      creditLineCount: 7,
      netInvoicedExVat: 6_285_889.6,
      openOrderCount: 25,
      openLineCount: 47,
      openQtyByUnit: { pcs: 39_495, set: 20 },
      openVerifiedValue: 2_482_247.82,
      openEstimatedValue: 2_376_011.85,
    });
    expect(
      summary.periods.find((month) => month.month === "2026-10"),
    ).toMatchObject({ openLineCount: 1, creditLineCount: 2 });
    expect(
      summary.periods.find((month) => month.month === "2026-12"),
    ).toMatchObject({ openLineCount: 33, invoiceCount: 0 });
    expect(
      summary.periods.find((month) => month.month === "2027-01"),
    ).toMatchObject({ openLineCount: 5 });
  });

  it("counts unique source lines once across overlapping exports and retains workbook corroboration", () => {
    const orders = salesEvidenceRows.filter((row) => row.kind === "open_order");
    expect(new Set(salesEvidenceRows.map((row) => row.id)).size).toBe(
      salesEvidenceRows.length,
    );
    expect(orders.filter((row) => row.sourceId === "INT-03")).toHaveLength(45);
    expect(orders.filter((row) => row.sourceId === "INT-02")).toHaveLength(2);
    expect(
      orders.filter((row) => row.corroboratingBladesRow !== null),
    ).toHaveLength(30);
    expect(
      orders.filter(
        (row) => row.sourceId === "INT-03" && row.workbookRow !== null,
      ),
    ).toHaveLength(0);
    expect(
      orders.filter((row) => row.valuation === "estimated_price"),
    ).toHaveLength(24);
    expect(
      salesEvidenceRows
        .filter((row) => row.kind !== "open_order")
        .every((row) => row.workbookRow !== null && row.openQty === null),
    ).toBe(true);
  });

  it("aggregates only authorized rows supplied by its caller and keeps units independent", () => {
    const sample = salesEvidenceRows.find((row) => row.kind === "credit_note")!;
    expect(summarizeSalesEvidence([sample])).toMatchObject({
      invoiceCount: 0,
      creditNoteCount: 1,
      netInvoicedExVat: sample.valueExVat,
      openQtyByUnit: {},
    });
    expect(summarizeSalesEvidence([])).toMatchObject({
      openOrderCount: 0,
      netInvoicedExVat: 0,
      periods: [],
    });
  });

  it("preserves the package scope, published projections and source coverage", () => {
    expect(salesEvidenceCatalog.files).toHaveLength(45);
    expect(
      salesEvidenceCatalog.files.filter((file) => file.rows !== null),
    ).toHaveLength(29);
    expect(salesEvidenceCatalog.gaps).toHaveLength(6);
    expect(
      salesEvidenceCatalog.gaps.some(
        (gap) => gap.id === "GAP-05" && gap.description.includes("Inventory"),
      ),
    ).toBe(true);
    expect(salesEvidenceCatalog.context).toMatchObject({
      surveyAccounts: 129,
      plannedCustomers: 20,
      scenarioTargets: ["60M", "80M", "100M"],
    });
  });
});
