import {
  lazy,
  Suspense,
  useState,
  type MouseEvent,
  type ReactNode,
} from "react";
import {
  CanAccess,
  useCanAccess,
  useGetList,
  useGetOne,
  useListContext,
  type Identifier,
  type RaRecord,
} from "ra-core";
import { Link } from "react-router";
import {
  ArrowLeft,
  CalendarDays,
  CheckSquare,
  ChevronRight,
  ExternalLink,
  ListFilter,
  Pencil,
  User,
} from "lucide-react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { isOpen, taskKind, validDay } from "../domain/followUp";
import { useBangkokDate } from "../features/useFollowUps";
import { dateText, useText } from "../features/fulfillment/presentation";
import { ACTION_STATUSES } from "../resources/salesResources";
import { useLabel } from "../ui/labels";
import "./ActionItems.css";

const RelatedPreview = lazy(() =>
  import("./DesktopPreview").then((m) => ({ default: m.DesktopPreview })),
);
type Close = { onClose: () => void };
type Filter = Record<string, unknown>;
const resource = "action_items";
const key = (id: Identifier) => encodeURIComponent(String(id));
function useNames(rows: RaRecord[], source: string, reference: string) {
  const { canAccess } = useCanAccess({ resource: reference, action: "list" });
  const ids = [
    ...new Set(
      rows.map((row) => row[source]).filter((id) => id != null && id !== ""),
    ),
  ];
  // A removed or unavailable reference must not prevent the remaining names from loading.
  const { data } = useGetList(
    reference,
    {
      filter: { "id@in": "(" + ids.join(",") + ")" },
      pagination: { page: 1, perPage: Math.max(1, ids.length) },
      sort: { field: "id", order: "ASC" },
    },
    { enabled: !!canAccess && !!ids.length },
  );
  return new Map(
    (canAccess ? (data ?? []) : []).map((row) => [
      String(row.id),
      String(
        row.name ||
          row.subject ||
          [row.first_name, row.last_name].filter(Boolean).join(" ") ||
          row.username ||
          "#" + row.id,
      ),
    ]),
  );
}
function Status({ row }: { row: RaRecord }) {
  const label = useLabel();
  const choice = ACTION_STATUSES.find((c) => c.id === row.status);
  return (
    <span className="at-status" data-state={row.status}>
      {choice ? label(choice.label) : row.status || "—"}
    </span>
  );
}
function Due({ row, today }: { row: RaRecord; today: string }) {
  const t = useText();
  if (!validDay(row.due_date))
    return <span>{t("ยังไม่กำหนด", "No due date")}</span>;
  const late = isOpen(row) && row.due_date < today;
  return (
    <span className="at-due" data-late={late}>
      <time dateTime={row.due_date}>{dateText(row.due_date, t)}</time>
      {late ? (
        <strong>{t("เกินกำหนด", "Overdue")}</strong>
      ) : isOpen(row) && today === row.due_date ? (
        <strong>{t("วันนี้", "Today")}</strong>
      ) : null}
    </span>
  );
}
function Tasks({
  rows,
  select,
}: {
  rows: RaRecord[];
  select: (id: Identifier) => void;
}) {
  const t = useText(),
    today = useBangkokDate();
  const customers = useNames(rows, "company_id", "companies"),
    owners = useNames(rows, "sales_id", "sales");
  return (
    <div className="at-table">
      <div className="at-line at-head">
        <span>{t("งานติดตาม", "Task")}</span>
        <span>{t("ผู้รับผิดชอบ", "Owner")}</span>
        <span>{t("กำหนดเสร็จ", "Due date")}</span>
        <span>{t("สถานะ", "Status")}</span>
      </div>
      {rows.map((row) => (
        <button
          className="at-line"
          type="button"
          key={row.id}
          onClick={() => select(row.id)}
          aria-haspopup="dialog"
        >
          <span>
            <strong>{row.description || "#" + row.id}</strong>
            <small>
              {customers.get(String(row.company_id)) ||
                (taskKind(row) === "plan"
                  ? t("แผนงาน", "Plan")
                  : row.company_id == null
                    ? t("งานภายใน", "Internal")
                    : t("งานลูกค้า", "Customer task"))}
            </small>
          </span>
          <span>
            {row.sales_id == null || String(row.sales_id) === "0"
              ? t("ยังไม่มอบหมาย", "Unassigned")
              : owners.get(String(row.sales_id)) || "—"}
          </span>
          <Due row={row} today={today} />
          <Status row={row} />
          <span className="at-view">
            {t("ดูงาน", "View")}
            <ChevronRight size={17} />
          </span>
        </button>
      ))}
    </div>
  );
}

export function ActionDetails({
  row,
  popup = false,
}: {
  row: RaRecord;
  popup?: boolean;
}) {
  const t = useText(),
    today = useBangkokDate();
  const customer = useNames([row], "company_id", "companies").get(
    String(row.company_id),
  );
  const owner = useNames([row], "sales_id", "sales").get(String(row.sales_id));
  const activity = useNames([row], "activity_id", "activities").get(
    String(row.activity_id),
  );
  const path = "/action_items/" + key(row.id);
  const [related, setRelated] = useState<string>();
  const previewRelated = (event: MouseEvent<HTMLAnchorElement>) => {
    if (
      !popup ||
      event.button !== 0 ||
      event.ctrlKey ||
      event.metaKey ||
      event.shiftKey ||
      event.altKey
    )
      return;
    const url = event.currentTarget.hash.slice(1);
    if (!url.startsWith("/")) return;
    event.preventDefault();
    setRelated(url);
  };
  return (
    <article className="at-detail">
      <header>
        <div>
          <CheckSquare size={21} /> #{row.id}
        </div>
        <Status row={row} />
      </header>
      <h2>{row.description || t("ไม่มีรายละเอียด", "No description")}</h2>
      <dl>
        <div>
          <dt>
            <CalendarDays size={18} />
            {t("กำหนดเสร็จ", "Due date")}
          </dt>
          <dd>
            <Due row={row} today={today} />
          </dd>
        </div>
        <div>
          <dt>
            <User size={18} />
            {t("ผู้รับผิดชอบ", "Owner")}
          </dt>
          <dd>
            {row.sales_id == null || String(row.sales_id) === "0"
              ? t("ยังไม่มอบหมาย", "Unassigned")
              : owner || "—"}
          </dd>
        </div>
        {row.completed_at && (
          <div>
            <dt>{t("เสร็จเมื่อ", "Completed at")}</dt>
            <dd>{dateText(row.completed_at, t, true)}</dd>
          </div>
        )}
        {row.company_id != null && (
          <div>
            <dt>{t("ลูกค้า", "Customer")}</dt>
            <dd>{customer || "—"}</dd>
          </div>
        )}
        {row.activity_id != null && (
          <div>
            <dt>{t("กิจกรรม", "Activity")}</dt>
            <dd>{activity || "—"}</dd>
          </div>
        )}
      </dl>
      <footer>
        {popup && (
          <CanAccess resource={resource} action="edit" record={row}>
            <Link className="at-primary" to={path} data-no-preview>
              <Pencil size={17} />
              {t("แก้ไขงานและสถานะ", "Edit task and status")}
            </Link>
          </CanAccess>
        )}
        {customer && (
          <CanAccess resource="companies" action="show">
            <Link
              onClick={previewRelated}
              to={"/companies/" + key(row.company_id) + "/show"}
            >
              {t("เปิดข้อมูลลูกค้า", "Open customer")}
            </Link>
          </CanAccess>
        )}
        {activity && (
          <CanAccess resource="activities" action="show">
            <Link
              onClick={previewRelated}
              to={"/activities/" + key(row.activity_id) + "/show"}
            >
              {t("เปิดกิจกรรม", "Open activity")}
            </Link>
          </CanAccess>
        )}
        {popup ? (
          <Link data-no-preview to={path + "/show"}>
            <ExternalLink size={17} />
            {t("เปิดหน้าเต็ม", "Full page")}
          </Link>
        ) : (
          <Link to="/action_items">
            <ArrowLeft size={17} />
            {t("รายการติดตาม", "Action items")}
          </Link>
        )}
      </footer>
      {related && (
        <Suspense fallback={<p role="status">{t("กำลังโหลด…", "Loading…")}</p>}>
          <RelatedPreview path={related} close={() => setRelated(undefined)} />
        </Suspense>
      )}
    </article>
  );
}

function TaskRead({ id }: { id: Identifier }) {
  const t = useText();
  const { data, error, isPending, refetch } = useGetOne(resource, { id });
  if (error || (!data && !isPending))
    return (
      <button onClick={() => void refetch()}>
        {t("โหลดงานไม่ได้ ลองอีกครั้ง", "Cannot load task. Retry")}
      </button>
    );
  if (!data) return <p role="status">{t("กำลังโหลด…", "Loading…")}</p>;
  return (
    <CanAccess
      resource={resource}
      action="show"
      record={data}
      accessDenied={<p>{t("ไม่มีสิทธิ์ดูงาน", "No access")}</p>}
    >
      <ActionDetails row={data} popup />
    </CanAccess>
  );
}

function Modal({
  id,
  onClose,
  children,
  back,
  title,
}: {
  id?: Identifier;
  children?: ReactNode;
  back?: () => void;
  title?: string;
} & Close) {
  const t = useText();
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent className="at-modal" aria-describedby={undefined}>
        <DialogTitle>
          {id == null ? title : t("รายละเอียดงานติดตาม", "Task details")}
        </DialogTitle>
        {id != null ? (
          <>
            {back && (
              <button className="at-back" onClick={back}>
                <ArrowLeft size={18} />
                {t("กลับรายการ", "Back to tasks")}
              </button>
            )}
            <CanAccess
              resource={resource}
              action="show"
              accessDenied={<p>{t("ไม่มีสิทธิ์ดูงาน", "No access")}</p>}
            >
              <TaskRead id={id} />
            </CanAccess>
          </>
        ) : (
          children
        )}
      </DialogContent>
    </Dialog>
  );
}
export function ActionItemDialog({ id, onClose }: { id: Identifier } & Close) {
  return <Modal id={id} onClose={onClose} />;
}

function TaskResults({
  filter,
  select,
}: {
  filter: Filter;
  select: (id: Identifier) => void;
}) {
  const t = useText();
  const {
    data = [],
    isPending,
    error,
    refetch,
  } = useGetList(resource, {
    filter,
    sort: { field: "due_date", order: "ASC" },
    pagination: { page: 1, perPage: Number.MAX_SAFE_INTEGER },
  });
  const before = filter["due_date@lt"];
  const rows = validDay(before)
    ? data.filter((row) => validDay(row.due_date) && row.due_date < before)
    : data;
  if (error)
    return (
      <button onClick={() => void refetch()}>
        {t("ลองอีกครั้ง", "Retry")}
      </button>
    );
  if (isPending) return <p role="status">{t("กำลังโหลด…", "Loading…")}</p>;
  return (
    <>
      <div className="at-tools">
        <strong>
          {rows.length} {t("รายการ", "tasks")}
        </strong>
        <Link
          to={
            "/action_items?filter=" +
            encodeURIComponent(JSON.stringify(filter)) +
            "&page=1&displayedFilters=%7B%7D"
          }
          data-no-preview
        >
          <ListFilter size={17} />
          {t("เปิดหน้าเต็มพร้อมตัวกรอง", "Open full page with filters")}
        </Link>
      </div>
      {rows.length ? (
        <Tasks rows={rows} select={select} />
      ) : (
        <p>{t("ไม่พบงานตามเงื่อนไข", "No matching tasks")}</p>
      )}
    </>
  );
}
export function ActionItemsDialog({
  filter = {},
  onClose,
}: { filter?: Filter } & Close) {
  const t = useText();
  const [id, setId] = useState<Identifier>();
  return (
    <Modal
      title={
        filter["due_date@lt"]
          ? t("งานติดตามเกินกำหนด", "Overdue follow-ups")
          : t("งานติดตาม", "Follow-ups")
      }
      id={id}
      onClose={onClose}
      back={() => setId(undefined)}
    >
      <CanAccess
        resource={resource}
        action="list"
        accessDenied={<p>{t("ไม่มีสิทธิ์ดูรายการ", "No access")}</p>}
      >
        <TaskResults filter={filter} select={setId} />
      </CanAccess>
    </Modal>
  );
}
export function ActionTracker({ children }: { children: ReactNode }) {
  const t = useText();
  const [full, setFull] = useState(false),
    [id, setId] = useState<Identifier>();
  const { data = [], isPending, error } = useListContext();
  if (!data.length || error || isPending) return children;
  return (
    <>
      <div className="at-tools">
        <button
          type="button"
          className="at-back"
          onClick={() => setFull(!full)}
        >
          <ListFilter size={17} />
          {full
            ? t("กลับมุมมองติดตาม", "Back to tracker")
            : t("ตารางเต็ม", "Full table")}
        </button>
      </div>
      {full ? children : <Tasks rows={data} select={setId} />}
      {id != null && (
        <ActionItemDialog id={id} onClose={() => setId(undefined)} />
      )}
    </>
  );
}
