import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useGetIdentity, type RaRecord } from "ra-core";
import { useNavigate } from "react-router";
import { Button } from "@/components/ui/button";
import { useDdcLocale } from "../ui/labels";
import { useFulfillmentAccess } from "../providers/useFulfillmentAccess";
import { quoteBalance } from "../domain/quoteBalance";
import { bangkokToday, parseFulfillmentOrder } from "../domain/fulfillment";
import { useRows } from "./useFollowUps";
import {
  fulfillmentRequest,
  readRegister,
  type FulfillmentRecord,
} from "./fulfillment/client";

export function QuoteOrderDraft({
  quote,
  items,
}: {
  quote: RaRecord;
  items: RaRecord[];
}) {
  const th = useDdcLocale() === "th",
    t = (a: string, b: string) => (th ? a : b);
  const access = useFulfillmentAccess(),
    { identity } = useGetIdentity();
  const key = ["fulfillment-register", identity?.id];
  const register = useQuery({
    queryKey: key,
    enabled: access && !!identity,
    queryFn: ({ signal }) => readRegister(signal),
    gcTime: 0,
  });
  const products = useRows("products", access),
    navigate = useNavigate(),
    cache = useQueryClient();
  const [amounts, setAmounts] = useState<Record<string, string>>({}),
    [reason, setReason] = useState(""),
    [ref, setRef] = useState(""),
    [day, setDay] = useState("");
  const [id] = useState(() => crypto.randomUUID());
  const [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  if (!access || !register.data?.permissions.create || !products.data)
    return null;
  let rows: ReturnType<typeof quoteBalance>;
  try {
    rows = quoteBalance(
      quote,
      items,
      products.data,
      register.data.records.map((r) => r.data),
    );
  } catch (e) {
    return <p>{String(e)}</p>;
  }
  const qty = (r: (typeof rows)[number]) => Number(amounts[r.id] ?? r.left);
  const partial = rows.some((r) => qty(r) !== r.left);
  const input = "block min-h-10 w-full rounded-lg border bg-background px-2";
  async function save() {
    setBusy(true);
    setError("");
    try {
      const data = parseFulfillmentOrder({
        orderNo: ref,
        companyId: String(quote.company_id),
        orderDate: day,
        stage: "open",
        notes: "",
        promisedDate: null,
        prNumber: "",
        shipments: [],
        quotation: {
          id: String(quote.id),
          number: quote.quotation_no,
          revision: quote.revision,
          reason,
        },
        lines: rows
          .filter((r) => qty(r) > 0)
          .map((r) => ({
            id: r.id,
            partNumber: r.partNumber,
            orderedQty: qty(r),
            unit: r.unit,
            onHandQty: null,
            allocatedQty: null,
            stockAsOf: null,
          })),
      });
      const result = await fulfillmentRequest<{ record: FulfillmentRecord }>(
        "",
        { method: "POST", body: { id, data } },
      );
      await cache.invalidateQueries({ queryKey: key });
      navigate("/fulfillment?order=" + result.record.id);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      void register.refetch();
    } finally {
      setBusy(false);
    }
  }
  return (
    <details className="rounded-lg border p-3 text-sm">
      <summary className="cursor-pointer font-semibold">
        {t(
          "สร้างร่างออเดอร์จากฉบับตอบรับ",
          "Draft an order from this acceptance",
        )}{" "}
        · {quote.quotation_no} R{quote.revision}
      </summary>
      <p className="my-3">
        {quote.payment_terms} · {quote.delivery_terms}
      </p>
      {rows.map((r) => (
        <label key={r.id} className="mb-2 block">
          #{r.id} · {r.partNumber} · {t("คงเหลือ", "Remaining")} {r.left} /{" "}
          {r.qty} {r.unit}
          <input
            className={input}
            type="number"
            min={0}
            max={r.left}
            step=".001"
            disabled={busy || !r.left}
            value={amounts[r.id] ?? r.left}
            onChange={(e) => setAmounts({ ...amounts, [r.id]: e.target.value })}
          />
        </label>
      ))}
      <label>
        {t("เลขติดตามออเดอร์", "Tracking number")}
        <input
          className={input}
          value={ref}
          onChange={(e) => setRef(e.target.value)}
        />
      </label>
      <label>
        {t("วันที่รับออเดอร์", "Order date")}
        <input
          className={input}
          type="date"
          max={bangkokToday()}
          value={day}
          onChange={(e) => setDay(e.target.value)}
        />
      </label>
      {partial && (
        <label>
          {t("เหตุผลแบ่งยอด", "Reason for partial order")}
          <input
            className={input}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
        </label>
      )}
      {error && (
        <p role="alert" className="text-destructive">
          {error}
        </p>
      )}
      <Button
        type="button"
        className="mt-3"
        disabled={
          busy ||
          !day ||
          !ref.trim() ||
          (partial && !reason.trim()) ||
          !rows.some((r) => qty(r) > 0) ||
          rows.some((r) => qty(r) > r.left || qty(r) < 0)
        }
        onClick={() => void save()}
      >
        {t("ยืนยันเปิดออเดอร์ใน CRM", "Confirm CRM order")}
      </Button>
    </details>
  );
}
