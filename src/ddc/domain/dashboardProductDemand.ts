import type {
  DashboardPartEvidence,
  DashboardProductDemand,
} from "./dashboardEvidenceTypes";
import type { KpiFilters } from "./kpis";

export function filterProductDemand(
  source: DashboardProductDemand | undefined,
  filters: KpiFilters,
  eligibleCustomers?: ReadonlySet<string>,
) {
  const inCustomerScope = (id: string, owner: string | null) =>
    (!eligibleCustomers || eligibleCustomers.has(id)) &&
    (!filters.salesId || owner === String(filters.salesId));
  const inFamily = (family: string | null) =>
    !filters.productFamilyId || family === String(filters.productFamilyId);
  const surveyScope = source?.requirements?.filter((row) =>
    inCustomerScope(row.companyId, row.ownerId),
  );
  const requirements =
    surveyScope?.filter((row) => inFamily(row.familyId)) ?? null;
  const visitScope = source?.visitParts?.filter((row) =>
    inCustomerScope(row.companyId, row.ownerId),
  );
  const periodVisits = visitScope?.filter(
    (row) =>
      row.date &&
      (!filters.from || row.date >= filters.from) &&
      (!filters.to || row.date <= filters.to),
  );
  const visitParts =
    periodVisits?.filter((row) => inFamily(row.familyId)) ?? null;
  const unitTotals = new Map<string, number>();
  const unitOf = (row: DashboardPartEvidence) => row.uom?.trim().toLowerCase();
  for (const row of visitParts ?? []) {
    const unit = unitOf(row);
    if (unit && row.quantity !== null)
      unitTotals.set(unit, (unitTotals.get(unit) ?? 0) + row.quantity);
  }
  return {
    requirements,
    visitParts,
    unitTotals,
    visitCount: new Set(visitParts?.map((row) => row.activityId)).size,
    undated:
      visitScope?.filter((row) => inFamily(row.familyId) && !row.date).length ??
      0,
    visitMissingFamily: filters.productFamilyId
      ? (periodVisits?.filter((row) => !row.familyId).length ?? 0)
      : 0,
    surveyMissingFamily: filters.productFamilyId
      ? (surveyScope?.filter((row) => !row.familyId).length ?? 0)
      : 0,
    surveyCustomers: new Set(requirements?.map((row) => row.companyId)).size,
    unquantified:
      visitParts?.filter((row) => !unitOf(row) || row.quantity === null)
        .length ?? 0,
  };
}

export type FilteredProductDemand = ReturnType<typeof filterProductDemand>;
