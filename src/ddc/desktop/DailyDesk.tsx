import { isSuperAdmin } from "../layout/navAccess";
import { useBangkokDate } from "../features/useFollowUps";
import { useState } from "react";
import {
  CanAccess,
  useGetList,
  useCanAccess,
  useGetIdentity,
  type RaRecord,
} from "ra-core";
import { Link } from "react-router";
import {
  BookOpen,
  CalendarDays,
  CalendarPlus,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Clock3,
  FilePlus,
  FlaskConical,
  Handshake,
  History,
  List,
  Phone,
  Plus,
  ScrollText,
  ShoppingCart,
  Truck,
  TriangleAlert,
  UserPlus,
  Users,
  Zap,
} from "lucide-react";
import { reviewState, validReview } from "../domain/followUp";
import {
  activityDay,
  shiftDate,
  startOfDay,
} from "../features/field/fieldOverview";
import { useRows } from "../features/useFollowUps";
import { dateText, useText } from "../features/fulfillment/presentation";
import { weekBounds } from "../features/visits/visitsLogic";
import "./daily.css";

const time = (stamp: string) =>
  new Date(stamp).toLocaleTimeString("en-GB", {
    timeZone: "Asia/Bangkok",
    hour: "2-digit",
    minute: "2-digit",
  });
function useAppointments(from: string, to: string, mine?: boolean) {
  const { identity } = useGetIdentity();
  const { canAccess } = useCanAccess({
    resource: "activities",
    action: "list",
  });
  const query = useGetList<RaRecord>(
    "activities",
    {
      filter: {
        "start_at@gte": startOfDay(from),
        "start_at@lt": startOfDay(shiftDate(to, 1)),
        ...(mine && identity ? { sales_id: identity.id } : {}),
      },
      sort: { field: "start_at", order: "ASC" },
      pagination: { page: 1, perPage: 1000 },
    },
    { enabled: !!canAccess },
  );
  return { ...query, allowed: canAccess };
}
function kindOf(event: RaRecord) {
  const name = String(event.activity_type_code || "") + " " + event.subject;
  if (/shipping|delivery|จัดส่ง|ส่งมอบ/i.test(name)) return "shipping";
  if (/โทร|call|phone/i.test(name)) return "call";
  if (/visit|เข้าพบ|เยี่ยม/i.test(name)) return "visit";
  return "other";
}
const icons = {
  shipping: Truck,
  visit: Users,
  call: Phone,
  other: CalendarDays,
};
function Activity({ event }: { event: RaRecord }) {
  const kind = kindOf(event),
    Icon = icons[kind],
    t = useText();
  return (
    <Link
      to={`/activities/${event.id}/show`}
      className="day-event"
      data-kind={kind}
      data-cancelled={event.status === "cancelled"}
    >
      <Icon />
      <span>
        <small>
          {time(event.start_at)}
          {event.end_at ? " – " + time(event.end_at) : ""}
        </small>
        <strong>{event.subject || "#" + event.id}</strong>
        {event.status === "cancelled" && (
          <small>{t("ยกเลิก", "Cancelled")}</small>
        )}
      </span>
    </Link>
  );
}
function NewActivity() {
  const t = useText();
  return (
    <CanAccess resource="activities" action="create">
      <Link className="ag-primary" to="/activities/create">
        <Plus />
        {t("สร้างกิจกรรม", "Create activity")}
      </Link>
    </CanAccess>
  );
}
type Task = {
  title: string;
  detail: string;
  due: string;
  status: string;
  url: string;
  kind: "request" | "task" | "order";
  companyId?: string;
  id: string;
};
export function DailyDesk({
  entries,
  today,
  errors,
  loading,
  canRequest,
}: {
  entries: Task[];
  today: string;
  errors: string[];
  loading: boolean;
  canRequest: boolean;
}) {
  const t = useText();
  const { identity } = useGetIdentity();
  const allActions = isSuperAdmin(identity?.roleKey);
  const [scope, setScope] = useState("all"),
    [day, setDay] = useState(today);
  const activities = useAppointments(day, day);
  const todays = useAppointments(today, today);
  const { canAccess: samplesAllowed } = useCanAccess({
    resource: "customer_samples",
    action: "list",
  });
  const samples = useRows("customer_samples", !!samplesAllowed),
    reviews = useRows("activities", !!samplesAllowed && !!activities.allowed);
  const review = reviewState(samples.data ?? [], reviews.data ?? []);
  const waiting = samples.data?.filter((item) => {
    const result = review.bySample.get(String(item.id))?.trial_review;
    return (
      !review.archived.has(String(item.id)) &&
      (!validReview(result) || !["failed", "passed"].includes(result.status))
    );
  });
  const late = entries.filter((e) => e.due && e.due < today);
  const due = entries.filter((e) => e.due === today);
  const shown = scope === "late" ? late : scope === "today" ? due : entries;
  const tiles = [
    {
      Icon: CalendarDays,
      title: t("งานวันนี้", "Due today"),
      value: due.length,
      to: "/calendar?view=today",
    },
    {
      Icon: TriangleAlert,
      title: t("เกินกำหนด", "Overdue"),
      value: late.length,
      to: "/calendar?view=overdue",
    },
    {
      Icon: Handshake,
      title: t("นัดเข้าพบวันนี้", "Visits today"),
      value: todays.allowed
        ? todays.data?.filter(
            (a) => kindOf(a) === "visit" && a.status !== "cancelled",
          ).length
        : undefined,
      to: "/calendar?todayVisits=1",
    },
    {
      Icon: FlaskConical,
      title: t("รอผลตัวอย่าง", "Pending samples"),
      value: samplesAllowed && reviews.data ? waiting?.length : undefined,
      to:
        "/customer_samples?filter=" +
        encodeURIComponent(
          JSON.stringify({
            "id@in":
              "(" + (waiting?.map((row) => row.id).join(",") || "-1") + ")",
          }),
        ),
    },
  ];
  const quick = [
    {
      Icon: CalendarPlus,
      title: t("สร้างกิจกรรม", "Add activity"),
      resource: "activities",
    },
    {
      Icon: UserPlus,
      title: t("เพิ่มลูกค้า", "Add customer"),
      resource: "companies",
    },
    {
      Icon: FilePlus,
      title: t("สร้างใบเสนอราคา", "New quotation"),
      resource: "quotations",
    },
    {
      Icon: ShoppingCart,
      title: t("สร้างคำขอ SO", "New SO request"),
      resource: "request",
    },
    {
      Icon: FlaskConical,
      title: t("บันทึกตัวอย่าง", "Add sample"),
      resource: "customer_samples",
    },
    {
      Icon: ScrollText,
      title: t("บันทึกผลเข้าพบ", "Log visit"),
      resource: "activities",
      url: "/field-visit",
    },
  ];
  return (
    <div className="ag-layout day-desk">
      <header className="ag-head">
        <h1 className="ag-title">{t("งานของฉัน", "My work")}</h1>
        <Link to="/work?full=1" className="ag-alt">
          <List />
          {t("ศูนย์งาน", "Work center")}
        </Link>
        <NewActivity />
      </header>
      {errors.length > 0 && (
        <p role="alert">
          {t("โหลดข้อมูลไม่ครบ", "Incomplete data")} · {errors.join(", ")}{" "}
          <Link className="underline" to="/work?full=1">
            {t("ตรวจสอบ", "Review")}
          </Link>
        </p>
      )}
      <section className="day-tiles">
        {tiles.map(({ Icon, title, value, to }, index) => {
          const body = (
            <>
              <Icon />
              <span>
                {title}
                <strong>
                  {loading || value == null || (index < 2 && errors.length)
                    ? "—"
                    : value}
                </strong>
              </span>
            </>
          );
          return index < 2 ? (
            <button
              type="button"
              className="ag-card"
              key={title}
              onClick={() => setScope(index === 0 ? "today" : "late")}
            >
              {body}
            </button>
          ) : value == null ? (
            <div key={title} className="ag-card">
              {body}
            </div>
          ) : (
            <Link key={title} to={to} className="ag-card">
              {body}
            </Link>
          );
        })}
      </section>
      <div className="day-middle">
        <section className="ag-card">
          <div className="ag-flex">
            <h2 className="ag-caption mr-auto">
              <CheckSquare />
              {t("งานสำคัญที่ต้องดำเนินการ", "Priority tasks")}
            </h2>
            <div className="day-tabs">
              {[
                [t("ทั้งหมด", "All"), "all", entries.length],
                [t("เกินกำหนด", "Overdue"), "late", late.length],
                [t("วันนี้", "Today"), "today", due.length],
              ].map(([name, key, n]) => (
                <button
                  key={key}
                  type="button"
                  aria-pressed={scope === key}
                  onClick={() => setScope(String(key))}
                >
                  {name} ({n})
                </button>
              ))}
            </div>
          </div>
          {allActions && (
            <nav
              className="mt-3 flex flex-wrap gap-2"
              aria-label={t("งานขายและทีม", "Sales and team actions")}
            >
              {canRequest && (
                <>
                  <Link
                    className="day-inspect"
                    to="/fulfillment?tab=requests&queue=mine"
                  >
                    {t("คำขอ SO ของฉัน", "My SO requests")}
                  </Link>
                  <Link
                    className="day-inspect"
                    to="/fulfillment?tab=requests&queue=awaiting"
                  >
                    {t("ยืนยัน Actual", "Confirm Actual")}
                  </Link>
                  <Link
                    className="day-inspect"
                    to="/fulfillment?tab=requests&queue=cocheck"
                  >
                    {t("ตรวจร่วม SO", "Co-check SO")}
                  </Link>
                </>
              )}
              <Link className="day-inspect" to="/calendar?view=unassigned">
                {t("มอบหมายงานทีม", "Assign team work")}
              </Link>
            </nav>
          )}
          <div className="day-scroll">
            {shown.map((e) => {
              const late = !!e.due && e.due < today,
                Icon = late
                  ? TriangleAlert
                  : e.kind === "order"
                    ? Truck
                    : e.kind === "request"
                      ? ClipboardCheck
                      : CalendarDays;
              const line = (
                <Link
                  key={e.kind + e.id}
                  to={e.url}
                  className="day-task"
                  data-late={late}
                >
                  <Icon />
                  <span>
                    <strong>{e.title}</strong>
                    <small>{e.detail}</small>
                  </span>
                  <b>
                    {e.status}
                    {e.due && <small>{dateText(e.due, t)}</small>}
                  </b>
                  <span className="day-inspect">
                    {t("ดูรายละเอียด", "View")}
                    <ChevronRight />
                  </span>
                </Link>
              );
              if (!allActions || e.kind !== "task" || !e.companyId) return line;
              const company = encodeURIComponent(e.companyId);
              return (
                <div key={e.kind + e.id} className="day-team-task">
                  {line}
                  <div className="flex flex-wrap gap-2">
                    <Link
                      className="day-inspect"
                      to={"/field-visit?companyId=" + company}
                    >
                      {t("เช็กอิน", "Check in")}
                    </Link>
                    <Link
                      className="day-inspect"
                      to={"/companies/" + company + "/show"}
                    >
                      {t("ดูลูกค้า", "Customer")}
                    </Link>
                  </div>
                </div>
              );
            })}
            {!shown.length && (
              <p className="day-message">
                {loading
                  ? t("กำลังโหลด", "Loading")
                  : t("ไม่มีรายการในหมวดนี้", "No items for this filter")}
                {!loading && scope !== "all" && (
                  <button
                    type="button"
                    className="day-inspect ml-2"
                    onClick={() => setScope("all")}
                  >
                    {t("ดูงานทั้งหมด", "View all tasks")}
                  </button>
                )}
              </p>
            )}
          </div>
        </section>
        <section className="ag-card">
          <div className="ag-flex">
            <h2 className="ag-caption mr-auto">
              <CalendarDays />
              {day === today
                ? t("ตารางงานวันนี้", "Today’s agenda")
                : t("ตารางงาน", "Agenda")}
            </h2>
            <div className="day-tabs">
              <button
                aria-label="Previous day"
                onClick={() => setDay(shiftDate(day, -1))}
              >
                <ChevronLeft />
              </button>
              <button
                title={t("วันนี้", "Today")}
                onClick={() => setDay(today)}
              >
                {dateText(day, t)}
              </button>
              <button
                aria-label="Next day"
                onClick={() => setDay(shiftDate(day, 1))}
              >
                <ChevronRight />
              </button>
            </div>
          </div>
          <div className="day-scroll">
            {activities.allowed &&
              activities.data?.map((a) => (
                <div key={a.id} className="day-slot">
                  <time>{time(a.start_at)}</time>
                  <Activity event={a} />
                </div>
              ))}
            {!activities.data?.length && (
              <p className="day-message">
                {!activities.allowed || activities.error
                  ? t("ไม่สามารถแสดงตารางงาน", "Agenda unavailable")
                  : activities.isPending
                    ? t("กำลังโหลด", "Loading")
                    : t("ไม่มีนัดหมายในวันนี้", "No appointments on this date")}
              </p>
            )}
          </div>
        </section>
      </div>
      <section className="ag-card">
        <h2 className="ag-caption">
          <Zap />
          {t("ทางลัด", "Shortcuts")}
        </h2>
        <div className="day-links">
          {quick.map(({ Icon, title, resource, url }) => {
            const link = (
              <Link
                to={
                  resource === "request"
                    ? "/fulfillment?tab=requests&new=1"
                    : (url ?? "/" + resource + "/create")
                }
                key={title}
              >
                <Icon />
                {title}
              </Link>
            );
            return resource === "request" ? (
              canRequest ? (
                link
              ) : null
            ) : (
              <CanAccess resource={resource} action="create" key={title}>
                {link}
              </CanAccess>
            );
          })}
          <Link to="/work?step=01.01">
            <BookOpen />
            {t("คู่มือขั้นตอนงาน", "Workflow guide")}
          </Link>
        </div>
      </section>
    </div>
  );
}

export function VisitsToday() {
  const day = useBangkokDate();
  const t = useText();
  const { error, isPending, allowed, data, refetch } = useAppointments(
    day,
    day,
  );
  const visits =
    data?.filter((a) => kindOf(a) === "visit" && a.status !== "cancelled") ??
    [];
  return (
    <section className="day-desk space-y-3">
      <div className="flex justify-between items-center">
        <h2 className="ag-caption">
          {t("นัดเข้าพบวันนี้", "Visits today")} · {day}
        </h2>
        <NewActivity />
      </div>
      {error || !allowed ? (
        <button
          disabled={!allowed}
          className="ag-alt"
          onClick={() => void refetch()}
        >
          {t("โหลดตารางไม่ได้", "Agenda unavailable")}
        </button>
      ) : isPending ? (
        <p role="status">{t("กำลังอ่าน…", "Loading…")}</p>
      ) : visits.length ? (
        visits.map((event) => <Activity key={event.id} event={event} />)
      ) : (
        <p role="status">{t("ไม่มีนัดเข้าพบวันนี้", "No visits today")}</p>
      )}
    </section>
  );
}

export function WeeklySchedule({ today }: { today: string }) {
  const t = useText();
  const [day, setDay] = useState(today),
    [mine, setMine] = useState(false);
  const { start, end } = weekBounds(day);
  const {
    data = [],
    isPending,
    error,
    allowed,
    refetch,
  } = useAppointments(start, end, mine);
  const days = Array.from({ length: 7 }, (_, i) => shiftDate(start, i));
  const [kind, setKind] = useState("all");
  const { canAccess: canSchedule } = useCanAccess({
    resource: "activities",
    action: "create",
  });
  const timed = data
    .filter((a) => kind === "all" || kindOf(a) === kind)
    .map((a) => ({
      event: a,
      day: activityDay(a.start_at),
      hour: Number(time(a.start_at).slice(0, 2)),
    }));
  const from = Math.min(9, ...timed.map((x) => x.hour)),
    to = Math.max(16, ...timed.map((x) => x.hour));
  const hours = Array.from({ length: to - from + 1 }, (_, i) => from + i);
  const weekend = timed.some((a) => a.day > days[4]);
  const [showWeekend, weekends] = useState(false);
  const columns = showWeekend || weekend ? days : days.slice(0, 5);
  return (
    <div className="ag-layout day-desk">
      <header className="ag-head">
        <h1 className="ag-title">{t("ปฏิทินกิจกรรม", "Activity calendar")}</h1>
        <Link className="ag-alt" to="/calendar?view=today">
          {t("งานวันนี้", "Today's list")}
        </Link>
        <NewActivity />
      </header>
      <section className="ag-card week-filters">
        <div className="ag-flex">
          <div className="day-tabs">
            <button
              aria-label="Previous week"
              onClick={() => setDay(shiftDate(day, -7))}
            >
              <ChevronLeft />
            </button>
            <strong>
              {dateText(start, t)} – {dateText(columns.at(-1)!, t)}
            </strong>
            <button
              aria-label="Next week"
              onClick={() => setDay(shiftDate(day, 7))}
            >
              <ChevronRight />
            </button>
          </div>
          <button className="ag-alt" onClick={() => setDay(today)}>
            {t("วันนี้", "Today")}
          </button>
          <nav className="day-tabs ml-auto">
            <Link aria-current="page" to="/calendar">
              <CalendarDays />
              {t("สัปดาห์", "Week")}
            </Link>
            <Link to="/calendar?period=month">
              <CalendarDays />
              {t("เดือน", "Month")}
            </Link>
            <Link to="/calendar?mode=list">
              <List />
              {t("รายการ", "List")}
            </Link>
            <Link to="/timeline">
              <History />
              {t("ไทม์ไลน์", "Timeline")}
            </Link>
          </nav>
        </div>
        <div className="ag-flex">
          <strong>{t("ประเภทกิจกรรม", "Activity type")}</strong>
          <button
            type="button"
            className="week-choice"
            aria-pressed={kind === "all"}
            onClick={() => setKind("all")}
          >
            {t("ทั้งหมด", "All")}
          </button>
          <button
            type="button"
            className="week-choice"
            data-kind="visit"
            aria-pressed={kind === "visit"}
            onClick={() => setKind(kind === "visit" ? "all" : "visit")}
          >
            <Users />
            {t("เข้าพบลูกค้า", "Visit")}
          </button>
          <button
            type="button"
            className="week-choice"
            data-kind="call"
            aria-pressed={kind === "call"}
            onClick={() => setKind(kind === "call" ? "all" : "call")}
          >
            <Phone />
            {t("โทรติดตาม", "Call")}
          </button>
          <button
            type="button"
            className="week-choice"
            data-kind="shipping"
            aria-pressed={kind === "shipping"}
            onClick={() => setKind(kind === "shipping" ? "all" : "shipping")}
          >
            <Truck />
            {t("การจัดส่ง", "Shipping")}
          </button>
          <button
            type="button"
            className="week-choice"
            data-kind="other"
            aria-pressed={kind === "other"}
            onClick={() => setKind(kind === "other" ? "all" : "other")}
          >
            <CalendarDays />
            {t("อื่น ๆ", "Other")}
          </button>
          <label className="ml-auto">
            <input
              type="checkbox"
              checked={mine}
              onChange={(e) => setMine(e.target.checked)}
            />{" "}
            {t("เฉพาะของฉัน", "Mine only")}
          </label>
          <label>
            <input
              type="checkbox"
              checked={weekend || showWeekend}
              disabled={weekend}
              onChange={(e) => weekends(e.target.checked)}
            />{" "}
            {t("เสาร์–อาทิตย์", "Weekend")}
          </label>
        </div>
      </section>
      {!allowed || error ? (
        <button onClick={() => void refetch()} disabled={!allowed}>
          {t("ไม่สามารถแสดงตารางงาน", "Schedule unavailable")}
        </button>
      ) : isPending ? (
        <p role="status">{t("กำลังโหลด", "Loading")}</p>
      ) : (
        <div className="ag-card week-grid">
          <table>
            <thead>
              <tr>
                <th>
                  <Clock3 />
                </th>
                {columns.map((key) => (
                  <th key={key} data-current={key === today}>
                    {new Date(startOfDay(key)).toLocaleDateString(
                      t("th-TH", "en-US"),
                      { weekday: "long", timeZone: "Asia/Bangkok" },
                    )}
                    <small>{dateText(key, t)}</small>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {hours.map((hour) => (
                <tr key={hour}>
                  <th>{String(hour).padStart(2, "0")}:00</th>
                  {columns.map((key) => (
                    <td key={key} data-current={key === today}>
                      {canSchedule && (
                        <Link
                          className="week-add"
                          title={
                            t("สร้างกิจกรรม", "Create activity") +
                            " · " +
                            key +
                            " " +
                            hour +
                            ":00"
                          }
                          aria-label={
                            t("สร้างกิจกรรม", "Create activity") +
                            " " +
                            key +
                            " " +
                            hour +
                            ":00"
                          }
                          to={
                            "/activities/create?source=" +
                            encodeURIComponent(
                              JSON.stringify({
                                start_at: new Date(
                                  key +
                                    "T" +
                                    String(hour).padStart(2, "0") +
                                    ":00:00+07:00",
                                ).toISOString(),
                                end_at: new Date(
                                  Date.parse(
                                    key +
                                      "T" +
                                      String(hour).padStart(2, "0") +
                                      ":00:00+07:00",
                                  ) + 3600000,
                                ).toISOString(),
                              }),
                            )
                          }
                        >
                          <Plus />
                        </Link>
                      )}
                      {timed
                        .filter((a) => a.day === key && a.hour === hour)
                        .map(({ event }) => (
                          <Activity key={event.id} event={event} />
                        ))}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          {!timed.length && (
            <p className="day-message">
              {t("ไม่มีนัดหมายในสัปดาห์นี้", "No appointments this week")}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
