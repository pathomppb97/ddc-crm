import { describe, expect, it } from "vitest";
import {
  adminRequests,
  activeAdminRequest,
  canCreateSoRequest,
  gateModulesForRole,
  soRequestLink,
} from "./navAccess";

const item = (resource: string, th = resource) => ({
  resource,
  label: { th, en: th },
});
const modules: {
  group: string;
  label?: { th: string; en: string };
  items: ReturnType<typeof item>[];
}[] = [
  {
    group: "sales",
    items: [item("deals"), item("leads"), item("rfqs"), item("quotations")],
  },
  {
    group: "customers",
    items: [
      item("companies", "ลูกค้า"),
      item("contacts", "ผู้ติดต่อ"),
      item("dealer_networks"),
      item("customer_fleets"),
      item("customer_source_rows", "ข้อมูลต้นฉบับ Excel"),
    ],
  },
  {
    group: "products",
    items: [
      item("products"),
      item("brands"),
      item("manufacturers"),
      item("product_hierarchy_nodes"),
      item("product_machine_applications"),
      item("fulfillment_status_lines"),
    ],
  },
  { group: "service", items: [item("activities"), item("service_cases")] },
  {
    group: "admin",
    items: [item("business_models"), item("sales"), item("approval_rules")],
  },
];
const resources = (gated: { items: { resource: string }[] }[]) =>
  gated.flatMap((m) => m.items.map((i) => i.resource));

describe("secondary navigation gating", () => {
  it("hides settings, master data and retired links from sales_rep", () => {
    const gated = gateModulesForRole(modules, "sales_rep");
    expect(gated.map((m) => m.group)).toEqual([
      "quotes",
      "customers",
      "products",
      "service",
    ]);
    expect(resources(gated)).toEqual([
      "rfqs",
      "quotations",
      "companies",
      "contacts",
      "products",
      "service_cases",
    ]);
    expect(gated[0].label?.th).toBe("เอกสารเสนอลูกค้า");
  });

  it("keeps quotes for sales engineers and Super Admin", () => {
    expect(resources(gateModulesForRole(modules, "sales_engineer"))).toContain(
      "rfqs",
    );
    expect(resources(gateModulesForRole(modules, "super_admin"))).toEqual(
      expect.arrayContaining(["rfqs", "quotations"]),
    );
    for (const role of ["sales_admin", "sales_manager", "system_admin"])
      expect(resources(gateModulesForRole(modules, role))).not.toContain(
        "quotations",
      );
  });

  it("limits the customer group to customers and contacts", () => {
    for (const role of ["sales_rep", "sales_admin", "super_admin"]) {
      const customers = gateModulesForRole(modules, role).find(
        (m) => m.group === "customers",
      );
      expect(customers?.items.map((i) => i.label.th)).toEqual([
        "ลูกค้า",
        "ผู้ติดต่อ",
      ]);
    }
  });

  it("shows the admin group to super_admin without master data", () => {
    const gated = gateModulesForRole(modules, "super_admin");
    expect(gated.find((m) => m.group === "admin")?.items).toEqual([
      item("sales"),
    ]);
    expect(resources(gated)).not.toContain("brands");
    for (const role of ["sales_rep", "sales_admin", "sales_manager"])
      expect(
        gateModulesForRole(modules, role).some((m) => m.group === "admin"),
      ).toBe(false);
  });

  it("never lists a label mentioning Excel", () => {
    for (const role of ["sales_rep", "sales_admin", "super_admin", "finance"])
      for (const m of gateModulesForRole(modules, role))
        for (const i of m.items) expect(i.label.th).not.toMatch(/excel/i);
  });
});

describe("SO request entry points", () => {
  it("separates Super Admin queue links and highlights the selected destination", () => {
    expect(new Set(adminRequests.map((item) => item.to)).size).toBe(5);
    for (const item of adminRequests) {
      const params = new URLSearchParams(item.to.split("?")[1]);
      params.set("company", "42");
      expect(activeAdminRequest(params)).toBe(item.to);
    }
    expect(activeAdminRequest(new URLSearchParams("request=ABC"))).toBe(
      "/fulfillment?tab=requests",
    );
    expect(
      activeAdminRequest(new URLSearchParams("queue=awaiting&new=1")),
    ).toBe(soRequestLink({}));
  });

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
    for (const role of [
      "sales_rep",
      "sales_engineer",
      "sales_admin",
      "super_admin",
    ])
      expect(canCreateSoRequest(role)).toBe(true);
    expect(canCreateSoRequest("finance")).toBe(false);
    expect(canCreateSoRequest(null)).toBe(false);
  });
});
