import { useMemo } from "react";
import { ERP_READ_ENABLED } from "../../../featureFlags";
import { erpRequest, ErpRequestError } from "../../erpReadClient";
import { useQuery, useInfiniteQuery } from "@tanstack/react-query";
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

type Page = {
  rows: ErpOrder[];
  more: boolean;
  readAt?: string;
  lastRun?: string;
  sync?: { since?: string };
};
export function useCompanyErpOrders(
  companyId: string | number,
  account: string | null | undefined,
  enabled: boolean,
) {
  const { identity } = useGetIdentity();
  const q = (account ?? "").trim();
  const active = enabled && !!q && identity != null;
  const live = useInfiniteQuery({
    queryKey: ["customer-orders", identity?.id, companyId, q],
    initialPageParam: 0,
    queryFn: ({ signal, pageParam }) =>
      erpRequest<Page>(
        `bridge?${new URLSearchParams({ domain: "customer-orders", companyId: String(companyId), ref: q, offset: String(pageParam) })}`,
        { signal },
      ),
    getNextPageParam: (last, _, offset) =>
      last.more ? offset + last.rows.length : undefined,
    enabled: active && ERP_READ_ENABLED,
    staleTime: 0,
    gcTime: 0,
    retry: false,
    refetchOnWindowFocus: false,
    meta: { persist: false },
  });
  const unassigned =
    live.error instanceof ErpRequestError &&
    live.error.code === "customer_not_assigned";
  const fallback =
    !ERP_READ_ENABLED || (live.isError && !live.data && !unassigned);
  const recent = useInfiniteQuery({
    queryKey: ["customer-orders-recent", identity?.id, companyId, q],
    initialPageParam: 0,
    queryFn: ({ signal, pageParam }) =>
      fulfillmentRequest<Page>(
        "/erp-orders?" +
          new URLSearchParams({
            q,
            companyId: String(companyId),
            offset: String(pageParam),
          }),
        { signal },
      ),
    getNextPageParam: (last, _, offset) =>
      last.more ? offset + last.rows.length : undefined,
    enabled: active && fallback,
    staleTime: 0,
    gcTime: 0,
    retry: false,
    refetchOnWindowFocus: false,
    meta: { persist: false },
  });
  const source = fallback ? recent : live;
  const pages = unassigned ? undefined : source.data?.pages;
  const rows = [
    ...new Map(
      pages?.flatMap((page) => page.rows).map((row) => [row.so, row]),
    ).values(),
  ];
  return {
    rows,
    fallback,
    unassigned,
    denied: live.error instanceof ErpRequestError && live.error.status === 403,
    page: pages?.[0],
    isPending: source.isPending,
    error: source.isError,
    more: source.hasNextPage,
    busy: live.isFetching || recent.isFetching,
    next: () => void source.fetchNextPage(),
    refresh: () => {
      if (ERP_READ_ENABLED) void live.refetch();
      if (fallback) void recent.refetch();
    },
  };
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
