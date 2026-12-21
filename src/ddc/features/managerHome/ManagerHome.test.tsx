import { CoreAdminContext } from "ra-core";
import { afterEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-react";
import type { Plan } from "@/ddc/domain/fulfillment";
import type { RequestRow } from "../fulfillment/requests/types";
import { ManagerHome } from "./ManagerHome";
import { activePeriod, periodRange } from "./period";
import { coCheckLink } from "./useManagerQueue";

afterEach(() => vi.unstubAllGlobals());

const plan = (id: string, customer: string): Plan => ({
  id,
  revision: 1,
  canEdit: false,
  requestedBy: "seller-a",
  data: {
    season: "s",
    companyId: "c-" + id,
    customer,
    item: "IT-" + id,
    description: "d",
    unit: "EA",
    qty: 10,
    invoice: "",
    delivery: "",
  } as Plan["data"],
});
const request = (id: string, forecast: string, status: string): RequestRow => ({
  id,
  forecast_id: forecast,
  requested_by: "admin-a",
  created_at: "2026-12-20T03:00:00.000Z",
  status,
  erp_so: null,
  erp_header: null,
  reviewed_by: null,
  reason: null,
  body: {
    qty: 7,
    unit: "EA",
    receiptDate: "2026-12-28",
    confirmation: "",
    delivery: "",
    environment: "test",
    account: "C001",
    site: "",
    warehouse: "",
  },
});

function stub(manager: boolean) {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes("/forecasts"))
        return Response.json({
          plans: [plan("p1", "Pending Farm"), plan("p2", "Issued Farm")],
        });
      if (url.includes("/so-requests"))
        return Response.json({
          admin: false,
          manager,
          enabled: true,
          requests: [
            request("r1", "p1", "pending"),
            request("r2", "p2", "issued"),
          ],
        });
      return Response.json({ error: "forbidden" }, { status: 403 });
    }),
  );
}

const mount = (onRange = vi.fn()) =>
  render(
    <CoreAdminContext>
      <ManagerHome
        actor="m1"
        name="Manager"
        from="2026-01-01"
        to="2026-12-21"
        day="2026-12-21"
        onRange={onRange}
      />
    </CoreAdminContext>,
  );

describe("Manager home", () => {
  it("lists only pending co-check requests and links into the co-check flow", async () => {
    stub(true);
    const view = await mount();
    await expect.element(view.getByText("Pending Farm")).toBeVisible();
    expect(view.getByText("Issued Farm").elements()).toHaveLength(0);
    await expect
      .element(view.getByText("1 requests wait for your co-check"))
      .toBeVisible();
    await expect
      .element(view.getByRole("link", { name: "Review & approve" }))
      .toHaveAttribute("href", "#" + coCheckLink("p1"));
  });

  it("hides the co-check queue from non-managers", async () => {
    stub(false);
    const view = await mount();
    await expect.element(view.getByText("Hello Manager")).toBeVisible();
    await expect
      .poll(() => view.getByText("Waiting for co-check").elements().length)
      .toBe(0);
  });

  it("switches the dashboard period", async () => {
    stub(true);
    const onRange = vi.fn();
    const view = await mount(onRange);
    await expect
      .element(view.getByRole("button", { name: "This year" }))
      .toHaveAttribute("aria-pressed", "true");
    await view.getByRole("button", { name: "This month" }).click();
    expect(onRange).toHaveBeenCalledWith("2026-12-01", "2026-12-21");
  });

  it("computes period windows", () => {
    expect(periodRange("quarter", "2026-11-05")).toEqual({
      from: "2026-10-01",
      to: "2026-11-05",
    });
    expect(activePeriod("2026-10-01", "2026-11-05", "2026-11-05")).toBe(
      "quarter",
    );
    expect(activePeriod("2026-02-01", "2026-11-05", "2026-11-05")).toBeNull();
  });
});
