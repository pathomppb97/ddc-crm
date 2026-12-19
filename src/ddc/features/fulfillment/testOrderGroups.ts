import type { TestOrder } from "./client";

export type TraceLine = {
  item: string;
  qty: number;
  unit: string;
  forecast?: number | null;
  forecastId?: string;
};
/** Trace evidence may carry every SO line; older rows hold a single line. */
export type TraceRow = TestOrder & { lines?: TraceLine[] };
export type TraceGroup = {
  so: string;
  head: TraceRow;
  lines: TraceLine[];
  forecast: number | null;
  actual: number;
};

const linesOf = (r: TraceRow): TraceLine[] =>
  r.lines?.length
    ? r.lines
    : [
        {
          item: r.item,
          qty: r.qty,
          unit: r.unit,
          forecast: r.forecast ?? r.sourceForecast ?? null,
          forecastId: r.forecastId ?? undefined,
        },
      ];

/** Groups ERP Test trace rows by SO number with Forecast vs Actual totals. */
export function groupTestOrders(rows: TraceRow[]): TraceGroup[] {
  const groups = new Map<string, TraceGroup>();
  for (const r of rows) {
    const g = groups.get(r.so) ?? {
      so: r.so,
      head: r,
      lines: [],
      forecast: null,
      actual: 0,
    };
    for (const l of linesOf(r)) {
      const dup = g.lines.some(
        (x) =>
          x.item === l.item &&
          x.qty === l.qty &&
          x.unit === l.unit &&
          x.forecastId === l.forecastId,
      );
      if (!dup) g.lines.push(l);
    }
    groups.set(r.so, g);
  }
  for (const g of groups.values()) {
    g.actual = g.lines.reduce((sum, l) => sum + l.qty, 0);
    const known = g.lines.filter((l) => l.forecast != null);
    g.forecast = known.length
      ? known.reduce((sum, l) => sum + Number(l.forecast), 0)
      : null;
  }
  return [...groups.values()];
}
