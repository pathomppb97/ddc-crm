import { useQuery } from "@tanstack/react-query";
import type { FaGroup, FaReport, FaStatus } from "@/ddc/domain/forecastActual";
import { fulfillmentRequest } from "../fulfillment/client";
import type { Translate } from "../fulfillment/presentation";

export type ForecastActualQuery = {
  group: FaGroup;
  companyId?: string | null;
  from?: string | null;
  to?: string | null;
};

export function forecastActualPath({
  group,
  companyId,
  from,
  to,
}: ForecastActualQuery) {
  const params = new URLSearchParams({ group });
  if (companyId) params.set("company", companyId);
  if (from) params.set("from", from);
  if (to) params.set("to", to);
  return "/forecast-actual?" + params.toString();
}

/** Reads the Forecast vs Actual report; refreshes every 60 s while visible. */
export function useForecastActual(query: ForecastActualQuery) {
  return useQuery({
    queryKey: [
      "ddc",
      "forecast-actual",
      query.group,
      query.companyId ?? null,
      query.from ?? null,
      query.to ?? null,
    ],
    queryFn: ({ signal }) =>
      fulfillmentRequest<FaReport>(forecastActualPath(query), { signal }),
    refetchInterval: 60_000,
    retry: false,
  });
}

export const qty = (value: number) =>
  value.toLocaleString("en-US", { maximumFractionDigits: 3 });

export const hitRateText = (value: number | null) =>
  value === null ? "—" : `${Math.round(value * 1000) / 10}%`;

/** "2026-12" -> "ธ.ค. 2569" (Buddhist year in Thai) / "Dec 2026". */
export function monthText(key: string, t: Translate) {
  if (!/^\d{4}-\d{2}$/.test(key)) return t("ไม่ระบุวันรับ", "No receipt date");
  return new Intl.DateTimeFormat(t("th-TH", "en-GB"), {
    timeZone: "Asia/Bangkok",
    year: "numeric",
    month: "short",
  }).format(new Date(key + "-15T00:00:00+07:00"));
}

export function groupText(group: FaGroup, t: Translate) {
  switch (group) {
    case "item":
      return t("สินค้า", "Item");
    case "customer":
      return t("ลูกค้า", "Customer");
    case "seller":
      return t("ผู้ขาย", "Seller");
    case "month":
      return t("เดือนวันรับที่ขอ", "Receipt month");
  }
}

export function statusText(status: FaStatus, t: Translate) {
  switch (status) {
    case "issued":
      return t("ออก SO แล้ว", "SO issued");
    case "pending":
      return t("อยู่ระหว่างดำเนินการ", "In progress");
    case "returned":
      return t("ส่งกลับแก้ไข", "Returned");
  }
}
