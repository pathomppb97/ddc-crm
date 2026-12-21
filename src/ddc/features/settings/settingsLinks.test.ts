import { describe, expect, it } from "vitest";
import { CRM_SETTINGS_PATH, settingsSections } from "./settingsLinks";

describe("settings hub", () => {
  it("covers users, permissions, master data and D365", () => {
    const links = settingsSections({ lanAccounts: true }).flatMap((s) =>
      s.links.map((l) => l.to),
    );
    for (const to of [
      "/lan-account",
      "/permissions",
      "/business_models",
      "/territories",
      "/pipelines",
      "/master_options",
      "/product_hierarchy_nodes",
      "/machine_models",
      "/brands",
      "/erp-integration",
      CRM_SETTINGS_PATH,
    ])
      expect(links).toContain(to);
    expect(new Set(links).size).toBe(links.length);
  });

  it("names the brand page in Thai", () => {
    const brand = settingsSections({ lanAccounts: false })
      .flatMap((s) => s.links)
      .find((l) => l.to === "/brands");
    expect(brand?.label.th).toBe("แบรนด์เครื่องจักร");
  });
});
