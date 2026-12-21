import { Database } from "lucide-react";
import { useText, dateText } from "../fulfillment/presentation";
import { ForecastActualPanel } from "../forecastActual/ForecastActualPanel";
import { PendingCoCheck } from "./PendingCoCheck";
import { activePeriod, periodRange, type Period } from "./period";
import { useManagerQueue } from "./useManagerQueue";

type Props = {
  actor: string | number | undefined;
  name?: string;
  from: string;
  to: string;
  day: string;
  onRange: (from: string, to: string) => void;
};

/** Manager home: greeting, co-check queue and Forecast vs Actual. */
export function ManagerHome({ actor, name, from, to, day, onRange }: Props) {
  const t = useText();
  const { pending, isManager, isPending, updatedAt } = useManagerQueue(actor);
  const period = activePeriod(from, to, day);
  const periods: [Period, string][] = [
    ["month", t("เดือนนี้", "This month")],
    ["quarter", t("ไตรมาสนี้", "This quarter")],
    ["year", t("ปีนี้", "This year")],
  ];
  return (
    <div className="mh-home">
      <div className="mh-hello">
        <div className="min-w-0">
          <p className="mh-greet">
            {t("สวัสดี", "Hello")}
            {name ? " " + name : ""}
          </p>
          {isManager && (
            <p className="mh-sub">
              {t(
                `มี ${pending.length} คำขอรอคุณตรวจร่วม`,
                `${pending.length} requests wait for your co-check`,
              )}
            </p>
          )}
          <p className="mh-source">
            <Database className="size-3.5" aria-hidden="true" />
            {t("ที่มา: คำขอเปิด SO ใน CRM", "Source: CRM SO requests")}
            {Number.isFinite(updatedAt) &&
              " · " +
                t("อัปเดต ", "updated ") +
                dateText(new Date(updatedAt).toISOString(), t, true)}
          </p>
        </div>
        <div
          role="group"
          aria-label={t("ช่วงเวลา", "Period")}
          className="fa-chips"
        >
          {periods.map(([key, label]) => (
            <button
              key={key}
              type="button"
              className="fa-chip"
              aria-pressed={period === key}
              onClick={() => {
                const range = periodRange(key, day);
                onRange(range.from, range.to);
              }}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      {isManager && (
        <PendingCoCheck groups={pending} loading={isPending} t={t} />
      )}
      <ForecastActualPanel />
    </div>
  );
}
