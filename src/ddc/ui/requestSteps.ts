/** Pure step model for the shared SO request stepper. */
export type StepState = "done" | "current" | "todo";

/** The four SO request stages, in order. */
export const REQUEST_STEPS = [
  { key: "requested", label: { th: "Sales ขอ", en: "Sales request" } },
  { key: "actual", label: { th: "ยืนยัน Actual", en: "Confirm Actual" } },
  { key: "cocheck", label: { th: "Manager ตรวจ", en: "Manager check" } },
  { key: "so", label: { th: "เปิด SO D365", en: "Open D365 SO" } },
] as const;

export type RequestStepKey = (typeof REQUEST_STEPS)[number]["key"];

/** State of each bar given the current step (`done` = every step finished). */
export function requestStepStates(
  current: RequestStepKey | "done",
): StepState[] {
  const at =
    current === "done"
      ? REQUEST_STEPS.length
      : REQUEST_STEPS.findIndex((s) => s.key === current);
  return REQUEST_STEPS.map((_, i) =>
    i < at ? "done" : i === at ? "current" : "todo",
  );
}
