/**
 * Forecast vs Actual aggregation over SO request lines.
 *
 * Pure and dependency free so the Worker and the browser share it. A line is
 * one forecast inside an SO request (crm_so_requests.body.lines). When a
 * forecast was returned and submitted again, only its latest request counts.
 */

export const FA_GROUPS = ["item", "customer", "seller", "month"] as const;
export type FaGroup = (typeof FA_GROUPS)[number];
export type FaStatus = "issued" | "pending" | "returned";

export type FaLine = {
  requestId: string;
  lineNo: number;
  forecastId: string | null;
  status: FaStatus;
  createdAt: string;
  receiptDate: string;
  item: string;
  description: string;
  unit: string;
  companyId: string;
  customer: string;
  sellerId: number | null;
  seller: string;
  /** Forecast quantity from Sales; null when the source record lacks it. */
  forecast: number | null;
  /** Customer-confirmed quantity recorded by Sales Admin. */
  actual: number;
  reason: string;
  environment: "test" | "production";
  demo: boolean;
};

export type FaSummary = {
  requests: number;
  lines: number;
  /** Forecast and Actual sums exclude returned lines (not accepted yet). */
  forecast: number;
  actual: number;
  /** Actual / Forecast over non-returned lines; null when Forecast is 0. */
  hitRate: number | null;
  zeroCount: number;
  issued: number;
  pending: number;
  returned: number;
};

export type FaGroupRow = FaSummary & {
  key: string;
  label: string;
  detail: string;
  /** Unit when every line in the group shares one; "" when mixed. */
  unit: string;
};

export type FaZero = {
  requestId: string;
  item: string;
  description: string;
  customer: string;
  seller: string;
  receiptDate: string;
  reason: string;
  status: FaStatus;
};

export type FaReport = {
  group: FaGroup;
  scope: "all" | "own";
  generatedAt: string;
  source: "crm_so_requests";
  filters: { company: string | null; from: string | null; to: string | null };
  totals: FaSummary;
  groups: FaGroupRow[];
  zeroActual: FaZero[];
  environments: { test: number; production: number };
  demoIncluded: boolean;
};

export const ZERO_LIST_LIMIT = 50;

/** Maps a stored crm_so_requests.status to the report split; null skips it. */
export function requestStatus(status: string): FaStatus | null {
  if (status === "issued") return "issued";
  if (status === "rejected") return "returned";
  if (status === "pending" || status === "sending" || status === "verify")
    return "pending";
  return null;
}

const newer = (a: FaLine, b: FaLine) =>
  a.createdAt > b.createdAt ||
  (a.createdAt === b.createdAt && a.requestId > b.requestId);

/** Keeps only the latest request line for each forecast id. */
export function latestPerForecast(lines: FaLine[]): FaLine[] {
  const byForecast = new Map<string, FaLine>();
  const loose: FaLine[] = [];
  for (const line of lines) {
    if (!line.forecastId) {
      loose.push(line);
      continue;
    }
    const seen = byForecast.get(line.forecastId);
    if (!seen || newer(line, seen)) byForecast.set(line.forecastId, line);
  }
  return [...byForecast.values(), ...loose];
}

const round = (value: number) => Math.round(value * 1000) / 1000;

export function summarize(lines: FaLine[]): FaSummary {
  const summary: FaSummary = {
    requests: new Set(lines.map((l) => l.requestId)).size,
    lines: lines.length,
    forecast: 0,
    actual: 0,
    hitRate: null,
    zeroCount: 0,
    issued: 0,
    pending: 0,
    returned: 0,
  };
  for (const line of lines) {
    summary[line.status] += 1;
    if (line.actual === 0) summary.zeroCount += 1;
    if (line.status === "returned") continue;
    summary.forecast += line.forecast ?? 0;
    summary.actual += line.actual;
  }
  summary.forecast = round(summary.forecast);
  summary.actual = round(summary.actual);
  summary.hitRate =
    summary.forecast > 0
      ? Math.round((summary.actual / summary.forecast) * 10000) / 10000
      : null;
  return summary;
}

function keyOf(line: FaLine, group: FaGroup) {
  switch (group) {
    case "item":
      return {
        key: line.item || "-",
        label: line.item || "-",
        detail: line.description,
      };
    case "customer":
      return {
        key: line.companyId || line.customer || "-",
        label: line.customer || line.companyId || "-",
        detail: line.companyId,
      };
    case "seller":
      return {
        key:
          line.sellerId === null ? line.seller || "-" : String(line.sellerId),
        label: line.seller || "-",
        detail: "",
      };
    case "month": {
      const month = /^\d{4}-\d{2}/.test(line.receiptDate)
        ? line.receiptDate.slice(0, 7)
        : "-";
      return { key: month, label: month, detail: "" };
    }
  }
}

export function groupLines(lines: FaLine[], group: FaGroup): FaGroupRow[] {
  const buckets = new Map<
    string,
    { label: string; detail: string; lines: FaLine[] }
  >();
  for (const line of lines) {
    const { key, label, detail } = keyOf(line, group);
    const bucket = buckets.get(key);
    if (bucket) bucket.lines.push(line);
    else buckets.set(key, { label, detail, lines: [line] });
  }
  const rows = [...buckets].map(([key, bucket]) => {
    const units = new Set(bucket.lines.map((l) => l.unit));
    return {
      key,
      label: bucket.label,
      detail: bucket.detail,
      unit: units.size === 1 ? [...units][0] : "",
      ...summarize(bucket.lines),
    };
  });
  return group === "month"
    ? rows.sort((a, b) => b.key.localeCompare(a.key))
    : rows.sort(
        (a, b) => b.forecast - a.forecast || a.label.localeCompare(b.label),
      );
}

export type FaOptions = {
  group: FaGroup;
  scope: "all" | "own";
  company?: string | null;
  from?: string | null;
  to?: string | null;
  generatedAt: string;
};

/** Dedupes per forecast, applies filters, then totals and groups the lines. */
export function buildReport(lines: FaLine[], options: FaOptions): FaReport {
  const company = options.company || null;
  const from = options.from || null;
  const to = options.to || null;
  const kept = latestPerForecast(lines).filter(
    (l) =>
      (!company || l.companyId === company) &&
      (!from || l.receiptDate >= from) &&
      (!to || l.receiptDate <= to),
  );
  const zeroActual = kept
    .filter((l) => l.actual === 0)
    .sort((a, b) => b.receiptDate.localeCompare(a.receiptDate))
    .slice(0, ZERO_LIST_LIMIT)
    .map((l) => ({
      requestId: l.requestId,
      item: l.item,
      description: l.description,
      customer: l.customer,
      seller: l.seller,
      receiptDate: l.receiptDate,
      reason: l.reason,
      status: l.status,
    }));
  return {
    group: options.group,
    scope: options.scope,
    generatedAt: options.generatedAt,
    source: "crm_so_requests",
    filters: { company, from, to },
    totals: summarize(kept),
    groups: groupLines(kept, options.group),
    zeroActual,
    environments: {
      test: kept.filter((l) => l.environment === "test").length,
      production: kept.filter((l) => l.environment === "production").length,
    },
    demoIncluded: kept.some((l) => l.demo),
  };
}
