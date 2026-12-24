import { useQuery } from "@tanstack/react-query";
import { remoteWorkspaceEnabled } from "@/ddc/providers/remoteWorkspace";
import { fulfillmentRequest } from "../features/fulfillment/client";
import type { Queue } from "../features/fulfillment/requests/types";
import { roleKind, type NavKey } from "./roleNav";

/** Requests waiting for the manager co-check (`pending` = Actual confirmed). */
export const pendingCoCheckCount = (queue?: Queue | null) =>
  queue?.requests.filter((r) => r.status === "pending" && r.canReview !== false)
    .length ?? 0;

/**
 * The co-check queue shares the landing query cache. Both managers and
 * Super Admin can open the queue.
 */
export function useNavCounts(
  roleKey: unknown,
  canReadOrders: boolean,
): Partial<Record<NavKey, number>> {
  const canReview =
    roleKind(roleKey) === "manager" || roleKey === "super_admin";
  const queue = useQuery({
    queryKey: ["so-requests", "landing"],
    queryFn: ({ signal }) =>
      fulfillmentRequest<Queue>("/so-requests", { signal }),
    enabled: remoteWorkspaceEnabled && canReview && canReadOrders,
    retry: false,
    staleTime: 60_000,
  });
  const cocheck =
    roleKey === "super_admin"
      ? (queue.data?.requests.filter(
          (r) => r.status === "pending" || r.status === "verify",
        ).length ?? 0)
      : pendingCoCheckCount(queue.data);
  return cocheck > 0 ? { cocheck } : {};
}
