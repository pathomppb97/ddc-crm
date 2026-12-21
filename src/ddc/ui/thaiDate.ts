/**
 * Thai-first date formatting shared by every DDC screen.
 * Dates render in Asia/Bangkok with the Buddhist year, e.g. "24 พ.ย. 2569".
 */
export type DateLocale = "th" | "en";

const TIME_ZONE = "Asia/Bangkok";

const dayFormat = (locale: DateLocale) =>
  new Intl.DateTimeFormat(locale === "th" ? "th-TH-u-ca-buddhist" : "en-GB", {
    timeZone: TIME_ZONE,
    day: "numeric",
    month: "short",
    year: "numeric",
  });

const timeFormat = (locale: DateLocale) =>
  new Intl.DateTimeFormat(locale === "th" ? "th-TH-u-ca-buddhist" : "en-GB", {
    timeZone: TIME_ZONE,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });

/** Parses ISO dates; a bare YYYY-MM-DD is read as a Bangkok calendar day. */
export function parseDate(
  value: string | number | Date | null | undefined,
): Date | null {
  if (value == null || value === "") return null;
  const date =
    value instanceof Date
      ? value
      : typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)
        ? new Date(`${value}T00:00:00+07:00`)
        : new Date(value);
  return Number.isFinite(date.valueOf()) ? date : null;
}

/** "24 พ.ย. 2569" (th) or "24 Nov 2026" (en); "" when the value is empty or invalid. */
export function formatThaiDate(
  value: string | number | Date | null | undefined,
  locale: DateLocale = "th",
): string {
  const date = parseDate(value);
  return date ? dayFormat(locale).format(date) : "";
}

/** "24 พ.ย. 2569 10:19 น." (th) or "24 Nov 2026 10:19" (en). */
export function formatThaiDateTime(
  value: string | number | Date | null | undefined,
  locale: DateLocale = "th",
): string {
  const date = parseDate(value);
  if (!date) return "";
  const time = timeFormat(locale).format(date);
  return `${dayFormat(locale).format(date)} ${time}${locale === "th" ? " น." : ""}`;
}

/** Freshness line shown under page titles: when the data was read and from where. */
export function freshnessText(
  at: string | number | Date | null | undefined,
  source: string,
  locale: DateLocale = "th",
): string {
  const when = formatThaiDateTime(at, locale);
  if (locale === "th")
    return `ข้อมูล ณ ${when || "ยังไม่ทราบเวลา"} · แหล่ง ${source}`;
  return `Data as of ${when || "unknown time"} · Source ${source}`;
}

export interface DateRange {
  from?: string;
  to?: string;
}

/** Short label of a date range for filter buttons. */
export function dateRangeText(range: DateRange, locale: DateLocale = "th") {
  const from = formatThaiDate(range.from, locale);
  const to = formatThaiDate(range.to, locale);
  if (from && to) return `${from} – ${to}`;
  if (from) return locale === "th" ? `ตั้งแต่ ${from}` : `From ${from}`;
  if (to) return locale === "th" ? `ถึง ${to}` : `Until ${to}`;
  return locale === "th" ? "ทุกช่วงวันที่" : "Any date";
}

/**
 * Filter bounds for a Bangkok calendar range. Date-only columns compare as
 * YYYY-MM-DD strings; timestamp columns need the UTC instants of the day edges.
 */
export function dateRangeBounds(
  range: DateRange,
  kind: "date" | "datetime",
): { gte?: string; lte?: string } {
  const valid = (v?: string) => (v && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : "");
  const from = valid(range.from);
  const to = valid(range.to);
  if (kind === "date")
    return { ...(from && { gte: from }), ...(to && { lte: to }) };
  return {
    ...(from && { gte: new Date(`${from}T00:00:00+07:00`).toISOString() }),
    ...(to && { lte: new Date(`${to}T23:59:59.999+07:00`).toISOString() }),
  };
}

/** Reads a stored bound back as the YYYY-MM-DD Bangkok day it was made from. */
export function boundToDay(value: unknown): string | undefined {
  if (typeof value !== "string" || !value) return undefined;
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  const date = parseDate(value);
  if (!date) return undefined;
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}
