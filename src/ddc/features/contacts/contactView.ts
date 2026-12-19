/**
 * Presentation helpers for the DDC contact list/show. Pure functions so the
 * phone/LINE/e-mail rules are testable without rendering.
 */
import type { Translate } from "../fulfillment/presentation";

export interface ContactPhone {
  number?: string | null;
  type?: string | null;
}

export interface ContactEmail {
  email?: string | null;
  type?: string | null;
}

export interface ContactLike {
  first_name?: string | null;
  last_name?: string | null;
  nickname?: string | null;
  title?: string | null;
  department?: string | null;
  is_primary?: boolean | null;
  line_id?: string | null;
  phone_jsonb?: ContactPhone[] | null;
  email_jsonb?: ContactEmail[] | null;
}

export interface ContactChannel {
  label: string;
  href: string;
  kind: string;
}

/** "First Last (nickname)"; empty string when the contact has no name. */
export function contactName(contact: ContactLike): string {
  const name = [contact.first_name, contact.last_name]
    .map((part) => String(part ?? "").trim())
    .filter(Boolean)
    .join(" ");
  const nickname = String(contact.nickname ?? "").trim();
  if (!nickname) return name;
  return name ? `${name} (${nickname})` : nickname;
}

/** Job title and department on one line, e.g. "ผู้จัดการ · จัดซื้อ". */
export function contactRole(contact: ContactLike): string {
  return [contact.title, contact.department]
    .map((part) => String(part ?? "").trim())
    .filter(Boolean)
    .join(" · ");
}

/**
 * Builds a dialable tel: link. Keeps a leading "+" and digits only; returns
 * null for values that cannot be a phone number (fewer than 6 digits).
 */
export function telHref(number: unknown): string | null {
  // An extension ("ต่อ 12", "ext. 12", "#12") is not part of the dialled number.
  const raw = String(number ?? "")
    .split(/ต่อ|\bext\.?|#/i)[0]
    .trim();
  if (!raw) return null;
  const digits = raw.replace(/\D/g, "");
  if (digits.length < 6 || digits.length > 15) return null;
  return `tel:${raw.startsWith("+") ? "+" : ""}${digits}`;
}

/** LINE add-friend link. Official accounts start with "@". */
export function lineHref(id: unknown): string | null {
  const raw = String(id ?? "").trim();
  if (!raw || /\s/.test(raw) || raw.length > 40) return null;
  return raw.startsWith("@")
    ? `https://line.me/R/ti/p/${encodeURIComponent(raw)}`
    : `https://line.me/R/ti/p/~${encodeURIComponent(raw)}`;
}

const PHONE_TYPES: Record<string, [string, string]> = {
  work: ["ที่ทำงาน", "Work"],
  home: ["บ้าน", "Home"],
  mobile: ["มือถือ", "Mobile"],
  other: ["อื่น ๆ", "Other"],
};

export function channelType(type: unknown, t: Translate): string {
  const key = String(type ?? "")
    .trim()
    .toLowerCase();
  const known = PHONE_TYPES[key];
  if (known) return t(known[0], known[1]);
  return key ? String(type) : t("โทรศัพท์", "Phone");
}

/**
 * Splits one phone entry that holds several numbers, as imported Thai data
 * often does ("081-234-5678 / 089-765-4321", "…, …", "… หรือ …").
 */
export function splitPhoneNumbers(value: unknown): string[] {
  return String(value ?? "")
    .split(/[/,;\n]|หรือ/)
    .map((part) => part.trim())
    .filter(Boolean);
}

/** Phone numbers that can be dialled, with Thai type labels. */
export function contactPhones(
  contact: ContactLike,
  t: Translate,
): ContactChannel[] {
  const seen = new Set<string>();
  return (Array.isArray(contact.phone_jsonb) ? contact.phone_jsonb : [])
    .flatMap((phone) =>
      splitPhoneNumbers(phone?.number).map((number) => {
        const href = telHref(number);
        if (!href || seen.has(href)) return null;
        seen.add(href);
        return { label: number, href, kind: channelType(phone?.type, t) };
      }),
    )
    .filter((phone): phone is ContactChannel => phone !== null);
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function contactEmails(
  contact: ContactLike,
  t: Translate,
): ContactChannel[] {
  return (Array.isArray(contact.email_jsonb) ? contact.email_jsonb : [])
    .map((item) => {
      const email = String(item?.email ?? "").trim();
      return EMAIL.test(email)
        ? {
            label: email,
            href: `mailto:${email}`,
            kind: channelType(item.type, t),
          }
        : null;
    })
    .filter((item): item is ContactChannel => item !== null);
}
