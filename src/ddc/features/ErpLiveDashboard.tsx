import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useDdcLocale } from "../ui/labels";
import { erpDomains, type ErpDomain, useErpDashboard } from "./useErpDashboard";

const labels = {
  th: {
    title: "ข้อมูล ERP · บริษัท DDC",
    cadence: "รีเฟรชทุก 1 นาทีขณะเปิดดูหน้านี้",
    refresh: "อ่านข้อมูลล่าสุด",
    products: "สินค้า",
    customers: "ลูกค้า",
    stock: "สต็อกคงเหลือ",
    rows: "รายการในหน้าแรก",
    paged: "ตารางหลายหน้า · อ่านหน้าล่าสุดเมื่อ",
    firstPage: "กลับไปดูหน้าแรกแบบสด",
    pending: "รอผลการอ่าน",
    reading: "กำลังอ่านข้อมูล…",
    ready: "อ่านสำเร็จ",
    denied: "ไม่มีสิทธิ์อ่าน",
    setup: "บัญชีแอป ERP ใช้งานไม่ได้",
    crmRole: "ให้ผู้ดูแล CRM ตรวจสอบสิทธิ์การอ่านชุดข้อมูลนี้ในบทบาทของคุณ",
    erpRole:
      "ให้ผู้ดูแล Dynamics ตรวจสอบ System administration → Setup → Microsoft Entra applications และสิทธิ์อ่านของผู้ใช้ที่ผูกกับแอปในบริษัท ddc",
    credential:
      "ให้ผู้ดูแล CRM ตรวจสอบการตั้งค่าบัญชีแอปและวันหมดอายุของข้อมูลรับรองใน Microsoft Entra",
    unavailable: "อ่านข้อมูลไม่ได้",
    stale: "ข้อมูลจากครั้งก่อน",
    last: "อ่านสำเร็จล่าสุด",
    zone: "เวลาไทย",
    empty: "ERP ไม่พบรายการสำหรับคำขอนี้",
    more: "อ่านรายการถัดไป",
    rowsNote: "จำนวนที่แสดงนับเฉพาะรายการที่โหลดแล้ว",
  },
  en: {
    title: "ERP dashboard · DDC company",
    cadence: "Refreshes every minute while this page is visible.",
    refresh: "Refresh ERP data",
    products: "Products",
    customers: "Customers",
    stock: "On-hand stock",
    rows: "First-page rows",
    paged: "Paged view · last page read",
    firstPage: "Return to live first page",
    pending: "Awaiting first read",
    reading: "Reading…",
    ready: "Read successful",
    denied: "Access denied",
    setup: "ERP application credentials unavailable",
    crmRole:
      "Ask the CRM administrator to check the dataset read permission for your role.",
    erpRole:
      "Ask the Dynamics administrator to check System administration → Setup → Microsoft Entra applications and the mapped service user’s read rights in company ddc.",
    credential:
      "Ask the CRM administrator to check the application settings and credential expiry in Microsoft Entra.",
    unavailable: "Read unavailable",
    stale: "Last successful data · stale",
    last: "Last successful read",
    zone: "Bangkok time",
    empty: "ERP returned no rows for this request.",
    more: "Load more rows",
    rowsNote: "Counts cover loaded rows only.",
  },
} as const;

const englishColumns: Record<string, string> = {
  productNumber: "Product number",
  productName: "Product name",
  customerAccount: "Customer account",
  customerName: "Customer name",
  itemNumber: "Item number",
  onHandQuantity: "Physical on-hand quantity",
};

export function ErpLiveDashboard({
  onUnauthorized,
}: {
  onUnauthorized: (message: string) => void;
}) {
  const locale = useDdcLocale();
  const text = labels[locale];
  const { datasets, load, refresh, showFirstPage } =
    useErpDashboard(onUnauthorized);
  const [domain, setDomain] = useState<ErpDomain>("products");
  const selected = datasets[domain];
  const result = selected.detail ?? selected.data;
  const formatter = new Intl.DateTimeFormat(
    locale === "th" ? "th-TH" : "en-GB",
    {
      timeZone: "Asia/Bangkok",
      dateStyle: "medium",
      timeStyle: "medium",
    },
  );
  return (
    <section className="min-w-0 space-y-3" aria-label={text.title}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">{text.title}</h2>
          <p className="text-sm text-muted-foreground">
            {text.cadence} {text.rowsNote}
          </p>
        </div>
        <Button
          variant="outline"
          onClick={() => refresh()}
          disabled={erpDomains.every((key) => datasets[key].loading)}
        >
          {text.refresh}
        </Button>
      </div>
      <div className="grid gap-2 sm:grid-cols-3">
        {erpDomains.map((key) => {
          const item = datasets[key];
          const state = item.issue
            ? text[item.issue]
            : item.loading
              ? text.reading
              : item.data
                ? text.ready
                : text.pending;
          return (
            <div
              key={key}
              className={`rounded-lg border p-3 ${domain === key ? "border-primary" : ""}`}
            >
              <button
                type="button"
                aria-pressed={domain === key}
                aria-controls="erp-dataset-detail"
                className="rounded-sm text-left font-semibold underline-offset-4 hover:underline focus-visible:outline-2"
                onClick={() => setDomain(key)}
              >
                {text[key]}
              </button>
              <p className="mt-1 text-sm" role="status">
                {state}
              </p>
              {item.data && (
                <>
                  <p className="mt-1 text-sm">
                    {text.rows} · <strong>{item.data.rows.length}</strong>
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {text.last} ·{" "}
                    <time dateTime={item.data.receivedAt}>
                      {formatter.format(new Date(item.data.receivedAt))}
                    </time>{" "}
                    ({text.zone})
                  </p>
                </>
              )}
            </div>
          );
        })}
      </div>
      <Card id="erp-dataset-detail" className="min-w-0">
        <CardHeader>
          <CardTitle>{text[domain]}</CardTitle>
        </CardHeader>
        <CardContent className="min-w-0 space-y-3">
          {selected.detail && (
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <span>
                {text.paged} ·{" "}
                <time dateTime={selected.detail.receivedAt}>
                  {formatter.format(new Date(selected.detail.receivedAt))}
                </time>{" "}
                ({text.zone})
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={selected.loading}
                onClick={() => showFirstPage(domain)}
              >
                {text.firstPage}
              </Button>
            </div>
          )}
          {selected.issue && (
            <div
              role="alert"
              className="space-y-1 rounded-md border p-2 text-sm"
            >
              <p>
                <strong>{text[selected.issue]}</strong> · {selected.message}
              </p>
              {selected.remedy && <p>{text[selected.remedy]}</p>}
              {selected.code && (
                <p className="text-xs text-muted-foreground">
                  <code>{selected.code}</code>
                </p>
              )}
            </div>
          )}
          {!result && !selected.issue && (
            <p role="status" className="text-sm">
              {selected.loading ? text.reading : text.pending}
            </p>
          )}
          {result &&
            (result.rows.length ? (
              <div className="overflow-x-auto">
                <table
                  aria-label={text[domain]}
                  className="w-full text-left text-sm"
                >
                  <thead>
                    <tr>
                      {result.columns.map((col) => (
                        <th key={col.key} scope="col" className="p-2">
                          {locale === "en"
                            ? (englishColumns[col.key] ?? col.label)
                            : col.label}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {result.rows.map((row, index) => (
                      <tr className="border-t" key={index}>
                        {result.columns.map((col) => (
                          <td key={col.key} className="p-2">
                            {row[col.key] ?? "—"}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="text-sm">{text.empty}</p>
            ))}
          {result?.nextCursor && (
            <Button
              variant="outline"
              disabled={selected.loading}
              onClick={() => void load(domain, true)}
            >
              {text.more}
            </Button>
          )}
        </CardContent>
      </Card>
    </section>
  );
}
