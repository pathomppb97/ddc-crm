import type { ErpCatalogDemand } from "../useErpCatalogDemand";

interface ErpDemandLineProps {
  demand: ErpCatalogDemand;
  partNumber: string;
  /** Name stored in CRM, compared with the D365 master name. */
  crmName: string;
  th: boolean;
}

const UNKNOWN = "—";

function format(value: string | null, th: boolean): string {
  if (value === null) return UNKNOWN;
  const number = Number(value);
  return Number.isFinite(number)
    ? number.toLocaleString(th ? "th-TH" : "en-GB")
    : value;
}

/** ERP open demand, on-hand stock and shortage for one catalog item. */
export const ErpDemandLine = ({
  demand,
  partNumber,
  crmName,
  th,
}: ErpDemandLineProps) => {
  if (demand.status !== "ready") return null;
  const row = demand.byItem.get(partNumber);
  if (!row) return null;
  const short = row.shortage !== null && Number(row.shortage) > 0;
  const unit = row.units.join("/");
  const nameDiffers =
    row.erpName !== null && row.erpName.trim() !== crmName.trim();
  return (
    <div
      className="mt-1 text-xs tabular-nums text-muted-foreground"
      data-testid="erp-demand"
    >
      {row.erpName === null && (
        <div className="font-semibold text-destructive">
          {th ? "ไม่พบรหัสนี้ใน D365" : "Item not found in D365"}
        </div>
      )}
      {row.cancelled && (
        <div className="font-semibold text-destructive">
          {th
            ? "ยกเลิกแล้วใน D365 — ห้ามเสนอขาย"
            : "Cancelled in D365 — do not quote"}
        </div>
      )}
      {nameDiffers && (
        <div className="text-amber-700 dark:text-amber-400">
          {th ? "ชื่อใน D365: " : "D365 name: "}
          {row.erpName}
        </div>
      )}
      {th ? "D365: ค้างส่ง " : "D365: open "}
      {format(row.backorder, th)}
      {unit && ` ${unit}`}
      {" · "}
      {th ? "สต็อก " : "stock "}
      {format(row.stock, th)}
      {" · "}
      <span className={short ? "font-semibold text-destructive" : undefined}>
        {th ? "ขาด " : "short "}
        {row.shortage === null
          ? UNKNOWN
          : format(short ? row.shortage : "0", th)}
      </span>
    </div>
  );
};

/** Header note: read time, loading or failure of the ERP figures. */
export const ErpDemandStatus = ({
  demand,
  th,
}: {
  demand: ErpCatalogDemand;
  th: boolean;
}) => {
  if (demand.status === "disabled") return null;
  if (demand.status === "loading")
    return (
      <p className="text-xs text-muted-foreground">
        {th ? "กำลังอ่านยอดจาก D365…" : "Reading figures from D365…"}
      </p>
    );
  if (demand.status === "error")
    return (
      <p className="text-xs text-destructive">
        {th ? "อ่านยอดจาก D365 ไม่สำเร็จ: " : "D365 figures unavailable: "}
        {demand.message}
      </p>
    );
  return (
    <p className="text-xs text-muted-foreground">
      {th
        ? "ยอดค้างส่ง (Backorder) และสต็อกจาก D365 อ่านเมื่อ "
        : "D365 open backorder and on-hand stock, read "}
      {new Date(demand.readAt).toLocaleString(th ? "th-TH" : "en-GB", {
        timeZone: "Asia/Bangkok",
      })}
    </p>
  );
};
