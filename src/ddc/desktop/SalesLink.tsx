import { Eye } from "lucide-react";
import { useCanAccess, type Identifier } from "ra-core";
import { Link } from "react-router";
import { usePreview } from "./preview";

type Props = {
  resource: string;
  id?: Identifier | null;
  label: string;
  inline?: boolean;
};

export function SalesLink({ resource, id, label, inline }: Props) {
  const preview = usePreview();
  const { canAccess } = useCanAccess({ resource, action: "show" });
  if (id == null || id === "") return null;
  if (!canAccess) return inline ? label : null;
  const path = "/" + resource + "/" + encodeURIComponent(id) + "/show";
  return (
    <Link
      className={
        inline
          ? "font-semibold underline underline-offset-2"
          : "inline-flex min-h-8 items-center justify-center gap-1 rounded-md border border-border bg-card px-2 py-1 text-sm font-semibold text-foreground hover:bg-muted"
      }
      to={path}
      aria-haspopup="dialog"
      onClick={(event) => {
        if (
          !preview ||
          event.defaultPrevented ||
          event.button !== 0 ||
          event.metaKey ||
          event.ctrlKey ||
          event.altKey ||
          event.shiftKey
        )
          return;
        event.preventDefault();
        preview(path);
      }}
    >
      {!inline && <Eye className="size-4" aria-hidden />}
      {label}
    </Link>
  );
}
