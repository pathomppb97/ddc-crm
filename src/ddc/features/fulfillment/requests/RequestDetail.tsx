import { ArrowLeft, Check, Phone, Trash2 } from "lucide-react";
import { dateText, useText, type Translate } from "../presentation";
import { ActualForm } from "./ActualForm";
import { CoCheckPanel } from "./CoCheckPanel";
import { isMine, type RequestGroup, type Role } from "./groups";
import { StageBadge } from "./RequestList";
import { bangkok, fmt } from "./stage";
import type { Queue } from "./types";
import { ActionButton } from "./ui";

type Props = {
  group: RequestGroup;
  role: Role;
  queue?: Queue;
  suggested: string;
  /** Customer phone from the CRM company record, if known. */
  phone?: string;
  back: () => void;
  reload: () => Promise<unknown>;
  /** Set for Super Admin only. */
  remove?: () => void;
};

export function EnvironmentBadge({ production }: { production: boolean }) {
  return (
    <span
      className={
        "rounded px-1.5 py-0.5 text-xs font-semibold " +
        (production ? "bg-red-600 text-white" : "bg-slate-200 text-slate-900")
      }
    >
      {production ? "D365 PRODUCTION" : "D365 TEST"}
    </span>
  );
}

/** Four-bar request progress: done green, current amber, todo neutral. */
function Stepper({ group, t }: { group: RequestGroup; t: Translate }) {
  const r = group.request;
  const first = group.plans[0];
  const order = ["awaiting", "cocheck", "opening", "issued"];
  const reached =
    group.stage === "returned"
      ? 1
      : group.stage === "verify"
        ? 3
        : group.stage === "issued"
          ? 4
          : order.indexOf(group.stage) + 1;
  const steps = [
    [
      t("Sales ขอ", "Sales request"),
      first.requestedBy,
      bangkok(first.createdAt),
    ],
    [
      t("ยืนยัน Actual", "Confirm Actual"),
      r?.requested_by,
      bangkok(r?.created_at),
    ],
    [
      t("Manager ตรวจ", "Manager check"),
      group.stage === "cocheck" ? "" : r?.reviewed_by,
      bangkok(r?.reviewed_at),
    ],
    [t("เปิด SO D365", "Open SO in D365"), r?.erp_so, ""],
  ];
  return (
    <ol className="rq-stepper" aria-label={t("ขั้นตอน", "Steps")}>
      {steps.map(([name, who, when], i) => {
        const state = i < reached ? "done" : i === reached ? "current" : "todo";
        return (
          <li
            key={i}
            data-state={state}
            aria-current={state === "current" ? "step" : undefined}
          >
            <span className="rq-step-bar" aria-hidden="true" />
            <span className="rq-step-name">
              {state === "done" && (
                <Check aria-hidden="true" className="inline size-3.5" />
              )}{" "}
              {name}
            </span>
            <span className="rq-step-sub">
              {state === "current" && !who
                ? t("ขั้นตอนปัจจุบัน", "Current step")
                : [who, when].filter(Boolean).join(" · ")}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

export function RequestDetail({
  group,
  role,
  queue,
  suggested,
  phone,
  back,
  reload,
  remove,
}: Props) {
  const t = useText();
  const r = group.request;
  const production = r?.body.environment === "production";
  const issued = group.stage === "issued";
  const canConfirm =
    (role === "admin" || role === "super") &&
    (group.stage === "awaiting" || group.stage === "returned");
  return (
    <article className="rq-detail space-y-4 text-sm">
      <ActionButton className="rq-back" onClick={back}>
        <ArrowLeft aria-hidden="true" />
        {t("กลับรายการ", "Back to list")}
      </ActionButton>
      <header className="rq-detail-head">
        <div className="min-w-0 space-y-1">
          <p className="rq-muted flex flex-wrap items-center gap-2">
            {t("ผู้ขอ", "Requester")}: {group.requester || "—"} ·{" "}
            {group.plans[0].channel ?? "CRM"}
            <StageBadge stage={group.stage} />
            {r && <EnvironmentBadge production={production} />}
          </p>
          <h2 className="rq-detail-title">{group.customer}</h2>
          <p className="rq-muted">
            {t("ลูกค้าต้องการรับ", "Customer wants")}{" "}
            {group.requestedDate ? dateText(group.requestedDate, t) : "—"}
            {r?.body.warehouse
              ? " · " + t("คลัง", "Warehouse") + " " + r.body.warehouse
              : ""}
          </p>
        </div>
        {phone && (
          <a className="rq-call" href={"tel:" + phone.replace(/[^\d+]/g, "")}>
            <Phone aria-hidden="true" className="size-4" />
            {t("โทรลูกค้า", "Call customer")}
          </a>
        )}
      </header>
      <Stepper group={group} t={t} />
      {issued && r?.erp_so && (
        <p
          role="status"
          className="rounded-lg border border-emerald-300 bg-emerald-50 p-3 font-semibold text-emerald-900"
        >
          SO {r.erp_so} · {production ? "D365 PRODUCTION" : "D365 TEST"}
        </p>
      )}
      {group.stage === "returned" && r && (
        <p
          role="status"
          className="rounded-lg border border-orange-300 bg-orange-50 p-3 text-orange-900"
        >
          {t("ส่งกลับโดย", "Returned by")} {r.reviewed_by ?? "—"} ·{" "}
          {r.reason || "—"}
        </p>
      )}
      <div className="rq-card">
        <table className="rq-lines">
          <thead>
            <tr>
              <th>#</th>
              <th>{t("สินค้า", "Item")}</th>
              <th>{t("หน่วย", "Unit")}</th>
              <th>Forecast</th>
              <th>Actual</th>
              <th>{t("ผลต่าง", "Difference")}</th>
              <th>{t("เลข SO", "SO no.")}</th>
            </tr>
          </thead>
          <tbody>
            {group.lines.map((l, i) => {
              const diff =
                l.actual === undefined ? undefined : l.actual - l.forecast;
              return (
                <tr key={l.plan.id}>
                  <td>{i + 1}</td>
                  <td className="rq-item">
                    <strong>{l.plan.data.item || "Pending ID"}</strong> ·{" "}
                    {l.plan.data.description}
                    {l.reason && (
                      <span
                        className={
                          "block text-xs " +
                          (l.actual === 0 ? "rq-zero-note" : "")
                        }
                      >
                        {l.actual === 0 ? `${l.plan.data.item} = 0 · ` : ""}
                        {t("เหตุผล", "Reason")}: {l.reason}
                      </span>
                    )}
                    {issued && diff !== undefined && diff < 0 && (
                      <span className="rq-remaining block text-xs">
                        {t("คงเหลือจาก Forecast", "Remaining vs forecast")}:{" "}
                        {fmt(-diff)} {l.plan.data.unit}
                      </span>
                    )}
                  </td>
                  <td data-label={t("หน่วย", "Unit")}>{l.plan.data.unit}</td>
                  <td data-label="Forecast" className="tabular-nums">
                    {fmt(l.forecast)}
                  </td>
                  <td data-label="Actual" className="tabular-nums">
                    {l.actual === undefined ? "—" : fmt(l.actual)}
                  </td>
                  <td
                    data-label={t("ผลต่าง", "Difference")}
                    className={"tabular-nums " + (diff ? "rq-diff" : "")}
                  >
                    {diff === undefined
                      ? "—"
                      : (diff > 0 ? "+" : "") + fmt(diff)}
                  </td>
                  <td data-label="SO">{l.actual ? (l.so ?? "—") : "—"}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {r && (
        <dl className="grid gap-2 sm:grid-cols-2">
          <div>
            <dt className="text-muted-foreground">
              {t("วันนัดรับที่ยืนยัน", "Confirmed receipt date")}
            </dt>
            <dd>
              {r.body.receiptDate ? dateText(r.body.receiptDate, t) : "—"}
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">
              {t("ที่อยู่จัดส่ง (จาก D365)", "Delivery address")}
            </dt>
            <dd>{r.body.delivery || "—"}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">
              {t("บันทึกการยืนยัน", "Confirmation note")}
            </dt>
            <dd>
              {r.body.confirmation} · {r.requested_by}
            </dd>
          </div>
          {r.reviewed_by && (
            <div>
              <dt className="text-muted-foreground">Sales Manager</dt>
              <dd>
                {r.reviewed_by}
                {r.reason ? " · " + r.reason : ""}
              </dd>
            </div>
          )}
        </dl>
      )}
      {(group.requestedDate || group.plans[0].data.delivery) && (
        <dl className="grid gap-2 rounded-lg bg-muted/40 p-3 sm:grid-cols-2">
          <div>
            <dt className="text-muted-foreground">
              {t("วันที่ลูกค้าต้องการรับ", "Customer requested date")}
            </dt>
            <dd>
              {group.requestedDate ? dateText(group.requestedDate, t) : "—"}
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">
              {t("หมายเหตุจาก Sales", "Sales note")}
            </dt>
            <dd>{group.plans[0].data.delivery || "—"}</dd>
          </div>
        </dl>
      )}
      {!queue ? (
        <p>{t("กำลังตรวจสอบคำร้อง / ยังไม่พร้อม", "Requests unavailable")}</p>
      ) : canConfirm ? (
        group.plans.some((p) => p.canEdit) ? (
          <p role="status">
            {t(
              "คุณเป็นผู้สร้างคำขอนี้ ต้องให้ Sales Admin คนอื่นยืนยันยอด",
              "You created this request; another Sales Admin must confirm it",
            )}
          </p>
        ) : (
          <ActualForm
            key={group.key + ":" + (r?.id ?? "")}
            group={group}
            queue={queue}
            suggested={suggested}
            reload={reload}
          />
        )
      ) : (role === "manager" || role === "super") &&
        r &&
        ["pending", "verify"].includes(r.status) ? (
        isMine(group, role) ? (
          <CoCheckPanel
            group={group}
            request={r}
            queue={queue}
            reload={reload}
          />
        ) : (
          <p
            role="status"
            className="rounded-lg bg-amber-50 p-3 text-amber-950"
          >
            {t(
              "ต้องให้ผู้ตรวจคนอื่นดำเนินการ ผู้สร้างคำขอหรือผู้ยืนยันยอดตรวจร่วมรายการนี้เองไม่ได้",
              "An independent reviewer is required. The requester and Actual confirmer cannot review this order.",
            )}
          </p>
        )
      ) : null}
      {remove && group.stage !== "opening" && (
        <ActionButton tone="destructive" onClick={remove}>
          <Trash2 aria-hidden="true" />
          {t("ลบคำขอ", "Delete request")}
        </ActionButton>
      )}
    </article>
  );
}
