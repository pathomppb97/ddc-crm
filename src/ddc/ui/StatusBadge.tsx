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

// Approved Clean Enterprise state pairs (see tokens.css --state-*).
const TONE_CLASS: Record<StatusTone, string> = {
  neutral: "bg-[#EFECE6] text-[#3A3833] border-[#E6E2DA]",
  info: "bg-sky-50 text-sky-900 border-sky-200",
  review: "bg-[#EFEAFB] text-[#4B3A99] border-[#DCD3F5]",
  progress: "bg-[#FFF4DC] text-[#7A4B00] border-[#F5DFA8]",
  success: "bg-[#E3F2E8] text-[#0B5D3B] border-[#C3E3CF]",
  warning: "bg-[#FFF4DC] text-[#7A4B00] border-[#F5DFA8]",
  returned: "bg-[#FDE7E4] text-[#9B2C1F] border-[#F6C9C2]",
  danger: "bg-[#FDE7E4] text-[#9B2C1F] border-[#F6C9C2]",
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
        "inline-flex max-w-full items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-semibold whitespace-nowrap",
        TONE_CLASS[tone],
        className,
      )}
    >
      <Icon className="size-3.5 shrink-0" aria-hidden="true" />
      <span className="truncate">{label}</span>
    </span>
  );
}
