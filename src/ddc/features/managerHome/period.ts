export type Period = "month" | "quarter" | "year";

/** Date window (YYYY-MM-DD) for a period preset ending today. */
export function periodRange(period: Period, day: string) {
  const year = day.slice(0, 4);
  const month = Number(day.slice(5, 7));
  if (period === "year") return { from: `${year}-01-01`, to: day };
  const start =
    period === "month" ? month : Math.floor((month - 1) / 3) * 3 + 1;
  return { from: `${year}-${String(start).padStart(2, "0")}-01`, to: day };
}

export function activePeriod(from: string, to: string, day: string) {
  if (to !== day) return null;
  return (
    (["month", "quarter", "year"] as const).find(
      (p) => periodRange(p, day).from === from,
    ) ?? null
  );
}
