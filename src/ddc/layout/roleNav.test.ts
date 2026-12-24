import { describe, expect, it } from "vitest";
import {
  bottomItemsFor,
  isNavActive,
  mainItemsFor,
  NAV_ITEMS,
  roleNavFor,
} from "./roleNav";
import { pendingCoCheckCount } from "./useNavCounts";

const ROLES = [
  "sales_rep",
  "sales_engineer",
  "sales_admin",
  "sales_manager",
  "super_admin",
  "finance",
  undefined,
];
const labels = (role: string) => mainItemsFor(role).map((i) => i.label.th);

describe("role navigation", () => {
  it("keeps every role at seven main items or fewer, without Excel", () => {
    for (const role of ROLES) {
      expect(mainItemsFor(role).length).toBeLessThanOrEqual(7);
      expect(bottomItemsFor(role).length).toBeLessThanOrEqual(4);
    }
    for (const item of Object.values(NAV_ITEMS))
      expect(`${item.label.th} ${item.label.en}`).not.toMatch(/excel/i);
  });

  it("gives Sales their work menu and the SO FAB", () => {
    for (const role of ["sales_rep", "sales_engineer"]) {
      expect(labels(role)).toEqual([
        "แดชบอร์ด",
        "งานของฉัน",
        "คำขอ SO ของฉัน",
        "บันทึกเข้าพบ",
        "ลูกค้า",
        "แค็ตตาล็อก",
        "ปฏิทิน",
      ]);
      expect(roleNavFor(role).fab).toBe(true);
    }
  });

  it("gives Sales Admin the confirmation queue", () => {
    expect(labels("sales_admin")).toEqual([
      "แดชบอร์ด",
      "คิวยืนยันคำขอ SO",
      "ออเดอร์และการส่งมอบ",
      "ลูกค้า",
      "ปฏิทิน",
    ]);
    expect(roleNavFor("sales_admin").fab).toBe(true);
  });

  it("counts the requests waiting for a manager", () => {
    expect(labels("sales_manager")[0]).toBe("รอตรวจร่วม");
    expect(roleNavFor("sales_manager").fab).toBe(false);
    expect(
      pendingCoCheckCount({
        admin: false,
        manager: true,
        enabled: true,
        requests: [
          { status: "pending" },
          { status: "issued" },
          { status: "pending" },
        ] as never,
      }),
    ).toBe(2);
    expect(pendingCoCheckCount(undefined)).toBe(0);
  });

  it("shows settings to super_admin only", () => {
    for (const role of ROLES)
      expect(mainItemsFor(role).some((i) => i.key === "settings")).toBe(
        role === "super_admin",
      );
  });

  it("points visit links at the visits hub", () => {
    expect(NAV_ITEMS.calendar.to).toBe("/calendar");
    expect(NAV_ITEMS.team.to).toBe("/timeline");
  });
});

describe("isNavActive", () => {
  it("separates SO requests from the order register", () => {
    expect(
      isNavActive("/fulfillment?tab=requests", "/fulfillment", "?tab=requests"),
    ).toBe(true);
    expect(isNavActive("/fulfillment", "/fulfillment", "?tab=requests")).toBe(
      false,
    );
    expect(isNavActive("/fulfillment", "/fulfillment", "")).toBe(true);
    expect(isNavActive("/fulfillment?tab=requests", "/fulfillment", "")).toBe(
      false,
    );
  });

  it("matches nested paths but not prefixes or the root", () => {
    expect(isNavActive("/companies", "/companies/12/show", "")).toBe(true);
    expect(isNavActive("/companies", "/companies_x", "")).toBe(false);
    expect(isNavActive("/", "/companies", "")).toBe(false);
    expect(isNavActive("/", "/", "")).toBe(true);
  });
});
