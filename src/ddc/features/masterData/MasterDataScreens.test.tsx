import {
  CoreAdminContext,
  ResourceContextProvider,
  type AuthProvider,
} from "ra-core";
import type { ReactNode } from "react";
import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-react";
import polyglotI18nProvider from "ra-i18n-polyglot";
import { createDataProvider } from "@/components/atomic-crm/providers/fakerest/dataProvider";
import type { Db } from "@/components/atomic-crm/providers/fakerest/dataGenerator/types";
import { thaiCatalog } from "../../i18n/i18nProvider";
import { MachineBrandsPage } from "./MachineBrandsPage";
import { ProductMasterList } from "./ProductMasterList";

const db = {
  products: [
    { id: 1, part_number: "P-001", name: "ใบมีดตัดอ้อย (ยกเลิก)" },
    {
      id: 2,
      part_number: "P-002",
      name: "ใบมีดตัดยอด",
      custom_fields: {
        d365_master: { item_status: "Active", checked_on: "2026-12-15" },
      },
    },
  ],
  product_hierarchy_nodes: [],
  manufacturers: [{ id: 1, name: "Case IH", country: "USA", is_active: true }],
  brands: [{ id: 5, code: "DDC", name: "DDC Blade", owner_type: "ddc_owned" }],
  machine_models: [{ id: 1, manufacturer_id: 1 }],
};

const auth = (roleKey: string): AuthProvider => ({
  login: async () => undefined,
  logout: async () => undefined,
  checkAuth: async () => undefined,
  checkError: async () => undefined,
  getPermissions: async () => undefined,
  getIdentity: async () => ({ id: 1, fullName: "Tester", roleKey }),
  canAccess: async () => true,
});

function harness(children: ReactNode, roleKey = "super_admin") {
  return render(
    <CoreAdminContext
      dataProvider={createDataProvider({
        db: structuredClone(db) as unknown as Db,
        silent: true,
        latency: 0,
      })}
      authProvider={auth(roleKey)}
      i18nProvider={polyglotI18nProvider(() => thaiCatalog, "th")}
    >
      {children}
    </CoreAdminContext>,
  );
}

describe("ProductMasterList", () => {
  it("marks (ยกเลิก) items inactive and shows the D365 sync date", async () => {
    const screen = await harness(
      <ResourceContextProvider value="products">
        <ProductMasterList />
      </ResourceContextProvider>,
    );
    await expect
      .element(screen.getByText("ใบมีดตัดอ้อย (ยกเลิก)"))
      .toBeVisible();
    await expect.element(screen.getByText("ยกเลิก/ไม่ใช้งาน")).toBeVisible();
    await expect
      .element(screen.getByText("ใช้งาน", { exact: true }))
      .toBeVisible();
    await expect
      .element(screen.getByText(/D365: Active · ซิงก์ 15 ธ\.ค\. 2569/))
      .toBeVisible();
  });
});

describe("MachineBrandsPage", () => {
  it("lists manufacturers and legacy brands in one place for super_admin", async () => {
    const screen = await harness(<MachineBrandsPage />);
    await expect.element(screen.getByText("Case IH")).toBeVisible();
    await expect.element(screen.getByText("DDC Blade")).toBeVisible();
    await expect.element(screen.getByText("1 รุ่นรถ")).toBeVisible();
    await expect
      .element(screen.getByRole("button", { name: "แก้ไข Case IH" }))
      .toHaveAttribute("href", "#/manufacturers/1");
  });

  it("is read-only for other roles", async () => {
    const screen = await harness(<MachineBrandsPage />, "sales_manager");
    await expect.element(screen.getByText("Case IH")).toBeVisible();
    expect(screen.getByText("แก้ไข").elements()).toHaveLength(0);
    expect(screen.getByText("เพิ่มแบรนด์เครื่องจักร").elements()).toHaveLength(
      0,
    );
  });
});
