import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { useGetIdentity, useGetList } from "ra-core";
import type { Plan } from "../../../domain/fulfillment";
import { fulfillmentRequest } from "../../fulfillment/client";
import { buildGroups } from "../../fulfillment/requests/groups";
import type { Queue } from "../../fulfillment/requests/types";
import { companyGroups, type ErpOrder } from "./c360Model";

/** This company's SO request groups (read-only; same endpoints as the requests screen). */
export function useCompanyRequests(
  companyId: string | number,
  enabled: boolean,
) {
  const { identity } = useGetIdentity();
  const actor = identity?.id;
  const forecasts = useQuery({
    queryKey: ["forecasts", actor],
    queryFn: ({ signal }) =>
      fulfillmentRequest<{ plans: Plan[] }>("/forecasts", { signal }),
    enabled: enabled && actor != null,
    retry: false,
  });
  const requests = useQuery({
    queryKey: ["so-requests", actor],
    queryFn: ({ signal }) =>
      fulfillmentRequest<Queue>("/so-requests", { signal }),
    enabled: enabled && actor != null,
    retry: false,
  });
  const groups = useMemo(
    () =>
      companyGroups(
        buildGroups(forecasts.data?.plans ?? [], requests.data?.requests ?? []),
        companyId,
      ),
    [forecasts.data, requests.data, companyId],
  );
  return {
    groups,
    isLoading: forecasts.isLoading || requests.isLoading,
    isError: forecasts.isError || requests.isError,
    retry: () => {
      void forecasts.refetch();
      void requests.refetch();
    },
  };
}

/** D365 sales orders mirrored for this customer's account (first page). */
export function useCompanyErpOrders(
  account: string | null | undefined,
  enabled: boolean,
) {
  const { identity } = useGetIdentity();
  const q = (account ?? "").trim();
  return useQuery({
    queryKey: ["erp-orders", identity?.id, q, 0],
    queryFn: ({ signal }) =>
      fulfillmentRequest<{ rows: ErpOrder[]; more: boolean }>(
        "/erp-orders?" + new URLSearchParams({ q, offset: "0" }),
        { signal },
      ),
    enabled: enabled && q !== "" && identity != null,
    retry: false,
  });
}

export type Row = Record<string, any> & { id: string | number };

/** Imported Excel rows of one company for a read-only resource. */
export function useCompanyRows(resource: string, companyId: string | number) {
  return (
    useGetList<Row>(resource, {
      filter: { company_id: companyId },
      pagination: { page: 1, perPage: 200 },
      sort: { field: "id", order: "ASC" },
    }).data ?? []
  );
}
