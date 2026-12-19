import {
  AlarmClock,
  CheckCircle2,
  CircleDot,
  Clock,
  Search,
  Wrench,
  XCircle,
  type LucideIcon,
} from "lucide-react";
import { getResourceDef, fieldOf } from "../../resources/registry";
import { useLabel } from "../../ui/labels";
import { useText } from "../fulfillment/presentation";

const def = getResourceDef("service_cases");
const choicesOf = (source: string) =>
  new Map(
    ((def && fieldOf(def, source)?.choices) ?? []).map((choice) => [
      choice.id,
      choice.label,
    ]),
  );
const STATUS_LABELS = choicesOf("status");
const PRIORITY_LABELS = choicesOf("priority");

const STATUS_LOOK: Record<string, { icon: LucideIcon; tone: string }> = {
  open: { icon: CircleDot, tone: "bg-sky-100 text-sky-900" },
  investigating: { icon: Search, tone: "bg-violet-100 text-violet-900" },
  corrective_action: { icon: Wrench, tone: "bg-amber-100 text-amber-900" },
  awaiting_customer: { icon: Clock, tone: "bg-orange-100 text-orange-900" },
  closed: { icon: CheckCircle2, tone: "bg-emerald-100 text-emerald-900" },
  cancelled: { icon: XCircle, tone: "bg-muted text-muted-foreground" },
};

/** Case status as icon + Thai text (never colour alone). */
export function CaseStatusBadge({ status }: { status: unknown }) {
  const label = useLabel();
  const key = String(status ?? "");
  const look = STATUS_LOOK[key] ?? STATUS_LOOK.open;
  const Icon = look.icon;
  const text = STATUS_LABELS.get(key);
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${look.tone}`}
    >
      <Icon className="size-3.5" aria-hidden="true" />
      {text ? label(text) : key || "—"}
    </span>
  );
}

export function PriorityText({ priority }: { priority: unknown }) {
  const label = useLabel();
  const t = useText();
  const text = PRIORITY_LABELS.get(String(priority ?? ""));
  if (!text) return null;
  const urgent = priority === "high" || priority === "critical";
  return (
    <span className={urgent ? "font-semibold text-destructive" : ""}>
      {t("ความสำคัญ", "Priority")}: {label(text)}
    </span>
  );
}

export function OverdueBadge() {
  const t = useText();
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-destructive/10 px-2 py-0.5 text-xs font-medium text-destructive">
      <AlarmClock className="size-3.5" aria-hidden="true" />
      {t("เกินกำหนดตอบ", "Overdue")}
    </span>
  );
}
