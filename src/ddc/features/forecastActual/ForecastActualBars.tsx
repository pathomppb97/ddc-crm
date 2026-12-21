import type { FaGroup, FaGroupRow } from "@/ddc/domain/forecastActual";
import type { Translate } from "../fulfillment/presentation";
import { hitRateText, monthText, qty } from "./useForecastActual";

const pct = (value: number, max: number) =>
  max > 0 ? Math.max(0, Math.min(100, (value / max) * 100)) : 0;

/** Legend for the forecast (light) and actual (dark green) bars. */
export function BarsLegend({ t }: { t: Translate }) {
  return (
    <span className="fa-legend" aria-hidden="true">
      <span>
        <i className="fa-swatch fa-swatch-forecast" />
        Forecast
      </span>
      <span>
        <i className="fa-swatch fa-swatch-actual" />
        Actual
      </span>
      <span className="sr-only">{t("คำอธิบายสี", "Legend")}</span>
    </span>
  );
}

/**
 * Horizontal bar rows: the forecast is the light track, the actual is the
 * dark inner bar, both scaled to the largest value in the list.
 */
export function ForecastActualBars({
  rows,
  group,
  t,
}: {
  rows: FaGroupRow[];
  group: FaGroup;
  t: Translate;
}) {
  const max = rows.reduce((m, r) => Math.max(m, r.forecast, r.actual), 0);
  return (
    <ul
      className="fa-bars"
      aria-label={t("กราฟ Forecast เทียบ Actual", "Forecast vs Actual chart")}
    >
      {rows.map((row) => {
        const label = group === "month" ? monthText(row.key, t) : row.label;
        return (
          <li key={row.key} className="fa-bar-row">
            <span className="fa-bar-label">
              <span className="fa-bar-name">{label}</span>
              {row.detail && group === "item" && (
                <span className="fa-bar-detail">{row.detail}</span>
              )}
            </span>
            <span className="fa-bar-track" aria-hidden="true">
              <span
                className="fa-bar-forecast"
                style={{ width: pct(row.forecast, max) + "%" }}
              />
              <span
                className="fa-bar-actual"
                style={{ width: pct(row.actual, max) + "%" }}
              />
            </span>
            <span className="fa-bar-values">
              <span>
                {qty(row.actual)} / {qty(row.forecast)}
                {row.unit ? " " + row.unit : ""}
              </span>
              <span className="fa-bar-rate">{hitRateText(row.hitRate)}</span>
            </span>
          </li>
        );
      })}
    </ul>
  );
}
