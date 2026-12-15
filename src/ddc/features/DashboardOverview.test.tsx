import { CoreAdminContext } from "ra-core";
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-react";
import { DashboardFilters, DashboardOrderStatus } from "./DashboardOverview";
import type { DashboardEvidenceResponse } from "../domain/dashboardEvidenceTypes";

const report: DashboardEvidenceResponse = {
  generatedAt: "2026-12-15T02:00:00.000Z",
  businessDate: "2026-12-15",
  sources: [{ key: "fulfillment", count: 6, scope: "own", updatedAt: null }],
  metrics: [
    { key: "openOrders", source: "fulfillment", value: 4, denominator: 6 },
    { key: "ordersOnHold", source: "fulfillment", value: 0, denominator: 4 },
    {
      key: "ordersOverdue",
      source: "fulfillment",
      value: null,
      denominator: null,
    },
    { key: "prSubmitted", source: "other", value: 1, denominator: 6 },
  ],
};
const filters = {
  groups: [
    ["categoryId", "customer_category", [{ id: 17, name: "Industrial" }]],
    ["salesId", "salesperson", [{ id: 21, name: "Account owner" }]],
  ] as const,
  day: "2027-01-03",
  from: "2026-12-01",
  to: "2026-12-31",
  reversed: false,
  params: new URLSearchParams("categoryId=17&salesId=21"),
};

describe("Dashboard overview", () => {
  it("links only to visible fulfillment metrics and keeps recorded zero distinct from unknown", async () => {
    const view = await render(
      <CoreAdminContext>
        <DashboardOrderStatus report={report} />
      </CoreAdminContext>,
    );
    await expect.element(view.getByText("My orders · All dates")).toBeVisible();
    await expect
      .element(view.getByRole("link", { name: "Open 4" }))
      .toHaveAttribute("href", "#/fulfillment?status=open");
    await expect
      .element(view.getByRole("link", { name: "On hold 0" }))
      .toHaveAttribute("href", "#/fulfillment?status=hold");
    await expect.element(view.getByText("Overdue")).not.toBeInTheDocument();
    await expect.element(view.getByText("PR pending")).not.toBeInTheDocument();
  });
  it("omits the status strip when the register is not readable", async () => {
    const view = await render(
      <CoreAdminContext>
        <DashboardOrderStatus report={{ ...report, sources: [] }} />
      </CoreAdminContext>,
    );
    await expect.element(view.getByRole("navigation")).not.toBeInTheDocument();
  });
  it("switches periods across years and exposes the active category and removable filters", async () => {
    const onFilter = vi.fn(),
      onRange = vi.fn(),
      onClear = vi.fn();
    const view = await render(
      <CoreAdminContext>
        <DashboardFilters
          {...filters}
          onFilter={onFilter}
          onRange={onRange}
          onClear={onClear}
        />
      </CoreAdminContext>,
    );
    const last = view.getByRole("button", { name: "Last month" });
    await expect.element(last).toHaveAttribute("aria-pressed", "true");
    await last.click();
    expect(onRange).toHaveBeenLastCalledWith("2026-12-01", "2026-12-31");
    await view.getByRole("button", { name: "This month" }).click();
    expect(onRange).toHaveBeenLastCalledWith("2027-01-01", "2027-01-03");
    await expect.element(view.getByRole("combobox")).toHaveValue("17");
    await view
      .getByRole("button", { name: /Remove filter.*Account owner/ })
      .click();
    expect(onFilter).toHaveBeenLastCalledWith("salesId", "");
    const more = view.getByRole("button", { name: /More filters/ });
    await more.click();
    await expect.element(more).toHaveAttribute("aria-expanded", "true");
    await expect.element(view.getByPlaceholder("TH")).toBeVisible();
    await view.getByRole("button", { name: /Dec 2026/ }).click();
    await expect
      .element(
        view.container.querySelector<HTMLInputElement>('input[type="date"]'),
      )
      .toBeVisible();
  });
});
