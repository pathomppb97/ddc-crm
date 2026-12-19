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
