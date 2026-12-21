import { useId, useMemo, useState, type KeyboardEvent } from "react";
import { Search } from "lucide-react";
import { useText } from "../presentation";
import { findProduct, searchProducts, type ProductOption } from "./products";
import { fieldClass } from "./ui";

type Props = {
  id: string;
  label: string;
  value: string;
  options: ProductOption[];
  loading?: boolean;
  invalid?: boolean;
  describedBy?: string;
  /** Free text typed by the user (manual codes stay allowed). */
  onType: (value: string) => void;
  onPick: (product: ProductOption) => void;
};

/**
 * Searchable item picker over the products resource (code + name, D365 status
 * when known). Picking fills the line; typing keeps a manual code.
 */
export function ItemCombobox({
  id,
  label,
  value,
  options,
  loading,
  invalid,
  describedBy,
  onType,
  onPick,
}: Props) {
  const t = useText();
  const listId = useId();
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const matches = useMemo(
    () => searchProducts(options, value, 8),
    [options, value],
  );
  const shown = open && matches.length > 0;
  const exact = findProduct(options, value);
  function pick(product: ProductOption) {
    onPick(product);
    setOpen(false);
  }
  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      setOpen(true);
      const step = e.key === "ArrowDown" ? 1 : -1;
      setActive((i) => (i + step + matches.length) % (matches.length || 1));
    } else if (e.key === "Enter" && shown) {
      e.preventDefault();
      pick(matches[Math.min(active, matches.length - 1)]);
    } else if (e.key === "Escape" && open) {
      e.preventDefault();
      setOpen(false);
    }
  }
  return (
    <div className="relative">
      <Search
        aria-hidden="true"
        className="pointer-events-none absolute top-3.5 left-3 size-4 text-muted-foreground"
      />
      <input
        id={id}
        className={fieldClass + " pl-9 font-mono"}
        role="combobox"
        aria-label={label}
        aria-expanded={shown}
        aria-controls={shown ? listId : undefined}
        aria-autocomplete="list"
        aria-activedescendant={shown ? `${listId}-${active}` : undefined}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        autoComplete="off"
        maxLength={160}
        placeholder={t("ค้นหารหัสหรือชื่อสินค้า", "Search code or name")}
        value={value}
        onChange={(e) => {
          onType(e.target.value);
          setActive(0);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={onKeyDown}
      />
      {shown && (
        <ul
          id={listId}
          role="listbox"
          aria-label={label}
          className="absolute z-30 mt-1 max-h-72 w-full min-w-64 overflow-auto rounded-md border bg-popover p-1 text-popover-foreground shadow-lg"
        >
          {matches.map((m, i) => (
            <li
              key={m.code}
              id={`${listId}-${i}`}
              role="option"
              aria-selected={i === active}
              className={
                "flex min-h-11 cursor-pointer flex-col justify-center rounded px-3 py-1.5 " +
                (i === active ? "bg-muted" : "")
              }
              onMouseDown={(e) => e.preventDefault()}
              onMouseEnter={() => setActive(i)}
              onClick={() => pick(m)}
            >
              <span className="font-mono text-sm font-semibold">{m.code}</span>
              <span className="text-xs text-muted-foreground">
                {m.name || "—"}
                {m.unit ? " · " + m.unit : ""}
                {m.status ? " · D365 " + m.status : ""}
              </span>
            </li>
          ))}
        </ul>
      )}
      {value.trim() && !exact && !loading && (
        <span className="mt-1 block text-xs text-muted-foreground">
          {t(
            "รหัสที่พิมพ์เอง (ไม่พบในแค็ตตาล็อก)",
            "Manual code (not in catalog)",
          )}
        </span>
      )}
      {exact?.status && (
        <span className="mt-1 block text-xs text-muted-foreground">
          D365 · {exact.status}
        </span>
      )}
    </div>
  );
}
