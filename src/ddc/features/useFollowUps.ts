import { useState, useEffect } from "react";
import { useGetList, type RaRecord } from "ra-core";
import { bangkokToday } from "../domain/bangkokDay";
import type { FollowUp } from "./followUpAssignment";

export function useBangkokDate() {
  const [today, setToday] = useState(() => bangkokToday());
  useEffect(() => {
    const sync = () => setToday(bangkokToday());
    const tick = setInterval(sync, 15000);
    window.addEventListener("focus", sync);
    return () => {
      clearInterval(tick);
      window.removeEventListener("focus", sync);
    };
  }, []);
  return today;
}

export function useRows<T extends RaRecord = RaRecord>(
  resource: string,
  enabled = true,
  field = "id",
) {
  return useGetList<T>(
    resource,
    {
      pagination: { page: 1, perPage: Number.MAX_SAFE_INTEGER },
      sort: { field, order: "ASC" },
    },
    { enabled, staleTime: 15000 },
  );
}
export function useOpenTasks(enabled = true) {
  return useGetList<FollowUp>(
    "action_items",
    {
      filter: { "status@in": "(open,in_progress)" },
      pagination: { page: 1, perPage: Number.MAX_SAFE_INTEGER },
      sort: { field: "due_date", order: "ASC" },
    },
    { enabled, refetchInterval: 60000 },
  );
}
