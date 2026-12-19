import { useCallback } from "react";
import { useSearchParams } from "react-router";
import type { DateRange } from "./thaiDate";

export interface UrlFilters {
  q: string;
  status: string | null;
  range: DateRange;
}

const DAY = /^\d{4}-\d{2}-\d{2}$/;

/** Reads FilterBar state from URL search params (?q=&status=&from=&to=). */
export function readUrlFilters(params: URLSearchParams): UrlFilters {
  const day = (key: string) => {
    const value = params.get(key);
    return value && DAY.test(value) ? value : undefined;
  };
  return {
    q: params.get("q") ?? "",
    status: params.get("status") || null,
    range: { from: day("from"), to: day("to") },
  };
}

/** Returns new params with the given FilterBar values; empty values are removed. */
export function writeUrlFilters(
  params: URLSearchParams,
  patch: Partial<UrlFilters>,
): URLSearchParams {
  const next = new URLSearchParams(params);
  const put = (key: string, value: string | null | undefined) => {
    if (value) next.set(key, value);
    else next.delete(key);
  };
  if ("q" in patch) put("q", patch.q?.trim());
  if ("status" in patch) put("status", patch.status);
  if ("range" in patch) {
    put("from", patch.range?.from);
    put("to", patch.range?.to);
  }
  // Any filter change returns the list to its first page.
  next.delete("p");
  return next;
}

/** FilterBar state synced with the URL so filters survive reloads and sharing. */
export function useUrlFilters() {
  const [params, setParams] = useSearchParams();
  const filters = readUrlFilters(params);
  const update = useCallback(
    (patch: Partial<UrlFilters>) =>
      setParams((current) => writeUrlFilters(current, patch), {
        replace: true,
      }),
    [setParams],
  );
  return { filters, update };
}
