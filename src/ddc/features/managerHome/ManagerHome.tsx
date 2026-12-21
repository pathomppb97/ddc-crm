import { useState } from "react";
import { Link } from "react-router";
import { Database } from "lucide-react";
import { useText, dateText } from "../fulfillment/presentation";
import { ForecastActualPanel } from "../forecastActual/ForecastActualPanel";
import type { Stage } from "../fulfillment/requests/groups";
import { fmt, STAGES, stageLabel } from "../fulfillment/requests/stage";
import { PendingCoCheck } from "./PendingCoCheck";
import { RealDataSnapshot } from "./RealDataSnapshot";
import { activePeriod, periodRange, type Period } from "./period";
import { coCheckLink, useManagerQueue } from "./useManagerQueue";

type Props = {
  actor: string | number | undefined;
  name?: string;
  queueOnly?: boolean;
  from: string;
  to: string;
  day: string;
  onRange: (from: string, to: string) => void;
};

/** Manager home: greeting, live order pipeline tracker, co-check queue and Forecast vs Actual. */
export function ManagerHome({
  actor,
  name,
  from,
  to,
  day,
  onRange,
  queueOnly = false,
}: Props) {
  const t = useText();
  const {
    allGroups,
    pending: awaiting,
    isManager,
    isPending,
    updatedAt,
  } = useManagerQueue(actor);
  const pending = awaiting.filter((g) => g.request?.canReview !== false);
  const [stageFilter, setStageFilter] = useState<Stage | null>(null);
  const period = activePeriod(from, to, day);
  const periods: [Period, string][] = [
    ["month", t("เดือนนี้", "This month")],
    ["quarter", t("ไตรมาสนี้", "This quarter")],
    ["year", t("ปีนี้", "This year")],
  ];
  const pipelineRows =
    stageFilter === null
      ? []
      : allGroups.filter((g) => g.stage === stageFilter);
  return (
    <div className="mh-home">
      {!queueOnly && (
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
      )}

      {/* Live Order Pipeline Tracker: Manager sees every job's stage at a glance */}
      {allGroups.length > 0 && (
        <section
          className="rounded-[var(--radius-card)] border border-[var(--color-rule)] bg-[var(--color-cotton)] p-4"
          aria-label={t("สถานะงานตามขั้นตอน", "Order pipeline by stage")}
        >
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-[var(--color-ink)]">
                {t("ติดตามสถานะงานตามขั้นตอน", "Live order pipeline")}
              </h2>
              <p className="text-xs text-[var(--color-ink-muted)]">
                {t(
                  "คลิกที่ขั้นตอนเพื่อกรองดูงานที่ค้างในขั้นนั้น",
                  "Click a stage to filter requests",
                )}
              </p>
            </div>
            {stageFilter !== null && (
              <button
                type="button"
                className="text-xs font-medium text-[var(--color-brand)] underline"
                onClick={() => setStageFilter(null)}
              >
                {t("ซ่อนรายการ", "Hide list")}
              </button>
            )}
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
            {STAGES.map((st) => {
              const count = allGroups.filter((g) => g.stage === st).length;
              const active = stageFilter === st;
              return (
                <button
                  key={st}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setStageFilter(active ? null : st)}
                  className={
                    "flex flex-col gap-0.5 rounded-[var(--radius-input)] border p-2.5 text-left transition-colors " +
                    (active
                      ? "border-[var(--color-brand)] bg-[var(--color-brand-soft)]"
                      : "border-[var(--color-rule)] bg-[var(--color-paper)] hover:border-[var(--color-rule-2)]")
                  }
                >
                  <span className="text-xs text-[var(--color-ink-muted)]">
                    {stageLabel(st, t)}
                  </span>
                  <span className="text-xl font-bold tabular-nums text-[var(--color-ink)]">
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
          {stageFilter !== null && (
            <ul className="mt-3 divide-y divide-[var(--color-rule)] border-t border-[var(--color-rule)]">
              {pipelineRows.length === 0 ? (
                <li className="py-3 text-xs text-[var(--color-ink-muted)]">
                  {t("ไม่มีงานในขั้นตอนนี้", "No requests in this stage")}
                </li>
              ) : (
                pipelineRows.slice(0, 8).map((g) => (
                  <li
                    key={g.key}
                    className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm"
                  >
                    <div className="min-w-0">
                      <Link
                        to={coCheckLink(g.key)}
                        className="font-semibold text-[var(--color-ink)] hover:text-[var(--color-brand)] hover:underline"
                      >
                        {g.customer}
                      </Link>
                      <div className="text-xs text-[var(--color-ink-muted)] tabular-nums">
                        {g.plans.length} {t("รายการ", "lines")} · Forecast{" "}
                        {fmt(g.forecastTotal)}
                        {g.actualTotal !== null &&
                          " · Actual " + fmt(g.actualTotal)}
                        {g.requester && " · " + g.requester}
                      </div>
                    </div>
                    <span className="rounded-full bg-[var(--color-paper-2)] px-2.5 py-0.5 text-xs font-semibold text-[var(--color-ink-2)]">
                      {stageLabel(g.stage, t)}
                    </span>
                  </li>
                ))
              )}
            </ul>
          )}
        </section>
      )}

      {isManager && (
        <PendingCoCheck groups={pending} loading={isPending} t={t} />
      )}
      {!queueOnly && (
        <>
          <RealDataSnapshot actor={actor} />
          <ForecastActualPanel />
        </>
      )}
    </div>
  );
}
