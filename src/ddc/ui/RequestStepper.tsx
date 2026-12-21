import type { ReactNode } from "react";
import { useLabel } from "./labels";
import "./shared-ui.css";

import {
  REQUEST_STEPS,
  requestStepStates,
  type RequestStepKey,
} from "./requestSteps";

/**
 * Four-bar request progress: done green, current amber, todo neutral.
 * `notes` adds an optional caption per step (e.g. a date).
 */
export function RequestStepper({
  current,
  notes = {},
}: {
  current: RequestStepKey | "done";
  notes?: Partial<Record<RequestStepKey, ReactNode>>;
}) {
  const label = useLabel();
  const states = requestStepStates(current);
  return (
    <ol
      className="ddc-stepper"
      aria-label={label({ th: "ขั้นตอนคำขอ SO", en: "SO request steps" })}
    >
      {REQUEST_STEPS.map((step, i) => (
        <li
          key={step.key}
          data-state={states[i]}
          aria-current={states[i] === "current" ? "step" : undefined}
        >
          <span className="ddc-stepper__bar" aria-hidden="true" />
          <span className="ddc-stepper__label">{label(step.label)}</span>
          {notes[step.key] ? (
            <span className="ddc-stepper__note">{notes[step.key]}</span>
          ) : null}
        </li>
      ))}
    </ol>
  );
}
