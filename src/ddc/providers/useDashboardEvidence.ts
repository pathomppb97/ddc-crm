import { crmFetch } from "@/ddc/providers/viewAs";
import { useQuery } from "@tanstack/react-query";
import { useGetIdentity } from "ra-core";
import type { DashboardEvidenceResponse } from "../domain/dashboardEvidenceTypes";

export class EvidenceAccessError extends Error {
  constructor(readonly status: number) {
    super(`HTTP ${status}`);
  }
}

async function getEvidence(
  signal: AbortSignal,
): Promise<DashboardEvidenceResponse> {
  const response = await crmFetch("/api/crm/dashboard-evidence", {
    method: "GET",
    credentials: "same-origin",
    cache: "no-store",
    signal,
  });
  if (!response.ok) throw new EvidenceAccessError(response.status);
  const payload: DashboardEvidenceResponse = await response.json();
  if (
    !Array.isArray(payload.sources) ||
    !Array.isArray(payload.metrics) ||
    !payload.generatedAt
  )
    throw new Error("Invalid dashboard response");
  return payload;
}

export function useDashboardEvidence(enabled = true) {
  const { identity } = useGetIdentity();
  return useQuery({
    queryKey: ["ddc", "dashboard-evidence", identity?.id],
    queryFn: ({ signal }) => getEvidence(signal),
    enabled: enabled && !!identity,
    retry: false,
    refetchInterval: 60_000,
    gcTime: 0,
  });
}
