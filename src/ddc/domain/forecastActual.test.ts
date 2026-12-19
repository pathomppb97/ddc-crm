import { describe, expect, it } from "vitest";
import {
  buildReport,
  groupLines,
  latestPerForecast,
  requestStatus,
  summarize,
  type FaLine,
} from "./forecastActual";

const line = (over: Partial<FaLine>): FaLine => ({
  requestId: "r1",
  lineNo: 1,
  forecastId: "f1",
  status: "issued",
  createdAt: "2026-12-01T00:00:00Z",
  receiptDate: "2026-12-20",
  item: "A",
  description: "Blade A",
  unit: "EA",
  companyId: "21",
  customer: "Cust A",
  sellerId: 1,
  seller: "seller",
  forecast: 10,
  actual: 8,
  reason: "",
  environment: "test",
  demo: false,
  ...over,
});

describe("Forecast vs Actual aggregation", () => {
  it("maps stored request statuses to issued, pending and returned", () => {
    expect(requestStatus("issued")).toBe("issued");
    expect(requestStatus("rejected")).toBe("returned");
    for (const s of ["pending", "sending", "verify"])
      expect(requestStatus(s)).toBe("pending");
    expect(requestStatus("draft")).toBeNull();
  });

  it("keeps only the latest request for a forecast that was returned and resubmitted", () => {
    const old = line({
      requestId: "r1",
      status: "returned",
      actual: 2,
      createdAt: "2026-12-01T00:00:00Z",
    });
    const fresh = line({
      requestId: "r2",
      status: "pending",
      actual: 6,
      createdAt: "2026-12-03T00:00:00Z",
    });
    const loose = line({ requestId: "r3", forecastId: null });
    expect(latestPerForecast([fresh, old, loose])).toEqual([fresh, loose]);
  });

  it("excludes returned lines from totals and hit rate but counts them in the split", () => {
    const summary = summarize([
      line({ forecast: 10, actual: 8 }),
      line({ requestId: "r2", forecastId: "f2", forecast: 5, actual: 0 }),
      line({
        requestId: "r3",
        forecastId: "f3",
        status: "returned",
        forecast: 100,
        actual: 1,
      }),
    ]);
    expect(summary).toEqual({
      requests: 3,
      lines: 3,
      forecast: 15,
      actual: 8,
      hitRate: 0.5333,
      zeroCount: 1,
      issued: 2,
      pending: 0,
      returned: 1,
    });
    expect(summarize([]).hitRate).toBeNull();
  });

  it("groups by month newest first and marks mixed units", () => {
    const rows = groupLines(
      [
        line({ receiptDate: "2026-11-30" }),
        line({ forecastId: "f2", receiptDate: "2027-01-02", unit: "SET" }),
        line({ forecastId: "f3", receiptDate: "2027-01-20" }),
      ],
      "month",
    );
    expect(rows.map((r) => [r.key, r.lines, r.unit])).toEqual([
      ["2027-01", 2, ""],
      ["2026-11", 1, "EA"],
    ]);
  });

  it("filters by customer and receipt window after the per-forecast dedupe", () => {
    const lines = [
      line({ forecastId: "f1", receiptDate: "2026-12-10" }),
      line({
        requestId: "r2",
        forecastId: "f1",
        createdAt: "2026-12-05T00:00:00Z",
        receiptDate: "2026-12-25",
      }),
      line({ forecastId: "f2", companyId: "22", receiptDate: "2026-12-26" }),
      line({
        forecastId: "f4",
        actual: 0,
        reason: "Season ended",
        receiptDate: "2026-12-27",
      }),
    ];
    const report = buildReport(lines, {
      group: "customer",
      scope: "all",
      company: "21",
      from: "2026-12-20",
      to: "2026-12-31",
      generatedAt: "2026-12-19T08:00:00.000Z",
    });
    expect(report.totals.lines).toBe(2);
    expect(report.groups.map((g) => [g.key, g.label])).toEqual([
      ["21", "Cust A"],
    ]);
    expect(report.zeroActual).toEqual([
      expect.objectContaining({ item: "A", reason: "Season ended" }),
    ]);
    expect(report.filters).toEqual({
      company: "21",
      from: "2026-12-20",
      to: "2026-12-31",
    });
    expect(report.environments).toEqual({ test: 2, production: 0 });
    expect(report.demoIncluded).toBe(false);
  });
});
