import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { ArrowUpRight } from "lucide-react";
import { Link } from "react-router";
import "./shared-ui.css";

/** A single figure with its unit, linking to the filtered list behind it. */
export function KpiTile({
  label,
  value,
  unit,
  to,
  hint,
  icon: Icon,
  alert = false,
}: {
  label: string;
  value: string | number;
  unit?: string;
  to?: string;
  hint?: ReactNode;
  icon?: LucideIcon;
  alert?: boolean;
}) {
  const className = `ddc-kpi-tile ddc-kpi ${alert ? "ddc-kpi-tile--alert" : ""}`;
  const shown =
    typeof value === "number" ? value.toLocaleString("en-US") : value;
  const inner = (
    <>
      <span className="ddc-kpi__label">
        {Icon && <Icon className="size-4 shrink-0" aria-hidden="true" />}
        <span className="min-w-0 truncate">{label}</span>
        {to && <ArrowUpRight className="ml-auto size-4" aria-hidden="true" />}
      </span>
      <span className="ddc-kpi__figure">
        <span className="ddc-kpi-tile__value">{shown}</span>
        {unit ? <span className="ddc-kpi__unit">{unit}</span> : null}
      </span>
      {hint ? <span className="ddc-kpi__hint">{hint}</span> : null}
    </>
  );
  return to ? (
    <Link to={to} className={className}>
      {inner}
    </Link>
  ) : (
    <div className={className}>{inner}</div>
  );
}
