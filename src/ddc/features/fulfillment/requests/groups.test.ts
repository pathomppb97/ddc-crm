import { describe, expect, it } from "vitest";
import type { Plan } from "../../../domain/fulfillment";
import { actualLineError, validateActual, confirmationLines } from "./actual";
import { buildGroups, inQueue, roleOf, isMine, stageOf } from "./groups";
import type { RequestRow } from "./types";

const t = (_th: string, en: string) => en;

const plan = (
  id: string,
  qty: number,
  batch?: string,
  canEdit = false,
): Plan => ({
  id,
  revision: 1,
  canEdit,
  requestedBy: "sales",
  data: {
    ...(batch ? { batch } : {}),
    season: "2027",
    companyId: "1",
    customer: "Farm",
    item: "I-" + id,
    description: "Item " + id,
    unit: "PCS",
    qty,
    invoice: "",
    delivery: "",
  } as Plan["data"],
});

const request = (
  id: string,
  status: string,
  lines: { forecastId: string; qty: number; reason?: string }[],
  createdAt = "2026-12-18T00:00:00Z",
): RequestRow => ({
  id,
  forecast_id: lines[0].forecastId,
  requested_by: "admin",
  created_at: createdAt,
  status,
  erp_so: status === "issued" ? "SSO1" : null,
  erp_header: null,
  reviewed_by: null,
  reason: null,
  body: {
    qty: lines[0].qty,
    unit: "PCS",
    receiptDate: "2026-12-28",
    confirmation: "call",
    delivery: "",
    account: "C",
    site: "1",
    warehouse: "W",
    lines: lines.map((l) => ({ ...l, item: "I", unit: "PCS" })),
  },
});

describe("buildGroups", () => {
  it("groups forecasts by batch and keeps unbatched forecasts on their own", () => {
    const groups = buildGroups(
      [plan("a", 10, "b1"), plan("b", 5, "b1"), plan("c", 7)],
      [],
    );
    expect(groups.map((g) => [g.key, g.plans.length, g.stage])).toEqual([
      ["b1", 2, "awaiting"],
      ["c", 1, "awaiting"],
    ]);
    expect(groups[0].forecastTotal).toBe(15);
    expect(groups[0].actualTotal).toBeNull();
  });

  it("exposes the Sales requested date shared by the batch", () => {
    const dated = plan("b", 5, "b1");
    dated.data.requestedDate = "2027-01-15";
    const [batch, lone] = buildGroups(
      [plan("a", 10, "b1"), dated, plan("c", 7)],
      [],
    );
    expect(batch.requestedDate).toBe("2027-01-15");
    expect(lone.requestedDate).toBeUndefined();
  });

  it("groups by the newest request's lines and counts Actual 0 in totals", () => {
    const groups = buildGroups(
      [plan("a", 10), plan("b", 5)],
      [
        request(
          "old",
          "rejected",
          [{ forecastId: "a", qty: 3 }],
          "2026-12-01T00:00:00Z",
        ),
        request("new", "issued", [
          { forecastId: "a", qty: 8 },
          { forecastId: "b", qty: 0, reason: "changed" },
        ]),
      ],
    );
    expect(groups).toHaveLength(1);
    const [g] = groups;
    expect(g.request?.id).toBe("new");
    expect(g.stage).toBe("issued");
    expect(g.forecastTotal).toBe(15);
    expect(g.actualTotal).toBe(8);
    expect(g.lines[1]).toMatchObject({
      actual: 0,
      reason: "changed",
      so: "SSO1",
    });
  });

  it("puts batch lines left out of a request into their own open group", () => {
    const groups = buildGroups(
      [plan("a", 10, "b1"), plan("b", 5, "b1")],
      [request("r", "pending", [{ forecastId: "a", qty: 10 }])],
    );
    expect(groups.map((g) => [g.key, g.stage])).toEqual([
      ["b1", "cocheck"],
      ["b1:open", "awaiting"],
    ]);
  });
});

describe("stages and queues", () => {
  it("derives every stage from the request status", () => {
    expect(stageOf()).toBe("awaiting");
    expect(
      ["pending", "sending", "verify", "issued", "rejected"].map((s) =>
        stageOf(request("r", s, [{ forecastId: "a", qty: 1 }])),
      ),
    ).toEqual(["cocheck", "opening", "verify", "issued", "returned"]);
  });

  it("combines sales, Actual, and independent review without hiding other stages", () => {
    const open = plan("open", 5);
    const mine = plan("mine", 4, undefined, true);
    const requestRows = [
      "pending",
      "verify",
      "rejected",
      "issued",
      "pending",
    ].map((s, i) => ({
      ...request("r" + i, s, [{ forecastId: "p" + i, qty: 2 }]),
      canReview: i < 2,
    }));
    const role = roleOf({
      admin: true,
      manager: true,
      enabled: true,
      requests: requestRows,
    });
    expect(role).toBe("super");
    const groups = buildGroups(
      [mine, open, ...requestRows.map((r) => plan(r.forecast_id, 2))],
      requestRows,
    );
    expect(groups.filter((g) => inQueue(g, "mine")).map((g) => g.key)).toEqual([
      "mine",
    ]);
    expect(
      groups
        .filter((g) => inQueue(g, "awaiting"))
        .map((g) => g.key)
        .sort(),
    ).toEqual(["mine", "open", "p2"]);
    expect(
      groups
        .filter((g) => inQueue(g, "cocheck"))
        .map((g) => g.key)
        .sort(),
    ).toEqual(["p0", "p1", "p4"]);
    expect(
      groups
        .filter((g) => isMine(g, role))
        .map((g) => g.key)
        .sort(),
    ).toEqual(["open", "p0", "p1", "p2"]);
    expect(groups.filter((g) => inQueue(g, "all"))).toHaveLength(7);
  });

  it("routes groups to the role whose action is next", () => {
    const [returned] = buildGroups(
      [plan("a", 1)],
      [request("r", "rejected", [{ forecastId: "a", qty: 1 }])],
    );
    const [own] = buildGroups([plan("x", 1, undefined, true)], []);
    expect(isMine(returned, "admin")).toBe(true);
    expect(isMine(returned, "manager")).toBe(false);
    expect(isMine(own, "admin")).toBe(false);
    expect(isMine(own, "seller")).toBe(true);
  });
});

describe("Actual entries", () => {
  it("allows 0 with a reason but requires one positive line", () => {
    expect(
      validateActual(
        [
          { qty: "0", reason: "" },
          { qty: "1", reason: "" },
        ],
        t,
      ),
    ).toMatch(/reason/);
    expect(validateActual([{ qty: "0", reason: "x" }], t)).toMatch(/above 0/);
    expect(validateActual([{ qty: "", reason: "" }], t)).toMatch(/every line/);
    expect(
      validateActual(
        [
          { qty: "0", reason: "x" },
          { qty: "2", reason: "" },
        ],
        t,
      ),
    ).toBe("");
  });

  it("flags a single line inline only once it has a value", () => {
    expect(actualLineError({ qty: "", reason: "" }, t)).toBe("");
    expect(actualLineError({ qty: "0", reason: "" }, t)).toBe(
      "Actual 0 needs a reason",
    );
    expect(actualLineError({ qty: "0", reason: "No stock" }, t)).toBe("");
    expect(actualLineError({ qty: "-1", reason: "" }, t)).toBe(
      "Actual must be 0 or more",
    );
  });

  it("builds a primary line plus extra lines with reasons", () => {
    const [g] = buildGroups([plan("a", 10, "b"), plan("b", 5, "b")], []);
    expect(
      confirmationLines(g, [
        { qty: "0", reason: " changed " },
        { qty: "5", reason: "" },
      ]),
    ).toEqual({
      forecastId: "a",
      revision: 1,
      qty: 0,
      lineReason: "changed",
      extra: [{ forecastId: "b", revision: 1, qty: 5, reason: undefined }],
    });
  });
});
