import { SalesLink } from "./SalesLink";
import { useCanAccess, useRecordContext } from "ra-core";
import {
  Building2,
  CircleCheck,
  CircleX,
  ClipboardList,
  Coins,
  FileText,
  FlaskConical,
  Handshake,
  UserRound,
  Calendar,
  Settings,
} from "lucide-react";
import type { Deal } from "@/components/atomic-crm/types";
import { useConfigurationContext } from "@/components/atomic-crm/root/ConfigurationContext";
import { formatDealCategories } from "@/components/atomic-crm/deals/dealUtils";
import { ReferenceField } from "@/components/admin/reference-field";
import { dateText, useText } from "../features/fulfillment/presentation";

const stages = {
  opportunity: [UserRound, "Opportunity"],
  requirement: [ClipboardList, "Requirement"],
  inquiry: [UserRound, "Inquiry"],
  feasibility: [ClipboardList, "Feasibility"],
  sampling: [FlaskConical, "Sampling"],
  "proposal-sent": [FileText, "Quotation"],
  "in-negociation": [Handshake, "Negotiation"],
  won: [CircleCheck, "Won"],
  lost: [CircleX, "Lost"],
} as const;

function money(amount: number | null, currency: string) {
  if (amount == null || !Number.isFinite(amount)) return "—";
  if (!/^[A-Za-z]{3}$/.test(currency))
    return amount.toLocaleString() + " " + currency;
  return amount.toLocaleString("en-US", {
    style: "currency",
    currency,
    currencyDisplay: "narrowSymbol",
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });
}

export function SalesStage({
  stage,
  name,
  deals,
}: {
  stage: string;
  name: string;
  deals: Deal[];
}) {
  const { currency } = useConfigurationContext();
  const t = useText();
  const [Icon, heading] = stages[stage as keyof typeof stages] ?? [
    UserRound,
    name,
  ];
  const totals = new Map<string, number>();
  for (const deal of deals) {
    if (deal.amount == null || !Number.isFinite(deal.amount)) continue;
    const unit = deal.currency || currency;
    totals.set(unit, (totals.get(unit) ?? 0) + deal.amount);
  }
  return (
    <div className="sales-stage">
      <h3>
        <Icon aria-hidden />
        {heading}
      </h3>
      <p>{name}</p>
      <div>
        <span>
          {deals.length} {t("โอกาส", deals.length === 1 ? "deal" : "deals")}
        </span>
        <strong>
          {[...totals].map(([unit, total]) => money(total, unit)).join(" / ") ||
            "—"}
        </strong>
      </div>
    </div>
  );
}

function AccountOwner() {
  const owner = useRecordContext();
  const display =
    [owner?.first_name, owner?.last_name].filter(Boolean).join(" ") ||
    owner?.username;
  return display ? (
    <>
      <b>{String(display).slice(0, 1).toUpperCase()}</b>
      {display}
    </>
  ) : (
    <>—</>
  );
}

export function SalesDeal({ deal }: { deal: Deal }) {
  const { dealCategories, currency } = useConfigurationContext();
  const t = useText();
  const { canAccess } = useCanAccess({ resource: "sales", action: "list" });
  return (
    <div className="sales-deal">
      <div className="sales-deal-identity">
        <span>
          <Building2 aria-hidden />
          <ReferenceField
            source="company_id"
            reference="companies"
            link={false}
            empty="—"
          />
        </span>
        {" - "}
        <span>
          <Settings aria-hidden />
          {deal.name}
        </span>
      </div>
      {deal.categories?.length ? (
        <small>{formatDealCategories(dealCategories, deal.categories)}</small>
      ) : null}
      <strong>
        <Coins aria-hidden />
        {money(deal.amount, deal.currency || currency)}
      </strong>
      {canAccess && (
        <div className="sales-owner">
          <ReferenceField
            source="sales_id"
            reference="sales"
            link={false}
            empty="—"
          >
            <AccountOwner />
          </ReferenceField>
        </div>
      )}
      <div>
        <Calendar aria-hidden />
        {t("คาดปิด", "Est. close")} {dateText(deal.expected_closing_date, t)}
      </div>
      <footer className="flex flex-wrap gap-1.5">
        <SalesLink
          resource="deals"
          id={deal.id}
          label={t("ดูดีล", "View deal")}
        />
        <SalesLink
          resource="companies"
          id={deal.company_id}
          label={t("ลูกค้า", "Customer")}
        />
      </footer>
    </div>
  );
}
