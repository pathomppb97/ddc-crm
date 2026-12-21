import { CoreAdminContext } from "ra-core";
import { expect, it, vi } from "vitest";
import { render } from "vitest-browser-react";
import { BillingDocuments } from "./CustomerOrders";
import {
  CustomerMetrics,
  CustomerOverview,
} from "../../../desktop/FieldCustomer";

const { query, refresh } = vi.hoisted(() => ({
  query: vi.fn(),
  refresh: vi.fn(),
}));
vi.mock("../../../providers/remoteWorkspace", async (original) => ({
  ...(await original<object>()),
  remoteWorkspaceEnabled: true,
}));
vi.mock("../../../providers/useDashboardHistory", () => ({
  useDashboardHistory: query,
}));

function payload() {
  const invoice = {
    id: "a",
    linkedCompanyId: "1",
    linkedCompanyIds: ["1", "2"],
    sourceId: "D365",
    kind: "invoice",
    documentNo: "INV-1",
    date: "2025-09-01",
    orderNo: "SO-1",
    partNumber: "P1",
    itemName: "Cutter",
    quantity: 2,
    unit: "pcs",
    valueExVat: 100.05,
  };
  return {
    access: { invoices: "own" },
    billing: {
      status: "live",
      fetchedAt: "2026-12-21T01:33:00Z",
      linkedCompanyIds: ["1", "2", "4"],
      sharedCompanyIds: ["1", "2"],
    },
    rows: [
      invoice,
      {
        ...invoice,
        id: "b",
        partNumber: "P2",
        itemName: "Chopper",
        valueExVat: 3.1,
      },
      {
        ...invoice,
        id: "c",
        date: "2026-12-20",
        kind: "credit_note",
        documentNo: "CN-5",
        quantity: -1,
        valueExVat: -50.03,
      },
      {
        ...invoice,
        id: "d",
        kind: "open_order",
        sourceId: "INT-01",
        documentNo: "Open-order",
      },
      {
        ...invoice,
        id: "e",
        linkedCompanyId: "3",
        linkedCompanyIds: ["3"],
        documentNo: "Other-customer",
      },
    ],
  };
}

it("shows signed current D365 amounts once per customer even for a shared account and searches past years", async () => {
  query.mockReturnValue({ data: payload(), refetch: refresh });
  const view = await render(
    <CoreAdminContext>
      <BillingDocuments companyId={2} />
    </CoreAdminContext>,
  );
  await expect.element(view.getByText("฿53.12")).toBeVisible();
  await expect.element(view.getByText(/several CRM records/)).toBeVisible();
  await expect
    .element(view.getByText("Other-customer"))
    .not.toBeInTheDocument();
  await expect.element(view.getByText("Open-order")).not.toBeInTheDocument();
  await view.getByRole("button", { name: "Credit notes (1)" }).click();
  await expect.element(view.getByText("CN-5")).toBeVisible();
  await expect.element(view.getByText("INV-1")).not.toBeInTheDocument();
  await view.getByRole("button", { name: "All (2)" }).click();
  await view.getByRole("searchbox").fill("chopper");
  await expect.element(view.getByText("CN-5")).not.toBeInTheDocument();
  await view.getByText("INV-1").click();
  await expect.element(view.getByText("P1")).toBeVisible();
  await expect.element(view.getByText("P2")).toBeVisible();
  await expect.element(view.getByText("฿103.15")).toBeVisible();
  await view.getByRole("button", { name: "Refresh billing" }).click();
  expect(refresh).toHaveBeenCalledOnce();
});

it("keeps Customer 360's net billing and product totals aligned to the same live scope", async () => {
  query.mockReturnValue({ data: payload() });
  const view = await render(
    <CoreAdminContext>
      <CustomerMetrics companyId={1} />
      <CustomerOverview
        companyId={1}
        catalog={[]}
        activities={[]}
        requirements={[]}
        openTimeline={vi.fn()}
      />
    </CoreAdminContext>,
  );
  await expect.element(view.getByText("฿53.12")).toBeVisible();
  await expect.element(view.getByText("฿50.02")).toBeVisible();
  await expect.element(view.getByText("฿3.10")).toBeVisible();
  await expect.element(view.getByText("Cutter")).toBeVisible();
});

it("distinguishes a confirmed empty account from an inaccessible or unmatched account", async () => {
  query.mockReturnValue({ data: payload() });
  const view = await render(
    <CoreAdminContext>
      <BillingDocuments companyId="4" />
    </CoreAdminContext>,
  );
  await expect.element(view.getByText("฿0.00")).toBeVisible();
  await expect.element(view.getByText(/No D365 invoices/)).toBeVisible();
  await view.rerender(
    <CoreAdminContext>
      <BillingDocuments companyId="3" />
    </CoreAdminContext>,
  );
  await expect.element(view.getByText(/No linked D365 account/)).toBeVisible();
  await expect.element(view.getByText("฿0.00")).not.toBeInTheDocument();
  await expect
    .element(view.getByText("Other-customer"))
    .not.toBeInTheDocument();
});

it("does not substitute a legacy invoice or retained data after a failed refresh", async () => {
  const fresh = payload();
  query.mockReturnValue({ data: fresh, isError: true, refetch: refresh });
  const view = await render(
    <CoreAdminContext>
      <BillingDocuments companyId="1" />
    </CoreAdminContext>,
  );
  await expect.element(view.getByRole("alert")).toBeVisible();
  await expect.element(view.getByText("INV-1")).not.toBeInTheDocument();
  query.mockReturnValue({
    data: {
      ...fresh,
      billing: undefined,
      rows: [{ ...fresh.rows[0], sourceId: "INT-03" }],
    },
  });
  await view.rerender(
    <CoreAdminContext>
      <BillingDocuments companyId="1" />
    </CoreAdminContext>,
  );
  await expect.element(view.getByRole("alert")).toBeVisible();
  await expect.element(view.getByText("INV-1")).not.toBeInTheDocument();
  await expect.element(view.getByText("฿0.00")).not.toBeInTheDocument();
});

it("distinguishes journals with reused document numbers and explains allocated discounts", async () => {
  const data = payload();
  const kept = data.rows[0];
  query.mockReturnValue({
    data: {
      ...data,
      rows: [
        {
          ...kept,
          documentKey: "journal-A",
          valueExVat: 98.05,
          lineBeforeAdjustment: 100.05,
        },
        {
          ...kept,
          id: "clone",
          documentKey: "journal-B",
          date: "2024-11-11",
          orderNo: "SO-2024",
        },
      ],
    },
  });
  const view = await render(
    <CoreAdminContext>
      <BillingDocuments companyId="1" />
    </CoreAdminContext>,
  );
  await expect
    .element(view.getByRole("button", { name: "Invoices (2)" }))
    .toBeVisible();
  await expect.element(view.getByText("฿198.10")).toBeVisible();
  await view.getByText("SO-1", { exact: true }).click();
  await expect
    .element(view.getByText(/Before document discount allocation.*100.05/))
    .toBeVisible();
});
it("fails closed on mixed sources even if an invalid response claims live status", async () => {
  const data = payload();
  query.mockReturnValue({
    data: { ...data, rows: [{ ...data.rows[0], sourceId: "INT-02" }] },
  });
  const view = await render(
    <CoreAdminContext>
      <BillingDocuments companyId="1" />
    </CoreAdminContext>,
  );
  await expect.element(view.getByRole("alert")).toBeVisible();
  await expect.element(view.getByText("฿0.00")).not.toBeInTheDocument();
  await expect.element(view.getByText("INV-1")).not.toBeInTheDocument();
});
