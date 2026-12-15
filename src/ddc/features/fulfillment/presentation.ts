import { useDdcLocale } from "@/ddc/ui/labels";
import { RegisterError } from "./client";

export type Translate = (th: string, en: string) => string;

export function useText(): Translate {
  const locale = useDdcLocale();
  return (th, en) => (locale === "th" ? th : en);
}

const stages = {
  open: ["เปิดงาน", "Open"],
  in_progress: ["กำลังดำเนินงาน", "In progress"],
  on_hold: ["พักงาน", "On hold"],
  delivered: ["ลูกค้ารับครบ", "Delivered in full"],
  unassessed: [
    "ยังไม่ประเมินความจำเป็นต้องเปิด PR",
    "PR need not yet assessed",
  ],
  not_required: ["ไม่ต้องเปิด PR", "PR not required"],
  draft: ["ร่าง PR", "Draft PR"],
  submitted: ["รออนุมัติ PR", "Awaiting PR approval"],
  approved: ["อนุมัติ PR แล้ว", "PR approved"],
  rejected: ["ปฏิเสธ PR", "PR rejected"],
  ordered: ["ออก PO แล้ว", "PO issued"],
  received: ["รับของจากผู้ขายแล้ว", "Supplier goods received"],
  not_shipped: ["รอจัดส่ง", "Awaiting dispatch"],
  partially_shipped: ["ส่งออกบางส่วน", "Partially dispatched"],
  in_transit: ["อยู่ระหว่างขนส่ง", "In transit"],
  partially_received: ["ลูกค้ารับบางส่วน", "Partially received"],
} as const;

export function statusText(status: keyof typeof stages, t: Translate) {
  const [thai, english] = stages[status];
  return t(thai, english);
}

export function dateText(value: string | null, t: Translate, time = false) {
  if (!value) return t("ยังไม่ระบุ", "Unknown");
  const date = new Date(
    value.length === 10 ? value + "T00:00:00+07:00" : value,
  );
  if (!Number.isFinite(date.valueOf())) return value;
  return new Intl.DateTimeFormat(t("th-TH", "en-GB"), {
    timeZone: "Asia/Bangkok",
    year: "numeric",
    month: "short",
    day: "numeric",
    ...(time ? { hour: "2-digit", minute: "2-digit" } : {}),
  }).format(date);
}

export function days(value: number | null, t: Translate) {
  return value === null
    ? t("ยังไม่ทราบ", "Unknown")
    : `${value} ${t("วัน", value === 1 ? "day" : "days")}`;
}

export function errorText(error: Error, t: Translate) {
  if (error instanceof RegisterError) {
    if (error.status === 401)
      return t(
        "เซสชันหมดอายุ กรุณาเข้าสู่ระบบ CRM อีกครั้ง",
        "Your session expired. Sign in to CRM again.",
      );
    if (error.status === 403)
      return t(
        "บัญชีนี้ไม่มีสิทธิ์ดำเนินการนี้",
        "Your account lacks permission for this action.",
      );
    if (error.code === "duplicate_order")
      return t(
        "เลข Order นี้มีในทะเบียนแล้ว กรุณาตรวจเลขที่เอกสาร",
        "This order number is already in the register. Check the document number.",
      );
    if (error.status === 409)
      return t(
        "มีคนแก้ไขงานนี้แล้ว กรุณาเปิดข้อมูลล่าสุดก่อนบันทึกอีกครั้ง",
        "Someone updated this order. Open the latest revision before saving again.",
      );
  }
  return error.message;
}

export const selectStyle =
  "h-9 w-full min-w-0 rounded-md border border-input bg-card px-2 text-sm disabled:opacity-65";

export { Field, Section, Metric } from "./OrderFields";
