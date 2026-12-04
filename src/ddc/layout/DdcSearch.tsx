import { useEffect, useRef, useState } from "react";
import { useTranslate } from "ra-core";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { getResourceDef } from "../resources/registry";
import { useLabel } from "../ui/labels";
import { useDdcDataProvider } from "../features/useDdcDataProvider";
import { isResourceEnabled } from "../featureFlags";

/** Search across products, leads, RFQs, quotations, projects and complaints. */
export const DdcSearch = () => {
  const translate = useTranslate();
  const label = useLabel();
  const dataProvider = useDdcDataProvider();
  const [text, setText] = useState("");
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        inputRef.current?.focus();
        inputRef.current?.select();
        setOpen(true);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => setQuery(text.trim()), 250);
    return () => clearTimeout(timer);
  }, [text]);

  const { data = [], isFetching } = useQuery({
    queryKey: ["ddc", "search", query],
    queryFn: () => dataProvider.ddcSearch(query, 6),
    select: (results) =>
      results.filter((result) => isResourceEnabled(result.resource)),
    enabled: query.length >= 2,
    meta: { persist: false },
  });

  return (
    <div className="relative w-full min-w-0 max-w-sm">
      <Search
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
      />
      <Input
        ref={inputRef}
        type="search"
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            setOpen(false);
            inputRef.current?.blur();
          }
        }}
        placeholder={translate("ddc.search.placeholder")}
        aria-label={translate("ddc.search.placeholder")}
        className="h-9 bg-card pr-14 pl-9"
      />
      <kbd
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 right-2.5 hidden -translate-y-1/2 rounded border border-border bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground sm:inline-block"
      >
        Ctrl+K
      </kbd>
      {open && query.length >= 2 ? (
        <div
          role="listbox"
          className="absolute z-20 mt-1.5 max-h-96 w-full overflow-auto rounded-lg border border-border bg-popover p-1.5 text-sm shadow-(--shadow-popover)"
        >
          {data.length === 0 ? (
            <p className="px-2.5 py-2 text-xs text-muted-foreground">
              {isFetching
                ? translate("ra.page.loading")
                : translate("ddc.search.no_results")}
            </p>
          ) : (
            data.map((result) => {
              const def = getResourceDef(result.resource);
              return (
                <Link
                  key={`${result.resource}-${result.record_id}`}
                  role="option"
                  to={`/${result.resource}/${result.record_id}/show`}
                  className="flex flex-col gap-0.5 rounded-md px-2.5 py-2 transition-colors hover:bg-muted"
                  onClick={() => setOpen(false)}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate font-medium text-foreground">
                      {result.title}
                    </span>
                    <span className="shrink-0 rounded bg-secondary px-1.5 py-0.5 text-[11px] font-medium text-muted-foreground">
                      {def ? label(def.label.one) : result.resource}
                    </span>
                  </div>
                  {result.subtitle ? (
                    <span className="truncate text-xs text-muted-foreground">
                      {result.subtitle}
                    </span>
                  ) : null}
                </Link>
              );
            })
          )}
        </div>
      ) : null}
    </div>
  );
};
