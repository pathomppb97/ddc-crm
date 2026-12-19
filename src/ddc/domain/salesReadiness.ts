import { findDuplicateCandidates } from "./duplicates";
import { isOpen, validDay, type Row } from "./followUp";

export function demandGroups(
  requirements: Row[],
  samples: Row[],
  history: Row[],
  orderIds: string[] | undefined,
) {
  const ids = (rows: Row[]) =>
    new Set(
      rows.filter((r) => r.company_id != null).map((r) => String(r.company_id)),
    );
  const tested = ids(samples),
    season = ids(history),
    orders = new Set(orderIds);
  return [...ids(requirements)]
    .map((id) => ({
      id,
      season: season.has(id),
      segment:
        orderIds === undefined
          ? "unknown"
          : orders.has(id)
            ? tested.has(id)
              ? "both"
              : "ordered"
            : tested.has(id)
              ? "sample"
              : "demand",
    }))
    .sort((a, b) => Number(b.season) - Number(a.season));
}
export function possibleDuplicates(companies: Row[]) {
  return companies.flatMap((c, i) =>
    findDuplicateCandidates(c, companies.slice(i + 1)).map((match) => ({
      source: c,
      other: match.record,
      reasons: match.reasons,
    })),
  );
}
export function qualityRows(
  companies: Row[],
  tasks: Row[],
  staff: Row[],
  contacts: Row[] | undefined,
) {
  const active = new Set(
    staff.filter((s) => s.disabled === false).map((s) => String(s.id)),
  );
  const linked = new Set(contacts?.map((c) => String(c.company_id)));
  const ownerMissing = (r: Row) => !active.has(String(r.sales_id));
  const open = tasks.filter(isOpen);
  const owners = companies.filter(ownerMissing);
  const missingContacts = contacts
    ? companies.filter((c) => !linked.has(String(c.id)))
    : undefined;
  const noOwner = open.filter(ownerMissing),
    noDate = open.filter((t) => !validDay(t.due_date));
  const checks = companies.length * (contacts ? 2 : 1) + open.length * 2;
  const failures =
    owners.length +
    (missingContacts?.length ?? 0) +
    noOwner.length +
    noDate.length;
  return {
    owners,
    missingContacts,
    noOwner,
    noDate,
    checks,
    passed: checks - failures,
  };
}
