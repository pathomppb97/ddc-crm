import { useMemo, useState } from "react";
import { Link } from "react-router";
import { useDashboardHistory } from "../providers/useDashboardHistory";
import {
  BillingNotice,
  DashboardSourceTag,
  SalesLineReference,
} from "./DashboardSourceTag";
import { DashboardSourceCatalog } from "./DashboardSourceCatalog";
import { useDdcLocale } from "../ui/labels";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export interface SourceOrderDraft {
  orderNo: string;
  companyId: string;
  asOf: string;
  sourceRows: number[];
  lines: { partNumber: string; unit: string; orderedQty: number }[];
}

function LedgerMetric({
  label,
  value,
  detail,
}: {
  label: string;
  value: string;
  detail: string;
}) {
  return (
    <div className="min-w-0 rounded-md border bg-card px-3 py-2">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="my-1 break-words text-xl font-semibold tabular-nums">
        {value}
      </dd>
      <dd className="text-xs text-muted-foreground">{detail}</dd>
    </div>
  );
}

export function DashboardHistory() {
  const th = useDdcLocale() === "th";
  const t = (thai: string, english: string) => (th ? thai : english);
  const n = (value: number, precision = 2) =>
    value.toLocaleString(th ? "th-TH" : "en-GB", {
      maximumFractionDigits: precision,
    });
  const baht = (value: number) =>
    value.toLocaleString(th ? "th-TH" : "en-GB", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }) + " ฿";
  const history = useDashboardHistory();
  const [kind, setKind] = useState("all");
  const [month, setMonth] = useState("");
  const [search, setSearch] = useState("");
  const [missingCustomer, setMissingCustomer] = useState(false);
  const [page, setPage] = useState(0);
  const payload = history.data;
  const matches = useMemo(() => {
    const term = search.trim().toLocaleLowerCase();
    return (payload?.rows ?? []).filter(
      (r) =>
        (!missingCustomer || !r.linkedCompanyId) &&
        (kind === "all" || r.kind === kind) &&
        (!month || r.period === month) &&
        (!term ||
          [
            r.customerCode,
            r.customerName,
            r.orderNo,
            r.documentNo,
            r.partNumber,
            r.itemName,
          ].some((v) => v?.toLocaleLowerCase().includes(term))),
    );
  }, [kind, month, search, missingCustomer, payload]);
  const heading = t(
    "ออเดอร์และยอดขายจากเอกสารต้นทาง",
    "Orders and sales from source documents",
  );
  if (history.isError)
    return (
      <section className="rounded-lg border p-4" role="alert">
        <h2>{heading}</h2>
        {t(
          "อ่านข้อมูลเอกสารไม่สำเร็จ",
          "Source documents could not be loaded",
        )}{" "}
        <Button variant="link" onClick={() => void history.refetch()}>
          {t("ลองอีกครั้ง", "Retry")}
        </Button>
      </section>
    );
  if (history.isPending)
    return (
      <p role="status">
        {t("กำลังอ่านเอกสารอ้างอิงการขาย…", "Loading sales evidence…")}
      </p>
    );
  if (!payload) return null;
  const { access, summary: s, rows, billing, openOrders } = payload;
  const openKnown = openOrders?.status === "live";
  const live = [billing, openOrders].find((x) => x?.status === "live");
  const amountsKnown =
    billing?.status === "live" && !!payload.coverage.invoices;
  function inSourceMonth(
    month: string,
    range: { from: string; to: string } | null,
  ) {
    return (
      !!range &&
      month >= range.from.slice(0, 7) &&
      month <= range.to.slice(0, 7)
    );
  }
  const monthsSent = new Map<string, Map<string, number>>();
  const sent = (payload.lineOrders ?? [])
    .flatMap((order) =>
      (order.dispatches ?? []).flatMap((shipment) => {
        const line = order.lines.find((l) => l.id === shipment.lineId);
        if (!line) return [];
        const month = shipment.day.slice(0, 7);
        const totals = monthsSent.get(month) ?? new Map<string, number>();
        totals.set(
          line.unit,
          (totals.get(line.unit) ?? 0) + Math.round(shipment.qty * 1000),
        );
        monthsSent.set(month, totals);
        return [{ order, line, shipment }];
      }),
    )
    .sort((a, b) => a.shipment.day.localeCompare(b.shipment.day));
  const unlinked = rows.filter((row) => !row.linkedCompanyId).length;
  const pageSize = 12;
  const pageCount = Math.max(1, Math.ceil(matches.length / pageSize));
  const current = Math.min(page, pageCount - 1);
  const months = [...new Set(rows.map((r) => r.period))].sort();
  const labelKind = (k: string) =>
    k === "open_order"
      ? t("SO ค้างส่ง", "Open order")
      : k === "credit_note"
        ? t("ใบลดหนี้", "Credit note")
        : t("ใบแจ้งหนี้", "Invoice");
  const scoped = access.orders === "own" || access.invoices === "own";
  return (
    <section
      className="min-w-0 space-y-4 rounded-lg border bg-card p-4 sm:p-5"
      aria-label={heading}
    >
      <header>
        <h2 className="text-lg font-semibold">{heading}</h2>
        <p className="text-sm text-muted-foreground">
          {scoped
            ? t("เฉพาะข้อมูลในสิทธิ์ของคุณ", "Your permitted records")
            : t("ตามสิทธิ์อ่านเอกสาร", "Permitted document classes")}
          {access.orders && (
            <>
              {" "}
              ·{" "}
              {t(
                "SO ค้างส่งทุกกำหนดส่งจาก D365",
                "Open orders for all ship dates from D365",
              )}
            </>
          )}
        </p>
        {live && (
          <div className="flex flex-wrap items-center gap-3 text-sm">
            <span>
              {t(
                "เฉพาะบัญชีลูกค้าที่ผูก D365 ใน CRM",
                "Only CRM accounts linked to D365",
              )}
            </span>
            <DashboardSourceTag kind="d365" asOf={live.fetchedAt} t={t} />
            <Button
              variant="link"
              type="button"
              disabled={history.isFetching}
              onClick={() => void history.refetch()}
            >
              {t("อ่าน D365 ใหม่", "Refresh D365")}
            </Button>
          </div>
        )}
        {(access.invoices || access.orders) && (
          <BillingNotice
            t={t}
            billing={billing}
            openOrders={openOrders}
            busy={history.isFetching}
            onRetry={() => void history.refetch()}
          />
        )}
      </header>
      {[...monthsSent]
        .sort(([a], [b]) => b.localeCompare(a))
        .map(([m, totals]) => (
          <details key={m} className="rounded-md border p-3">
            <summary className="cursor-pointer font-medium">
              {t("ส่งจริงตามทะเบียน LINE", "LINE dispatches")} · {m} ·{" "}
              {[...totals]
                .map(([u, v]) => n(v / 1000, 3) + " " + u)
                .join(" · ")}
            </summary>
            <p className="my-2 text-sm text-muted-foreground">
              {t(
                "แยกตามวันส่งจริงทุกออเดอร์ที่มีสิทธิ์ดู รวมงานข้ามเดือน",
                "By dispatch date across permitted orders, including carryovers",
              )}
            </p>
            {sent
              .filter((r) => r.shipment.day.startsWith(m))
              .map(({ order, line, shipment }, i) => (
                <p className="border-t py-2 text-sm break-words" key={i}>
                  {t("ส่ง", "Sent")} {shipment.day} · {n(shipment.qty, 3)}{" "}
                  {line.unit} · {line.partNumber} · {order.customerName} ·{" "}
                  {order.orderNo} ({t("สั่ง", "Ordered")} {order.orderDate})
                </p>
              ))}
          </details>
        ))}

      <dl className="grid min-w-0 gap-2 sm:grid-cols-2 xl:grid-cols-4">
        {access.orders && (
          <>
            <LedgerMetric
              label={t("SO ค้างส่ง", "Open sales orders")}
              value={openKnown ? n(s.openOrderCount) : "—"}
              detail={
                openKnown
                  ? `${n(s.openLineCount)} ${t("บรรทัด", "lines")} · ${Object.entries(
                      s.openQtyByUnit,
                    )
                      .map(([u, q]) => n(q) + " " + u)
                      .join(" / ")}`
                  : t("อ่าน D365 ไม่ได้", "D365 unavailable")
              }
            />
            <LedgerMetric
              label={t("มูลค่า SO ค้างส่ง", "Open order value")}
              value={
                openKnown && s.openValue !== null ? baht(s.openValue) : "—"
              }
              detail={
                t(
                  "ก่อน VAT และส่วนลดท้ายใบ",
                  "Ex VAT, before order-level discounts",
                ) +
                (s.openUnpricedLineCount
                  ? ` · ${t("ไม่มีราคา", "No price")} ${n(s.openUnpricedLineCount)}`
                  : "")
              }
            />
          </>
        )}
        {access.invoices && (
          <LedgerMetric
            label={t(
              "ยอดสุทธิจากใบแจ้งหนี้และใบลดหนี้",
              "Net invoiced sales after credits",
            )}
            value={amountsKnown ? baht(s.netInvoicedExVat) : "—"}
            detail={
              !amountsKnown
                ? t("ยังยืนยันยอด D365 ไม่ได้", "D365 amount unavailable")
                : `${n(s.invoiceCount)} ${t("ใบแจ้งหนี้", "invoices")} · ${n(s.creditNoteCount)} ${t("ใบลดหนี้", "credit notes")} · ${n(s.invoiceLineCount + s.creditLineCount)} ${t("บรรทัด ก่อน VAT", "lines, ex VAT")}`
            }
          />
        )}
      </dl>
      {unlinked > 0 && (
        <p className="text-sm">
          {t(
            "เชื่อมกับลูกค้าปัจจุบันได้",
            "Linked to current customer records",
          )}{" "}
          {n(rows.length - unlinked)} / {n(rows.length)}{" "}
          {t("บรรทัด อีก", "lines. Remaining")} {n(unlinked)}{" "}
          {t(
            "บรรทัดมีชื่อในเอกสารเดิมและรอยืนยันรหัสลูกค้า",
            "source lines await customer identity confirmation.",
          )}
        </p>
      )}
      {scoped &&
        rows.length === 0 &&
        (!billing || billing.status === "live") &&
        (!openOrders || openKnown) && (
          <p className="text-sm">
            {t(
              "ยังไม่มีเอกสารที่เชื่อมกับลูกค้าในสิทธิ์ของคุณ หากคาดว่ามีรายการ ให้หัวหน้าฝ่ายขายตรวจผู้รับผิดชอบในทะเบียนลูกค้า",
              "No source documents match customers within your access. If you expect records, ask the sales lead to check the owner on the customer master.",
            )}
          </p>
        )}
      <details className="rounded-md border p-3">
        <summary className="cursor-pointer font-medium">
          {t(
            "ดูยอดรายเดือนและตรวจรายการต้นทาง",
            "Monthly totals and source lines",
          )}{" "}
          ({n(rows.length)})
        </summary>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <caption className="pb-2 text-left text-xs text-muted-foreground">
              {t(
                "เครื่องหมาย — หมายถึงเดือนที่อยู่นอกช่วงของเอกสารชุดนั้น",
                "A dash indicates a month outside that document set’s date range.",
              )}
            </caption>
            <thead>
              <tr>
                <th>{t("เดือน", "Month")}</th>
                {access.orders && (
                  <>
                    <th>{t("SO ค้างส่ง (เลขที่)", "Open SOs")}</th>
                    <th>{t("มูลค่า SO ค้างส่ง (฿)", "Open SO value (฿)")}</th>
                  </>
                )}
                {access.invoices && (
                  <th>{t("ยอดสุทธิใบแจ้งหนี้ (฿)", "Net invoices (฿)")}</th>
                )}
              </tr>
            </thead>
            <tbody>
              {s.periods.map((p) => (
                <tr key={p.month} className="border-t">
                  <td>
                    <button
                      type="button"
                      className="py-1 text-primary underline"
                      onClick={() => {
                        setMonth(p.month);
                        setPage(0);
                      }}
                    >
                      {p.month}
                    </button>
                  </td>
                  {access.orders && (
                    <>
                      <td>
                        {inSourceMonth(p.month, payload.coverage.orders)
                          ? n(p.openOrderCount)
                          : "—"}
                      </td>
                      <td>
                        {inSourceMonth(p.month, payload.coverage.orders)
                          ? p.openValue === null
                            ? "—"
                            : n(p.openValue)
                          : "—"}
                      </td>
                    </>
                  )}
                  {access.invoices && (
                    <td>
                      {amountsKnown &&
                      inSourceMonth(p.month, payload.coverage.invoices)
                        ? n(p.netInvoicedExVat)
                        : "—"}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="my-4 grid gap-2 sm:grid-cols-3">
          <label className="text-sm">
            {t(
              "ค้นหาเลขเอกสาร ลูกค้า หรือพาร์ท",
              "Find document, customer or part",
            )}
            <Input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(0);
              }}
            />
          </label>
          <label className="text-sm">
            {t("ประเภทเอกสาร", "Document type")}
            <select
              className="ddc-select w-full"
              value={kind}
              onChange={(e) => {
                setKind(e.target.value);
                setPage(0);
              }}
            >
              <option value="all">{t("ทั้งหมด", "All")}</option>
              {(access.orders ? ["open_order"] : [])
                .concat(access.invoices ? ["invoice", "credit_note"] : [])
                .map((k) => (
                  <option key={k} value={k}>
                    {labelKind(k)}
                  </option>
                ))}
            </select>
          </label>
          <label className="text-sm">
            {t("เดือนในเอกสาร", "Document month")}
            <select
              className="ddc-select w-full"
              value={month}
              onChange={(e) => {
                setMonth(e.target.value);
                setPage(0);
              }}
            >
              <option value="">{t("ทุกเดือน", "All months")}</option>
              {months.map((m) => (
                <option key={m}>{m}</option>
              ))}
            </select>
          </label>
        </div>
        {unlinked > 0 && (
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={missingCustomer}
              onChange={(e) => {
                setMissingCustomer(e.target.checked);
                setPage(0);
              }}
            />
            {t(
              "เฉพาะเอกสารที่รอยืนยันรหัสลูกค้า",
              "Only lines awaiting customer identity confirmation",
            )}{" "}
            ({n(unlinked)})
          </label>
        )}
        <p className="text-sm">
          {t("รายการที่ตรงกับตัวกรอง", "Matching lines")} {n(matches.length)} /{" "}
          {n(rows.length)}
        </p>
        <div className="divide-y">
          {matches
            .slice(current * pageSize, (current + 1) * pageSize)
            .map((r) => {
              const isOrder = r.kind === "open_order";
              const draft: SourceOrderDraft | null =
                access.canCreate && isOrder && r.linkedCompanyId
                  ? {
                      orderNo: r.orderNo,
                      companyId: r.linkedCompanyId,
                      asOf: openOrders?.fetchedAt ?? "—",
                      sourceRows: rows
                        .filter(
                          (x) =>
                            x.kind === "open_order" &&
                            x.orderNo === r.orderNo &&
                            x.companyId === r.companyId,
                        )
                        .map((x) => x.sourceRow),
                      lines: rows
                        .filter(
                          (x) =>
                            x.kind === "open_order" &&
                            x.orderNo === r.orderNo &&
                            x.companyId === r.companyId,
                        )
                        .map((x) => ({
                          partNumber: x.partNumber,
                          unit: x.unit,
                          orderedQty: x.quantity,
                        })),
                    }
                  : null;
              return (
                <article
                  key={r.id}
                  className="grid gap-1 py-3 text-sm md:grid-cols-[1.1fr_1.5fr_1fr] md:gap-4"
                >
                  <div className="min-w-0">
                    <strong className="break-all">
                      {r.documentNo || r.orderNo}
                    </strong>
                    <div>
                      {labelKind(r.kind)} · {r.date}
                    </div>
                    {!isOrder && <small>SO {r.orderNo || "—"}</small>}
                  </div>
                  <div className="min-w-0">
                    {r.linkedCompanyId ? (
                      <Link
                        to={`/companies/${r.linkedCompanyId}/show`}
                        className="underline"
                      >
                        {r.customerName}
                      </Link>
                    ) : (
                      r.customerName
                    )}
                    <div className="break-words">
                      {r.partNumber} · {r.itemName}
                    </div>
                    <small>
                      {isOrder
                        ? t("สั่ง / ค้างส่ง", "Ordered / open")
                        : t("จำนวนตามเอกสาร", "Document quantity")}{" "}
                      {n(r.quantity)}
                      {isOrder &&
                        " / " + (r.openQty === null ? "—" : n(r.openQty))}{" "}
                      {r.unit}
                    </small>
                  </div>
                  <div>
                    <strong>
                      {r.valuation === "unpriced"
                        ? "—"
                        : n(r.valueExVat) + " ฿"}
                    </strong>
                    <div>
                      {r.valuation === "unpriced"
                        ? t("ไม่มีราคา", "No price")
                        : isOrder
                          ? t("มูลค่าค้างส่งก่อน VAT", "Open value ex VAT")
                          : t("ยอดสุทธิก่อน VAT", "Net ex VAT")}
                    </div>
                    <SalesLineReference row={r} t={t} />
                    {r.trackingId ? (
                      <div>
                        <Link
                          className="text-primary underline"
                          to={`/fulfillment?order=${r.trackingId}`}
                        >
                          {t("ดูงานที่ติดตามแล้ว", "Open tracked order")}
                        </Link>
                      </div>
                    ) : (
                      draft && (
                        <div>
                          <Link
                            className="text-primary underline"
                            state={{ sourceOrder: draft }}
                            to={`/fulfillment?companyId=${encodeURIComponent(draft.companyId)}`}
                          >
                            {t(
                              "ตรวจเพื่อเปิดงานจาก SO",
                              "Review SO for tracking",
                            )}
                          </Link>
                        </div>
                      )
                    )}
                  </div>
                </article>
              );
            })}
        </div>
        {pageCount > 1 && (
          <div className="mt-2 flex items-center gap-3">
            <Button
              size="sm"
              variant="outline"
              disabled={current === 0}
              onClick={() => setPage(current - 1)}
            >
              {t("ก่อนหน้า", "Previous")}
            </Button>
            {current + 1} / {pageCount}
            <Button
              size="sm"
              variant="outline"
              disabled={current + 1 === pageCount}
              onClick={() => setPage(current + 1)}
            >
              {t("ถัดไป", "Next")}
            </Button>
          </div>
        )}
      </details>
      {payload.catalog && <DashboardSourceCatalog catalog={payload.catalog} />}
    </section>
  );
}
