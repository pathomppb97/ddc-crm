import { CoreAdminContext, testDataProvider, type AuthProvider } from "ra-core";
import { MemoryRouter } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";
import { page } from "vitest/browser";
import { render } from "vitest-browser-react";
import { buildReport } from "../domain/forecastActual";
import { DdcDashboard } from "../features/DdcDashboard";
import { fulfillmentRequest } from "../features/fulfillment/client";

vi.mock("../providers/remoteWorkspace", async (original) => ({
  ...(await original<Record<string, unknown>>()),
  remoteWorkspaceEnabled: true,
}));
vi.mock("../providers/useDashboardHistory", () => ({
  useDashboardHistory: () => ({ data: null }),
}));
vi.mock("../providers/useDashboardEvidence", async (original) => ({
  ...(await original<Record<string, unknown>>()),
  useDashboardEvidence: () => ({
    data: {
      generatedAt: "2026-12-01T00:00:00Z",
      sources: [
        { key: "companies", count: 1 },
        { key: "fulfillment", count: 1 },
      ],
      metrics: [{ key: "openOrders", source: "fulfillment", value: 1 }],
    },
  }),
}));
vi.mock("../features/fulfillment/client", async (original) => ({
  ...(await original<Record<string, unknown>>()),
  fulfillmentRequest: vi.fn(async (path: string) =>
    path.startsWith("/forecast-actual")
      ? buildReport([], {
          group: "item",
          scope: "all",
          generatedAt: "2026-12-01T00:00:00Z",
        })
      : { plans: [], requests: [], rows: [] },
  ),
}));

const auth: AuthProvider = {
  login: async () => undefined,
  logout: async () => undefined,
  checkAuth: async () => undefined,
  checkError: async () => undefined,
  getIdentity: async () => ({ id: 1, fullName: "Test manager" }),
  canAccess: async () => true,
};

async function mount(path: string, width = 1440) {
  await page.viewport(width, 900);
  const companies = [{ id: 1, name: "Test customer" }];
  const provider = Object.assign(testDataProvider(), {
    async getList(resource: string) {
      const data = resource === "companies" ? companies : [];
      return { data, total: data.length };
    },
    getDashboardData: vi.fn(async () => ({
      companies,
      companyBusinessModels: [],
      leads: [],
      deals: [],
      pipelineStages: [],
      quotations: [],
      activities: [],
      actionItems: [],
      productInterests: [],
      dealProducts: [],
      salesOrders: null,
      invoices: null,
      lifecycleCodes: {},
    })),
  });
  const view = await render(
    <MemoryRouter initialEntries={[path]}>
      <CoreAdminContext authProvider={auth} dataProvider={provider}>
        <DdcDashboard />
      </CoreAdminContext>
    </MemoryRouter>,
  );
  await expect
    .poll(() => provider.getDashboardData.mock.calls.length)
    .toBeGreaterThan(0);
  return view;
}

afterEach(async () => {
  vi.clearAllMocks();
  await page.viewport(1280, 800);
});

const panels = {
  indicators: ".sales-indicators",
  manager: ".mh-home",
  orders: ".sales-work",
  forecast: ".fa-panel",
  field: ".ddc-register-sheet",
  sources: '[aria-label="Live D365 & CRM data"]',
};
const mountedPanels = (container: Element) =>
  Object.entries(panels).flatMap(([name, selector]) =>
    Array.from(container.querySelectorAll(selector), () => name),
  );

describe("Dashboard report isolation", () => {
  it.each([
    ["/", "Executive dashboard"],
    ["/analytics", "Sales analytics"],
  ])(
    "keeps the desktop %s free of report panels and their requests",
    async (path, title) => {
      const view = await mount(path);
      await expect
        .element(view.getByRole("heading", { name: title }))
        .toBeVisible();
      expect(view.container.querySelectorAll(".ex-board")).toHaveLength(1);
      expect(
        view.container.querySelector(
          ".sales-header, .sales-filters, .sales-charts",
        ),
      ).toBeNull();
      expect(mountedPanels(view.container)).toEqual([]);
      expect(fulfillmentRequest).not.toHaveBeenCalled();

      const toggle = view.getByRole("button", { name: "Filters", exact: true });
      await toggle.click();
      await expect.element(toggle).toHaveAttribute("aria-expanded", "true");
      expect(view.container.querySelectorAll(".sales-filters")).toHaveLength(1);
      expect(mountedPanels(view.container)).toEqual([]);
      await toggle.click();
      await expect.element(toggle).toHaveAttribute("aria-expanded", "false");
      expect(view.container.querySelector(".sales-filters")).toBeNull();
    },
  );

  it.each([
    ["", ["indicators"]],
    ["?tab=orders", ["manager", "orders"]],
    ["?tab=forecast", ["forecast"]],
    ["?tab=field", ["field"]],
    ["?tab=sources", ["sources"]],
  ] as const)(
    "mounts only the selected report at /reports%s",
    async (query, expected) => {
      const view = await mount("/reports" + query);
      await expect.poll(() => mountedPanels(view.container)).toEqual(expected);
      expect(view.container.querySelector(".ex-board")).toBeNull();
      if (query === "?tab=forecast") {
        await expect
          .element(view.getByText(/No SO request has an Actual yet/))
          .toBeVisible();
        expect(view.container.querySelector(".fa-tile")).toBeNull();
      }
    },
  );

  it("keeps the original dashboard on mobile", async () => {
    const view = await mount("/", 390);
    await expect
      .element(view.getByRole("heading", { name: "Forecast vs Actual" }))
      .toBeVisible();
    expect(view.container.querySelector(".sales-filters")).toBeTruthy();
    expect(view.container.querySelector(".ex-board")).toBeNull();
  });
});
