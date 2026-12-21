import { CoreAdminContext } from "ra-core";
import { expect, it, vi } from "vitest";
import { render } from "vitest-browser-react";
import type { DashboardLineOrder } from "../domain/dashboardEvidenceTypes";
import { filterProductDemand } from "../domain/dashboardProductDemand";
import {
  DashboardProductDemand,
  type DemandSource,
} from "./DashboardProductDemand";

const model = filterProductDemand(
  {
    requirements: [],
    visitParts: [],
    requirementsUpdatedAt: null,
    visitPartsUpdatedAt: null,
  },
  {},
);
const orders: DashboardLineOrder[] = ["a", "b"].map((id, i) => ({
  id,
  orderNo: "LINE-" + id,
  orderDate: "2026-12-07",
  companyId: id,
  customerName: "Customer " + id,
  stage: i ? "on_hold" : "open",
  lines: [
    {
      id: "1",
      partNumber: "ใบมีด A",
      orderedQty: i ? 40 : 60,
      unit: "pcs",
      productFamilyId: null,
    },
    {
      id: "2",
      partNumber: "Adapter",
      orderedQty: i ? 2 : 9,
      unit: i ? "set" : "pcs",
      productFamilyId: null,
    },
  ],
}));
function chart(
  lineOrders: DashboardLineOrder[] | null,
  selected: DemandSource | null = null,
  lineUnresolved = 0,
  status: "ready" | "denied" = "ready",
) {
  return (
    <CoreAdminContext>
      <DashboardProductDemand
        model={model}
        lineOrders={lineOrders}
        lineUnresolved={lineUnresolved}
        status={status}
        onRetry={vi.fn()}
        period="2026-12"
        interest={[]}
        remote
        selected={selected}
        onSelect={vi.fn()}
      />
    </CoreAdminContext>
  );
}

it("ranks LINE products by quantity within a unit and links each contributing order", async () => {
  const screen = await render(chart(orders));
  await expect.element(screen.getByRole("combobox")).toHaveValue("line");
  await expect
    .element(screen.getByRole("button", { name: "Blades 100 blades" }))
    .toHaveAttribute("aria-pressed", "true");
  await screen.getByText("ใบมีด A").click();
  for (const order of orders) {
    await expect
      .element(
        screen.getByRole("link", { name: new RegExp(order.customerName) }),
      )
      .toHaveAttribute("href", "#/fulfillment?order=" + order.id);
  }
  await expect.element(screen.getByText(/40 blades · On hold/)).toBeVisible();
  await screen.getByRole("button", { name: /Unclassified/ }).click();
  await screen.getByRole("button", { name: "2 sets", exact: true }).click();
  await expect.element(screen.getByText("ใบมีด A")).not.toBeInTheDocument();
  await screen.getByText("Adapter").click();
  await expect
    .element(screen.getByRole("link", { name: /Customer b/ }))
    .toBeVisible();
  await screen.getByRole("button", { name: "9 pcs", exact: true }).click();
  await screen.getByText("Adapter").click();
  await expect
    .element(screen.getByRole("link", { name: /Customer a/ }))
    .toBeVisible();
});

it("splits blade families and preserves separate safety units", async () => {
  const lines = [
    "ใบมีดตัดโคนอ้อย 5",
    "ใบมีดสับท่อน JD",
    "Safety CASE",
    "Safety JD",
    "1DD02646",
  ].map((partNumber, i) => ({
    ...orders[0].lines[0],
    id: String(i),
    partNumber,
    orderedQty: [6850, 1132, 20, 86, 7][i],
    unit: i === 3 ? "set" : "pcs",
    ...(i === 4 ? { masterKind: "sprocket" as const } : {}),
  }));
  const screen = await render(chart([{ ...orders[0], lines }]));
  await expect
    .element(screen.getByRole("button", { name: /Blades.*7,982 blades/ }))
    .toBeVisible();
  await screen.getByRole("button", { name: /Chopper blades.*1,132/ }).click();
  await expect
    .element(screen.getByText("ใบมีดตัดโคนอ้อย 5"))
    .not.toBeInTheDocument();
  await expect.element(screen.getByText("ใบมีดสับท่อน JD")).toBeVisible();
  await screen.getByRole("button", { name: /Safety.*20 pcs.*86 sets/ }).click();
  await screen.getByRole("button", { name: "86 sets", exact: true }).click();
  await expect.element(screen.getByText("Safety JD")).toBeVisible();
  await screen.getByRole("button", { name: /Sprockets.*7 pcs/ }).click();
  await expect.element(screen.getByText("1DD02646")).toBeVisible();
});
it("retains existing sources and distinguishes filtered LINE records from inaccessible data", async () => {
  const screen = await render(chart([]));
  await expect.element(screen.getByRole("combobox")).toHaveValue("visits");
  await screen.rerender(chart([], "line", 3));
  await expect
    .element(
      screen.getByText(
        /Excluded lines with an unverified customer or product family · 3/,
      ),
    )
    .toBeVisible();
  await expect
    .element(screen.getByText(/No customer order lines/))
    .toBeVisible();
  await screen.rerender(chart(orders, "survey"));
  await expect.element(screen.getByRole("combobox")).toHaveValue("survey");
  await screen.rerender(chart(null, "line"));
  await expect.element(screen.getByRole("combobox")).toHaveValue("visits");
  await expect
    .element(
      screen.getByRole("option", { name: /Products ordered by customers/ }),
    )
    .not.toBeInTheDocument();
  await screen.rerender(chart(orders, "line", 0, "denied"));
  await expect.element(screen.getByText("ใบมีด A")).not.toBeInTheDocument();
});

it("includes every ordered product in the totals and expands beyond the top eight", async () => {
  const lines = Array.from({ length: 9 }, (_, i) => ({
    ...orders[0].lines[1],
    id: String(i),
    partNumber: "Part " + (i + 1),
    orderedQty: i + 1,
  }));
  const screen = await render(chart([{ ...orders[0], lines }]));
  await expect
    .element(screen.getByRole("button", { name: "Unclassified 45 pcs" }))
    .toBeVisible();
  await expect.element(screen.getByText("Part 9")).toBeVisible();
  await expect.element(screen.getByText("Part 1")).not.toBeInTheDocument();
  await screen.getByRole("button", { name: "Show all 9 products" }).click();
  await expect.element(screen.getByText("Part 1")).toBeVisible();
  await screen.getByRole("button", { name: "Show top 8" }).click();
  await expect.element(screen.getByText("Part 1")).not.toBeInTheDocument();
});

it("shows every survey group, inspects one family or all sources, and keeps dated visit data separate", async () => {
  const requirements = Array.from({ length: 20 }, (_, i) => ({
    id: "r" + i,
    familyId: String(i < 11 ? 0 : i),
    family: i < 11 ? "Basecutter" : i === 19 ? null : "Part " + i,
    companyId: String(i % 4),
    ownerId: null,
  }));
  const survey = filterProductDemand(
    {
      requirements,
      visitParts: [],
      visitPartsUpdatedAt: null,
      requirementsUpdatedAt: null,
    },
    { from: "2026-01-01" },
  );
  const onSelect = vi.fn();
  const popup = (selected: DemandSource, denied = false) => (
    <CoreAdminContext>
      <DashboardProductDemand
        popup
        customerName={(id) => (id === "0" ? "Sample farm" : undefined)}
        model={denied ? filterProductDemand(undefined, {}) : survey}
        lineOrders={denied ? null : orders}
        status={denied ? "denied" : "ready"}
        onRetry={vi.fn()}
        period="2026"
        interest={[]}
        remote
        selected={selected}
        onSelect={onSelect}
      />
    </CoreAdminContext>
  );
  const screen = await render(popup("survey"));
  const button = (name: RegExp) => screen.getByRole("button", { name });
  await expect
    .element(button(/^Surveys$/))
    .toHaveAttribute("aria-pressed", "true");
  await expect.element(screen.getByText("All dates")).toBeVisible();
  await expect.element(screen.getByText(/Customers 4/)).toBeVisible();
  await expect.element(button(/Family unspecified.*5.0%/)).toBeVisible();
  await button(/Basecutter.*11.*55.0%/).click();
  await expect
    .element(screen.getByRole("link", { name: /Sample farm.*#r0$/ }))
    .toHaveAttribute("href", "#/customer_requirements/r0/show");
  await button(/^Next$/).click();
  await expect
    .element(screen.getByRole("link", { name: /#r10$/ }))
    .toBeVisible();
  await expect
    .element(screen.getByRole("link", { name: /#r11$/ }))
    .not.toBeInTheDocument();
  await button(/Back to breakdown/).click();
  await button(/View source records/).click();
  await button(/^Next$/).click();
  await expect
    .element(screen.getByRole("link", { name: /#r19$/ }))
    .toBeVisible();
  await button(/^Visits$/).click();
  expect(onSelect).toHaveBeenCalledWith("visits");
  await screen.rerender(popup("visits"));
  await expect.element(screen.getByText(/By visit date.*2026/)).toBeVisible();
  await screen.rerender(popup("survey", true));
  await expect
    .element(screen.getByText(/no access to this source/))
    .toBeVisible();
  await expect.element(button(/^Orders$/)).not.toBeInTheDocument();
  await expect.element(button(/View source records/)).not.toBeInTheDocument();
});
