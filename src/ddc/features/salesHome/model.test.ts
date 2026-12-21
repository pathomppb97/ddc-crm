import { describe, expect, it } from "vitest";
import type { Plan } from "../../domain/fulfillment";
import type { RequestGroup } from "../workCenterItems";
import { buildSalesHome, requestSteps } from "./model";

const plan = (id: string, customer: string): Plan =>
  ({
    id,
    revision: 1,
    canEdit: false,
    data: { customer, description: "Part " + id, qty: 1, unit: "EA" },
  }) as unknown as Plan;
const group = (
  key: string,
  stage: RequestGroup["stage"],
  request?: Partial<NonNullable<RequestGroup["request"]>>,
): RequestGroup => ({
  key,
  stage,
  plans: [plan(key, "Farm " + key)],
  request: request as RequestGroup["request"],
});

describe("sales home model", () => {
  it("maps stages to the four-step progress bar", () => {
    expect(requestSteps("confirm")).toEqual([
      "done",
      "current",
      "todo",
      "todo",
    ]);
    expect(requestSteps("pending")).toEqual([
      "done",
      "done",
      "current",
      "todo",
    ]);
    expect(requestSteps("verify")).toEqual(["done", "done", "done", "current"]);
    expect(requestSteps("issued")).toEqual(["done", "done", "done", "done"]);
  });

  it("lists returned requests with the manager reason, due tasks and monthly issued count", () => {
    const data = buildSalesHome(
      [
        group("a", "issued", {
          created_at: "2026-11-30",
          reviewed_at: "2026-12-02",
          erp_so: "SO1",
        }),
        group("b", "returned", {
          created_at: "2026-12-10",
          reason: "wrong price",
        }),
        group("c", "issued", {
          created_at: "2026-11-01",
          reviewed_at: "2026-11-03",
        }),
        group("d", "confirm"),
      ],
      [
        { id: 1, company_id: 7, description: "Visit", due_date: "2026-12-21" },
        { id: 2, company_id: 8, description: "Late", due_date: "2026-12-19" },
        { id: 3, company_id: 9, description: "Later", due_date: "2026-12-30" },
        { id: 4, company_id: 9, description: "No date", due_date: null },
      ],
      "2026-12-21",
      (id) => "C" + String(id),
    );
    expect(data.returned.map((r) => [r.key, r.reason])).toEqual([
      ["b", "wrong price"],
    ]);
    expect(data.todayTasks.map((t) => t.id)).toEqual(["2", "1"]);
    expect(data.todayTasks[0]).toMatchObject({ companyId: "8", title: "C8" });
    expect(data.issuedThisMonth).toBe(1);
    expect(
      data.requests
        .map((r) => r.key)
        .slice(-2)
        .sort(),
    ).toEqual(["a", "c"]);
  });
});
