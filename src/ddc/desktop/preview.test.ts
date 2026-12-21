import { describe, it, expect } from "vitest";
import { isPreview, isRecordPreview } from "./preview";
import { UI_RESOURCE_DEFS } from "../resources/registry";
import { settingsSections } from "../features/settings/settingsLinks";

describe("Desktop reading routes", () => {
  it("covers active CRM detail resources including child-only records", () => {
    const names = [...UI_RESOURCE_DEFS.map((r) => r.name), "contacts", "deals"];
    for (const name of names) {
      const path = "/" + name + "/a%2Fb/show?c360=purchases";
      expect(isRecordPreview(path), path).toBe(true);
      expect(isPreview(path, "/work"), path).toBe(true);
    }
  });
  it("opens master data and access tools from settings", () => {
    for (const section of settingsSections({ lanAccounts: true }).filter(
      (section) => section.key !== "system",
    )) {
      for (const item of section.links)
        expect(isPreview(item.to, "/settings"), item.to).toBe(true);
    }
  });
  it("keeps reporting, linked lists, calendars and order lookups in context", () => {
    for (const [origin, path] of [
      ["/work", "/work?step=01.01"],
      ["/work", "/work?full=1"],
      ["/calendar", "/calendar?period=month"],
      ["/calendar", "/timeline"],
      ["/companies/2/show", "/timeline?companyId=2"],
      ["/companies", "/coverage?province=x"],
      ["/customer_samples", "/customer_samples?filter=%7B%7D"],
      ["/analytics", "/reports?focus=invoices"],
      ["/fulfillment", "/fulfillment?tab=shipments&shipment=123"],
      ["/service_cases/1/show", "/fulfillment?so=SO001"],
      ["/products/12/show", "/product_machine_applications?filter=%7B%7D"],
      ["/work", "/fulfillment?tab=requests&request=X"],
      ["/calendar", "/activities/create?source=%7B%7D"],
    ])
      expect(isPreview(path, origin), path).toBe(true);
  });
  it("keeps external sites and dedicated write actions out of the reader", () => {
    for (const path of [
      "https://example.com/products/1/show",
      "//example.com",
      "/unknown/1/show",
      "/companies/3",
      "/quotations/create",
      "/fulfillment?tab=requests&new=1&company=5",
      "/field-visit?companyId=5",
      "/import",
      "/settings/crm",
    ])
      expect(isPreview(path, "/companies"), path).toBe(false);
  });
});
