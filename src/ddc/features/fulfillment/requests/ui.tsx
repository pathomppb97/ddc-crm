import type { ComponentProps, ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import "./requests.css";

export type ActionTone = "primary" | "secondary" | "destructive";

const VARIANT = {
  primary: "default",
  secondary: "outline",
  destructive: "destructive",
} as const;

type ActionButtonProps = Omit<ComponentProps<typeof Button>, "variant"> & {
  tone?: ActionTone;
};

/** Shared request-screen action: project Button, 44px touch target, text never clipped. */
export function ActionButton({
  tone = "secondary",
  className,
  ...props
}: ActionButtonProps) {
  return (
    <Button
      type="button"
      variant={VARIANT[tone]}
      className={cn(
        "rq-btn h-auto min-h-11 gap-2 px-4 py-2 text-center whitespace-normal",
        className,
      )}
      {...props}
    />
  );
}

/** Form actions: inline on desktop, sticky above the mobile bottom bar below 768px. */
export function ActionBar({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("rq-actionbar", className)} data-testid="action-bar">
      {children}
    </div>
  );
}

/** Text inputs, selects and textareas on request screens share one 44px style. */
export const fieldClass =
  "h-11 w-full min-w-0 rounded-md border border-input bg-card px-3 text-sm text-foreground outline-none placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring disabled:opacity-60 aria-invalid:border-destructive";

export const textareaClass =
  "min-h-20 w-full min-w-0 rounded-md border border-input bg-card px-3 py-2 text-sm text-foreground outline-none placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring disabled:opacity-60 aria-invalid:border-destructive";

/** Labelled form control with an optional hint and inline error. */
export function FormField({
  label,
  htmlFor,
  hint,
  error,
  errorId,
  className,
  children,
}: {
  label: ReactNode;
  htmlFor: string;
  hint?: ReactNode;
  error?: string;
  errorId?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={cn("rq-field grid min-w-0 gap-1", className)}>
      <label htmlFor={htmlFor} className="text-sm font-medium">
        {label}
      </label>
      {children}
      {hint && !error && (
        <span className="text-xs text-muted-foreground">{hint}</span>
      )}
      {error && (
        <span id={errorId} className="text-xs font-medium text-destructive">
          {error}
        </span>
      )}
    </div>
  );
}
