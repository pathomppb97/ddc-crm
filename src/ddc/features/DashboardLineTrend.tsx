import { useState } from "react";
import { Link } from "react-router";
import { Button } from "@/components/ui/button";
import type { DashboardSalesTrendModel } from "../domain/dashboardSalesTrend";
import { statusText, useText } from "./fulfillment/presentation";

function range(values: (number | null)[]) {
  const data = values.filter((v): v is number => v !== null);
  const left = Math.abs(Math.min(0, ...data));
  const span = left + Math.max(0, ...data) || 1;
  return { left, span };
}

function MetricBar({
  value,
  scale,
  color,
  text,
}: {
  value: number | null;
  scale: ReturnType<typeof range>;
  color: string;
  text: string;
}) {
  return (
    <span className="grid min-w-0 gap-1 text-right tabular-nums">
      <span
        className={value === null ? "text-muted-foreground" : "font-medium"}
      >
        {text}
      </span>
      <span
        aria-hidden="true"
        className={
          value === null
            ? "block h-1.5"
            : "relative block h-1.5 rounded-sm bg-muted"
        }
      >
        {scale.left > 0 && value !== null && (
          <span
            className="absolute -inset-y-0.5 w-px bg-muted-foreground"
            style={{ left: (100 * scale.left) / scale.span + "%" }}
          />
        )}
        {value !== null && value !== 0 && (
          <span
            className={
              "absolute inset-y-0 rounded-sm " +
              (value < 0 ? "bg-destructive" : color)
            }
            style={{
              left:
                (100 * (scale.left + Math.min(value, 0))) / scale.span + "%",
              width: (100 * Math.abs(value)) / scale.span + "%",
            }}
          />
        )}
      </span>
    </span>
  );
}

function DailyOrders({
  period,
}: {
  period: DashboardSalesTrendModel["totals"];
}) {
  const t = useText();
  const daily = new Map<string, { count: number; items: number }>();
  let holds = 0;
  for (const order of period.lineOrders ?? []) {
    if (order.stage === "on_hold") holds++;
    const day = daily.get(order.orderDate) ?? { count: 0, items: 0 };
    day.count++;
    day.items += order.lines.length;
    daily.set(order.orderDate, day);
  }
  if (!daily.size) return null;
  const days = [...daily].sort(([a], [b]) => a.localeCompare(b));
  const maximum = Math.max(...days.map(([, d]) => d.count));
  const columns =
    "grid grid-cols-[5.25rem_minmax(0,1fr)_3rem] items-center gap-3";
  return (
    <div className="space-y-2 border-t pt-3">
      <div className="flex flex-wrap items-baseline justify-between gap-1">
        <h4 className="text-sm font-semibold">
          {t(
            "ออเดอร์ลูกค้าแยกตามวันที่รับ",
            "Customer orders by date received",
          )}
        </h4>
        {holds > 0 && (
          <span className="text-xs text-muted-foreground">
            {t("รวมงานที่พักไว้", "Includes holds")} · {holds}{" "}
            {t("ออเดอร์", "orders")}
          </span>
        )}
      </div>
      <table className="w-full text-right text-xs tabular-nums">
        <thead className="text-muted-foreground">
          <tr className={columns + " border-b pb-1.5"}>
            <th className="text-left font-medium">{t("วันที่", "Date")}</th>
            <th className="font-medium">{t("ออเดอร์", "Orders")}</th>
            <th className="font-medium">{t("รายการ", "Items")}</th>
          </tr>
        </thead>
        <tbody>
          {days.map(([date, day]) => (
            <tr key={date} className={columns + " py-1.5"}>
              <th scope="row" className="text-left font-normal">
                {date}
              </th>
              <td className="flex items-center gap-2 font-semibold">
                <span
                  aria-hidden="true"
                  className="h-2 flex-1 rounded-sm bg-muted"
                >
                  <span
                    className="block h-full rounded-sm bg-primary"
                    style={{ width: (100 * day.count) / maximum + "%" }}
                  />
                </span>
                <span className="min-w-5">{day.count}</span>
              </td>
              <td>{day.items}</td>
            </tr>
          ))}
        </tbody>
        <tfoot className="border-t font-semibold">
          <tr className={columns + " pt-2"}>
            <th scope="row" className="text-left">
              {t("รวม", "Total")}
            </th>
            <td>{period.lineOrderCount}</td>
            <td>{period.lineItemCount}</td>
          </tr>
        </tfoot>
      </table>
    </div>
  );
}

export function DashboardLineTrend({
  model,
  onOpenBills,
}: {
  model: DashboardSalesTrendModel;
  onOpenBills: (month: string) => void;
}) {
  const t = useText();
  const num = (value: number, money = false) =>
    value.toLocaleString(t("th-TH", "en-GB"), {
      minimumFractionDigits: money ? 2 : 0,
      maximumFractionDigits: money ? 2 : 3,
    });
  const [selected, setSelected] = useState<string | null>(null);
  const [limit, setLimit] = useState(6);
  const { months, access, coverage, totals } = model;
  const orders = range(months.map((m) => m.lineOrderCount));
  const bills = range(months.map((m) => m.netInvoicedExVat));
  const detail = months.find((m) => m.from === selected);
  const grid = access.invoices
    ? "grid grid-cols-[4rem_minmax(0,0.88fr)_minmax(0,1.2fr)] gap-3"
    : "grid grid-cols-[4rem_minmax(0,1fr)] gap-3";
  const billLabel = (m: typeof totals) => {
    if (model.billing?.status === "unavailable")
      return t("อ่าน D365 ไม่สำเร็จ", "D365 unavailable");
    if (model.billing?.status === "unlinked")
      return t("ยังไม่ผูก D365", "No D365 link");
    if (m.netInvoicedExVat !== null)
      return (
        num(m.netInvoicedExVat, true) +
        (m.invoiceCoverage === "partial" ? " *" : "")
      );
    if (
      coverage.invoices &&
      m.from <= coverage.invoices.to &&
      m.to >= coverage.invoices.from
    )
      return t("ยืนยันไม่ได้", "Unresolved");
    return t("ไม่มีข้อมูลบิล", "No billing data");
  };
  return (
    <>
      <div className="space-y-1 text-xs text-muted-foreground">
        <p>
          {t(
            "นับออเดอร์ลูกค้าที่นำเข้าตามวันที่รับ รวมงานที่พักไว้",
            "Imported customer orders by order date, including holds",
          )}{" "}
          · {totals.from} – {totals.to}
        </p>
        {access.invoices && (
          <p>
            {model.billing && "D365 · "}
            {t(
              "ยอดขายตามวันที่ออกบิล หักใบลดหนี้ ก่อน VAT",
              "Sales by billing date, net of credits, before VAT",
            )}
            {coverage.invoices && (
              <>
                {" "}
                · {t("มีเอกสารถึง", "Records through")} {coverage.invoices.to}
              </>
            )}
          </p>
        )}
        {(access.orders === "own" || access.invoices === "own") && (
          <p>
            {t(
              "แสดงเฉพาะรายการที่บัญชีนี้มีสิทธิ์ดู",
              "Each series only includes records within your access.",
            )}
          </p>
        )}
        {model.accountFilter && (
          <p>
            {t(
              "ใช้ข้อมูลลูกค้าและผู้รับผิดชอบปัจจุบัน",
              "Filtered by current account attributes and ownership.",
            )}
          </p>
        )}
        {totals.lineUnresolved > 0 && (
          <p>
            {t(
              "ไม่รวมรายการสั่งซื้อที่ยืนยันตัวกรองไม่ได้",
              "Unresolved order items excluded",
            )}{" "}
            · {num(totals.lineUnresolved)}
          </p>
        )}
      </div>
      <div>
        <div
          className={
            grid +
            " items-end border-b px-1 pb-2 text-right text-xs font-semibold"
          }
        >
          <span className="text-left">{t("เดือน", "Month")}</span>
          <span>
            <span
              aria-hidden="true"
              className="mr-1 inline-block size-2 rounded-sm bg-primary"
            />
            {t("ออเดอร์ลูกค้า", "Customer orders")}
          </span>
          {access.invoices && (
            <span>
              <span
                aria-hidden="true"
                className="mr-1 inline-block size-2 rounded-sm bg-blue-600"
              />
              {t("ออกบิลสุทธิ (บาท)", "Net billed (THB)")}
            </span>
          )}
        </div>
        <div
          className={months.length > 13 ? "max-h-[32rem] overflow-y-auto" : ""}
        >
          {months.map((m) => (
            <button
              key={m.from}
              type="button"
              aria-pressed={m.from === selected}
              className={
                grid +
                " w-full items-center rounded-sm px-1 py-1.5 text-left text-xs hover:bg-muted/50 aria-pressed:bg-primary/10" +
                (m.lineOrderCount ? " bg-primary/5" : "")
              }
              onClick={() => {
                setSelected(selected === m.from ? null : m.from);
                setLimit(6);
              }}
            >
              <span className="tabular-nums">
                {m.from.slice(0, 7)}
                {m.to.slice(0, 7) !== m.from.slice(0, 7) &&
                  " – " + m.to.slice(0, 7)}
                {m.partialMonth && (
                  <small className="block text-muted-foreground">
                    {m.from.slice(8)}–{m.to.slice(8)}
                  </small>
                )}
              </span>
              <MetricBar
                scale={orders}
                color="bg-primary"
                value={m.lineOrderCount || null}
                text={
                  m.lineOrderCount === null
                    ? t("ยืนยันไม่ได้", "Unresolved")
                    : m.lineOrderCount
                      ? num(m.lineOrderCount)
                      : "—"
                }
              />
              {access.invoices && (
                <MetricBar
                  scale={bills}
                  color="bg-blue-600"
                  value={m.netInvoicedExVat}
                  text={billLabel(m)}
                />
              )}
            </button>
          ))}
        </div>
        <div className="mt-2 space-y-1 text-xs text-muted-foreground">
          <p>
            {t("กดเดือนเพื่อดูรายการ", "Select a month for details")}
            {access.invoices && (
              <>
                {" "}
                ·{" "}
                {t(
                  "แต่ละคอลัมน์ใช้สเกลแยกกัน",
                  "Each column has its own scale",
                )}
              </>
            )}
            {months.some((m) => m.lineOrderCount === 0) && (
              <>
                {" "}
                ·{" "}
                {t(
                  "ขีดหมายถึงไม่มีออเดอร์ในทะเบียน",
                  "A dash means no matching CRM orders",
                )}
              </>
            )}
          </p>
          {months.some((m) => m.invoiceCoverage === "partial") && (
            <p>
              {t(
                "* เอกสารบิลหรือผลการกรองครอบคลุมเพียงบางส่วน",
                "* Partial billing dates or filter matches.",
              )}
            </p>
          )}
        </div>
      </div>
      {!detail && months.length === 1 && <DailyOrders period={totals} />}
      {detail && (
        <div
          className="space-y-2 rounded-md border p-3 text-sm"
          aria-live="polite"
        >
          <h4 className="font-medium">
            {detail.from} – {detail.to}
          </h4>
          {detail.lineOrderCount === null ? (
            <p>
              {t("ยังยืนยันกลุ่มสินค้าไม่ได้", "Unverified product family")}
            </p>
          ) : (
            <p>
              {num(detail.lineOrderCount)} {t("ออเดอร์", "orders")} ·{" "}
              {num(detail.lineItemCount ?? 0)} {t("รายการ", "items")}
            </p>
          )}
          {access.invoices &&
            (detail.netInvoicedExVat === null ? (
              <p className="text-xs text-muted-foreground">
                {billLabel(detail)}
              </p>
            ) : (
              <Button
                type="button"
                variant="link"
                className="h-auto whitespace-normal p-0 text-left"
                onClick={() => onOpenBills(detail.from)}
              >
                {t("ดูบิลและใบลดหนี้", "View invoices and credits")} ·{" "}
                {billLabel(detail)} THB
              </Button>
            ))}
          <ul className="divide-y">
            {detail.lineOrders?.slice(0, limit).map((order) => (
              <li key={order.id} className="py-2">
                <Link
                  className="break-words font-medium text-primary underline underline-offset-2"
                  to={"/fulfillment?order=" + encodeURIComponent(order.id)}
                >
                  {order.customerName}
                </Link>
                <p className="text-xs text-muted-foreground">
                  {order.orderDate} · {num(order.lines.length)}{" "}
                  {t("รายการ", "items")} · {statusText(order.stage, t)}
                </p>
              </li>
            ))}
          </ul>
          {(detail.lineOrderCount ?? 0) > limit && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setLimit(limit + 12)}
            >
              {t("ดูออเดอร์เพิ่มเติม", "More orders")}
            </Button>
          )}
        </div>
      )}
    </>
  );
}
