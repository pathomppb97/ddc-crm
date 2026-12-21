import { useMemo } from "react";
import { remoteWorkspaceEnabled } from "../../../providers/remoteWorkspace";
import {
  useDashboardHistory,
  type DashboardHistoryPayload,
  type DashboardHistoryRow,
} from "../../../providers/useDashboardHistory";
import { dateText, useText } from "../../fulfillment/presentation";

export type CustomerBill = {
  rows: DashboardHistoryRow[];
  cents: number;
  shared: boolean;
};

// The Worker owns account authorization. Never infer links from names or legacy codes.
function byCustomer(payload: DashboardHistoryPayload | null | undefined) {
  const byId = new Map<string, CustomerBill>();
  if (!payload?.access.invoices || payload.billing?.status !== "live")
    return byId;
  const { linkedCompanyIds, sharedCompanyIds } = payload.billing;
  const shared = new Set(sharedCompanyIds);
  const blank = (id: string): CustomerBill => ({
    rows: [],
    cents: 0,
    shared: shared.has(id),
  });
  for (const id of linkedCompanyIds ?? []) byId.set(id, blank(id));
  for (const row of payload.rows) {
    if (row.kind === "open_order") continue;
    if (row.sourceId !== "D365" || !Number.isFinite(row.valueExVat))
      return null;
    // A single account may have several eligible CRM records. Count its line once per record.
    for (const id of new Set([
      row.linkedCompanyId,
      ...(row.linkedCompanyIds ?? []),
    ])) {
      if (!id || (linkedCompanyIds && !byId.has(id))) continue;
      const bill = byId.get(id) ?? blank(id);
      bill.rows.push(row);
      bill.cents += Math.round(row.valueExVat * 100);
      byId.set(id, bill);
    }
  }
  return byId;
}

export function useCustomerBilling(companyId?: string | number) {
  const t = useText();
  const query = useDashboardHistory(remoteWorkspaceEnabled);
  // React Query can retain the previous successful data when a later read fails.
  const data = query.isError ? undefined : query.data;
  const byId = useMemo(() => byCustomer(data), [data]);
  const bills = byId ?? new Map<string, CustomerBill>();
  const bill = companyId == null ? undefined : bills.get(String(companyId));
  const info = data?.billing;
  const state = !remoteWorkspaceEnabled
    ? "disabled"
    : query.isPending
      ? "loading"
      : query.isError || !byId || info?.status === "unavailable"
        ? "unavailable"
        : !data?.access.invoices
          ? "denied"
          : !info
            ? "unavailable"
            : info.status === "unlinked" || (companyId != null && !bill)
              ? "unlinked"
              : "live";
  const notice =
    state === "disabled"
      ? t("ยังไม่ได้เชื่อมต่อ D365", "D365 not connected")
      : state === "loading"
        ? t("กำลังอ่านยอดจาก D365…", "Reading D365 billing…")
        : state === "denied"
          ? t("ไม่มีสิทธิ์ดูยอดออกบิล", "Billing access unavailable")
          : state === "unlinked"
            ? t(
                "ไม่พบรหัส D365 ที่ผูกไว้ในสิทธิ์ของคุณ",
                "No linked D365 account within your access",
              )
            : state === "unavailable"
              ? t("อ่านยอดจาก D365 ไม่สำเร็จ", "D365 billing unavailable")
              : t("D365 · ทุกปี", "D365 · All years") +
                (info?.fetchedAt
                  ? t(" · อ่านเมื่อ ", " · Read ") +
                    dateText(info.fetchedAt, t, true)
                  : "");
  return {
    state,
    notice,
    bills,
    bill,
    busy: query.isFetching,
    refresh: () => void query.refetch(),
    canRefresh:
      state === "live" || state === "unavailable" || state === "unlinked",
  };
}
