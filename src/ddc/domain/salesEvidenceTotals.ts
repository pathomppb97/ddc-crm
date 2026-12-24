import type { SalesEvidenceRow } from "./salesEvidence";

export function summarizeSalesPeriod(rows: readonly SalesEvidenceRow[]) {
  const orders = new Set<string>();
  const invoices = new Set<string>();
  const credits = new Set<string>();
  const quantities = new Map<string, number>();
  let openLines = 0;
  let invoiceLines = 0;
  let creditLines = 0;
  let netInvoicedCents = 0;
  let openCents = 0;
  let unpricedLines = 0;
  for (const row of rows) {
    const cents = Math.round(row.valueExVat * 100);
    if (row.kind === "open_order") {
      openLines++;
      orders.add(row.orderNo);
      if (row.openQty !== null) {
        quantities.set(
          row.unit,
          (quantities.get(row.unit) ?? 0) + Math.round(row.openQty * 1000),
        );
      }
      if (row.valuation === "unpriced") unpricedLines++;
      else openCents += cents;
    } else {
      netInvoicedCents += cents;
      if (row.kind === "invoice") {
        invoiceLines++;
        invoices.add(row.documentKey ?? row.documentNo);
      } else {
        creditLines++;
        credits.add(row.documentKey ?? row.documentNo);
      }
    }
  }
  return {
    openOrderCount: orders.size,
    openLineCount: openLines,
    invoiceCount: invoices.size,
    creditNoteCount: credits.size,
    invoiceLineCount: invoiceLines,
    creditLineCount: creditLines,
    netInvoicedExVat: netInvoicedCents / 100,
    // With no priced line at all, the value is unknown rather than zero.
    openValue:
      openLines > 0 && unpricedLines === openLines ? null : openCents / 100,
    openUnpricedLineCount: unpricedLines,
    openQtyByUnit: Object.fromEntries(
      [...quantities].map(([unit, amount]) => [unit, amount / 1000]),
    ),
  };
}
