import type { ProductKind } from "./orderProductGroup";

export interface DashboardLineItem {
  masterKind?: ProductKind;
  id: string;
  partNumber: string;
  unit: string;
  orderedQty: number;
  productFamilyId: string | null;
}

export interface DashboardLineOrder {
  id: string;
  orderNo: string;
  companyId: string;
  customerName: string;
  orderDate: string;
  stage: "open" | "in_progress" | "on_hold";
  dispatches?: { day: string; lineId: string; qty: number }[];
  lines: DashboardLineItem[];
}

export interface DashboardEvidenceSource {
  key: string;
  count: number | null;
  updatedAt: string | null;
  scope: "all" | "own" | "linked";
}

export interface DashboardEvidenceMetric {
  key: string;
  source: string;
  value: number | null;
  denominator: number | null;
  reviewIds?: string[];
}

export interface DashboardRequirementEvidence {
  id: string;
  companyId: string;
  family: string | null;
  familyId: string | null;
  ownerId: string | null;
}

export interface DashboardPartEvidence {
  id: string;
  activityId: string;
  companyId: string;
  date: string | null;
  partNumber: string | null;
  label: string | null;
  quantity: number | null;
  uom: string | null;
  ownerId: string | null;
  familyId: string | null;
  match: "catalog" | "unmatched" | "custom" | "unspecified" | "unavailable";
}

export interface DashboardProductDemand {
  requirements: DashboardRequirementEvidence[] | null;
  visitParts: DashboardPartEvidence[] | null;
  requirementsUpdatedAt: string | null;
  visitPartsUpdatedAt: string | null;
}

export interface DashboardEvidenceResponse {
  generatedAt: string;
  businessDate: string;
  sources: DashboardEvidenceSource[];
  metrics: DashboardEvidenceMetric[];
  productDemand?: DashboardProductDemand;
}
