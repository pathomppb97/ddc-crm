import type { Translate } from "../presentation";
import type { Role, Stage } from "./groups";

export const STAGES: Stage[] = [
  "awaiting",
  "cocheck",
  "opening",
  "verify",
  "issued",
  "returned",
];

export function stageLabel(stage: Stage, t: Translate): string {
  switch (stage) {
    case "awaiting":
      return t("รอ Sales Admin ยืนยัน (Actual)", "Awaiting Actual");
    case "cocheck":
      return t("รอ Sales Manager ตรวจร่วม", "Awaiting co-check");
    case "opening":
      return t("กำลังเปิด SO ใน D365", "Opening SO");
    case "verify":
      return t("ต้องตรวจผล ERP", "ERP check needed");
    case "issued":
      return t("ออก SO แล้ว", "SO issued");
    case "returned":
      return t("ส่งกลับ Sales Admin", "Returned");
  }
}

export const STAGE_TONE: Record<Stage, string> = {
  awaiting: "rq-tone-attention",
  cocheck: "rq-tone-cocheck",
  opening: "rq-tone-neutral",
  verify: "rq-tone-danger",
  issued: "rq-tone-issued",
  returned: "rq-tone-danger",
};

/** Label of the next action for this role, or "" when it is someone else's turn. */
export function nextActionLabel(
  stage: Stage,
  role: Role,
  t: Translate,
): string {
  if (
    (role === "admin" || role === "super") &&
    (stage === "awaiting" || stage === "returned")
  )
    return t("ยืนยันยอด", "Confirm Actual");
  if ((role === "manager" || role === "super") && stage === "cocheck")
    return t("ตรวจร่วม", "Co-check");
  if ((role === "manager" || role === "super") && stage === "verify")
    return t("ตรวจ ERP", "Check ERP");
  return "";
}

export const fmt = (n: number) =>
  n.toLocaleString("en-US", { maximumFractionDigits: 3 });

export const bangkok = (iso?: string | null) =>
  iso
    ? new Date(iso).toLocaleString("th-TH", { timeZone: "Asia/Bangkok" })
    : "";
