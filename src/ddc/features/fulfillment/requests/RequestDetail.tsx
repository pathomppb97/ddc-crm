import { ArrowLeft, Check } from "lucide-react";
import { dateText, useText, type Translate } from "../presentation";
import { ActualForm } from "./ActualForm";
import { CoCheckPanel } from "./CoCheckPanel";
import type { RequestGroup, Role } from "./groups";
import { StageBadge } from "./RequestList";
import { bangkok, fmt } from "./stage";
import type { Queue } from "./types";
import { ActionButton } from "./ui";

type Props = {
  group: RequestGroup;
  role: Role;
  queue?: Queue;
  suggested: string;
  back: () => void;
  reload: () => Promise<unknown>;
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

function Stepper({ group, t }: { group: RequestGroup; t: Translate }) {
  const r = group.request;
  const first = group.plans[0];
  const order = ["awaiting", "cocheck", "opening", "issued"];
  const reached =
    group.stage === "returned"
      ? 1
      : group.stage === "verify"
        ? 3
        : order.indexOf(group.stage) + 1;
  const steps = [
    ["Sales", first.requestedBy, bangkok(first.createdAt)],
    ["Sales Admin", r?.requested_by, bangkok(r?.created_at)],
    [
      "Sales Manager",
      group.stage === "cocheck" ? "" : r?.reviewed_by,
      bangkok(r?.reviewed_at),
    ],
    ["D365", r?.erp_so, ""],
  ];
  return (
    <ol className="flex flex-wrap gap-2" aria-label={t("ขั้นตอน", "Steps")}>
      {steps.map(([name, who, when], i) => (
        <li
          key={name}
          aria-current={i === reached ? "step" : undefined}
          className={
            "flex min-h-11 items-start gap-1.5 rounded-md border px-3 py-1.5 " +
            (i < reached
              ? "border-emerald-300 bg-emerald-50"
              : i === reached
                ? "border-primary font-semibold"
                : "text-muted-foreground")
          }
        >
          {i < reached ? (
            <Check aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          ) : (
            <span aria-hidden="true">{i + 1}.</span>
          )}
          <span>
            {name}
            {who ? " · " + who : ""}
            {when ? <span className="block text-xs">{when}</span> : null}
          </span>
        </li>
      ))}
    </ol>
  );
}

export function RequestDetail({
  group,
  role,
  queue,
  suggested,
  back,
  reload,
}: Props) {
  const t = useText();
  const r = group.request;
  const production = r?.body.environment === "production";
  const issued = group.stage === "issued";
  const canConfirm =
    role === "admin" &&
    (group.stage === "awaiting" || group.stage === "returned");
  return (
    <article className="rq-detail space-y-4 text-sm">
      <ActionButton onClick={back}>
        <ArrowLeft aria-hidden="true" />
        {t("กลับรายการ", "Back to list")}
      </ActionButton>
      <header className="space-y-2">
        <h2 className="text-lg font-semibold">{group.customer}</h2>
        <p className="flex flex-wrap items-center gap-2">
          {t("ผู้ขอ", "Requester")}: {group.requester || "—"} ·{" "}
          {group.plans[0].channel ?? "CRM"}
          <StageBadge stage={group.stage} />
          {r && <EnvironmentBadge production={production} />}
        </p>
        <Stepper group={group} t={t} />
      </header>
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
                    <span className="block text-xs">
                      {t("เหตุผล", "Reason")}: {l.reason}
                    </span>
                  )}
                  {issued && diff !== undefined && diff < 0 && (
                    <span className="block text-xs text-orange-800">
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
                  {diff === undefined ? "—" : (diff > 0 ? "+" : "") + fmt(diff)}
                </td>
                <td data-label="SO">{l.actual ? (l.so ?? "—") : "—"}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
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
              {t("ที่อยู่จัดส่ง", "Delivery address")}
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
      ) : role === "manager" &&
        r &&
        ["pending", "verify"].includes(r.status) ? (
        <CoCheckPanel group={group} request={r} queue={queue} reload={reload} />
      ) : null}
    </article>
  );
}
