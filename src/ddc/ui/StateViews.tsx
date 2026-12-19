import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { Inbox, LockKeyhole, RotateCcw, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLabel } from "./labels";
import "./shared-ui.css";

/** Empty list: says what the page is for and what to do next. */
export function EmptyState({
  icon: Icon = Inbox,
  title,
  description,
  action,
}: {
  icon?: LucideIcon;
  title: string;
  description?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="ddc-empty ddc-state" role="status">
      <Icon aria-hidden="true" />
      <strong>{title}</strong>
      {description ? <p className="ddc-state__text">{description}</p> : null}
      {action ? <div className="ddc-state__actions">{action}</div> : null}
    </div>
  );
}

/** Loading failed: explains the failure and offers a retry. */
export function ErrorState({
  title,
  detail,
  onRetry,
}: {
  title?: string;
  detail?: ReactNode;
  onRetry?: () => void;
}) {
  const label = useLabel();
  return (
    <div className="ddc-empty ddc-state" role="alert" data-state="error">
      <TriangleAlert aria-hidden="true" />
      <strong>
        {title ??
          label({ th: "โหลดข้อมูลไม่สำเร็จ", en: "Data could not be loaded" })}
      </strong>
      {detail ? <p className="ddc-state__text">{detail}</p> : null}
      {onRetry ? (
        <Button variant="outline" className="min-h-11" onClick={onRetry}>
          <RotateCcw aria-hidden="true" />
          {label({ th: "ลองอีกครั้ง", en: "Retry" })}
        </Button>
      ) : null}
    </div>
  );
}

/** The role may not open this page or action. */
export function NoAccess({ what }: { what?: string }) {
  const label = useLabel();
  return (
    <div className="ddc-empty ddc-state" role="status" data-state="no-access">
      <LockKeyhole aria-hidden="true" />
      <strong>{label({ th: "ไม่มีสิทธิ์เข้าถึง", en: "No access" })}</strong>
      <p className="ddc-state__text">
        {what
          ? label({
              th: `บทบาทของคุณไม่มีสิทธิ์ดู${what} ติดต่อผู้ดูแลระบบหากต้องใช้งาน`,
              en: `Your role cannot view ${what}. Ask an administrator if you need it.`,
            })
          : label({
              th: "บทบาทของคุณไม่มีสิทธิ์ใช้หน้านี้ ติดต่อผู้ดูแลระบบหากต้องใช้งาน",
              en: "Your role cannot use this page. Ask an administrator if you need it.",
            })}
      </p>
    </div>
  );
}
