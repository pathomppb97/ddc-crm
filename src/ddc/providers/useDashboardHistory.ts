import type {
  DashboardBilling,
  DashboardOpenOrders,
} from "../domain/dashboardSalesTrend";
import { crmFetch } from "@/ddc/providers/viewAs";
import { useQuery } from "@tanstack/react-query";
import { useGetIdentity } from "ra-core";
import type { DashboardLineOrder } from "../domain/dashboardEvidenceTypes";
import type {
  SalesEvidenceRow,
  SalesEvidenceCatalog,
  summarizeSalesEvidence,
} from "../domain/salesEvidence";

export type DashboardHistoryRow = SalesEvidenceRow & {
  linkedCompanyId: string | null;
  trackingId: string | null;
  productFamilyId: string | null;
};
export interface DashboardHistoryPayload {
  billing?: DashboardBilling;
  openOrders?: DashboardOpenOrders;
  asOf: string;
  coverage: {
    invoices: { from: string; to: string } | null;
    orders: { from: string; to: string } | null;
  };
  access: {
    orders: "all" | "own" | null;
    invoices: "all" | "own" | null;
    canCreate: boolean;
  };
  rows: DashboardHistoryRow[];
  lineOrders?: DashboardLineOrder[] | null;
  summary: ReturnType<typeof summarizeSalesEvidence>;
  catalog: SalesEvidenceCatalog | null;
}

export function useDashboardHistory(enabled = true) {
  const { identity } = useGetIdentity();
  return useQuery({
    queryKey: ["dashboard-sales-evidence", identity?.id],
    enabled: enabled && !!identity,
    retry: false,
    staleTime: 30_000,
    refetchInterval: 60_000,
    refetchOnWindowFocus: "always",
    gcTime: 0,
    queryFn: async ({ signal }): Promise<DashboardHistoryPayload | null> => {
      const response = await crmFetch("/api/crm/dashboard-history", {
        signal,
        cache: "no-store",
      });
      if (response.status === 403) return null;
      if (!response.ok) throw new Error(String(response.status));
      const payload = (await response.json()) as DashboardHistoryPayload;
      // Never display bundled sales history from a mismatched Worker version.
      if (
        (payload.access.invoices && !payload.billing) ||
        (payload.access.orders && !payload.openOrders) ||
        payload.rows.some(
          (row) =>
            row.sourceId !== "D365" ||
            (row.kind === "open_order" ? payload.openOrders : payload.billing)
              ?.status !== "live",
        )
      ) {
        throw new Error("Invalid D365 sales response");
      }
      return payload;
    },
  });
}
