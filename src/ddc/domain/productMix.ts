import { nameKind, type ProductKind } from "./orderProductGroup";
import type { SalesEvidenceRow } from "./salesEvidence";

/** Fixed order: slice position and colour follow the group, never its rank. */
export const mixGroups = [
  { key: "base", label: ["ใบมีดตัดโคนอ้อย", "Base cutter blades"] },
  { key: "chopper", label: ["ใบมีดสับท่อน", "Chopper blades"] },
  { key: "gear", label: ["เฟืองและสเตอร์", "Gears and sprockets"] },
  { key: "fan", label: ["ใบพัดลม", "Fan blades"] },
  { key: "blade", label: ["ใบมีดอื่น", "Other blades"] },
  { key: "shear", label: ["Shear Plate", "Shear plates"] },
  { key: "other", label: ["อื่นๆ", "Other"] },
] as const;
export type MixKey = (typeof mixGroups)[number]["key"];

const kinds: Partial<Record<ProductKind, MixKey>> = {
  base: "base",
  chopper: "chopper",
  blade: "blade",
  fan: "fan",
  gear: "gear",
  sprocket: "gear",
};

export function mixKeyOf(itemName: string): MixKey {
  const name = itemName.trim();
  if (/shear plate/i.test(name)) return "shear";
  // Chopper blades for harvesters are also sold under the general blade name.
  if (/^ใบมีดรถตัดอ้อย\s*สับท่อน/.test(name)) return "chopper";
  if (/^ใบมีดรถตัดอ้อย\s*สับโคน/.test(name)) return "base";
  return kinds[nameKind(name)] ?? "other";
}

export interface MixGroup<T> {
  key: MixKey;
  label: readonly [string, string];
  rows: T[];
  value: number;
  /** Part of the positive total; null when credits leave nothing to draw. */
  share: number | null;
}

export function productMix<T extends SalesEvidenceRow>(
  rows: readonly T[],
): MixGroup<T>[] {
  const groups = mixGroups.flatMap(({ key, label }) => {
    const own = rows.filter((row) => mixKeyOf(row.itemName) === key);
    const cents = own.reduce((n, r) => n + Math.round(r.valueExVat * 100), 0);
    return own.length ? [{ key, label, rows: own, value: cents / 100 }] : [];
  });
  const positive = groups.reduce((n, g) => n + Math.max(0, g.value), 0);
  return groups.map((g) => ({
    ...g,
    share: g.value > 0 ? g.value / positive : null,
  }));
}

export interface ProductCustomer {
  name: string;
  quantity: number;
  value: number;
}

export function customersOf(
  rows: readonly SalesEvidenceRow[],
): ProductCustomer[] {
  const totals = new Map<string, ProductCustomer>();
  for (const row of rows) {
    const found = totals.get(row.customerCode);
    totals.set(row.customerCode, {
      name: row.customerName || row.customerCode,
      quantity: (found?.quantity ?? 0) + (row.openQty ?? row.quantity),
      value:
        (Math.round((found?.value ?? 0) * 100) +
          Math.round(row.valueExVat * 100)) /
        100,
    });
  }
  return [...totals.values()].sort((a, b) => b.value - a.value);
}
