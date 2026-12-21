import type { RaRecord } from "ra-core";
import { Link } from "react-router";
import { FieldDetails } from "./FieldLinks";
import {
  Clock3,
  Database,
  FlaskConical,
  Layers,
  Tractor,
  UsersRound,
} from "lucide-react";
import { useCustomerBilling } from "../features/field/customer360/useCustomerBilling";
import { dateText, useText } from "../features/fulfillment/presentation";
import { formatMoney, useDdcLocale } from "../ui/labels";
import "./FieldCustomer.css";

export function CustomerMetrics({
  companyId,
  fleet,
  samples,
  onPurchases,
  onFleet,
  onSamples,
}: {
  onPurchases?: () => void;
  onFleet?: () => void;
  onSamples?: () => void;
  companyId: string | number;
  fleet?: number | null;
  samples?: number;
}) {
  const locale = useDdcLocale();
  const t = useText();
  const { bill, notice, state, refresh, busy } = useCustomerBilling(companyId);
  return (
    <div className="fd-customer-metrics">
      <section>
        <h3>
          <Database />
          {t("ยอดออกบิลสุทธิ", "Net billed")}
        </h3>
        <div className="ag-hero">
          <strong>
            {bill ? "฿" + formatMoney(bill.cents / 100, locale) : "—"}
          </strong>
          <small role="status">{notice}</small>
          {bill && (
            <small>
              {t("ก่อน VAT", "Before VAT")}
              {bill.shared && t(" · ใช้รหัสร่วม", " · Shared account")}
            </small>
          )}
          {state === "unavailable" && (
            <button
              type="button"
              className="underline"
              disabled={busy}
              onClick={refresh}
            >
              {t("ลองอีกครั้ง", "Retry")}
            </button>
          )}
        </div>
        {onPurchases && (
          <button
            type="button"
            className="fd-metric-link"
            onClick={onPurchases}
          >
            {t("ดูประวัติซื้อ", "View purchases")} ›
          </button>
        )}
      </section>
      <section>
        <h3>
          <Tractor />
          {t("เครื่องจักร", "Machines")}
        </h3>
        <b>{fleet ?? "—"}</b>
        <span>{t("เครื่อง", "units")}</span>
        {onFleet && (
          <button type="button" className="fd-metric-link" onClick={onFleet}>
            {t("ดูเครื่องจักร", "View machines")} ›
          </button>
        )}
      </section>
      <section>
        <h3>
          <FlaskConical />
          {t("ตัวอย่าง", "Samples")}
        </h3>
        <b>{samples ?? "—"}</b>
        <span>{t("ตัวอย่าง", "samples")}</span>
        {onSamples && (
          <button type="button" className="fd-metric-link" onClick={onSamples}>
            {t("ดูตัวอย่าง", "View samples")} ›
          </button>
        )}
      </section>
    </div>
  );
}

export function CustomerOverview({
  companyId,
  activities,
  requirements,
  catalog,
  openTimeline,
}: {
  companyId: string | number;
  activities: RaRecord[];
  requirements: RaRecord[];
  catalog: RaRecord[];
  openTimeline: () => void;
}) {
  const locale = useDdcLocale();
  const t = useText();
  const { bill, notice } = useCustomerBilling(companyId);
  const labels = new Map<string, string>();
  const products = new Map<string, number>();
  const partIds = new Map<string, RaRecord["id"] | null>();
  for (const item of catalog) {
    if (!item.part_number) continue;
    const code = String(item.part_number);
    partIds.set(code, partIds.has(code) ? null : item.id);
  }
  for (const row of bill?.rows ?? []) {
    const part =
      row.partNumber || row.itemName || t("ไม่ระบุสินค้า", "Unspecified item");
    if (row.itemName && row.itemName !== part) labels.set(part, row.itemName);
    products.set(
      part,
      (products.get(part) ?? 0) + Math.round(row.valueExVat * 100),
    );
  }
  const ranked = [...products].sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]));
  const maximum = Math.max(1, ...ranked.map((row) => Math.abs(row[1])));
  return (
    <div className="fd-account-overview">
      <section className="ag-card">
        <h2 className="ag-caption">
          <Layers />
          {ranked.length
            ? t("ยอดออกบิลสุทธิรายสินค้า", "Net billed by product")
            : t("ความต้องการสินค้า", "Product needs")}
        </h2>
        {ranked.length ? (
          <>
            <p className="fd-note">
              {notice} · {t("ก่อน VAT", "Before VAT")}
              {bill?.shared && t(" · ใช้รหัสร่วม", " · Shared account")}
            </p>
            {ranked.map(([name, cents]) => (
              <div key={name} className="fd-account-bar">
                <b>
                  {partIds.get(name) != null ? (
                    <FieldDetails resource="products" id={partIds.get(name)!}>
                      {name}
                    </FieldDetails>
                  ) : (
                    name
                  )}
                  {labels.has(name) && <small>{labels.get(name)}</small>}
                </b>
                <div>
                  <span
                    style={{ width: (Math.abs(cents) * 100) / maximum + "%" }}
                    data-negative={cents < 0}
                  />
                </div>
                <b>฿{formatMoney(cents / 100, locale)}</b>
              </div>
            ))}
          </>
        ) : requirements.length ? (
          requirements.map((row) => (
            <div className="fd-account-need" key={row.id}>
              <b>
                <FieldDetails resource="customer_requirements" id={row.id}>
                  {row.product_family}
                </FieldDetails>
              </b>
              <span>{row.specification_raw || "—"}</span>
              <strong>{row.seasonal_usage_raw || "—"}</strong>
            </div>
          ))
        ) : (
          <p className="fd-note">
            {t(
              "ยังไม่มีข้อมูลความต้องการสินค้า",
              "No recorded product requirements",
            )}
          </p>
        )}
      </section>
      <section className="ag-card">
        <h2 className="ag-caption">
          <Clock3 />
          {t("กิจกรรมล่าสุด", "Recent activity")}
        </h2>
        {activities.length ? (
          activities.slice(0, 5).map((a) => (
            <Link
              key={a.id}
              className="fd-recent-activity"
              to={"/activities/" + encodeURIComponent(a.id) + "/show"}
            >
              <UsersRound />
              <span>
                <b>{a.subject || t("เข้าพบลูกค้า", "Visit")}</b>
                <small>{a.outcome || a.discussion}</small>
              </span>
              <time>
                {dateText(a.logged_at ?? a.start_at ?? a.created_at, t, true)}
              </time>
            </Link>
          ))
        ) : (
          <p className="fd-note">
            {t("ยังไม่มีบันทึกกิจกรรม", "No recorded activities")}
          </p>
        )}
        <button type="button" className="fd-control" onClick={openTimeline}>
          {t("ดูประวัติการเข้าพบ", "Visit history")}
        </button>
      </section>
    </div>
  );
}
