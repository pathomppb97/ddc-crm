import { bangkokToday } from "../../domain/bangkokDay";

type Row = Record<string, unknown>;

export function matchesPart(part: Row, query: string) {
  const normalize = (value: unknown) =>
    String(value ?? "")
      .toLowerCase()
      .replace(/\s+/g, "");
  const keyword = normalize(query);
  return (
    !keyword ||
    [
      part.part_number,
      part.name,
      part.name_en,
      part.material,
      part.description,
    ].some((field) => normalize(field).includes(keyword))
  );
}

export function demandByUnit(lines: Row[], products: Row[]) {
  const defaults = new Map(
    products.map((product) => [String(product.id), product.uom]),
  );
  const demand = new Map<string, Map<string, number>>();
  for (const line of lines) {
    const qty = Number(line.quantity);
    if (line.product_id == null || !Number.isFinite(qty) || qty <= 0) continue;
    const id = String(line.product_id);
    const unit =
      String(line.uom ?? "").trim() || String(defaults.get(id) ?? "").trim();
    const counts = demand.get(id) ?? new Map<string, number>();
    counts.set(unit, (counts.get(unit) ?? 0) + qty);
    demand.set(id, counts);
  }
  return demand;
}

// Date-only values are calendar days in Bangkok, independent of the browser zone.
export function calendarDays(month: string) {
  const first = new Date(month.slice(0, 7) + "-01T00:00:00Z");
  const offset = (first.getUTCDay() + 6) % 7;
  const start = shiftDate(first.toISOString().slice(0, 10), -offset);
  return Array.from({ length: 42 }, (_, index) => shiftDate(start, index));
}

export function shiftDate(day: string, delta: number) {
  const date = new Date(day + "T00:00:00Z");
  date.setUTCDate(date.getUTCDate() + delta);
  return date.toISOString().slice(0, 10);
}

export function shiftMonth(day: string, delta: number) {
  const date = new Date(day.slice(0, 7) + "-01T00:00:00Z");
  date.setUTCMonth(date.getUTCMonth() + delta);
  return date.toISOString().slice(0, 10);
}

export function startOfDay(day: string) {
  return new Date(day + "T00:00:00+07:00").toISOString();
}

export function activityDay(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.valueOf()) ? "" : bangkokToday(date);
}
