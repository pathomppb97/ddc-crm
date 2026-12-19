import { describe, expect, it } from "vitest";
import {
  applyProduct,
  hasLineErrors,
  lineErrors,
  newLine,
  requestedDateError,
} from "./lineDraft";
import {
  findProduct,
  productOptions,
  searchProducts,
  type ProductOption,
} from "./products";
import { requestRoute } from "./route";

const t = (_th: string, en: string) => en;

const line = (qty: string) => ({
  ...newLine("P1"),
  description: "Blade",
  unit: "PCS",
  qty,
});

describe("Forecast line validation", () => {
  it("accepts whole quantities above zero only", () => {
    expect(lineErrors(line("12"), t)).toEqual({});
    for (const qty of ["0", "1.5", "-3", "abc", "1e3"])
      expect(lineErrors(line(qty), t).qty).toBe(
        "Qty must be a whole number above 0",
      );
    expect(lineErrors(line(""), t).qty).toBe("Enter the Forecast qty");
  });

  it("requires description and unit but leaves the item code optional", () => {
    const errors = lineErrors({ ...newLine(), qty: "1" }, t);
    expect(errors).toEqual({
      description: "Enter a description",
      unit: "Enter a unit",
    });
    expect(hasLineErrors([line("1"), { ...line("1"), unit: " " }], t)).toBe(
      true,
    );
  });

  it("fills code, description and unit from a picked product", () => {
    const picked = applyProduct(
      { ...newLine("1dd"), unit: "SET" },
      {
        code: "1DD05011",
        name: "Blade",
        unit: "",
        status: "",
        inactive: false,
      },
    );
    expect(picked).toMatchObject({
      item: "1DD05011",
      description: "Blade",
      unit: "SET",
    });
  });

  it("rejects a requested date before today but allows an empty one", () => {
    expect(requestedDateError("", t, "2026-12-19")).toBe("");
    expect(requestedDateError("2026-12-19", t, "2026-12-19")).toBe("");
    expect(requestedDateError("2026-12-18", t, "2026-12-19")).toBe(
      "Choose today or later",
    );
  });
});

describe("product search", () => {
  const options = productOptions([
    { part_number: "1DD05011", name: "Base cutter blade", uom: "pcs" },
    {
      part_number: "2AB100",
      name: "Knife 1DD",
      custom_fields: { agriculture_master: { Unit: "set" } },
    },
    {
      part_number: "OLD-1",
      name: "Old blade",
      custom_fields: { d365_master: { status: "Discontinued" } },
    },
    { part_number: "1dd05011", name: "Duplicate" },
    { part_number: "", name: "No code" },
  ]);

  it("dedupes by code, reads unit fallbacks and D365 status", () => {
    expect(options.map((o) => o.code)).toEqual(["1DD05011", "2AB100", "OLD-1"]);
    expect(options[1].unit).toBe("set");
    expect(options[2]).toMatchObject({
      status: "Discontinued",
      inactive: true,
    });
  });

  it("ranks code-prefix matches first and hides discontinued items", () => {
    expect(searchProducts(options, "1dd").map((o) => o.code)).toEqual([
      "1DD05011",
      "2AB100",
    ]);
    expect(searchProducts(options, "blade").map((o) => o.code)).toEqual([
      "1DD05011",
    ]);
    expect(searchProducts(options, "", 1)).toHaveLength(1);
  });

  it("still resolves a discontinued code typed manually", () => {
    expect(findProduct(options, " old-1 ")?.name).toBe("Old blade");
    expect(findProduct(options, "")).toBeUndefined();
    expect(findProduct([] as ProductOption[], "X")).toBeUndefined();
  });
});

describe("request deep links", () => {
  const route = (query: string) => requestRoute(new URLSearchParams(query));

  it("opens the prefilled form from company and item links", () => {
    expect(route("tab=requests&new=1&company=42&item=AB+12%2F3")).toEqual({
      view: true,
      company: "42",
      item: "AB 12/3",
      creating: true,
      requestKey: null,
    });
  });

  it("treats new=1 alone as the requests tab and falls back to companyId", () => {
    expect(route("new=1&companyId=7")).toMatchObject({
      view: true,
      company: "7",
      creating: true,
    });
    expect(route("companyId=7")).toMatchObject({ view: false, company: "7" });
    expect(route("tab=requests&company=&item=")).toMatchObject({
      company: null,
      item: null,
    });
  });
});
