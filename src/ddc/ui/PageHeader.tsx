import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { Clock3, Ellipsis } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useDdcLocale, useLabel } from "./labels";
import { freshnessText } from "./thaiDate";
import "./shared-ui.css";

export interface OverflowAction {
  key: string;
  label: string;
  icon?: LucideIcon;
  onSelect: () => void;
  disabled?: boolean;
}

export interface Freshness {
  /** When the figures were read (ISO string, epoch ms or Date) */
  at?: string | number | Date | null;
  /** Where the figures come from, e.g. "CRM" or "D365 TEST" */
  source: string;
}

/**
 * Page title row: title, record count, data freshness, one primary action and
 * an overflow menu (import/export). Keeps a single toolbar row at 390px.
 */
export function PageHeader({
  title,
  count,
  freshness,
  description,
  badges,
  primary,
  overflow = [],
}: {
  title: ReactNode;
  count?: number | null;
  freshness?: Freshness;
  description?: ReactNode;
  badges?: ReactNode;
  primary?: ReactNode;
  overflow?: OverflowAction[];
}) {
  const locale = useDdcLocale();
  const label = useLabel();
  const actions = overflow.filter(Boolean);
  return (
    <div className="ddc-page-header" data-slot="page-header">
      <div className="ddc-page-header__text">
        <h1 className="ddc-page-header__title">
          <span className="min-w-0">{title}</span>
          {count != null && (
            <span
              className="ddc-page-header__count"
              aria-label={label({
                th: `${count.toLocaleString("en-US")} รายการ`,
                en: `${count.toLocaleString("en-US")} records`,
              })}
            >
              {count.toLocaleString("en-US")}
            </span>
          )}
        </h1>
        {(description || freshness || badges) && (
          <div className="ddc-page-header__meta">
            {badges}
            {description ? <span>{description}</span> : null}
            {freshness ? (
              <span className="ddc-page-header__fresh">
                <Clock3 className="size-3.5 shrink-0" aria-hidden="true" />
                {freshnessText(freshness.at, freshness.source, locale)}
              </span>
            ) : null}
          </div>
        )}
      </div>
      {(primary || actions.length > 0) && (
        <div className="ddc-page-header__actions">
          {primary}
          {actions.length > 0 && (
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button
                    variant="outline"
                    size="icon"
                    className="size-11"
                    aria-label={label({
                      th: "เมนูเพิ่มเติม",
                      en: "More actions",
                    })}
                  />
                }
              >
                <Ellipsis className="size-5" aria-hidden="true" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="min-w-48">
                {actions.map((action) => {
                  const Icon = action.icon;
                  return (
                    <DropdownMenuItem
                      key={action.key}
                      className="min-h-11"
                      disabled={action.disabled}
                      onClick={action.onSelect}
                    >
                      {Icon ? <Icon aria-hidden="true" /> : null}
                      {action.label}
                    </DropdownMenuItem>
                  );
                })}
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
      )}
    </div>
  );
}
