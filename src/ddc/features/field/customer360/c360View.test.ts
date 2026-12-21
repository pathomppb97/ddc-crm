import { describe, expect, it } from "vitest";
import {
  customerInitials,
  customerLocation,
  customerPhone,
  fleetSummary,
  hitPercent,
  mainContacts,
  salesName,
} from "./c360View";

describe("customerInitials", () => {
  it("uses two letters of a Latin name and skips company prefixes", () => {
    expect(customerInitials("Mitr Phol Sugar")).toBe("MP");
    expect(customerInitials("ERP_Code_ab12")).toBe("AB");
    expect(customerInitials("")).toBe("?");
    expect(customerInitials("SPK สยามพัฒนา")).toBe("SP");
    expect(customerInitials("คุณ วิโรจน์ วิเวก")).toBe("วร");
  });
  it("drops Thai combining marks and the company prefix", () => {
    expect(customerInitials("บริษัท น้ำตาลขอนแก่น")).toBe("นต");
  });
});

describe("customerLocation", () => {
  it("formats district and province and hides unknown", () => {
    expect(
      customerLocation({ city: "บ้านไผ่", province: "ขอนแก่น" }, "th"),
    ).toBe("อ.บ้านไผ่ · จ.ขอนแก่น");
    expect(customerLocation({ province: "unknown" }, "th")).toBe("");
  });
});

describe("contacts and phone", () => {
  const contacts = [
    { id: 1, first_name: "A", phone_jsonb: [] },
    {
      id: 2,
      first_name: "B",
      title: "Buyer",
      is_primary: true,
      phone_jsonb: [{ number: "081" }],
    },
  ];
  it("lists primary contacts first", () => {
    expect(mainContacts(contacts)[0]).toEqual({
      id: "2",
      name: "B",
      role: "Buyer",
      phone: "081",
    });
  });
  it("prefers the company phone, else a contact phone", () => {
    expect(customerPhone({ phone_number: "02" }, contacts)).toBe("02");
    expect(customerPhone({}, contacts)).toBe("081");
    expect(customerPhone({}, [])).toBe("");
  });
  it("names a sales rep", () => {
    expect(salesName({ first_name: "สมชาย", last_name: "ใจดี" })).toBe(
      "สมชาย ใจดี",
    );
    expect(salesName(undefined)).toBe("");
  });
});

describe("hitPercent", () => {
  it("rounds the hit rate and keeps null when no forecast", () => {
    expect(hitPercent(0.8387)).toBe(84);
    expect(hitPercent(null)).toBeNull();
  });
});

describe("fleetSummary", () => {
  it("prefers the field survey and never merges Excel rows", () => {
    const out = fleetSummary(
      {
        fleet_breakdown: [{ brand: "CASE", model: "A8000", count: 6 }],
        updated_at: "2026-11-01",
      },
      [{ brands_raw: "JD", quantities_raw: "2" }],
    );
    expect(out).toEqual({
      text: "CASE A8000 × 6",
      source: "survey",
      ref: "2026-11-01",
    });
  });
  it("falls back to Excel with its source id, or null", () => {
    expect(
      fleetSummary(undefined, [
        { brands_raw: "JD", quantities_raw: "2", source_id: 7 },
      ]),
    ).toEqual({
      text: "JD × 2",
      source: "excel",
      ref: "7",
    });
    expect(fleetSummary(undefined, [])).toBeNull();
  });
});
