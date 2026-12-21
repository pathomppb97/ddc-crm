import { useState, type ReactNode } from "react";
import { Link } from "react-router";
import { CanAccess, useGetList, useListContext, type RaRecord } from "ra-core";
import {
  Archive,
  Box,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  CircleDashed,
  FlaskConical,
  Layers,
  List,
  Play,
  UserRound,
} from "lucide-react";
import { ListPagination } from "@/components/admin/list-pagination";
import { reviewState, validReview } from "../domain/followUp";
import { QuickContact, ReviewEvidence } from "../features/QuickContact";
import { useRows } from "../features/useFollowUps";
import { dateText, useText } from "../features/fulfillment/presentation";
import { remoteWorkspaceEnabled } from "../providers/remoteWorkspace";
import { customerHeading, useDdcLocale } from "../ui/labels";
import { FieldDetails } from "./FieldLinks";

export function FieldSamples({ tools }: { tools: ReactNode }) {
  const t = useText();
  const locale = useDdcLocale();
  const { data = [], filterValues, sort, total } = useListContext();
  const [picked, pick] = useState<string>();
  const active = data.find((row) => String(row.id) === picked) ?? data[0];
  const { data: records } = useGetList(
    "customer_samples",
    {
      filter: filterValues,
      sort,
      pagination: { page: 1, perPage: Math.max(1, total ?? 1) },
    },
    { enabled: !!total },
  );
  const all = total === 0 ? [] : records;
  const { data: customers = [] } = useRows("companies");
  const { data: visits } = useRows("activities");
  const { bySample, archived } = reviewState(all ?? data, visits ?? []);
  const reviewOf = (sample: RaRecord) => bySample.get(String(sample.id));
  const stateOf = (row: RaRecord) => {
    const review = reviewOf(row)?.trial_review;
    if (validReview(review)) return review.status;
    return archived.has(String(row.id)) ? "archived" : "pending";
  };
  const labels = {
    pending: t("รอยืนยัน", "Pending"),
    not_tested: t("ยังไม่ทดลอง", "Not tested"),
    testing: t("กำลังทดลอง", "Testing"),
    passed: t("ผ่าน", "Passed"),
    failed: t("ไม่ผ่าน", "Failed"),
    archived: t("เก็บประวัติ", "Archived"),
  };
  const companyOf = (row: RaRecord) =>
    customers.find((c) => String(c.id) === String(row.company_id));
  const nameOf = (row: RaRecord) =>
    customerHeading(companyOf(row)?.name, locale) || "—";
  const summary = [
    [Layers, t("ทั้งหมด", "All"), all?.length],
    [
      Play,
      t("กำลังทดลอง", "Testing"),
      all?.filter((s) => stateOf(s) === "testing").length,
    ],
    [
      CheckCircle2,
      t("มีผลทดสอบ", "Reviewed"),
      all?.filter((s) => ["passed", "failed"].includes(stateOf(s))).length,
    ],
    [
      CircleDashed,
      t("ยังไม่มีผล", "Awaiting results"),
      all?.filter((s) => ["pending", "not_tested"].includes(stateOf(s))).length,
    ],
    [Archive, t("เก็บประวัติ", "Archived"), archived.size],
  ] as const;
  const company = active && companyOf(active);
  const review = active && reviewOf(active);
  return (
    <>
      <header className="fd-top">
        <h1 className="ag-title">
          {t("ติดตามสินค้าตัวอย่าง", "Sample tracking")}
        </h1>
        {tools}
        <CanAccess resource="activities" action="create">
          <Link className="ag-primary" to="/field-visit?sample=1">
            <FlaskConical />
            {t("บันทึกส่งตัวอย่าง", "Log sample delivery")}
          </Link>
        </CanAccess>
      </header>
      <div className="fd-metrics">
        {summary.map(([Icon, label, value]) => (
          <div className="ag-card" key={label}>
            <Icon />
            <span>
              {label}
              <strong>{all && visits ? value : "—"}</strong>
            </span>
          </div>
        ))}
      </div>
      {active && (
        <div className="fd-split">
          <section className="ag-card fd-sample-table">
            <h2>
              <List />
              {t("รายการสินค้าตัวอย่าง", "Samples")} ({total})
            </h2>
            <div className="fd-sample-entry fd-head">
              <div className="fd-sample">
                <span>{t("รหัส", "ID")}</span>
                <span>{t("สินค้า", "Part")}</span>
                <span>{t("ลูกค้า", "Customer")}</span>
                <span>{t("สถานะ", "Status")}</span>
                <span>{t("วันที่ส่ง", "Sent")}</span>
              </div>
              <span>{t("รายละเอียด", "Details")}</span>
            </div>
            {data.map((row) => (
              <div className="fd-sample-entry" key={row.id}>
                <button
                  type="button"
                  className="fd-sample"
                  aria-pressed={row === active}
                  onClick={() => pick(String(row.id))}
                >
                  <b>#{row.id}</b>
                  <span>{row.product_family || "—"}</span>
                  <span title={nameOf(row)}>{nameOf(row)}</span>
                  <span className="fd-badge">
                    {visits ? labels[stateOf(row)] : "—"}
                  </span>
                  <span>{row.sample_date_raw || "—"}</span>
                </button>
                <FieldDetails
                  resource="customer_samples"
                  id={row.id}
                  context={"#" + row.id}
                />
              </div>
            ))}
            <ListPagination
              className="fd-pagination"
              rowsPerPageOptions={[5, 8, 10, 25, 50]}
            />
          </section>
          <aside className="ag-card fd-sample-aside">
            <h2>
              <Box />
              <Link
                to={
                  "/customer_samples/" + encodeURIComponent(active.id) + "/show"
                }
              >
                #{active.id} · {active.product_family}
              </Link>
              <span className="fd-badge">
                {visits ? labels[stateOf(active)] : "—"}
              </span>
            </h2>
            {company && (
              <Link
                to={
                  "/companies/" +
                  encodeURIComponent(company.id) +
                  "/show?c360=samples"
                }
              >
                {nameOf(active)} <ChevronRight />
              </Link>
            )}
            <div className="fd-sample-details">
              <dl>
                <dt>
                  <CheckCircle2 />
                  {t("วันที่ส่งตามต้นฉบับ", "Recorded delivery date")}
                </dt>
                <dd>{active.sample_date_raw || "—"}</dd>
                <dt>
                  <FlaskConical />
                  {t("วันที่ทดสอบตามต้นฉบับ", "Recorded test date")}
                </dt>
                <dd>{active.testing_date_raw || "—"}</dd>
                <dt>
                  <CalendarDays />
                  {t("นัดติดตามจากการทวนผล", "Review follow-up")}
                </dt>
                <dd>
                  {review?.follow_up_date
                    ? dateText(String(review.follow_up_date), t)
                    : "—"}
                </dd>
              </dl>
              <dl>
                <dt>
                  <UserRound />
                  {t("ผู้ประสานงานลูกค้า", "Customer contact")}
                </dt>
                <dd>{active.customer_pic_raw || "—"}</dd>
                <dt>{t("สเปคตัวอย่าง", "Specification")}</dt>
                <dd>{active.specification_raw || "—"}</dd>
                <dt>{t("จำนวนตัวอย่าง", "Quantity")}</dt>
                <dd>{active.quantity_raw || "—"}</dd>
              </dl>
            </div>
            {!visits ? (
              <p className="fd-note">
                {t("ยังไม่พบข้อมูลการทวนผล", "Review data unavailable")}
              </p>
            ) : review ? (
              <ReviewEvidence activity={review} />
            ) : (
              <p className="fd-note">
                {t(
                  "ไม่มีผลทดสอบที่ยืนยันใน CRM วันที่ในต้นฉบับใช้สำหรับอ้างอิงเท่านั้น",
                  "No confirmed review in CRM. Original dates are for reference only.",
                )}
              </p>
            )}
            <Link
              className="fd-control"
              to={
                "/customer_samples/" + encodeURIComponent(active.id) + "/show"
              }
            >
              {t("ดูข้อมูลต้นฉบับ", "Open sample record")}
              <ChevronRight />
            </Link>
            {(company || review) && (
              <div className="fd-sample-related">
                {review && (
                  <FieldDetails
                    resource="activities"
                    id={review.id}
                    label={t("เปิดบันทึกผล", "Review activity")}
                  />
                )}
                {company && (
                  <Link
                    className="fd-detail-action"
                    to={
                      "/customer_samples?filter=" +
                      encodeURIComponent(
                        JSON.stringify({ company_id: company.id }),
                      )
                    }
                  >
                    {t("ตัวอย่างทั้งหมดของลูกค้า", "All samples for customer")}
                  </Link>
                )}
              </div>
            )}
            {company && remoteWorkspaceEnabled && (
              <CanAccess resource="activities" action="create">
                <QuickContact
                  key={active.id}
                  sample={active}
                  company={company}
                />
              </CanAccess>
            )}
          </aside>
        </div>
      )}
    </>
  );
}
