import { CoreAdminContext } from "ra-core";
import { expect, it, vi } from "vitest";
import { render } from "vitest-browser-react";
import { buildDashboardSalesTrend } from "../domain/dashboardSalesTrend";
import {
  salesEvidenceAsOf,
  salesEvidenceCoverage,
  salesEvidenceRows,
} from "../domain/salesEvidence";
import { DashboardSalesTrend } from "./DashboardSalesTrend";

it("compares received orders against independent billing and drills into each source", async () => {
  const model = buildDashboardSalesTrend(
    {
      asOf: salesEvidenceAsOf,
      access: { orders: "all", invoices: "all" },
      coverage: salesEvidenceCoverage,
      rows: salesEvidenceRows.map((row) => ({
        ...row,
        linkedCompanyId: row.companyId,
      })),
      lineOrders: ["2026-10-07", "2026-12-07"].map((orderDate, i) => ({
        id: "order-" + i,
        orderDate,
        orderNo: "LINE-" + i,
        companyId: "c",
        customerName: "Example",
        stage: "on_hold",
        lines: [
          {
            id: "a",
            partNumber: "Adapter",
            unit: "set",
            orderedQty: 9,
            productFamilyId: null,
          },
        ],
      })),
    },
    { from: "2026-10-01", to: "2026-12-31" },
  );
  const screen = await render(
    <CoreAdminContext>
      <DashboardSalesTrend model={model} />
    </CoreAdminContext>,
  );
  await expect.element(screen.getByRole("combobox")).toHaveValue("line");
  await screen
    .getByRole("button", {
      name: /2026-12.*1.*(No billing data|ไม่มีข้อมูลบิล)/,
    })
    .click();
  await expect
    .element(screen.getByRole("link", { name: /Example/ }))
    .toHaveAttribute("href", "#/fulfillment?order=order-1");
  await screen
    .getByRole("button", { name: /2026-10.*1.*1,258,761.66/ })
    .click();
  await screen
    .getByRole("button", { name: /View invoices and credits|ดูบิลและใบลดหนี้/ })
    .click();
  await expect.element(screen.getByRole("combobox")).toHaveValue("invoices");
  await expect
    .element(screen.getByRole("heading", { name: /2026-10-01/ }))
    .toBeVisible();
});

it("switches from invoices to scheduled SOs and opens the exact source lines in the selected partial month", async () => {
  const model = buildDashboardSalesTrend(
    {
      asOf: salesEvidenceAsOf,
      access: { orders: "all", invoices: "all" },
      coverage: salesEvidenceCoverage,
      rows: salesEvidenceRows.map((row) => ({
        ...row,
        linkedCompanyId: row.companyId,
      })),
    },
    { from: "2026-10-25", to: "2026-11-30" },
  );
  const screen = await render(
    <CoreAdminContext>
      <DashboardSalesTrend model={model} />
    </CoreAdminContext>,
  );
  await screen.getByRole("combobox").selectOptions("orders");
  await screen.getByRole("button", { name: /2026-10/ }).click();
  const source = model.totals.rows.find(
    (row) => row.kind === "open_order" && row.period === "2026-10",
  )!;
  await expect
    .element(screen.getByText(new RegExp(source.orderNo)))
    .toBeVisible();
  await expect
    .element(screen.getByText(new RegExp("CSV (row|แถว) " + source.sourceRow)))
    .toBeVisible();
  await screen.getByRole("combobox").selectOptions("invoices");
  await expect
    .element(
      screen.getByRole("button", {
        name: /2026-11.*(Outside source dates|นอกช่วงเอกสาร)/,
      }),
    )
    .toBeVisible();
  await screen.getByRole("button", { name: /2026-11/ }).click();
  await expect
    .element(screen.getByText(/Insufficient coverage|ไม่มีหลักฐานเพียงพอ/))
    .toBeVisible();
  const change = vi.fn();
  await screen.rerender(
    <CoreAdminContext>
      <DashboardSalesTrend
        model={model}
        measure="estimated"
        onMeasureChange={change}
      />
    </CoreAdminContext>,
  );
  await expect.element(screen.getByRole("combobox")).toHaveValue("estimated");
  await screen.getByRole("combobox").selectOptions("orders");
  expect(change).toHaveBeenCalledWith("orders");
});
