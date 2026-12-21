import { useCanAccess, useRecordContext } from "ra-core";
import { Link } from "react-router";
import { AlertTriangle, FileText, Search } from "lucide-react";
import { TextInput } from "@/components/admin/text-input";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useText } from "../fulfillment/presentation";
import {
  caseSoNumber,
  isValidSoNumber,
  normalizeSoNumber,
  reportIssueLink,
  SO_FIELD,
} from "./serviceCaseLogic";

/**
 * Optional SO number on the case form. Stored in custom_fields.so_number
 * (existing JSON column), so no migration is required.
 */
export function ServiceCaseSoField() {
  const t = useText();
  return (
    <div className="ddc-entry-grid grid w-full min-w-0 gap-x-8 md:grid-cols-2">
      <TextInput
        source={SO_FIELD}
        label={t("เลข SO ที่เกี่ยวข้อง (ไม่บังคับ)", "Related SO (optional)")}
        helperText={t(
          "เช่น SSO2690045 ใช้ติดตามปัญหาของใบสั่งขายใน D365",
          "E.g. SSO2690045, to trace the issue back to the D365 sales order",
        )}
        parse={(value: string) => normalizeSoNumber(value)}
        format={(value: unknown) => (value == null ? "" : String(value))}
        validate={(value: unknown) =>
          isValidSoNumber(value)
            ? undefined
            : t(
                "เลข SO ใช้ได้เฉพาะตัวอักษรอังกฤษ ตัวเลข และ - / _",
                "Use letters, digits, - / _ only",
              )
        }
        autoComplete="off"
        inputMode="text"
      />
    </div>
  );
}

/** Show-page panel: the linked SO with a link to the SO register. */
export function ServiceCaseSoPanel() {
  const record = useRecordContext();
  const t = useText();
  const so = record ? caseSoNumber(record) : null;
  if (!so) return null;
  return (
    <Card>
      <CardContent className="flex flex-wrap items-center gap-3 pt-6">
        <FileText className="size-5 text-muted-foreground" aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <p className="text-xs text-muted-foreground">
            {t("ใบสั่งขายที่เกี่ยวข้อง", "Related sales order")}
          </p>
          <p className="font-semibold tabular-nums">{so}</p>
        </div>
        <Button
          variant="outline"
          className="min-h-11 gap-2"
          nativeButton={false}
          render={<Link to={`/fulfillment?so=${encodeURIComponent(so)}`} />}
        >
          <Search aria-hidden="true" />
          {t("ดู SO ในทะเบียน", "Open in SO register")}
        </Button>
      </CardContent>
    </Card>
  );
}

export interface ReportIssueButtonProps {
  /** D365 sales order number, e.g. SSO2690045. */
  so: string;
  /** CRM customer id of the SO, when known. */
  companyId?: string | number | null;
  className?: string;
}

/**
 * "แจ้งปัญหา" for SO views: opens a new service case prefilled with the SO,
 * the customer and today's date. Hidden without create permission.
 */
export function ReportIssueButton({
  so,
  companyId,
  className,
}: ReportIssueButtonProps) {
  const t = useText();
  const { canAccess } = useCanAccess({
    resource: "service_cases",
    action: "create",
  });
  const number = normalizeSoNumber(so);
  if (!canAccess || !number) return null;
  return (
    <Button
      variant="outline"
      className={["min-h-11 gap-2", className].filter(Boolean).join(" ")}
      nativeButton={false}
      render={
        <Link
          to={reportIssueLink({
            so: number,
            companyId,
            subject: t(`ปัญหาเกี่ยวกับ ${number}`, `Issue with ${number}`),
          })}
          aria-label={t(`แจ้งปัญหา ${number}`, `Report an issue on ${number}`)}
        />
      }
    >
      <AlertTriangle aria-hidden="true" />
      {t("แจ้งปัญหา", "Report issue")}
    </Button>
  );
}
