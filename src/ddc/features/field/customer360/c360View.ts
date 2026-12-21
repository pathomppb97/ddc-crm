/** Pure view helpers for the Customer 360 header, aside and customer list rows. */

type AnyRecord = Record<string, any>;

/** Up to two leading characters for an avatar tile; strips ERP placeholders and company prefixes. */
export function customerInitials(name: unknown): string {
  const raw = String(name ?? "")
    .replace(/^ERP_Code_/i, "")
    .replace(
      /^(บริษัท|บจก\.?|หจก\.?|ห้างหุ้นส่วนจำกัด|โรงงาน|คุณ|นาย|นาง(?:สาว)?)\s*/u,
      "",
    )
    .trim();
  if (!raw) return "?";
  const words = raw.split(/\s+/).filter(Boolean);
  if (
    words.length > 1 &&
    words.slice(0, 2).every((w) => /^[A-Za-z0-9]/.test(w))
  ) {
    return (words[0][0] + words[1][0]).toUpperCase();
  }
  // Keep consonants/letters only so Thai vowels and tone marks never lead.
  const chars = Array.from(words[0]).filter((c) =>
    /[\u0E01-\u0E2EA-Za-z0-9]/u.test(c),
  );
  return chars.slice(0, 2).join("").toUpperCase() || "?";
}

/** "อ.X · จ.Y" location line, hiding unknown/placeholder values. */
export function customerLocation(record: AnyRecord, locale: string): string {
  const th = locale === "th";
  const city = record.city ? String(record.city) : "";
  const province =
    record.province && !/^unknown$/i.test(String(record.province))
      ? String(record.province)
      : "";
  return [
    city ? (th ? `อ.${city}` : city) : null,
    province ? (th ? `จ.${province}` : province) : null,
  ]
    .filter(Boolean)
    .join(" · ");
}

/** Display name of a sales rep row. */
export function salesName(rep: AnyRecord | undefined): string {
  if (!rep) return "";
  return [rep.first_name, rep.last_name].filter(Boolean).join(" ").trim();
}

/** Forecast vs Actual percent (0..n) for the bar; null when there is no forecast. */
export function hitPercent(hitRate: number | null | undefined): number | null {
  if (hitRate == null || !Number.isFinite(hitRate)) return null;
  return Math.round(hitRate * 100);
}

export type MainContact = {
  id: string;
  name: string;
  role: string;
  phone: string;
};

/** Primary contacts first, then the rest; only the first `limit`. */
export function mainContacts(contacts: AnyRecord[], limit = 3): MainContact[] {
  return [...contacts]
    .sort(
      (a, b) => Number(Boolean(b.is_primary)) - Number(Boolean(a.is_primary)),
    )
    .slice(0, limit)
    .map((ct) => ({
      id: String(ct.id),
      name: [ct.first_name, ct.last_name].filter(Boolean).join(" "),
      role: ct.title ? String(ct.title) : "",
      phone: String(ct.phone_jsonb?.[0]?.number ?? ""),
    }));
}

/** First reachable phone: the company's own, else a primary/first contact's. */
export function customerPhone(
  record: AnyRecord,
  contacts: AnyRecord[],
): string {
  const own =
    record.phone_number ?? record.phone ?? record.phone_jsonb?.[0]?.number;
  if (own) return String(own);
  return mainContacts(contacts, 10).find((c) => c.phone)?.phone ?? "";
}

export type FleetSummary = {
  /** One-line "Brand Model × n · ..." text. */
  text: string;
  source: "survey" | "excel";
  /** Survey date (ISO) or Excel source row id. */
  ref: string | null;
};

/**
 * Field-survey capacity profile wins over imported Excel fleet rows;
 * returns null when neither has data. Never merges the two sources.
 */
export function fleetSummary(
  latestCapacity: AnyRecord | undefined,
  excelFleets: AnyRecord[],
): FleetSummary | null {
  const breakdown = Array.isArray(latestCapacity?.fleet_breakdown)
    ? (latestCapacity!.fleet_breakdown as AnyRecord[])
    : [];
  const survey = breakdown
    .filter((f) => Number(f.count) > 0 && (f.brand || f.model))
    .map((f) => `${[f.brand, f.model].filter(Boolean).join(" ")} × ${f.count}`);
  if (survey.length)
    return {
      text: survey.join(" · "),
      source: "survey",
      ref: latestCapacity?.updated_at ?? latestCapacity?.created_at ?? null,
    };
  const excel = excelFleets
    .map((f) =>
      [f.brands_raw, f.quantities_raw]
        .filter((v) => typeof v === "string" && v.trim())
        .map((v) => String(v).replace(/\n/g, " / "))
        .join(" × "),
    )
    .filter(Boolean);
  if (excel.length)
    return {
      text: excel.join(" · "),
      source: "excel",
      ref:
        excelFleets[0]?.source_id != null
          ? String(excelFleets[0].source_id)
          : null,
    };
  return null;
}
