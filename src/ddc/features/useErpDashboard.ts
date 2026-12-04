import { useCallback, useEffect, useRef, useState } from "react";
import { erpRequest, ErpRequestError } from "./erpReadClient";

export const erpDomains = ["products", "customers", "stock"] as const;
export type ErpDomain = (typeof erpDomains)[number];
type ErpPage = {
  rows: Record<string, string | number | null>[];
  columns: { key: string; label: string }[];
  nextCursor: string | null;
  readAt?: string;
};
type Snapshot = ErpPage & { receivedAt: string };
type Dataset = {
  data: Snapshot | null;
  detail: Snapshot | null;
  loading: boolean;
  issue: "denied" | "setup" | "unavailable" | "stale" | null;
  remedy: "crmRole" | "erpRole" | "credential" | null;
  code: string;
  message: string;
};
const empty = (): Dataset => ({
  data: null,
  detail: null,
  loading: false,
  issue: null,
  remedy: null,
  code: "",
  message: "",
});
const emptyDashboard = (): Record<ErpDomain, Dataset> => ({
  products: empty(),
  customers: empty(),
  stock: empty(),
});

export function useErpDashboard(onUnauthorized: (message: string) => void) {
  const [datasets, setDatasets] = useState(emptyDashboard);
  const current = useRef(datasets);
  const requests = useRef(new Map<ErpDomain, AbortController>());
  const authorized = useRef(true);

  const update = useCallback((domain: ErpDomain, change: Partial<Dataset>) => {
    const state = current.current;
    current.current = { ...state, [domain]: { ...state[domain], ...change } };
    setDatasets(current.current);
  }, []);

  const stop = useCallback(() => {
    for (const request of requests.current.values()) request.abort();
    requests.current.clear();
  }, []);

  const load = useCallback(
    async (domain: ErpDomain, more = false) => {
      if (
        !authorized.current ||
        document.visibilityState !== "visible" ||
        requests.current.has(domain)
      )
        return;
      const dataset = current.current[domain];
      const previous = dataset.detail ?? dataset.data;
      if (more && !previous?.nextCursor) return;
      const controller = new AbortController();
      requests.current.set(domain, controller);
      update(domain, { loading: true });
      try {
        const params = new URLSearchParams({ domain });
        if (more && previous?.nextCursor)
          params.set("after", previous.nextCursor);
        const page = await erpRequest<ErpPage>(`read?${params}`, {
          signal: controller.signal,
        });
        if (controller.signal.aborted) return;
        const receivedAt =
          page.readAt && Number.isFinite(Date.parse(page.readAt))
            ? page.readAt
            : new Date().toISOString();
        const snapshot = { ...page, receivedAt };
        update(domain, {
          ...(more && previous
            ? { detail: { ...snapshot, rows: previous.rows.concat(page.rows) } }
            : { data: snapshot }),
          loading: false,
          issue: null,
          remedy: null,
          code: "",
          message: "",
        });
      } catch (failure) {
        if (controller.signal.aborted) return;
        const status =
          failure instanceof ErpRequestError ? failure.status : undefined;
        const code =
          failure instanceof ErpRequestError ? (failure.code ?? "") : "";
        const message =
          failure instanceof Error ? failure.message : "ERP request failed.";
        if (status === 401) {
          authorized.current = false;
          stop();
          current.current = emptyDashboard();
          setDatasets(current.current);
          onUnauthorized(message);
          return;
        }
        const setup =
          failure instanceof ErpRequestError && failure.serviceSetupFailed;
        const transient =
          !setup &&
          (status === undefined ||
            status === 408 ||
            status === 429 ||
            status >= 500);
        update(domain, {
          loading: false,
          ...(transient ? {} : { data: null, detail: null }),
          issue: setup
            ? "setup"
            : status === 403
              ? "denied"
              : transient && previous
                ? "stale"
                : "unavailable",
          remedy: setup
            ? "credential"
            : status === 403 && code === "crm_erp_read_denied"
              ? "crmRole"
              : status === 403 && code.startsWith("erp_")
                ? "erpRole"
                : null,
          code,
          message,
        });
      } finally {
        if (requests.current.get(domain) === controller)
          requests.current.delete(domain);
      }
    },
    [onUnauthorized, stop, update],
  );

  const refresh = useCallback(
    (automatic = false) => {
      for (const domain of erpDomains) {
        const issue = current.current[domain].issue;
        if (automatic && (issue === "denied" || issue === "setup")) continue;
        void load(domain);
      }
    },
    [load],
  );

  useEffect(() => {
    let timer: number | undefined;
    function visibilityChanged() {
      window.clearInterval(timer);
      if (document.visibilityState === "visible") {
        refresh(true);
        timer = window.setInterval(() => refresh(true), 60_000);
      } else {
        stop();
        for (const domain of erpDomains) {
          if (current.current[domain].loading)
            update(domain, { loading: false });
        }
      }
    }
    visibilityChanged();
    document.addEventListener("visibilitychange", visibilityChanged);
    return () => {
      document.removeEventListener("visibilitychange", visibilityChanged);
      window.clearInterval(timer);
      stop();
    };
  }, [refresh, stop, update]);
  return {
    datasets,
    load,
    refresh,
    showFirstPage: (domain: ErpDomain) => update(domain, { detail: null }),
  };
}
