import type { Queue } from "./fulfillment/ForecastPanel";
export function planStage(id: string, q: Queue) {
  const latest = q.requests.find((r) => r.forecast_id === id);
  if (!latest || latest.status === "rejected") return "confirm";
  return latest.status === "pending"
    ? "pending"
    : latest.status === "issued"
      ? "issued"
      : "verify";
}
