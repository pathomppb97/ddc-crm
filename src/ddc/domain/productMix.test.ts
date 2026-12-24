import { expect, it } from "vitest";
import { customersOf, mixKeyOf, productMix } from "./productMix";
import type { SalesEvidenceRow } from "./salesEvidence";

const row = (itemName: string, valueExVat: number, customerCode = "C1") =>
  ({
    itemName,
    valueExVat,
    customerCode,
    customerName: customerCode,
    quantity: 2,
    openQty: null,
  }) as SalesEvidenceRow;

it.each([
  ["ใบมีดตัดโคนอ้อย 90x260x5mm", "base"],
  ["ใบมีดรถตัดอ้อย สับโคน ขนาด 90 มิล", "base"],
  ["ใบมีดรถตัดอ้อย สับท่อน ขนาด 65 มิล", "chopper"],
  ["เฟืองรถตัดอ้อย CASE 11T", "gear"],
  ["SPROCKET JOHN DEERE-17T", "gear"],
  ["Base Cutter Shear Plate FG15", "shear"],
  ["ใบมีดตัดหญ้า 14 นิ้ว", "blade"],
  ["เศษเหล็ก จากกระบวนการผลิต", "other"],
])("puts %s in %s", (name, key) => {
  expect(mixKeyOf(name)).toBe(key);
});

it("keeps the net total and draws only groups with a positive value", () => {
  const mix = productMix([
    row("ใบมีดตัดโคนอ้อย", 300),
    row("ใบมีดสับท่อน", 100),
    row("ใบพัดลม CASE", -50),
  ]);
  expect(mix.map((g) => [g.key, g.value, g.share])).toEqual([
    ["base", 300, 0.75],
    ["chopper", 100, 0.25],
    ["fan", -50, null],
  ]);
});

it("lists the buyers of a product by value", () => {
  expect(customersOf([row("A", 10), row("A", 50, "C2"), row("A", 5)])).toEqual([
    { name: "C2", quantity: 2, value: 50 },
    { name: "C1", quantity: 4, value: 15 },
  ]);
});
