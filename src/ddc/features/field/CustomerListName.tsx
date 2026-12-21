import { useRecordContext } from "ra-core";
import { customerHeading, useDdcLocale } from "../../ui/labels";
import { customerInitials } from "./customer360/c360View";
import "./customer360/c360.css";

/** Customer list name cell: initials avatar, name and code chips. */
export function CustomerListName() {
  const row = useRecordContext();
  const locale = useDdcLocale();
  if (!row) return null;
  const name = String(row.name ?? "");
  const account: string | undefined =
    row.custom_fields?.d365_master?.customer_account;
  const code = row.customer_code || name.replace(/^ERP_Code_/i, "");
  const showCode = Boolean(row.customer_code || /^ERP_Code_/i.test(name));
  return (
    <div className="c360-row flex min-w-0 items-center gap-3">
      <span aria-hidden="true" className="c360-avatar c360-avatar--sm">
        {customerInitials(name)}
      </span>
      <div className="ddc-contact-name min-w-0">
        <strong>{customerHeading(name, locale)}</strong>
        <span className="flex flex-wrap gap-1">
          {account && account !== row.customer_code && (
            <small className="c360-chip c360-chip--mono">D365: {account}</small>
          )}
          {showCode && (
            <small className="c360-chip c360-chip--mono">{code}</small>
          )}
        </span>
      </div>
    </div>
  );
}
