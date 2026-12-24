import { odataGet, type Entity, type ODataQuery } from "./erpOData.ts";
import { ErpMcpError } from "./erpMcp.ts";
import { validRef } from "./erpBridge.ts";
import { isAgricultureItem } from "../src/ddc/domain/agricultureScope.ts";
import { bangkokToday } from "../src/ddc/domain/bangkokDay.ts";
import type { SalesEvidenceRow } from "../src/ddc/domain/salesEvidence.ts";
import type { DashboardBilling } from "../src/ddc/domain/dashboardSalesTrend.ts";

export type BillingCustomer = {
  id: string;
  name: string;
  owner: number | null;
  account: string | null;
};
export type BillingToken = (rejected?: string) => Promise<string>;
const headerFields =
  "dataAreaId SourceKey OrderAccount InvoiceAccount InvoiceId SalesId InvoiceDate InvoiceAmountMST SumTaxMST SalesBalanceMST SumMarkupMST EndDiscMST".split(
    " ",
  );
const lineFields =
  "dataAreaId SourceKey ParentRecId InvoiceId InvoiceDate SalesId ItemId Name Qty SalesUnit LineAmountMST LineNum".split(
    " ",
  );

export function check(ok: unknown): asserts ok {
  if (!ok)
    throw new ErpMcpError(
      502,
      "erp_odata_contract",
      "Incomplete D365 sales data.",
    );
}
export function numeric(n: unknown) {
  check(
    typeof n === "number" ||
      (typeof n === "string" && /^-?\d+(\.\d+)?$/.test(n)),
  );
  check(Number.isFinite(Number(n)));
  return Number(n);
}
function cents(n: unknown) {
  const scaled = numeric(n) * 100;
  const amount = Math.round(scaled);
  check(Number.isSafeInteger(amount) && Math.abs(scaled - amount) < 0.001);
  return amount;
}
export function recId(id: unknown) {
  check(
    (typeof id === "string" || Number.isSafeInteger(id)) &&
      /^[1-9]\d{0,18}$/.test(String(id)),
  );
  return String(id);
}
export function code(value: unknown) {
  check(typeof value === "string");
  return value.trim().toUpperCase();
}
export function text(value: unknown) {
  check(typeof value === "string");
  return value.trim();
}

// Retry one slow or interrupted page, keeping the same query and outer deadline.
// Authorization, throttling and invalid responses are handled separately.
async function readPage(token: string, signal: AbortSignal, query: ODataQuery) {
  const slow = AbortSignal.timeout(10000);
  try {
    return await odataGet(token, AbortSignal.any([signal, slow]), query);
  } catch (error) {
    const transient =
      slow.aborted ||
      error instanceof TypeError ||
      (error instanceof ErpMcpError &&
        error.code === "erp_unavailable" &&
        error.status >= 500);
    if (signal.aborted || !transient) throw error;
    await new Promise((resolve) => setTimeout(resolve, 350));
    return odataGet(token, signal, query);
  }
}

// Only read validated DDC account numbers and journal keys. Follow counted,
// stable pages without accepting a continuation URL from the remote service.
export async function getAll(
  token: string,
  signal: AbortSignal,
  query: Pick<ODataQuery, "set" | "fields" | "filter" | "companyField">,
) {
  const rows: Entity[] = [];
  let total: number | undefined;
  const seen = new Set<string>();
  do {
    const page = await readPage(token, signal, {
      ...query,
      order: ["SourceKey"],
      top: 500,
      skip: rows.length,
      onCount: (n) => {
        check(n <= 50000 && (total === undefined || n === total));
        total = n;
      },
    });
    check(total !== undefined && (page.length || !total));
    for (const row of page) {
      const id = recId(row.SourceKey);
      check(!seen.has(id));
      seen.add(id);
      rows.push(row);
    }
  } while (rows.length < total);
  check(rows.length === total);
  return rows;
}

export async function batches<T>(
  items: T[],
  size: number,
  read: (chunk: T[]) => Promise<void>,
) {
  let index = 0;
  await Promise.all(
    Array.from(
      { length: Math.min(4, Math.ceil(items.length / size)) },
      async () => {
        while (index < items.length) {
          const offset = index;
          index += size;
          await read(items.slice(offset, offset + size));
        }
      },
    ),
  );
}

type Journal = {
  id: string;
  bill: string;
  date: string;
  salesId: string;
  account: string;
  company: BillingCustomer[];
  net: number;
  balance: number;
  lines: Entity[];
};
function project(h: Journal): SalesEvidenceRow[] {
  const lines = h.lines.sort(
    (a, b) =>
      numeric(a.LineNum) - numeric(b.LineNum) ||
      String(a.SourceKey).localeCompare(String(b.SourceKey)),
  );
  check(lines.length > 0);
  const amounts = lines.map((row) => cents(row.LineAmountMST));
  const balance = amounts.reduce((a, b) => a + b, 0);
  check(balance === h.balance);
  const adjustment = h.net - balance;
  const weight = amounts.reduce((a, b) => a + Math.abs(b), 0);
  const company = h.company[0];
  // LineAmountMST precedes document-level discounts and charges. Allocate the
  // signed adjustment by absolute line value, preserving the last satang.
  let assigned = 0,
    through = 0;
  return lines.map((r, i) => {
    through += Math.abs(amounts[i]);
    const target =
      i === lines.length - 1
        ? adjustment
        : weight
          ? Math.round(adjustment * (through / weight))
          : 0;
    const adjusted = amounts[i] + target - assigned;
    assigned = target;
    const part = text(r.ItemId);
    return {
      id: "d365-line-" + recId(r.SourceKey),
      documentKey: "d365-jour-" + h.id,
      kind:
        h.net < 0 || (h.net === 0 && h.balance < 0) ? "credit_note" : "invoice",
      companyId: company.id,
      customerCode: h.account,
      customerName: company.name || h.account,
      ...(h.company.length > 1
        ? { linkedCompanyIds: h.company.map((c) => c.id) }
        : {}),
      productId: part,
      partNumber: part,
      itemName: text(r.Name),
      orderNo: text(r.SalesId) || h.salesId,
      documentNo: h.bill,
      date: h.date,
      period: h.date.slice(0, 7),
      unit: text(r.SalesUnit),
      quantity: numeric(r.Qty),
      openQty: null,
      valueExVat: adjusted / 100,
      valuation: "invoiced",
      priceBasis: "D365 / THB",
      ...(adjustment ? { lineBeforeAdjustment: amounts[i] / 100 } : {}),
      sourceId: "D365",
      sourceFile: "CustInvoiceTransBiEntities",
      sourceRow: numeric(r.LineNum),
      workbookRow: null,
      corroboratingBladesRow: null,
    };
  });
}
async function load(
  token: string,
  signal: AbortSignal,
  customers: Map<string, BillingCustomer[]>,
  mapped: Set<string>,
  today: string,
) {
  const journals = new Map<string, Journal>();
  const selectors = [...customers.keys()].flatMap((account) =>
    ["OrderAccount", "InvoiceAccount"].map((field) => ({ field, account })),
  );
  await batches(selectors, 36, async (batch) => {
    const expression = batch
      .map((v) => v.field + " eq '" + v.account + "'")
      .join(" or ");
    const docs = await getAll(token, signal, {
      set: "CustInvoiceJourBiEntities",
      fields: headerFields,
      filter:
        "dataAreaId eq 'ddc' and InvoiceDate le " +
        today +
        "T23:59:59Z and (" +
        expression +
        ")",
    });
    for (const row of docs) {
      const buyer = code(row.OrderAccount),
        payer = code(row.InvoiceAccount);
      check(
        batch.some(
          (b) => b.account === (b.field === "InvoiceAccount" ? payer : buyer),
        ),
      );
      // Never join an assigned customer to a different owner's billing or buying account.
      if ([buyer, payer].some((key) => mapped.has(key) && !customers.has(key)))
        continue;
      const account = customers.has(payer) ? payer : buyer;
      const company = customers.get(account);
      const date = text(row.InvoiceDate).slice(0, 10);
      const bill = text(row.InvoiceId);
      const key = recId(row.SourceKey);
      const net = cents(row.InvoiceAmountMST) - cents(row.SumTaxMST);
      const balance = cents(row.SalesBalanceMST);
      check(
        company &&
          bill &&
          /^\d{4}-\d\d-\d\d$/.test(date) &&
          date <= today &&
          Number.isFinite(Date.parse(date)),
      );
      check(net === balance + cents(row.SumMarkupMST) - cents(row.EndDiscMST));
      const previous = journals.get(key);
      if (previous) {
        check(
          previous.net === net &&
            previous.bill === bill &&
            previous.account === account &&
            previous.date === date &&
            previous.balance === balance,
        );
        continue;
      }
      journals.set(key, {
        id: key,
        account,
        company,
        date,
        bill,
        net,
        balance,
        salesId: text(row.SalesId),
        lines: [],
      });
    }
  });
  const seen = new Set<string>();
  await batches([...journals.keys()].sort(), 48, async (ids) => {
    const lines = await getAll(token, signal, {
      set: "CustInvoiceTransBiEntities",
      fields: lineFields,
      filter:
        "dataAreaId eq 'ddc' and (" +
        ids.map((id) => "ParentRecId eq " + id).join(" or ") +
        ")",
    });
    for (const line of lines) {
      const parent = recId(line.ParentRecId);
      const id = recId(line.SourceKey);
      const doc = journals.get(parent);
      check(
        doc &&
          ids.includes(parent) &&
          !seen.has(id) &&
          text(line.InvoiceId) === doc.bill &&
          text(line.InvoiceDate).slice(0, 10) === doc.date,
      );
      seen.add(id);
      doc.lines.push(line);
    }
  });
  return [...journals.values()]
    .sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id))
    .flatMap(project);
}

// Limit reads to linked accounts this user may see. A conflict in ownership
// blocks the account. Null means a stored account number is not usable.
export function scopeAccounts(master: BillingCustomer[], owner: number | null) {
  const accounts = new Map<string, BillingCustomer[]>();
  const mapped = new Set<string>();
  const blocked = new Set<string>();
  for (const company of master) {
    if (!company.account) continue;
    const account = code(company.account);
    if (!validRef(account)) return null;
    mapped.add(account);
    if (owner !== null && Number(company.owner) !== owner) {
      if (company.owner && Number(company.owner) !== 0) blocked.add(account);
      continue;
    }
    const list = accounts.get(account) ?? [];
    list.push(company);
    accounts.set(account, list);
  }
  for (const key of blocked) accounts.delete(key);
  return { accounts, mapped };
}

export function liveStatus(
  accounts: Map<string, BillingCustomer[]>,
): DashboardBilling {
  const groups = [...accounts.values()];
  return {
    status: "live",
    fetchedAt: new Date().toISOString(),
    linkedCompanyIds: groups.flatMap((list) => list.map((c) => c.id)),
    sharedCompanyIds: groups
      .filter((list) => list.length > 1)
      .flatMap((list) => list.map((c) => c.id)),
  };
}

// One deadline and one token renewal per read. Null means unavailable.
export async function readLive<T>(
  event: string,
  authorize: BillingToken,
  signal: AbortSignal,
  read: (token: string, deadline: AbortSignal) => Promise<T>,
): Promise<T | null> {
  const abort = new AbortController();
  const deadline = AbortSignal.any([
    signal,
    abort.signal,
    AbortSignal.timeout(45000),
  ]);
  try {
    const token = await authorize();
    try {
      return await read(token, deadline);
    } catch (error) {
      if (!(error instanceof ErpMcpError) || error.status !== 401) throw error;
      return await read(await authorize(token), deadline);
    }
  } catch (error) {
    console.warn(
      JSON.stringify({
        event,
        reason:
          error instanceof ErpMcpError
            ? error.code
            : deadline.aborted
              ? "timeout"
              : "unavailable",
      }),
    );
    return null;
  } finally {
    abort.abort();
  }
}

export async function readBilling(
  master: BillingCustomer[],
  owner: number | null,
  authorize: BillingToken | undefined,
  signal: AbortSignal,
): Promise<{
  billing: DashboardBilling;
  rows: SalesEvidenceRow[];
  coverage: { from: string; to: string } | null;
}> {
  const missing = (status: "unavailable" | "unlinked") => ({
    billing: { status, fetchedAt: null },
    rows: [],
    coverage: null,
  });
  const scope = scopeAccounts(master, owner);
  if (!scope) return missing("unavailable");
  const { accounts, mapped } = scope;
  if (!accounts.size) return missing("unlinked");
  if (!authorize) return missing("unavailable");
  const today = bangkokToday();
  const posted = await readLive(
    "d365_billing_read_failed",
    authorize,
    signal,
    (token, deadline) => load(token, deadline, accounts, mapped, today),
  );
  if (!posted) return missing("unavailable");
  // Filtered after reconciliation, so every document still balances in D365.
  const rows = posted.filter((row) => isAgricultureItem(row.itemName));
  return {
    billing: liveStatus(accounts),
    rows,
    coverage: { from: rows.at(-1)?.date ?? today, to: today },
  };
}
