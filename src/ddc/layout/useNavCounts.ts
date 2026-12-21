import { useQuery } from "@tanstack/react-query";
import { remoteWorkspaceEnabled } from "@/ddc/providers/remoteWorkspace";
import { fulfillmentRequest } from "../features/fulfillment/client";
import type { Queue } from "../features/fulfillment/requests/types";
import { roleKind, type NavKey } from "./roleNav";
import { pendingCoCheckCount } from "./useRoleLanding";

/**
 * Sidebar count badges backed by real data. Only the manager co-check queue
 * has a cheap server count today; it shares the landing query cache.
 */
export function useNavCounts(
  roleKey: unknown,
  canReadOrders: boolean,
): Partial<Record<NavKey, number>> {
  const manager = roleKind(roleKey) === "manager";
  const queue = useQuery({
    queryKey: ["so-requests", "landing"],
    queryFn: ({ signal }) =>
      fulfillmentRequest<Queue>("/so-requests", { signal }),
    enabled: remoteWorkspaceEnabled && manager && canReadOrders,
    retry: false,
    staleTime: 60_000,
  });
  const cocheck = pendingCoCheckCount(queue.data);
  return cocheck > 0 ? { cocheck } : {};
}
