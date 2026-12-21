import { useForecastActual, qty } from "../../forecastActual/useForecastActual";
import { useText } from "../../fulfillment/presentation";
import { toTelHref } from "../../../domain/fieldSales";
import { formatThaiDate } from "../../../ui/thaiDate";
import { useDdcLocale } from "../../../ui/labels";
import { fleetSummary, hitPercent, mainContacts } from "./c360View";

type AnyRecord = Record<string, any>;

/** Right column of Customer 360: Forecast vs Actual, main contacts, fleet. */
export function C360Aside({
  companyId,
  canReadOrders,
  contacts,
  latestCapacity,
  excelFleets,
}: {
  companyId: string | number;
  canReadOrders: boolean;
  contacts: AnyRecord[];
  latestCapacity: AnyRecord | undefined;
  excelFleets: AnyRecord[];
}) {
  const t = useText();
  const locale = useDdcLocale();
  const people = mainContacts(contacts);
  const fleet = fleetSummary(latestCapacity, excelFleets);
  return (
    <aside
      aria-label={t("สรุปลูกค้า", "Customer summary")}
      className="space-y-3"
    >
      {canReadOrders && <ForecastCard companyId={String(companyId)} />}
      <section className="c360-card space-y-2 p-4">
        <h2 className="text-sm font-semibold">
          {t("ผู้ติดต่อหลัก", "Main contacts")}
        </h2>
        {people.length === 0 ? (
          <p className="c360-muted text-sm">
            {t("ยังไม่มีผู้ติดต่อ", "No contacts yet")}
          </p>
        ) : (
          <ul className="space-y-1">
            {people.map((p) => {
              const tel = toTelHref(p.phone);
              return (
                <li
                  key={p.id}
                  className="flex min-h-11 items-center justify-between gap-2 text-sm"
                >
                  <span className="min-w-0 truncate">
                    {p.name || "—"}
                    {p.role && <span className="c360-muted"> · {p.role}</span>}
                  </span>
                  {tel && (
                    <a className="c360-link shrink-0 font-medium" href={tel}>
                      {p.phone}
                    </a>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>
      <section className="c360-card space-y-1.5 p-4">
        <h2 className="text-sm font-semibold">
          {t("กองรถตัดอ้อย", "Harvester fleet")}
        </h2>
        {fleet ? (
          <>
            <p className="text-sm">{fleet.text}</p>
            <p className="c360-muted text-xs">
              {fleet.source === "survey"
                ? `${t("แหล่ง: สำรวจภาคสนาม", "Source: field survey")}${fleet.ref ? " " + formatThaiDate(fleet.ref, locale) : ""}`
                : `${t("แหล่ง: ข้อมูลอ้างอิงจาก Excel", "Source: Excel reference data")}${fleet.ref ? " · #" + fleet.ref : ""}`}
            </p>
          </>
        ) : (
          <p className="c360-muted text-sm">
            {t("ยังไม่มีข้อมูลกองรถ", "No fleet data yet")}
          </p>
        )}
      </section>
    </aside>
  );
}

function ForecastCard({ companyId }: { companyId: string }) {
  const t = useText();
  // Same query key as the Forecast tab's default grouping, so it is shared.
  const query = useForecastActual({ group: "item", companyId });
  const totals = query.data?.totals;
  const pct = hitPercent(totals?.hitRate);
  return (
    <section className="c360-card space-y-2 p-4">
      <h2 className="text-sm font-semibold">
        {t("Forecast vs Actual ลูกค้านี้", "Forecast vs Actual")}
      </h2>
      {query.isError ? (
        <p className="c360-muted text-sm">
          {t("อ่านข้อมูลไม่ได้", "Could not load")}
        </p>
      ) : !totals ? (
        <p className="c360-muted text-sm">
          {query.isLoading ? t("กำลังโหลด…", "Loading…") : "—"}
        </p>
      ) : pct == null ? (
        <p className="c360-muted text-sm">
          {t("ยังไม่มี Forecast", "No forecast yet")}
        </p>
      ) : (
        <>
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-2xl font-bold">{pct}%</span>
            <span className="c360-muted text-sm">
              {qty(totals.actual)} / {qty(totals.forecast)}
            </span>
          </div>
          <div
            className="c360-bar"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.min(pct, 100)}
            aria-label={t("Actual เทียบ Forecast", "Actual vs forecast")}
          >
            <span style={{ width: `${Math.min(pct, 100)}%` }} />
          </div>
        </>
      )}
    </section>
  );
}
