import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useCanAccess, useGetIdentity } from "ra-core";
import { erpRequest } from "./erpReadClient";
import { ERP_READ_ENABLED } from "../featureFlags";
import { inventoryCode } from "./fulfillment/inventoryCode";
import type { FulfillmentOrder } from "../domain/fulfillment";
import { useText } from "./fulfillment/presentation";
type Row = Record<string, string | number>;
type Report = {
  result: Record<string, Row[]>;
  errors: Record<string, string>;
  readAt: string;
};
const names: Record<string, string> = {
  chain: "SO → Delivery → Invoice",
  customer: "Customer",
  product: "Product",
  so: "Sales Order",
  lines: "SO Lines",
  production: "Production Order",
  pr: "PR",
  po: "PO",
  delivery: "Packing Slip · SO",
  invoice: "Invoice · SO",
};
export function ErpBridge({ order }: { order?: FulfillmentOrder }) {
  const { identity } = useGetIdentity();
  const { canAccess } = useCanAccess({
    resource: "erp_integration",
    action: "list",
  });
  const t = useText();
  const [search, setSearch] = useState({ domain: "chain", ref: "" });
  const so = order?.customerOrder?.salesOrderNo?.trim() || "";
  const { domain, ref } = order ? { domain: "chain", ref: so } : search;
  const allowed = !!canAccess && ERP_READ_ENABLED && !!identity;
  const enabled =
    allowed &&
    !!ref &&
    (!order || (/^SSO[0-9]+$/i.test(ref) && !order.forecastId));
  const check = useQuery({
    queryKey: ["crm-erp-health", identity?.id],
    enabled: allowed && !order && identity?.roleKey === "super_admin",
    queryFn: ({ signal }) =>
      erpRequest<{
        health: null | {
          started: string;
          auth?: number;
          inventory?: number;
          status?: number;
          datasets?: Record<string, string | number>;
          checked?: string;
        };
      }>("bridge?domain=health", { signal }),
    refetchInterval: 60000,
    retry: false,
    gcTime: 0,
  });
  const health = check.data?.health;
  const query = useQuery({
    queryKey: ["erp-bridge", identity?.id, domain, ref],
    queryFn: ({ signal }) =>
      erpRequest<Report>(`bridge?${new URLSearchParams({ domain, ref })}`, {
        signal,
      }),
    enabled,
    refetchInterval: (q) => (q.state.error ? 120000 : 60000),
    refetchOnWindowFocus: true,
    refetchIntervalInBackground: false,
    retry: false,
    gcTime: 0,
  });
  if (!allowed || (order && !enabled)) return null;
  const report = query.isError ? undefined : query.data;
  const rows = report?.result;
  const gaps: string[] = [];
  if (order && rows?.delivery && rows.so?.length === 1) {
    const seen = new Set<string>();
    for (const l of order.lines) {
      const id = inventoryCode(l.partNumber);
      if (!id || seen.has(id)) continue;
      seen.add(id);
      const doc = rows.delivery.filter((r) => r.ItemId === id);
      if (
        !doc.length ||
        doc.some(
          (r) => !["EA", "PCS"].includes(String(r.SalesUnit).toUpperCase()),
        ) ||
        !["EA", "PCS"].includes(l.unit.toUpperCase())
      )
        continue;
      const group = order.lines.filter(
        (a) => inventoryCode(a.partNumber) === id,
      );
      const crm = order.shipments
        .filter((s) => group.some((a) => a.id === s.lineId))
        .reduce((n, s) => n + s.quantity, 0);
      const erp = doc.reduce((n, r) => n + Number(r.Qty), 0);
      if (Number.isFinite(erp) && Math.abs(erp - crm) > 0.0001)
        gaps.push(
          id +
            " · CRM " +
            crm +
            " / D365 " +
            erp +
            " · " +
            [...new Set(doc.map((r) => r.PackingSlipId))].join(", "),
        );
    }
  }
  return (
    <section className="my-3 min-w-0 rounded-xl border bg-card p-4 text-sm">
      <div className="flex flex-wrap items-center gap-3">
        <strong>
          D365 Production ·{" "}
          {order ? ref : t("ตรวจเอกสารต้นทาง", "Source documents")}
        </strong>
        {report && (
          <span className="text-xs text-muted-foreground">
            {t("อ่านเมื่อ", "Read at")}{" "}
            {new Date(report.readAt).toLocaleString("th-TH", {
              timeZone: "Asia/Bangkok",
            })}{" "}
            · 60s
          </span>
        )}
        {enabled && (
          <button
            className="ml-auto text-primary underline"
            disabled={query.isFetching}
            onClick={() => void query.refetch()}
          >
            {query.isFetching
              ? t("กำลังอ่าน…", "Loading…")
              : t("อ่านใหม่", "Refresh")}
          </button>
        )}
      </div>
      {health && (
        <details className="my-3 rounded-md border p-3 text-xs">
          <summary className="cursor-pointer font-semibold">
            Cloudflare → D365 ·{" "}
            {health.inventory === 200
              ? "Inventory OK"
              : "Inventory HTTP " + (health.status ?? "—")}{" "}
            ·{" "}
            {new Date(health.started).toLocaleString("th-TH", {
              timeZone: "Asia/Bangkok",
            })}
          </summary>
          <p className="py-2">
            Entra: {health.auth ?? "—"} ·{" "}
            {t(
              "ตรวจสต็อกทุก 5 นาที · ตรวจสิทธิ์ชุดข้อมูลรายชั่วโมง",
              "Inventory every 5 min · hourly dataset check",
            )}{" "}
            {health.checked &&
              new Date(health.checked).toLocaleString("th-TH", {
                timeZone: "Asia/Bangkok",
              })}
          </p>
          <div className="flex flex-wrap gap-2">
            {Object.entries(health.datasets ?? {}).map(([k, v]) => (
              <span
                key={k}
                className={v === "ok" ? "text-emerald-700" : "text-amber-800"}
              >
                {names[k]}: {v}
              </span>
            ))}
          </div>
        </details>
      )}
      {!order && (
        <form
          className="mt-3 flex flex-wrap gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            const data = new FormData(e.currentTarget);
            const next = {
              domain: String(data.get("domain")),
              ref: String(data.get("ref")).trim(),
            };
            if (ref === next.ref && domain === next.domain)
              void query.refetch();
            else setSearch(next);
          }}
        >
          <select
            className="rounded-md border bg-background p-2"
            name="domain"
            aria-label="D365 dataset"
          >
            {Object.entries(names).map(([id, label]) => (
              <option key={id} value={id}>
                {label}
              </option>
            ))}
          </select>
          <input
            className="min-w-0 flex-1 rounded-md border p-2"
            name="ref"
            maxLength={60}
            required
            placeholder={t(
              "เลขเอกสาร / รหัสลูกค้า / รหัสสินค้า",
              "Document or account / item code",
            )}
          />
          <button className="rounded-md bg-primary px-4 py-2 text-primary-foreground">
            {t("ตรวจสอบ", "Check")}
          </button>
        </form>
      )}
      {query.isError && (
        <p role="alert" className="mt-2 text-amber-800">
          {t("อ่านไม่ได้ ไม่ใช้ยอด CRM แทนผล ERP", "ERP unavailable")} ·{" "}
          {query.error.message}
        </p>
      )}
      {gaps.length > 0 && (
        <div
          role="alert"
          className="mt-2 rounded-md bg-amber-50 p-3 text-amber-950"
        >
          <strong>
            {t(
              "ยอดส่งไม่ตรงกัน ตรวจใบส่งของก่อนจัดส่งซ้ำ",
              "Dispatch mismatch — check before shipping again",
            )}
          </strong>
          {gaps.map((g) => (
            <p key={g}>{g}</p>
          ))}
        </div>
      )}
      {rows?.so?.length === 1 && (
        <p className="mt-2">
          SO: {rows.so[0].SalesOrderStatus} · {t("ใบส่งของ", "Packing slips")}{" "}
          {rows.delivery
            ? new Set(rows.delivery.map((r) => r.PackingSlipId)).size
            : "—"}{" "}
          · Invoice{" "}
          {rows.invoice
            ? new Set(rows.invoice.map((r) => r.InvoiceId)).size
            : "—"}{" "}
          · {t("ไม่ใช่หลักฐานรับครบ", "Not proof of receipt")}
        </p>
      )}
      {report &&
        Object.entries(report.errors).map(([k, v]) => (
          <p className="text-amber-800" key={k}>
            {names[k]}: {v}
          </p>
        ))}
      {rows &&
        Object.entries(rows).map(([k, items]) => (
          <details
            key={k}
            className="mt-2 border-t pt-2"
            open={!order && domain !== "chain"}
          >
            <summary className="cursor-pointer font-medium">
              {names[k]} · {items.length}{" "}
              {items.length === 0
                ? t("ไม่พบรายการที่ผูกด้วยเลขอ้างอิงนี้", "No reference match")
                : ""}
            </summary>
            {!!items.length && (
              <div className="max-h-72 overflow-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr>
                      {Object.keys(items[0]).map((key) => (
                        <th key={key} className="p-2">
                          {key}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {items.map((item, i) => (
                      <tr key={i} className="border-t">
                        {Object.keys(items[0]).map((key) => (
                          <td key={key} className="whitespace-nowrap p-2">
                            {String(item[key] ?? "—").replace(
                              /T\d\d:\d\d:\d\dZ$/,
                              "",
                            )}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </details>
        ))}
    </section>
  );
}
