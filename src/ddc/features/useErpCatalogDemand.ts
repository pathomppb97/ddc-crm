import { useEffect, useState } from "react";
import { ERP_READ_ENABLED } from "../featureFlags";
import { erpRequest, ErpRequestError } from "./erpReadClient";

export interface ErpItemDemand {
  itemNumber: string;
  backorder: string;
  units: string[];
  salesOrders: number;
  stock: string | null;
  fg?: string | null;
  available?: string | null;
  fgAvailable?: string | null;
  shortage: string | null;
  erpName: string | null;
  cancelled: boolean;
}

interface DemandResponse {
  snapshot?: boolean;
  sourceError?: string;
  readAt: string;
  rows: ErpItemDemand[];
}

export type ErpCatalogDemand =
  | { status: "disabled" }
  | { status: "loading" }
  | { status: "error"; message: string }
  | {
      status: "ready";
      snapshot?: boolean;
      sourceError?: string;
      readAt: string;
      byItem: Map<string, ErpItemDemand>;
    };

/** Exact order codes use inventory only; the catalog requests the full demand report. */
export function useErpCatalogDemand(
  enabled: boolean,
  codes?: string[],
): ErpCatalogDemand {
  const key = codes
    ? [...new Set(codes.filter(Boolean))].sort().join(",")
    : undefined;
  const active = ERP_READ_ENABLED && enabled;
  const [state, setState] = useState<ErpCatalogDemand>({
    status: active ? "loading" : "disabled",
  });
  useEffect(() => {
    if (!active) return;
    const controller = new AbortController();
    const load = async () => {
      if (key === undefined)
        return erpRequest<DemandResponse>("demand", {
          signal: controller.signal,
        });
      const items = key.split(",").filter(Boolean);
      const rows: ErpItemDemand[] = [];
      let readAt = "",
        sourceError: string | undefined;
      let snapshot = false;
      for (let i = 0; i < items.length; i += 40) {
        const result = await erpRequest<DemandResponse>(
          `inventory?items=${encodeURIComponent(items.slice(i, i + 40).join(","))}`,
          { signal: controller.signal },
        );
        rows.push(...result.rows);
        if (!readAt || result.readAt < readAt) readAt = result.readAt;
        if (result.snapshot) {
          snapshot = true;
          sourceError = result.sourceError;
        }
      }
      return { rows, readAt, snapshot, sourceError };
    };

    let timer: ReturnType<typeof setTimeout> | undefined;
    let running = false;
    const refresh = async () => {
      if (
        running ||
        controller.signal.aborted ||
        document.visibilityState === "hidden"
      )
        return;
      clearTimeout(timer);
      running = true;
      let delay = key === undefined ? 60000 : 30000;
      try {
        const payload = await load();
        if (controller.signal.aborted) return;
        if (payload.snapshot) delay = 120000;
        setState({
          status: "ready",
          readAt: payload.readAt,
          snapshot: payload.snapshot,
          sourceError: payload.sourceError,
          byItem: new Map(payload.rows.map((row) => [row.itemNumber, row])),
        });
      } catch (error) {
        if (controller.signal.aborted) return;
        delay = 120000;
        setState({
          status: "error",
          message:
            error instanceof ErpRequestError
              ? error.message
              : "ERP unavailable",
        });
      } finally {
        running = false;
        if (!controller.signal.aborted) timer = setTimeout(refresh, delay);
      }
    };
    const onVisible = () => {
      if (document.visibilityState === "visible") void refresh();
      else clearTimeout(timer);
    };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("online", onVisible);
    void refresh();
    return () => {
      controller.abort();
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("online", onVisible);
    };
  }, [active, key]);
  return active ? state : { status: "disabled" };
}
