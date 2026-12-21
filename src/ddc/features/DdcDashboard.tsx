import { ForecastActualPanel } from "./forecastActual/ForecastActualPanel";
import { usePreview } from "../desktop/preview";
import { Executive } from "../desktop/Executive";
import { useDesktop } from "../desktop/useDesktop";
import { DesignSlots } from "@/ddc/pages/pageDesign";
import { ERP_ENABLED, ERP_READ_ENABLED } from "../featureFlags";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { bangkokToday } from "../domain/bangkokDay";
import {
  CanAccess,
  useCanAccess,
  useGetIdentity,
  useGetList,
  useTranslate,
} from "ra-core";
import { useQuery } from "@tanstack/react-query";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router";
import { ResponsiveBar } from "@nivo/bar";
import {
  ArrowLeft,
  ChartColumn,
  ClipboardList,
  Target,
  Database,
  Clock,
  FileSpreadsheet,
  Package,
  Plus,
  type LucideIcon,
  ArrowUpRight,
  CalendarCheck,
  ShoppingBag,
  Wallet,
  Users,
  Tractor,
} from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DashboardFilters, DashboardOrderStatus } from "./DashboardOverview";
import "./dashboard.css";
import {
  computeKpis,
  type KpiFilters,
  type MoneyByCurrency,
} from "../domain/kpis";
import { formatMoney, useDdcLocale, useLocalizedName } from "../ui/labels";
import {
  CustomerGroupIcon,
  useCustomerGroupOptions,
} from "./field/CustomerGroupBadge";
import { downloadXlsx } from "./spreadsheet";
import { useDdcDataProvider } from "./useDdcDataProvider";
import { remoteWorkspaceEnabled } from "../providers/remoteWorkspace";
import {
  DashboardSalesTrend,
  type SalesTrendMeasure,
} from "./DashboardSalesTrend";
import {
  DashboardProductDemand,
  type DemandSource,
} from "./DashboardProductDemand";
import {
  buildDashboardSalesTrend,
  dashboardSalesExport,
} from "../domain/dashboardSalesTrend";
import { filterProductDemand } from "../domain/dashboardProductDemand";
import {
  EvidenceAccessError,
  useDashboardEvidence,
} from "../providers/useDashboardEvidence";
import { useDashboardHistory } from "../providers/useDashboardHistory";
import { ManagerHome } from "./managerHome/ManagerHome";
import { RealDataSnapshot } from "./managerHome/RealDataSnapshot";
import "./managerHome/managerHome.css";
import { BillingNotice, DashboardSourceTag } from "./DashboardSourceTag";
import { dateText } from "./fulfillment/presentation";

const FILTER_KEYS = [
  "from",
  "to",
  "businessModelId",
  "salesChannelId",
  "territoryId",
  "country",
  "salesId",
  "lifecycleStatusId",
  "categoryId",
  "productFamilyId",
] as const;

const ADVANCED_FILTER_KEYS = [
  "businessModelId",
  "productFamilyId",
  "salesChannelId",
  "territoryId",
  "country",
  "salesId",
  "lifecycleStatusId",
  "categoryId",
] as const;

const today = bangkokToday;
const startOfYear = () => `${today().slice(0, 4)}-01-01`;
const recordFilter = (ids: (number | string)[]) => ({
  "id@in": `(${ids.join(",")})`,
});

const listLink = (resource: string, filter: Record<string, unknown>) =>
  `/${resource}?filter=${encodeURIComponent(JSON.stringify(filter))}&displayedFilters=%7B%7D&page=1`;

const useChartThemeTokens = () => {
  const readTokens = () => {
    if (typeof window === "undefined") {
      return {
        series: ["currentColor", "currentColor", "currentColor"],
        text: "currentColor",
        grid: "currentColor",
        tooltipBg: "Canvas",
        tooltipText: "CanvasText",
        tooltipBorder: "GrayText",
      };
    }
    const styles = getComputedStyle(document.documentElement);
    const pick = (name: string, fallback: string) =>
      styles.getPropertyValue(name).trim() || fallback;
    return {
      series: [
        pick("--chart-1", "currentColor"),
        pick("--chart-2", "currentColor"),
        pick("--chart-3", "currentColor"),
      ],
      text: pick("--muted-foreground", "currentColor"),
      grid: pick("--border", "currentColor"),
      tooltipBg: pick("--popover", "Canvas"),
      tooltipText: pick("--popover-foreground", "CanvasText"),
      tooltipBorder: pick("--border", "GrayText"),
    };
  };

  const [tokens, setTokens] = useState(readTokens);

  useEffect(() => {
    setTokens(readTokens());
    const observer = new MutationObserver(() => setTokens(readTokens()));
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class", "data-mode"],
    });
    return () => observer.disconnect();
  }, []);

  return tokens;
};

const KpiTile = ({
  label,
  value,
  hint,
  to,
  onClick,
  alert = false,
  icon: Icon,
  source,
}: {
  label: string;
  value: string;
  hint?: ReactNode;
  /** Freshness label: where the figure comes from and when. */
  source?: ReactNode;
  to?: string;
  onClick?: () => void;
  alert?: boolean;
  icon?: LucideIcon;
}) => {
  const className = `ddc-kpi-tile ${alert ? "ddc-kpi-tile--alert" : ""}`;
  const inner = (
    <>
      <span className="sales-kpi-label">
        {Icon && <Icon className="sales-kpi-icon" aria-hidden="true" />}
        {label}
        {(to || onClick) && (
          <ArrowUpRight className="sales-kpi-link" aria-hidden="true" />
        )}
      </span>
      <span className="ddc-kpi-tile__value">{value}</span>
      {hint ? (
        <span className="text-xs text-muted-foreground">{hint}</span>
      ) : (
        <span
          className="text-xs text-transparent select-none"
          aria-hidden="true"
        >
          &nbsp;
        </span>
      )}
      {source}
    </>
  );
  return to ? (
    <Link to={to} className={className}>
      {inner}
    </Link>
  ) : onClick ? (
    <button
      type="button"
      onClick={onClick}
      className={`${className} text-start hover:border-primary`}
    >
      {inner}
    </button>
  ) : (
    <div className={className}>{inner}</div>
  );
};

const useOptions = (resource: string, filter: Record<string, unknown> = {}) => {
  const localizedName = useLocalizedName();
  const { data = [] } = useGetList(resource, {
    filter,
    pagination: { page: 1, perPage: 500 },
    sort: { field: "id", order: "ASC" },
  });
  return data.map((row) => ({
    id: row.id,
    name: row.first_name
      ? `${row.first_name} ${row.last_name ?? ""}`.trim()
      : localizedName(row),
  }));
};

export const DdcDashboard = () => <DashboardView />;
export const DashboardView = ({
  embedded = false,
}: { embedded?: boolean } = {}) => {
  const desktop = useDesktop();
  const translate = useTranslate();
  const locale = useDdcLocale();
  const dataProvider = useDdcDataProvider();
  const chartTokens = useChartThemeTokens();
  const [params, setParams] = useSearchParams();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const preview = usePreview();
  const openPreview = preview ?? navigate;
  const reports = desktop && pathname === "/reports";
  const tab = reports ? params.get("tab") || "sales" : "";
  const focus = reports && tab === "sales" ? params.get("focus") : null;
  const singleReport = embedded && (focus === "invoices" || focus === "survey");
  const back = params.get("origin") === "analytics" ? "/analytics" : "/";
  const scopedPath = (path: string, section?: string, target?: string) => {
    const next = new URLSearchParams(params);
    next.delete("focus");
    next.delete("month");
    next.delete("tab");
    if (section && section !== "sales") next.set("tab", section);
    if (target) next.set("focus", target);
    if (path !== "/reports") next.delete("origin");
    else if (pathname === "/analytics") next.set("origin", "analytics");
    return path + (next.size ? "?" + next.toString() : "");
  };
  const [selectedDemand, setSelectedDemand] = useState<DemandSource | null>(
    null,
  );
  const [selectedMeasure, setSelectedMeasure] =
    useState<SalesTrendMeasure | null>(null);
  const t = (thai: string, english: string) =>
    locale === "th" ? thai : english;
  const history = useDashboardHistory(remoteWorkspaceEnabled);
  const evidence = useDashboardEvidence(remoteWorkspaceEnabled);
  const { identity } = useGetIdentity();
  const { canAccess: canReadInterests } = useCanAccess({
    resource: "company_product_interests",
    action: "list",
  });
  // Forecast vs Actual reads SO requests: only roles that can read orders.
  const { canAccess: canReadOrders } = useCanAccess({
    resource: "sales_orders",
    action: "list",
  });

  const rawFrom = params.get("from") || startOfYear();
  const rawTo = params.get("to") || today();
  const isDateRangeReversed = rawFrom > rawTo;

  const filters: KpiFilters = useMemo(() => {
    const value = Object.fromEntries(
      FILTER_KEYS.map((key) => [key, params.get(key) || null]),
    );
    const from = isDateRangeReversed ? rawTo : rawFrom;
    const to = isDateRangeReversed ? rawFrom : rawTo;
    return {
      ...value,
      from,
      to,
    };
  }, [params, rawFrom, rawTo, isDateRangeReversed]);

  const setFilter = (key: (typeof FILTER_KEYS)[number], value: string) => {
    const next = new URLSearchParams(params);
    if (value) {
      next.set(key, value);
      if (key === "from") {
        const currentTo = next.get("to") || today();
        if (value > currentTo) next.set("to", value);
      } else if (key === "to") {
        const currentFrom = next.get("from") || startOfYear();
        if (value < currentFrom) next.set("from", value);
      }
    } else {
      next.delete(key);
    }
    setParams(next, { replace: true });
  };

  const { data, isPending, error } = useQuery({
    queryKey: ["ddc", "dashboard", identity?.id],
    queryFn: () => dataProvider.getDashboardData(),
    enabled: !remoteWorkspaceEnabled || Boolean(identity),
  });
  const kpis = useMemo(
    () => (data ? computeKpis(data, filters, today()) : null),
    [data, filters],
  );
  const customerFiltersActive = ADVANCED_FILTER_KEYS.some(
    (key) =>
      key !== "productFamilyId" && key !== "salesId" && Boolean(filters[key]),
  );
  const customerIds = useMemo(
    () =>
      data && customerFiltersActive
        ? new Set(
            computeKpis(
              data,
              { ...filters, productFamilyId: null, salesId: null },
              today(),
            ).records.companies.map(String),
          )
        : undefined,
    [data, filters, customerFiltersActive],
  );
  const historyCompanyIds = useMemo(
    () =>
      data && filters.salesId
        ? computeKpis(data, { ...filters, productFamilyId: null }, today())
            .records.companies
        : customerIds,
    [data, filters, customerIds],
  );
  const historyModel = useMemo(
    () =>
      !history.isError &&
      history.data &&
      (data || !(customerFiltersActive || filters.salesId))
        ? buildDashboardSalesTrend(history.data, filters, historyCompanyIds)
        : null,
    [
      history.data,
      history.isError,
      filters,
      historyCompanyIds,
      data,
      customerFiltersActive,
    ],
  );
  const lineTotals =
    historyModel?.totals.lineOrders != null ? historyModel.totals : null;
  const billing = historyModel?.billing;
  const billingDates = historyModel?.coverage.invoices;
  const billWindow = billingDates
    ? t("ช่วงเอกสารบิล", "Billing records") +
      " " +
      billingDates.from +
      " – " +
      billingDates.to
    : t("ยังไม่ทราบช่วงเอกสารบิล", "Billing dates unknown");
  const demand = useMemo(
    () =>
      filterProductDemand(
        customerFiltersActive && !customerIds
          ? undefined
          : evidence.data?.productDemand,
        filters,
        customerIds,
      ),
    [evidence.data, filters, customerIds, customerFiltersActive],
  );
  const canRead = (key: string) =>
    !remoteWorkspaceEnabled ||
    Boolean(
      evidence.data?.sources.some(
        (source) => source.key === key && source.count !== null,
      ),
    );
  const demandStatus = evidence.isError
    ? evidence.error instanceof EvidenceAccessError &&
      evidence.error.status === 403
      ? "denied"
      : "error"
    : evidence.isPending
      ? "loading"
      : "ready";

  const businessModels = useOptions("business_models");
  const territories = useOptions("territories");
  const sales = useOptions("sales");
  const channels = useOptions("master_options", { category: "sales_channel" });
  const lifecycle = useOptions("master_options", {
    category: "customer_lifecycle_status",
  });
  const categories = useOptions("master_options", {
    category: "customer_category",
  });
  const families = useOptions("product_hierarchy_nodes", { level: "family" });
  const groups = [
    ["businessModelId", "business_model", businessModels],
    ["productFamilyId", "product_family", families],
    ["territoryId", "territory", territories],
    ["salesChannelId", "sales_channel", channels],
    ["salesId", "salesperson", sales],
    ["lifecycleStatusId", "customer_status", lifecycle],
    ["categoryId", "customer_category", categories],
  ] as const;
  const {
    groups: customerGroups,
    byId: groupById,
    isPending: groupsPending,
  } = useCustomerGroupOptions();
  const {
    data: allCompanies = [],
    isPending: companiesPending,
    error: companiesError,
  } = useGetList("companies", {
    pagination: { page: 1, perPage: 100_000 },
    sort: { field: "id", order: "ASC" },
  });

  const { data: allCapacities = [] } = useGetList(
    "customer_capacity_profiles",
    {
      pagination: { page: 1, perPage: 100_000 },
      sort: { field: "updated_at", order: "DESC" },
    },
  );
  const { data: allActivityProducts = [] } = useGetList("activity_products", {
    pagination: { page: 1, perPage: 100_000 },
    sort: { field: "id", order: "DESC" },
  });

  const customerNames = useMemo(() => {
    const names = new Map<string, string>();
    if (singleReport && focus === "survey")
      for (const company of allCompanies) {
        if (typeof company.name === "string")
          names.set(String(company.id), company.name);
      }
    return names;
  }, [singleReport, focus, allCompanies]);
  const fieldSummary = useMemo(() => {
    const groupCounts = new Map<string, number>();
    const ungrouped: (string | number)[] = [];
    for (const company of allCompanies) {
      const group = groupById.get(String(company.customer_group_id));
      if (group)
        groupCounts.set(group.code, (groupCounts.get(group.code) ?? 0) + 1);
      else ungrouped.push(company.id);
    }
    const latest = new Map<string, (typeof allCapacities)[number]>();
    for (const profile of allCapacities) {
      if (profile.company_id == null) continue;
      const id = String(profile.company_id);
      if (!latest.has(id)) latest.set(id, profile);
    }
    function quantity(value: unknown) {
      if (value == null || String(value).trim() === "") return null;
      const number = Number(value);
      return Number.isFinite(number) && number >= 0 ? number : null;
    }
    function sumProfiles(field: string) {
      const numbers = [...latest.values()]
        .map((row) => quantity(row[field]))
        .filter((value) => value !== null);
      return numbers.length
        ? numbers.reduce((sum, value) => sum + value, 0)
        : null;
    }
    const demandByUnit = new Map<string, number>();
    for (const item of allActivityProducts) {
      const number = quantity(item.quantity);
      if (number === null) continue;
      const unit = String(item.uom ?? "").trim();
      demandByUnit.set(unit, (demandByUnit.get(unit) ?? 0) + number);
    }
    return {
      groupCounts,
      ungrouped,
      totalGroupedCustomers: allCompanies.length - ungrouped.length,
      totalVehicles: sumProfiles("total_vehicles"),
      totalTons: sumProfiles("total_tons_per_season"),
      demandByUnit,
    };
  }, [allCompanies, allCapacities, allActivityProducts, groupById]);

  const familyName = (id: unknown) =>
    families.find((f) => String(f.id) === String(id))?.name ?? String(id);

  const money = (value: MoneyByCurrency | null) => {
    if (value === null) return translate("ddc.dashboard.not_available");
    const entries = Object.entries(value);
    return entries.length
      ? entries
          .map(([currency, amount]) => formatMoney(amount, locale, currency))
          .join(" / ")
      : t("ยังไม่มีมูลค่าที่บันทึก", "No recorded amount");
  };
  const percent = (value: number | null) =>
    value === null
      ? t("ยังไม่มีรายการสำหรับคำนวณอัตรา", "No eligible denominator")
      : `${value.toLocaleString(locale === "th" ? "th-TH" : "en-US")}%`;
  const count = (value: number) =>
    value.toLocaleString(locale === "th" ? "th-TH" : "en-US");

  const scopePeriod = `${filters.from} – ${filters.to}`;
  const scrollTo = (id: string) => {
    const target = document.getElementById(id);
    target?.focus({ preventScroll: true });
    target?.scrollIntoView({ block: "start" });
  };
  const showSales = (measure: SalesTrendMeasure) => {
    setSelectedMeasure(measure);
    scrollTo("dashboard-monthly-sales");
  };
  const showDemand = (source: DemandSource) => {
    setSelectedDemand(source);
    scrollTo("dashboard-product-demand");
  };

  useEffect(() => {
    if (!focus || (focus !== "invoices" && focus !== "survey")) return;
    if (focus === "invoices") setSelectedMeasure("invoices");
    else setSelectedDemand("survey");
    if (embedded) return;
    const frame = requestAnimationFrame(() =>
      scrollTo(
        focus === "invoices"
          ? "dashboard-monthly-sales"
          : "dashboard-product-demand",
      ),
    );
    return () => cancelAnimationFrame(frame);
  }, [focus, embedded]);
  const metricSources: Record<string, string> = {
    customers: "companies",
    active_customers: "companies",
    new_customers: "companies",
    new_leads: "leads",
    open_opportunities: "deals",
    estimated_pipeline: "deals",
    weighted_pipeline: "deals",
    win_rate: "deals",
    quoted_value: "quotations",
    quotation_conversion: "quotations",
    customer_visits: "activities",
  };
  const readableOverdue = kpis
    ? ([
        ["action_items", kpis.records.overdueActions],
        ["leads", kpis.records.overdueLeads],
        ["deals", kpis.records.overdueDeals],
      ] as const)
    : [];
  const overdueCount = readableOverdue.reduce(
    (sum, [resource, ids]) => sum + (canRead(resource) ? ids.length : 0),
    0,
  );
  const trendSeries = (["leads", "opportunities", "won"] as const).filter(
    (key) => canRead(key === "leads" ? "leads" : "deals"),
  );
  const hasPipelineData =
    kpis &&
    ((canRead("leads") && (kpis.newLeads > 0 || kpis.openLeads > 0)) ||
      (canRead("deals") &&
        (kpis.openOpportunities > 0 || kpis.winRate !== null)) ||
      (canRead("quotations") && kpis.quotationsSent > 0) ||
      overdueCount > 0);
  const rows = kpis
    ? [
        ["ddc.dashboard.customers", count(kpis.customers)],
        ["ddc.dashboard.active_customers", count(kpis.activeCustomers)],
        ["ddc.dashboard.new_customers", count(kpis.newCustomers)],
        ["ddc.dashboard.new_leads", count(kpis.newLeads)],
        ["ddc.dashboard.open_opportunities", count(kpis.openOpportunities)],
        ["ddc.dashboard.estimated_pipeline", money(kpis.estimatedPipeline)],
        ["ddc.dashboard.weighted_pipeline", money(kpis.weightedPipeline)],
        ["ddc.dashboard.quoted_value", money(kpis.quotedValue)],
        [
          "ddc.dashboard.quotation_conversion",
          percent(kpis.quotationConversionRate),
        ],
        ["ddc.dashboard.win_rate", percent(kpis.winRate)],
        ["ddc.dashboard.customer_visits", count(kpis.customerVisits)],
        ["ddc.dashboard.overdue", count(overdueCount)],
        ["ddc.dashboard.confirmed_orders", money(kpis.confirmedOrders)],
        ["ddc.dashboard.invoiced_revenue", money(kpis.invoicedRevenue)],
        ["ddc.dashboard.collected_revenue", money(kpis.collectedRevenue)],
        ["ddc.dashboard.retention", percent(kpis.customerRetentionRate)],
      ]
        .filter(
          ([key]) =>
            ERP_ENABLED ||
            ![
              "ddc.dashboard.confirmed_orders",
              "ddc.dashboard.invoiced_revenue",
              "ddc.dashboard.collected_revenue",
              "ddc.dashboard.retention",
            ].includes(key),
        )
        .filter(([key]) => {
          if (
            remoteWorkspaceEnabled &&
            key === "ddc.dashboard.invoiced_revenue"
          )
            return false;
          const metric = key.replace("ddc.dashboard.", "");
          return metric === "overdue"
            ? readableOverdue.some(([resource]) => canRead(resource))
            : !metricSources[metric] || canRead(metricSources[metric]);
        })
    : [];

  const exportSummary = () => {
    const columns = [
      { key: "metric", header: translate("ddc.dashboard.metric") },
      { key: "value", header: translate("ddc.dashboard.value") },
      { key: "unit", header: t("หน่วย", "Unit") },
      { key: "period", header: t("ช่วงข้อมูล", "Period") },
      { key: "coverage", header: t("ขอบเขตข้อมูล", "Coverage") },
    ];
    const exportRows: Record<string, unknown>[] = [
      { metric: translate("ddc.dashboard.period"), value: scopePeriod },
    ];
    for (const [key, label, options] of groups) {
      if (filters[key])
        exportRows.push({
          metric: translate("ddc.dashboard." + label),
          value:
            options.find((o) => String(o.id) === String(filters[key]))?.name ??
            String(filters[key]),
        });
    }
    if (filters.country)
      exportRows.push({
        metric: translate("ddc.dashboard.country"),
        value: filters.country,
      });
    if (historyModel) {
      if (historyModel.access.orders)
        exportRows.push({
          metric: t("วันที่ไฟล์อ้างอิง SO ค้างส่ง", "Open SO reference date"),
          value: historyModel.asOf,
        });
      if (historyModel.access.invoices)
        exportRows.push({
          metric: t("ช่วงเอกสารบิล", "Billing coverage"),
          value: billingDates
            ? billingDates.from + " – " + billingDates.to
            : "—",
        });
      if (lineTotals)
        exportRows.push({
          metric: t(
            "ทะเบียนออเดอร์ลูกค้าที่นำเข้า",
            "Imported customer orders",
          ),
          value: t(
            "ตามวันที่รับ รวมงานที่พักไว้ แยกจากยอดบิลและ SO",
            "By order date, including holds, separate from billing and open SOs",
          ),
        });
      for (const [source, scope] of Object.entries(historyModel.access)) {
        if ((source === "orders" || source === "invoices") && scope)
          exportRows.push({
            metric:
              source === "orders"
                ? t(
                    "ขอบเขตออเดอร์ลูกค้าและใบสั่งขาย",
                    "Customer orders and open sales orders",
                  )
                : t("ขอบเขตใบแจ้งหนี้ที่อ่านได้", "Invoice access scope"),
            value: scope,
          });
      }
      exportRows.push(...dashboardSalesExport(historyModel, locale));
    } else if (remoteWorkspaceEnabled) {
      exportRows.push({
        metric: t("สถานะเอกสารยอดขาย", "Sales document status"),
        coverage:
          history.data === null
            ? t("ไม่มีสิทธิ์", "No access")
            : t("ไม่สามารถอ่านข้อมูล", "Unavailable"),
      });
    }
    if (demand.visitParts !== null) {
      const caption = t(
        "ตามวันที่เยี่ยมและตัวกรอง",
        "Visit dates and selected filters",
      );
      exportRows.push({
        metric: t("รายการความต้องการจากการเยี่ยม", "Visit demand lines"),
        value: demand.visitParts.length,
        unit: t("รายการ", "lines"),
        period: scopePeriod,
        coverage: caption,
      });
      for (const [unit, total] of demand.unitTotals)
        exportRows.push({
          metric: t(
            "ปริมาณความต้องการจากการเยี่ยม",
            "Quantity requested during visits",
          ),
          value: total,
          unit,
          period: scopePeriod,
          coverage: caption,
        });
    }
    if (demand.requirements !== null)
      exportRows.push({
        metric: t(
          "ความต้องการจากแบบสำรวจลูกค้า",
          "Customer survey requirements",
        ),
        value: demand.requirements.length,
        unit: t("รายการ", "records"),
        period: t("แบบสำรวจไม่มีวันที่", "Undated survey"),
        coverage: t(
          "ตามสิทธิ์และตัวกรองลูกค้าและสินค้า",
          "Readable rows with customer and product filters",
        ),
      });
    exportRows.push(
      ...rows.map(([key, value]) => ({ metric: translate(key), value })),
    );
    return downloadXlsx(columns, exportRows, `ddc-dashboard-${today()}.xlsx`);
  };

  const nivoTheme = {
    text: {
      fontSize: 12,
      fill: chartTokens.text,
      fontFamily: "var(--font-body)",
    },
    axis: {
      ticks: {
        text: {
          fill: chartTokens.text,
          fontSize: 11,
        },
      },
    },
    grid: {
      line: {
        stroke: chartTokens.grid,
        strokeWidth: 1,
      },
    },
    legends: {
      text: {
        fill: chartTokens.text,
        fontSize: 12,
      },
    },
    tooltip: {
      container: {
        background: chartTokens.tooltipBg,
        color: chartTokens.tooltipText,
        border: `1px solid ${chartTokens.tooltipBorder}`,
        borderRadius: 8,
        fontSize: 12,
        boxShadow: "var(--shadow-popover)",
      },
    },
  };

  const setRange = (from: string, to: string) => {
    const next = new URLSearchParams(params);
    next.set("from", from);
    next.set("to", to);
    next.delete("month");
    if (!singleReport) next.delete("focus");
    setSelectedMeasure(
      singleReport && focus === "invoices" ? "invoices" : null,
    );
    setSelectedDemand(null);
    setParams(next, { replace: true });
  };
  const canExport =
    !!(kpis || historyModel || evidence.data) &&
    !(remoteWorkspaceEnabled && (history.isPending || evidence.isPending));
  const filterBar = (
    <DashboardFilters
      groups={groups}
      params={params}
      day={today()}
      from={filters.from!}
      to={filters.to!}
      reversed={isDateRangeReversed}
      onFilter={setFilter}
      onRange={setRange}
      includeQuarter={desktop}
      onClear={() => {
        setSelectedMeasure(null);
        setSelectedDemand(null);
        const next = new URLSearchParams();
        if (reports && back === "/analytics") next.set("origin", "analytics");
        setParams(next, { replace: true });
      }}
    />
  );
  const warnings = (
    <>
      {focus !== "survey" && (
        <BillingNotice
          billing={billing}
          failed={desktop && !reports && history.isError}
          t={t}
          busy={history.isFetching}
          onRetry={() => void history.refetch()}
        />
      )}
      {error && (
        <p role="alert" className="ddc-banner-error rounded-lg p-3 text-sm">
          {t(
            "อ่านข้อมูล CRM สำหรับตัวกรองไม่สำเร็จ",
            "CRM data for these filters could not be loaded",
          )}
        </p>
      )}
      {data?.truncated && (
        <p className="ddc-banner-warning rounded-lg px-4 py-2.5 text-xs font-medium">
          {translate("ddc.dashboard.truncated")}
        </p>
      )}
    </>
  );
  if (desktop && !reports)
    return (
      <div className="ddc-dashboard sales-dashboard">
        <Executive
          model={historyModel}
          refreshing={history.isFetching}
          refreshBilling={
            billing?.status === "live"
              ? () => void history.refetch()
              : undefined
          }
          demand={demand}
          report={evidence.data}
          customers={kpis && canRead("companies") ? kpis.customers : undefined}
          customerLink={listLink(
            "companies",
            kpis && kpis.customers !== data?.companies.length
              ? recordFilter(kpis.records.companies)
              : {},
          )}
          groupLink={listLink(
            "companies",
            recordFilter(fieldSummary.ungrouped),
          )}
          ungrouped={
            !companiesPending &&
            !groupsPending &&
            !companiesError &&
            canRead("companies")
              ? fieldSummary.ungrouped.length
              : undefined
          }
          overdue={
            canRead("action_items")
              ? (evidence.data?.metrics.find((m) => m.key === "actionsOverdue")
                  ?.value ?? kpis?.records.overdueActions.length)
              : undefined
          }
          taskCount={
            canRead("action_items")
              ? data?.actionItems.filter((r) =>
                  ["open", "in_progress"].includes(r.status),
                ).length
              : undefined
          }
          filters={filterBar}
          warnings={warnings}
          onExport={canExport ? () => void exportSummary() : undefined}
          reportsPath={scopedPath("/reports")}
          showInvoices={(month) => {
            const target = scopedPath("/reports", "sales", "invoices");
            if (!month) return openPreview(target);
            const query = new URLSearchParams(target.split("?")[1]);
            const period = historyModel?.months.find(
              (item) => item.from === month,
            );
            if (period) {
              query.set("month", period.from);
              query.set("from", period.from);
              query.set("to", period.to);
              return openPreview("/reports?" + query.toString());
            }
            if (!month.includes(" Q")) return openPreview(target);
            const [year, quarter] = month.split(" Q");
            const low =
              year +
              "-" +
              String((Number(quarter) - 1) * 3 + 1).padStart(2, "0") +
              "-01";
            const high = new Date(
              Date.UTC(Number(year), Number(quarter) * 3, 0),
            )
              .toISOString()
              .slice(0, 10);
            query.set(
              "from",
              filters.from && filters.from > low ? filters.from : low,
            );
            query.set(
              "to",
              filters.to && filters.to < high ? filters.to : high,
            );
            openPreview("/reports?" + query.toString());
          }}
          showSurvey={() =>
            openPreview(scopedPath("/reports", "sales", "survey"))
          }
          onPeriod={setRange}
        />
      </div>
    );
  const orderAccess = remoteWorkspaceEnabled && !!identity && !!canReadOrders;
  const sections = [
    {
      key: "sales",
      label: t("ยอดขายและสินค้า", "Sales & products"),
      icon: ChartColumn,
      visible: true,
    },
    {
      key: "orders",
      label: t("สถานะออเดอร์", "Order status"),
      icon: ClipboardList,
      visible: orderAccess,
    },
    {
      key: "forecast",
      label: t("Forecast เทียบ Actual", "Forecast vs Actual"),
      icon: Target,
      visible: orderAccess,
    },
    {
      key: "field",
      label: t("งานภาคสนาม", "Field sales"),
      icon: Tractor,
      visible: true,
    },
    {
      key: "sources",
      label: "D365 / CRM",
      icon: Database,
      visible: remoteWorkspaceEnabled,
    },
  ].filter((section) => section.visible);
  return (
    <div className="ddc-dashboard sales-dashboard">
      {singleReport ? null : reports ? (
        <>
          <header className="ag-head report-heading">
            {!embedded && (
              <Link className="ag-alt" to={scopedPath(back)}>
                <ArrowLeft />
                {back === "/analytics"
                  ? t("วิเคราะห์ยอดขาย", "Sales analytics")
                  : t("แดชบอร์ด", "Dashboard")}
              </Link>
            )}
            {!embedded && (
              <h1 className="ag-title">{t("รายงาน", "Reports")}</h1>
            )}
            {tab === "sales" && (
              <button
                className="ag-primary"
                type="button"
                disabled={!canExport}
                onClick={() => void exportSummary()}
              >
                <FileSpreadsheet />
                {t("ส่งออก Excel", "Export Excel")}
              </button>
            )}
            {tab === "sources" && ERP_READ_ENABLED && (
              <CanAccess resource="erp_integration" action="list">
                <Link className="ag-primary" to="/erp-integration">
                  <Database />
                  {t("แดชบอร์ด ERP สด", "ERP live dashboard")}
                </Link>
              </CanAccess>
            )}
            {orderAccess && (tab === "forecast" || tab === "orders") && (
              <Link className="ag-primary" to="/fulfillment?tab=requests">
                <ClipboardList />
                {t("เปิดคิวคำขอ SO", "Open SO requests")}
              </Link>
            )}
          </header>
          <nav
            className="report-tabs"
            aria-label={t("ประเภทรายงาน", "Report type")}
          >
            {sections.map(({ key, label, icon: Icon }) => (
              <Link
                key={key}
                aria-current={tab === key ? "page" : undefined}
                to={scopedPath("/reports", key)}
              >
                <Icon />
                {label}
              </Link>
            ))}
          </nav>
          {!sections.some((s) => s.key === tab) && (
            <p role="status">
              {t(
                "รายงานนี้ไม่พร้อมใช้งานสำหรับบัญชีนี้",
                "This report is unavailable for this account",
              )}
            </p>
          )}
        </>
      ) : (
        <header className="sales-header">
          <div className="min-w-0">
            <h1>{translate("ddc.dashboard.title")}</h1>
            <p>
              {t(
                "ภาพรวมยอดขายและการติดตามลูกค้า",
                "Sales and customer activity",
              )}
            </p>
          </div>
          <div className="sales-actions">
            {ERP_READ_ENABLED && (
              <CanAccess resource="erp_integration" action="list">
                <Link
                  to="/erp-integration"
                  className={buttonVariants({ variant: "outline" })}
                >
                  {locale === "th" ? "แดชบอร์ด ERP สด" : "ERP live dashboard"}
                </Link>
              </CanAccess>
            )}
            <Button
              type="button"
              variant="outline"
              size="default"
              disabled={
                (!kpis && !historyModel && !evidence.data) ||
                (remoteWorkspaceEnabled &&
                  (history.isPending || evidence.isPending))
              }
              onClick={() => void exportSummary()}
            >
              <FileSpreadsheet className="size-4" aria-hidden="true" />
              {locale === "th" ? "ส่งออก Excel" : "Export Excel"}
            </Button>
            <CanAccess resource="activities" action="create">
              <Link
                to="/field-visit"
                className={buttonVariants({
                  variant: "default",
                  size: "default",
                  className: "font-semibold",
                })}
              >
                <Plus className="size-4" aria-hidden="true" />
                {translate("ddc.field.quick_visit")}
              </Link>
            </CanAccess>
          </div>
        </header>
      )}

      {orderAccess && identity && (!reports || tab === "orders") && (
        <ManagerHome
          actor={identity.id}
          name={identity.fullName}
          from={filters.from!}
          to={filters.to!}
          day={today()}
          onRange={setRange}
          queueOnly={reports}
        />
      )}
      {(!reports || (tab === "orders" && orderAccess)) &&
        remoteWorkspaceEnabled &&
        identity &&
        evidence.data &&
        !evidence.isError && <DashboardOrderStatus report={evidence.data} />}
      {reports && tab === "forecast" && orderAccess && (
        <ForecastActualPanel simplifyEmpty />
      )}
      {(!reports || tab === "sales") && (
        <>
          {!singleReport && filterBar}
          {warnings}
          <DesignSlots page="dashboard">
            {!singleReport && (
              <section
                aria-label={t(
                  "ตัวชี้วัดตามตัวกรอง",
                  "Filtered dashboard indicators",
                )}
                className="sales-indicators"
              >
                <div className="ddc-kpi-grid sales-main-kpis">
                  {lineTotals && (
                    <KpiTile
                      icon={ShoppingBag}
                      label={t("ออเดอร์ลูกค้า", "Customer orders")}
                      value={
                        lineTotals.lineOrderCount === null
                          ? "—"
                          : count(lineTotals.lineOrderCount) +
                            t(" ออเดอร์", " orders")
                      }
                      hint={
                        lineTotals.lineUnresolved
                          ? t(
                              `ยืนยันได้ ${count(lineTotals.lineItemCount ?? 0)} รายการ · รอยืนยัน ${count(lineTotals.lineUnresolved)} รายการ`,
                              `${count(lineTotals.lineItemCount ?? 0)} matched items · ${count(lineTotals.lineUnresolved)} unresolved`,
                            )
                          : t(
                              `${count(lineTotals.lineItemCount ?? 0)} รายการ · ตามวันที่รับออเดอร์ใน CRM`,
                              `${count(lineTotals.lineItemCount ?? 0)} items · CRM order dates`,
                            )
                      }
                      source={<DashboardSourceTag kind="crm" t={t} />}
                      onClick={() => {
                        setSelectedDemand("line");
                        showSales("line");
                      }}
                    />
                  )}
                  {historyModel && historyModel.access.invoices && (
                    <KpiTile
                      icon={Wallet}
                      label={t(
                        "ยอดออกบิลสุทธิก่อน VAT",
                        "Net billed before VAT",
                      )}
                      value={
                        historyModel.totals.netInvoicedExVat === null
                          ? "—"
                          : formatMoney(
                              historyModel.totals.netInvoicedExVat,
                              locale,
                              "฿",
                            )
                      }
                      hint={
                        historyModel.totals.netInvoicedExVat === null
                          ? t(
                              "ไม่มีข้อมูลบิลที่ยืนยันได้ในช่วงและตัวกรองนี้",
                              "No verified billing for this period and filter",
                            ) +
                            " · " +
                            billWindow
                          : t(
                              `ใบแจ้งหนี้ ${count(historyModel.totals.invoiceCount ?? 0)} ใบ หักใบลดหนี้ ${count(historyModel.totals.creditNoteCount ?? 0)} ใบ`,
                              `${count(historyModel.totals.invoiceCount ?? 0)} invoices less ${count(historyModel.totals.creditNoteCount ?? 0)} credit notes`,
                            ) +
                            (historyModel.totals.invoiceCoverage === "partial"
                              ? " · " + billWindow
                              : "")
                      }
                      source={
                        billing?.status === "live" && (
                          <DashboardSourceTag
                            kind="d365"
                            asOf={billing.fetchedAt}
                            t={t}
                          />
                        )
                      }
                      onClick={() => showSales("invoices")}
                    />
                  )}
                  {kpis && canRead("companies") && (
                    <KpiTile
                      icon={Users}
                      label={translate("ddc.dashboard.customers")}
                      value={count(kpis.customers)}
                      hint={t(
                        `ทะเบียนลูกค้าปัจจุบัน · สถานะ Active ${count(kpis.activeCustomers)}`,
                        `Current register · ${count(kpis.activeCustomers)} active`,
                      )}
                      source={<DashboardSourceTag kind="crm" t={t} />}
                      to={listLink(
                        "companies",
                        kpis.customers === data?.companies.length
                          ? {}
                          : recordFilter(kpis.records.companies),
                      )}
                    />
                  )}
                  {kpis && canRead("activities") && (
                    <KpiTile
                      icon={CalendarCheck}
                      label={translate("ddc.dashboard.customer_visits")}
                      value={count(kpis.customerVisits)}
                      hint={t(
                        "กิจกรรมเข้าเยี่ยมและประชุมที่เสร็จแล้วในช่วงวันที่",
                        "Completed visits and meetings within the selected dates",
                      )}
                      source={<DashboardSourceTag kind="crm" t={t} />}
                      to={listLink(
                        "activities",
                        recordFilter(kpis.records.visits),
                      )}
                    />
                  )}
                </div>
                {isPending && (
                  <p role="status" className="text-xs text-muted-foreground">
                    {t("กำลังอ่านตัวชี้วัด CRM…", "Loading CRM indicators…")}
                  </p>
                )}
                <div className="sales-reports">
                  {((historyModel &&
                    (historyModel.totals.openOrderCount !== null ||
                      historyModel.totals.openVerifiedValue !== null ||
                      historyModel.totals.openEstimatedValue !== null)) ||
                    demand.unitTotals.size > 0 ||
                    demand.requirements !== null) && (
                    <details className="sales-secondary">
                      <summary>
                        {t(
                          "ยอด SO ค้างและความต้องการสินค้า",
                          "Open SOs and product demand",
                        )}
                      </summary>
                      <div className="ddc-kpi-grid">
                        {historyModel &&
                          historyModel.totals.openOrderCount !== null && (
                            <KpiTile
                              label={t(
                                "SO ค้างตามไฟล์ต้นทาง",
                                "Open SOs in source export",
                              )}
                              value={count(historyModel.totals.openOrderCount)}
                              hint={t(
                                `${count(historyModel.totals.openLineCount ?? 0)} รายการ ตามกำหนดส่ง · ข้อมูล ณ ${historyModel.asOf}`,
                                `${count(historyModel.totals.openLineCount ?? 0)} lines by scheduled ship date · as of ${historyModel.asOf}`,
                              )}
                              source={
                                <DashboardSourceTag
                                  kind="snapshot"
                                  asOf={historyModel.asOf}
                                  t={t}
                                />
                              }
                              onClick={() => showSales("orders")}
                            />
                          )}
                        {historyModel &&
                          historyModel.totals.openVerifiedValue !== null && (
                            <KpiTile
                              label={t(
                                "มูลค่า SO ค้างตามราคาขายย้อนหลัง",
                                "Open SO value at historical prices",
                              )}
                              value={formatMoney(
                                historyModel.totals.openVerifiedValue,
                                locale,
                                "฿",
                              )}
                              hint={t(
                                "เฉพาะบรรทัดที่มีราคาขายย้อนหลัง · ตามกำหนดส่ง",
                                "Historically priced lines · by scheduled ship date",
                              )}
                              source={
                                <DashboardSourceTag
                                  kind="snapshot"
                                  asOf={historyModel.asOf}
                                  t={t}
                                />
                              }
                              onClick={() => showSales("verified")}
                            />
                          )}
                        {historyModel &&
                          historyModel.totals.openEstimatedValue !== null && (
                            <KpiTile
                              label={t(
                                "มูลค่า SO ค้างตามราคาประมาณ",
                                "Open SO value at estimated prices",
                              )}
                              value={formatMoney(
                                historyModel.totals.openEstimatedValue,
                                locale,
                                "฿",
                              )}
                              hint={t(
                                "เฉพาะบรรทัดที่ใช้ราคาประมาณ · ตามกำหนดส่ง",
                                "Estimated-price lines · by scheduled ship date",
                              )}
                              source={
                                <DashboardSourceTag
                                  kind="snapshot"
                                  asOf={historyModel.asOf}
                                  t={t}
                                />
                              }
                              onClick={() => showSales("estimated")}
                            />
                          )}
                        {demand.unitTotals.size > 0 && (
                          <KpiTile
                            label={t(
                              "ปริมาณความต้องการจากการเยี่ยม",
                              "Quantity requested during visits",
                            )}
                            value={[...demand.unitTotals]
                              .map(([unit, total]) => count(total) + " " + unit)
                              .join(" / ")}
                            hint={t(
                              `${demand.visitParts?.length} รายการ จาก ${demand.visitCount} การเยี่ยม · ตามวันที่เยี่ยม`,
                              `${demand.visitParts?.length} lines from ${demand.visitCount} visits · by visit date`,
                            )}
                            source={<DashboardSourceTag kind="crm" t={t} />}
                            onClick={() => showDemand("visits")}
                          />
                        )}
                        {demand.requirements !== null && (
                          <KpiTile
                            label={t(
                              "ความต้องการจากแบบสำรวจลูกค้า",
                              "Customer survey requirements",
                            )}
                            value={count(demand.requirements.length)}
                            hint={t(
                              `จากลูกค้า ${count(demand.surveyCustomers)} ราย · แบบสำรวจไม่มีวันที่`,
                              `${count(demand.surveyCustomers)} customers · undated survey records`,
                            )}
                            source={<DashboardSourceTag kind="crm" t={t} />}
                            onClick={() => showDemand("survey")}
                          />
                        )}
                      </div>
                    </details>
                  )}
                  {kpis &&
                    (canRead("leads") ||
                      canRead("deals") ||
                      canRead("quotations") ||
                      canRead("action_items")) && (
                      <details className="sales-secondary">
                        <summary className="cursor-pointer text-sm font-medium">
                          {t(
                            "ติดตามลีด โอกาสขาย และใบเสนอราคา",
                            "Leads, opportunities and quotations",
                          )}
                        </summary>
                        <div className="mt-3 grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
                          {canRead("leads") &&
                            (kpis.newLeads > 0 || kpis.openLeads > 0) && (
                              <KpiTile
                                label={translate("ddc.dashboard.new_leads")}
                                value={count(kpis.newLeads)}
                                hint={t(
                                  `ลีดที่เปิดอยู่ ${count(kpis.openLeads)}`,
                                  `${count(kpis.openLeads)} open leads`,
                                )}
                                to={listLink(
                                  "leads",
                                  recordFilter(kpis.records.newLeads),
                                )}
                              />
                            )}
                          {canRead("deals") && kpis.openOpportunities > 0 && (
                            <>
                              <KpiTile
                                label={translate(
                                  "ddc.dashboard.open_opportunities",
                                )}
                                value={count(kpis.openOpportunities)}
                                hint={
                                  kpis.opportunitiesWithoutAmount
                                    ? translate(
                                        "ddc.dashboard.without_amount",
                                        {
                                          count:
                                            kpis.opportunitiesWithoutAmount,
                                        },
                                      )
                                    : undefined
                                }
                                to={listLink(
                                  "deals",
                                  recordFilter(kpis.records.openDeals),
                                )}
                              />
                              {Object.keys(kpis.estimatedPipeline).length >
                                0 && (
                                <KpiTile
                                  label={translate(
                                    "ddc.dashboard.estimated_pipeline",
                                  )}
                                  value={money(kpis.estimatedPipeline)}
                                  hint={
                                    translate(
                                      "ddc.dashboard.weighted_pipeline",
                                    ) +
                                    " · " +
                                    money(kpis.weightedPipeline)
                                  }
                                  to={listLink(
                                    "deals",
                                    recordFilter(kpis.records.openDeals),
                                  )}
                                />
                              )}
                            </>
                          )}
                          {canRead("quotations") && kpis.quotationsSent > 0 && (
                            <KpiTile
                              label={translate("ddc.dashboard.quoted_value")}
                              value={money(kpis.quotedValue)}
                              hint={
                                translate("ddc.dashboard.quotations_sent") +
                                " · " +
                                count(kpis.quotationsSent)
                              }
                              to={listLink(
                                "quotations",
                                recordFilter(kpis.records.quotations),
                              )}
                            />
                          )}
                          {canRead("quotations") &&
                            kpis.quotationConversionRate !== null && (
                              <KpiTile
                                label={translate(
                                  "ddc.dashboard.quotation_conversion",
                                )}
                                value={percent(kpis.quotationConversionRate)}
                                hint={t(
                                  "ใบเสนอราคาที่ยอมรับ / ใบเสนอราคาที่มีผลตัดสิน",
                                  "Accepted / decided quotations",
                                )}
                              />
                            )}
                          {canRead("deals") && kpis.winRate !== null && (
                            <KpiTile
                              label={translate("ddc.dashboard.win_rate")}
                              value={percent(kpis.winRate)}
                              hint={
                                t(
                                  "ชนะ / ปิดโอกาสขาย",
                                  "Won / closed opportunities",
                                ) +
                                " · " +
                                kpis.wonOpportunities +
                                " / " +
                                (kpis.wonOpportunities + kpis.lostOpportunities)
                              }
                            />
                          )}
                          {overdueCount > 0 && (
                            <KpiTile
                              alert
                              label={t(
                                "เลยนัด · งานลูกค้า ลีด และดีล",
                                "Overdue · customer tasks, leads and deals",
                              )}
                              value={count(overdueCount)}
                              hint={
                                <span className="flex flex-wrap gap-2">
                                  {(
                                    [
                                      [
                                        "action_items",
                                        t("งาน", "Tasks"),
                                        kpis.records.overdueActions,
                                      ],
                                      [
                                        "leads",
                                        t("ลีด", "Leads"),
                                        kpis.records.overdueLeads,
                                      ],
                                      [
                                        "deals",
                                        t("โอกาสขาย", "Deals"),
                                        kpis.records.overdueDeals,
                                      ],
                                    ] as const
                                  )
                                    .filter(
                                      ([resource, , ids]) =>
                                        canRead(resource) && ids.length,
                                    )
                                    .map(([resource, label, ids]) => (
                                      <Link
                                        className="underline"
                                        key={resource}
                                        to={listLink(
                                          resource,
                                          recordFilter(ids),
                                        )}
                                      >
                                        {label} {count(ids.length)}
                                      </Link>
                                    ))}
                                </span>
                              }
                            />
                          )}
                        </div>
                        {!hasPipelineData && (
                          <p className="text-sm text-muted-foreground">
                            {t(
                              "ไม่มีลีด โอกาสขาย ใบเสนอราคา หรืองานค้างที่เข้าเกณฑ์ในข้อมูลที่อ่านได้",
                              "No qualifying leads, opportunities, quotations or follow-ups in your readable records",
                            )}
                          </p>
                        )}
                        {kpis.quotationConversionRate === null &&
                          canRead("quotations") && (
                            <p className="mt-1 text-xs text-muted-foreground">
                              {t(
                                "อัตราการยอมรับจะคำนวณเมื่อมีใบเสนอราคาที่มีผลตัดสิน",
                                "The acceptance rate becomes available once a quotation has a recorded decision",
                              )}
                            </p>
                          )}
                      </details>
                    )}
                </div>
                {remoteWorkspaceEnabled && historyModel && (
                  <p className="sales-source-note">
                    {historyModel.access.invoices &&
                      t(
                        "ยอดตามวันที่ใบแจ้งหนี้และใบลดหนี้ เฉพาะบัญชีลูกค้าที่ผูก D365 ใน CRM",
                        "Invoices and credits by document date for CRM accounts linked to D365",
                      )}
                    {historyModel.access.orders && (
                      <>
                        {historyModel.access.invoices && " · "}
                        {t(
                          "SO ค้างส่งตามกำหนดส่งในไฟล์อ้างอิง ณ",
                          "Open SOs by scheduled ship date in the file dated",
                        )}{" "}
                        {dateText(historyModel.asOf, t)}
                      </>
                    )}
                    {(historyModel.totals.invoiceCoverage === "partial" ||
                      historyModel.totals.openCoverage === "partial") && (
                      <>
                        {" "}
                        ·{" "}
                        {t(
                          "เอกสารครอบคลุมบางส่วนของช่วงที่เลือก",
                          "Sources cover part of the selected period",
                        )}
                      </>
                    )}
                  </p>
                )}
              </section>
            )}

            {!singleReport && ERP_ENABLED && kpis && (
              <section
                aria-label={translate("ddc.dashboard.erp_section")}
                className="flex flex-col gap-2.5"
              >
                <div>
                  <h2 className="text-sm font-semibold">
                    {translate("ddc.dashboard.erp_section")}
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    {translate("ddc.dashboard.erp_hint")}
                  </p>
                </div>
                <div className="ddc-kpi-grid">
                  <KpiTile
                    label={translate("ddc.dashboard.confirmed_orders")}
                    value={money(kpis.confirmedOrders)}
                    to="/erp_sales_orders"
                  />
                  {!remoteWorkspaceEnabled && (
                    <KpiTile
                      label={translate("ddc.dashboard.invoiced_revenue")}
                      value={money(kpis.invoicedRevenue)}
                      to="/erp_invoices"
                    />
                  )}
                  <KpiTile
                    label={translate("ddc.dashboard.collected_revenue")}
                    value={money(kpis.collectedRevenue)}
                    to="/erp_invoices"
                  />
                  <KpiTile
                    label={translate("ddc.dashboard.retention")}
                    value={percent(kpis.customerRetentionRate)}
                    hint={translate("ddc.dashboard.retention_hint")}
                  />
                </div>
              </section>
            )}

            <div
              data-testid="dashboard-chart-pair"
              className={singleReport ? "report-focus" : "sales-charts"}
            >
              {(!singleReport || focus === "invoices") && (
                <Card
                  id="dashboard-monthly-sales"
                  tabIndex={-1}
                  className="min-w-0 gap-3"
                >
                  {!singleReport && (
                    <CardHeader className="pb-0">
                      <CardTitle className="text-base font-semibold">
                        {lineTotals
                          ? historyModel?.access.invoices
                            ? t(
                                "ยอดสั่งซื้อและยอดออกบิลรายเดือน",
                                "Monthly orders and billed sales",
                              )
                            : t("ยอดสั่งซื้อรายเดือน", "Monthly orders")
                          : t("แนวโน้มยอดขายรายเดือน", "Monthly sales trend")}
                      </CardTitle>
                      {billing?.status === "live" && (
                        <DashboardSourceTag
                          kind="d365"
                          asOf={billing.fetchedAt}
                          t={t}
                        />
                      )}
                    </CardHeader>
                  )}
                  <CardContent className="min-w-0 space-y-4">
                    {remoteWorkspaceEnabled &&
                      (historyModel ? (
                        <>
                          <DashboardSalesTrend
                            popup={singleReport}
                            initialMonth={params.get("month")}
                            model={historyModel}
                            measure={selectedMeasure}
                            onMeasureChange={setSelectedMeasure}
                          />
                          {historyModel.totals.rows.length === 0 &&
                            !lineTotals?.lineOrderCount &&
                            (historyModel.coverage.orders ||
                              historyModel.coverage.invoices) && (
                              <Button
                                variant="link"
                                onClick={() => {
                                  const ranges = [
                                    historyModel.coverage.orders,
                                    historyModel.coverage.invoices,
                                  ].filter((x) => x !== null);
                                  const start = ranges
                                    .map((x) => x.from)
                                    .sort()
                                    .at(0);
                                  const end = ranges
                                    .map((x) => x.to)
                                    .sort()
                                    .at(-1);
                                  if (start && end) setRange(start, end);
                                }}
                              >
                                {t(
                                  "ดูเอกสารทุกช่วงเวลาที่อ่านได้",
                                  "View source documents across all available dates",
                                )}
                              </Button>
                            )}
                        </>
                      ) : (
                        <p
                          role="status"
                          className="text-sm text-muted-foreground"
                        >
                          {history.isError
                            ? t(
                                "อ่านเอกสารยอดขายไม่สำเร็จ",
                                "Sales documents could not be loaded",
                              )
                            : history.data === null
                              ? t(
                                  "บัญชีนี้ไม่มีสิทธิ์อ่านเอกสารยอดขาย",
                                  "Your account has no access to sales documents",
                                )
                              : error && !data
                                ? t(
                                    "อ่านข้อมูลลูกค้าสำหรับตัวกรองไม่สำเร็จ",
                                    "Customer data for these filters could not be loaded",
                                  )
                                : t(
                                    "กำลังอ่านเอกสารยอดขาย…",
                                    "Loading sales documents…",
                                  )}
                          {history.isError && (
                            <Button
                              variant="link"
                              onClick={() => void history.refetch()}
                            >
                              {t("ลองอีกครั้ง", "Retry")}
                            </Button>
                          )}
                        </p>
                      ))}
                    {!singleReport &&
                    kpis &&
                    kpis.trend.some((point) =>
                      trendSeries.some((key) => point[key] > 0),
                    ) ? (
                      <details
                        open={!remoteWorkspaceEnabled}
                        className="border-t pt-3"
                      >
                        <summary className="cursor-pointer text-sm font-medium">
                          {t(
                            "แนวโน้มลีดและโอกาสขาย",
                            "Lead and opportunity trend",
                          )}
                        </summary>
                        <div className="mt-2 h-64 min-w-0">
                          <ResponsiveBar
                            data={kpis.trend.map((point) => ({ ...point }))}
                            keys={trendSeries}
                            indexBy="month"
                            groupMode="grouped"
                            margin={{
                              top: 12,
                              right: 12,
                              bottom: 44,
                              left: 40,
                            }}
                            padding={0.32}
                            innerPadding={2}
                            borderRadius={2}
                            colors={chartTokens.series}
                            enableLabel={false}
                            enableGridY
                            gridYValues={4}
                            axisLeft={{
                              tickSize: 0,
                              tickPadding: 8,
                              tickValues: 4,
                            }}
                            axisBottom={{ tickSize: 0, tickPadding: 8 }}
                            legendLabel={(d) =>
                              translate(`ddc.dashboard.series.${String(d.id)}`)
                            }
                            legends={[
                              {
                                dataFrom: "keys",
                                anchor: "bottom",
                                direction: "row",
                                translateY: 40,
                                itemWidth: 112,
                                itemHeight: 16,
                                symbolSize: 10,
                                symbolShape: "circle",
                              },
                            ]}
                            theme={nivoTheme}
                          />
                        </div>
                      </details>
                    ) : (
                      !remoteWorkspaceEnabled && (
                        <p className="text-sm text-muted-foreground">
                          {t(
                            "ยังไม่มีลีดหรือโอกาสขายในช่วงที่เลือก",
                            "No leads or opportunities in the selected period",
                          )}
                        </p>
                      )
                    )}
                  </CardContent>
                </Card>
              )}
              {(!singleReport || focus === "survey") && (
                <div
                  id="dashboard-product-demand"
                  tabIndex={-1}
                  className="flex min-w-0 flex-col gap-1"
                >
                  <DashboardProductDemand
                    popup={singleReport}
                    customerName={
                      singleReport && canRead("companies") && !companiesError
                        ? (id) => customerNames.get(id)
                        : undefined
                    }
                    model={demand}
                    lineOrders={lineTotals?.lineOrders}
                    lineUnresolved={lineTotals?.lineUnresolved}
                    status={demandStatus}
                    onRetry={() => void evidence.refetch()}
                    period={scopePeriod}
                    remote={remoteWorkspaceEnabled}
                    selected={selectedDemand}
                    onSelect={setSelectedDemand}
                    interest={
                      canReadInterests && kpis
                        ? kpis.productInterest.map((row) => [
                            familyName(row.productFamilyId),
                            row.count,
                          ])
                        : []
                    }
                  />
                  {remoteWorkspaceEnabled && evidence.data && (
                    <DashboardSourceTag
                      kind="evidence"
                      asOf={evidence.data.generatedAt}
                      t={t}
                    />
                  )}
                </div>
              )}
            </div>
          </DesignSlots>
        </>
      )}
      {(!reports || tab === "field") && (
        <section
          aria-label={
            locale === "th" ? "ศูนย์งานขายภาคสนาม" : "Field sales register"
          }
          className="ddc-register-sheet"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-5 py-3">
            <div className="flex flex-wrap items-baseline gap-2.5">
              <h2 className="text-sm font-semibold text-foreground">
                {locale === "th"
                  ? "กลุ่มลูกค้าภาคสนาม (Field Sales)"
                  : "Field sales customer register"}
              </h2>
              <span className="text-xs text-muted-foreground">
                {t(
                  "ทะเบียนปัจจุบัน รวมทุกช่วงเวลาและทุกกลุ่มที่บัญชีอ่านได้",
                  "Current register across all dates and groups your account can read",
                )}
              </span>
              {!companiesPending && !groupsPending && !companiesError && (
                <span className="text-xs text-muted-foreground tabular-nums">
                  {locale === "th"
                    ? "ระบุกลุ่มในทะเบียน"
                    : "Group assigned in CRM"}{" "}
                  {count(fieldSummary.totalGroupedCustomers)} /{" "}
                  {count(allCompanies.length)}
                </span>
              )}
              {!companiesPending &&
                !groupsPending &&
                !companiesError &&
                fieldSummary.ungrouped.length > 0 && (
                  <Link
                    className="text-xs underline"
                    to={listLink(
                      "companies",
                      recordFilter(fieldSummary.ungrouped),
                    )}
                  >
                    {locale === "th" ? "รอระบุกลุ่ม" : "Awaiting group"}{" "}
                    {count(fieldSummary.ungrouped.length)}
                  </Link>
                )}
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <Link
                to="/timeline"
                className={buttonVariants({
                  size: "sm",
                  variant: "ghost",
                  className:
                    "text-xs text-muted-foreground hover:text-foreground",
                })}
              >
                <Clock className="size-3.5" aria-hidden="true" />
                {translate("ddc.field.visit_timeline")}
              </Link>
              <Link
                to="/catalog"
                className={buttonVariants({
                  size: "sm",
                  variant: "ghost",
                  className:
                    "text-xs text-muted-foreground hover:text-foreground",
                })}
              >
                <Package className="size-3.5" aria-hidden="true" />
                {translate("ddc.field.part_catalog")}
              </Link>
            </div>
          </div>

          <div className="ddc-group-register">
            {customerGroups.map((g) => {
              const cnt = fieldSummary.groupCounts.get(g.code) ?? 0;
              return (
                <Link
                  key={g.code}
                  to={
                    g.optionId != null
                      ? listLink("companies", { customer_group_id: g.optionId })
                      : listLink("companies", recordFilter([]))
                  }
                  className="ddc-group-cell"
                >
                  <span className="inline-flex min-w-0 items-center gap-2 text-xs font-medium text-muted-foreground">
                    <CustomerGroupIcon
                      code={g.code}
                      className="size-4 shrink-0 text-foreground/75"
                    />
                    <span className="truncate">
                      {g.order}. {locale === "en" ? g.labelEn : g.labelTh}
                    </span>
                  </span>
                  <span className="ddc-group-cell__count">
                    {companiesPending ||
                    groupsPending ||
                    companiesError ||
                    g.optionId == null
                      ? "—"
                      : count(cnt)}
                  </span>
                </Link>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-1.5 border-t border-border bg-muted/45 px-5 py-2.5 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <Tractor className="size-3.5" aria-hidden="true" />
              {locale === "th"
                ? "จำนวนรถตามโปรไฟล์ลูกค้าล่าสุด"
                : "Fleet in latest capacity profiles"}
              <strong>
                {fieldSummary.totalVehicles === null
                  ? locale === "th"
                    ? "ยังไม่มีจำนวน"
                    : "Quantity unavailable"
                  : count(fieldSummary.totalVehicles)}
              </strong>
              <Link className="underline" to="/customer_fleets">
                {locale === "th" ? "ดูทะเบียนรถ" : "Fleet register"}
              </Link>
            </span>
            <span>
              {locale === "th"
                ? "กำลังตัดตามโปรไฟล์ (ตัน/ฤดู)"
                : "Profile capacity (tons/season)"}{" "}
              <strong>
                {fieldSummary.totalTons === null
                  ? locale === "th"
                    ? "ยังไม่มีจำนวน"
                    : "Quantity unavailable"
                  : count(fieldSummary.totalTons)}
              </strong>
            </span>
            <span>
              {locale === "th"
                ? "ความต้องการพาร์ทจากกิจกรรม"
                : "Part demand from activities"}{" "}
              <strong>
                {[...fieldSummary.demandByUnit]
                  .map(
                    ([unit, total]) =>
                      `${count(total)} ${unit || (locale === "th" ? "ไม่ระบุหน่วย" : "unit unspecified")}`,
                  )
                  .join(" / ") ||
                  (locale === "th" ? "ยังไม่มีจำนวน" : "Quantity unavailable")}
              </strong>
            </span>
          </div>
        </section>
      )}

      {remoteWorkspaceEnabled && (!reports || tab === "sources") && (
        <RealDataSnapshot actor={identity?.id} />
      )}
    </div>
  );
};
