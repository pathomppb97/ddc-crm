import type { ReactNode } from "react";
import { CanAccess, type Identifier } from "ra-core";
import { Link } from "react-router";
import { PanelsTopLeft } from "lucide-react";
import { useText } from "../features/fulfillment/presentation";
import { useDesktop } from "./useDesktop";

/** Keep native links so the desktop preview stack and direct URLs share a record. */
export function FieldDetails({
  resource,
  id,
  label,
  context,
  children,
}: {
  resource: string;
  id: Identifier;
  label?: string;
  context?: string;
  children?: ReactNode;
}) {
  const t = useText();
  const desktop = useDesktop();
  if (!desktop) return children ?? null;
  const caption = label ?? t("ดูข้อมูล", "Details");
  return (
    <CanAccess resource={resource} action="show" accessDenied={<>{children}</>}>
      <Link
        className={children ? "fd-detail-text" : "fd-detail-action"}
        to={"/" + resource + "/" + encodeURIComponent(id) + "/show"}
        aria-label={context ? caption + " · " + context : undefined}
      >
        {children ?? (
          <>
            <PanelsTopLeft aria-hidden="true" />
            {caption}
          </>
        )}
      </Link>
    </CanAccess>
  );
}
