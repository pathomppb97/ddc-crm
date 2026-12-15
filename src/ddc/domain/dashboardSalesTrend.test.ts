import { describe, it, expect } from "vitest";
import type { DashboardLineOrder } from "./dashboardEvidenceTypes";
import {
  buildDashboardSalesTrend,
  dashboardSalesExport,
} from "./dashboardSalesTrend";
import {
  salesEvidenceAsOf,
  salesEvidenceCoverage,
  salesEvidenceRows,
} from "./salesEvidence";

const payload = {
  asOf: salesEvidenceAsOf,
  access: { orders: "all", invoices: "all" } as const,
  coverage: salesEvidenceCoverage,
  rows: salesEvidenceRows.map((row) => ({
    ...row,
    linkedCompanyId: row.companyId,
    productFamilyId: "A",
  })),
};

const lineOrder: DashboardLineOrder = {
  id: "dec",
  orderNo: "LINE-20261201-1000",
  companyId: "32",
  customerName: "Example",
  orderDate: "2026-12-01",
  stage: "on_hold",
  lines: [
    {
      id: "a",
      partNumber: "ใบมีด 4 mm",
      orderedQty: 300,
      unit: "pcs",
      productFamilyId: "1",
    },
    {
      id: "b",
      partNumber: "Gear",
      orderedQty: 8,
      unit: "pcs",
      productFamilyId: "2",
    },
    {
      id: "c",
      partNumber: "Kit",
      orderedQty: 12,
      unit: "set",
      productFamilyId: null,
    },
  ],
};

describe("LINE orders in the monthly sales trend", () => {
  it("counts distinct orders by receipt date, including held jobs, independently of historical SO and invoice amounts", () => {
    const previous = {
      ...lineOrder,
      id: "nov",
      orderNo: "LINE-20261130-1700",
      orderDate: "2026-11-30",
    };
    const period = { from: "2026-11-30", to: "2026-12-01" };
    const historical = buildDashboardSalesTrend(payload, period);
    const model = buildDashboardSalesTrend(
      { ...payload, lineOrders: [previous, lineOrder, lineOrder] },
      period,
    );
    expect(model.totals).toMatchObject({
      lineOrderCount: 2,
      lineItemCount: 6,
      lineQtyByUnit: { blade: 600, pcs: 16, set: 24 },
      netInvoicedExVat: null,
      invoiceCoverage: "none",
      openOrderCount: historical.totals.openOrderCount,
      openVerifiedValue: historical.totals.openVerifiedValue,
      openEstimatedValue: historical.totals.openEstimatedValue,
    });
    expect(model.months[1]).toMatchObject({
      lineOrders: [lineOrder],
      lineOrderCount: 1,
      lineItemCount: 3,
      lineQtyByUnit: { blade: 300, pcs: 8, set: 12 },
    });
    const rows = dashboardSalesExport(model, "en").filter(
      (r) =>
        r.metric.includes("customer order") && r.period.startsWith("2026-12"),
    );
    expect(rows.map((row) => [row.unit, row.value])).toEqual([
      ["orders", 1],
      ["lines", 3],
      ["blade", 300],
      ["pcs", 8],
      ["set", 12],
    ]);
  });

  it("intersects customer and family filters, masking unmatched lines from totals and drilldowns", () => {
    const input = {
      ...payload,
      lineOrders: [
        lineOrder,
        {
          ...lineOrder,
          id: "other",
          orderNo: "LINE-20261201-1300",
          companyId: "100",
        },
      ],
    };
    const filters = { productFamilyId: 1, country: "TH" };
    const { totals } = buildDashboardSalesTrend(input, filters, [32]);
    expect(totals).toMatchObject({
      lineOrderCount: 1,
      lineItemCount: 1,
      lineQtyByUnit: { blade: 300 },
      lineUnresolved: 1,
    });
    expect(totals.lineOrders?.[0].lines).toEqual([lineOrder.lines[0]]);
    const missing = buildDashboardSalesTrend(
      input,
      { ...filters, productFamilyId: 7 },
      [32],
    );
    expect(missing.totals).toMatchObject({
      lineOrders: [],
      lineUnresolved: 1,
      lineOrderCount: null,
      lineItemCount: null,
      lineQtyByUnit: {},
    });
    expect(
      buildDashboardSalesTrend(input, { salesId: "5" }).totals.lineOrders,
    ).toEqual([]);
  });

  it("distinguishes an empty register from unavailable or forbidden records, including in exports", () => {
    const empty = buildDashboardSalesTrend({ ...payload, lineOrders: [] }, {});
    expect(empty.totals.lineOrderCount).toBe(0);
    for (const input of [
      payload,
      { ...payload, lineOrders: null },
      {
        ...payload,
        access: { orders: null, invoices: "all" } as const,
        lineOrders: [lineOrder],
      },
    ]) {
      const model = buildDashboardSalesTrend(input, {});
      expect(model.totals.lineOrders).toBeNull();
      expect(model.totals.lineOrderCount).toBeNull();
      expect(
        dashboardSalesExport(model, "th").some((r) =>
          r.metric.includes("ออเดอร์ลูกค้า"),
        ),
      ).toBe(false);
    }
  });

  it("keeps LINE dates outside the invoice snapshot visible without extending its coverage", () => {
    const input = {
      ...payload,
      coverage: { invoices: payload.coverage.invoices, orders: null },
      lineOrders: [lineOrder],
    };
    const model = buildDashboardSalesTrend(input, {});
    expect(model.totals).toMatchObject({
      to: "2026-12-01",
      netInvoicedExVat: 6285889.6,
      lineOrderCount: 1,
    });
    const wide = buildDashboardSalesTrend(input, {
      from: "1900-01-01",
      to: "9999-12-31",
    });
    expect(wide.months.find((month) => month.lineOrderCount)).toMatchObject({
      from: "2026-12-01",
      to: "2026-12-31",
      netInvoicedExVat: null,
      lineOrderCount: 1,
    });
  });
});

describe("monthly sales evidence", () => {
  it("reconciles dated invoice/credit and scheduled open values without extending their coverage", () => {
    expect(salesEvidenceCoverage.invoices).toEqual({
      from: "2026-01-01",
      to: "2026-10-30",
    });
    expect(salesEvidenceCoverage.orders).toEqual({
      from: "2026-10-31",
      to: "2027-01-25",
    });
    const model = buildDashboardSalesTrend(payload, {
      from: "2026-01-01",
      to: "2027-02-14",
    });
    expect(model.totals).toMatchObject({
      netInvoicedExVat: 6285889.6,
      invoiceExVat: 6956428.6,
      creditExVat: -670539,
      invoiceQtyByUnit: { pcs: 49468, set: 5 },
      invoiceCount: 97,
      creditNoteCount: 4,
      openOrderCount: 25,
      openLineCount: 47,
      openQtyByUnit: { pcs: 39495, set: 20 },
      openVerifiedValue: 2482247.82,
      openEstimatedValue: 2376011.85,
      invoiceCoverage: "partial",
      openCoverage: "partial",
    });
    expect(model.months.find((m) => m.from === "2026-10-01")).toMatchObject({
      invoiceCoverage: "partial",
      openCoverage: "partial",
    });
    expect(model.months.find((m) => m.from === "2026-12-01")).toMatchObject({
      netInvoicedExVat: null,
      openLineCount: 33,
    });
    expect(model.months.at(-1)).toMatchObject({
      partialMonth: true,
      openLineCount: null,
      netInvoicedExVat: null,
    });
  });
  it("keeps zero in a verified window distinct from unavailable periods and handles partial day selections", () => {
    const model = buildDashboardSalesTrend(
      { ...payload, rows: [] },
      { from: "2026-10-29", to: "2026-11-01" },
    );
    expect(model.months[0]).toMatchObject({
      from: "2026-10-29",
      to: "2026-10-31",
      netInvoicedExVat: 0,
      openOrderCount: 0,
      invoiceCoverage: "partial",
      openCoverage: "partial",
    });
    expect(model.months[1]).toMatchObject({
      from: "2026-11-01",
      to: "2026-11-01",
      netInvoicedExVat: null,
      openOrderCount: 0,
      openCoverage: "full",
    });
  });
  it("intersects verified customer and SKU family filters with authorized dates and flags incomplete mapping", () => {
    const a = payload.rows.find((row) => row.kind === "invoice")!;
    const candidates = [
      { ...a, id: "1", linkedCompanyId: "a", productFamilyId: "1" },
      { ...a, id: "2", linkedCompanyId: "a", productFamilyId: "2" },
      { ...a, id: "3", linkedCompanyId: null, productFamilyId: "1" },
      { ...a, id: "4", linkedCompanyId: "b", productFamilyId: "1" },
      { ...a, id: "5", linkedCompanyId: "a", productFamilyId: null },
    ];
    const filters = {
      from: a.date,
      to: a.date,
      country: "TH",
      salesId: "44",
      productFamilyId: "1",
    };
    const model = buildDashboardSalesTrend(
      { ...payload, rows: candidates },
      filters,
      ["a"],
    );
    expect(model.totals).toMatchObject({
      unresolved: 2,
      invoiceCoverage: "partial",
      invoiceLineCount: 1,
      netInvoicedExVat: a.valueExVat,
    });
    expect(model.totals.rows.map((row) => row.id)).toEqual(["1"]);
    const missing = buildDashboardSalesTrend(
      { ...payload, rows: [candidates[4]] },
      filters,
      ["a"],
    );
    expect(missing.totals).toMatchObject({
      unresolved: 1,
      invoiceCoverage: "none",
      netInvoicedExVat: null,
    });
  });
  it("excludes denied evidence and exports the covered numeric values and separate units", () => {
    const model = buildDashboardSalesTrend(
      { ...payload, access: { orders: "own", invoices: null } },
      { from: "2026-10-31", to: "2027-01-25" },
    );
    expect(model.totals).toMatchObject({
      invoiceCoverage: "denied",
      netInvoicedExVat: null,
      openOrderCount: 25,
    });
    expect(model.totals.rows.every((row) => row.kind === "open_order")).toBe(
      true,
    );
    const output = dashboardSalesExport(model, "en");
    expect(output.some((l) => l.metric === "Net invoiced after credits")).toBe(
      false,
    );
    expect(
      output
        .filter(
          (l) =>
            l.period.startsWith("Total ") &&
            l.metric === "Outstanding quantity in export",
        )
        .map((l) => [l.unit, l.value])
        .sort(),
    ).toEqual([
      ["pcs", 39495],
      ["set", 20],
    ]);
  });
  it("compresses long out-of-source intervals while keeping both ends of a wide date filter", () => {
    const model = buildDashboardSalesTrend(payload, {
      from: "1900-01-05",
      to: "9999-12-31",
    });
    expect(model.months[0]).toMatchObject({
      from: "1900-01-05",
      to: "2025-12-31",
    });
    expect(model.months.at(-1)).toMatchObject({
      to: "9999-12-31",
      netInvoicedExVat: null,
    });
    expect(model.months.length).toBeLessThan(20);
  });
});
