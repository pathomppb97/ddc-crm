import { monthlyOutlook } from "./followUp";
import { it, expect } from "vitest";
import { bangkokToday } from "./bangkokDay";
import {
  taskKind,
  overdueTasks,
  validDecision,
  reviewState,
  commercialStats,
} from "./followUp";
it("uses the same Bangkok overdue set at 00:01 and 07:01", () => {
  const base = { sales_id: 1, status: "open", due_date: "2026-12-14" };
  const rows = [
    { id: 1, ...base },
    { id: 2, ...base, status: "in_progress" },
    { id: 3, ...base, status: "done" },
    { id: 4, ...base, sales_id: 2 },
    { id: 5, ...base, due_date: "2026-12-15" },
    { id: 6, ...base, due_date: "" },
    { id: 7, ...base, due_date: "2026-12-16" },
  ];
  for (const clock of ["00:01", "07:01"])
    expect(
      overdueTasks(
        rows,
        1,
        bangkokToday(new Date("2026-12-15T" + clock + ":00+07:00")),
      ).map((r) => r.id),
    ).toEqual([1, 2]);
});
it("separates plans even when linked to a real company", () => {
  expect(
    taskKind({ id: 1, company_id: 12, description: "[AG27-C5] task" }),
  ).toBe("plan");
  expect(taskKind({ id: 2, description: "update" })).toBe("internal");
  expect(taskKind({ id: 3, company_id: 12 })).toBe("customer");
});
it("requires a reason on closure and a valid review date on pause", () => {
  expect(validDecision("pause", "2026-02-30", "review", "2026-02-01")).toBe(
    false,
  );
  expect(validDecision("pause", "2026-02-03", "review", "2026-02-04")).toBe(
    false,
  );
  expect(validDecision("close", null, " ")).toBe(false);
  expect(validDecision("close", null, "no further action")).toBe(true);
});
it("archives only reviewed imports and never infers trial results", async () => {
  const { default: data } = await import("../data/customerList.json");
  const rows = data.tables.customer_samples;
  const state = reviewState(rows, []);
  expect(state.archived.size).toBe(39);
  expect(state.tested).toBe(0);
  expect(state.verified).toBe(0);
  expect(state.bySample.size).toBe(0);
  expect(
    reviewState(
      [
        { ...rows[0], sample_date_raw: "Dec/01/26" },
        { ...rows[1], company_id: 999 },
      ],
      [],
    ).archived.size,
  ).toBe(0);
});
it("uses the last evidenced result per sample without guessing from customer matches", () => {
  const samples = [
    { id: 1, company_id: 1 },
    { id: 2, company_id: 2 },
  ];
  const trial_review = {
    sampleId: "1",
    status: "passed",
    lot: "lot",
    spec: "part",
    reviewer: "QA",
    evidence: "TR-1",
  };
  const a = {
    id: 3,
    company_id: 1,
    status: "completed",
    trial_review,
    start_at: "2026-01-01",
  };
  expect(reviewState(samples, [{ ...a, company_id: 2 }]).tested).toBe(0);
  expect(reviewState(samples, [a])).toMatchObject({
    tested: 1,
    verified: 1,
    unknown: 1,
  });
  expect(
    reviewState(samples, [
      { ...a, trial_review: { ...trial_review, evidence: "" } },
    ]).verified,
  ).toBe(0);
  expect(
    reviewState(samples, [
      a,
      {
        ...a,
        start_at: "2026-02-01",
        trial_review: { ...trial_review, status: "testing" },
      },
    ]).verified,
  ).toBe(0);
});
it("counts a quote family once and measures the first send including superseded issues", () => {
  const rfqs = [1, 2, 3].map((id) => ({
    id,
    received_date: "2026-01-01",
  }));
  const quotes = [
    {
      id: 1,
      quotation_no: "A",
      revision: 0,
      rfq_id: 1,
      status: "superseded",
      sent_at: "2026-01-01T02:00:00Z",
    },
    {
      id: 2,
      quotation_no: "A",
      revision: 1,
      rfq_id: 1,
      status: "accepted",
      sent_at: "2026-01-02T01:00:00Z",
    },
    {
      id: 3,
      quotation_no: "B",
      rfq_id: 2,
      status: "declined",
      sent_at: "2026-01-01T17:00:00Z",
    },
  ];
  expect(
    commercialStats(rfqs, quotes, Date.parse("2026-01-02T04:00:00Z")),
  ).toEqual({
    median: 0.5,
    pending: [{ id: 3, age: 1 }],
    accepted: 1,
    decided: 2,
  });
  expect(commercialStats([], []).median).toBeNull();
});
it("separates month, currency and owner and excludes unpriced or closed opportunities", () => {
  const deal = {
    id: 1,
    stage: "new",
    company_id: 23,
    pipeline_id: 1,
    sales_id: 4,
    amount: 200,
    currency: "THB",
    expected_closing_date: "2027-01-11",
  };
  const result = monthlyOutlook(
    [
      deal,
      { ...deal, id: 2, amount: null },
      { ...deal, id: 3, currency: "USD" },
      { ...deal, id: 4, stage: "lost" },
      { ...deal, id: 5, expected_closing_date: "2027-02-01" },
      { ...deal, id: 6, sales_id: 7 },
    ],
    [
      {
        id: 9,
        pipeline_id: 1,
        code: "new",
        stage_type: "open",
        probability: 25,
      },
    ],
    [
      { id: 4, disabled: false },
      { id: 7, disabled: false },
    ],
  );
  expect(result.groups).toHaveLength(4);
  expect(result.groups[0].weighted).toBe(50);
  expect(result.incomplete.map((d) => d.id)).toEqual([2]);
});
