import { customerHeading } from "../../ui/labels";
import { useCanAccess, useListContext } from "ra-core";
import { Link } from "react-router";
import { ChevronRight, MapPin, Phone, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toTelHref } from "../../domain/fieldSales";
import { useDdcLocale } from "../../ui/labels";
import {
  CustomerGroupBadge,
  CustomerGroupIcon,
  useCustomerGroupOptions,
} from "./CustomerGroupBadge";
import "./field-workspace.css";

export const CustomerGroupFilterBar = () => {
  const th = useDdcLocale() === "th";
  const { data = [], filterValues, setFilters } = useListContext();
  const { groups, resolveForCompany } = useCustomerGroupOptions();
  const { canAccess: canVisit } = useCanAccess({
    resource: "activities",
    action: "create",
  });
  const activeGroupId = String(filterValues?.customer_group_id ?? "all");
  const selectGroup = (optionId: number | string | null) => {
    const next = { ...filterValues };
    if (optionId == null) delete next.customer_group_id;
    else next.customer_group_id = optionId;
    setFilters(next, undefined);
  };
  return (
    <div className="field-customer field-group-filter">
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
        <div
          className="field-chips min-w-0 max-w-full"
          role="group"
          aria-label={th ? "กรองกลุ่มลูกค้า" : "Customer group filter"}
        >
          <button
            type="button"
            onClick={() => selectGroup(null)}
            data-active={activeGroupId === "all"}
            aria-pressed={activeGroupId === "all"}
            className="ddc-chip"
          >
            {th ? "ทุกกลุ่มลูกค้า" : "All groups"}
          </button>
          {groups.map((group) => {
            const active =
              group.optionId != null &&
              activeGroupId === String(group.optionId);
            return (
              <button
                key={group.code}
                type="button"
                disabled={group.optionId == null}
                onClick={() => selectGroup(group.optionId)}
                data-active={active}
                aria-pressed={active}
                className="ddc-chip"
              >
                <CustomerGroupIcon code={group.code} />
                {th ? group.labelTh : group.labelEn}
              </button>
            );
          })}
        </div>
        {canVisit && (
          <Button
            size="sm"
            variant="outline"
            nativeButton={false}
            className="shrink-0"
            render={<Link to="/field-visit" />}
          >
            <Plus className="size-4" aria-hidden="true" />
            {th ? "บันทึกเข้าพบลูกค้า" : "Log visit"}
          </Button>
        )}
      </div>
      <ul className="customer-mobile-cards space-y-3 md:hidden">
        {data.map((company) => {
          const { group, inferred } = resolveForCompany(company);
          const phone = company.phone_number && toTelHref(company.phone_number);
          const city = [company.city, company.province]
            .filter((v) => v && !/^unknown$/i.test(String(v)))
            .join(" · ");
          const title = customerHeading(company.name, th ? "th" : "en");
          const id = encodeURIComponent(company.id);
          return (
            <li key={company.id}>
              <Link
                to={`/companies/${id}/show`}
                className="flex items-center justify-between gap-2"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm text-muted-foreground">
                      {company.customer_code || `#${company.id}`}
                    </span>
                    {group && (
                      <CustomerGroupBadge
                        code={group.code}
                        inferred={inferred}
                      />
                    )}
                  </div>
                  <div className="text-lg font-semibold">{title}</div>
                  {city && (
                    <div className="flex items-center gap-1 text-sm text-muted-foreground">
                      <MapPin className="size-4 shrink-0" aria-hidden="true" />
                      {city}
                    </div>
                  )}
                </div>
                <ChevronRight
                  className="size-5 shrink-0 text-primary"
                  aria-hidden="true"
                />
              </Link>
              {(phone || canVisit) && (
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t pt-2">
                  {phone && (
                    <a
                      href={phone}
                      className="field-visit-link"
                      aria-label={`${th ? "โทรหา" : "Call"} ${title} ${company.phone_number}`}
                    >
                      <Phone className="size-4" aria-hidden="true" />
                      {company.phone_number}
                    </a>
                  )}
                  {canVisit && (
                    <Button
                      size="sm"
                      variant="outline"
                      nativeButton={false}
                      render={<Link to={`/field-visit?companyId=${id}`} />}
                      aria-label={`${th ? "บันทึกเข้าพบ" : "Log visit for"} ${title}`}
                    >
                      <Plus className="size-4" aria-hidden="true" />
                      {th ? "บันทึกเข้าพบ" : "Log visit"}
                    </Button>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
};
