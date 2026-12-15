import { describe, expect, it } from "vitest";
import {
  activityDay,
  calendarDays,
  demandByUnit,
  matchesPart,
  shiftDate,
  shiftMonth,
  startOfDay,
} from "./fieldOverview";

describe("Field product search and visit quantities", () => {
  it("finds part numbers, dimensions, descriptions and English names even with spacing differences", () => {
    const product = {
      part_number: "1DD A1",
      name: "ใบมีด 5 mm",
      name_en: "Cane Knife",
      description: "Fits JD 570",
    };
    for (const term of ["1dda1", "5mm", "knife", "jd570", ""])
      expect(matchesPart(product, term)).toBe(true);
    expect(matchesPart(product, "A2")).toBe(false);
  });

  it("keeps reported units apart, falls back to the product unit and never guesses an unknown unit", () => {
    const totals = demandByUnit(
      [
        { product_id: 12, quantity: 10, uom: "pcs" },
        { product_id: "12", quantity: "4", uom: "set" },
        { product_id: 12, quantity: 2 },
        { product_id: 13, quantity: 1 },
        { product_id: 14, quantity: null },
        { product_id: 14, quantity: "invalid" },
      ],
      [{ id: 12, uom: "pcs" }],
    );
    expect([...totals.get("12")!]).toEqual([
      ["pcs", 12],
      ["set", 4],
    ]);
    expect([...totals.get("13")!]).toEqual([["", 1]]);
    expect(totals.has("14")).toBe(false);
  });
});

describe("Bangkok activity calendar", () => {
  it("keeps adjacent days in distinct local dates across midnight", () => {
    expect(activityDay("2026-12-14T16:59:59.999Z")).toBe("2026-12-14");
    expect(activityDay("2026-12-14T17:00:00.000Z")).toBe("2026-12-15");
    expect(activityDay("unknown")).toBe("");
    expect(startOfDay("2026-12-15")).toBe("2026-12-14T17:00:00.000Z");
  });
  it("spans six Monday-based weeks over the year boundary, including leap days", () => {
    const days = calendarDays("2026-12-15");
    expect(days).toHaveLength(42);
    expect(days[0]).toBe("2026-11-30");
    expect(days[41]).toBe("2027-01-10");
    expect(shiftDate(days[41], 1)).toBe("2027-01-11");
    expect(shiftMonth("2026-12-31", 1)).toBe("2027-01-01");
    expect(shiftMonth("2027-01-31", -1)).toBe("2026-12-01");
    expect(calendarDays("2028-02-01")).toContain("2028-02-29");
  });
});
