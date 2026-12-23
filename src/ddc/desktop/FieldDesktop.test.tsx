import {
  CoreAdminContext,
  ListBase,
  RecordContextProvider,
  testDataProvider,
  type AuthProvider,
  type DataProvider,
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
import { FieldVisitPage } from "../features/field/FieldVisitPage";
import { visitDraftKey } from "../features/field/visitPersistence";
import { createDataProvider } from "@/components/atomic-crm/providers/fakerest/dataProvider";
import { FieldRegister } from "./FieldRegister";
import { FieldProduct } from "./FieldProduct";
import { CustomerOverview } from "./FieldCustomer";
import { Coverage } from "./Coverage";
import type { ReactNode } from "react";
import "./agriculture.css";

vi.mock("../features/spreadsheet", () => ({
  downloadXlsx: vi.fn(),
  downloadCsv: vi.fn(),
  readSpreadsheet: vi.fn(),
}));

const rows: Record<string, RaRecord[]> = {
  sales: [
    { id: 1000011, username: "Alice", disabled: false, role_key: "sales_rep" },
  ],
  companies: [
    { id: 1, name: "Test farm", province: "Khon Kaen" },
    { id: 2, sales_id: 1000011, name: "West farm", province: "Udon Thani" },
  ],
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
      subject: "Reviewing chains",
      start_at: "2026-12-18T09:00:00+07:00",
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

const assigned = vi.fn();
const draftKey = visitDraftKey("field-desktop-test");
async function mount(
  def?: ResourceDef,
  allowVisit = false,
  visitCustomer?: number,
  children?: ReactNode,
  initialUrl = "/",
  manager = false,
) {
  await page.viewport(1586, 992);
  const auth: AuthProvider = {
    login: async () => undefined,
    logout: async () => undefined,
    checkAuth: async () => undefined,
    checkError: async () => undefined,
    getIdentity: async () => ({
      id: "field-desktop-test",
      fullName: "Test",
      roleKey: manager ? "sales_manager" : "sales_rep",
    }),
    canAccess: async ({ action, resource }) =>
      (manager && resource === "companies" && action === "update") ||
      action === "export" ||
      action === "list" ||
      action === "show" ||
      (allowVisit && resource === "activities" && action === "create"),
  };
  return render(
    <MemoryRouter
      initialEntries={[
        visitCustomer ? "/field-visit?companyId=" + visitCustomer : initialUrl,
      ]}
    >
      <CoreAdminContext
        authProvider={auth}
        dataProvider={testDataProvider({
          refreshWorkspace: async () => "current",
          runWorkspaceTransaction: async (
            work: (tx: DataProvider) => Promise<void>,
          ) =>
            work(
              testDataProvider({
                getOne: async (resource, { id }) => ({
                  data: rows[resource].find((row) => row.id === id) as never,
                }),
                update: async (resource, params) => {
                  assigned(resource, params.id, params.data);
                  return { data: params.data as never };
                },
              }),
            ),
          getList: async (resource) => ({
            data: (rows[resource] ?? []) as never[],
            total: rows[resource]?.length ?? 0,
          }),
        })}
      >
        <div className="ff-shell">
          <main id="main-content" style={{ width: "calc(100vw - 254px)" }}>
            {visitCustomer ? (
              <FieldVisitPage />
            ) : def ? (
              <ListBase resource={def.name} disableSyncWithLocation>
                <FieldRegister def={def}>
                  <div>Original table</div>
                </FieldRegister>
              </ListBase>
            ) : (
              (children ?? <PartCatalogPage />)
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
afterEach(() => {
  localStorage.removeItem(draftKey);
  return page.viewport(1280, 800);
});

describe("Desktop field workspaces", () => {
  it("filters missing and disabled owners before pagination", async () => {
    const provider = createDataProvider({
      silent: true,
      latency: 0,
      db: {
        sales: [...rows.sales, { id: 1000022, disabled: true }],
        companies: [
          ...rows.companies,
          { id: 3, sales_id: 1000022 },
          { id: 4, sales_id: 1000033 },
        ],
      } as never,
    });
    const result = await provider.getList("companies", {
      filter: { ownerMissing: "yes" },
      sort: { field: "id", order: "ASC" },
      pagination: { page: 2, perPage: 1 },
    });
    expect(result.total).toBe(3);
    expect(result.data.map((row) => row.id)).toEqual([3]);
  });
  it("opens single and bulk assignment for a sales manager", async () => {
    const view = await mount(customers, false, undefined, undefined, "/", true);
    await page.getByRole("button", { name: /Assign.*Test farm/i }).click();
    await expect.element(page.getByText("Assign customers (1)")).toBeVisible();
    await page.getByRole("button", { name: "Close" }).click();
    await view.getByRole("checkbox", { name: /Select Test farm/ }).click();
    await view.getByRole("checkbox", { name: "Select page" }).click();
    await view.getByRole("button", { name: "Assign to Sales (2)" }).click();
    await page
      .getByRole("combobox", { name: /Assign to/ })
      .selectOptions("Alice");
    await page.getByRole("button", { name: "Preview selection" }).click();
    await expect
      .element(page.getByRole("button", { name: "Confirm assignment (2)" }))
      .toBeVisible();
    await page.getByRole("button", { name: "Confirm assignment (2)" }).click();
    await expect
      .poll(() => assigned.mock.calls)
      .toEqual([["companies", 1, { sales_id: 1000011 }]]);
    await view.getByRole("button", { name: "Unassigned" }).click();
    await expect
      .element(view.getByRole("button", { name: "Unassigned" }))
      .toHaveAttribute("aria-pressed", "true");
    await checkLayout();
  });
  it("retains customer links and the complete table on desktop and mobile", async () => {
    const view = await mount(customers);
    await expect
      .element(view.getByRole("button", { name: /Assign to Sales/ }))
      .not.toBeInTheDocument();
    await expect
      .element(view.getByRole("link", { name: /Log visit/ }))
      .not.toBeInTheDocument();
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
  it("links every table and card action to its own customer", async () => {
    const view = await mount(customers, true);
    for (const mode of ["Table", "Card"]) {
      await view.getByRole("button", { name: mode }).click();
      for (const row of rows.companies) {
        await expect
          .element(
            view.getByRole("link", { name: new RegExp("Details " + row.name) }),
          )
          .toHaveAttribute("href", "/companies/" + row.id + "/show");
        await expect
          .element(
            view.getByRole("link", {
              name: new RegExp("Log visit " + row.name),
            }),
          )
          .toHaveAttribute("href", "/field-visit?companyId=" + row.id);
      }
      await checkLayout();
    }
  });
  it("prefills the visit and jumps to the review step", async () => {
    const view = await mount(undefined, true, 2);
    await expect.element(view.getByText("Customer selected")).toBeVisible();
    await expect
      .element(view.getByRole("link", { name: "Customer details" }))
      .toHaveAttribute("href", "/companies/2/show");
    await expect
      .element(view.getByRole("link", { name: /Specs · PART-A/ }))
      .toHaveAttribute("href", "/products/1/show");
    await expect
      .element(view.getByRole("complementary").getByText("West farm"))
      .toBeVisible();
    await expect
      .element(view.getByRole("button", { name: "Next · Location" }))
      .toBeVisible();
    await view.getByRole("button", { name: "Go to review & save" }).click();
    await expect
      .element(view.getByRole("button", { name: "Save this visit" }))
      .toBeVisible();
    expect(document.activeElement?.id).toBe("visit-section-7");
    await checkLayout();
  });
  it("does not overwrite another customer's draft when opened from a row", async () => {
    localStorage.setItem(
      draftKey,
      JSON.stringify({ companyId: "1", summary: "For Test farm" }),
    );
    const view = await mount(undefined, true, 2);
    await view.getByRole("button", { name: "Keep working on draft" }).click();
    await expect
      .element(view.getByRole("complementary").getByText("Test farm"))
      .toBeVisible();
    await expect
      .element(view.getByLabelText("Visit notes"))
      .toHaveValue("For Test farm");
    expect(JSON.parse(localStorage.getItem(draftKey)!)).toMatchObject({
      companyId: "1",
      summary: "For Test farm",
    });
  });
  it("uses only the reviewed sample to show the testing status", async () => {
    const view = await mount(customerSamples);
    await view.getByRole("button", { name: /Chains.*Testing/ }).click();
    await expect
      .element(view.getByRole("link", { name: "Details · #7" }))
      .toHaveAttribute("href", "/customer_samples/7/show");
    await expect
      .element(view.getByRole("link", { name: "Review activity" }))
      .toHaveAttribute("href", "/activities/3/show");
    await expect
      .element(view.getByRole("link", { name: "All samples for customer" }))
      .toHaveAttribute(
        "href",
        "/customer_samples?filter=" +
          encodeURIComponent(JSON.stringify({ company_id: 1 })),
      );
    await expect
      .element(view.getByRole("link", { name: "Open sample record" }))
      .toHaveAttribute("href", "/customer_samples/7/show");
    await checkLayout();
  });
  it("switches models and opens only a recorded application", async () => {
    const view = await mount(machineModels);
    await view.getByRole("button", { name: "XX-02" }).click();
    await expect
      .element(view.getByRole("link", { name: "XX-02", exact: true }))
      .toHaveAttribute("href", "/machine_models/2/show");
    await expect
      .element(view.getByRole("link", { name: "Details · XX-01" }))
      .toHaveAttribute("href", "/machine_models/1/show");
    await expect
      .element(view.getByRole("link", { name: "1/1 verified" }))
      .toHaveAttribute("href", "/product_machine_applications/11/show");
    await checkLayout();
  });
  it("filters the catalog by harvester model and marks hole types", async () => {
    const before = rows.products;
    rows.products = [
      ...before,
      { id: 3, part_number: "1DD17614", name: "Shear Plate FG14" },
      { id: 4, part_number: "1DD17604", name: "Shear Plate FG04" },
    ];
    try {
      const view = await mount();
      const model = (name: string) =>
        view.getByRole("button", { name, exact: true });
      await expect.element(model("All models 4")).toBeVisible();
      await expect.element(model("TR6 (ไทยรุ่ง) 0")).toBeDisabled();
      await model("CASE 8000 1").click();
      await expect
        .element(view.getByText("Offset holes", { exact: true }))
        .toBeVisible();
      await expect
        .element(view.getByText("Straight holes", { exact: true }))
        .not.toBeInTheDocument();
      await expect
        .element(view.getByRole("status").filter({ hasText: "Showing" }))
        .toHaveTextContent("Showing 1 of 4 parts");
      await checkLayout();
      await view.getByRole("button", { name: "Clear filters" }).click();
      await expect
        .element(view.getByText("Straight holes", { exact: true }))
        .toBeVisible();
      await expect.element(view.getByText("PART-A")).toBeVisible();
    } finally {
      rows.products = before;
    }
  });
  it("exports the filtered list without giving create access", async () => {
    const view = await mount();
    await view.getByRole("searchbox").fill("PART-A");
    await expect
      .element(view.getByRole("link", { name: "View specs · PART-A" }))
      .toHaveAttribute("href", "/products/1/show");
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
  it("links Customer 360 to the specific requirement and visit", async () => {
    const view = await mount(
      undefined,
      false,
      undefined,
      <CustomerOverview
        companyId={1}
        catalog={rows.products}
        activities={rows.activities}
        requirements={[{ id: 9, product_family: "Blade" }]}
        openTimeline={vi.fn()}
      />,
    );
    await expect
      .element(view.getByRole("link", { name: "Blade" }))
      .toHaveAttribute("href", "/customer_requirements/9/show");
    await expect
      .element(view.getByRole("link", { name: /Reviewing chains/ }))
      .toHaveAttribute("href", "/activities/3/show");
    await checkLayout();
  });
  it("keeps product model links separate from application evidence", async () => {
    const view = await mount(
      undefined,
      true,
      undefined,
      <RecordContextProvider value={rows.products[0]}>
        <FieldProduct status={null} />
      </RecordContextProvider>,
    );
    await expect
      .element(view.getByRole("link", { name: "View model · XX-02" }))
      .toHaveAttribute("href", "/machine_models/2/show");
    await expect
      .element(view.getByRole("link", { name: /XX-02 · Verified/ }))
      .toHaveAttribute("href", "/product_machine_applications/11/show");
    await expect
      .element(view.getByRole("link", { name: "Add to visit" }))
      .toHaveAttribute("href", "/field-visit?productId=1");
    await checkLayout();
  });
  it("filters coverage by province and links to the matching customers", async () => {
    const view = await mount(
      undefined,
      true,
      undefined,
      <Coverage />,
      "/coverage?province=Khon%20Kaen",
    );
    await expect
      .element(view.getByRole("link", { name: "Details · Test farm" }))
      .toHaveAttribute("href", "/companies/1/show");
    await expect
      .element(view.getByRole("link", { name: "Log visit · West farm" }))
      .not.toBeInTheDocument();
    await view.getByRole("button", { name: "Clear filters" }).click();
    await expect
      .element(view.getByRole("link", { name: "Log visit · West farm" }))
      .toHaveAttribute("href", "/field-visit?companyId=2");
    await checkLayout();
  });
});
