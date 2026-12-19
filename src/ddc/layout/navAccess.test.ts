import { describe, expect, it } from "vitest";
import {
  canCreateSoRequest,
  gateModulesForRole,
  soRequestLink,
} from "./navAccess";

const modules = [
  {
    group: "products",
    items: [{ resource: "products" }, { resource: "brands" }],
  },
  { group: "admin", items: [{ resource: "business_models" }] },
];

describe("navigation gating", () => {
  it("hides the settings group and master data from sales_rep", () => {
    const gated = gateModulesForRole(modules, "sales_rep");
    expect(gated.map((m) => m.group)).toEqual(["products"]);
    expect(gated[0].items).toEqual([{ resource: "products" }]);
  });

  it("shows everything to super_admin", () => {
    expect(gateModulesForRole(modules, "super_admin")).toEqual(modules);
  });
});

describe("SO request entry points", () => {
  it("builds the customer deep link", () => {
    expect(soRequestLink({ company: 42 })).toBe(
      "/fulfillment?tab=requests&new=1&company=42",
    );
  });

  it("builds the catalog item deep link", () => {
    expect(soRequestLink({ item: "AB 12/3" })).toBe(
      "/fulfillment?tab=requests&new=1&item=AB+12%2F3",
    );
  });

  it("allows only forecast-creating roles", () => {
    for (const role of ["sales_rep", "sales_engineer", "sales_admin"])
      expect(canCreateSoRequest(role)).toBe(true);
    expect(canCreateSoRequest("finance")).toBe(false);
    expect(canCreateSoRequest(null)).toBe(false);
  });
});
