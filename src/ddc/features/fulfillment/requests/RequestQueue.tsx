import { useState } from "react";
import { Inbox, Plus } from "lucide-react";
import { useText } from "../presentation";
import { DeleteRequestDialog } from "./DeleteRequestDialog";
import type { RequestGroup, Role, QueueFilter } from "./groups";
import { RequestDetail } from "./RequestDetail";
import { RequestList } from "./RequestList";
import { queueKpis } from "./queueMetrics";
import type { Queue } from "./types";
import { ActionButton } from "./ui";

type Props = {
  groups: RequestGroup[];
  filter: QueueFilter;
  setFilter: (value: QueueFilter) => void;
  role: Role;
  queue?: Queue;
  canCreate: boolean;
  selected?: RequestGroup;
  detailOnly?: boolean;
  missing: boolean;
  updatedAt: number;
  suggested: (group: RequestGroup) => string;
  phone: (group: RequestGroup) => string;
  select: (key: string | null) => void;
  create: () => void;
  reload: () => Promise<unknown>;
};

function Kpi({
  label,
  value,
  note,
  tone,
}: {
  label: string;
  value: number;
  note?: string;
  tone?: "attention" | "danger";
}) {
  return (
    <div className="rq-kpi" data-testid="request-kpi">
      <span className="rq-kpi-label">{label}</span>
      <strong className="rq-kpi-value">{value}</strong>
      {note && <span className={"rq-kpi-note " + (tone ?? "")}>{note}</span>}
    </div>
  );
}

/** Work-first SO request queue: header, KPIs, list and a right-hand detail panel. */
export function RequestQueue(props: Props) {
  const { groups, role, selected, canCreate } = props;
  const t = useText();
  const [deleting, setDeleting] = useState<RequestGroup>();
  const canDelete = props.queue?.canDelete === true;
  const dialog = canDelete && deleting && (
    <DeleteRequestDialog
      group={deleting}
      close={() => setDeleting(undefined)}
      deleted={() => {
        setDeleting(undefined);
        if (selected?.key === deleting.key) props.select(null);
      }}
      reload={props.reload}
    />
  );
  const k = queueKpis(groups, role);
  const title =
    role === "super"
      ? t("คำขอเปิด SO ทุกขั้นตอน", "All SO requests")
      : role === "admin"
        ? t("คิวยืนยันคำขอ SO", "SO confirmation queue")
        : role === "manager"
          ? t("คิวตรวจร่วมคำขอ SO", "SO co-check queue")
          : t("คำขอเปิด SO ของฉัน", "My SO requests");
  const updated = props.updatedAt
    ? new Date(props.updatedAt).toLocaleString(t("th-TH", "en-GB"), {
        timeZone: "Asia/Bangkok",
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "—";
  const detail = selected && (
    <RequestDetail
      key={selected.key}
      group={selected}
      role={role}
      queue={props.queue}
      phone={props.phone(selected)}
      suggested={props.suggested(selected)}
      back={() => props.select(null)}
      reload={props.reload}
      remove={canDelete ? () => setDeleting(selected) : undefined}
    />
  );
  if (props.detailOnly)
    return (
      <div className="rq-queue">
        {detail ?? (
          <p role="status">{t("ไม่พบคำขอนี้", "Request not found")}</p>
        )}
        {dialog}
      </div>
    );
  return (
    <div className="rq-queue" data-has-detail={selected ? "true" : "false"}>
      <header className="rq-queue-head">
        <div className="min-w-0">
          <h2 className="rq-title">{title}</h2>
          <p className="rq-muted">
            {role === "super"
              ? t(
                  "สร้างคำขอ ยืนยันยอด และตรวจร่วมตามสถานะของแต่ละรายการ",
                  "Create requests, confirm Actual and review eligible orders",
                )
              : role === "admin"
                ? t(
                    "โทรยืนยันกับลูกค้า แล้วบันทึก Actual ต่อรายการ",
                    "Call the customer, then record Actual per line",
                  )
                : t("ติดตามสถานะคำขอเปิด SO", "Track SO request status")}
            {" · "}
            {t("ข้อมูล ณ", "Data as of")} {updated}
          </p>
        </div>
        {canCreate && (
          <ActionButton
            tone="primary"
            onClick={props.create}
            className={
              role === "super"
                ? "bg-emerald-800! hover:bg-emerald-900!"
                : undefined
            }
          >
            <Plus aria-hidden="true" />
            {role === "super"
              ? t(
                  "สร้างคำขอ SO / เปิดแทนลูกค้า",
                  "New SO request / on behalf of customer",
                )
              : role === "admin"
                ? t("เปิดคำขอแทนลูกค้า", "Request on behalf of customer")
                : t("คำขอเปิด SO", "New SO request")}
          </ActionButton>
        )}
      </header>
      <div className="rq-kpis">
        <Kpi
          label={
            role === "admin"
              ? t("รอฉันยืนยัน", "Waiting for me")
              : t("รอฉันดำเนินการ", "Waiting for me")
          }
          value={k.mine}
          note={
            k.overdue
              ? t(`เกิน 24 ชม. ${k.overdue} รายการ`, `${k.overdue} over 24 h`)
              : undefined
          }
          tone="attention"
        />
        <Kpi
          label={t("ส่งกลับจาก Manager", "Returned by Manager")}
          value={k.returned}
          note={k.returned ? t("แก้แล้วส่งใหม่", "Fix and resend") : undefined}
          tone="danger"
        />
        <Kpi
          label={t("ออก SO สัปดาห์นี้", "SO issued this week")}
          value={k.issuedWeek}
          note={k.hitRate === null ? undefined : `Hit rate ${k.hitRate}%`}
        />
      </div>
      {props.missing && (
        <p role="status">{t("ไม่พบคำขอนี้", "Request not found")}</p>
      )}
      <div className="rq-split">
        <div className="rq-split-list">
          <RequestList
            key={role + props.filter}
            queueFilter={props.filter}
            setQueueFilter={props.setFilter}
            groups={groups}
            role={role}
            selectedKey={selected?.key}
            select={(key) => props.select(key)}
            remove={canDelete ? setDeleting : undefined}
          />
        </div>
        <div className="rq-split-detail">
          {detail ?? (
            <div className="rq-empty">
              <Inbox aria-hidden="true" className="size-8" />
              <p>
                {t(
                  "เลือกคำขอจากรายการเพื่อดูรายละเอียด",
                  "Select a request to see its details",
                )}
              </p>
            </div>
          )}
        </div>
      </div>
      {dialog}
    </div>
  );
}
