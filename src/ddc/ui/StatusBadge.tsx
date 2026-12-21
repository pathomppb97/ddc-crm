import type { LucideIcon } from "lucide-react";
import {
  CircleAlert,
  CircleCheck,
  CircleDashed,
  Eye,
  Info,
  Loader,
  TriangleAlert,
  Undo2,
} from "lucide-react";
import { cn } from "@/lib/utils";

export type StatusTone =
  | "neutral"
  | "info"
  | "review"
  | "progress"
  | "success"
  | "warning"
  | "returned"
  | "danger";

const TONE_CLASS: Record<StatusTone, string> = {
  neutral: "bg-slate-100 text-slate-800 border-slate-200",
  info: "bg-sky-50 text-sky-900 border-sky-200",
  review: "bg-violet-50 text-violet-900 border-violet-200",
  progress: "bg-blue-50 text-blue-900 border-blue-200",
  success: "bg-emerald-50 text-emerald-900 border-emerald-200",
  warning: "bg-amber-50 text-amber-900 border-amber-200",
  returned: "bg-orange-50 text-orange-900 border-orange-200",
  danger: "bg-red-50 text-red-900 border-red-200",
};

const TONE_ICON: Record<StatusTone, LucideIcon> = {
  neutral: CircleDashed,
  info: Info,
  review: Eye,
  progress: Loader,
  success: CircleCheck,
  warning: TriangleAlert,
  returned: Undo2,
  danger: CircleAlert,
};

/** Status shown as icon + text so it never depends on colour alone. */
export function StatusBadge({
  label,
  tone = "neutral",
  icon,
  className,
}: {
  label: string;
  tone?: StatusTone;
  icon?: LucideIcon;
  className?: string;
}) {
  const Icon = icon ?? TONE_ICON[tone];
  return (
    <span
      data-tone={tone}
      className={cn(
        "inline-flex max-w-full items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium whitespace-nowrap",
        TONE_CLASS[tone],
        className,
      )}
    >
      <Icon className="size-3.5 shrink-0" aria-hidden="true" />
      <span className="truncate">{label}</span>
    </span>
  );
}
