import { describe, expect, it } from "vitest";
import { harvesterModels, partFitment } from "./partFitment";

describe("part fitment", () => {
  it("assigns each drawn shear plate to one model", () => {
    const counts = new Map<string, number>();
    for (let fg = 1; fg <= 35; fg++) {
      const model = partFitment(`1DD176${String(fg).padStart(2, "0")}`)?.model;
      counts.set(String(model), (counts.get(String(model)) ?? 0) + 1);
    }
    expect(harvesterModels.map((m) => counts.get(m.key))).toEqual([
      6, 6, 7, 6, 2, 1, 1, 1, 3, 1, 1,
    ]);
  });
  it("marks offset holes only where the drawing does", () => {
    const offset = Array.from({ length: 35 }, (_, i) => i + 1).filter(
      (fg) =>
        partFitment(`1DD176${String(fg).padStart(2, "0")}`)?.holes === "offset",
    );
    expect(offset).toEqual([14, 22, 27, 28]);
  });
  it("leaves hole type and unknown parts empty", () => {
    expect(partFitment(" 1dd17001 ")).toEqual({ model: "jd3520" });
    expect(partFitment("1DD05011")).toBeUndefined();
    expect(partFitment(null)).toBeUndefined();
  });
});
