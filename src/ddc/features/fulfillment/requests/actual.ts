import type { Translate } from "../presentation";
import type { RequestGroup } from "./groups";

export type ActualEntry = { qty: string; reason: string };

/** Inline error for one Actual line, or "" (blank lines are reported only on submit). */
export function actualLineError(e: ActualEntry, t: Translate): string {
  if (e.qty.trim() === "") return "";
  const qty = Number(e.qty);
  if (!Number.isFinite(qty) || qty < 0)
    return t("Actual ต้องเป็น 0 หรือมากกว่า", "Actual must be 0 or more");
  if (qty === 0 && !e.reason.trim())
    return t("Actual = 0 ต้องระบุเหตุผล", "Actual 0 needs a reason");
  return "";
}

/** Returns an error message, or "" when the per-line Actual entries are valid (C2). */
export function validateActual(entries: ActualEntry[], t: Translate): string {
  for (const e of entries) {
    const qty = Number(e.qty);
    if (e.qty.trim() === "" || !Number.isFinite(qty) || qty < 0)
      return t(
        "กรอก Actual ทุกบรรทัด (0 ได้)",
        "Enter Actual on every line (0 allowed)",
      );
    if (qty === 0 && !e.reason.trim())
      return t(
        "บรรทัดที่ Actual = 0 ต้องระบุเหตุผล",
        "Lines with Actual 0 need a reason",
      );
  }
  if (!entries.some((e) => Number(e.qty) > 0))
    return t(
      "ต้องมีอย่างน้อยหนึ่งบรรทัดที่ Actual มากกว่า 0",
      "At least one line needs Actual above 0",
    );
  return "";
}

const reasonOf = (e: ActualEntry, qty: number) =>
  qty === 0
    ? e.reason.trim().slice(0, 240)
    : e.reason.trim().slice(0, 240) || undefined;

/** Builds the per-line part of the Sales Admin confirmation body. */
export function confirmationLines(group: RequestGroup, entries: ActualEntry[]) {
  const [primary, ...rest] = group.plans;
  const qty0 = Number(entries[0].qty);
  return {
    forecastId: primary.id,
    revision: primary.revision,
    qty: qty0,
    lineReason: reasonOf(entries[0], qty0),
    extra: rest.map((p, i) => {
      const qty = Number(entries[i + 1].qty);
      return {
        forecastId: p.id,
        revision: p.revision,
        qty,
        reason: reasonOf(entries[i + 1], qty),
      };
    }),
  };
}
