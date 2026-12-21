import { describe, it, expect } from "vitest";
import { emptyQuoteRow, quotePreview } from "./SalesQuoteRows";
import { milestoneProgress, milestoneAxis } from "./SalesTimeline";

describe("Desktop quotation preview", () => {
  const valid = {
    ...emptyQuoteRow(1),
    description: "Part",
    quantity: "2.25",
    price: "5.4001",
  };
  it("skips blank rows and rounds with the quotation workflow", () => {
    const draft = quotePreview([
      valid,
      emptyQuoteRow(2),
      { ...valid, key: 3, quantity: "3", price: "25" },
    ]);
    expect(draft.active).toHaveLength(2);
    expect(draft.total).toBe(87.1502);
    expect(draft.invalid).toBe(-1);
  });
  it("distinguishes an explicit free line from a missing price or empty draft", () => {
    expect(quotePreview([emptyQuoteRow(1)]).total).toBeNull();
    expect(quotePreview([{ ...valid, price: "0" }]).total).toBe(0);
    for (const patch of [
      { price: "" },
      { quantity: "0" },
      { quantity: "-1" },
      { price: "-1" },
      { price: "Infinity" },
      { description: " " },
      { uom: "" },
    ]) {
      const draft = quotePreview([
        valid,
        emptyQuoteRow(2),
        { ...valid, key: 3, ...patch },
      ]);
      expect(draft.invalid).toBe(2);
      expect(draft.total).toBeNull();
    }
  });
});
describe("Desktop milestone evidence", () => {
  it("excludes cancelled work and shows no percentage when the plan is missing", () => {
    expect(milestoneProgress([])).toBeNull();
    expect(milestoneProgress([{ status: "cancelled" }])).toBeNull();
    expect(
      milestoneProgress([
        { status: "done" },
        { status: "in_progress" },
        { status: "cancelled" },
      ]),
    ).toBe(50);
  });
  it("keeps planned and actual dates distinct across years and omits unknown dates", () => {
    const axis = milestoneAxis(
      [
        { planned_date: "2026-12-27", actual_date: "2027-01-03" },
        { planned_date: "2027-02-10" },
        {},
      ],
      "th-TH",
    );
    expect(axis.labels).toHaveLength(3);
    expect(axis.points).toEqual([
      { plan: 0, actual: 1 },
      { plan: 2, actual: null },
      { plan: null, actual: null },
    ]);
    expect(milestoneAxis([{}], "en-GB").labels).toEqual([]);
  });
});
