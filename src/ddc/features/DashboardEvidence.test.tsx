import { CoreAdminContext } from "ra-core";
import { afterEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-react";
import { DashboardEvidence } from "./DashboardEvidence";
import type {
  DashboardEvidenceMetric,
  DashboardEvidenceResponse,
  DashboardEvidenceSource,
} from "../domain/dashboardEvidenceTypes";

afterEach(() => vi.unstubAllGlobals());
const source = (
  key: string,
  count: number | null,
  scope: "own" | "all" = "all",
): DashboardEvidenceSource => ({ key, count, scope, updatedAt: null });
const metric = (
  key: string,
  value: number | null,
  denominator: number | null,
  source = "fulfillment",
): DashboardEvidenceMetric => ({ key, value, denominator, source });
const response = (
  sources: DashboardEvidenceSource[],
  metrics: DashboardEvidenceMetric[] = [],
): DashboardEvidenceResponse => ({
  generatedAt: "2026-12-10T03:00:00.000Z",
  businessDate: "2026-12-10",
  sources,
  metrics,
});
const screen = () =>
  render(
    <CoreAdminContext>
      <DashboardEvidence />
    </CoreAdminContext>,
  );

describe("Operational evidence on the original CRM dashboard", () => {
  it("distinguishes an empty order register from an unavailable source and inaccessible registers", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        Response.json(
          response([
            source("fulfillment", 0),
            source("products", null),
            source("companies", 4, "own"),
          ]),
        ),
      ),
    );
    const view = await screen();
    await expect
      .element(view.getByText(/No fulfillment orders have been recorded/))
      .toBeVisible();
    await expect
      .element(view.getByText(/Stock, PR, delivery and lead time are unknown/))
      .toBeVisible();
    await view.getByText(/CRM source registers ·/).click();
    await expect
      .element(view.getByText("Source unavailable", { exact: true }))
      .toBeVisible();
    await expect
      .element(view.getByText(/Registers outside your access/))
      .toBeVisible();
    await expect
      .element(
        view.getByText("Records within your account scope", { exact: true }),
      )
      .toBeVisible();
    await expect
      .element(view.getByText("0 records", { exact: true }))
      .toBeVisible();
  });

  it("shows partial coverage, a genuine zero-day mean and drilldowns with matching scope", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        Response.json(
          response(
            [source("fulfillment", 3), source("companies", 4)],
            [
              metric("stockObserved", 1, 3),
              metric("prAssessed", 2, 3),
              metric("prSubmitted", 1, 2),
              metric("openOrders", 2, 3),
              metric("ordersOverdue", 0, 0),
              metric("delivered", 1, 3),
              metric("averageLeadDays", 0, 1),
              metric("etaKnown", null, null),
            ],
          ),
        ),
      ),
    );
    const view = await screen();
    await expect
      .element(view.getByText("1 / 3 order lines · 33.3%", { exact: true }))
      .toBeVisible();
    await expect
      .element(view.getByText("0 days", { exact: true }))
      .toBeVisible();
    await expect
      .element(view.getByText("Insufficient data", { exact: true }))
      .toBeVisible();
    const gap = view.getByRole("link", {
      name: "Review records · Lines with an on-hand count",
    });
    await expect
      .element(gap)
      .toHaveAttribute("href", "#/fulfillment?status=stockMissing");
    await expect
      .element(view.getByRole("link", { name: /PRs awaiting approval/ }))
      .toHaveAttribute("href", "#/fulfillment?status=approval");
    await expect
      .element(view.getByText(/All dates within your access scope/))
      .toBeVisible();
  });

  it("links authorized orphan examples to their actual child record screens", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        Response.json(
          response(
            [
              {
                key: "document_references",
                count: 12,
                scope: "linked",
                updatedAt: null,
              },
              source("product_specifications", 6),
            ],
            [
              {
                ...metric(
                  "specificationsLinked",
                  5,
                  6,
                  "product_specifications",
                ),
                reviewIds: ["17"],
              },
              {
                ...metric(
                  "documentsLinkedToRecords",
                  11,
                  12,
                  "document_references",
                ),
                reviewIds: ["21"],
              },
            ],
          ),
        ),
      ),
    );
    const view = await screen();
    await view
      .getByText("Review customer, sales and part data coverage", {
        exact: true,
      })
      .click();
    await expect
      .element(
        view.getByRole("link", {
          name: /Specification rows linked to a part #17/,
        }),
      )
      .toHaveAttribute("href", "#/product_specifications/17/show");
    await expect
      .element(
        view.getByRole("link", {
          name: /Document references with a matching CRM record #21/,
        }),
      )
      .toHaveAttribute("href", "#/document_references/21/show");
    await view.getByText(/CRM source registers ·/).click();
    await expect
      .element(view.getByText("Readable parent records", { exact: true }))
      .toBeVisible();
    await expect
      .element(
        view.getByRole("link", { name: "Part specifications", exact: true }),
      )
      .not.toBeInTheDocument();
  });

  it("explains missing lead-time evidence and suppresses cached counts if read access is withdrawn", async () => {
    let allowed = true;
    const read = vi.fn(async (path: string, options: RequestInit) => {
      expect(path).toBe("/api/crm/dashboard-evidence");
      expect(options.credentials).toBe("same-origin");
      expect(options.method).toBe("GET");
      return allowed
        ? Response.json(
            response(
              [source("fulfillment", 2)],
              [metric("averageLeadDays", null, 0)],
            ),
          )
        : new Response(null, { status: 403 });
    });
    vi.stubGlobal("fetch", read);
    const view = await screen();
    await expect
      .element(
        view.getByText("Awaiting confirmed final receipt", { exact: true }),
      )
      .toBeVisible();
    allowed = false;
    await view.getByRole("button", { name: "Refresh operations" }).click();
    await expect
      .element(view.getByRole("alert"))
      .toHaveTextContent(
        "Your account cannot read the sources in this report.",
      );
    await expect
      .element(view.getByRole("link", { name: "Open fulfillment register" }))
      .not.toBeInTheDocument();
    expect(read).toHaveBeenCalledTimes(2);
  });
});
