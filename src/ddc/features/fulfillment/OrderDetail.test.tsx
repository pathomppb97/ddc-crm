import { CoreAdminContext } from "ra-core";
import { afterEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-react";
import {
  summarizeFulfillment,
  type FulfillmentLine,
  type FulfillmentShipment,
} from "@/ddc/domain/fulfillment";
import type { FulfillmentRecord } from "./client";
import { OrderDetail } from "./OrderDetail";
import { OrderStock } from "./OrderStock";
import { OrderProgress } from "./OrderProgress";
import "./order-detail.css";
import "./fulfillment.css";
import type { ErpCatalogDemand } from "../useErpCatalogDemand";

// On hand comes from D365 by item code; tests control the ERP read directly.
let erpStock: Record<string, string | null> = {};
vi.mock("../useErpCatalogDemand", () => ({
  useErpCatalogDemand: (): ErpCatalogDemand => ({
    status: "ready",
    readAt: "2026-01-05T05:00:00Z",
    byItem: new Map(
      Object.entries(erpStock).map(([itemNumber, stock]) => [
        itemNumber,
        {
          itemNumber,
          backorder: "0",
          units: [],
          salesOrders: 0,
          stock,
          shortage: null,
          erpName: itemNumber,
          cancelled: false,
        },
      ]),
    ),
  }),
}));

const line: FulfillmentLine = {
  id: "1",
  partNumber: "P1",
  orderedQty: 10,
  unit: "pcs",
  onHandQty: 0,
  stockAsOf: "2026-01-02",
  allocatedQty: null,
};
const dispatch: FulfillmentShipment = {
  id: "dn-1",
  reference: "DN1",
  lineId: "1",
  shippedDate: "2026-01-04",
  quantity: 2,
  receivedDate: null,
};

function sampleRecord(
  lines = [line],
  shipments: FulfillmentShipment[] = [],
): FulfillmentRecord {
  return {
    id: "order",
    ownerId: 1,
    canEdit: false,
    canApprove: false,
    revision: 1,
    updatedBy: "warehouse",
    updatedAt: "2026-01-05T05:00:00Z",
    submittedBy: null,
    data: {
      orderNo: "SO-1",
      companyId: "1",
      orderDate: "2026-01-01",
      stage: "open",
      promisedDate: null,
      etaDate: null,
      notes: "",
      prNumber: "",
      poNumber: "",
      prStatus: "unassessed",
      lines,
      shipments,
    },
  };
}

async function display(
  lines = [line],
  shipments: FulfillmentShipment[] = [],
  width = 1040,
) {
  const record = sampleRecord(lines, shipments);
  const summary = summarizeFulfillment(record.data, "2026-01-08");
  const view = await render(
    <CoreAdminContext>
      <div className="ff-page" style={{ width }}>
        <div className="ff-detail">
          <OrderProgress data={record.data} summary={summary} />
          <OrderStock record={record} summary={summary} />
        </div>
      </div>
    </CoreAdminContext>,
  );
  const table = view.getByRole("table").element() as HTMLTableElement;
  const progress = view.getByRole("list").element();
  return { table, progress, view };
}

async function details(record: FulfillmentRecord, company = "Sample farm") {
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => Response.json({ events: [], nextBefore: null })),
  );
  return render(
    <CoreAdminContext>
      <div id="main-content" style={{ width: 360 }}>
        <div className="ff-page">
          <OrderDetail
            record={record}
            company={company}
            actorId={1}
            onBack={vi.fn()}
            onEdit={vi.fn()}
            onSaved={vi.fn()}
            refresh={vi.fn()}
          />
        </div>
      </div>
    </CoreAdminContext>,
  );
}

afterEach(() => {
  vi.unstubAllGlobals();
  erpStock = {};
});

describe("Order detail", () => {
  it("presents the customer and actual line quantities while keeping source material behind a disclosure", async () => {
    const record = sampleRecord([
      line,
      { ...line, id: "2", partNumber: "Part B", unit: "sets", orderedQty: 2 },
    ]);
    record.data.orderNo = "LINE-20260101-1223";
    record.data.notes = "Private source note";
    record.data.stage = "on_hold";
    record.data.customerOrder = {
      contact: "Customer contact",
      deliveryRequest: "Early February",
      requirements: "Confirm the exact angle",
      nextStep: "Ask for drawing approval",
      salesOrderNo: "SO-0789",
      customerPoNumber: "PO-C-42",
    };
    const view = await details(record);
    await expect
      .element(view.getByRole("heading", { name: "Sample farm" }))
      .toBeVisible();
    await expect
      .element(view.getByText("10 pcs", { exact: true }))
      .toBeVisible();
    await expect.element(view.getByText("and 1 more item")).toBeVisible();
    await expect.element(view.getByText("Early February")).toBeVisible();
    await expect.element(view.getByText("Not confirmed")).toBeVisible();
    await expect.element(view.getByText("Not estimated")).toBeVisible();
    await expect
      .element(view.getByText("SO-0789", { exact: true }))
      .toBeVisible();
    await expect
      .element(view.getByText("PO-C-42", { exact: true }))
      .toBeVisible();
    await expect
      .element(view.getByText(/Ask for drawing approval/))
      .toBeVisible();
    await expect
      .element(view.getByRole("button", { name: "Edit order" }))
      .not.toBeInTheDocument();
    await view.getByRole("button", { name: "View history" }).click();
    const panel = view.getByRole("tabpanel");
    await expect
      .element(panel.getByText("Confirm the exact angle"))
      .toBeVisible();
    await expect
      .element(panel.getByText("Private source note"))
      .not.toBeVisible();
    await expect.element(panel.getByText(/LINE-20260101/)).not.toBeVisible();
    await panel.getByText("Source and original notes").click();
    await expect.element(panel.getByText("Private source note")).toBeVisible();
    await expect.element(panel.getByText(/LINE-20260101/)).toBeVisible();
  });

  it("keeps imported references out of fallback titles and routes shipment follow-up to delivery", async () => {
    const record = sampleRecord([line], [dispatch]);
    record.data.orderNo = "LINE-20260101-1345";
    record.data.customerOrder = {
      nextStep: "Verify receipt",
      salesOrderNo: record.data.orderNo,
      deliveryRequest: "Pickup at the store",
    };
    const view = await details(record, "Customer #1");
    await expect
      .element(view.getByRole("heading", { name: "Customer order" }))
      .toBeVisible();
    await expect
      .element(view.getByText(/LINE-20260101/))
      .not.toBeInTheDocument();
    await view.getByRole("button", { name: "View delivery" }).click();
    await expect
      .element(view.getByRole("tabpanel").getByText("Pickup at the store"))
      .toBeVisible();
  });

  it("retains the original order title and linked customer on direct sales orders", async () => {
    const view = await details(sampleRecord());
    await expect
      .element(view.getByRole("heading", { name: "SO-1" }))
      .toBeVisible();
    await expect
      .element(view.getByRole("link", { name: "Sample farm" }))
      .toBeVisible();
  });
  it("shows D365 on hand per item, keeps zero and leaves unlinked lines unknown", async () => {
    erpStock = { P1: "0", P3: "7" };
    const { table, view } = await display(
      [
        line,
        {
          ...line,
          id: "2",
          partNumber: "P2",
          unit: "sets",
          orderedQty: 1.25,
        },
        { ...line, id: "3", partNumber: "P3", orderedQty: 2 },
      ],
      [dispatch],
    );
    const totals = Array.from(table.tFoot!.rows, (row) =>
      Array.from(row.cells, (cell) => cell.innerText).slice(0, 6),
    );
    expect(totals).toEqual([
      ["Total 2 items · pcs", "12", "7", "2", "0", "10"],
      ["Total 1 item · sets", "1.25", "—", "0", "0", "1.25"],
    ]);
    await expect
      .element(view.getByText(/1 line\(s\) not linked to a D365 item/))
      .toBeVisible();
  });

  it("ignores manually entered stock in favour of D365", async () => {
    erpStock = { P1: "3" };
    const { table } = await display([{ ...line, onHandQty: 99 }]);
    expect(table.tBodies[0].rows[0].cells[2].innerText).toBe("3");
  });

  it.each([
    { second: "P1", scenario: "repeated item" },
    { second: "P9", scenario: "item without D365 stock" },
  ])("does not present a stock total for $scenario", async ({ second }) => {
    erpStock = { P1: "12", P9: null };
    const { table } = await display([
      line,
      { ...line, id: "2", partNumber: second },
    ]);
    expect(table.tBodies[0].rows[0].cells[2].innerText).toBe("12");
    expect(table.tFoot!.rows[0].cells[1].innerText).toBe("20");
    expect(table.tFoot!.rows[0].cells[2].innerText).toBe("—");
  });

  it("shows the earliest actual dispatch and keeps partial shipments open", async () => {
    const { progress, table } = await display(
      [line],
      [
        dispatch,
        {
          ...dispatch,
          id: "dn-2",
          reference: "DN2",
          shippedDate: "2026-01-03",
          quantity: 3,
        },
      ],
    );
    expect(progress.querySelector('[aria-current="step"]')?.textContent).toBe(
      "Partially dispatched",
    );
    expect(
      Array.from(progress.querySelectorAll("time"), (date) => date.dateTime),
    ).toEqual(["2026-01-01", "2026-01-03"]);
    expect(table.tFoot!.rows[0].cells[5].innerText).toBe("5");
  });

  it("waits for the last receipt and does not report a full delivery for a partial one", async () => {
    const { progress, table } = await display(
      [line],
      [
        { ...dispatch, receivedDate: "2026-01-05" },
        { ...dispatch, id: "dn-2", reference: "DN2", quantity: 8 },
      ],
    );
    expect(progress.querySelector('[aria-current="step"]')?.textContent).toBe(
      "Partially received",
    );
    expect(progress.lastElementChild?.querySelector("time")).toBeNull();
    expect(table.tFoot!.rows[0].cells[4].innerText).toBe("2");
  });

  it.each([484, 740, 820])(
    "keeps the appropriate quantity labels at %ipx of available space",
    async (width) => {
      const { table, view } = await display([line], [], width);
      const firstAmount = table.tBodies[0].rows[0].cells[1];
      expect(firstAmount.innerText.includes("Ordered")).toBe(width <= 760);
      await view.getByRole("button", { name: "P1" }).click();
      await expect.element(view.getByText("D365 item")).toBeVisible();
      expect(table.scrollWidth).toBeLessThanOrEqual(width);
    },
  );
});
