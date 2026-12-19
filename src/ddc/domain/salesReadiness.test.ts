import { it, expect } from "vitest";
import {
  demandGroups,
  possibleDuplicates,
  qualityRows,
} from "./salesReadiness";
import { validQualification } from "./salesPaths";
const rows = (...ids: number[]) =>
  ids.map((company_id, i) => ({ id: i + 1, company_id }));
it("splits demand once per company and prioritizes seasonal evidence", () => {
  const a = demandGroups(rows(1, 2, 1, 3, 4), rows(1, 3), rows(3), ["3", "4"]);
  expect(a.map((r) => r.segment)).toEqual([
    "both",
    "sample",
    "demand",
    "ordered",
  ]);
  expect(demandGroups(rows(2), [], [], undefined)[0].segment).toBe("unknown");
});
it("counts owner and contact coverage independently and excludes closed tasks", () => {
  const data = qualityRows(
    [
      { id: 1, sales_id: 2 },
      { id: 2, sales_id: 3 },
    ],
    [
      { id: 3, status: "done" },
      { id: 4, status: "in_progress", sales_id: 2, due_date: "2027-02-31" },
    ],
    [
      { id: 2, disabled: false },
      { id: 3, disabled: true },
    ],
    rows(1, 1),
  );
  expect(data.checks).toBe(6);
  expect(data.passed).toBe(3);
  expect(data.noDate.map((r) => r.id)).toEqual([4]);
  expect(qualityRows([], [], [], undefined).missingContacts).toBeUndefined();
});
it("shows duplicate pairs once without changing the companies", () => {
  const companies = [
    { id: 1, name: "Alpha Parts Co Ltd" },
    { id: 2, name: "Alpha Parts" },
  ];
  expect(possibleDuplicates(companies)).toHaveLength(1);
  expect(companies).toHaveLength(2);
});
it("only qualifies a complete sales path", () => {
  const q = {
    coordinator: "buyer",
    need: "replacement",
    specification: "A",
    timing: "Q1",
  };
  for (const route of ["trial", "repeat", "development"])
    expect(validQualification({ ...q, route })).toBe(true);
  expect(validQualification({ ...q, route: "trial", timing: " " })).toBe(false);
  expect(validQualification({ ...q, route: "other" })).toBe(false);
});
