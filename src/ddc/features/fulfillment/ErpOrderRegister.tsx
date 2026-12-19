import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router";
import { fulfillmentRequest } from "./client";
import { useText } from "./presentation";
type Row = {
  so: string;
  account: string;
  customer: string;
  reference: string;
  status: string;
  created_at: string;
  receipt: string;
  checked_at: string;
  forecast_id?: string;
  tracking_id?: string;
};
type Response = {
  rows: Row[];
  more: boolean;
  lastRun?: string;
  sync?: { error?: string; accounts: number; orders: number };
};
export function ErpOrderRegister({ actor }: { actor: number }) {
  const t = useText();
  const [q, set] = useState(""),
    [offset, page] = useState(0);
  const orders = useQuery({
    queryKey: ["erp-orders", actor, q, offset],
    queryFn: ({ signal }) =>
      fulfillmentRequest<Response>(
        "/erp-orders?" + new URLSearchParams({ q, offset: String(offset) }),
        { signal },
      ),
    refetchInterval: 60000,
    gcTime: 0,
    retry: false,
  });
  const data = orders.data;
  return (
    <section className="space-y-3 rounded-xl border bg-card p-4 text-sm">
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="font-semibold">
          D365 Production · {t("ใบสั่งขาย", "Sales orders")}
        </h2>
        <span className="text-muted-foreground">
          {t(
            "ลูกค้าที่ผูกรหัส CRM · ดึงย้อนหลัง 90 วันทุก 5 นาที · ไม่บวกยอดซ้ำ",
            "Mapped customers · 90-day sync every 5 min · excluded from CRM totals",
          )}
        </span>
      </div>
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          page(0);
          set(String(new FormData(e.currentTarget).get("q") || "").trim());
        }}
      >
        <input
          className="w-full min-w-0 rounded border bg-background p-2"
          name="q"
          maxLength={100}
          placeholder={t(
            "เลข SO / ลูกค้า / เลขอ้างอิง",
            "SO, customer or reference",
          )}
        />
        <button className="ff-outline">{t("ค้นหา", "Search")}</button>
      </form>
      {orders.isError ? (
        <p role="alert">{orders.error.message}</p>
      ) : !data ? (
        <p>Loading…</p>
      ) : (
        <>
          <p>
            {data.sync && !data.sync.error
              ? t("รอบล่าสุด", "Last run") +
                " " +
                new Date(data.lastRun!).toLocaleString("th-TH", {
                  timeZone: "Asia/Bangkok",
                }) +
                " · " +
                data.sync.orders +
                " SO"
              : t(
                  "ยังไม่ยืนยันรอบล่าสุด · ตรวจเวลาแต่ละใบ",
                  "Last sync unavailable; check individual timestamps",
                )}
          </p>
          {!data.rows.length && (
            <p>{t("ไม่พบ SO ในทะเบียนนี้", "No matching sales orders")}</p>
          )}
          {data.rows.map((r) => (
            <details key={r.so} className="border-t py-3">
              <summary className="cursor-pointer">
                <strong>{r.so}</strong> · {r.customer} · {r.status} ·{" "}
                {r.forecast_id ? "CRM" : r.tracking_id ? "D365 + CRM" : "D365"}
              </summary>
              <div className="mt-2 space-y-2">
                <p>
                  Customer: {r.account} · Reference: {r.reference || "—"}
                </p>
                <p>
                  {t("วันที่เปิด", "Created")} {r.created_at.slice(0, 10)} ·{" "}
                  {t("วันรับตาม ERP", "Receipt date")}{" "}
                  {r.receipt?.slice(0, 10) || "—"} · {t("ตรวจเมื่อ", "Checked")}{" "}
                  {new Date(r.checked_at).toLocaleString("th-TH", {
                    timeZone: "Asia/Bangkok",
                  })}
                </p>
                <div className="flex flex-wrap gap-4 text-primary underline">
                  {r.forecast_id && (
                    <Link to={"/fulfillment?request=" + r.forecast_id}>
                      CRM Request
                    </Link>
                  )}
                  {r.tracking_id && (
                    <Link to={"/fulfillment?order=" + r.tracking_id}>
                      {t("ติดตามการส่ง", "Delivery")}
                    </Link>
                  )}
                  <a
                    href="https://ddcthailand.operations.dynamics.com/?cmp=ddc&mi=SalesTableListPage"
                    target="_blank"
                    rel="noreferrer"
                  >
                    D365 · {r.so}
                  </a>
                </div>
              </div>
            </details>
          ))}
          {(offset > 0 || data.more) && (
            <div className="flex gap-3">
              <button
                className="ff-outline"
                disabled={!offset}
                onClick={() => page(offset - 50)}
              >
                ←
              </button>
              <button
                className="ff-outline"
                disabled={!data.more}
                onClick={() => page(offset + 50)}
              >
                →
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}
