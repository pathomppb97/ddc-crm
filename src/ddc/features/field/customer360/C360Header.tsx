import type { ReactNode } from "react";
import { Link } from "react-router";
import {
  ArrowLeft,
  ClipboardPlus,
  ExternalLink,
  Phone,
  Plus,
  Truck,
} from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { QuickContact } from "../../QuickContact";
import { remoteWorkspaceEnabled } from "../../../providers/remoteWorkspace";
import { customerHeading, type DdcLocale } from "../../../ui/labels";
import { canCreateSoRequest, soRequestLink } from "../../../layout/navAccess";
import { toTelHref } from "../../../domain/fieldSales";
import { CustomerGroupBadge } from "../CustomerGroupBadge";
import "./c360.css";
import { customerInitials, customerLocation } from "./c360View";

type AnyRecord = Record<string, any>;

export type C360HeaderProps = {
  record: AnyRecord;
  locale: DdcLocale;
  group: { code: any; inferred: boolean } | null;
  ownerName: string;
  phone: string;
  mapsUrl: string | null;
  coords: { lat: number; lng: number } | null;
  roleKey?: string | null;
  canVisit: boolean;
  canReadOrders: boolean;
  metrics?: ReactNode;
  /** Group assignment strip and tab bar rendered under the title row. */
  children?: ReactNode;
};

const chip = "c360-chip";

/** Customer 360 page header: identity, chips and work actions. */
export function C360Header(props: C360HeaderProps) {
  const { record, locale, group, ownerName, phone, mapsUrl, coords } = props;
  const th = locale === "th";
  const master = record.custom_fields?.d365_master;
  const location = customerLocation(record, locale) || record.location_note;
  const tel = toTelHref(phone);
  const outline = buttonVariants({
    variant: "outline",
    className: "c360-btn h-11 rounded-xl",
  });
  return (
    <header className="c360-card space-y-4 p-4 sm:p-5">
      <Link
        to="/companies"
        className="c360-link inline-flex min-h-8 items-center gap-1 text-sm font-medium"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        {th ? "ลูกค้าทั้งหมด" : "All customers"}
      </Link>
      <div className="fd-customer-grid flex flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 items-start gap-3">
          <div aria-hidden="true" className="c360-avatar c360-avatar--lg">
            {customerInitials(record.name)}
          </div>
          <div className="min-w-0 space-y-2">
            <h2 className="c360-title">
              {customerHeading(record.name, locale)}
            </h2>
            <div className="flex flex-wrap gap-1.5">
              {group && (
                <CustomerGroupBadge
                  code={group.code}
                  inferred={group.inferred}
                />
              )}
              {master?.customer_account ? (
                <span className={chip + " c360-chip--mono"}>
                  D365: {master.customer_account}
                </span>
              ) : (
                <span className="c360-chip c360-chip--warn">
                  {th ? "ยังไม่ยืนยันบัญชี D365" : "D365 account not verified"}
                </span>
              )}
              {record.customer_code &&
                record.customer_code !== master?.customer_account && (
                  <span className={chip + " c360-chip--mono"}>
                    {record.customer_code}
                  </span>
                )}
              {location && <span className={chip}>{location}</span>}
              {ownerName && (
                <span className={chip}>
                  {th ? "ผู้ดูแล" : "Owner"}: {ownerName}
                </span>
              )}
              {coords && (
                <span className={chip + " c360-chip--mono c360-muted"}>
                  {coords.lat.toFixed(4)}, {coords.lng.toFixed(4)}
                </span>
              )}
            </div>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {tel && (
            <a className={outline} href={tel}>
              <Phone className="size-4" aria-hidden="true" />
              {th ? "โทร" : "Call"}
            </a>
          )}
          {props.canVisit && remoteWorkspaceEnabled && (
            <QuickContact company={{ ...record, id: record.id }} />
          )}
          {mapsUrl && (
            <a
              className={outline}
              href={mapsUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              <ExternalLink className="size-4" aria-hidden="true" />
              Google Maps
            </a>
          )}
          {props.canVisit && (
            <Link
              className={outline}
              to={`/field-visit?companyId=${encodeURIComponent(record.id)}`}
            >
              <Plus className="size-4" aria-hidden="true" />
              {th ? "บันทึกเข้าพบ" : "Log visit"}
            </Link>
          )}
          {props.canReadOrders && (
            <Link
              className={outline}
              to={`/fulfillment?companyId=${encodeURIComponent(record.id)}`}
            >
              <Truck className="size-4" aria-hidden="true" />
              {th ? "ติดตามออเดอร์" : "Track orders"}
            </Link>
          )}
          {props.canReadOrders && canCreateSoRequest(props.roleKey) && (
            <Link
              className={buttonVariants({
                className: "h-11 rounded-xl font-semibold",
              })}
              to={soRequestLink({ company: record.id })}
            >
              <ClipboardPlus className="size-4" aria-hidden="true" />
              {th ? "+ ขอเปิด SO" : "+ Request SO"}
            </Link>
          )}
        </div>
        {props.metrics}
      </div>
      {master?.customer_account && <D365Master record={record} th={th} />}
      {props.metrics && props.children ? (
        <details className="fd-assign">
          <summary>
            {th ? "ยืนยันกลุ่มลูกค้า" : "Assign customer group"}
          </summary>
          {props.children}
        </details>
      ) : (
        props.children
      )}
    </header>
  );
}

function D365Master({ record, th }: { record: AnyRecord; th: boolean }) {
  const master = record.custom_fields.d365_master;
  return (
    <details className="c360-card px-3 py-2 text-sm">
      <summary className="cursor-pointer py-1 font-semibold">
        D365 Production · DDC · {master.checked_on}
      </summary>
      <div className="space-y-1 pt-1 pb-1">
        <p>
          Customer Account: <b>{master.customer_account}</b> ·{" "}
          {master.customer_name}
        </p>
        <p>
          Invoice Account: <b>{master.invoice_account || "—"}</b>{" "}
          {master.invoice_name}
        </p>
        <p>Company Chain: {master.company_chain || "—"}</p>
        {String(master.primary_crm_id) !== String(record.id) && (
          <p>
            {th ? "ใช้บัญชี D365 ร่วมกับ" : "Shared D365 account with"}{" "}
            <Link
              className="underline"
              to={"/companies/" + master.primary_crm_id + "/show"}
            >
              CRM #{master.primary_crm_id}
            </Link>
          </p>
        )}
        {(master.original_name !== record.name ||
          master.original_code !== record.customer_code) && (
          <p>
            {th ? "ข้อมูลเดิม" : "Previous CRM entry"}: {master.original_code} ·{" "}
            {master.original_name}
          </p>
        )}
      </div>
    </details>
  );
}
