import { crmFetch } from "@/ddc/providers/viewAs";
import { useQuery } from "@tanstack/react-query";
import { remoteWorkspaceEnabled } from "./remoteWorkspace";

export function useFulfillmentAccess() {
  const { data } = useQuery({
    queryKey: ["ddc", "fulfillment-navigation"],
    enabled: remoteWorkspaceEnabled,
    queryFn: async () => {
      const response = await crmFetch("/api/crm/fulfillment", {
        method: "HEAD",
      });
      if (response.status === 401 || response.status === 403) return false;
      if (!response.ok) throw new Error("Order access check failed");
      return true;
    },
    staleTime: 60_000,
  });
  return remoteWorkspaceEnabled && data === true;
}
