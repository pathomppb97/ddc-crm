import { describe, expect, it } from "vitest";
import { isCustomerFollowUp as sharedFilter } from "../workCenterItems";
import {
  COVERAGE_LIMIT,
  isCustomerFollowUp,
  weekBounds,
  followUpBuckets,
  parseView,
  rankCoverage,
  soRequestPath,
  thaiDate,
} from "./visitsLogic";

describe("visitsLogic", () => {
  it("falls back to the default view for unknown values", () => {
    expect(parseView("timeline", "calendar")).toBe("timeline");
    expect(parseView("bogus", "list")).toBe("list");
    expect(parseView(null, "calendar")).toBe("calendar");
  });

  it("builds the SO request deep link for a company", () => {
    expect(soRequestPath(42)).toBe(
      "/fulfillment?tab=requests&new=1&company=42",
    );
  });

  it("buckets follow-ups and excludes internal dev items", () => {
    // Wednesday 2026-12-16; week is Mon 14 .. Sun 20
    const today = "2026-12-16";
    const items = [
      {
        id: 1,
        company_id: 5,
        description: "Call back",
        due_date: "2026-12-10",
        sales_id: 7,
        status: "open",
      },
      {
        id: 2,
        company_id: 5,
        description: "Send price",
        due_date: "2026-12-18",
        sales_id: 8,
        status: "open",
      },
      {
        id: 3,
        company_id: 5,
        description: "[GAP-12] fix",
        due_date: "2026-12-01",
        sales_id: 7,
      },
      {
        id: 4,
        company_id: null,
        description: "no company",
        due_date: "2026-12-01",
        sales_id: 7,
      },
      {
        id: 5,
        company_id: 5,
        description: "[AG3] task",
        due_date: "2026-12-17",
        sales_id: 7,
      },
      {
        id: 6,
        company_id: 5,
        description: "Done",
        due_date: "2026-12-01",
        sales_id: 7,
        status: "done",
      },
    ];
    const b = followUpBuckets(items, 7, today);
    expect(b.mine.map((i) => i.id)).toEqual([1]);
    expect(b.overdue.map((i) => i.id)).toEqual([1]);
    expect(b.week.map((i) => i.id)).toEqual([2]);
  });

  it("limits coverage to the top 20 ranked companies unless all", () => {
    const list = Array.from({ length: 30 }, (_, i) => ({
      id: i,
      name: `C${String(i).padStart(2, "0")}`,
      nb_deals: i === 29 ? 3 : 0,
      size: i === 5 ? 500 : 1,
    }));
    const top = rankCoverage(list, false);
    expect(top).toHaveLength(COVERAGE_LIMIT);
    expect(top[0].id).toBe(29);
    expect(top[1].id).toBe(5);
    expect(top[2].name).toBe("C00");
    expect(rankCoverage(list, true)).toHaveLength(30);
  });

  it("reuses the Work Center follow-up filter instead of a copy", () => {
    expect(isCustomerFollowUp).toBe(sharedFilter);
  });

  it("computes Monday..Sunday week bounds on Bangkok day strings", () => {
    expect(weekBounds("2026-12-16")).toEqual({
      start: "2026-12-14",
      end: "2026-12-20",
    });
    expect(weekBounds("2026-12-20")).toEqual({
      start: "2026-12-14",
      end: "2026-12-20",
    });
    expect(weekBounds("2026-12-14").start).toBe("2026-12-14");
  });

  it("formats Thai dates with the Buddhist year", () => {
    expect(thaiDate("2026-11-24")).toBe("24 พ.ย. 2569");
    expect(thaiDate(null)).toBe("");
    // 2026-12-31 20:00 UTC is already 1 Jan 2027 in Bangkok.
    expect(thaiDate("2026-12-31T20:00:00Z")).toBe("1 ม.ค. 2570");
  });
});
