import { FileSpreadsheet, FlaskConical, Tractor, Wrench } from "lucide-react";
import { StatusBadge } from "../../../ui/StatusBadge";
import { EmptyState } from "../../../ui/StateViews";
import { useDdcLocale } from "../../../ui/labels";
import { useText } from "../../fulfillment/presentation";
import { RequestSoButton } from "./RequestsTab";
import {
  requirementRequestLink,
  sampleStatus,
  sampleTimeline,
} from "./c360Model";
import { useCompanyRows, type Row } from "./c360Data";
import { FieldDetails } from "../../../desktop/FieldLinks";

const clean = (v: unknown) =>
  typeof v === "string" && v.trim() ? v.replace(/\n/g, " / ") : "—";

/** Small "where this came from" label for imported Excel rows. */
export function SourceLabel({ row }: { row: Row }) {
  const t = useText();
  return (
    <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
      <FileSpreadsheet className="size-3.5" aria-hidden="true" />
      {t("ข้อมูลอ้างอิงจาก Excel", "Excel reference data")}
      {row.source_id != null && ` · #${row.source_id}`}
    </span>
  );
}

export function FleetTab({ companyId }: { companyId: string | number }) {
  const t = useText();
  const rows = useCompanyRows("customer_fleets", companyId);
  if (!rows.length)
    return (
      <EmptyState
        icon={Tractor}
        title={t("ไม่มีข้อมูลรถตัดอ้อย", "No fleet data")}
      />
    );
  return (
    <ul className="space-y-2">
      {rows.map((f) => (
        <li
          key={String(f.id)}
          className="space-y-1 rounded-xl border p-3 text-sm"
        >
          <p className="font-medium">{clean(f.brands_raw)}</p>
          <p>
            {t("จำนวน", "Quantity")}: {clean(f.quantities_raw)}
            {f.capacity_kton_raw &&
              ` · ${t("กำลังตัด", "Capacity")} ${f.capacity_kton_raw} ${t("พันตัน/ฤดู", "kton/season")}`}
          </p>
          <SourceLabel row={f} />
          <FieldDetails
            resource="customer_fleets"
            id={f.id}
            context={clean(f.brands_raw)}
          />
        </li>
      ))}
    </ul>
  );
}

export function RequirementsTab({
  companyId,
  canCreate,
}: {
  companyId: string | number;
  canCreate: boolean;
}) {
  const t = useText();
  const rows = useCompanyRows("customer_requirements", companyId);
  if (!rows.length)
    return (
      <EmptyState
        icon={Wrench}
        title={t("ไม่มีข้อมูลความต้องการใบมีด", "No blade requirements")}
      />
    );
  return (
    <ul className="space-y-2">
      {rows.map((r) => (
        <li
          key={String(r.id)}
          className="space-y-1.5 rounded-xl border p-3 text-sm"
        >
          <p className="font-medium">{clean(r.product_family)}</p>
          <p>
            {t("สเปค", "Spec")} {clean(r.specification_raw)} ·{" "}
            {t("ยี่ห้อเดิม", "Old brand")} {clean(r.old_brands_raw)} ·{" "}
            {t("ใช้/ฤดู", "Per season")} {clean(r.seasonal_usage_raw)}
          </p>
          <SourceLabel row={r} />
          <FieldDetails
            resource="customer_requirements"
            id={r.id}
            context={clean(r.product_family)}
          />
          {canCreate && (
            <RequestSoButton
              to={requirementRequestLink(companyId, r)}
              label={t("ใช้เป็นรายการในคำขอ SO", "Use as SO request line")}
            />
          )}
        </li>
      ))}
    </ul>
  );
}

export function SamplesTab({ companyId }: { companyId: string | number }) {
  const t = useText();
  const locale = useDdcLocale();
  const rows = sampleTimeline(useCompanyRows("customer_samples", companyId));
  if (!rows.length)
    return (
      <EmptyState
        icon={FlaskConical}
        title={t("ไม่มีข้อมูลตัวอย่าง/ทดสอบ", "No samples or tests")}
      />
    );
  return (
    <ol className="space-y-2.5 border-l-2 border-primary/30 pl-4">
      {rows.map((s) => {
        const status = sampleStatus(s);
        return (
          <li
            key={String(s.id)}
            className="space-y-1.5 rounded-xl border p-3 text-sm"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <strong>{clean(s.product_family)}</strong>
              <StatusBadge
                label={locale === "th" ? status.th : status.en}
                tone={status.tone}
              />
            </div>
            <p>
              {t("สเปค", "Spec")} {clean(s.specification_raw)} ·{" "}
              {t("จำนวน", "Qty")} {clean(s.quantity_raw)}
            </p>
            <p className="text-xs">
              {t("ส่งตัวอย่าง", "Sent")} {clean(s.sample_date_raw)} ·{" "}
              {t("ทดสอบ", "Tested")} {clean(s.testing_date_raw)}
            </p>
            <SourceLabel row={s} />
            <FieldDetails
              resource="customer_samples"
              id={s.id}
              context={clean(s.product_family)}
            />
          </li>
        );
      })}
    </ol>
  );
}
