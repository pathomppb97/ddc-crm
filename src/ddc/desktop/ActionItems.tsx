import {
  lazy,
  Suspense,
  useState,
  useLayoutEffect,
  useRef,
  type RefObject,
  type MouseEvent,
  type ReactNode,
} from "react";
import {
  CanAccess,
  EditBase,
  Form,
  useNotify,
  useRefresh,
  useCanAccess,
  useGetList,
  useGetOne,
  useListContext,
  type Identifier,
  type RaRecord,
} from "ra-core";
import { Link } from "react-router";
import { useFormState } from "react-hook-form";
import { SaveButton } from "@/components/admin/form";
import { FieldInput } from "../ui/FieldInput";
import { useDesignedFields } from "../ui/useDesignedFields";
import { adminView } from "../providers/viewAs";
import { remoteWorkspaceEnabled } from "../providers/remoteWorkspace";
import { unassignedFollowUps } from "../features/followUpAssignment";
import {
  ArrowLeft,
  CalendarDays,
  ClipboardList,
  ClockAlert,
  ListChecks,
  Search,
  UserRoundMinus,
  X,
  ChevronRight,
  ExternalLink,
  ListFilter,
  Pencil,
  User,
} from "lucide-react";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog";
import { isOpen, taskKind, validDay } from "../domain/followUp";
import { useBangkokDate } from "../features/useFollowUps";
import { dateText, useText } from "../features/fulfillment/presentation";
import { ACTION_STATUSES, actionItems } from "../resources/salesResources";
import { useLabel } from "../ui/labels";
import "./ActionItems.css";

const RelatedPreview = lazy(() =>
  import("./DesktopPreview").then((m) => ({ default: m.DesktopPreview })),
);
type Close = { onClose: () => void };
type Filter = Record<string, unknown>;
const resource = "action_items";
const key = (id: Identifier) => encodeURIComponent(String(id));
function useReferences(rows: RaRecord[], source: string, reference: string) {
  const { canAccess } = useCanAccess({ resource: reference, action: "list" });
  const ids = [
    ...new Set(
      rows.map((row) => row[source]).filter((id) => id != null && id !== ""),
    ),
  ];
  // A removed or unavailable reference must not prevent the remaining names from loading.
  const { data, isSuccess } = useGetList(
    reference,
    {
      filter: { "id@in": "(" + ids.join(",") + ")" },
      pagination: { page: 1, perPage: Math.max(1, ids.length) },
      sort: { field: "id", order: "ASC" },
    },
    { enabled: !!canAccess && !!ids.length },
  );
  return canAccess && isSuccess && ids.length ? data : undefined;
}

function names(records?: RaRecord[]) {
  return new Map(
    (records ?? []).map((row) => [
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
function useNames(rows: RaRecord[], source: string, reference: string) {
  return names(useReferences(rows, source, reference));
}

function useOwners(rows: RaRecord[]) {
  const staff = useReferences(rows, "sales_id", "sales");
  const labels = names(staff);
  const missing = new Set(
    remoteWorkspaceEnabled && staff
      ? unassignedFollowUps(rows, staff).map((row) => row.id)
      : [],
  );
  return {
    name: (row: RaRecord) => labels.get(String(row.sales_id)),
    unassigned: (row: RaRecord) =>
      row.sales_id == null ||
      !String(row.sales_id).trim() ||
      String(row.sales_id) === "0" ||
      missing.has(row.id),
  };
}

function Owner({
  row,
  owners,
}: {
  row: RaRecord;
  owners: ReturnType<typeof useOwners>;
}) {
  const t = useText();
  if (owners.unassigned(row))
    return (
      <span className="at-unassigned">
        <UserRoundMinus size={16} />
        {t("ยังไม่มอบหมาย", "Unassigned")}
      </span>
    );
  return (
    <span>{owners.name(row) || t("ไม่แสดงชื่อ", "Name unavailable")}</span>
  );
}

// The imported action plan stores an identifier, headline and instructions in one field.
function useTaskText() {
  const t = useText();
  return (row: RaRecord) => {
    const [first, ...rest] = String(row.description ?? "")
      .trim()
      .split(/\r?\n/);
    const id = first.match(/^\[([^\]]{1,36})\]\s+(?=\S)/)?.[1];
    const subject = id ? first.replace(/^\[[^\]]+\]\s+/, "") : first;
    const gap = subject.match(/^ปิดช่องว่างข้อมูล:\s*(.+)$/);
    const head = gap?.[1] || subject || t("ไม่มีรายละเอียด", "No description");
    const body = rest.join("\n").trim();
    const note = body.match(
      /^(แนวทางแก้ไข|เป้าหมาย \(KPI\)|แผนดำเนินการ):\s*([\s\S]+)$/,
    );
    const noteLabel =
      note?.[1] === "แนวทางแก้ไข"
        ? t("แนวทางแก้ไข", "Next step")
        : note?.[1] === "เป้าหมาย (KPI)"
          ? t("เป้าหมาย (KPI)", "Target (KPI)")
          : note?.[1] === "แผนดำเนินการ"
            ? t("แผนดำเนินการ", "Action plan")
            : t("รายละเอียดเพิ่มเติม", "Notes");
    return {
      id,
      head,
      noteLabel,
      body: note?.[2] ?? body,
      kind: gap
        ? t("ปิดช่องว่างข้อมูล", "Data gap")
        : taskKind(row) === "plan"
          ? t("แผนงาน", "Plan")
          : taskKind(row) === "internal"
            ? t("งานภายใน", "Internal")
            : t("งานลูกค้า", "Customer task"),
    };
  };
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
  const days = (Date.parse(today) - Date.parse(row.due_date)) / 86400000;
  return (
    <span className="at-due" data-late={late}>
      <time dateTime={row.due_date}>{dateText(row.due_date, t)}</time>
      {late ? (
        <strong>
          <ClockAlert size={15} />
          {t(
            "เกินกำหนด " + days + " วัน",
            days + (days === 1 ? " day overdue" : " days overdue"),
          )}
        </strong>
      ) : isOpen(row) && today === row.due_date ? (
        <strong>{t("วันนี้", "Today")}</strong>
      ) : null}
    </span>
  );
}
type Position = { id: Identifier; top: number };
function useTaskData(rows: RaRecord[]) {
  return {
    today: useBangkokDate(),
    customers: useNames(rows, "company_id", "companies"),
    owners: useOwners(rows),
  };
}
function Tasks({
  rows,
  select,
  data: { customers, owners, today },
  position,
}: {
  rows: RaRecord[];
  select: (id: Identifier) => void;
  data: ReturnType<typeof useTaskData>;
  position?: RefObject<Position | undefined>;
}) {
  const t = useText(),
    taskText = useTaskText();
  const panel = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (!panel.current || !position?.current) return;
    panel.current.scrollTop = position.current.top;
    const selected = [
      ...panel.current.querySelectorAll<HTMLButtonElement>("button[data-task]"),
    ].find((button) => button.dataset.task === String(position.current?.id));
    selected?.focus({ preventScroll: true });
  }, [position]);
  return (
    <div className="at-table" ref={panel}>
      <div className="at-line at-head">
        <span>{t("งานติดตาม", "Task")}</span>
        <span>{t("ผู้รับผิดชอบ", "Owner")}</span>
        <span>{t("กำหนดเสร็จ", "Due date")}</span>
        <span>{t("สถานะ", "Status")}</span>
      </div>
      {rows.map((row) => {
        const task = taskText(row);
        const customer = customers.get(String(row.company_id));
        return (
          <button
            className="at-line"
            type="button"
            data-task={row.id}
            key={row.id}
            onClick={() => {
              if (position)
                position.current = {
                  id: row.id,
                  top: panel.current?.scrollTop ?? 0,
                };
              select(row.id);
            }}
            aria-haspopup={position ? undefined : "dialog"}
          >
            <span className="at-subject">
              <small>
                <b>{task.id || "#" + row.id}</b>
                {customer || task.kind}
              </small>
              <strong>{task.head}</strong>
            </span>
            <Owner row={row} owners={owners} />
            <Due row={row} today={today} />
            <Status row={row} />
            <span className="at-view">
              {t("ดูงาน", "View")}
              <ChevronRight size={17} />
            </span>
          </button>
        );
      })}
    </div>
  );
}

function EditorActions({
  cancel,
  state,
}: {
  cancel: () => void;
  state: RefObject<{ dirty: boolean; saving: boolean }>;
}) {
  const t = useText();
  const { isDirty, isSubmitting } = useFormState();
  useLayoutEffect(() => {
    state.current = { dirty: isDirty, saving: isSubmitting };
  }, [isDirty, isSubmitting, state]);
  return (
    <div className="at-edit-actions">
      <button
        type="button"
        className="at-back"
        onClick={cancel}
        disabled={isSubmitting}
      >
        {t("ยกเลิก", "Cancel")}
      </button>
      <SaveButton
        disabled={!!adminView || !isDirty}
        label={t("บันทึก", "Save")}
      />
    </div>
  );
}

function TaskEditor({ id, onClose }: { id: Identifier } & Close) {
  const t = useText(),
    notify = useNotify(),
    refresh = useRefresh();
  const { fields } = useDesignedFields(actionItems, "form");
  const state = useRef({ dirty: false, saving: false });
  const cancel = () => {
    if (state.current.saving) return;
    if (
      !state.current.dirty ||
      window.confirm(
        t(
          "ละทิ้งการแก้ไขที่ยังไม่ได้บันทึกหรือไม่",
          "Discard unsaved changes?",
        ),
      )
    )
      onClose();
  };
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) cancel();
      }}
    >
      <DialogContent
        className="at-modal at-single"
        aria-describedby={undefined}
        showCloseButton={false}
      >
        <div className="at-bar">
          <DialogTitle>
            {t("แก้ไขงานและสถานะ", "Edit task and status")}
          </DialogTitle>
          <DialogClose aria-label={t("ปิด", "Close")}>
            <X size={19} />
          </DialogClose>
        </div>
        <div className="at-pane">
          <EditBase
            resource={resource}
            id={id}
            mutationMode="pessimistic"
            redirect={false}
            loading={<p role="status">{t("กำลังโหลด…", "Loading…")}</p>}
            error={
              <p role="alert">
                {t("โหลดงานไม่ได้", "Task could not be loaded")}
              </p>
            }
            mutationOptions={{
              onSuccess: () => {
                notify(t("บันทึกงานแล้ว", "Task saved"), { type: "success" });
                onClose();
                refresh();
              },
            }}
          >
            <Form className="at-edit ddc-record-form" disabled={!!adminView}>
              {adminView && (
                <p role="status">
                  {t("โหมดดูอย่างเดียว", "Read-only preview")}
                </p>
              )}
              <div className="ddc-entry-grid grid grid-cols-2 gap-x-6 gap-y-4">
                {fields
                  .filter((f) => !f.readOnly)
                  .map((f) => (
                    <div
                      key={f.source}
                      className={f.wide ? "col-span-full" : "min-w-0"}
                    >
                      <FieldInput field={f} />
                    </div>
                  ))}
              </div>
              <EditorActions state={state} cancel={cancel} />
            </Form>
          </EditBase>
        </div>
      </DialogContent>
    </Dialog>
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
  const owners = useOwners([row]);
  const task = useTaskText()(row);
  const [editing, setEditing] = useState(false);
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
        <div className="at-id">
          {task.id && <b>{task.id}</b>}
          <span>{task.kind}</span>
          <span>#{row.id}</span>
        </div>
        <Status row={row} />
      </header>
      <h2>{task.head}</h2>
      {task.body && (
        <section className="at-note">
          <h3>
            <ListChecks size={19} />
            {task.noteLabel}
          </h3>
          <p>{task.body}</p>
        </section>
      )}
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
            <Owner row={row} owners={owners} />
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
            <Link
              className="at-primary"
              to={path}
              data-no-preview
              onClick={(e) => {
                if (
                  e.button !== 0 ||
                  e.ctrlKey ||
                  e.shiftKey ||
                  e.altKey ||
                  e.metaKey
                )
                  return;
                e.preventDefault();
                setEditing(true);
              }}
            >
              <Pencil size={17} />
              {t("แก้ไขงานและสถานะ", "Edit task and status")}
            </Link>
            {editing && (
              <TaskEditor id={row.id} onClose={() => setEditing(false)} />
            )}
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
      <DialogContent
        className={id == null ? "at-modal" : "at-modal at-single"}
        aria-describedby={undefined}
        showCloseButton={false}
      >
        <div className="at-bar">
          {id != null && back ? (
            <button className="at-back" type="button" onClick={back} autoFocus>
              <ArrowLeft size={18} />
              {t("กลับรายการ", "Back to tasks")}
            </button>
          ) : (
            <ClipboardList size={22} aria-hidden />
          )}
          <DialogTitle>
            {id == null ? title : t("รายละเอียดงานติดตาม", "Task details")}
          </DialogTitle>
          <DialogClose aria-label={t("ปิด", "Close")}>
            <X size={19} />
          </DialogClose>
        </div>
        {children}
        {id != null && (
          <div className="at-pane">
            <CanAccess
              resource={resource}
              action="show"
              accessDenied={<p>{t("ไม่มีสิทธิ์ดูงาน", "No access")}</p>}
            >
              <TaskRead id={id} />
            </CanAccess>
          </div>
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
  hidden,
}: {
  filter: Filter;
  hidden: boolean;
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
  const taskData = useTaskData(rows);
  const { today, owners, customers } = taskData;
  const [query, setQuery] = useState("");
  const [scope, setScope] = useState("all");
  const position = useRef<Position | undefined>(undefined);
  if (hidden) return null;
  if (error)
    return (
      <button onClick={() => void refetch()}>
        {t("ลองอีกครั้ง", "Retry")}
      </button>
    );
  if (isPending) return <p role="status">{t("กำลังโหลด…", "Loading…")}</p>;
  const text = query.trim().toLocaleLowerCase();
  const matching = !text
    ? rows
    : rows.filter((row) =>
        [
          "#" + row.id,
          row.description,
          customers.get(String(row.company_id)),
          owners.name(row),
        ].some(
          (value) => value && String(value).toLocaleLowerCase().includes(text),
        ),
      );
  const late = matching.filter(
    (row) => isOpen(row) && validDay(row.due_date) && row.due_date < today,
  );
  const unassigned = matching.filter(owners.unassigned);
  const groups = [
    { key: "all", title: t("ทั้งหมด", "All"), rows: matching },
    ...(!validDay(before)
      ? [{ key: "late", title: t("เกินกำหนด", "Overdue"), rows: late }]
      : []),
    {
      key: "unassigned",
      title: t("ยังไม่มอบหมาย", "Unassigned"),
      rows: unassigned,
    },
  ];
  const shown = groups.find((group) => group.key === scope)?.rows ?? matching;
  const linkFilter =
    scope === "all" && !text
      ? filter
      : {
          ...filter,
          "id@in": "(" + shown.map((row) => row.id).join(",") + ")",
        };
  return (
    <>
      <div className="at-filters">
        <div
          className="at-tabs"
          role="group"
          aria-label={t("กรองงาน", "Filter tasks")}
        >
          {groups.map((group) => (
            <button
              type="button"
              key={group.key}
              data-scope={group.key}
              aria-pressed={scope === group.key}
              onClick={() => {
                position.current = undefined;
                setScope(group.key);
              }}
            >
              {group.title} <b>{group.rows.length}</b>
            </button>
          ))}
        </div>
        <label className="at-search">
          <Search size={18} aria-hidden />
          <input
            type="search"
            value={query}
            onChange={(e) => {
              position.current = undefined;
              setQuery(e.target.value);
            }}
            aria-label={t(
              "ค้นหางาน ลูกค้า หรือผู้รับผิดชอบ",
              "Search tasks, customers or owners",
            )}
            placeholder={t(
              "ค้นหางาน ลูกค้า หรือผู้รับผิดชอบ",
              "Search tasks, customers or owners",
            )}
          />
        </label>
        <Link
          to={
            "/action_items?filter=" +
            encodeURIComponent(JSON.stringify(linkFilter)) +
            "&page=1&displayedFilters=%7B%7D"
          }
          data-no-preview
        >
          <ExternalLink size={17} />
          {t("เปิดหน้าเต็ม", "Full page")}
        </Link>
      </div>
      <span role="status" className="sr-only">
        {shown.length} {t("รายการ", "tasks")}
      </span>
      {shown.length ? (
        <Tasks
          key={scope}
          rows={shown}
          select={select}
          data={taskData}
          position={position}
        />
      ) : (
        <div className="at-empty">
          {t("ไม่พบงานตามเงื่อนไข", "No matching tasks")}
          {(scope !== "all" || query) && (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setScope("all");
              }}
            >
              {t("ล้างตัวกรอง", "Clear filters")}
            </button>
          )}
        </div>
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
        <TaskResults filter={filter} select={setId} hidden={id != null} />
      </CanAccess>
    </Modal>
  );
}
export function ActionTracker({ children }: { children: ReactNode }) {
  const t = useText();
  const [full, setFull] = useState(false),
    [id, setId] = useState<Identifier>();
  const { data = [], isPending, error } = useListContext();
  const taskData = useTaskData(data);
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
      {full ? children : <Tasks rows={data} select={setId} data={taskData} />}
      {id != null && (
        <ActionItemDialog id={id} onClose={() => setId(undefined)} />
      )}
    </>
  );
}
