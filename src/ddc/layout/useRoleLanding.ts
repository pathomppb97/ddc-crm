import { useEffect, useRef } from "react";
import { useLocation, useNavigate } from "react-router";
import { useQuery } from "@tanstack/react-query";
import { remoteWorkspaceEnabled } from "@/ddc/providers/remoteWorkspace";
import { fulfillmentRequest } from "../features/fulfillment/client";
import type { Queue } from "../features/fulfillment/requests/types";
import { landingFor, roleKind } from "./roleNav";

/** Requests waiting for the manager co-check (`pending` = Actual confirmed). */
export const pendingCoCheckCount = (queue?: Queue | null) =>
  queue?.requests.filter((r) => r.status === "pending" && r.canReview !== false)
    .length ?? 0;

/**
 * Sends a user who opens the app at `#/` to the landing of their role once
 * per page load. Later visits to `#/` (e.g. the dashboard link) stay put.
 */
export function useRoleLanding(roleKey: unknown) {
  const navigate = useNavigate();
  const { pathname, search } = useLocation();
  const done = useRef(false);
  const kind = roleKind(roleKey);
  const manager = remoteWorkspaceEnabled && kind === "manager";
  const queue = useQuery({
    queryKey: ["so-requests", "landing"],
    queryFn: ({ signal }) =>
      fulfillmentRequest<Queue>("/so-requests", { signal }),
    enabled: manager && !done.current,
    retry: false,
    staleTime: 60_000,
  });
  useEffect(() => {
    if (done.current || roleKey == null) return;
    if (pathname !== "/" || search) {
      done.current = true;
      return;
    }
    if (manager && queue.isLoading) return;
    done.current = true;
    const target = landingFor(roleKey, pendingCoCheckCount(queue.data));
    // Work center and fulfillment routes exist only with the remote workspace.
    if (target !== "/" && remoteWorkspaceEnabled)
      navigate(target, { replace: true });
  }, [
    roleKey,
    pathname,
    search,
    manager,
    queue.isLoading,
    queue.data,
    navigate,
  ]);
}
