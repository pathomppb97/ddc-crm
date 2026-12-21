import { FlaskConical, Lock } from "lucide-react";
import { useLabel } from "./labels";
import { StatusBadge } from "./StatusBadge";

/**
 * Which D365 environment a screen talks to. Shown in page headers instead of
 * a yellow banner: TEST is writable sandbox data, PROD is read-only in the CRM.
 */
export function EnvironmentBadge({ production }: { production: boolean }) {
  const label = useLabel();
  return production ? (
    <StatusBadge
      tone="danger"
      icon={Lock}
      label={label({
        th: "D365 PROD · อ่านอย่างเดียว",
        en: "D365 PROD · read-only",
      })}
    />
  ) : (
    <StatusBadge tone="neutral" icon={FlaskConical} label="D365 TEST" />
  );
}

/** Top-bar marker for the demo build; real D365 badges live on SO screens. */
export function DemoEnvironmentBadge() {
  const label = useLabel();
  if (import.meta.env.VITE_IS_DEMO !== "true") return null;
  return (
    <StatusBadge
      tone="warning"
      icon={FlaskConical}
      label={label({ th: "โหมดสาธิต", en: "Demo mode" })}
      className="hidden sm:inline-flex"
    />
  );
}
