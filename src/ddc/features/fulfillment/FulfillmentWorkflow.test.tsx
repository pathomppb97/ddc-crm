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

const plan = (id: string, item: string, qty: number) => ({
  id,
  revision: 1,
  canEdit: false,
  requestedBy: "sales",
  data: {
    batch: "batch-1",
    customer: "Farm",
    season: "2027",
    companyId: "1",
    item,
    unit: "PCS",
    qty,
    description: item + " blade",
    invoice: "",
    delivery: "",
  },
});

function stubRequests(status: string) {
  const issued = {
    id: "req-1",
    forecast_id: "f1",
    requested_by: "admin",
    created_at: "2026-12-18T03:00:00Z",
    status,
    erp_so: status === "issued" ? "SSO2690044" : null,
    erp_header: null,
    reviewed_by: "manager",
    reason: null,
    body: {
      qty: 100,
      unit: "PCS",
      receiptDate: "2026-12-28",
      confirmation: "Phoned buyer",
      delivery: "Farm gate",
      environment: "test",
      account: "C-1",
      site: "1",
      warehouse: "W",
      lines: [
        {
          forecastId: "f1",
          item: "PART-1",
          unit: "PCS",
          forecast: 120,
          qty: 100,
        },
        {
          forecastId: "f2",
          item: "PART-2",
          unit: "PCS",
          forecast: 50,
          qty: 0,
          reason: "Customer changed order",
        },
      ],
    },
  };
  vi.stubGlobal(
    "fetch",
    vi.fn(async (path: string) =>
      String(path).includes("so-requests")
        ? Response.json({
            admin: false,
            manager: true,
            enabled: true,
            requests: [issued],
          })
        : Response.json({
            plans: [plan("f1", "PART-1", 120), plan("f2", "PART-2", 50)],
          }),
    ),
  );
}

function panel(requestKey: string | null = null) {
  return render(
    <CoreAdminContext
      dataProvider={testDataProvider({
        getList: async () => ({ data: [], total: 0 }),
      })}
    >
      <ForecastPanel
        actor={1}
        create
        company={null}
        requestKey={requestKey}
        navigate={vi.fn()}
      />
    </CoreAdminContext>,
  );
}

it("renders one grouped issued request as a single list row", async () => {
  stubRequests("issued");
  const list = await panel();
  await list.getByRole("checkbox", { name: "My work", exact: true }).click();
  await expect.element(list.getByText("Farm")).toBeVisible();
  expect(list.getByTestId("request-row").elements()).toHaveLength(1);
  const row = list.getByTestId("request-row");
  const text = row.element().textContent?.replace(/\s+/g, " ");
  expect(text).toContain("2 lines");
  expect(text).toContain("Forecast 170");
  expect(text).toContain("Actual 100");
});

it("shows a grouped issued request detail with both lines and no inputs", async () => {
  stubRequests("issued");
  const detail = await panel("batch-1");
  await expect
    .element(detail.getByText(/SO SSO2690044 · D365 TEST/))
    .toBeVisible();
  await expect
    .element(detail.getByText("PART-1", { exact: true }))
    .toBeVisible();
  await expect
    .element(detail.getByText("PART-2", { exact: true }))
    .toBeVisible();
  await expect.element(detail.getByText(/PART-2 = 0/)).toBeVisible();
  await expect
    .element(detail.getByText(/Customer changed order/))
    .toBeVisible();
  await expect
    .element(detail.getByText(/Remaining vs forecast: 20/))
    .toBeVisible();
  const article = detail.container.querySelector(".rq-detail");
  expect(article).not.toBeNull();
  expect(article!.querySelectorAll("input, select, textarea")).toHaveLength(0);
  // Split view: the queue header is rendered beside the detail panel.
  await expect
    .element(detail.getByRole("heading", { name: "SO co-check queue" }))
    .toBeInTheDocument();
});

it("lets a Sales Manager co-check a pending request and requires a reason to return", async () => {
  stubRequests("pending");
  const view = await panel("batch-1");
  await view.getByRole("button", { name: "Return", exact: true }).click();
  await expect
    .element(view.getByText("Provide a reason for return"))
    .toBeVisible();
  await expect
    .element(
      view.getByRole("button", { name: "Approve and open SO in D365 TEST" }),
    )
    .toBeEnabled();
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

it("defaults the Sales Admin receipt date to the customer requested date", async () => {
  const dated = (id: string, item: string) => {
    const p = plan(id, item, 10);
    return { ...p, data: { ...p.data, requestedDate: "2099-01-15" } };
  };
  vi.stubGlobal(
    "fetch",
    vi.fn(async (path: string) =>
      String(path).includes("so-requests")
        ? Response.json({
            admin: true,
            manager: false,
            enabled: true,
            requests: [],
          })
        : Response.json({
            plans: [dated("f1", "PART-1"), dated("f2", "PART-2")],
          }),
    ),
  );
  const view = await panel("batch-1");
  await expect
    .element(view.getByLabelText("Confirmed receipt date"))
    .toHaveValue("2099-01-15");
  await expect
    .element(view.getByText("Customer requested 15 Jan 2099"))
    .toBeVisible();
  await expect
    .element(
      view.getByRole("button", { name: "Send to Sales Manager for co-check" }),
    )
    .toBeDisabled();
});

it("lets only Super Admin delete, warns that D365 is untouched and sends every line", async () => {
  stubRequests("issued");
  const hidden = await panel("batch-1");
  await expect
    .element(hidden.getByText(/SO SSO2690044 · D365 TEST/))
    .toBeVisible();
  expect(hidden.container.textContent).not.toContain("Delete request");
  hidden.unmount();

  const read = globalThis.fetch;
  const posts = vi.fn();
  vi.stubGlobal(
    "fetch",
    vi.fn(async (path: string, init: RequestInit) => {
      if (init?.method === "POST") {
        posts(JSON.parse(String(init.body)));
        return Response.json({ deleted: true });
      }
      const data = await (await read(path, init)).json();
      return Response.json(
        String(path).includes("so-requests")
          ? { ...data, canDelete: true }
          : data,
      );
    }),
  );
  const view = await panel("batch-1");
  await view
    .getByRole("button", { name: "Delete request", exact: true })
    .click();
  await expect
    .element(view.getByText(/SSO2690044 in D365 stays unchanged/))
    .toBeVisible();
  expect(posts).not.toHaveBeenCalled();
  await view.getByRole("button", { name: "Delete from CRM" }).click();
  await vi.waitFor(() =>
    expect(posts).toHaveBeenCalledExactlyOnceWith({
      action: "delete",
      forecastIds: ["f1", "f2"],
    }),
  );
});
