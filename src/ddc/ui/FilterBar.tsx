import { useEffect, useRef, useState, type ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { Search, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { DateRangeField } from "./DateRangeField";
import { useLabel } from "./labels";
import type { DateRange } from "./thaiDate";
import "./shared-ui.css";

export interface ChipOption {
  id: string;
  label: string;
  icon?: LucideIcon;
}

export interface FilterBarProps {
  search?: {
    value: string;
    onChange: (value: string) => void;
    placeholder: string;
    /** Milliseconds to wait after typing before onChange runs */
    delay?: number;
  };
  chips?: {
    label: string;
    options: ChipOption[];
    value: string | null;
    onChange: (value: string | null) => void;
  };
  dateRange?: {
    label: string;
    value: DateRange;
    onChange: (range: DateRange) => void;
  };
  /** Extra control on the search row (e.g. "more filters") */
  extra?: ReactNode;
  /** Rendered under the bar (e.g. the active advanced filters) */
  children?: ReactNode;
}

function SearchField({
  value,
  onChange,
  placeholder,
  delay = 350,
}: NonNullable<FilterBarProps["search"]>) {
  const label = useLabel();
  const [draft, setDraft] = useState(value);
  const [shown, setShown] = useState(value);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  // Follow outside changes (clear all, back button) without fighting typing.
  if (value !== shown) {
    setShown(value);
    setDraft(value);
  }
  useEffect(() => () => clearTimeout(timer.current), []);
  const update = (next: string, wait = delay) => {
    setDraft(next);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => onChange(next.trim()), wait);
  };
  return (
    <div className="ddc-filter-bar__search">
      <Search className="ddc-filter-bar__search-icon" aria-hidden="true" />
      <Input
        type="search"
        value={draft}
        placeholder={placeholder}
        aria-label={placeholder}
        className="min-h-11 pl-9 pr-10"
        onChange={(event) => update(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter") update(draft, 0);
        }}
      />
      {draft && (
        <button
          type="button"
          className="ddc-filter-bar__clear"
          aria-label={label({ th: "ล้างคำค้น", en: "Clear search" })}
          onClick={() => update("", 0)}
        >
          <X className="size-4" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}

/**
 * Full-width search, status chips and a Thai date range. State lives with the
 * caller (URL search params or the ra-core list filters) so it survives reloads.
 */
export function FilterBar({
  search,
  chips,
  dateRange,
  extra,
  children,
}: FilterBarProps) {
  const label = useLabel();
  if (!search && !chips && !dateRange && !extra && !children) return null;
  return (
    <div className="ddc-filter-bar" data-slot="filter-bar">
      {(search || extra || dateRange) && (
        <div className="ddc-filter-bar__row">
          {search ? <SearchField {...search} /> : null}
          {dateRange ? <DateRangeField {...dateRange} /> : null}
          {extra}
        </div>
      )}
      {chips && chips.options.length > 0 && (
        <div
          className="ddc-filter-bar__chips"
          role="group"
          aria-label={chips.label}
        >
          {[
            {
              id: "",
              label: label({ th: "ทั้งหมด", en: "All" }),
            } as ChipOption,
            ...chips.options,
          ].map((option) => {
            const active = (chips.value ?? "") === option.id;
            const Icon = option.icon;
            return (
              <button
                key={option.id || "all"}
                type="button"
                className="ddc-chip"
                data-active={active}
                aria-pressed={active}
                onClick={() => chips.onChange(option.id || null)}
              >
                {Icon ? <Icon className="size-4" aria-hidden="true" /> : null}
                {option.label}
              </button>
            );
          })}
        </div>
      )}
      {children}
    </div>
  );
}
