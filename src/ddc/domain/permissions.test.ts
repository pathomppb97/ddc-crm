import { describe, expect, it } from "vitest";
import { canAccessResource, type PermissionSubject } from "./permissions";

const subject = (administrator: boolean): PermissionSubject => ({
  salesId: 1,
  administrator,
  permissions: [
    { resource: "master_data", action: "update", scope: "all" },
    { resource: "master_data", action: "create", scope: "all" },
    { resource: "products", action: "update", scope: "all" },
  ],
});

describe("ADMIN_ONLY_WRITE", () => {
  it("lets only administrators change master data and settings", () => {
    for (const resource of [
      "business_models",
      "territories",
      "brands",
      "manufacturers",
      "machine_models",
      "product_hierarchy_nodes",
      "configuration",
    ]) {
      for (const action of ["create", "edit", "delete"])
        expect(canAccessResource(subject(false), { resource, action })).toBe(
          false,
        );
      expect(
        canAccessResource(subject(false), { resource, action: "list" }),
      ).toBe(true);
      expect(
        canAccessResource(subject(true), { resource, action: "edit" }),
      ).toBe(true);
    }
    expect(
      canAccessResource(subject(false), {
        resource: "products",
        action: "edit",
      }),
    ).toBe(true);
  });
});
