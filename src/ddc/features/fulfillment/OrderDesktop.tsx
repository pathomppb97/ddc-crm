import { useState } from "react";
import { useCanAccess } from "ra-core";
import { CalendarDays, ChevronDown, Download, Printer } from "lucide-react";
import { bangkokToday, isImportedOrder } from "@/ddc/domain/fulfillment";
import { downloadXlsx } from "../spreadsheet";
import { useText, dateText, statusText } from "./presentation";
import type { OrderRow } from "./register";

type Range = { from: string; to: string };
export function OrderRange({
  range,
  label,
  onChange,
}: {
  range: Range;
  label: string;
  onChange: (next: Range) => void;
}) {
  const t = useText();
  return (
    <details
      className="od-range"
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          e.currentTarget.open = false;
          e.currentTarget.querySelector("summary")?.focus();
        }
      }}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget))
          e.currentTarget.open = false;
      }}
    >
      <summary>
        <CalendarDays aria-hidden="true" />
        <span>
          {!range.from && !range.to
            ? label
            : [
                range.from ? dateText(range.from, t) : "…",
                range.to ? dateText(range.to, t) : "…",
              ].join(" – ")}
        </span>
        <ChevronDown aria-hidden="true" />
      </summary>
      <div className="ff-panel">
        <strong>{label}</strong>
        <label>
          {t("จาก", "From")}
          <input
            type="date"
            max={range.to || undefined}
            value={range.from}
            onChange={(e) => onChange({ ...range, from: e.target.value })}
          />
        </label>
        <label>
          {t("ถึง", "To")}
          <input
            type="date"
            min={range.from || undefined}
            value={range.to}
            onChange={(e) => onChange({ ...range, to: e.target.value })}
          />
        </label>
        <button
          type="button"
          className="ff-outline"
          onClick={() => onChange({ from: "", to: "" })}
        >
          {t("ล้างช่วงวันที่", "Clear dates")}
        </button>
        <button
          type="button"
          className="ff-primary"
          onClick={(e) => {
            const details = e.currentTarget.closest("details");
            if (details) details.open = false;
          }}
        >
          {t("เสร็จ", "Done")}
        </button>
      </div>
    </details>
  );
}

export function OrderExport({
  entries,
  print = false,
}: {
  entries: { row: OrderRow; index: number }[];
  print?: boolean;
}) {
  const t = useText();
  const owners = new Set(entries.map(({ row }) => row.record.ownerId));
  // A mixed-owner report needs a global grant, including when the read scope is broader.
  const { canAccess } = useCanAccess({
    resource: "sales_orders",
    action: "export",
    record: {
      sales_id: owners.size === 1 ? entries[0].row.record.ownerId : null,
    },
  });
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  async function save() {
    if (!canAccess || busy || !entries.length) return;
    setBusy(true);
    setFailed(false);
    try {
      const columns = [
        ["customer", t("รหัสลูกค้า CRM", "CRM customer ID")],
        ["order", t("ออเดอร์", "Order")],
        ["so", "SO"],
        ["date", t("วันที่รับออเดอร์", "Order date")],
        ["pr", "PR"],
        ["po", "PO"],
        ["stage", t("สถานะ PR", "PR status")],
        ["part", t("สินค้า", "Product")],
        ["unit", t("หน่วย", "Unit")],
        ["qty", t("สั่งซื้อ", "Ordered")],
        ["requested", t("ขอซื้อ", "PR qty")],
        ["shipped", t("ส่งออก", "Shipped")],
        ["received", t("ลูกค้ารับ", "Received")],
        ["reserved", t("จองรอส่ง", "Reserved")],
        ["short", t("ขาดจัดสรร", "Allocation shortage")],
        ["promised", t("วันส่งตามสัญญา", "Promised date")],
        ["eta", "ETA"],
      ];
      await downloadXlsx(
        columns.map(([key, header]) => ({ key, header })),
        entries.map(({ row, index }) => {
          const data = row.record.data;
          const line = data.lines[index];
          const amount = row.summary.lines[index];
          const so = data.customerOrder?.salesOrderNo;
          return {
            customer: data.companyId,
            order: isImportedOrder(data.orderNo) ? null : data.orderNo,
            so: so && !isImportedOrder(so) ? so : null,
            date: data.orderDate,
            pr: data.prNumber,
            po: data.poNumber,
            stage: statusText(data.prStatus, t),
            part: line.partNumber,
            unit: line.unit,
            qty: line.orderedQty,
            requested: line.prQty,
            shipped: amount.shippedQty,
            received: amount.receivedQty,
            reserved: amount.reservedRemainingQty,
            short: amount.shortageQty,
            promised: data.promisedDate,
            eta: data.etaDate,
          };
        }),
        "DDC-" +
          (print ? "Order" : "Procurement") +
          "-" +
          bangkokToday() +
          ".xlsx",
      );
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }
  if (!canAccess) return null;
  return (
    <>
      {failed && (
        <span role="alert">{t("ส่งออกไม่สำเร็จ", "Export failed")}</span>
      )}
      <button
        className="ff-outline"
        type="button"
        onClick={() => void save()}
        disabled={busy || !entries.length}
      >
        <Download aria-hidden="true" />
        {t("ส่งออก Excel", "Export Excel")}
      </button>
      {print && (
        <button
          className="ff-primary"
          type="button"
          onClick={() => window.print()}
        >
          <Printer aria-hidden="true" />
          {t("พิมพ์ใบออเดอร์", "Print order")}
        </button>
      )}
    </>
  );
}
