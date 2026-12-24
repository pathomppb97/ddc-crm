import { isAgricultureItem } from "../src/ddc/domain/agricultureScope.ts";
import {
  batches,
  check,
  code,
  getAll,
  liveStatus,
  numeric,
  readLive,
  recId,
  scopeAccounts,
  text,
  type BillingCustomer,
  type BillingToken,
} from "./billing.ts";
import type { Entity } from "./erpOData.ts";
import { bangkokToday } from "../src/ddc/domain/bangkokDay.ts";
import type { SalesEvidenceRow } from "../src/ddc/domain/salesEvidence.ts";
import type { DashboardOpenOrders } from "../src/ddc/domain/dashboardSalesTrend.ts";

const ACCOUNTS_PER_READ = 25;
const lineFields =
  "SysDataAreaId SourceKey SalesId LineNum CustAccount ItemId Name SalesQty RemainSalesPhysical SalesUnit LineAmount CurrencyCode ShippingDateRequested".split(
    " ",
  );

function project(
  row: Entity,
  accounts: Map<string, BillingCustomer[]>,
): SalesEvidenceRow[] {
  const remaining = numeric(row.RemainSalesPhysical);
  // Returns and fully shipped lines leave nothing to deliver.
  if (remaining <= 0 || !isAgricultureItem(text(row.Name))) return [];
  const account = code(row.CustAccount);
  const companies = accounts.get(account);
  const orderNo = text(row.SalesId);
  const date = text(row.ShippingDateRequested).slice(0, 10);
  const ordered = numeric(row.SalesQty);
  const amount = numeric(row.LineAmount);
  check(
    companies &&
      orderNo &&
      ordered > 0 &&
      /^\d{4}-\d\d-\d\d$/.test(date) &&
      Number.isFinite(Date.parse(date)),
  );
  const priced = amount > 0 && text(row.CurrencyCode) === "THB";
  const part = text(row.ItemId);
  return [
    {
      id: "d365-so-line-" + recId(row.SourceKey),
      kind: "open_order",
      companyId: companies[0].id,
      customerCode: account,
      customerName: companies[0].name || account,
      ...(companies.length > 1
        ? { linkedCompanyIds: companies.map((c) => c.id) }
        : {}),
      productId: part,
      partNumber: part,
      itemName: text(row.Name),
      orderNo,
      documentNo: orderNo,
      date,
      period: date.slice(0, 7),
      unit: text(row.SalesUnit),
      quantity: ordered,
      openQty: remaining,
      valueExVat: priced
        ? Math.round((amount / ordered) * remaining * 100) / 100
        : 0,
      valuation: priced ? "order_price" : "unpriced",
      priceBasis: "D365 / " + text(row.CurrencyCode),
      sourceId: "D365",
      sourceFile: "SalesLineCDREntities",
      sourceRow: numeric(row.LineNum),
      workbookRow: null,
      corroboratingBladesRow: null,
    },
  ];
}

/** Open sales order lines (DDC rule: RemainSalesPhysical on Backorder lines). */
export async function readOpenOrders(
  master: BillingCustomer[],
  owner: number | null,
  authorize: BillingToken | undefined,
  signal: AbortSignal,
): Promise<{
  openOrders: DashboardOpenOrders;
  rows: SalesEvidenceRow[];
  coverage: { from: string; to: string } | null;
}> {
  const today = bangkokToday();
  const missing = (status: "unavailable" | "unlinked") => ({
    openOrders: { status, fetchedAt: null, today },
    rows: [],
    coverage: null,
  });
  const scope = scopeAccounts(master, owner);
  if (!scope) return missing("unavailable");
  const { accounts } = scope;
  if (!accounts.size) return missing("unlinked");
  if (!authorize) return missing("unavailable");
  const rows = await readLive(
    "d365_open_orders_read_failed",
    authorize,
    signal,
    async (token, deadline) => {
      const found: SalesEvidenceRow[] = [];
      await batches([...accounts.keys()], ACCOUNTS_PER_READ, async (batch) => {
        const lines = await getAll(token, deadline, {
          set: "SalesLineCDREntities",
          companyField: "SysDataAreaId",
          fields: lineFields,
          filter:
            "SysDataAreaId eq 'ddc' and SalesStatus eq Microsoft.Dynamics.DataEntities.SalesStatus'Backorder' and (" +
            batch.map((id) => "CustAccount eq '" + id + "'").join(" or ") +
            ")",
        });
        for (const line of lines) {
          check(batch.includes(code(line.CustAccount)));
          found.push(...project(line, accounts));
        }
      });
      return found.sort(
        (a, b) =>
          a.date.localeCompare(b.date) ||
          a.orderNo.localeCompare(b.orderNo) ||
          a.sourceRow - b.sourceRow,
      );
    },
  );
  if (!rows) return missing("unavailable");
  const first = rows[0]?.date ?? today;
  const last = rows.at(-1)?.date ?? today;
  return {
    openOrders: { ...liveStatus(accounts), today },
    rows,
    coverage: {
      from: first < today ? first : today,
      to: last > today ? last : today,
    },
  };
}
