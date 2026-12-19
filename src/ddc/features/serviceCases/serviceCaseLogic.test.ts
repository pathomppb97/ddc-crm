import { describe, expect, it } from "vitest";
import {
  bangkokDay,
  caseSoNumber,
  countByTab,
  isOverdue,
  isValidSoNumber,
  normalizeSoNumber,
  reportIssueLink,
  tabForFilter,
} from "./serviceCaseLogic";

const prefillOf = (link: string) => {
  const [path, query] = link.split("?");
  const source = new URLSearchParams(query).get("source");
  return { path, source: JSON.parse(source ?? "null") };
};

describe("service case status tabs", () => {
  it("maps list filters back to their tab", () => {
    expect(tabForFilter(undefined)).toBe("all");
    expect(tabForFilter("open")).toBe("open");
    expect(tabForFilter(["corrective_action", "investigating"])).toBe(
      "working",
    );
    expect(tabForFilter(["closed", "cancelled"])).toBe("done");
    expect(tabForFilter("closed")).toBe("all");
  });

  it("counts each case once in its tab and once in all", () => {
    expect(
      countByTab([
        { status: "open" },
        { status: "investigating" },
        { status: "corrective_action" },
        { status: "awaiting_customer" },
        { status: "cancelled" },
        { status: "unknown" },
      ]),
    ).toEqual({ all: 6, open: 1, working: 2, waiting: 1, done: 1 });
  });

  it("flags open cases past their due date only", () => {
    expect(
      isOverdue({ status: "open", due_date: "2026-12-18" }, "2026-12-19"),
    ).toBe(true);
    expect(
      isOverdue({ status: "open", due_date: "2026-12-19" }, "2026-12-19"),
    ).toBe(false);
    expect(
      isOverdue({ status: "closed", due_date: "2026-01-01" }, "2026-12-19"),
    ).toBe(false);
    expect(isOverdue({ status: "open", due_date: null }, "2026-12-19")).toBe(
      false,
    );
  });

  it("uses the Bangkok calendar day", () => {
    expect(bangkokDay(new Date("2026-12-18T18:30:00Z"))).toBe("2026-12-19");
  });
});

describe("SO link on a service case", () => {
  it("normalizes and validates SO numbers", () => {
    expect(normalizeSoNumber(" sso 269 0045 ")).toBe("SSO2690045");
    expect(normalizeSoNumber("   ")).toBeNull();
    expect(isValidSoNumber("SSO2690045")).toBe(true);
    expect(isValidSoNumber("")).toBe(true);
    expect(isValidSoNumber("SO#1")).toBe(false);
  });

  it("reads the SO from the JSON extra field", () => {
    expect(caseSoNumber({ custom_fields: { so_number: "sso2690045" } })).toBe(
      "SSO2690045",
    );
    expect(caseSoNumber({ custom_fields: null })).toBeNull();
    expect(caseSoNumber({ custom_fields: { so_number: "bad#" } })).toBeNull();
  });

  it("prefills the creation form with SO, customer and today", () => {
    const { path, source } = prefillOf(
      reportIssueLink({
        so: "sso2690045",
        companyId: "12",
        subject: "ปัญหา SO",
        today: "2026-12-19",
      }),
    );
    expect(path).toBe("/service_cases/create");
    expect(source).toEqual({
      received_date: "2026-12-19",
      status: "open",
      custom_fields: { so_number: "SSO2690045" },
      company_id: 12,
      subject: "ปัญหา SO",
    });
  });

  it("omits an unknown customer instead of sending an empty id", () => {
    const { source } = prefillOf(
      reportIssueLink({ so: "SSO1", companyId: null, today: "2026-12-19" }),
    );
    expect(source).not.toHaveProperty("company_id");
    expect(source.custom_fields).toEqual({ so_number: "SSO1" });
  });
});
