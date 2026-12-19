import { describe, expect, it } from "vitest";
import type { Plan } from "../domain/fulfillment";
import type { Queue } from "./fulfillment/ForecastPanel";
import { isCustomerFollowUp, requestGroups } from "./workCenterItems";

const plan = (id: string, batch?: string): Plan => ({
  id,
  revision: 1,
  canEdit: false,
  data: {
    season: "2027",
    companyId: "c1",
    customer: "Farm " + id,
    item: "1DD0" + id,
    description: "Part " + id,
    unit: "EA",
    qty: 5,
    invoice: "",
    delivery: "",
    ...(batch ? { batch } : {}),
  } as Plan["data"],
});
const request = (
  id: string,
  forecastId: string,
  status: string,
  lines: string[] = [],
): Queue["requests"][number] => ({
  id,
  forecast_id: forecastId,
  requested_by: "admin",
  created_at: "2026-12-18",
  status,
  erp_so: null,
  erp_header: null,
  reviewed_by: null,
  reason: status === "rejected" ? "wrong date" : null,
  body: {
    qty: 3,
    unit: "EA",
    receiptDate: "2026-12-28",
    confirmation: "phone",
    delivery: "",
    account: "C001",
    site: "1",
    warehouse: "1",
    lines: lines.map((f) => ({ forecastId: f, item: "x", unit: "EA", qty: 3 })),
  },
});

describe("requestGroups", () => {
  const plans = [
    plan("a1", "B1"),
    plan("a2", "B1"),
    plan("b1", "B2"),
    plan("b2", "B2"),
    plan("c1"),
  ];
  const queue: Queue = {
    admin: true,
    manager: false,
    enabled: true,
    requests: [
      request("r1", "a1", "issued", ["a1", "a2"]),
      request("r2", "c1", "rejected"),
    ],
  };
  const groups = requestGroups(plans, queue);
  const byKey = new Map(groups.map((g) => [g.key, g]));

  it("keeps a grouped issued request as one issued group", () => {
    expect(byKey.get("B1")?.stage).toBe("issued");
    expect(byKey.get("B1")?.plans.map((p) => p.id)).toEqual(["a1", "a2"]);
  });
  it("groups an unconfirmed batch as awaiting Actual", () => {
    expect(byKey.get("B2")?.stage).toBe("confirm");
    expect(byKey.get("B2")?.plans).toHaveLength(2);
  });
  it("marks a returned request", () => {
    expect(byKey.get("c1")?.stage).toBe("returned");
    expect(groups).toHaveLength(3);
  });
  it("prefers a newer active request over an older rejection", () => {
    const q = {
      ...queue,
      requests: [request("r3", "c1", "pending"), ...queue.requests],
    };
    expect(requestGroups(plans, q).find((g) => g.key === "c1")?.stage).toBe(
      "pending",
    );
  });
});

describe("isCustomerFollowUp", () => {
  it("drops internal development items and items without a company", () => {
    expect(
      isCustomerFollowUp({ company_id: 1, description: "Call farm" }),
    ).toBe(true);
    expect(
      isCustomerFollowUp({ company_id: 1, description: "[GAP-02] Fix sync" }),
    ).toBe(false);
    expect(
      isCustomerFollowUp({ company_id: 1, title: "[AG27-A1] Audit" }),
    ).toBe(false);
    expect(
      isCustomerFollowUp({ company_id: null, description: "Call farm" }),
    ).toBe(false);
  });
});
