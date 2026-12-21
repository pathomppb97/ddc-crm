import { describe, expect, it } from "vitest";
import type { RequestGroup } from "../../fulfillment/requests/groups";
import {
  availableTabs,
  companyGroups,
  purchaseHistory,
  requirementRequestLink,
  sampleStatus,
  sampleTimeline,
  tabFromParams,
} from "./c360Model";

describe("Customer 360 tabs", () => {
  it("hides order tabs without fulfillment access", () => {
    expect(availableTabs(false)).not.toContain("requests");
    expect(availableTabs(false)).not.toContain("purchases");
    expect(availableTabs(true)[0]).toBe("requests");
  });

  it("reads the tab from the URL and falls back to the first tab", () => {
    const tabs = availableTabs(false);
    expect(tabFromParams(new URLSearchParams("c360=samples"), tabs)).toBe(
      "samples",
    );
    expect(tabFromParams(new URLSearchParams("c360=requests"), tabs)).toBe(
      "timeline",
    );
  });
});

describe("companyGroups", () => {
  const group = (key: string, companyId: string, at: string) =>
    ({
      key,
      companyId,
      plans: [{ createdAt: at }],
    }) as unknown as RequestGroup;

  it("keeps only this company's groups, newest first", () => {
    const out = companyGroups(
      [
        group("a", "1", "2026-01-01"),
        group("b", "2", "2026-03-01"),
        group("c", "1", "2026-02-01"),
      ],
      1,
    );
    expect(out.map((g) => g.key)).toEqual(["c", "a"]);
  });
});

describe("requirementRequestLink", () => {
  it("prefills company and item for the new request form", () => {
    expect(requirementRequestLink(42, { specification_raw: " AB-12 " })).toBe(
      "/fulfillment?tab=requests&new=1&company=42&item=AB-12",
    );
    expect(requirementRequestLink(42, {})).toBe(
      "/fulfillment?tab=requests&new=1&company=42",
    );
  });
});

describe("samples", () => {
  it("derives a result badge from the recorded dates", () => {
    expect(sampleStatus({ testing_date_raw: "1/2/69" }).tone).toBe("success");
    expect(sampleStatus({ sample_date_raw: "1/2/69" }).tone).toBe("progress");
    expect(sampleStatus({}).tone).toBe("neutral");
  });

  it("orders the timeline newest first with undated rows last", () => {
    const out = sampleTimeline([
      { id: 1 },
      { id: 2, sample_date_raw: "2025-01" },
      { id: 3, testing_date_raw: "2026-01" },
    ]);
    expect(out.map((s) => s.id)).toEqual([3, 2, 1]);
  });
});

describe("purchaseHistory", () => {
  const order = (so: string, account: string, created_at: string) => ({
    so,
    account,
    status: "Open",
    created_at,
  });

  it("lists only D365 orders of the account and never sums Excel rows", () => {
    const out = purchaseHistory(
      [
        order("SO1", "C001", "2026-01-01"),
        order("SO2", "C002", "2026-02-01"),
        order("SO3", "c001", "2026-03-01"),
      ],
      "C001",
      [{ id: 9, quantity_raw: "500" }],
    );
    expect(out.d365.map((o) => o.so)).toEqual(["SO3", "SO1"]);
    expect(out.d365Count).toBe(2);
    expect(out.excel).toHaveLength(1);
  });

  it("shows no D365 orders without a linked account", () => {
    expect(purchaseHistory([order("SO1", "", "x")], null, []).d365).toEqual([]);
  });
});
