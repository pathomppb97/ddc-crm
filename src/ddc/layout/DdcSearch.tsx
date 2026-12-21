import { isRecordPreview, usePreview } from "../desktop/preview";
import { useEffect, useId, useRef, useState } from "react";
import {
  useCanAccessResources,
  useGetIdentity,
  useGetMany,
  useTranslate,
} from "ra-core";
import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate } from "react-router";
import { ArrowUpRight, Search, Truck, type LucideIcon } from "lucide-react";
import { useIsMobile } from "@/hooks/use-mobile";
import { Input } from "@/components/ui/input";
import { getResourceDef } from "../resources/registry";
import type { Label } from "../resources/schema";
import { useLabel, useDdcLocale, customerHeading } from "../ui/labels";
import { useDdcDataProvider } from "../features/useDdcDataProvider";
import { readRegister } from "../features/fulfillment/client";
import {
  matchesOrderReference,
  orderIdentity,
} from "../features/fulfillment/register";
import { useText } from "../features/fulfillment/presentation";

type Destination = {
  to: string;
  label: Label;
  icon: LucideIcon;
  resource: string;
};
type Result = {
  to: string;
  title: string;
  kind: string;
  detail?: string | null;
  icon: LucideIcon;
};

export function DdcSearch({
  items,
  canReadOrders,
}: {
  items: Destination[];
  canReadOrders: boolean;
}) {
  const t = useText();
  const locale = useDdcLocale();
  const label = useLabel();
  const translate = useTranslate();
  const navigate = useNavigate();
  const preview = usePreview();
  const inspect = (path: string) => {
    if (
      !preview ||
      !(isRecordPreview(path) || path.startsWith("/fulfillment?order="))
    )
      return false;
    preview(path);
    return true;
  };
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const provider = useDdcDataProvider();
  const { identity } = useGetIdentity();
  const [text, setText] = useState("");
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<string>();
  const needle = text.trim().toLocaleLowerCase();
  const ready = !!identity && open && needle.length >= 2 && needle === query;
  const resources = [...new Set(items.map((i) => i.resource))];
  const { canAccess } = useCanAccessResources({
    action: "show",
    resources,
    enabled: ready,
  });
  const search = useQuery({
    queryKey: ["ddc", "search", identity?.id, query],
    queryFn: () => provider.ddcSearch(query, 6),
    enabled: ready,
    meta: { persist: false },
    retry: false,
    gcTime: 0,
  });
  const orders = useQuery({
    queryKey: ["fulfillment-register", identity?.id],
    queryFn: ({ signal }) => readRegister(signal),
    enabled: ready && canReadOrders,
    meta: { persist: false },
    staleTime: 30000,
    retry: false,
    gcTime: 0,
  });
  const records =
    ready && canReadOrders && !orders.isError
      ? (orders.data?.records ?? [])
      : [];
  const ids = [...new Set(records.map((r) => r.data.companyId))].map((v) =>
    String(Number(v)) === v ? Number(v) : v,
  );
  const companies = useGetMany(
    "companies",
    { ids },
    { enabled: !!ids.length && !!canAccess?.companies },
  );
  const names = new Map(
    companies.data?.map((row) => [String(row.id), String(row.name)]),
  );
  const entries: Result[] = items
    .filter((i) =>
      [i.label.th, i.label.en].some((s) =>
        s.toLocaleLowerCase().includes(needle),
      ),
    )
    .slice(0, needle ? 8 : 7)
    .map((i) => ({
      icon: i.icon,
      to: i.to,
      title: label(i.label),
      kind: t("เมนู", "Page"),
    }));
  for (const r of records) {
    const company =
      names.get(r.data.companyId) ??
      t("ลูกค้า", "Customer") + " #" + r.data.companyId;
    if (
      !matchesOrderReference(r.data, company, needle) &&
      !r.data.lines.some((l) =>
        l.partNumber.toLocaleLowerCase().includes(needle),
      )
    )
      continue;
    const { title, subtitle } = orderIdentity(r.data, company, t);
    entries.push({
      icon: Truck,
      to: "/fulfillment?order=" + encodeURIComponent(r.id),
      title,
      detail: subtitle,
      kind: t("ออเดอร์", "Order"),
    });
  }
  if (ready && !search.isError)
    for (const row of search.data ?? []) {
      const item = items.find(
        (i) => i.resource === row.resource && i.to === "/" + row.resource,
      );
      if (!item || !canAccess?.[row.resource]) continue;
      const def = getResourceDef(row.resource);
      entries.push({
        icon: item.icon,
        to:
          "/" +
          row.resource +
          "/" +
          encodeURIComponent(row.record_id) +
          "/show",
        title:
          row.resource === "companies"
            ? customerHeading(row.title, locale)
            : row.title || row.subtitle || label(item.label),
        detail: row.title ? row.subtitle : null,
        kind: label(def?.label.one ?? item.label),
      });
    }
  const index = entries.findIndex((r) => r.to === selected);
  const busy =
    needle.length >= 2 &&
    (!ready ||
      search.isFetching ||
      (canReadOrders && (orders.isFetching || companies.isFetching)));
  const failed = ready && (search.isError || (canReadOrders && orders.isError));
  useEffect(() => {
    const shortcut = (e: KeyboardEvent) => {
      if (
        (e.ctrlKey || e.metaKey) &&
        e.key.toLowerCase() === "k" &&
        !document.querySelector('[role="dialog"][aria-modal="true"]')
      ) {
        e.preventDefault();
        input.current?.focus();
        input.current?.select();
        setOpen(true);
      }
    };
    window.addEventListener("keydown", shortcut);
    return () => window.removeEventListener("keydown", shortcut);
  }, []);
  useEffect(() => {
    const timer = setTimeout(() => setQuery(needle), 220);
    return () => clearTimeout(timer);
  }, [needle]);
  useEffect(() => {
    if (index >= 0 && open)
      document
        .getElementById(id + "-" + index)
        ?.scrollIntoView({ block: "nearest" });
  }, [id, index, open]);
  function close(clear = false) {
    setOpen(false);
    setSelected(undefined);
    if (clear) {
      setText("");
      setQuery("");
    }
    input.current?.blur();
  }
  const mobile = useIsMobile();
  const hint = mobile
    ? t("ค้นหา", "Search")
    : t(
        "ค้นหาลูกค้า ออเดอร์ สินค้า หรือเมนู",
        "Search customers, orders, products or menus",
      );
  return (
    <div className="ddc-search relative w-full min-w-0">
      <Search
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 -translate-y-1/2"
      />
      <Input
        ref={input}
        value={text}
        type="search"
        role="combobox"
        autoComplete="off"
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        aria-autocomplete="list"
        aria-activedescendant={
          open && index >= 0 ? id + "-" + index : undefined
        }
        aria-label={hint}
        placeholder={hint}
        onFocus={() => setOpen(true)}
        onClick={() => setOpen(true)}
        onChange={(e) => {
          setText(e.target.value);
          setOpen(true);
          setSelected(undefined);
        }}
        onBlur={() => {
          setOpen(false);
          setSelected(undefined);
        }}
        onKeyDown={(e) => {
          if (e.nativeEvent.isComposing) return;
          if (e.key === "Escape") {
            e.preventDefault();
            close(true);
          }
          if (
            (e.key === "ArrowDown" || e.key === "ArrowUp") &&
            entries.length
          ) {
            e.preventDefault();
            setOpen(true);
            const next =
              e.key === "ArrowDown"
                ? (index + 1) % entries.length
                : index <= 0
                  ? entries.length - 1
                  : index - 1;
            setSelected(entries[next].to);
          }
          if (
            e.key === "Enter" &&
            open &&
            (index >= 0 || needle) &&
            entries.length
          ) {
            e.preventDefault();
            const path = entries[Math.max(0, index)].to;
            if (!inspect(path)) navigate(path);
            close(true);
          }
        }}
      />
      <kbd
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2 rounded border px-1.5 py-0.5"
      >
        Ctrl K
      </kbd>
      {open && (
        <div className="ddc-results">
          <div
            id={id}
            role="listbox"
            aria-label={t("ผลการค้นหา", "Search results")}
            aria-busy={busy}
          >
            {entries.map(({ to, title, detail, icon: Icon, kind }, i) => (
              <Link
                key={to}
                id={id + "-" + i}
                role="option"
                aria-selected={index === i}
                to={to}
                tabIndex={-1}
                onMouseDown={(e) => e.preventDefault()}
                onClick={(e) => {
                  if (
                    !e.ctrlKey &&
                    !e.metaKey &&
                    !e.altKey &&
                    !e.shiftKey &&
                    e.button === 0 &&
                    inspect(to)
                  )
                    e.preventDefault();
                  close(true);
                }}
              >
                <Icon aria-hidden="true" />
                <span>
                  <strong>{title}</strong>
                  {detail && <small>{detail}</small>}
                </span>
                <small>{kind}</small>
                <ArrowUpRight aria-hidden="true" />
              </Link>
            ))}
          </div>
          <p role="status">
            {busy
              ? translate("ra.page.loading")
              : failed
                ? t(
                    "ค้นหาได้บางส่วน ลองอีกครั้ง",
                    "Some sources are unavailable. Try again.",
                  )
                : needle.length < 2
                  ? t(
                      "พิมพ์อย่างน้อย 2 ตัวอักษรเพื่อค้นหาข้อมูล",
                      "Enter at least two characters to search records",
                    )
                  : entries.length
                    ? t(
                        "↑ ↓ เลือกรายการ   Enter เปิด   Esc ปิด",
                        "↑ ↓ Choose   Enter Open   Esc Close",
                      )
                    : translate("ddc.search.no_results")}
          </p>
        </div>
      )}
    </div>
  );
}
