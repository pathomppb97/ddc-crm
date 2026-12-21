import { describe, expect, it } from "vitest";
import {
  boundToDay,
  dateRangeBounds,
  dateRangeText,
  formatThaiDate,
  formatThaiDateTime,
  freshnessText,
} from "./thaiDate";
import { readUrlFilters, writeUrlFilters } from "./useUrlFilters";

describe("Thai dates", () => {
  it("formats Bangkok days with the Buddhist year", () => {
    expect(formatThaiDate("2026-11-24")).toBe("24 พ.ย. 2569");
    // 20:30 UTC is already the next day in Bangkok
    expect(formatThaiDate("2026-11-23T20:30:00Z")).toBe("24 พ.ย. 2569");
    expect(formatThaiDate("2026-11-24", "en")).toBe("24 Nov 2026");
    expect(formatThaiDate(null)).toBe("");
    expect(formatThaiDate("not a date")).toBe("");
  });

  it("adds the Bangkok time and builds the freshness line", () => {
    const at = "2026-12-19T03:19:00Z";
    expect(formatThaiDateTime(at)).toBe("19 ธ.ค. 2569 10:19 น.");
    expect(freshnessText(at, "CRM")).toBe(
      "ข้อมูล ณ 19 ธ.ค. 2569 10:19 น. · แหล่ง CRM",
    );
    expect(freshnessText(at, "CRM", "en")).toBe(
      "Data as of 19 Dec 2026 10:19 · Source CRM",
    );
    expect(freshnessText(null, "D365")).toBe(
      "ข้อมูล ณ ยังไม่ทราบเวลา · แหล่ง D365",
    );
  });

  it("labels open and closed date ranges", () => {
    expect(dateRangeText({})).toBe("ทุกช่วงวันที่");
    expect(dateRangeText({ from: "2026-12-01", to: "2026-12-19" })).toBe(
      "1 ธ.ค. 2569 – 19 ธ.ค. 2569",
    );
    expect(dateRangeText({ from: "2026-12-01" })).toBe("ตั้งแต่ 1 ธ.ค. 2569");
    expect(dateRangeText({ to: "2026-12-19" }, "en")).toBe("Until 19 Dec 2026");
  });

  it("turns Bangkok days into filter bounds and back", () => {
    expect(
      dateRangeBounds({ from: "2026-12-01", to: "2026-12-19" }, "date"),
    ).toEqual({ gte: "2026-12-01", lte: "2026-12-19" });
    const bounds = dateRangeBounds(
      { from: "2026-12-01", to: "2026-12-19" },
      "datetime",
    );
    expect(bounds).toEqual({
      gte: "2026-11-30T17:00:00.000Z",
      lte: "2026-12-19T16:59:59.999Z",
    });
    expect(boundToDay(bounds.gte)).toBe("2026-12-01");
    expect(boundToDay(bounds.lte)).toBe("2026-12-19");
    expect(dateRangeBounds({ from: "bad" }, "date")).toEqual({});
  });
});

describe("URL filters", () => {
  it("reads only valid values and resets paging on change", () => {
    const params = new URLSearchParams(
      "q=abc&status=issued&from=2026-12-01&to=oops&p=3&tab=requests",
    );
    expect(readUrlFilters(params)).toEqual({
      q: "abc",
      status: "issued",
      range: { from: "2026-12-01", to: undefined },
    });
    const next = writeUrlFilters(params, {
      q: "  ",
      status: null,
      range: { to: "2026-12-19" },
    });
    expect(Object.fromEntries(next)).toEqual({
      tab: "requests",
      to: "2026-12-19",
    });
  });
});
