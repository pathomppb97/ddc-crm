import { useState } from "react";
import { useText } from "../presentation";
import { isMine, type RequestGroup, type Role, type Stage } from "./groups";
import { fmt, nextActionLabel, STAGE_TONE, STAGES, stageLabel } from "./stage";

type Props = {
  groups: RequestGroup[];
  role: Role;
  canCreate: boolean;
  select: (key: string) => void;
  create: () => void;
};

export function StageBadge({ stage }: { stage: Stage }) {
  const t = useText();
  return (
    <span
      className={
        "inline-block rounded-full px-2 py-0.5 text-xs font-medium " +
        STAGE_TONE[stage]
      }
    >
      {stageLabel(stage, t)}
    </span>
  );
}

export function RequestList({
  groups,
  role,
  canCreate,
  select,
  create,
}: Props) {
  const t = useText();
  const [stage, setStage] = useState<Stage | "all">("all");
  const [mine, setMine] = useState(true);
  const [filter, setFilter] = useState("");
  const scoped = mine ? groups.filter((g) => isMine(g, role)) : groups;
  const q = filter.trim().toLowerCase();
  const shown = scoped.filter(
    (g) =>
      (stage === "all" || g.stage === stage) &&
      (!q ||
        [
          g.customer,
          g.request?.erp_so,
          ...g.plans.flatMap((p) => [p.data.item, p.data.description]),
        ]
          .join(" ")
          .toLowerCase()
          .includes(q)),
  );
  const chip = (id: Stage | "all", label: string, count: number) => (
    <button
      key={id}
      type="button"
      aria-pressed={stage === id}
      className={stage === id ? "ff-primary" : "ff-outline"}
      onClick={() => setStage(id)}
    >
      {label} · {count}
    </button>
  );
  return (
    <div className="space-y-3 text-sm">
      <div
        className="flex flex-wrap gap-2"
        role="group"
        aria-label="SO workflow"
      >
        {chip("all", t("ทั้งหมด", "All"), scoped.length)}
        {STAGES.map((s) =>
          chip(s, stageLabel(s, t), scoped.filter((g) => g.stage === s).length),
        )}
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-2 whitespace-nowrap">
          <input
            type="checkbox"
            checked={mine}
            onChange={(e) => setMine(e.target.checked)}
          />
          {t("งานของฉัน", "My work")}
        </label>
        <input
          className="min-w-0 flex-1 rounded-md border bg-background px-3 py-2"
          aria-label={t("ค้นหาคำขอ", "Search requests")}
          placeholder={t("ลูกค้า สินค้า หรือเลข SO", "Customer, item or SO")}
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        />
        {canCreate && (
          <button type="button" className="ff-primary" onClick={create}>
            + {t("คำขอเปิด SO", "New SO request")}
          </button>
        )}
      </div>
      <ul className="rq-list" aria-label={t("คำขอเปิด SO", "SO requests")}>
        <li className="rq-head" aria-hidden="true">
          <span>{t("ลูกค้า", "Customer")}</span>
          <span>{t("รายการ", "Lines")}</span>
          <span>Forecast</span>
          <span>Actual</span>
          <span>{t("วันรับ", "Receipt")}</span>
          <span>{t("ผู้ขอ", "Requester")}</span>
          <span>{t("สถานะ", "Stage")}</span>
          <span>{t("งานถัดไป", "Next")}</span>
        </li>
        {shown.map((g) => {
          const action = nextActionLabel(g.stage, role, t);
          return (
            <li key={g.key} className="rq-row" data-testid="request-row">
              <button
                type="button"
                className="rq-customer text-left font-semibold text-primary underline-offset-2 hover:underline"
                onClick={() => select(g.key)}
              >
                {g.customer}
              </button>
              <span>
                {g.plans.length} {t("รายการ", "lines")}
              </span>
              <span className="tabular-nums">
                <span className="rq-k">Forecast </span>
                {fmt(g.forecastTotal)}
              </span>
              <span className="tabular-nums">
                <span className="rq-k">Actual </span>
                {g.actualTotal === null ? "—" : fmt(g.actualTotal)}
              </span>
              <span>{g.request?.body.receiptDate || "—"}</span>
              <span>{g.requester || "—"}</span>
              <span>
                <StageBadge stage={g.stage} />
              </span>
              <span>
                {action ? (
                  <button
                    type="button"
                    className="ff-outline"
                    onClick={() => select(g.key)}
                  >
                    {action}
                  </button>
                ) : (
                  "—"
                )}
              </span>
            </li>
          );
        })}
      </ul>
      {!shown.length && (
        <p role="status">
          {mine
            ? t("ไม่มีคำขอที่รอคุณ", "No requests waiting for you")
            : t("ยังไม่มีคำขอ", "No requests yet")}
        </p>
      )}
    </div>
  );
}
