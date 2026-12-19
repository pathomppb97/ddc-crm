import { expect, it } from "vitest";
import { groupTestOrders, type TraceRow } from "./testOrderGroups";

const base: TraceRow = {
  so: "SSO2690044",
  reference: "CRM-1",
  checkedAt: "2026-12-18T10:00:00Z",
  forecastId: "f1",
  companyId: "c1",
  customer: "Farm",
  forecast: 5,
  seller: null,
  salesAdmin: null,
  manager: null,
  confirmedAt: null,
  approvedAt: null,
  account: "C001",
  item: "1DD02210",
  qty: 3,
  unit: "EA",
  receipt: "2026-12-28",
  status: "Backorder",
  lineStatus: "Backorder",
};

it("lists every SO line with Forecast vs Actual totals", () => {
  const rows: TraceRow[] = [
    {
      ...base,
      lines: [
        { item: "1DD02210", qty: 3, unit: "EA", forecast: 5, forecastId: "f1" },
        { item: "1DD02273", qty: 4, unit: "EA", forecast: 4, forecastId: "f2" },
      ],
    },
    { ...base, so: "SSO2690041", item: "1DD09999", qty: 1, forecast: 2 },
  ];
  const [a, b] = groupTestOrders(rows);
  expect(a.lines.map((l) => l.item + " x" + l.qty)).toEqual([
    "1DD02210 x3",
    "1DD02273 x4",
  ]);
  expect([a.forecast, a.actual]).toEqual([9, 7]);
  expect([b.lines.length, b.forecast, b.actual]).toEqual([1, 2, 1]);
});

it("merges separate rows for the same SO", () => {
  const rows = [
    base,
    { ...base, item: "1DD02273", qty: 4, forecast: null, forecastId: "f2" },
  ];
  const groups = groupTestOrders(rows);
  expect(groups).toHaveLength(1);
  expect([
    groups[0].lines.length,
    groups[0].forecast,
    groups[0].actual,
  ]).toEqual([2, 5, 7]);
});
