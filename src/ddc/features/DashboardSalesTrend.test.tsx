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

it("keeps a single scale for partial months and separates zero, unavailable and credited months", async () => {
  const makeRow = (id: string, date: string, valueExVat: number) => ({
    ...salesEvidenceRows[0],
    id,
    linkedCompanyId: "sample",
    customerName: "Example dealer",
    documentNo: valueExVat < 0 ? "CREDIT-1" : "INV-1",
    kind: valueExVat < 0 ? ("credit_note" as const) : ("invoice" as const),
    valuation: "invoiced" as const,
    date,
    valueExVat,
    partNumber: id,
  });
  const model = buildDashboardSalesTrend(
    {
      asOf: "2026-05-01",
      access: { orders: null, invoices: "own" },
      coverage: {
        orders: null,
        invoices: { from: "2026-01-01", to: "2026-03-24" },
      },
      rows: [
        makeRow("PART-A", "2026-01-15", 40),
        makeRow("PART-B", "2026-01-15", 60),
        makeRow("RETURN", "2026-03-15", -120),
      ],
    },
    { from: "2026-01-01", to: "2026-04-30" },
  );
  const screen = await render(
    <CoreAdminContext>
      <DashboardSalesTrend popup model={model} />
    </CoreAdminContext>,
  );
  const months = [...document.querySelectorAll<HTMLButtonElement>(".ms-month")];
  expect(months).toHaveLength(4);
  const plots = months
    .slice(0, 3)
    .map(
      (row) =>
        row.querySelector(".ms-plot > span")!.getBoundingClientRect().width,
    );
  expect(plots[0]).toBeGreaterThan(0);
  expect(new Set(plots).size).toBe(1);
  expect(months[1].textContent).toContain("฿0.00");
  expect(months[2].getAttribute("aria-pressed")).toBe("true");
  expect(months[3].textContent).not.toContain("฿");
  expect(document.querySelector(".ms-overview strong")?.textContent).toBe(
    "−฿20.00",
  );
  expect(document.querySelectorAll(".ms-measures button")).toHaveLength(1);
  await screen.getByRole("button", { name: /฿100.00/ }).click();
  const search = screen.getByRole("searchbox");
  await search.fill("part-b");
  await expect.element(screen.getByText("INV-1")).toBeVisible();
  await screen.getByText("INV-1").click();
  await expect.element(screen.getByText(/^PART-A/)).toBeVisible();
  await expect.element(screen.getByText(/^PART-B/)).toBeVisible();
  await search.fill("not-in-invoice");
  await expect
    .element(screen.getByText(/ไม่พบเอกสารที่ค้นหา|No matching documents/))
    .toBeVisible();
  await screen
    .getByRole("button", { name: /ไม่มีข้อมูลในไฟล์|Outside source dates/ })
    .click();
  await expect
    .element(screen.getByText(/ไม่สามารถสรุปยอด|No total is available/))
    .toBeVisible();
});

it("shows the D365 reading time and posted lines without attributing them to an export", async () => {
  const model = buildDashboardSalesTrend(
    {
      asOf: salesEvidenceAsOf,
      billing: { status: "live", fetchedAt: "2026-12-21T09:10:00Z" },
      access: { orders: null, invoices: "own" },
      coverage: {
        orders: null,
        invoices: { from: "2026-12-01", to: "2026-12-21" },
      },
      rows: [
        {
          ...salesEvidenceRows[0],
          kind: "invoice",
          linkedCompanyId: "1",
          sourceId: "D365",
          sourceRow: 15,
          documentKey: "DOC-1",
          lineBeforeAdjustment: 500,
          orderNo: "SSO123",
          documentNo: "INV-POSTED",
          date: "2026-12-20",
          valueExVat: 489.05,
        },
      ],
    },
    { from: "2026-12-01", to: "2026-12-21" },
  );
  const view = await render(
    <CoreAdminContext>
      <DashboardSalesTrend popup model={model} />
    </CoreAdminContext>,
  );
  expect(
    view.container.querySelector('[data-testid="dashboard-source-tag"]')
      ?.textContent,
  ).toMatch(/D365 Production.*16:10/);
  await view.getByText("INV-POSTED").click();
  await expect
    .element(view.getByText(/SSO123.*(line|บรรทัด) 15/))
    .toBeVisible();
  expect(view.container.textContent).toMatch(
    /Includes allocated document adjustments|หลังเฉลี่ยส่วนลด/,
  );
  expect(view.container.textContent).not.toMatch(
    /CSV|Historical files|ไฟล์ย้อนหลัง/,
  );
});
