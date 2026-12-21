import { describe, expect, it } from "vitest";
import type { Plan } from "../../../domain/fulfillment";
import { buildGroups } from "./groups";
import {
  ageHours,
  ageText,
  initials,
  queueKpis,
  weekStart,
} from "./queueMetrics";
import type { RequestRow } from "./types";

const t = (_th: string, en: string) => en;
const NOW = Date.parse("2026-12-23T05:00:00Z"); // Wednesday, Bangkok noon

const plan = (id: string, qty: number, createdAt: string, mine = false): Plan =>
  ({
    id,
    revision: 1,
    canEdit: mine,
    requestedBy: "sales",
    createdAt,
    data: {
      customer: "Farm " + id,
      companyId: "1",
      season: "2027",
      item: "P-" + id,
      unit: "PCS",
      qty,
      description: "",
      invoice: "",
      delivery: "",
    },
  }) as unknown as Plan;

const request = (
  forecast: string,
  status: string,
  qty: number,
  at: string,
): RequestRow =>
  ({
    id: "r-" + forecast,
    forecast_id: forecast,
    requested_by: "admin",
    created_at: at,
    reviewed_at: at,
    status,
    erp_so: status === "issued" ? "SSO1" : null,
    erp_header: null,
    reviewed_by: "manager",
    reason: status === "rejected" ? "Wrong date" : null,
    body: { qty, unit: "PCS" },
  }) as unknown as RequestRow;

describe("queueKpis", () => {
  const groups = buildGroups(
    [
      plan("a", 10, "2026-12-21T00:00:00Z"),
      plan("b", 10, "2026-12-23T04:00:00Z"),
      plan("c", 10, "2026-12-20T00:00:00Z"),
      plan("d", 100, "2026-12-20T00:00:00Z"),
      plan("e", 50, "2026-12-01T00:00:00Z"),
      plan("f", 10, "2026-12-01T00:00:00Z", true),
    ],
    [
      request("c", "rejected", 10, "2026-12-22T00:00:00Z"),
      request("d", "issued", 80, "2026-12-22T00:00:00Z"),
      request("e", "issued", 50, "2026-12-10T00:00:00Z"),
    ],
  );

  it("counts Sales Admin work, overdue items, returns and this week's SOs", () => {
    expect(queueKpis(groups, "admin", NOW)).toEqual({
      mine: 3, // a, b and returned c; f is the admin's own request
      overdue: 2, // a (52 h) and c (29 h since return)
      returned: 1,
      issuedWeek: 1, // e was issued last week
      hitRate: 80,
    });
  });

  it("reports no hit rate without issued requests this week", () => {
    expect(
      queueKpis(
        groups.filter((g) => g.stage !== "issued"),
        "manager",
        NOW,
      ).hitRate,
    ).toBeNull();
  });
});

describe("queue helpers", () => {
  it("formats waiting age", () => {
    expect(ageText(null, t)).toBe("—");
    expect(ageText(0.5, t)).toBe("30 min");
    expect(ageText(26.4, t)).toBe("26 h");
    expect(ageText(80, t)).toBe("3 d");
  });

  it("measures age from the newest request, else the forecast", () => {
    const [g] = buildGroups([plan("x", 1, "2026-12-23T03:00:00Z")], []);
    expect(ageHours(g, NOW)).toBe(2);
  });

  it("derives avatar initials", () => {
    expect(initials("Farm Gate")).toBe("FG");
    expect(initials("โรงงานน้ำตาลขอนแก่น")).toBe("รง");
    expect(initials("")).toBe("?");
  });

  it("starts the week on Monday in Bangkok", () => {
    expect(new Date(weekStart(NOW)).toISOString()).toBe(
      "2026-12-20T17:00:00.000Z",
    );
  });
});
