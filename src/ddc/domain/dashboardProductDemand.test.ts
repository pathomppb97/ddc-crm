import { describe, expect, it } from "vitest";
import type {
  DashboardPartEvidence,
  DashboardProductDemand,
} from "./dashboardEvidenceTypes";
import { filterProductDemand } from "./dashboardProductDemand";

const line: DashboardPartEvidence = {
  id: "1",
  activityId: "a",
  companyId: "c",
  date: "2026-11-30",
  partNumber: "P1",
  label: "Blade",
  quantity: 3,
  uom: "PCS",
  ownerId: "visiting-salesperson",
  familyId: "7",
  match: "catalog",
};
const source: DashboardProductDemand = {
  visitPartsUpdatedAt: null,
  requirementsUpdatedAt: null,
  visitParts: [
    line,
    { ...line, id: "2", quantity: 4, uom: "pcs" },
    { ...line, id: "3", quantity: 2, uom: "kg" },
    { ...line, id: "4", quantity: null },
    { ...line, id: "5", quantity: 10, uom: null },
    { ...line, id: "6", date: null },
    { ...line, id: "7", date: "2026-11-29" },
    { ...line, id: "8", quantity: 20, familyId: null, match: "unmatched" },
    { ...line, id: "9", companyId: "other" },
    { ...line, id: "10", ownerId: "other" },
  ],
  requirements: [
    {
      id: "1",
      companyId: "c",
      family: "Blade",
      familyId: "7",
      ownerId: "account-owner",
    },
    {
      id: "2",
      companyId: "c",
      family: "Unknown",
      familyId: null,
      ownerId: "account-owner",
    },
  ],
};
describe("dashboard product demand", () => {
  it("respects source-specific owners, selected companies, dates and verified family, keeping quantities in their own units", () => {
    const result = filterProductDemand(
      source,
      {
        from: "2026-11-30",
        to: "2026-11-30",
        salesId: "visiting-salesperson",
        productFamilyId: "7",
      },
      new Set(["c"]),
    );
    expect(result.visitParts?.map((r) => r.id)).toEqual([
      "1",
      "2",
      "3",
      "4",
      "5",
    ]);
    expect(Object.fromEntries(result.unitTotals)).toEqual({ pcs: 7, kg: 2 });
    expect(result.unquantified).toBe(2);
    expect(result.undated).toBe(1);
    expect(result.visitMissingFamily).toBe(1);
    expect(result.visitCount).toBe(1);
    expect(result.requirements).toEqual([]);
  });
  it("keeps undated survey records outside the visit-date filter and counts distinct eligible customers", () => {
    const result = filterProductDemand(source, {
      from: "2025-01-01",
      to: "2025-01-01",
      productFamilyId: "7",
    });
    expect(result.visitParts).toEqual([]);
    expect(result.requirements?.map((r) => r.id)).toEqual(["1"]);
    expect(result.surveyCustomers).toBe(1);
    expect(result.surveyMissingFamily).toBe(1);
  });
  it("distinguishes an inaccessible source from a readable empty source and a measured zero", () => {
    expect(filterProductDemand(undefined, {}).requirements).toBeNull();
    const result = filterProductDemand(
      { ...source, requirements: [], visitParts: [{ ...line, quantity: 0 }] },
      {},
    );
    expect(result.requirements).toEqual([]);
    expect(result.unitTotals.get("pcs")).toBe(0);
  });
});
