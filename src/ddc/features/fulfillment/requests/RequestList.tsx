import { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Eye,
  Loader2,
  Phone,
  Plus,
  Search,
  Undo2,
  type LucideIcon,
} from "lucide-react";
import { dateText, useText } from "../presentation";
import { isMine, type RequestGroup, type Role, type Stage } from "./groups";
import { fmt, nextActionLabel, STAGE_TONE, STAGES, stageLabel } from "./stage";
import { ActionButton, fieldClass } from "./ui";

const STAGE_ICON: Record<Stage, LucideIcon> = {
  awaiting: Phone,
  cocheck: Eye,
  opening: Loader2,
  verify: AlertTriangle,
  issued: CheckCircle2,
  returned: Undo2,
};

type Props = {
  groups: RequestGroup[];
  role: Role;
  canCreate: boolean;
  select: (key: string) => void;
  create: () => void;
};

/** Stage status: icon + text, never colour alone. */
export function StageBadge({ stage }: { stage: Stage }) {
  const t = useText();
  const Icon = STAGE_ICON[stage];
  return (
    <span
      className={
        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium " +
        STAGE_TONE[stage]
      }
    >
      <Icon aria-hidden="true" className="size-3.5 shrink-0" />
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
  const receipt = (g: RequestGroup) => {
    const value = g.request?.body.receiptDate || g.requestedDate;
    return value ? dateText(value, t) : "—";
  };
  const chip = (id: Stage | "all", label: string, count: number) => (
    <ActionButton
      key={id}
      tone={stage === id ? "primary" : "secondary"}
      aria-pressed={stage === id}
      className="shrink-0 whitespace-nowrap"
      onClick={() => setStage(id)}
    >
      {label} · {count}
    </ActionButton>
  );
  return (
    <div className="space-y-3 text-sm">
      <div className="rq-chips" role="group" aria-label="SO workflow">
        {chip("all", t("ทั้งหมด", "All"), scoped.length)}
        {STAGES.map((s) =>
          chip(s, stageLabel(s, t), scoped.filter((g) => g.stage === s).length),
        )}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <label className="flex min-h-11 cursor-pointer items-center gap-2 rounded-md border bg-card px-3 whitespace-nowrap">
          <input
            type="checkbox"
            className="size-5 accent-primary"
            checked={mine}
            onChange={(e) => setMine(e.target.checked)}
          />
          {t("งานของฉัน", "My work")}
        </label>
        <div className="relative min-w-48 flex-1">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute top-3.5 left-3 size-4 text-muted-foreground"
          />
          <input
            type="search"
            className={fieldClass + " pl-9"}
            aria-label={t("ค้นหาคำขอ", "Search requests")}
            placeholder={t("ลูกค้า สินค้า หรือเลข SO", "Customer, item or SO")}
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          />
        </div>
        {canCreate && (
          <ActionButton
            tone="primary"
            className="w-full sm:w-auto"
            onClick={create}
          >
            <Plus aria-hidden="true" />
            {t("คำขอเปิด SO", "New SO request")}
          </ActionButton>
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
                className="rq-customer flex min-h-11 items-center text-left font-semibold text-primary underline-offset-2 hover:underline"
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
              <span>
                <span className="rq-k">{t("วันรับ", "Receipt")} </span>
                {receipt(g)}
              </span>
              <span>{g.requester || "—"}</span>
              <span>
                <StageBadge stage={g.stage} />
              </span>
              <span className="rq-next">
                {action ? (
                  <ActionButton
                    tone="primary"
                    className="w-full sm:w-auto"
                    onClick={() => select(g.key)}
                  >
                    {action}
                  </ActionButton>
                ) : (
                  <span aria-hidden="true">—</span>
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
