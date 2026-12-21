import {
  CoreAdminContext,
  ListBase,
  testDataProvider,
  type AuthProvider,
  type RaRecord,
} from "ra-core";
import { MemoryRouter } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";
import { page } from "vitest/browser";
import { render } from "vitest-browser-react";
import { customers } from "../resources/salesResources";
import { customerSamples } from "../resources/customerListResources";
import { machineModels } from "../resources/productResources";
import type { ResourceDef } from "../resources/schema";
import { downloadXlsx } from "../features/spreadsheet";
import { PartCatalogPage } from "../features/field/PartCatalogPage";
import { FieldRegister } from "./FieldRegister";
import "./agriculture.css";

vi.mock("../features/spreadsheet", () => ({
  downloadXlsx: vi.fn(),
  downloadCsv: vi.fn(),
  readSpreadsheet: vi.fn(),
}));

const rows: Record<string, RaRecord[]> = {
  companies: [{ id: 1, name: "Test farm", province: "Khon Kaen" }],
  products: [
    {
      id: 1,
      part_number: "PART-A",
      name: "Blade",
      custom_fields: {
        agriculture_master: { ProductGroup: "Base Cutter Blade" },
      },
    },
    { id: 2, part_number: "PART-B", name: "Test chain" },
  ],
  machine_models: [
    { id: 1, model_name: "XX-01" },
    { id: 2, model_name: "XX-02" },
  ],
  product_machine_applications: [
    {
      id: 11,
      machine_model_id: 2,
      product_id: 1,
      verification_status: "verified",
    },
  ],
  customer_samples: [
    { id: 6, company_id: 1, product_family: "Knives" },
    { id: 7, company_id: 1, product_family: "Chains" },
  ],
  activities: [
    {
      id: 3,
      company_id: 1,
      status: "completed",
      trial_review: {
        sampleId: "7",
        status: "testing",
        spec: "A",
        lot: "A",
        evidence: "",
        reviewer: "",
      },
    },
  ],
};

async function mount(def?: ResourceDef) {
  await page.viewport(1586, 992);
  const auth: AuthProvider = {
    login: async () => undefined,
    logout: async () => undefined,
    checkAuth: async () => undefined,
    checkError: async () => undefined,
    getIdentity: async () => ({ id: 1, fullName: "Test" }),
    canAccess: async ({ action }) => action === "export" || action === "list",
  };
  return render(
    <MemoryRouter>
      <CoreAdminContext
        authProvider={auth}
        dataProvider={testDataProvider({
          getList: async (resource) => ({
            data: (rows[resource] ?? []) as never[],
            total: rows[resource]?.length ?? 0,
          }),
        })}
      >
        <div className="ff-shell">
          <main id="main-content" style={{ width: "calc(100vw - 254px)" }}>
            {def ? (
              <ListBase resource={def.name} disableSyncWithLocation>
                <FieldRegister def={def}>
                  <div>Original table</div>
                </FieldRegister>
              </ListBase>
            ) : (
              <PartCatalogPage />
            )}
          </main>
        </div>
      </CoreAdminContext>
    </MemoryRouter>,
  );
}
async function checkLayout() {
  for (const width of [1586, 1024]) {
    await page.viewport(width, 992);
    const main = document.querySelector("main")!;
    expect(main.scrollWidth).toBeLessThanOrEqual(main.clientWidth + 1);
  }
}
afterEach(() => page.viewport(1280, 800));

describe("Desktop field workspaces", () => {
  it("retains customer links and the complete table on desktop and mobile", async () => {
    const view = await mount(customers);
    await view.getByRole("button", { name: "Card" }).click();
    await expect
      .element(view.getByRole("link", { name: /Test farm/ }))
      .toHaveAttribute("href", "/companies/1/show");
    await checkLayout();
    await view.getByRole("button", { name: "Filters & full table" }).click();
    await expect.element(view.getByText("Original table")).toBeVisible();
    await view.getByRole("button", { name: "Back to overview" }).click();
    await page.viewport(390, 800);
    await expect.element(view.getByText("Original table")).toBeVisible();
  });
  it("uses only the reviewed sample to show the testing status", async () => {
    const view = await mount(customerSamples);
    await view.getByRole("button", { name: /Chains.*Testing/ }).click();
    await expect
      .element(view.getByRole("link", { name: "Open sample record" }))
      .toHaveAttribute("href", "/customer_samples/7/show");
    await checkLayout();
  });
  it("switches models and opens only a recorded application", async () => {
    const view = await mount(machineModels);
    await view.getByRole("button", { name: "XX-02" }).click();
    await expect
      .element(view.getByRole("link", { name: "XX-02" }))
      .toHaveAttribute("href", "/machine_models/2/show");
    await expect
      .element(view.getByRole("link", { name: "1/1 verified" }))
      .toHaveAttribute("href", "/product_machine_applications/11/show");
    await checkLayout();
  });
  it("exports the filtered list without giving create access", async () => {
    const view = await mount();
    await view.getByRole("searchbox").fill("PART-A");
    await view.getByRole("button", { name: "Export Excel" }).click();
    expect(downloadXlsx).toHaveBeenCalledWith(
      expect.any(Array),
      [rows.products[0]],
      "DDC-catalog.xlsx",
      expect.any(String),
    );
    await expect
      .element(view.getByRole("link", { name: "Add product" }))
      .not.toBeInTheDocument();
    await checkLayout();
  });
});
