import { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Eye,
  Loader2,
  Phone,
  Search,
  Trash2,
  Undo2,
  type LucideIcon,
} from "lucide-react";
import { useText } from "../presentation";
import {
  inQueue,
  type QueueFilter,
  isMine,
  type RequestGroup,
  type Role,
  type Stage,
} from "./groups";
import { ageHours, ageText, initials } from "./queueMetrics";
import { nextActionLabel, fmt, STAGE_TONE, STAGES, stageLabel } from "./stage";
import { fieldClass } from "./ui";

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
  selectedKey?: string;
  queueFilter: QueueFilter;
  setQueueFilter: (filter: QueueFilter) => void;
  select: (key: string) => void;
  /** Set for Super Admin only. */
  remove?: (group: RequestGroup) => void;
};

/** Stage status: icon + text, never colour alone. */
export function StageBadge({ stage }: { stage: Stage }) {
  const t = useText();
  const Icon = STAGE_ICON[stage];
  return (
    <span className={"rq-pill " + STAGE_TONE[stage]}>
      <Icon aria-hidden="true" className="size-3.5 shrink-0" />
      {stageLabel(stage, t)}
    </span>
  );
}

export function RequestList({
  groups,
  role,
  selectedKey,
  select,
  queueFilter,
  setQueueFilter,
  remove,
}: Props) {
  const t = useText();
  const [stage, setStage] = useState<Stage | "all">("all");
  const combined = role === "super";
  const [mine, setMine] = useState(!combined);
  const [filter, setFilter] = useState("");
  const scoped = groups.filter(
    (g) => inQueue(g, queueFilter) && (!mine || isMine(g, role)),
  );
  const queues: [QueueFilter, string][] = [
    ["all", t("ทั้งหมด", "All")],
    ["mine", t("คำขอของฉัน", "My requests")],
    ["awaiting", t("รอยืนยันยอด", "Awaiting Actual")],
    ["cocheck", t("ตรวจร่วม / ตรวจ ERP", "Co-check / ERP")],
  ];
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
      className="rq-chip"
      aria-pressed={stage === id}
      onClick={() => setStage(id)}
    >
      {label}
      <span className="rq-chip-count">{count}</span>
    </button>
  );
  return (
    <div className="space-y-3 text-sm">
      {combined ? (
        <div
          className="rq-chips"
          role="group"
          aria-label={t("คิวคำขอ SO", "SO queues")}
        >
          {queues.map(([id, label]) => (
            <button
              key={id}
              type="button"
              className="rq-chip"
              aria-pressed={queueFilter === id}
              onClick={() => setQueueFilter(id)}
            >
              {label}
              <span className="rq-chip-count">
                {groups.filter((g) => inQueue(g, id)).length}
              </span>
            </button>
          ))}
        </div>
      ) : (
        <div className="rq-chips" role="group" aria-label="SO workflow">
          {chip("all", t("ทั้งหมด", "All"), scoped.length)}
          {STAGES.map((s) =>
            chip(
              s,
              stageLabel(s, t),
              scoped.filter((g) => g.stage === s).length,
            ),
          )}
        </div>
      )}
      <div className="flex flex-wrap items-center gap-2">
        {combined && (
          <select
            className="h-11 max-w-full rounded-xl border bg-card px-2"
            aria-label={t("สถานะคำขอ", "Request stage")}
            value={stage}
            onChange={(e) => setStage(e.target.value as Stage | "all")}
          >
            <option value="all">{t("ทุกสถานะ", "All stages")}</option>
            {STAGES.filter((s) =>
              queueFilter === "awaiting"
                ? ["awaiting", "returned"].includes(s)
                : queueFilter === "cocheck"
                  ? ["cocheck", "verify"].includes(s)
                  : true,
            ).map((s) => (
              <option key={s} value={s}>
                {stageLabel(s, t)} ({scoped.filter((g) => g.stage === s).length}
                )
              </option>
            ))}
          </select>
        )}
        {queueFilter !== "mine" && (
          <label className="rq-toggle">
            <input
              type="checkbox"
              className="size-5 accent-primary"
              checked={mine}
              onChange={(e) => setMine(e.target.checked)}
            />
            {combined
              ? t("รอฉันดำเนินการ", "Waiting for me")
              : t("งานของฉัน", "My work")}
          </label>
        )}
        <div className="relative min-w-48 flex-1">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute top-3.5 left-3 size-4 text-muted-foreground"
          />
          <input
            type="search"
            className={fieldClass + " rq-search pl-9"}
            aria-label={t("ค้นหาคำขอ", "Search requests")}
            placeholder={t("ลูกค้า สินค้า หรือเลข SO", "Customer, item or SO")}
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          />
        </div>
      </div>
      {shown.length ? (
        <ul className="rq-list" aria-label={t("คำขอเปิด SO", "SO requests")}>
          {shown.map((g) => {
            const active = g.key === selectedKey;
            const source = g.plans[0].channel;
            const action =
              combined && isMine(g, role)
                ? nextActionLabel(g.stage, role, t)
                : "";
            return (
              <li
                key={g.key}
                data-testid="request-row"
                className={remove ? "rq-item-removable" : undefined}
              >
                <button
                  type="button"
                  className="rq-row"
                  aria-current={active ? "true" : undefined}
                  onClick={() => select(g.key)}
                >
                  <span className="rq-avatar" aria-hidden="true">
                    {initials(g.customer)}
                  </span>
                  <span className="rq-row-main">
                    <span className="rq-customer">{g.customer}</span>
                    <span className="rq-meta">
                      {g.plans.length} {t("รายการ", "lines")} · Forecast{" "}
                      {fmt(g.forecastTotal)}
                      {g.actualTotal !== null &&
                        " · Actual " + fmt(g.actualTotal)}
                      {g.requester &&
                        " · " + t("จาก", "from") + " " + g.requester}
                      {source && " · " + source}
                    </span>
                  </span>
                  <span className="rq-row-side">
                    <StageBadge stage={g.stage} />
                    <span className="rq-age">
                      {g.stage === "returned" && g.request?.reason
                        ? "Manager: " + g.request.reason
                        : g.stage === "issued"
                          ? g.request?.erp_so || "—"
                          : ageText(ageHours(g), t)}
                    </span>
                  </span>
                  <span
                    className={
                      action
                        ? "shrink-0 rounded-lg bg-emerald-800 px-3 py-2 text-sm font-semibold text-white"
                        : "hidden shrink-0 rounded-lg border px-3 py-1 text-sm font-semibold text-primary lg:inline-flex"
                    }
                  >
                    {action || t("ดูรายละเอียด", "View details")}
                  </span>
                </button>
                {remove && g.stage !== "opening" && (
                  <button
                    type="button"
                    className="rq-remove"
                    aria-label={t("ลบคำขอ ", "Delete request of ") + g.customer}
                    title={t("ลบคำขอ", "Delete request")}
                    onClick={() => remove(g)}
                  >
                    <Trash2 aria-hidden="true" className="size-4" />
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="rq-empty" role="status">
          <p>
            {mine
              ? t("ไม่มีคำขอที่รอคุณ", "No requests waiting for you")
              : t("ยังไม่มีคำขอ", "No requests yet")}
          </p>
        </div>
      )}
    </div>
  );
}
