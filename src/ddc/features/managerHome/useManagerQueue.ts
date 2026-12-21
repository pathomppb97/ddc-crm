import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import type { Plan } from "@/ddc/domain/fulfillment";
import { fulfillmentRequest } from "../fulfillment/client";
import { buildGroups, type RequestGroup } from "../fulfillment/requests/groups";
import type { Queue } from "../fulfillment/requests/types";

/** Deep link into the existing co-check flow (confirm + Production rules). */
export const coCheckLink = (key: string) =>
  "/fulfillment?tab=requests&request=" + encodeURIComponent(key);

/** Request groups waiting for the Sales Manager co-check (status pending). */
export function pendingCoChecks(groups: RequestGroup[]) {
  return groups
    .filter((g) => g.stage === "cocheck" && g.request)
    .sort((a, b) =>
      (a.request?.created_at ?? "").localeCompare(b.request?.created_at ?? ""),
    );
}

/** Reads the same forecasts + SO request queue as the fulfillment screen. */
export function useManagerQueue(actor: string | number | undefined) {
  const enabled = actor != null;
  const forecasts = useQuery({
    queryKey: ["forecasts", actor],
    queryFn: ({ signal }) =>
      fulfillmentRequest<{ plans: Plan[] }>("/forecasts", { signal }),
    enabled,
    refetchInterval: 60_000,
    retry: false,
  });
  const requests = useQuery({
    queryKey: ["so-requests", actor],
    queryFn: ({ signal }) =>
      fulfillmentRequest<Queue>("/so-requests", { signal }),
    enabled,
    refetchInterval: 30_000,
    retry: false,
  });
  const allGroups = useMemo(
    () =>
      buildGroups(forecasts.data?.plans ?? [], requests.data?.requests ?? []),
    [forecasts.data, requests.data],
  );
  const pending = useMemo(() => pendingCoChecks(allGroups), [allGroups]);
  return {
    allGroups,
    pending,
    queue: requests.data,
    isManager: Boolean(requests.data?.manager),
    isPending: forecasts.isPending || requests.isPending,
    error: requests.error ?? forecasts.error,
    updatedAt: Math.min(
      forecasts.dataUpdatedAt || Infinity,
      requests.dataUpdatedAt || Infinity,
    ),
  };
}
