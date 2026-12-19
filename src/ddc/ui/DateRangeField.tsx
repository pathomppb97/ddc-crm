import { useState } from "react";
import { CalendarRange } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { useIsMobile } from "@/hooks/use-mobile";
import { bangkokToday } from "../domain/bangkokDay";
import { useDdcLocale, useLabel } from "./labels";
import { dateRangeText, formatThaiDate, type DateRange } from "./thaiDate";

const shiftDays = (day: string, delta: number) => {
  const date = new Date(`${day}T12:00:00+07:00`);
  date.setUTCDate(date.getUTCDate() + delta);
  return bangkokToday(date);
};

/** Thai date range picker: popover on desktop, bottom sheet on mobile. */
export function DateRangeField({
  label: fieldLabel,
  value,
  onChange,
}: {
  label: string;
  value: DateRange;
  onChange: (range: DateRange) => void;
}) {
  const locale = useDdcLocale();
  const label = useLabel();
  const mobile = useIsMobile();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<DateRange>(value);
  const active = Boolean(value.from || value.to);
  const today = bangkokToday();

  const openWith = (next: boolean) => {
    if (next) setDraft(value);
    setOpen(next);
  };
  const apply = (range: DateRange) => {
    onChange(range);
    setOpen(false);
  };
  const presets: Array<[string, DateRange]> = [
    [
      label({ th: "7 วันล่าสุด", en: "Last 7 days" }),
      { from: shiftDays(today, -6), to: today },
    ],
    [
      label({ th: "30 วันล่าสุด", en: "Last 30 days" }),
      { from: shiftDays(today, -29), to: today },
    ],
    [
      label({ th: "เดือนนี้", en: "This month" }),
      { from: `${today.slice(0, 8)}01`, to: today },
    ],
  ];

  const trigger = (
    <Button
      variant="outline"
      className="min-h-11 max-w-full justify-start"
      data-active={active}
      aria-label={`${fieldLabel}: ${dateRangeText(value, locale)}`}
    />
  );
  const triggerContent = (
    <>
      <CalendarRange aria-hidden="true" />
      <span className="truncate">
        {active ? dateRangeText(value, locale) : fieldLabel}
      </span>
    </>
  );
  const body = (
    <div className="ddc-date-range">
      <div className="ddc-date-range__presets">
        {presets.map(([text, range]) => (
          <button
            key={text}
            type="button"
            className="ddc-chip min-h-11"
            onClick={() => apply(range)}
          >
            {text}
          </button>
        ))}
      </div>
      {(["from", "to"] as const).map((edge) => (
        <label key={edge} className="ddc-date-range__field">
          <span>
            {edge === "from"
              ? label({ th: "ตั้งแต่วันที่", en: "From" })
              : label({ th: "ถึงวันที่", en: "To" })}
          </span>
          <Input
            type="date"
            className="min-h-11"
            value={draft[edge] ?? ""}
            max={edge === "from" ? draft.to : undefined}
            min={edge === "to" ? draft.from : undefined}
            onChange={(event) =>
              setDraft({ ...draft, [edge]: event.target.value || undefined })
            }
          />
          <small>{formatThaiDate(draft[edge], locale) || "—"}</small>
        </label>
      ))}
      <div className="ddc-date-range__actions">
        <Button variant="ghost" className="min-h-11" onClick={() => apply({})}>
          {label({ th: "ล้างช่วงวันที่", en: "Clear dates" })}
        </Button>
        <Button className="min-h-11" onClick={() => apply(draft)}>
          {label({ th: "ใช้ช่วงวันที่นี้", en: "Apply" })}
        </Button>
      </div>
    </div>
  );

  if (mobile)
    return (
      <>
        <Button
          variant="outline"
          className="min-h-11 max-w-full justify-start"
          data-active={active}
          aria-label={`${fieldLabel}: ${dateRangeText(value, locale)}`}
          onClick={() => openWith(true)}
        >
          {triggerContent}
        </Button>
        <Sheet open={open} onOpenChange={openWith}>
          <SheetContent side="bottom" className="rounded-t-2xl pb-6">
            <SheetHeader>
              <SheetTitle>{fieldLabel}</SheetTitle>
            </SheetHeader>
            <div className="px-4">{body}</div>
          </SheetContent>
        </Sheet>
      </>
    );
  return (
    <Popover open={open} onOpenChange={openWith}>
      <PopoverTrigger render={trigger}>{triggerContent}</PopoverTrigger>
      <PopoverContent align="end" className="w-80">
        {body}
      </PopoverContent>
    </Popover>
  );
}
