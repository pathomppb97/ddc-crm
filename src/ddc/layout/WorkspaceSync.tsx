import { useContext, useEffect, useRef, useState } from "react";
import { DataProviderContext, useRefresh } from "ra-core";
import { useLocation } from "react-router";
import {
  CloudAlert,
  CloudCheck,
  CloudDownload,
  CloudOff,
  RefreshCw,
} from "lucide-react";
import { useDdcLocale } from "../ui/labels";

const eventName = "ddc:workspace-check";
const interval = 30_000;
type Status = "current" | "pending" | "checking" | "offline" | "error";
type SyncProvider = {
  refreshWorkspace?: (
    force?: boolean,
    defer?: boolean,
  ) => Promise<"current" | "updated" | "pending">;
};

function requestWorkspaceSync() {
  window.dispatchEvent(new Event(eventName));
}

function editing() {
  return Boolean(
    document.querySelector(
      '#main-content form, [role="dialog"] form, #main-content [contenteditable="true"], #main-content textarea:focus, #main-content input:focus',
    ),
  );
}

export function WorkspaceSync() {
  const th = useDdcLocale() === "th";
  // Read the provider itself. React Admin's wrapper also synthesizes methods
  // that are absent from the underlying provider.
  const provider = useContext(DataProviderContext) as SyncProvider | null;
  const refresh = useRefresh();
  const { pathname } = useLocation();
  const visitDraft = pathname === "/field-visit";
  const [status, setStatus] = useState<Status>(() =>
    navigator.onLine ? "current" : "offline",
  );
  const deferred = useRef(false);

  useEffect(() => {
    if (typeof provider?.refreshWorkspace !== "function") return;
    const sync = provider.refreshWorkspace;
    let active = true;
    let running = false;
    let manualQueued = false;

    async function check(force = false) {
      if (!active || (!force && document.hidden)) return;
      if (!navigator.onLine) {
        setStatus("offline");
        return;
      }
      if (running) {
        manualQueued ||= force;
        return;
      }
      running = true;
      if (force) setStatus("checking");
      try {
        const result = await sync(force, !force && (visitDraft || editing()));
        if (!active) return;
        if (result === "updated" || (force && result === "current")) refresh();
        deferred.current = result === "pending";
        setStatus(
          !navigator.onLine
            ? "offline"
            : deferred.current
              ? "pending"
              : "current",
        );
      } catch {
        if (active) setStatus(navigator.onLine ? "error" : "offline");
      } finally {
        running = false;
        if (active && manualQueued) {
          manualQueued = false;
          void check(true);
        }
      }
    }

    const manual = () => void check(true);
    const background = () => void check();
    const offline = () => setStatus("offline");
    const timer = window.setInterval(background, interval);
    window.addEventListener(eventName, manual);
    window.addEventListener("focus", background);
    window.addEventListener("online", background);
    window.addEventListener("offline", offline);
    document.addEventListener("visibilitychange", background);
    if (deferred.current && !visitDraft && !editing()) background();
    return () => {
      active = false;
      window.clearInterval(timer);
      window.removeEventListener(eventName, manual);
      window.removeEventListener("focus", background);
      window.removeEventListener("online", background);
      window.removeEventListener("offline", offline);
      document.removeEventListener("visibilitychange", background);
    };
  }, [provider, refresh, visitDraft]);

  const indicators = {
    current: [
      CloudCheck,
      th ? "ซิงก์แล้ว" : "Up to date",
      "",
      "text-emerald-700 dark:text-emerald-300",
    ],
    checking: [
      RefreshCw,
      th ? "กำลังซิงก์" : "Syncing",
      "",
      "text-muted-foreground",
    ],
    pending: [
      CloudDownload,
      th ? "มีข้อมูลใหม่" : "Updates ready",
      th ? "รอซิงก์" : "Update",
      "text-amber-800 dark:text-amber-300",
    ],
    offline: [
      CloudOff,
      th ? "ออฟไลน์" : "Offline",
      th ? "ออฟไลน์" : "Offline",
      "text-muted-foreground",
    ],
    error: [
      CloudAlert,
      th ? "ซิงก์ไม่สำเร็จ" : "Sync failed",
      th ? "ลองใหม่" : "Retry",
      "text-red-700 dark:text-red-300",
    ],
  } as const satisfies Record<
    Status,
    readonly [typeof CloudCheck, string, string, string]
  >;
  const [Icon, label, compact, color] = indicators[status];
  const action = th ? "ซิงก์ข้อมูลทีม" : "Sync team data";
  const tooltip =
    status === "pending"
      ? th
        ? "มีข้อมูลใหม่ บันทึกงานที่แก้ไขก่อนกดซิงก์"
        : "Updates ready. Save your changes before syncing."
      : action + " · " + label;
  return (
    <button
      type="button"
      data-workspace-sync={status}
      className="flex min-h-10 min-w-10 shrink-0 cursor-pointer items-center justify-center rounded-lg hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none xl:px-2"
      onClick={requestWorkspaceSync}
      aria-label={action + " · " + label}
      aria-busy={status === "checking"}
      title={tooltip}
    >
      <span
        className={
          "flex flex-col items-center justify-center xl:flex-row xl:gap-1.5 " +
          color
        }
      >
        <Icon
          aria-hidden="true"
          className={
            status === "checking" ? "size-5 motion-safe:animate-spin" : "size-5"
          }
        />
        <span
          role="status"
          className="sr-only text-sm font-medium xl:not-sr-only"
        >
          {label}
        </span>
        {compact && (
          <span
            aria-hidden="true"
            className="text-[11px] leading-tight font-medium xl:hidden"
          >
            {compact}
          </span>
        )}
      </span>
    </button>
  );
}
