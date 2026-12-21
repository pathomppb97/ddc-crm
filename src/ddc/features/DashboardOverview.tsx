import { useState } from "react";
import { periodRange } from "./managerHome/period";
import { Link } from "react-router";
import { useTranslate } from "ra-core";
import {
  ArrowUpRight,
  CalendarDays,
  ChevronDown,
  RotateCcw,
  SlidersHorizontal,
  Truck,
  X,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import type { DashboardEvidenceResponse } from "../domain/dashboardEvidenceTypes";
import { useText } from "./fulfillment/presentation";

const stages = [
  ["openOrders", "open", "งานเปิด", "Open"],
  ["ordersOnHold", "hold", "พักงาน", "On hold"],
  ["prSubmitted", "approval", "รออนุมัติ PR", "PR pending"],
  ["ordersInTransit", "transit", "กำลังขนส่ง", "In transit"],
  ["ordersOverdue", "late", "เกินกำหนด", "Overdue"],
] as const;

export function DashboardOrderStatus({
  report,
}: {
  report: DashboardEvidenceResponse;
}) {
  const t = useText();
  const source = report.sources.find((row) => row.key === "fulfillment");
  if (source?.count == null || !source.count) return null;
  const links = stages.flatMap(([key, status, th, en]) => {
    const metric = report.metrics.find(
      (row) => row.key === key && row.source === "fulfillment",
    );
    if (metric?.value == null) return [];
    const value = metric.value.toLocaleString(t("th-TH", "en-GB"));
    return [
      <Link
        key={key}
        className="sales-work-link"
        to={"/fulfillment?status=" + status}
        data-state={metric.value > 0 ? status : undefined}
        aria-label={t(th, en) + " " + value}
      >
        <span>{t(th, en)}</span>
        <strong>{value}</strong>
      </Link>,
    ];
  });
  if (!links.length) return null;
  return (
    <nav
      className="sales-work"
      aria-label={t(
        "ติดตามการส่งมอบทุกช่วงเวลา",
        "Fulfillment across all dates",
      )}
    >
      <Link to="/fulfillment" className="sales-work-title">
        <Truck aria-hidden="true" />
        <span>
          <strong>
            {t("งานส่งมอบ", "Fulfillment")} <ArrowUpRight aria-hidden="true" />
          </strong>
          <small>
            {source.scope === "own"
              ? t("งานของฉัน · ทุกช่วงเวลา", "My orders · All dates")
              : t("ทุกช่วงเวลา", "All dates")}
          </small>
        </span>
      </Link>
      <div className="sales-work-list">{links}</div>
    </nav>
  );
}

export type FilterGroup = readonly [
  (
    | "businessModelId"
    | "productFamilyId"
    | "territoryId"
    | "salesChannelId"
    | "salesId"
    | "lifecycleStatusId"
    | "categoryId"
  ),
  string,
  readonly { id: unknown; name: string }[],
];

type Dimension = FilterGroup[0] | "country";
type Range = "month" | "previous" | "quarter" | "year";

export function DashboardFilters({
  groups,
  params,
  day,
  from,
  to,
  reversed,
  onFilter,
  onRange,
  onClear,
  includeQuarter = false,
}: {
  includeQuarter?: boolean;
  groups: readonly FilterGroup[];
  params: URLSearchParams;
  day: string;
  from: string;
  to: string;
  reversed: boolean;
  onFilter: (key: Dimension | "from" | "to", value: string) => void;
  onRange: (from: string, to: string) => void;
  onClear: () => void;
}) {
  const t = useText();
  const translate = useTranslate();
  const [open, setOpen] = useState(false);
  const [selectedRange, setSelectedRange] = useState<Range>("year");
  const first = day.slice(0, 8) + "01";
  const prior = new Date(Date.parse(first + "T00:00:00Z") - 86_400_000)
    .toISOString()
    .slice(0, 10);
  const periods: [Range, string, string, string][] = [
    ["month", t("เดือนนี้", "This month"), first, day],
    ["previous", t("เดือนก่อน", "Last month"), prior.slice(0, 8) + "01", prior],
    ["year", t("ปีนี้", "This year"), day.slice(0, 4) + "-01-01", day],
  ];
  if (includeQuarter)
    periods.splice(2, 0, [
      "quarter",
      t("ไตรมาสนี้", "This quarter"),
      periodRange("quarter", day).from,
      day,
    ]);
  const matches = periods.filter(
    ([, , start, end]) => from === start && to === end,
  );
  const activeRange =
    matches.find(([key]) => key === selectedRange)?.[0] ?? matches[0]?.[0];
  const active: { key: Dimension; label: string; name: string }[] = [];
  for (const [key, label, options] of groups) {
    const id = params.get(key);
    if (id)
      active.push({
        key,
        label: translate("ddc.dashboard." + label),
        name: options.find((option) => String(option.id) === id)?.name ?? id,
      });
  }
  const country = params.get("country");
  if (country)
    active.push({
      key: "country",
      label: translate("ddc.dashboard.country"),
      name: country,
    });
  const moreCount = active.filter((item) => item.key !== "categoryId").length;
  const category = groups.find(([key]) => key === "categoryId");
  const [custom, setCustom] = useState(false);
  function dropdown([key, label, options]: FilterGroup) {
    const heading = translate("ddc.dashboard." + label);
    const current = params.get(key) ?? "";
    return (
      <label key={key}>
        <span>{heading}</span>
        <select
          aria-label={heading}
          className="ddc-select"
          value={current}
          onChange={(event) => onFilter(key, event.target.value)}
        >
          <option value="">
            {key === "categoryId"
              ? t("ทุกประเภทลูกค้า", "All customer types")
              : t("ทั้งหมด", "All")}
          </option>
          {current && !options.some((o) => String(o.id) === current) && (
            <option value={current}>{current}</option>
          )}
          {options.map((option) => (
            <option key={String(option.id)} value={String(option.id)}>
              {option.name}
            </option>
          ))}
        </select>
      </label>
    );
  }
  const formatDate = (value: string) => {
    const date = new Date(value + "T00:00:00Z");
    return Number.isNaN(date.valueOf())
      ? value
      : date.toLocaleDateString(t("th-TH", "en-GB"), {
          day: "numeric",
          month: "short",
          year: "numeric",
          timeZone: "Asia/Bangkok",
        });
  };
  return (
    <section
      aria-label={t("ตัวกรองข้อมูลแดชบอร์ด", "Dashboard filters")}
      className="sales-filters"
    >
      <div className="sales-filter-row">
        <div
          className="sales-presets"
          role="group"
          aria-label={t("ช่วงเวลารายงาน", "Report period")}
        >
          {periods.map(([key, label, start, end]) => (
            <button
              type="button"
              key={key}
              aria-pressed={key === activeRange}
              onClick={() => {
                setCustom(false);
                setSelectedRange(key);
                onRange(start, end);
              }}
            >
              {label}
            </button>
          ))}
        </div>
        <button
          type="button"
          className="sales-date-toggle"
          aria-expanded={custom}
          aria-controls="sales-dashboard-dates"
          onClick={() => setCustom(!custom)}
        >
          <CalendarDays aria-hidden="true" />
          {formatDate(from)} – {formatDate(to)}
          <ChevronDown aria-hidden="true" />
        </button>
        {category && <div className="sales-category">{dropdown(category)}</div>}
        <button
          type="button"
          className="sales-more"
          aria-expanded={open}
          aria-controls="sales-dashboard-more"
          onClick={() => setOpen(!open)}
        >
          <SlidersHorizontal aria-hidden="true" />
          {t("ตัวกรองเพิ่มเติม", "More filters")}
          {moreCount > 0 && <strong>{moreCount}</strong>}
        </button>
      </div>
      <div className="sales-dates" id="sales-dashboard-dates" hidden={!custom}>
        <label>
          <span>{translate("ddc.dashboard.from")}</span>
          <Input
            type="date"
            aria-label={translate("ddc.dashboard.from")}
            value={from}
            max={to}
            onChange={(event) => onFilter("from", event.target.value)}
          />
        </label>
        <label>
          <span>{translate("ddc.dashboard.to")}</span>
          <Input
            type="date"
            aria-label={translate("ddc.dashboard.to")}
            value={to}
            min={from}
            onChange={(event) => onFilter("to", event.target.value)}
          />
        </label>
      </div>
      {reversed && (
        <p role="alert" className="ddc-banner-warning">
          {t(
            "ระบบสลับวันเริ่มต้นและวันสิ้นสุดให้แล้ว",
            "The start and end dates were reversed and have been reordered.",
          )}
        </p>
      )}
      <div className="sales-more-grid" id="sales-dashboard-more" hidden={!open}>
        {groups.filter(([key]) => key !== "categoryId").map(dropdown)}
        <label>
          <span>{translate("ddc.dashboard.country")}</span>
          <Input
            value={country ?? ""}
            placeholder="TH"
            onChange={(event) => onFilter("country", event.target.value)}
          />
        </label>
      </div>
      {(active.length > 0 || params.get("from") || params.get("to")) && (
        <div className="sales-filter-tags">
          {active.map(({ key, label, name }) => (
            <button
              type="button"
              key={key}
              onClick={() => onFilter(key, "")}
              aria-label={
                t("ลบตัวกรอง", "Remove filter") + " " + label + " " + name
              }
            >
              {label} · {name} <X aria-hidden="true" />
            </button>
          ))}
          <button
            className="sales-reset"
            type="button"
            onClick={() => {
              setCustom(false);
              setSelectedRange("year");
              onClear();
            }}
          >
            <RotateCcw aria-hidden="true" />
            {translate("ra.navigation.clear_filters")}
          </button>
        </div>
      )}
    </section>
  );
}
