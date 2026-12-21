import { CheckCircle2, Clock, Undo2, type LucideIcon } from "lucide-react";
import type {
  FaGroup,
  FaGroupRow,
  FaStatus,
} from "@/ddc/domain/forecastActual";
import type { Translate } from "../fulfillment/presentation";
import {
  groupText,
  hitRateText,
  monthText,
  qty,
  statusText,
} from "./useForecastActual";

const STATUS_ICON: Record<FaStatus, LucideIcon> = {
  issued: CheckCircle2,
  pending: Clock,
  returned: Undo2,
};
const STATUS_TONE: Record<FaStatus, string> = {
  issued: "text-emerald-800 dark:text-emerald-300",
  pending: "text-sky-800 dark:text-sky-300",
  returned: "text-orange-800 dark:text-orange-300",
};

/** Status count as icon + text, never colour alone. */
export function StatusCount({
  status,
  count,
  t,
}: {
  status: FaStatus;
  count?: number;
  t: Translate;
}) {
  const Icon = STATUS_ICON[status];
  return (
    <span
      className={
        "inline-flex items-center gap-1 text-xs whitespace-nowrap " +
        STATUS_TONE[status]
      }
    >
      <Icon className="size-3.5" aria-hidden="true" />
      {statusText(status, t)}
      {count === undefined ? "" : " " + qty(count)}
    </span>
  );
}

const diffText = (row: FaGroupRow) => {
  const diff = Math.round((row.actual - row.forecast) * 1000) / 1000;
  return (diff > 0 ? "+" : "") + qty(diff);
};

function rowLabel(row: FaGroupRow, group: FaGroup, t: Translate) {
  return group === "month" ? monthText(row.key, t) : row.label;
}

function Statuses({ row, t }: { row: FaGroupRow; t: Translate }) {
  return (
    <span className="flex flex-wrap gap-x-3 gap-y-1">
      {(["issued", "pending", "returned"] as const)
        .filter((s) => row[s] > 0)
        .map((s) => (
          <StatusCount key={s} status={s} count={row[s]} t={t} />
        ))}
    </span>
  );
}

/** One column set rendered as a table on desktop and as cards at 390 px. */
export function ForecastActualList({
  rows,
  group,
  t,
}: {
  rows: FaGroupRow[];
  group: FaGroup;
  t: Translate;
}) {
  const unit = (row: FaGroupRow) => (row.unit ? " " + row.unit : "");
  return (
    <>
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b text-start text-xs text-muted-foreground">
              <th className="py-2 pe-3 text-start font-medium">
                {groupText(group, t)}
              </th>
              <th className="px-3 py-2 text-end font-medium">
                {t("รายการ", "Lines")}
              </th>
              <th className="px-3 py-2 text-end font-medium">Forecast</th>
              <th className="px-3 py-2 text-end font-medium">Actual</th>
              <th className="px-3 py-2 text-end font-medium">
                {t("ผลต่าง", "Difference")}
              </th>
              <th className="px-3 py-2 text-end font-medium">Hit rate</th>
              <th className="px-3 py-2 text-end font-medium">Actual 0</th>
              <th className="py-2 ps-3 text-start font-medium">
                {t("สถานะ", "Status")}
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.key} className="border-b last:border-0 align-top">
                <td className="py-2 pe-3">
                  <span className="font-medium">{rowLabel(row, group, t)}</span>
                  {row.detail && (
                    <span className="block text-xs text-muted-foreground">
                      {row.detail}
                    </span>
                  )}
                </td>
                <td className="px-3 py-2 text-end tabular-nums">
                  {qty(row.lines)}
                </td>
                <td className="px-3 py-2 text-end tabular-nums">
                  {qty(row.forecast) + unit(row)}
                </td>
                <td className="px-3 py-2 text-end tabular-nums">
                  {qty(row.actual) + unit(row)}
                </td>
                <td
                  className={
                    "px-3 py-2 text-end tabular-nums " +
                    (row.actual !== row.forecast ? "font-semibold" : "")
                  }
                >
                  {diffText(row)}
                </td>
                <td className="px-3 py-2 text-end tabular-nums">
                  {hitRateText(row.hitRate)}
                </td>
                <td className="px-3 py-2 text-end tabular-nums">
                  {qty(row.zeroCount)}
                </td>
                <td className="py-2 ps-3">
                  <Statuses row={row} t={t} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ul className="flex flex-col gap-2 md:hidden">
        {rows.map((row) => (
          <li key={row.key} className="rounded-lg border bg-card p-3">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="font-medium break-words">
                  {rowLabel(row, group, t)}
                </p>
                {row.detail && (
                  <p className="text-xs break-words text-muted-foreground">
                    {row.detail}
                  </p>
                )}
              </div>
              <p className="shrink-0 text-end">
                <span className="block text-lg font-semibold tabular-nums">
                  {hitRateText(row.hitRate)}
                </span>
                <span className="text-xs text-muted-foreground">Hit rate</span>
              </p>
            </div>
            <dl className="mt-2 grid grid-cols-3 gap-2 text-sm">
              <div>
                <dt className="text-xs text-muted-foreground">Forecast</dt>
                <dd className="tabular-nums">
                  {qty(row.forecast) + unit(row)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Actual</dt>
                <dd className="tabular-nums">{qty(row.actual) + unit(row)}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">
                  {t("ผลต่าง", "Difference")}
                </dt>
                <dd className="tabular-nums">{diffText(row)}</dd>
              </div>
            </dl>
            <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
              <span>
                {t(`${qty(row.lines)} รายการ`, `${qty(row.lines)} lines`)}
              </span>
              {row.zeroCount > 0 && (
                <span>Actual 0 · {qty(row.zeroCount)}</span>
              )}
              <Statuses row={row} t={t} />
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
