import { describe, it, expect } from "vitest";
import { inventoryCode } from "./inventoryCode";
describe("D365 order inventory identifiers", () => {
  it("maps verified order descriptions independently of catalog membership", () => {
    expect(
      [
        "ใบมีดตัดโคนอ้อย 5 มม. 16°",
        "ใบมีดสับท่อน CASE 65×845×8 มม.",
        "ใบมีดสับท่อน JD570 95×910×8 มม.",
      ].map(inventoryCode),
    ).toEqual(["1DD05012", "1DD05026", "1DD05028"]);
    expect(inventoryCode(" 1DD05028 ")).toBe("1DD05028");
  });
  it("does not substitute a different angle or a hub variant", () => {
    expect(inventoryCode("ใบมีดตัดโคนอ้อย 4 มม. (รอยืนยันมุม)")).toBe("");
    expect(inventoryCode("Sprocket JD 17T")).not.toBe(
      inventoryCode("Sprocket JD 17T HUB"),
    );
  });
});
