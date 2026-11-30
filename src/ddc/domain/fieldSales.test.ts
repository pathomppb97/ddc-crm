import { describe, expect, it } from "vitest";
import {
  buildGoogleMapsUrl,
  computeCapacityTotals,
  computeEstimatedSeasonQty,
  extractCoordsFromText,
  inferCustomerGroupCode,
  toLineUrl,
  toTelHref,
  totalFleetVehicles,
} from "./fieldSales";

describe("fieldSales domain helpers", () => {
  it("infers 5 Agriculture customer groups from Thai names", () => {
    expect(inferCustomerGroupCode("โรงงานนํ้าตาลทิพย์สุโขทัย")).toBe(
      "sugar_mill",
    );
    expect(inferCustomerGroupCode("อู่รถตัดอ้อย_ช่างเอ็ม")).toBe("repair_shop");
    expect(inferCustomerGroupCode("ไร่อ้อยกำนันแดง")).toBe("farm_owner");
    expect(inferCustomerGroupCode("สหกิจอะไหล่เกษตร")).toBe("parts_shop");
    expect(inferCustomerGroupCode("บจก. สยามแทรกเตอร์ ดีลเลอร์")).toBe(
      "dealer",
    );
  });

  it("extracts DMS coordinates pasted into legacy Excel customer names and decimal URLs", () => {
    const dms = extractCoordsFromText(
      `ไร่พลชะนะ (@17°33'14.3"N 100°06'11.1"E)`,
    );
    expect(dms).not.toBeNull();
    expect(dms!.lat).toBeCloseTo(17.553972, 4);
    expect(dms!.lng).toBeCloseTo(100.103083, 4);

    const maps = extractCoordsFromText(
      "https://www.google.com/maps?q=17.5152,99.7614",
    );
    expect(
      extractCoordsFromText("อ.ศรีสัชนาลัย จ.สุโขทัย (17.5152, 99.7614)"),
    ).toEqual({ lat: 17.5152, lng: 99.7614 });

    expect(maps).toEqual({ lat: 17.5152, lng: 99.7614 });

    expect(buildGoogleMapsUrl(17.5152, 99.7614)).toBe(
      "https://www.google.com/maps?q=17.5152,99.7614",
    );
  });

  it("computes bidirectional fleet tonnage and seasonal part replacement estimates", () => {
    const vehicles = totalFleetVehicles([
      { brand: "John Deere", model: "CH570", count: 19 },
      { brand: "Case IH", model: "A8000", count: 19 },
      { brand: "LiuGong", model: "S935", count: 4 },
    ]);
    expect(vehicles).toBe(42);

    expect(
      computeCapacityTotals({
        totalVehicles: 42,
        tonsPerVehicle: null,
        totalTons: 720000,
        editedField: "totalTons",
      }),
    ).toEqual({ tonsPerVehicle: 17143, totalTons: 720000 });

    expect(
      computeCapacityTotals({
        totalVehicles: 4,
        tonsPerVehicle: 17500,
        totalTons: null,
        editedField: "tonsPerVehicle",
      }),
    ).toEqual({ tonsPerVehicle: 17500, totalTons: 70000 });

    // 70,000 tons / 350 tons per change * 10 blades = 2,000 blades/season
    expect(
      computeEstimatedSeasonQty({
        qtyPerChange: 10,
        intervalValue: 350,
        intervalUnit: "tons",
        totalTonsPerSeason: 70000,
        totalVehicles: 4,
      }),
    ).toBe(2000);

    // 2 sprockets per vehicle per season across 6 vehicles = 12/season
    expect(
      computeEstimatedSeasonQty({
        qtyPerChange: 2,
        intervalValue: 1,
        intervalUnit: "season",
        totalTonsPerSeason: null,
        totalVehicles: 6,
      }),
    ).toBe(12);
  });

  it("builds tel and LINE links cleanly", () => {
    expect(toTelHref("081-552-9100")).toBe("tel:0815529100");
    expect(toLineUrl("@pae.ddc")).toBe("https://line.me/ti/p/~pae.ddc");
  });
});
