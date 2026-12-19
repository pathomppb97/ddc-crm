import { CoreAdminContext } from "ra-core";
import { afterEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-react";
import type { FaReport } from "@/ddc/domain/forecastActual";
import { ForecastActualPanel } from "./ForecastActualPanel";
import { monthText } from "./useForecastActual";

afterEach(() => vi.unstubAllGlobals());

const summary = {
  requests: 2,
  lines: 3,
  forecast: 15,
  actual: 8,
  hitRate: 0.5333,
  zeroCount: 1,
  issued: 2,
  pending: 1,
  returned: 0,
};
const report = (over: Partial<FaReport> = {}): FaReport => ({
  group: "item",
  scope: "all",
  generatedAt: "2026-12-19T08:30:00.000Z",
  source: "crm_so_requests",
  filters: { company: null, from: null, to: null },
  totals: summary,
  groups: [
    {
      ...summary,
      key: "1DD02210",
      label: "1DD02210",
      detail: "Cane knife",
      unit: "EA",
    },
  ],
  zeroActual: [
    {
      requestId: "r1",
      item: "1DD02273",
      description: "Base cutter",
      customer: "Cust A",
      seller: "seller",
      receiptDate: "2026-12-29",
      reason: "Customer cancelled",
      status: "issued",
    },
  ],
  environments: { test: 3, production: 0 },
  demoIncluded: false,
  ...over,
});

const mount = () =>
  render(
    <CoreAdminContext>
      <ForecastActualPanel />
    </CoreAdminContext>,
  );

describe("Manager Forecast vs Actual panel", () => {
  it("shows KPI totals, the source with read time and the Actual 0 reasons", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => Response.json(report())),
    );
    const view = await mount();
    await expect.element(view.getByText("53.3%").first()).toBeVisible();
    await expect
      .element(view.getByText("Source: CRM SO requests", { exact: false }))
      .toBeVisible();
    await expect.element(view.getByText("D365 TEST")).toBeVisible();
    await view.getByText("Actual 0 with reasons (1 lines)").click();
    await expect
      .element(view.getByText("Customer cancelled", { exact: false }))
      .toBeVisible();
  });

  it("requests the chosen grouping from the read-only endpoint", async () => {
    const fetch = vi.fn(async (input: RequestInfo | URL) =>
      Response.json(
        report({
          group: String(input).includes("group=seller") ? "seller" : "item",
        }),
      ),
    );
    vi.stubGlobal("fetch", fetch);
    const view = await mount();
    await view.getByRole("button", { name: "Seller" }).click();
    await expect
      .poll(() => fetch.mock.calls.map(([url]) => String(url)))
      .toContain("/api/crm/fulfillment/forecast-actual?group=seller");
    await expect
      .element(view.getByRole("button", { name: "Seller" }))
      .toHaveAttribute("aria-pressed", "true");
  });

  it("explains an empty report and labels own-scope data", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        Response.json(
          report({
            scope: "own",
            groups: [],
            zeroActual: [],
            totals: { ...summary, lines: 0, zeroCount: 0 },
          }),
        ),
      ),
    );
    const view = await mount();
    await expect
      .element(view.getByText(/No SO request has an Actual yet/))
      .toBeVisible();
    await expect.element(view.getByText("My forecasts only")).toBeVisible();
  });

  it("shows a permission message instead of figures on 403", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => Response.json({ error: "forbidden" }, { status: 403 })),
    );
    const view = await mount();
    await expect.element(view.getByText(/lacks permission/)).toBeVisible();
  });

  it("formats receipt months with the Buddhist year in Thai", () => {
    expect(monthText("2026-11", (th) => th)).toBe("พ.ย. 2569");
    expect(monthText("2026-11", (_th, en) => en)).toBe("Nov 2026");
  });
});
