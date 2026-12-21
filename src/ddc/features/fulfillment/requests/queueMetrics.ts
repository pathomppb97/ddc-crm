import type { Translate } from "../presentation";
import { isMine, type RequestGroup, type Role } from "./groups";

const HOUR = 3_600_000;

/** Moment the group entered its current stage: the newest request, else the first forecast. */
export function stageSince(group: RequestGroup): string | undefined {
  return group.request?.created_at ?? group.plans[0]?.createdAt;
}

/** Whole hours the group has waited in its current stage, or null when unknown. */
export function ageHours(group: RequestGroup, now = Date.now()): number | null {
  const since = stageSince(group);
  const at = since ? Date.parse(since) : NaN;
  return Number.isFinite(at) ? Math.max(0, (now - at) / HOUR) : null;
}

export function ageText(hours: number | null, t: Translate): string {
  if (hours === null) return "—";
  if (hours < 1) {
    const m = Math.max(1, Math.round(hours * 60));
    return t(`รอ ${m} นาที`, `${m} min`);
  }
  if (hours < 48) {
    const h = Math.floor(hours);
    return t(`รอ ${h} ชม.`, `${h} h`);
  }
  const d = Math.floor(hours / 24);
  return t(`รอ ${d} วัน`, `${d} d`);
}

/** Up to two initials for the customer avatar (Thai consonants or Latin letters). */
export function initials(name: string): string {
  const words = name
    .replace(/^(บริษัท|บ\.|หจก\.|ร้าน|ไร่|อู่)\s*/u, "")
    .split(/\s+/)
    .filter(Boolean);
  if (!words.length) return "?";
  const letters = (w: string) =>
    [...w].filter((c) => /[\p{L}\p{N}]/u.test(c) && !/[\u0E30-\u0E4E]/.test(c));
  const out =
    words.length > 1
      ? (letters(words[0])[0] ?? "") + (letters(words[1])[0] ?? "")
      : letters(words[0]).slice(0, 2).join("");
  return (out || "?").toUpperCase();
}

/** Start of the current week (Monday 00:00 Asia/Bangkok) as epoch ms. */
export function weekStart(now = Date.now()): number {
  const offset = 7 * HOUR;
  const local = new Date(now + offset);
  const day = (local.getUTCDay() + 6) % 7;
  local.setUTCHours(0, 0, 0, 0);
  return local.getTime() - day * 24 * HOUR - offset;
}

export type QueueKpis = {
  mine: number;
  overdue: number;
  returned: number;
  issuedWeek: number;
  /** Actual / Forecast across this week's issued requests, 0-100; null when no forecast. */
  hitRate: number | null;
};

export function queueKpis(
  groups: RequestGroup[],
  role: Role,
  now = Date.now(),
): QueueKpis {
  const mine = groups.filter((g) => isMine(g, role));
  const start = weekStart(now);
  const issued = groups.filter((g) => {
    const r = g.request;
    if (g.stage !== "issued" || !r) return false;
    const at = Date.parse(r.reviewed_at ?? r.created_at);
    return Number.isFinite(at) && at >= start;
  });
  const forecast = issued.reduce((s, g) => s + g.forecastTotal, 0);
  const actual = issued.reduce((s, g) => s + (g.actualTotal ?? 0), 0);
  return {
    mine: mine.length,
    overdue: mine.filter((g) => (ageHours(g, now) ?? 0) > 24).length,
    returned: groups.filter((g) => g.stage === "returned").length,
    issuedWeek: issued.length,
    hitRate: forecast > 0 ? Math.round((actual / forecast) * 100) : null,
  };
}
