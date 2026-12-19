import type { DashboardLineItem } from "./dashboardEvidenceTypes";
export const labels = {
  blade: ["ใบมีด", "Blades"],
  base: ["ใบมีดตัดโคนอ้อย", "Base cutter blades"],
  chopper: ["ใบมีดสับท่อน", "Chopper blades"],
  sprocket: ["สเตอร์", "Sprockets"],
  gear: ["เฟือง", "Gears"],
  safety: ["เซฟตี้", "Safety"],
  fan: ["ใบพัดลม", "Fan blades"],
  swing: ["สวิงเทเบิล", "Swing Table"],
  adaptor: ["อะแดปเตอร์", "Adaptors"],
  drive: ["ระบบขับเคลื่อน", "Drive components"],
  shaft: ["เพลา", "Shafts"],
  unknown: ["รอจัดกลุ่ม", "Unclassified"],
} as const;
export type ProductKind = keyof typeof labels;
const codes = new Map<string, ProductKind>([
  ["BASE_CUTTER_BLADE", "base"],
  ["CHOPPER_BLADE", "chopper"],
  ["SPROCKET", "sprocket"],
  ["GEAR", "gear"],
  ["DRIVE_COMPONENT", "drive"],
  ["SHAFT", "shaft"],
  ["FAN_BLADE", "fan"],
]);
export function masterKind(code: unknown, name: unknown): ProductKind {
  return (
    codes.get(String(code)) ?? (code ? "unknown" : nameKind(String(name ?? "")))
  );
}
// Descriptions establish a reporting group only. They never establish SKU identity.
export function nameKind(raw: string): ProductKind {
  const name = raw.normalize("NFKC").trim().toLowerCase();
  if (/^(ใบมีดตัดโคน|base cutter blade\b)/.test(name)) return "base";
  if (/^(ใบมีดสับ|chopper blade\b)/.test(name)) return "chopper";
  if (/^(ใบมีด|ชุดใบมีด|blade\b)/.test(name)) return "blade";
  if (/^(ใบพัดลม|fan blade\b)/.test(name)) return "fan";
  if (/^(สเตอร์|สโปรเก็ต|sprocket\b)/.test(name)) return "sprocket";
  if (/^(เฟือง|gear\b|adaptor pinion\b)/.test(name)) return "gear";
  if (/^(safety\b|เซฟตี้)/.test(name)) return "safety";
  if (/^swing table\b/.test(name)) return "swing";
  if (/^adaptor\b/.test(name)) return "adaptor";
  if (/^(เพลา|shaft\b)/.test(name)) return "shaft";
  return "unknown";
}
export function kindOf(
  item: Pick<DashboardLineItem, "partNumber" | "masterKind">,
) {
  return item.masterKind ?? nameKind(item.partNumber);
}
export function groupOf(kind: ProductKind): ProductKind {
  return kind === "base" || kind === "chopper" ? "blade" : kind;
}
