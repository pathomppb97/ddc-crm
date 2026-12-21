import { groupOf, kindOf, labels } from "./orderProductGroup";
import type {
  DashboardLineItem,
  DashboardLineOrder,
} from "./dashboardEvidenceTypes";
import type { KpiFilters } from "./kpis";
import type { SalesEvidenceRow } from "./salesEvidence";
import { summarizeSalesPeriod } from "./salesEvidenceTotals";

type Source = "orders" | "invoices";
type Scope = "all" | "own" | null;
type Window = { from: string; to: string };
type Coverage = "full" | "partial" | "none" | "denied";
export type DashboardBilling = {
  status: "live" | "unavailable" | "unlinked";
  fetchedAt: string | null;
  linkedCompanyIds?: string[];
  sharedCompanyIds?: string[];
};
export type TrendDocument = SalesEvidenceRow & {
  linkedCompanyIds?: string[];
  linkedCompanyId: string | null;
  productFamilyId?: string | null;
};
interface TrendInput {
  billing?: DashboardBilling;
  asOf: string;
  rows: readonly TrendDocument[];
  lineOrders?: readonly DashboardLineOrder[] | null;
  access: { orders: Scope; invoices: Scope };
  coverage?: { orders: Window | null; invoices: Window | null };
}

const accountFilterKeys = [
  "businessModelId",
  "salesChannelId",
  "territoryId",
  "country",
  "salesId",
  "lifecycleStatusId",
  "categoryId",
] as const;
function overlaps(from: string, to: string, window: Window | null) {
  return window !== null && to >= window.from && from <= window.to;
}
function sourceRange(payload: TrendInput, source: Source): Window | null {
  if (!payload.access[source]) return null;
  if (payload.coverage) return payload.coverage[source];
  const dates = payload.rows
    .filter((row) => (row.kind === "open_order") === (source === "orders"))
    .map((row) => row.date)
    .sort();
  return dates.length ? { from: dates[0], to: dates[dates.length - 1] } : null;
}
function indexOfMonth(day: string) {
  return Number(day.slice(0, 4)) * 12 + Number(day.slice(5, 7)) - 1;
}
function monthStart(index: number) {
  return (
    String(Math.floor(index / 12)).padStart(4, "0") +
    "-" +
    String((index % 12) + 1).padStart(2, "0") +
    "-01"
  );
}
function monthEnd(index: number) {
  const year = Math.floor(index / 12),
    month = (index % 12) + 1;
  const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
  const day =
    month === 2 ? (leap ? 29 : 28) : [4, 6, 9, 11].includes(month) ? 30 : 31;
  return monthStart(index).slice(0, 8) + String(day);
}
const max = (a: string, b: string) => (a > b ? a : b);
const min = (a: string, b: string) => (a < b ? a : b);

function validDay(value: string | null | undefined) {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const day = new Date(value + "T00:00:00Z");
  return (
    Number.isFinite(day.valueOf()) && day.toISOString().slice(0, 10) === value
  );
}

// The register stores both blades and other individual parts in pieces.
export function lineItemUnit({
  unit,
  partNumber,
  masterKind,
}: Pick<DashboardLineItem, "unit" | "partNumber" | "masterKind">) {
  const key = unit.trim().toLowerCase();
  if (key === "pcs" && groupOf(kindOf({ partNumber, masterKind })) === "blade")
    return "blade";
  return key === "pcs" || key === "set" ? key : unit.trim();
}

function summarizeLineOrders(
  orders: DashboardLineOrder[] | null,
  lineUnresolved: number,
) {
  const quantities = new Map<string, number>();
  let itemCount = 0;
  for (const order of orders ?? []) {
    itemCount += order.lines.length;
    for (const item of order.lines) {
      const unit = lineItemUnit(item);
      quantities.set(
        unit,
        (quantities.get(unit) ?? 0) + Math.round(item.orderedQty * 1000),
      );
    }
  }
  const known = orders !== null && (orders.length > 0 || !lineUnresolved);
  return {
    lineOrders: orders,
    lineOrderCount: known ? orders.length : null,
    lineItemCount: known ? itemCount : null,
    lineQtyByUnit: Object.fromEntries(
      [...quantities].map(([unit, amount]) => [unit, amount / 1000]),
    ),
    lineUnresolved,
  };
}

export function buildDashboardSalesTrend(
  payload: TrendInput,
  filters: KpiFilters,
  eligibleCompanyIds?: Iterable<string | number>,
) {
  const accountFilter = accountFilterKeys.some(
    (key) => filters[key] != null && filters[key] !== "",
  );
  const accounts =
    eligibleCompanyIds === undefined
      ? null
      : new Set([...eligibleCompanyIds].map(String));
  const sourceBilling = payload.access.invoices ? payload.billing : undefined;
  const billing: DashboardBilling | undefined =
    sourceBilling?.status === "live" &&
    accountFilter &&
    accounts &&
    sourceBilling.linkedCompanyIds &&
    !sourceBilling.linkedCompanyIds.some((id) => accounts.has(id))
      ? { ...sourceBilling, status: "unlinked" }
      : sourceBilling;
  const coverage = {
    orders: sourceRange(payload, "orders"),
    invoices: billing
      ? billing.status === "live"
        ? (payload.coverage?.invoices ?? null)
        : null
      : sourceRange(payload, "invoices"),
  };
  const register =
    payload.access.orders && payload.lineOrders
      ? new Map(
          payload.lineOrders
            .filter((order) => validDay(order.orderDate))
            .map((order) => [order.id, order]),
        )
      : null;
  const orderDates = Array.from(
    register?.values() ?? [],
    (o) => o.orderDate,
  ).sort();
  const first =
    [coverage.orders?.from, coverage.invoices?.from, orderDates[0]]
      .filter((v): v is string => !!v)
      .sort()[0] || payload.asOf;
  const last =
    [coverage.orders?.to, coverage.invoices?.to, orderDates.at(-1)]
      .filter((v): v is string => !!v)
      .sort()
      .at(-1) || payload.asOf;
  const start = validDay(filters.from) ? filters.from! : first,
    end = validDay(filters.to) ? filters.to! : last;
  const from = min(start, end),
    to = max(start, end);
  const familyFilter =
    filters.productFamilyId == null || filters.productFamilyId === ""
      ? null
      : String(filters.productFamilyId);
  const matched: DashboardLineOrder[] = [];
  const unresolvedDates: string[] = [];
  for (const order of register?.values() ?? []) {
    const { orderDate, companyId } = order;
    if (orderDate < from || orderDate > to) continue;
    if (accountFilter && accounts && companyId && !accounts.has(companyId))
      continue;
    const lines = order.lines.filter(({ productFamilyId }) => {
      if (familyFilter && productFamilyId && productFamilyId !== familyFilter)
        return false;
      if (
        (accountFilter && (!accounts || !companyId)) ||
        (familyFilter && !productFamilyId)
      ) {
        unresolvedDates.push(orderDate);
        return false;
      }
      return true;
    });
    if (lines.length) matched.push({ ...order, lines });
  }
  const included: TrendDocument[] = [];
  const unknown: TrendDocument[] = [];
  for (const row of payload.rows) {
    const source = row.kind === "open_order" ? "orders" : "invoices";
    if (
      row.date < from ||
      row.date > to ||
      !payload.access[source] ||
      !overlaps(row.date, row.date, coverage[source])
    )
      continue;
    // A shared D365 account contributes once, even if multiple CRM records match.
    if (source === "invoices" && billing && row.sourceId !== "D365") continue;
    const linked = row.linkedCompanyIds?.length
      ? row.linkedCompanyIds
      : row.linkedCompanyId
        ? [row.linkedCompanyId]
        : [];
    if (
      accountFilter &&
      linked.length &&
      accounts &&
      !linked.some((id) => accounts.has(id))
    )
      continue;
    if (
      familyFilter &&
      row.productFamilyId != null &&
      String(row.productFamilyId) !== familyFilter
    )
      continue;
    if (
      (accountFilter && (!linked.length || !accounts)) ||
      (familyFilter && row.productFamilyId == null)
    )
      unknown.push(row);
    else included.push(row);
  }

  function period(begin: string, end: string) {
    const rows = included.filter((row) => row.date >= begin && row.date <= end);
    const unresolved = unknown.filter(
      (row) => row.date >= begin && row.date <= end,
    );
    const calculateCoverage = (source: Source): Coverage => {
      const window = coverage[source];
      if (!payload.access[source]) return "denied";
      if (!window || !overlaps(begin, end, window)) return "none";
      if (
        unresolved.some(
          (row) => (row.kind === "open_order") === (source === "orders"),
        )
      ) {
        return rows.some(
          (row) => (row.kind === "open_order") === (source === "orders"),
        )
          ? "partial"
          : "none";
      }
      return begin >= window.from && end <= window.to ? "full" : "partial";
    };
    const invoiceCoverage = calculateCoverage("invoices"),
      openCoverage = calculateCoverage("orders");
    const sum = summarizeSalesPeriod(rows);
    const invoicedUnits = new Map<string, number>();
    let creditCents = 0;
    for (const row of rows) {
      if (row.kind === "open_order") continue;
      invoicedUnits.set(
        row.unit,
        (invoicedUnits.get(row.unit) ?? 0) + Math.round(row.quantity * 1000),
      );
      if (row.kind === "credit_note")
        creditCents += Math.round(row.valueExVat * 100);
    }
    const hasInvoices =
      invoiceCoverage === "full" || invoiceCoverage === "partial";
    const hasOrders = openCoverage === "full" || openCoverage === "partial";
    return {
      from: begin,
      to: end,
      rows,
      ...summarizeLineOrders(
        register
          ? matched.filter((o) => o.orderDate >= begin && o.orderDate <= end)
          : null,
        unresolvedDates.filter((date) => date >= begin && date <= end).length,
      ),
      invoiceCoverage,
      openCoverage,
      unresolved: unresolved.length,
      netInvoicedExVat: hasInvoices ? sum.netInvoicedExVat : null,
      invoiceExVat: hasInvoices
        ? (Math.round(sum.netInvoicedExVat * 100) - creditCents) / 100
        : null,
      creditExVat: hasInvoices ? creditCents / 100 : null,
      invoiceQtyByUnit: Object.fromEntries(
        [...invoicedUnits].map(([unit, amount]) => [unit, amount / 1000]),
      ),
      invoiceCount: hasInvoices ? sum.invoiceCount : null,
      creditNoteCount: hasInvoices ? sum.creditNoteCount : null,
      invoiceLineCount: hasInvoices ? sum.invoiceLineCount : null,
      creditLineCount: hasInvoices ? sum.creditLineCount : null,
      openOrderCount: hasOrders ? sum.openOrderCount : null,
      openLineCount: hasOrders ? sum.openLineCount : null,
      openQtyByUnit: hasOrders ? sum.openQtyByUnit : {},
      openVerifiedValue: hasOrders ? sum.openVerifiedValue : null,
      openEstimatedValue: hasOrders ? sum.openEstimatedValue : null,
    };
  }
  const months: (ReturnType<typeof period> & { partialMonth: boolean })[] = [];
  const firstMonth = indexOfMonth(from),
    lastMonth = indexOfMonth(to);
  const dataStart = indexOfMonth(first),
    dataEnd = indexOfMonth(last);
  for (let index = firstMonth; index <= lastMonth; index++) {
    let finish = index;
    if (lastMonth - firstMonth > 35 && index < dataStart)
      finish = Math.min(lastMonth, dataStart - 1);
    if (lastMonth - firstMonth > 35 && index > dataEnd) finish = lastMonth;
    const begin = max(from, monthStart(index)),
      end = min(to, monthEnd(finish));
    months.push({
      ...period(begin, end),
      partialMonth: begin !== monthStart(index) || end !== monthEnd(finish),
    });
    index = finish;
  }
  return {
    asOf: payload.asOf,
    billing,
    access: payload.access,
    coverage,
    accountFilter,
    familyFilter,
    totals: period(from, to),
    months,
  };
}
export type DashboardSalesTrendModel = ReturnType<
  typeof buildDashboardSalesTrend
>;

export function dashboardSalesExport(
  model: DashboardSalesTrendModel,
  locale: "th" | "en",
) {
  const th = locale === "th";
  const output: {
    metric: string;
    value: number | string;
    unit: string;
    period: string;
    coverage: string;
  }[] = [];
  if (model.billing) {
    output.push({
      metric: th
        ? "ใบแจ้งหนี้และใบลดหนี้ · D365 Production"
        : "Invoices and credits · D365 Production",
      value: model.billing.fetchedAt ?? "",
      unit: "DDC",
      period: model.coverage.invoices
        ? model.coverage.invoices.from + " – " + model.coverage.invoices.to
        : "",
      coverage: model.billing.status,
    });
    output.push({
      metric: th ? "ขอบเขตยอดออกบิล D365" : "D365 billing scope",
      value: th
        ? "เฉพาะบัญชีลูกค้าที่ผูก D365 ใน CRM"
        : "Only CRM accounts linked to D365",
      unit: "",
      period: "",
      coverage: model.billing.status,
    });
    if (model.totals.rows.some((row) => row.lineBeforeAdjustment != null))
      output.push({
        metric: th ? "ยอดสุทธิ D365" : "D365 net amount",
        value: th
          ? "หลังเฉลี่ยส่วนลดหรือปรับยอดท้ายบิล"
          : "Includes allocated document adjustments",
        unit: "",
        period: model.totals.from + " – " + model.totals.to,
        coverage: model.billing.status,
      });
  }
  for (const period of [model.totals, ...model.months]) {
    const range =
      (period === model.totals ? (th ? "รวม " : "Total ") : "") +
      period.from +
      " – " +
      period.to;
    const add = (
      label: string,
      value: number | null,
      unit: string,
      coverage: Coverage | "register",
    ) => {
      if (coverage !== "denied")
        output.push({
          metric: label,
          value: value ?? "",
          unit,
          period: range,
          coverage,
        });
    };
    if (period.lineOrders !== null) {
      const scope = period.lineUnresolved ? "partial" : "register";
      add(
        th
          ? "ออเดอร์ลูกค้าที่นำเข้าตามวันที่รับ"
          : "Imported customer orders by order date",
        period.lineOrderCount,
        "orders",
        scope,
      );
      add(
        th ? "รายการสินค้าในออเดอร์ลูกค้า" : "customer order lines",
        period.lineItemCount,
        "lines",
        scope,
      );
      for (const [unit, amount] of Object.entries(period.lineQtyByUnit))
        add(
          th ? "จำนวนสินค้าในออเดอร์ลูกค้า" : "Quantity in customer orders",
          amount,
          unit,
          scope,
        );
      const breakdown = new Map<
        string,
        { name: string; unit: string; qty: number }
      >();
      for (const order of period.lineOrders)
        for (const item of order.lines) {
          const kind = kindOf(item),
            group = groupOf(kind),
            unit = lineItemUnit(item);
          const name = [...new Set([group, kind])]
            .map((k) => labels[k][th ? 0 : 1])
            .join(" / ");
          const key = JSON.stringify([name, unit]);
          const row = breakdown.get(key) ?? { name, unit, qty: 0 };
          row.qty += Math.round(item.orderedQty * 1000);
          breakdown.set(key, row);
        }
      for (const { name, unit, qty } of breakdown.values())
        add(
          (th ? "กลุ่มสินค้า · " : "Product group · ") + name,
          qty / 1000,
          unit,
          scope,
        );
      if (period.lineUnresolved)
        add(
          th
            ? "ออเดอร์ลูกค้าที่ยังยืนยันตัวกรองไม่ได้"
            : "Unresolved customer order lines",
          period.lineUnresolved,
          "lines",
          scope,
        );
    }
    add(
      th ? "ยอดสุทธิใบแจ้งหนี้หลังใบลดหนี้" : "Net invoiced after credits",
      period.netInvoicedExVat,
      "THB",
      period.invoiceCoverage,
    );
    add(
      th ? "ใบแจ้งหนี้" : "Invoices",
      period.invoiceCount,
      "documents",
      period.invoiceCoverage,
    );
    add(
      th ? "มูลค่าใบแจ้งหนี้ก่อนหักใบลดหนี้" : "Invoice value before credits",
      period.invoiceExVat,
      "THB",
      period.invoiceCoverage,
    );
    add(
      th ? "มูลค่าใบลดหนี้ตามเอกสาร" : "Signed credit value",
      period.creditExVat,
      "THB",
      period.invoiceCoverage,
    );
    for (const [unit, amount] of Object.entries(period.invoiceQtyByUnit)) {
      add(
        th
          ? "จำนวนตามใบแจ้งหนี้สุทธิหลังใบลดหนี้"
          : "Net invoiced quantity after credits",
        amount,
        unit,
        period.invoiceCoverage,
      );
    }
    add(
      th ? "ใบลดหนี้" : "Credit notes",
      period.creditNoteCount,
      "documents",
      period.invoiceCoverage,
    );
    add(
      th ? "บรรทัดใบแจ้งหนี้" : "Invoice lines",
      period.invoiceLineCount,
      "lines",
      period.invoiceCoverage,
    );
    add(
      th ? "บรรทัดใบลดหนี้" : "Credit lines",
      period.creditLineCount,
      "lines",
      period.invoiceCoverage,
    );
    add(
      th
        ? "SO ค้างตามวันที่กำหนดส่งในไฟล์"
        : "Open orders by scheduled ship date",
      period.openOrderCount,
      "documents",
      period.openCoverage,
    );
    add(
      th ? "บรรทัด SO ค้าง" : "Open order lines",
      period.openLineCount,
      "lines",
      period.openCoverage,
    );
    for (const [unit, amount] of Object.entries(period.openQtyByUnit))
      add(
        th ? "จำนวนค้างตามไฟล์" : "Outstanding quantity in export",
        amount,
        unit,
        period.openCoverage,
      );
    add(
      th ? "มูลค่า SO ตามราคาขายย้อนหลัง" : "Open value at historical prices",
      period.openVerifiedValue,
      "THB",
      period.openCoverage,
    );
    add(
      th ? "มูลค่า SO ราคาประมาณ" : "Open value at estimated prices",
      period.openEstimatedValue,
      "THB",
      period.openCoverage,
    );
  }
  return output;
}
