import { DesignSlots } from "@/ddc/pages/pageDesign";
import { ERP_ENABLED, ERP_READ_ENABLED } from "../featureFlags";
import { useEffect, useMemo, useState } from "react";
import { CanAccess, useGetList, useTranslate } from "ra-core";
import { useQuery } from "@tanstack/react-query";
import { Link, useSearchParams } from "react-router";
import { ResponsiveBar } from "@nivo/bar";
import {
  Clock,
  FileSpreadsheet,
  Package,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  Tractor,
} from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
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

const startOfYear = () => `${new Date().getFullYear()}-01-01`;
const today = () => new Date().toISOString().slice(0, 10);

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
  alert = false,
}: {
  label: string;
  value: string;
  hint?: string;
  to?: string;
  alert?: boolean;
}) => {
  const className = `ddc-kpi-tile ${alert ? "ddc-kpi-tile--alert" : ""}`;
  const inner = (
    <>
      <span className="text-xs font-medium text-muted-foreground">{label}</span>
      <span className="ddc-kpi-tile__value">{value}</span>
      {hint ? (
        <span className="truncate text-xs text-muted-foreground">{hint}</span>
      ) : (
        <span
          className="text-xs text-transparent select-none"
          aria-hidden="true"
        >
          &nbsp;
        </span>
      )}
    </>
  );
  return to ? (
    <Link to={to} className={className}>
      {inner}
    </Link>
  ) : (
    <div className={className}>{inner}</div>
  );
};

const FilterSelect = ({
  label,
  value,
  onChange,
  options,
  emptyLabel,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: Array<{ id: unknown; name: string }>;
  emptyLabel: string;
}) => (
  <label className="flex min-w-0 flex-col gap-1.5 text-xs">
    <span className="font-medium text-muted-foreground">{label}</span>
    <select
      className="ddc-select"
      value={value}
      onChange={(event) => onChange(event.target.value)}
    >
      <option value="">{emptyLabel}</option>
      {options.map((option) => (
        <option key={String(option.id)} value={String(option.id)}>
          {option.name}
        </option>
      ))}
    </select>
  </label>
);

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

export const DdcDashboard = () => {
  const translate = useTranslate();
  const locale = useDdcLocale();
  const dataProvider = useDdcDataProvider();
  const chartTokens = useChartThemeTokens();
  const [params, setParams] = useSearchParams();
  const [filtersOpen, setFiltersOpen] = useState(false);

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

  const activeAdvancedCount = useMemo(
    () =>
      ADVANCED_FILTER_KEYS.reduce(
        (acc, key) => acc + (params.get(key) ? 1 : 0),
        0,
      ),
    [params],
  );

  const hasAnyParamFilter = useMemo(
    () => FILTER_KEYS.some((key) => Boolean(params.get(key))),
    [params],
  );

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
    queryKey: ["ddc", "dashboard"],
    queryFn: () => dataProvider.getDashboardData(),
  });
  const kpis = useMemo(
    () => (data ? computeKpis(data, filters, today()) : null),
    [data, filters],
  );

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
  const { groups: customerGroups, resolveForCompany } =
    useCustomerGroupOptions();
  const { data: allCompanies = [] } = useGetList("companies", {
    pagination: { page: 1, perPage: 2000 },
    sort: { field: "id", order: "ASC" },
  });

  const companyFilter = useMemo(() => {
    const f: Record<string, unknown> = {};
    if (filters.businessModelId) f.business_model_id = filters.businessModelId;
    if (filters.salesChannelId) f.sales_channel_id = filters.salesChannelId;
    if (filters.territoryId) f.territory_id = filters.territoryId;
    if (filters.country) f.country = filters.country;
    if (filters.salesId) f.sales_id = filters.salesId;
    if (filters.lifecycleStatusId)
      f.lifecycle_status_id = filters.lifecycleStatusId;
    if (filters.categoryId) f.category_id = filters.categoryId;
    return f;
  }, [filters]);

  const hasCompanyFilter = Object.keys(companyFilter).length > 0;

  const filteredCompanyIds = useMemo(() => {
    if (!hasCompanyFilter) return null;
    return allCompanies
      .filter((c) => {
        if (
          filters.businessModelId &&
          String(c.business_model_id ?? "") !== String(filters.businessModelId)
        )
          return false;
        if (
          filters.salesChannelId &&
          String(c.sales_channel_id ?? "") !== String(filters.salesChannelId)
        )
          return false;
        if (
          filters.territoryId &&
          String(c.territory_id ?? "") !== String(filters.territoryId)
        )
          return false;
        if (
          filters.country &&
          String(c.country ?? "").toLowerCase() !==
            String(filters.country).toLowerCase()
        )
          return false;
        if (
          filters.salesId &&
          String(c.sales_id ?? "") !== String(filters.salesId)
        )
          return false;
        if (
          filters.lifecycleStatusId &&
          String(c.lifecycle_status_id ?? "") !==
            String(filters.lifecycleStatusId)
        )
          return false;
        if (
          filters.categoryId &&
          String(c.category_id ?? "") !== String(filters.categoryId)
        )
          return false;
        return true;
      })
      .map((c) => String(c.id));
  }, [allCompanies, filters, hasCompanyFilter]);

  const dealsFilter: Record<string, unknown> = {
    ...(filters.salesId ? { sales_id: filters.salesId } : {}),
    ...(filteredCompanyIds !== null
      ? filteredCompanyIds.length > 0
        ? { "company_id@in": `(${filteredCompanyIds.join(",")})` }
        : { company_id: "__none__" }
      : {}),
  };

  const periodFilter = (
    dateField: string,
    extra: Record<string, unknown> = {},
  ): Record<string, unknown> => ({
    ...extra,
    ...(filters.from ? { [`${dateField}@gte`]: filters.from } : {}),
    ...(filters.to
      ? { [`${dateField}@lte`]: `${filters.to}T23:59:59.999Z` }
      : {}),
    ...(filters.salesId ? { sales_id: filters.salesId } : {}),
    ...(filteredCompanyIds !== null
      ? filteredCompanyIds.length > 0
        ? { "company_id@in": `(${filteredCompanyIds.join(",")})` }
        : { company_id: "__none__" }
      : {}),
  });
  const { data: allCapacities = [] } = useGetList(
    "customer_capacity_profiles",
    {
      pagination: { page: 1, perPage: 1000 },
      sort: { field: "updated_at", order: "DESC" },
    },
  );
  const { data: allActivityProducts = [] } = useGetList("activity_products", {
    pagination: { page: 1, perPage: 2000 },
    sort: { field: "id", order: "DESC" },
  });

  const fieldSummary = useMemo(() => {
    const groupCounts = new Map<string, number>();
    for (const c of allCompanies) {
      const code = resolveForCompany(c).group?.code;
      if (code) groupCounts.set(code, (groupCounts.get(code) ?? 0) + 1);
    }
    const latestCapByCompany = new Map<
      string,
      (typeof allCapacities)[number]
    >();
    for (const cap of allCapacities) {
      const cid = String(cap.company_id);
      if (!latestCapByCompany.has(cid)) latestCapByCompany.set(cid, cap);
    }
    let totalVehicles = 0;
    let totalTons = 0;
    for (const cap of latestCapByCompany.values()) {
      totalVehicles += Number(cap.total_vehicles ?? 0);
      totalTons += Number(cap.total_tons_per_season ?? 0);
    }
    const totalRequestedParts = allActivityProducts.reduce(
      (sum, row) => sum + Number(row.quantity ?? 0),
      0,
    );
    const totalGroupedCustomers = Array.from(groupCounts.values()).reduce(
      (sum, n) => sum + n,
      0,
    );
    return {
      groupCounts,
      totalVehicles,
      totalTons,
      verifiedCapacityCompanies: latestCapByCompany.size,
      totalRequestedParts,
      totalGroupedCustomers,
    };
  }, [allCompanies, allCapacities, allActivityProducts, resolveForCompany]);

  const familyName = (id: unknown) =>
    families.find((f) => String(f.id) === String(id))?.name ?? String(id);

  const money = (value: MoneyByCurrency | null) => {
    if (value === null) return translate("ddc.dashboard.not_available");
    const entries = Object.entries(value);
    return entries.length
      ? entries
          .map(([currency, amount]) => formatMoney(amount, locale, currency))
          .join(" / ")
      : formatMoney(0, locale);
  };
  const percent = (value: number | null) =>
    value === null
      ? "N/A"
      : `${value.toLocaleString(locale === "th" ? "th-TH" : "en-US")}%`;
  const count = (value: number) =>
    value.toLocaleString(locale === "th" ? "th-TH" : "en-US");

  const emptyOptionLabel = locale === "th" ? "ทั้งหมด" : "All";

  if (error) {
    return (
      <div className="py-6">
        <div role="alert" className="ddc-banner-error rounded-lg p-4 text-sm">
          {String(error)}
        </div>
      </div>
    );
  }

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
        ["ddc.dashboard.overdue", count(kpis.overdueFollowUps)],
        ["ddc.dashboard.confirmed_orders", money(kpis.confirmedOrders)],
        ["ddc.dashboard.invoiced_revenue", money(kpis.invoicedRevenue)],
        ["ddc.dashboard.collected_revenue", money(kpis.collectedRevenue)],
        ["ddc.dashboard.retention", percent(kpis.customerRetentionRate)],
      ].filter(
        ([key]) =>
          ERP_ENABLED ||
          ![
            "ddc.dashboard.confirmed_orders",
            "ddc.dashboard.invoiced_revenue",
            "ddc.dashboard.collected_revenue",
            "ddc.dashboard.retention",
          ].includes(key),
      )
    : [];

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

  return (
    <div className="ddc-dashboard flex flex-col gap-5 py-5">
      {/* Page Title & Primary Action Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h1>{translate("ddc.dashboard.title")}</h1>
          <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">
            {locale === "th"
              ? `ช่วงข้อมูล ${filters.from} ถึง ${filters.to}`
              : `Period ${filters.from} to ${filters.to}`}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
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
            disabled={!kpis}
            onClick={() =>
              downloadXlsx(
                [
                  { key: "metric", header: translate("ddc.dashboard.metric") },
                  { key: "value", header: translate("ddc.dashboard.value") },
                ],
                [
                  {
                    metric: translate("ddc.dashboard.period"),
                    value: `${filters.from} to ${filters.to}`,
                  },
                  ...rows.map(([key, value]) => ({
                    metric: translate(key),
                    value,
                  })),
                ],
                `ddc-dashboard-${today()}.xlsx`,
              )
            }
          >
            <FileSpreadsheet className="size-4" aria-hidden="true" />
            {translate("ddc.import.export_excel")}
          </Button>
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
        </div>
      </div>

      {/* Signature Object: 5-Group Field Sales Register (Single Ruled Sheet) */}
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
            {fieldSummary.totalGroupedCustomers > 0 && (
              <span className="text-xs text-muted-foreground tabular-nums">
                {locale === "th"
                  ? `จัดกลุ่มแล้ว ${count(fieldSummary.totalGroupedCustomers)} ราย`
                  : `${count(fieldSummary.totalGroupedCustomers)} grouped accounts`}
              </span>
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
                    : listLink("companies", {})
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
                <span className="ddc-group-cell__count">{count(cnt)}</span>
              </Link>
            );
          })}
        </div>

        {(fieldSummary.totalVehicles > 0 ||
          fieldSummary.totalTons > 0 ||
          fieldSummary.totalRequestedParts > 0) && (
          <div className="flex flex-wrap items-center gap-x-6 gap-y-1.5 border-t border-border bg-muted/45 px-5 py-2.5 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <Tractor className="size-3.5 text-primary" aria-hidden="true" />
              {locale === "th" ? "ฐานรถยืนยันภาคสนาม" : "Field-verified fleet"}
              <strong className="font-semibold text-foreground tabular-nums">
                {fieldSummary.verifiedCapacityCompanies > 0
                  ? `${count(fieldSummary.totalVehicles)} ${locale === "th" ? "คัน" : "units"}`
                  : locale === "th"
                    ? "ยังไม่มีข้อมูลยืนยัน"
                    : "Not yet verified"}
              </strong>
              {fieldSummary.verifiedCapacityCompanies === 0 && (
                <Link
                  to="/customer_fleets"
                  className="underline underline-offset-2 hover:text-foreground"
                >
                  {locale === "th" ? "(ดูทะเบียนนำเข้า)" : "(view import)"}
                </Link>
              )}
            </span>
            <span className="inline-flex items-center gap-1.5">
              {locale === "th"
                ? "กำลังตัดยืนยันภาคสนาม/ฤดู"
                : "Verified harvest capacity/season"}
              <strong className="font-semibold text-foreground tabular-nums">
                {fieldSummary.verifiedCapacityCompanies > 0
                  ? `${count(fieldSummary.totalTons)} ${locale === "th" ? "ตัน" : "tons"}`
                  : locale === "th"
                    ? "ยังไม่มีข้อมูลยืนยัน"
                    : "Not yet verified"}
              </strong>
            </span>
            <span className="inline-flex items-center gap-1.5">
              {locale === "th"
                ? "ความต้องการพาร์ทหน้างาน (ยอดสะสม)"
                : "Field part demand (cumulative)"}
              <strong className="font-semibold text-foreground tabular-nums">
                {count(fieldSummary.totalRequestedParts)}{" "}
                {locale === "th" ? "ชิ้น" : "pcs"}
              </strong>
            </span>
          </div>
        )}
      </section>

      {/* Compact Inline Filter Bar + Collapsible Advanced Filters */}
      <section
        aria-label={
          locale === "th" ? "ตัวกรองข้อมูลแดชบอร์ด" : "Dashboard filters"
        }
        className="space-y-2.5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex items-center gap-2 text-xs text-muted-foreground">
              <span className="font-medium whitespace-nowrap">
                {translate("ddc.dashboard.from")}
              </span>
              <Input
                type="date"
                aria-label={translate("ddc.dashboard.from")}
                value={filters.from ?? ""}
                max={filters.to ?? undefined}
                onChange={(e) => setFilter("from", e.target.value)}
                className="w-38"
              />
            </label>
            <label className="inline-flex items-center gap-2 text-xs text-muted-foreground">
              <span className="font-medium whitespace-nowrap">
                {translate("ddc.dashboard.to")}
              </span>
              <Input
                type="date"
                aria-label={translate("ddc.dashboard.to")}
                value={filters.to ?? ""}
                min={filters.from ?? undefined}
                onChange={(e) => setFilter("to", e.target.value)}
                className="w-38"
              />
            </label>
            {isDateRangeReversed ? (
              <span
                role="alert"
                className="text-xs font-medium text-amber-700 dark:text-amber-300"
              >
                {locale === "th"
                  ? "วันที่เริ่มต้นอยู่หลังวันที่สิ้นสุด ระบบปรับช่วงให้อัตโนมัติแล้ว"
                  : "Start date was after end date; range auto-adjusted."}
              </span>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant={
                filtersOpen || activeAdvancedCount > 0 ? "secondary" : "outline"
              }
              size="default"
              aria-expanded={filtersOpen}
              onClick={() => setFiltersOpen((open) => !open)}
            >
              <SlidersHorizontal className="size-3.5" aria-hidden="true" />
              <span>
                {locale === "th" ? "ตัวกรองเพิ่มเติม" : "More filters"}
              </span>
              {activeAdvancedCount > 0 ? (
                <span className="ml-0.5 inline-flex min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-[11px] font-semibold text-primary-foreground tabular-nums">
                  {activeAdvancedCount}
                </span>
              ) : null}
            </Button>
            {hasAnyParamFilter ? (
              <Button
                type="button"
                variant="ghost"
                size="default"
                onClick={() =>
                  setParams(new URLSearchParams(), { replace: true })
                }
              >
                <RotateCcw className="size-3.5" aria-hidden="true" />
                {translate("ra.navigation.clear_filters")}
              </Button>
            ) : null}
          </div>
        </div>

        {filtersOpen ? (
          <div className="rounded-lg border border-border bg-card p-4 shadow-(--shadow-card)">
            <div className="grid grid-cols-1 gap-x-4 gap-y-3.5 sm:grid-cols-2 lg:grid-cols-4">
              <FilterSelect
                label={translate("ddc.dashboard.business_model")}
                value={params.get("businessModelId") ?? ""}
                onChange={(v) => setFilter("businessModelId", v)}
                options={businessModels}
                emptyLabel={emptyOptionLabel}
              />
              <FilterSelect
                label={translate("ddc.dashboard.product_family")}
                value={params.get("productFamilyId") ?? ""}
                onChange={(v) => setFilter("productFamilyId", v)}
                options={families}
                emptyLabel={emptyOptionLabel}
              />
              <FilterSelect
                label={translate("ddc.dashboard.sales_channel")}
                value={params.get("salesChannelId") ?? ""}
                onChange={(v) => setFilter("salesChannelId", v)}
                options={channels}
                emptyLabel={emptyOptionLabel}
              />
              <FilterSelect
                label={translate("ddc.dashboard.territory")}
                value={params.get("territoryId") ?? ""}
                onChange={(v) => setFilter("territoryId", v)}
                options={territories}
                emptyLabel={emptyOptionLabel}
              />
              <label className="flex min-w-0 flex-col gap-1.5 text-xs">
                <span className="font-medium text-muted-foreground">
                  {translate("ddc.dashboard.country")}
                </span>
                <Input
                  value={params.get("country") ?? ""}
                  placeholder="TH"
                  onChange={(e) => setFilter("country", e.target.value)}
                />
              </label>
              <FilterSelect
                label={translate("ddc.dashboard.salesperson")}
                value={params.get("salesId") ?? ""}
                onChange={(v) => setFilter("salesId", v)}
                options={sales}
                emptyLabel={emptyOptionLabel}
              />
              <FilterSelect
                label={translate("ddc.dashboard.customer_status")}
                value={params.get("lifecycleStatusId") ?? ""}
                onChange={(v) => setFilter("lifecycleStatusId", v)}
                options={lifecycle}
                emptyLabel={emptyOptionLabel}
              />
              <FilterSelect
                label={translate("ddc.dashboard.customer_category")}
                value={params.get("categoryId") ?? ""}
                onChange={(v) => setFilter("categoryId", v)}
                options={categories}
                emptyLabel={emptyOptionLabel}
              />
            </div>
          </div>
        ) : null}
      </section>

      {/* Executive KPI Ledger & Supporting Charts */}
      {isPending || !kpis ? (
        <div
          aria-busy="true"
          aria-label={translate("ra.page.loading")}
          className="ddc-kpi-grid"
        >
          {Array.from({ length: 8 }).map((_, idx) => (
            <div
              key={idx}
              className="ddc-kpi-tile h-24 animate-pulse bg-muted/60"
            />
          ))}
        </div>
      ) : (
        <>
          {data?.truncated ? (
            <p className="ddc-banner-warning rounded-lg px-4 py-2.5 text-xs font-medium">
              {translate("ddc.dashboard.truncated")}
            </p>
          ) : null}
          <DesignSlots page="dashboard">
            <section
              aria-label={translate("ddc.dashboard.sales_section")}
              className="ddc-kpi-grid"
            >
              <KpiTile
                label={translate("ddc.dashboard.customers")}
                value={count(kpis.customers)}
                hint={`${translate("ddc.dashboard.active_customers")}: ${count(kpis.activeCustomers)}`}
                to={listLink("companies", companyFilter)}
              />
              <KpiTile
                label={translate("ddc.dashboard.new_leads")}
                value={count(kpis.newLeads)}
                hint={`${translate("ddc.dashboard.open_leads")}: ${count(kpis.openLeads)}`}
                to={listLink(
                  "leads",
                  periodFilter("created_at", { status: "new" }),
                )}
              />
              <KpiTile
                label={translate("ddc.dashboard.open_opportunities")}
                value={count(kpis.openOpportunities)}
                hint={
                  kpis.opportunitiesWithoutAmount
                    ? translate("ddc.dashboard.without_amount", {
                        count: kpis.opportunitiesWithoutAmount,
                      })
                    : undefined
                }
                to={listLink("deals", dealsFilter)}
              />
              <KpiTile
                label={translate("ddc.dashboard.overdue")}
                value={count(kpis.overdueFollowUps)}
                alert={kpis.overdueFollowUps > 0}
                to={listLink("action_items", {
                  status: "open",
                  "due_date@lt": today(),
                  ...(filters.salesId ? { sales_id: filters.salesId } : {}),
                })}
              />
              <KpiTile
                label={translate("ddc.dashboard.estimated_pipeline")}
                value={money(kpis.estimatedPipeline)}
                hint={`${translate("ddc.dashboard.weighted_pipeline")}: ${money(kpis.weightedPipeline)}`}
                to={listLink("deals", dealsFilter)}
              />
              <KpiTile
                label={translate("ddc.dashboard.quoted_value")}
                value={money(kpis.quotedValue)}
                hint={`${translate("ddc.dashboard.quotations_sent")}: ${count(kpis.quotationsSent)}`}
                to={listLink(
                  "quotations",
                  periodFilter("quotation_date", { status: "sent" }),
                )}
              />
              <KpiTile
                label={translate("ddc.dashboard.quotation_conversion")}
                value={percent(kpis.quotationConversionRate)}
                hint={`${translate("ddc.dashboard.win_rate")}: ${percent(kpis.winRate)} (${kpis.wonOpportunities}/${kpis.wonOpportunities + kpis.lostOpportunities})`}
              />
              <KpiTile
                label={translate("ddc.dashboard.customer_visits")}
                value={count(kpis.customerVisits)}
                hint={`${translate("ddc.dashboard.completed_activities")}: ${count(kpis.completedActivities)}`}
                to={listLink(
                  "activities",
                  periodFilter("start_at", { status: "completed" }),
                )}
              />
            </section>

            {ERP_ENABLED && (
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
                  <KpiTile
                    label={translate("ddc.dashboard.invoiced_revenue")}
                    value={money(kpis.invoicedRevenue)}
                    to="/erp_invoices"
                  />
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

            <div className="grid gap-4 lg:grid-cols-2">
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-semibold">
                    {translate("ddc.dashboard.trend")}
                  </CardTitle>
                </CardHeader>
                <CardContent className="h-72">
                  {kpis.trend.length ? (
                    <ResponsiveBar
                      data={kpis.trend.map((point) => ({ ...point }))}
                      keys={["leads", "opportunities", "won"]}
                      indexBy="month"
                      groupMode="grouped"
                      margin={{ top: 12, right: 12, bottom: 44, left: 40 }}
                      padding={0.32}
                      innerPadding={2}
                      borderRadius={2}
                      colors={chartTokens.series}
                      enableLabel={false}
                      enableGridY
                      gridYValues={4}
                      axisLeft={{ tickSize: 0, tickPadding: 8, tickValues: 4 }}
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
                  ) : (
                    <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
                      {translate("ddc.common.no_records")}
                    </div>
                  )}
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-semibold">
                    {translate("ddc.dashboard.product_interest")}
                  </CardTitle>
                </CardHeader>
                <CardContent className="h-72">
                  {kpis.productInterest.length ? (
                    <ResponsiveBar
                      data={kpis.productInterest.slice(0, 10).map((row) => ({
                        family: familyName(row.productFamilyId),
                        count: row.count,
                      }))}
                      keys={["count"]}
                      indexBy="family"
                      layout="horizontal"
                      margin={{ top: 8, right: 20, bottom: 28, left: 140 }}
                      padding={0.34}
                      borderRadius={2}
                      colors={[chartTokens.series[2]]}
                      enableLabel={false}
                      enableGridX
                      enableGridY={false}
                      gridXValues={4}
                      axisLeft={{ tickSize: 0, tickPadding: 8 }}
                      axisBottom={{
                        tickSize: 0,
                        tickPadding: 8,
                        tickValues: 4,
                      }}
                      theme={nivoTheme}
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
                      {translate("ddc.common.no_records")}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </DesignSlots>
        </>
      )}
    </div>
  );
};
