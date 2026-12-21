import { describe, expect, it } from "vitest";
import {
  activeNavKey,
  isNavActive,
  mainItemsFor,
  ORDERS_PATH,
  REQUESTS_PATH,
  ROLE_LABELS,
  roleKind,
} from "./roleNav";

describe("activeNavKey", () => {
  it("highlights the request queue for a single-request deep link", () => {
    expect(isNavActive(REQUESTS_PATH, "/fulfillment", "?request=r1")).toBe(
      true,
    );
    expect(isNavActive(ORDERS_PATH, "/fulfillment", "?request=r1")).toBe(false);
  });

  it("keeps the order register for order links", () => {
    const items = mainItemsFor("sales_admin");
    expect(activeNavKey(items, "/fulfillment", "?order=o1")).toBe(ORDERS_PATH);
    expect(activeNavKey(items, "/fulfillment", "?tab=requests")).toBe(
      REQUESTS_PATH,
    );
  });

  it("falls back to the base path when no item matches exactly", () => {
    // Sales has no order register; fulfillment routes still light up.
    const items = mainItemsFor("sales_rep");
    expect(activeNavKey(items, "/fulfillment", "?order=o1")).toBe(
      REQUESTS_PATH,
    );
    expect(activeNavKey(items, "/fulfillment/anything", "")).toBe(
      REQUESTS_PATH,
    );
  });

  it("never falls back to the dashboard root", () => {
    expect(activeNavKey([{ to: "/" }], "/unknown", "")).toBeUndefined();
  });
});

describe("ROLE_LABELS", () => {
  it("names every role kind in Thai", () => {
    expect(ROLE_LABELS[roleKind("sales_admin")].th).toBe("Sales Admin");
    expect(ROLE_LABELS[roleKind("sales_manager")].th).toBe("ผู้จัดการฝ่ายขาย");
    expect(ROLE_LABELS[roleKind("nobody")].th).toBe("ผู้ใช้งาน");
  });
});
