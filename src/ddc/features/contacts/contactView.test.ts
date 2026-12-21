import { describe, expect, it } from "vitest";
import {
  contactEmails,
  contactName,
  contactPhones,
  contactRole,
  lineHref,
  telHref,
} from "./contactView";

const th = (thai: string) => thai;

describe("DDC contact view helpers", () => {
  it("joins names and appends the nickname", () => {
    expect(contactName({ first_name: "สมชาย", last_name: "ใจดี" })).toBe(
      "สมชาย ใจดี",
    );
    expect(
      contactName({ first_name: " สมชาย ", last_name: "", nickname: "ชาย" }),
    ).toBe("สมชาย (ชาย)");
    expect(contactName({ nickname: "ต้น" })).toBe("ต้น");
    expect(contactName({})).toBe("");
  });

  it("shows title and department together", () => {
    expect(contactRole({ title: "ผู้จัดการ", department: "จัดซื้อ" })).toBe(
      "ผู้จัดการ · จัดซื้อ",
    );
    expect(contactRole({ title: null, department: " " })).toBe("");
  });

  it("builds dialable tel: links and rejects non-numbers", () => {
    expect(telHref("+66 2 000 2001")).toBe("tel:+6620002001");
    expect(telHref("081-234-5678")).toBe("tel:0812345678");
    expect(telHref("(02) 123 4567 ต่อ")).toBe("tel:021234567");
    expect(telHref("123")).toBeNull();
    expect(telHref("")).toBeNull();
    expect(telHref(null)).toBeNull();
  });

  it("lists phones with Thai type labels and skips invalid rows", () => {
    expect(
      contactPhones(
        {
          phone_jsonb: [
            { number: "081 234 5678", type: "Work" },
            { number: "n/a", type: "Home" },
            { number: "02-000-0000", type: "Mobile" },
          ],
        },
        th,
      ),
    ).toEqual([
      { label: "081 234 5678", href: "tel:0812345678", kind: "ที่ทำงาน" },
      { label: "02-000-0000", href: "tel:020000000", kind: "มือถือ" },
    ]);
    expect(contactPhones({ phone_jsonb: null }, th)).toEqual([]);
  });

  it("splits several numbers in one entry and drops extensions", () => {
    expect(telHref("02-123-4567 ต่อ 12")).toBe("tel:021234567");
    expect(telHref("02 123 4567 ext. 9")).toBe("tel:021234567");
    expect(
      contactPhones(
        {
          phone_jsonb: [
            { number: "081-234-5678 / 089-765-4321", type: "Mobile" },
            { number: "081-234-5678, 02-000-0000 หรือ 02-111-1111" },
          ],
        },
        th,
      ).map((phone) => phone.href),
    ).toEqual([
      "tel:0812345678",
      "tel:0897654321",
      "tel:020000000",
      "tel:021111111",
    ]);
  });

  it("keeps only valid e-mail addresses as mailto links", () => {
    expect(
      contactEmails(
        {
          email_jsonb: [
            { email: "buyer@x.test", type: "Work" },
            { email: "x" },
          ],
        },
        th,
      ),
    ).toEqual([
      { label: "buyer@x.test", href: "mailto:buyer@x.test", kind: "ที่ทำงาน" },
    ]);
  });

  it("links LINE ids and official accounts", () => {
    expect(lineHref("somchai01")).toBe("https://line.me/R/ti/p/~somchai01");
    expect(lineHref("@ddcagri")).toBe("https://line.me/R/ti/p/%40ddcagri");
    expect(lineHref("has space")).toBeNull();
    expect(lineHref("")).toBeNull();
  });
});
