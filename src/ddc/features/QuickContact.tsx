import { useContext, useRef, useState } from "react";
import {
  DataProviderContext,
  useGetIdentity,
  useNotify,
  useRefresh,
  type RaRecord,
} from "ra-core";
import { Link } from "react-router";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
  DialogHeader,
} from "@/components/ui/dialog";
import { useDdcLocale } from "../ui/labels";
import { saveWorkspaceChanges } from "../providers/workspaceTransaction";
import {
  isOpen,
  validDecision,
  validReview,
  type Decision,
  type TrialReview,
} from "../domain/followUp";
import { useBangkokDate, useRows } from "./useFollowUps";
import { validQualification } from "../domain/salesPaths";
import type { FollowUp } from "./followUpAssignment";

const trialNames = {
  pending: ["รอยืนยัน", "Pending"],
  not_tested: ["ยังไม่ได้ทดลอง", "Not tested"],
  testing: ["กำลังทดลอง", "Testing"],
  passed: ["ผ่าน", "Passed"],
  failed: ["ไม่ผ่าน", "Failed"],
};
const input =
  "mt-1 w-full min-w-0 rounded-lg border bg-background p-2 text-base";
type Props = {
  company: RaRecord;
  task?: FollowUp;
  sample?: RaRecord;
  qualify?: boolean;
};
export function QuickContact(props: Props) {
  const [open, setOpen] = useState(false);
  const th = useDdcLocale() === "th";
  return (
    <>
      <Button
        type="button"
        size="sm"
        className="h-10"
        onClick={() => setOpen(true)}
      >
        {props.qualify
          ? th
            ? "ยืนยันความต้องการ"
            : "Qualify demand"
          : props.sample
            ? th
              ? "ทวนผลตัวอย่าง"
              : "Review sample"
            : th
              ? "บันทึกการคุย"
              : "Log contact"}
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        {open && <ContactForm {...props} close={() => setOpen(false)} />}
      </Dialog>
    </>
  );
}
function ContactForm({
  company,
  task,
  sample,
  qualify,
  close,
}: Props & { close: () => void }) {
  const th = useDdcLocale() === "th";
  const t = (a: string, b: string) => (th ? a : b);
  const { identity } = useGetIdentity();
  const provider = useContext(DataProviderContext);
  const refresh = useRefresh(),
    notify = useNotify(),
    today = useBangkokDate();
  const types = useRows("master_options");
  const [channel, setChannel] = useState("phone_call");
  const [qualification, setQualification] = useState({
    route: "",
    coordinator: "",
    need: "",
    specification: "",
    timing: "",
  });
  const [decision, setDecision] = useState<Decision>("follow");
  const [result, setResult] = useState(""),
    [date, setDate] = useState(""),
    [next, setNext] = useState("");
  const [review, setReview] = useState<TrialReview>({
    sampleId: String(sample?.id),
    status: "pending",
    spec: "",
    lot: "",
    evidence: "",
    reviewer: "",
  });
  const [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const locked = useRef(false);
  const due = decision === "close" ? null : date;
  const type = types.data?.find(
    (x) =>
      x.category === "activity_type" &&
      x.code === channel &&
      x.is_active !== false,
  );
  const save = async () => {
    if (!identity || locked.current || !type) return;
    if (
      !validDecision(decision, due, result, today) ||
      (sample && !validReview(review))
    ) {
      setError(
        t(
          "ตรวจผลการคุย วันนัด และหลักฐานให้ครบ",
          "Check outcome, date and evidence.",
        ),
      );
      return;
    }
    locked.current = true;
    setBusy(true);
    setError("");
    try {
      await saveWorkspaceChanges(
        provider,
        async (tx) => {
          if (task) {
            const { data: current } = await tx.getOne("action_items", {
              id: task.id,
            });
            if (
              !isOpen(current) ||
              String(current.sales_id) !== String(identity.id) ||
              String(current.company_id) !== String(company.id) ||
              current.due_date !== task.due_date ||
              current.status !== task.status ||
              current.description !== task.description
            )
              throw new Error(
                t(
                  "งานเปลี่ยนแล้ว กรุณาโหลดใหม่",
                  "Task changed. Reload before saving.",
                ),
              );
          }
          const now = new Date().toISOString();
          const { data: activity } = await tx.create("activities", {
            data: {
              company_id: company.id,
              sales_id: identity.id,
              activity_type_id: type.id,
              subject: [
                type.name,
                sample ? "#" + sample.id : null,
                sample ? review.spec : null,
                company.name,
              ]
                .filter(Boolean)
                .join(" · "),
              start_at: now,
              logged_at: now,
              status: "completed",
              outcome: result.trim(),
              follow_up_date: due,
              contact_decision: decision,
              ...(qualify ? { qualification } : {}),
              discussion: due ? next.trim() || null : null,
              ...(task ? { resolved_task_id: task.id } : {}),
              ...(sample
                ? {
                    trial_review: review,
                    trial_passed: review.status === "passed",
                  }
                : {}),
            },
          });
          if (task)
            await tx.update("action_items", {
              id: task.id,
              previousData: task,
              data: {
                status: "done",
                completed_at: now,
                resolved_activity_id: activity.id,
              },
            });
          if (due)
            await tx.create("action_items", {
              data: {
                company_id: company.id,
                sales_id: identity.id,
                activity_id: activity.id,
                description: next.trim() || result.trim(),
                status: "open",
                due_date: due,
                contact_decision: decision,
                ...(sample ? { sample_id: sample.id } : {}),
              },
            });
        },
        true,
      );
      refresh();
      notify(t("บันทึกผลแล้ว", "Contact saved"), { type: "success" });
      close();
    } catch (e) {
      setError(
        e instanceof Error ? e.message : t("บันทึกไม่ได้", "Save failed"),
      );
    } finally {
      locked.current = false;
      setBusy(false);
    }
  };
  return (
    <DialogContent className="max-h-[90dvh] overflow-y-auto">
      <DialogHeader>
        <DialogTitle>{company.name}</DialogTitle>
        <DialogDescription>
          {sample
            ? [
                sample.product_family,
                sample.specification_raw,
                sample.sample_date_raw,
              ]
                .filter(Boolean)
                .join(" · ")
            : task?.description ||
              t(
                "บันทึกการคุยและกำหนดขั้นตอนถัดไป",
                "Record the outcome and next step",
              )}
        </DialogDescription>
      </DialogHeader>
      <form
        className="grid min-w-0 gap-3 text-sm"
        onSubmit={(e) => {
          e.preventDefault();
          void save();
        }}
      >
        <label>
          {t("ช่องทาง", "Channel")}
          <select
            className={input}
            value={channel}
            onChange={(e) => setChannel(e.target.value)}
          >
            <option value="phone_call">{t("โทรศัพท์", "Phone")}</option>
            <option value="line_chat">LINE</option>
          </select>
        </label>
        {qualify && (
          <>
            <label>
              {t("เส้นทางการขาย", "Sales path")}
              <select
                className={input}
                required
                value={qualification.route}
                onChange={(e) =>
                  setQualification({ ...qualification, route: e.target.value })
                }
              >
                <option value="">—</option>
                <option value="repeat">{t("สั่งซ้ำ", "Repeat order")}</option>
                <option value="trial">
                  {t("ทดลองสินค้า", "Sample trial")}
                </option>
                <option value="development">
                  {t("พัฒนาสินค้าใหม่", "New development")}
                </option>
              </select>
            </label>
            {(["coordinator", "need", "specification", "timing"] as const).map(
              (k, i) => (
                <label key={k}>
                  {
                    [
                      t("ผู้ประสานงาน", "Coordinator"),
                      t("ปัญหา / ความต้องการ", "Need"),
                      t("รหัสสินค้า / สเปก", "Part / specification"),
                      t("ช่วงเวลาซื้อ", "Purchase window"),
                    ][i]
                  }
                  <input
                    className={input}
                    required
                    pattern=".*\S.*"
                    maxLength={300}
                    value={qualification[k]}
                    onChange={(e) =>
                      setQualification({
                        ...qualification,
                        [k]: e.target.value,
                      })
                    }
                  />
                </label>
              ),
            )}
          </>
        )}
        {sample && (
          <>
            <label>
              {t("สถานะทดลอง", "Trial status")}
              <select
                className={input}
                value={review.status}
                onChange={(e) =>
                  setReview({
                    ...review,
                    status: e.target.value as TrialReview["status"],
                  })
                }
              >
                {Object.entries(trialNames).map(([k, n]) => (
                  <option key={k} value={k}>
                    {n[th ? 0 : 1]}
                  </option>
                ))}
              </select>
            </label>
            {(["spec", "lot", "evidence", "reviewer"] as const).map((k, i) => (
              <label key={k}>
                {
                  [
                    t(
                      "รหัสสินค้า / รุ่นรถ / สเปก",
                      "Part / model / specification",
                    ),
                    t("ล็อตตัวอย่าง", "Sample lot"),
                    t("อ้างอิงหลักฐาน", "Evidence reference"),
                    t("ผู้ทบทวนผล", "Reviewer"),
                  ][i]
                }
                <input
                  className={input}
                  value={review[k]}
                  maxLength={500}
                  required={
                    ["passed", "failed"].includes(review.status) ||
                    (review.status === "testing" && i < 2)
                  }
                  onChange={(e) =>
                    setReview({ ...review, [k]: e.target.value })
                  }
                />
              </label>
            ))}
          </>
        )}
        <label>
          {t("ผลการคุย / เหตุผล", "Outcome / reason")}
          <textarea
            className={input}
            value={result}
            maxLength={1200}
            required
            onChange={(e) => setResult(e.target.value)}
          />
        </label>
        <label>
          {t("ดำเนินการต่อ", "Disposition")}
          <select
            className={input}
            value={decision}
            onChange={(e) => setDecision(e.target.value as Decision)}
          >
            <option value="follow">{t("ติดตามต่อ", "Follow up")}</option>
            <option value="pause">
              {t("พักและทบทวน", "Pause for review")}
            </option>
            <option value="close">{t("ปิดเรื่อง", "Close")}</option>
          </select>
        </label>
        {decision !== "close" && (
          <>
            <label>
              {decision === "pause"
                ? t("วันทบทวน", "Review date")
                : t("วันนัด", "Next date")}
              <input
                className={input}
                type="date"
                min={today}
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </label>
            <label>
              {t(
                "งานถัดไป (เว้นว่างเพื่อใช้ผลการคุย)",
                "Next action (defaults to outcome)",
              )}
              <input
                className={input}
                value={next}
                maxLength={500}
                onChange={(e) => setNext(e.target.value)}
              />
            </label>
          </>
        )}
        {task && (
          <p>
            {t(
              "เมื่อบันทึก งานเดิมจะเสร็จสิ้น",
              "Saving will complete the original task.",
            )}
          </p>
        )}
        {error && (
          <p role="alert" className="text-destructive">
            {error}
          </p>
        )}
        {!type && !types.isPending && (
          <p role="alert">
            {t("ไม่พบประเภทกิจกรรมที่ใช้งานได้", "Activity type unavailable")}
          </p>
        )}
        <Button type="submit" disabled={busy || !type || !identity}>
          {t("บันทึกผล", "Save outcome")}
        </Button>
        <Link
          className="text-center text-primary underline"
          to={"/field-visit?companyId=" + encodeURIComponent(company.id)}
        >
          {t("เปิดแบบเข้าพบเต็ม", "Full visit form")}
        </Link>
      </form>
    </DialogContent>
  );
}

export function ReviewEvidence({ activity }: { activity: RaRecord }) {
  const th = useDdcLocale() === "th";
  const r = activity.trial_review;
  const q = activity.qualification;
  return (
    <>
      {validQualification(q) && (
        <p className="break-words text-sm">
          {[q.route, q.coordinator, q.need, q.specification, q.timing].join(
            " · ",
          )}
        </p>
      )}
      {activity.contact_decision && (
        <p className="text-xs">
          {activity.contact_decision === "close"
            ? th
              ? "ปิดเรื่อง"
              : "Closed"
            : activity.contact_decision === "pause"
              ? th
                ? "พักถึง"
                : "Paused until"
              : th
                ? "นัดติดตาม"
                : "Follow up"}{" "}
          {activity.follow_up_date}
        </p>
      )}
      {validReview(r) && (
        <p className="break-words text-sm">
          {[
            "#" + r.sampleId,
            trialNames[r.status][th ? 0 : 1],
            r.spec,
            r.lot,
            r.evidence,
            r.reviewer,
          ]
            .filter(Boolean)
            .join(" · ")}
        </p>
      )}
    </>
  );
}
