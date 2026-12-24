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
      openValue: historical.totals.openValue,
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
      openValue: 4858259.67,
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
          (l) => l.period.startsWith("Total ") && l.metric === "Open quantity",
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

describe("D365 billing scope and provenance", () => {
  const legacy = payload.rows.find((row) => row.kind === "invoice")!;
  const invoice = {
    ...legacy,
    id: "D365-1",
    sourceId: "D365" as const,
    linkedCompanyId: null,
    linkedCompanyIds: ["2", "3"],
    valueExVat: 105.05,
    quantity: 10,
  };
  const credit = {
    ...invoice,
    kind: "credit_note" as const,
    id: "D365-2",
    documentNo: "CN-D365",
    valueExVat: -18.15,
    quantity: -2,
  };
  const live = {
    ...payload,
    billing: {
      status: "live" as const,
      fetchedAt: "2026-12-21T09:10:00Z",
      linkedCompanyIds: ["2", "3", "4"],
      sharedCompanyIds: ["2", "3"],
    },
    coverage: {
      ...payload.coverage,
      invoices: { from: invoice.date, to: "2026-12-21" },
    },
    rows: [legacy, invoice, credit],
  };
  const filter = { from: invoice.date, to: invoice.date, country: "TH" };
  it("includes a shared D365 account once, ignores export bills and includes the read time in Excel", () => {
    for (const ids of [["2"], ["3"], ["2", "3"]]) {
      const result = buildDashboardSalesTrend(live, filter, ids);
      expect(result.totals).toMatchObject({
        invoiceCount: 1,
        creditNoteCount: 1,
        invoiceExVat: 105.05,
        creditExVat: -18.15,
        netInvoicedExVat: 86.9,
        unresolved: 0,
      });
      expect(result.totals.rows.map((row) => row.id)).toEqual([
        "D365-1",
        "D365-2",
      ]);
      expect(dashboardSalesExport(result, "en")).toContainEqual(
        expect.objectContaining({
          metric: "Invoices and credits · D365 Production",
          value: live.billing.fetchedAt,
          coverage: "live",
        }),
      );
    }
  });
  it("distinguishes no matching documents from failed, unlinked and denied reads", () => {
    const linked = buildDashboardSalesTrend(live, filter, ["4"]);
    expect(linked.totals.netInvoicedExVat).toBe(0);
    const unlinked = buildDashboardSalesTrend(live, filter, ["5"]);
    expect(unlinked.billing?.status).toBe("unlinked");
    expect(unlinked.totals.netInvoicedExVat).toBeNull();
    const failed = buildDashboardSalesTrend(
      { ...live, billing: { status: "unavailable", fetchedAt: null } },
      filter,
      ["2"],
    );
    expect(failed.totals.netInvoicedExVat).toBeNull();
    expect(failed.totals.rows).toEqual([]);
    expect(dashboardSalesExport(failed, "en")).toContainEqual(
      expect.objectContaining({
        metric: "Net invoiced after credits",
        value: "",
      }),
    );
    const denied = buildDashboardSalesTrend(
      { ...live, access: { ...live.access, invoices: null } },
      filter,
      ["2"],
    );
    expect(denied.billing).toBeUndefined();
    expect(denied.totals.rows).toEqual([]);
    expect(
      dashboardSalesExport(denied, "en").some((row) =>
        row.metric.includes("D365"),
      ),
    ).toBe(false);
  });
});

describe("live open orders", () => {
  const sample = payload.rows.find((row) => row.kind === "open_order")!;
  const order = (id: string, date: string, changes = {}) => ({
    ...sample,
    id,
    date,
    orderNo: "SSO-" + id,
    sourceId: "D365" as const,
    unit: "EA",
    openQty: 2,
    valueExVat: 100,
    valuation: "order_price" as const,
    linkedCompanyId: "a",
    productFamilyId: "1",
    ...changes,
  });
  const live = {
    ...payload,
    openOrders: {
      status: "live" as const,
      fetchedAt: "2026-12-22T09:00:00Z",
      today: "2026-12-22",
      linkedCompanyIds: ["a", "b"],
    },
    coverage: {
      invoices: null,
      orders: { from: "2026-05-12", to: "2027-01-25" },
    },
    rows: [
      order("1", "2026-05-12"),
      order("2", "2026-12-22"),
      order("3", "2027-01-25", { linkedCompanyId: "b" }),
      order("4", "2027-01-25", { valuation: "unpriced", valueExVat: 0 }),
    ],
  };
  const today = { from: "2026-12-01", to: "2026-12-22" };

  it("counts every ship date whatever period is selected, and lists late lines", () => {
    const { open } = buildDashboardSalesTrend(live, today);
    expect(open.totals).toMatchObject({
      openOrderCount: 4,
      openLineCount: 4,
      openQtyByUnit: { EA: 8 },
      openValue: 300,
      openUnpricedLineCount: 1,
      openCoverage: "full",
    });
    // A line due today is not late yet.
    expect(open.overdue).toEqual({ orders: 1, lines: 1, value: 100 });
    expect(open.months).toHaveLength(9);
    expect(open.months[0]).toMatchObject({
      from: "2026-05-01",
      to: "2026-05-31",
      openLineCount: 1,
    });
    expect(open.months[1].openLineCount).toBe(0);
    expect(open.months.at(-1)).toMatchObject({ openLineCount: 2 });
  });

  it("applies customer and product filters", () => {
    const filtered = buildDashboardSalesTrend(
      live,
      { ...today, country: "TH" },
      ["b"],
    );
    expect(filtered.open.totals.openLineCount).toBe(1);
    expect(filtered.open.overdue).toMatchObject({ lines: 0 });
    const unlinked = buildDashboardSalesTrend(
      live,
      { ...today, country: "TH" },
      ["z"],
    );
    expect(unlinked.openOrders?.status).toBe("unlinked");
    expect(unlinked.open.totals.openOrderCount).toBeNull();
    expect(
      buildDashboardSalesTrend(live, { ...today, productFamilyId: "2" }).open
        .totals.openLineCount,
    ).toBe(0);
  });

  it("reports unknown values as null when the read fails or no line has a price", () => {
    const failed = buildDashboardSalesTrend(
      {
        ...live,
        openOrders: {
          ...live.openOrders,
          status: "unavailable",
          fetchedAt: null,
        },
      },
      today,
    );
    expect(failed.open.totals).toMatchObject({
      openOrderCount: null,
      openLineCount: null,
      openValue: null,
    });
    expect(failed.open.overdue).toBeNull();
    const unpriced = buildDashboardSalesTrend(
      { ...live, rows: [live.rows[3]] },
      today,
    );
    expect(unpriced.open.totals).toMatchObject({
      openLineCount: 1,
      openValue: null,
    });
  });

  it("never mixes archived export lines into a live backlog", () => {
    const { open } = buildDashboardSalesTrend(
      { ...live, rows: [...live.rows, sample] },
      today,
    );
    expect(open.totals.openLineCount).toBe(4);
  });
});
