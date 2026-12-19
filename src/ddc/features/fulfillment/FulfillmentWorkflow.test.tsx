import { CoreAdminContext, testDataProvider } from "ra-core";
import { afterEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-react";
import { TestOrderTrace } from "./TestOrderTrace";
import { findTestOrders } from "./register";
import { ForecastPanel } from "./ForecastPanel";
import { OrderDetail } from "./OrderDetail";
import { OrderEditor } from "./OrderEditor";
import type { FulfillmentRecord } from "./client";

afterEach(() => vi.unstubAllGlobals());

const pending: FulfillmentRecord = {
  id: "test-order",
  ownerId: 1,
  submittedBy: 1,
  revision: 3,
  updatedAt: "2026-01-03T05:00:00Z",
  updatedBy: "sales",
  canApprove: true,
  canEdit: true,
  data: {
    orderNo: "SO-1",
    companyId: "1",
    orderDate: "2026-01-01",
    promisedDate: null,
    etaDate: null,
    stage: "in_progress",
    notes: "",
    prNumber: "PR-1",
    poNumber: "",
    prStatus: "submitted",
    lines: [
      {
        id: "line-1",
        partNumber: "PART-1",
        unit: "PCS",
        orderedQty: 12,
        prQty: 4,
        allocatedQty: 8,
        onHandQty: null,
        stockAsOf: "2026-01-03",
      },
    ],
    shipments: [],
  },
};

function detail(actorId: number, onSaved = vi.fn()) {
  return render(
    <CoreAdminContext>
      <OrderDetail
        record={pending}
        actorId={actorId}
        company="Test company"
        onSaved={onSaved}
        onBack={vi.fn()}
        onEdit={vi.fn()}
        refresh={vi.fn()}
      />
    </CoreAdminContext>,
  );
}

describe("Fulfillment workflow", () => {
  it("keeps a new order unassessed until the user decides whether it requires purchasing", async () => {
    const view = await render(
      <CoreAdminContext
        dataProvider={testDataProvider({
          getList: async () => ({ data: [], total: 0 }),
        })}
      >
        <OrderEditor onSaved={vi.fn()} onClose={vi.fn()} reload={vi.fn()} />
      </CoreAdminContext>,
    );
    await expect
      .element(view.getByLabelText("PR status", { exact: true }))
      .toHaveValue("unassessed");
    await expect
      .element(view.getByRole("option", { name: "PR not required" }))
      .toBeInTheDocument();
    await expect
      .element(view.getByRole("option", { name: "PR approved" }))
      .not.toBeInTheDocument();
  });
  it("shows requested purchase quantities and keeps the submitter out of PR decisions", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => Response.json({ events: [], nextBefore: null })),
    );
    const view = await detail(1);
    await expect
      .element(view.getByText(/PART-1 · Requested/))
      .toHaveTextContent("PART-1 · Requested 4 PCS");
    await expect
      .element(view.getByText(/An independent approver must decide/))
      .toBeVisible();
    await expect
      .element(view.getByRole("button", { name: "Approve PR", exact: true }))
      .not.toBeInTheDocument();
  });

  it("submits an independent rejection only with a reason and the reviewed revision", async () => {
    const saves = vi.fn();
    const onSaved = vi.fn();
    vi.stubGlobal(
      "fetch",
      vi.fn(async (_path: string, init: RequestInit) => {
        if (init.method === "GET")
          return Response.json({ events: [], nextBefore: null });
        saves(JSON.parse(String(init.body)));
        return Response.json({
          record: {
            ...pending,
            revision: 4,
            canApprove: false,
            data: { ...pending.data, prStatus: "rejected" },
          },
        });
      }),
    );
    const view = await detail(2, onSaved);
    await view.getByRole("button", { name: "Reject PR", exact: true }).click();
    const confirm = view.getByRole("button", { name: "Confirm PR rejection" });
    await expect.element(confirm).toBeDisabled();
    await view
      .getByLabelText("Reason for rejection *", { exact: true })
      .fill("Purchase quantity needs a new quote");
    await confirm.click();
    expect(saves).toHaveBeenCalledExactlyOnceWith({
      expectedRevision: 3,
      decision: "rejected",
      reason: "Purchase quantity needs a new quote",
    });
    expect(onSaved).toHaveBeenCalledOnce();
  });

  it("preserves the edited stock quantity after a stale-revision response", async () => {
    const save = vi.fn();
    vi.stubGlobal(
      "fetch",
      vi.fn(async (_path: string, init: RequestInit) => {
        save(JSON.parse(String(init.body)));
        return Response.json(
          { code: "revision_conflict", error: "Order was updated." },
          { status: 409 },
        );
      }),
    );
    const view = await render(
      <CoreAdminContext
        dataProvider={testDataProvider({
          getList: async () => ({ data: [], total: 0 }),
        })}
      >
        <OrderEditor
          initial={pending}
          companyName="Test company"
          onSaved={vi.fn()}
          onClose={vi.fn()}
          reload={vi.fn()}
        />
      </CoreAdminContext>,
    );
    await expect
      .element(view.getByLabelText("Customer *", { exact: true }))
      .toBeDisabled();
    const committed = view.getByLabelText("Committed to this order", {
      exact: true,
    });
    await committed.fill("9");
    await view.getByRole("button", { name: "Save order" }).click();
    const alert = view.getByRole("alert");
    await expect.element(alert).toBeVisible();
    expect(alert.element().textContent).toContain(
      "Someone updated this order.",
    );
    expect((committed.element() as HTMLInputElement).value).toBe("9");
    expect(save).toHaveBeenCalledWith(
      expect.objectContaining({
        expectedRevision: 3,
        data: expect.objectContaining({
          lines: [expect.objectContaining({ allocatedQty: 9 })],
        }),
      }),
    );
  });
});

it("shows two linked orders, shipments and remaining forecast without counting unrelated orders", async () => {
  const plan = {
    id: "plan",
    revision: 1,
    canEdit: true,
    data: {
      customer: "Farm",
      season: "2027",
      companyId: "1",
      item: "PART-1",
      unit: "PCS",
      qty: 5000,
      description: "Blade",
      invoice: "",
      delivery: "",
    },
  };
  vi.stubGlobal(
    "fetch",
    vi.fn(async () =>
      Response.json({
        plans: [plan],
        requests: [],
        admin: false,
        manager: false,
      }),
    ),
  );
  const records = ["A", "B"].map((id) => ({
    ...pending,
    id,
    data: {
      ...pending.data,
      forecastId: "plan",
      orderNo: id,
      lines: [{ ...pending.data.lines[0], orderedQty: 1000 }],
      shipments: [
        {
          id,
          lineId: "line-1",
          quantity: 150,
          reference: id,
          shippedDate: "2026-12-10",
          receivedDate: null,
        },
      ],
    },
  }));
  const view = await render(
    <CoreAdminContext
      dataProvider={testDataProvider({
        getList: async () => ({ data: [], total: 0 }),
      })}
    >
      <ForecastPanel
        actor={1}
        create
        records={[pending, ...records]}
        company={null}
        open={vi.fn()}
      />
    </CoreAdminContext>,
  );
  await expect
    .element(view.getByRole("group", { name: "SO workflow" }))
    .toBeVisible();
  for (const value of ["5,000", "2,000", "300", "1,700"])
    await expect.element(view.getByText(value, { exact: true })).toBeVisible();
  await expect.element(view.getByText(/3,000/)).toBeVisible();
});

it("opens ERP Test evidence by SO or reference and excludes unmatched customer filters", async () => {
  const row = {
    so: "SSO2690042",
    reference: "CRM-2612180212184ABC",
    account: "Test",
    item: "1DD02210",
    qty: 1,
    actual: 1,
    sourceForecast: 5,
    unit: "EA",
    receipt: "2026-12-28",
    checkedAt: "2026-12-18T10:00:00Z",
    status: "Backorder",
    lineStatus: "Backorder",
    companyId: null,
    customer: null,
    forecast: null,
    forecastId: null,
    seller: null,
    salesAdmin: null,
    manager: null,
    confirmedAt: null,
    approvedAt: null,
  };
  const rows = [
    row,
    { ...row, so: "SSO2690041", reference: "CRMTEST-20261218-01" },
  ];
  expect(findTestOrders(rows, "crmtest-20261218-01", null)).toHaveLength(1);
  expect(findTestOrders(rows, "1DD02210", null)).toHaveLength(2);
  expect(findTestOrders(rows, "", "123")).toHaveLength(0);
  const results = findTestOrders(rows, "sso2690042", null);
  const view = await render(
    <CoreAdminContext>
      <TestOrderTrace rows={results} query="sso2690042" />
    </CoreAdminContext>,
  );
  await expect.element(view.getByText("CRM-2612180212184ABC")).toBeVisible();
  await expect.element(view.getByText(/Forecast: 5/)).toBeVisible();
  await expect.element(view.getByText(/SSO2690041/)).not.toBeInTheDocument();
});
