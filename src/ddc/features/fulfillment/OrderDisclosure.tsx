import { type ReactNode } from "react";
import { useDesktop } from "@/ddc/desktop/useDesktop";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { useText } from "./presentation";

export function OrderDisclosure({
  label,
  source,
  children,
  className,
  open,
  inline,
}: {
  label: ReactNode;
  source: string;
  children: ReactNode;
  className: string;
  open?: boolean;
  inline?: boolean;
}) {
  const t = useText();
  const desktop = useDesktop();
  if (!desktop)
    return (
      <details className={className} open={open}>
        <summary className="cursor-pointer">{label}</summary>
        {children}
      </details>
    );
  if (inline)
    return (
      <article className={className}>
        <h3>{label}</h3>
        {children}
      </article>
    );
  return (
    <div className={className}>
      <Dialog>
        <DialogTrigger className="flex w-full items-center justify-between gap-4 text-left">
          <span>{label}</span>
          <span className="ff-outline shrink-0">
            {t("ดูรายละเอียด", "View details")}
          </span>
        </DialogTrigger>
        <DialogContent className="ff-page max-h-[88dvh] overflow-y-auto sm:max-w-3xl">
          <DialogTitle className="pr-8">
            <span className="block text-sm text-muted-foreground">
              {source}
            </span>
            {label}
          </DialogTitle>
          {children}
        </DialogContent>
      </Dialog>
    </div>
  );
}
