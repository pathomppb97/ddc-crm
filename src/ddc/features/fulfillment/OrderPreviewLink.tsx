import { Link } from "react-router";
import type { ReactNode } from "react";
import { usePreview } from "@/ddc/desktop/preview";

export function OrderPreviewLink({
  to,
  children,
  className,
}: {
  to: string;
  children: ReactNode;
  className?: string;
}) {
  const preview = usePreview();
  return (
    <Link
      to={to}
      className={className}
      onClick={(event) => {
        if (
          !preview ||
          event.defaultPrevented ||
          event.button !== 0 ||
          event.ctrlKey ||
          event.metaKey ||
          event.altKey ||
          event.shiftKey
        )
          return;
        event.preventDefault();
        preview(to);
      }}
    >
      {children}
    </Link>
  );
}
