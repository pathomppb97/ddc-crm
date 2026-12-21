import { describe, expect, it } from "vitest";
import { filterMachineBrands, mergeMachineBrands } from "./machineBrands";
import { d365StateOf, isCancelledName, productStatus } from "./productStatus";

describe("product master status", () => {
  it("marks names containing (ยกเลิก) as inactive", () => {
    expect(isCancelledName("ใบมีดตัดอ้อย (ยกเลิก)")).toBe(true);
    expect(isCancelledName("ใบมีด ( ยกเลิก )")).toBe(true);
    expect(isCancelledName("ใบมีด（ยกเลิก）")).toBe(true);
    expect(isCancelledName("ยกเลิกการผลิต")).toBe(false);
    expect(productStatus({ name: "ใบมีด (ยกเลิก)" })).toMatchObject({
      state: "inactive",
      reason: "cancelled_name",
    });
  });

  it("uses the D365 status and sync time when synced", () => {
    expect(
      productStatus({
        name: "ใบมีด",
        custom_fields: {
          d365_master: {
            item_status: "Active",
            checked_on: "2026-12-15",
            environment: "production",
          },
        },
      }),
    ).toEqual({
      state: "active",
      reason: "d365",
      d365Status: "Active",
      syncedAt: "2026-12-15",
      environment: "production",
    });
  });

  it("lets the cancelled name win over an active D365 status", () => {
    expect(
      productStatus({
        name: "ใบมีด (ยกเลิก)",
        custom_fields: { d365_master: { status: "Active" } },
      }),
    ).toMatchObject({ state: "inactive", d365Status: "Active" });
  });

  it("reports unknown when nothing is synced", () => {
    expect(productStatus({ name: "ใบมีด", custom_fields: {} })).toEqual({
      state: "unknown",
      reason: "none",
      d365Status: null,
      syncedAt: null,
      environment: null,
    });
    expect(d365StateOf("Blocked")).toBe("inactive");
    expect(d365StateOf("Released")).toBe("active");
    expect(d365StateOf("Draft")).toBe("unknown");
  });
});

describe("machine brands merge", () => {
  const manufacturers = [
    { id: 1, name: "Case IH", country: "USA", is_active: true },
    { id: 2, name: "John Deere", country: null, is_active: true },
    { id: 3, name: "Old Maker", is_active: false },
  ];
  const brands = [
    { id: 10, code: "CIH", name: " case  ih ", owner_type: "third_party" },
    { id: 11, code: "DDC", name: "DDC Blade", owner_type: "ddc_owned" },
  ];
  const models = [
    { manufacturer_id: 1 },
    { manufacturer_id: 1 },
    { manufacturer_id: 2 },
    { manufacturer_id: null },
  ];

  it("folds same-name brands into the manufacturer and keeps the rest", () => {
    const rows = mergeMachineBrands(manufacturers, brands, models);
    expect(rows.map((row) => row.name)).toEqual([
      "Case IH",
      "John Deere",
      "DDC Blade",
      "Old Maker",
    ]);
    expect(rows[0]).toMatchObject({
      manufacturerId: 1,
      brandId: 10,
      brandCode: "CIH",
      modelCount: 2,
      country: "USA",
    });
    expect(rows[2]).toMatchObject({
      manufacturerId: null,
      brandId: 11,
      ownerType: "ddc_owned",
    });
    expect(rows[3].active).toBe(false);
  });

  it("searches name, code and country", () => {
    const rows = mergeMachineBrands(manufacturers, brands, models);
    expect(filterMachineBrands(rows, "cih").map((r) => r.name)).toEqual([
      "Case IH",
    ]);
    expect(filterMachineBrands(rows, "usa").map((r) => r.name)).toEqual([
      "Case IH",
    ]);
    expect(filterMachineBrands(rows, " ")).toHaveLength(4);
  });
});
