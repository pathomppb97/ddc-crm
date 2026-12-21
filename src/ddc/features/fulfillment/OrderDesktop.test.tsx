import { CoreAdminContext, testDataProvider, type AuthProvider } from "ra-core";
import { afterEach, describe, expect, it, vi } from "vitest";
import { page } from "vitest/browser";
import { render } from "vitest-browser-react";
import { MemoryRouter } from "react-router";
import { PreviewContext } from "@/ddc/desktop/preview";
import { FulfillmentPage } from "./FulfillmentPage";
import { downloadXlsx } from "../spreadsheet";
import type { FulfillmentRecord } from "./client";
import "@/ddc/desktop/agriculture.css";
import "../workCenter.css";

vi.mock("../spreadsheet", () => ({ downloadXlsx: vi.fn() }));

const records: FulfillmentRecord[] = Array.from({ length: 5 }, (_, index) => ({
  id: "order-" + index,
  revision: 1,
  ownerId: 1,
  updatedAt: "2026-01-03T05:00:00Z",
  updatedBy: "warehouse",
  canEdit: index !== 0,
  canApprove: false,
  submittedBy: null,
  data: {
    orderNo: "SO-00" + index,
    companyId: String(index + 1),
    orderDate: "2026-01-01",
    promisedDate: index ? "2099-02-01" : null,
    etaDate: null,
    stage: "open",
    notes: "",
    prNumber: index ? "PR-" + index : "",
    poNumber: index === 1 ? "PO-1" : "",
    prStatus:
      index === 0 ? "unassessed" : index === 1 ? "ordered" : "submitted",
    lines: [
      {
        id: "line-1",
        partNumber: index ? "1DD05012" : "PART-0",
        unit: "PCS",
        orderedQty: 1200,
        prQty: index ? 400 : null,
        allocatedQty: 800,
        onHandQty: null,
        stockAsOf: "2026-01-03",
      },
    ],
    shipments: [
      {
        id: "dispatch",
        lineId: "line-1",
        reference: "DN-" + index,
        quantity: 600,
        shippedDate: "2026-01-03",
        receivedDate: null,
      },
    ],
  },
}));
async function mount(
  search = "",
  allowExport = false,
  preview: ((path: string) => void) | null = null,
) {
  await page.viewport(1586, 992);
  const auth: AuthProvider = {
    login: async () => undefined,
    logout: async () => undefined,
    checkAuth: async () => undefined,
    checkError: async () => undefined,
    getIdentity: async () => ({
      id: 1,
      fullName: "Test",
      roleKey: "sales_manager",
    }),
    canAccess: async ({ action }) => action === "export" && allowExport,
  };
  vi.stubGlobal(
    "fetch",
    vi.fn(async (path: string) => {
      if (path.includes("/erp-orders?"))
        return Response.json({
          rows: [
            {
              so: "ERP-1",
              account: "C-1",
              customer: "Farm 1",
              reference: "REF-9",
              status: "Open",
              created_at: "2026-01-03",
              receipt: "",
              checked_at: "2026-01-03T00:00:00Z",
              tracking_id: "order-0",
              forecast_id: "request-0",
            },
          ],
          more: false,
        });
      if (path.includes("/history"))
        return Response.json({ events: [], nextBefore: null });
      return Response.json({
        records,
        actorId: 1,
        permissions: { create: true },
        nextAfter: null,
      });
    }),
  );
  return render(
    <MemoryRouter initialEntries={["/fulfillment" + search]}>
      <CoreAdminContext
        authProvider={auth}
        dataProvider={testDataProvider({
          getList: async () => ({ data: [], total: 0 }),
          getMany: async () => ({
            data: records.map((_, i) => ({
              id: i + 1,
              name: "Farm " + (i + 1),
              province: "ขอนแก่น",
            })) as never[],
          }),
        })}
      >
        <div className="ff-shell">
          <main id="main-content" style={{ width: "calc(100vw - 254px)" }}>
            <PreviewContext.Provider value={preview}>
              <FulfillmentPage />
            </PreviewContext.Provider>
          </main>
        </div>
      </CoreAdminContext>
    </MemoryRouter>,
  );
}

async function checkDesktopLayout() {
  for (const width of [1586, 1024]) {
    await page.viewport(width, 992);
    const panel = document.querySelector(".ff-page") as HTMLElement;
    expect(panel.scrollWidth).toBeLessThanOrEqual(panel.clientWidth + 1);
  }
  await page.viewport(1586, 992);
}

afterEach(() => {
  vi.unstubAllGlobals();
  return page.viewport(1280, 800);
});
describe("Desktop order workspaces", () => {
  it("keeps shipped quantities distinct from receipt and links filtered rows to the stock tab", async () => {
    const view = await mount();
    await expect
      .element(view.getByRole("button", { name: "Farm 1", exact: true }))
      .toBeVisible();
    await checkDesktopLayout();
    await view.getByText("Promised dates", { exact: true }).first().click();
    await view.getByLabelText("From", { exact: true }).fill("2099-01-01");
    expect(view.getByRole("progressbar").elements()).toHaveLength(4);
    await view.getByRole("button", { name: "Clear dates" }).click();
    await view.getByRole("button", { name: "Done" }).click();
    await view.getByLabelText("Filter by part").selectOptions("PART-0");
    expect(view.getByRole("progressbar").elements()).toHaveLength(1);
    await expect.element(view.getByText("50%")).toBeVisible();
    await view.getByRole("button", { name: "Farm 1", exact: true }).click();
    await expect
      .element(view.getByText("Products & stock", { exact: false }))
      .toBeVisible();
    await expect
      .element(view.getByRole("button", { name: "Export Excel" }))
      .not.toBeInTheDocument();
    await checkDesktopLayout();
  });
  it("keeps the filtered register behind the dialog and opens receipt entry without writing", async () => {
    const view = await mount();
    await expect
      .element(view.getByRole("button", { name: "View details · Farm 1" }))
      .toBeVisible();
    await expect
      .element(view.getByRole("button", { name: "Edit order · Farm 1" }))
      .not.toBeInTheDocument();
    await view.getByLabelText("Filter by part").selectOptions("1DD05012");
    await view.getByRole("button", { name: "View details · Farm 2" }).click();
    const modal = page.getByRole("dialog");
    await expect.element(modal).toBeVisible();
    await modal.getByRole("tab", { name: "Delivery" }).click();
    await modal.getByRole("button", { name: "Record receipt" }).click();
    await expect
      .element(modal.getByLabelText("Confirmed customer receipt"))
      .toHaveFocus();
    await modal.getByRole("button", { name: "Cancel" }).click();
    await expect
      .element(modal.getByText("Dispatch and receipt records"))
      .toBeVisible();
    await modal.getByRole("button", { name: "Close", exact: true }).click();
    await expect.element(modal).not.toBeInTheDocument();
    await expect
      .element(view.getByLabelText("Filter by part"))
      .toHaveValue("1DD05012");
    await view.getByRole("button", { name: "Edit order · Farm 2" }).click();
    await expect
      .element(modal.getByRole("button", { name: "Save order" }))
      .toBeVisible();
    await modal.getByRole("button", { name: "Cancel" }).click();
    await view.getByRole("button", { name: "View details · Farm 2" }).click();
    await modal.getByRole("button", { name: "Open full page" }).click();
    await expect
      .element(view.getByRole("button", { name: "Back to register" }))
      .toBeVisible();
    expect(
      vi
        .mocked(fetch)
        .mock.calls.every(([, init]) => !init?.method || init.method === "GET"),
    ).toBe(true);
  });
  it("opens the panel-specific order tab and links to shipment tracking from the popup", async () => {
    const preview = vi.fn();
    const view = await mount("?panel=delivery", false, preview);
    await view.getByRole("button", { name: "View details · Farm 1" }).click();
    const dialog = page.getByRole("dialog");
    await dialog.getByRole("link", { name: "Track shipment" }).click();
    expect(preview).toHaveBeenCalledWith(
      "/fulfillment?tab=shipments&shipment=order-0",
    );
    await expect
      .element(dialog.getByText("Dispatch and receipt records"))
      .toBeVisible();
    await expect
      .element(dialog.getByRole("button", { name: "Record receipt" }))
      .not.toBeInTheDocument();
  });
  it("opens the ERP mirror in place and previews linked requests and orders", async () => {
    const preview = vi.fn();
    const view = await mount("?erpOrders=1", false, preview);
    await view.getByRole("button", { name: /ERP-1.*View details/ }).click();
    const dialog = page.getByRole("dialog");
    await expect.element(dialog.getByText(/REF-9/)).toBeVisible();
    await dialog.getByRole("link", { name: "CRM Request" }).click();
    expect(preview).toHaveBeenCalledWith("/fulfillment?request=request-0");
    await dialog.getByRole("link", { name: "Delivery" }).click();
    expect(preview).toHaveBeenCalledWith("/fulfillment?order=order-0");
    await dialog.getByRole("button", { name: "Close" }).click();
    await expect
      .element(view.getByRole("button", { name: /ERP-1.*View details/ }))
      .toBeVisible();
  });
  it("filters purchase orders and navigates to the existing requisition", async () => {
    const view = await mount("?tab=procurement", true);
    await expect
      .element(view.getByRole("button", { name: "Export Excel" }))
      .toBeVisible();
    await checkDesktopLayout();
    await view.getByRole("button", { name: "PO (Orders)" }).click();
    expect(view.getByRole("radio").elements()).toHaveLength(1);
    await view.getByRole("button", { name: "Export Excel" }).click();
    expect(downloadXlsx).toHaveBeenCalledWith(
      expect.any(Array),
      [
        expect.objectContaining({
          po: "PO-1",
          requested: 400,
          shipped: 600,
          received: 0,
          short: 400,
        }),
      ],
      expect.stringMatching(/\.xlsx$/),
    );
    await view.getByRole("radio").click();
    await view.getByRole("button", { name: "Edit PR / PO" }).click();
    const dialog = page.getByRole("dialog");
    await expect.element(dialog.getByLabelText("PR status")).toHaveFocus();
    await dialog.getByRole("button", { name: "Cancel" }).click();
    await expect.element(dialog).not.toBeInTheDocument();
    expect(view.getByRole("radio").elements()).toHaveLength(1);
    await view
      .getByRole("table")
      .getByRole("button", { name: "SO-001" })
      .click();
    await expect
      .element(view.getByText("PR approval and procurement"))
      .toBeVisible();
  });
  it("opens the selected shipment without implying that a dispatch is a receipt", async () => {
    const view = await mount("?tab=shipments&shipment=order-0");
    await expect
      .element(view.getByText("Customer province · ขอนแก่น"))
      .toBeVisible();
    await expect
      .element(view.getByText("Full receipt not confirmed"))
      .toBeVisible();
    await expect
      .element(
        view.getByRole("button", { name: "Edit dispatches and receipts" }),
      )
      .not.toBeInTheDocument();
    await view.getByLabelText("Select order").selectOptions("order-1");
    await expect
      .element(view.getByRole("heading", { name: /Shipment DN-1/ }))
      .toBeVisible();
    await checkDesktopLayout();
    await view.getByRole("button", { name: "Record receipt" }).click();
    const dialog = page.getByRole("dialog");
    await expect
      .element(dialog.getByLabelText("Confirmed customer receipt"))
      .toHaveFocus();
    await dialog.getByRole("button", { name: "Cancel" }).click();
    await expect
      .element(view.getByLabelText("Select order"))
      .toHaveValue("order-1");
    await view.getByRole("button", { name: "View order" }).click();
    await expect
      .element(view.getByText("Dispatch and receipt records"))
      .toBeVisible();
  });
});
