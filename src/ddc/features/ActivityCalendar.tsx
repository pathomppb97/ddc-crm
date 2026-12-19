import { DesignSlots } from "@/ddc/pages/pageDesign";
import { useContext, useMemo, useRef, useState } from "react";
import {
  DataProviderContext,
  useCanAccess,
  useRefresh,
  useNotify,
  useGetList,
  useGetIdentity,
  useTranslate,
} from "ra-core";
import { Link, useSearchParams } from "react-router";
import { ChevronLeft, ChevronRight, Plus, UserRoundPlus } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { remoteWorkspaceEnabled } from "../providers/remoteWorkspace";
import {
  assignFollowUp,
  canOwnFollowUp,
  FollowUpChanged,
  referenceRole,
  staffLabel,
  unassignedFollowUps,
  type Employee,
  type FollowUp,
} from "./followUpAssignment";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useDdcLocale } from "../ui/labels";
import { SalesQueue } from "./SalesQueue";
import { useBangkokDate } from "./useFollowUps";
import { FollowUpsPanel } from "./visits/FollowUpsPanel";
import { ActivityAgendaList } from "./visits/ActivityAgendaList";
import { COVERAGE_LIMIT, rankCoverage } from "./visits/visitsLogic";
import {
  activityDay,
  calendarDays,
  shiftDate,
  shiftMonth,
  startOfDay,
} from "./field/fieldOverview";
import "./field/field-workspace.css";

/**
 * Month calendar of visits and activities, with overdue follow-ups and
 * customer coverage (customers without a completed activity in 90 days).
 */
export const ActivityCalendar = () => {
  const translate = useTranslate();
  const locale = useDdcLocale();
  const { identity } = useGetIdentity();
  const { canAccess: canVisit } = useCanAccess({
    resource: "activities",
    action: "create",
  });
  const todayKey = useBangkokDate();
  const [params] = useSearchParams();
  const view = params.get("view");
  const [selectedDay, setSelectedDay] = useState(todayKey);
  const [month, setMonth] = useState(todayKey);
  const [customerQuery, setCustomerQuery] = useState("");
  const th = locale === "th";
  const goToMonth = (next: string) => {
    setMonth(next);
    setSelectedDay(next);
  };
  const [mineOnly, setMineOnly] = useState(false);
  const [showAllCoverage, setShowAllCoverage] = useState(false);
  const [coverageTab, setCoverageTab] = useState<"uncovered" | "covered">(
    "uncovered",
  );
  const days = useMemo(() => calendarDays(month), [month]);
  const filter = {
    "start_at@gte": startOfDay(days[0]),
    "start_at@lt": startOfDay(shiftDate(days[41], 1)),
    ...(mineOnly && identity ? { sales_id: identity.id } : {}),
  };
  const {
    data: activities = [],
    isPending,
    isError,
    refetch,
  } = useGetList("activities", {
    filter,
    pagination: { page: 1, perPage: 1000 },
    sort: { field: "start_at", order: "ASC" },
  });

  const sinceLabel = shiftDate(todayKey, -90);
  const {
    data: companies = [],
    isError: companiesError,
    isPending: companiesPending,
  } = useGetList("companies", {
    pagination: { page: 1, perPage: 2000 },
    sort: { field: "name", order: "ASC" },
  });
  const {
    data: recent = [],
    isError: coverageError,
    isPending: coveragePending,
  } = useGetList("activities", {
    filter: {
      status: "completed",
      "start_at@gte": startOfDay(sinceLabel),
      "start_at@lt": startOfDay(shiftDate(todayKey, 1)),
      ...(mineOnly && identity ? { sales_id: identity.id } : {}),
    },
    pagination: { page: 1, perPage: 5000 },
    sort: { field: "start_at", order: "DESC" },
  });

  const byDay = useMemo(() => {
    const map = new Map<string, typeof activities>();
    for (const activity of activities) {
      const key = activityDay(activity.start_at);
      map.set(key, [...(map.get(key) ?? []), activity]);
    }
    return map;
  }, [activities]);
  const coveredIds = useMemo(
    () =>
      new Set(
        recent
          .filter((a) => a.company_id != null)
          .map((a) => String(a.company_id)),
      ),
    [recent],
  );
  const coveredCompanies = useMemo(
    () => companies.filter((c) => coveredIds.has(String(c.id))),
    [companies, coveredIds],
  );
  const uncovered = useMemo(
    () => companies.filter((c) => !coveredIds.has(String(c.id))),
    [companies, coveredIds],
  );

  const localeTag = th ? "th-TH" : "en-GB";
  const formatDay = (key: string, options: Intl.DateTimeFormatOptions) =>
    new Date(key + "T00:00:00Z").toLocaleDateString(localeTag, {
      ...options,
      timeZone: "UTC",
    });
  const time = (start: string) =>
    new Date(start).toLocaleTimeString(localeTag, {
      timeZone: "Asia/Bangkok",
      hour: "2-digit",
      minute: "2-digit",
    });
  const agenda = byDay.get(selectedDay) ?? [];
  const coverageMatches = (
    coverageTab === "covered" ? coveredCompanies : uncovered
  ).filter((company) =>
    [company.name, company.customer_code].some((value) =>
      String(value ?? "")
        .toLowerCase()
        .includes(customerQuery.trim().toLowerCase()),
    ),
  );
  // Top-20 ranked by default; a search or "ดูทั้งหมด" shows every match.
  const coverageAll = showAllCoverage || customerQuery.trim() !== "";
  const coverageList = rankCoverage(coverageMatches, coverageAll);
  const coverageReady =
    !companiesPending && !coveragePending && !companiesError && !coverageError;
  const names = new Map(
    companies.map((company) => [String(company.id), company.name]),
  );
  if (remoteWorkspaceEnabled && view)
    return (
      <div className="field-workspace field-calendar">
        <SalesQueue key={view} view={view} />
        {view === "unassigned" && <UnassignedFollowUps names={names} />}
      </div>
    );
  return (
    <div className="field-workspace field-calendar">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1>{th ? "ปฏิทินกิจกรรม" : "Activity calendar"}</h1>
        {remoteWorkspaceEnabled && (
          <Link
            className="font-semibold text-primary underline"
            to="/calendar?view=today"
          >
            {th ? "รายการงานวันนี้" : "Today's list"}
          </Link>
        )}
        <div className="flex flex-wrap items-center gap-3">
          <label className="field-check">
            <input
              type="checkbox"
              checked={mineOnly}
              disabled={!identity}
              onChange={(event) => setMineOnly(event.target.checked)}
            />
            {translate("ddc.calendar.mine_only")}
          </label>
          {canVisit && (
            <Button
              nativeButton={false}
              render={<Link to="/activities/create" />}
            >
              <Plus className="size-4" aria-hidden="true" />
              {translate("ddc.calendar.plan_visit")}
            </Button>
          )}
        </div>
      </header>
      <div className="field-calendar-grid">
        <Card className="self-start">
          <CardHeader>
            <div className="calendar-toolbar">
              <Button
                variant="outline"
                size="icon"
                aria-label={translate("ddc.calendar.previous")}
                onClick={() => goToMonth(shiftMonth(month, -1))}
              >
                <ChevronLeft className="size-4" />
              </Button>
              <CardTitle aria-live="polite">
                {formatDay(month, { month: "long", year: "numeric" })}
              </CardTitle>
              <Button
                variant="outline"
                size="icon"
                aria-label={translate("ddc.calendar.next")}
                onClick={() => goToMonth(shiftMonth(month, 1))}
              >
                <ChevronRight className="size-4" />
              </Button>
              <Button
                variant="outline"
                className="ml-auto"
                onClick={() => goToMonth(todayKey)}
              >
                {th ? "วันนี้" : "Today"}
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {isError && (
              <div role="alert" className="field-results">
                {th ? "โหลดกิจกรรมไม่สำเร็จ" : "Could not load activities."}
                <button type="button" onClick={() => void refetch()}>
                  {th ? "ลองอีกครั้ง" : "Retry"}
                </button>
              </div>
            )}
            <div className="md:hidden">
              <ActivityAgendaList
                from={startOfDay(days[0])}
                to={startOfDay(shiftDate(days[41], 1))}
                salesId={mineOnly && identity ? identity.id : undefined}
              />
            </div>
            <div className="hidden md:block">
              <div className="calendar-month" aria-busy={isPending}>
                {days.slice(0, 7).map((key) => (
                  <span key={key}>{formatDay(key, { weekday: "short" })}</span>
                ))}
                {days.map((key) => {
                  const events = byDay.get(key) ?? [];
                  const label = formatDay(key, { dateStyle: "full" });
                  return (
                    <div
                      key={key}
                      className="calendar-cell"
                      data-dim={key.slice(0, 7) !== month.slice(0, 7)}
                      data-selected={key === selectedDay}
                    >
                      <button
                        type="button"
                        aria-label={
                          label +
                          (events.length
                            ? th
                              ? ` มี ${events.length} กิจกรรม`
                              : `, ${events.length} activities`
                            : "")
                        }
                        aria-current={key === todayKey ? "date" : undefined}
                        aria-pressed={key === selectedDay}
                        onClick={() => setSelectedDay(key)}
                      >
                        <span>{Number(key.slice(-2))}</span>
                        {events.length > 0 && <strong>{events.length}</strong>}
                      </button>
                      {events.slice(0, 2).map((event) => (
                        <Link
                          key={event.id}
                          to={`/activities/${event.id}/show`}
                          className={
                            event.status === "completed"
                              ? "ddc-cal-event-done"
                              : event.status === "cancelled"
                                ? "ddc-cal-event-cancelled"
                                : "ddc-cal-event-open"
                          }
                          title={event.subject}
                        >
                          {time(event.start_at)} {event.subject}
                        </Link>
                      ))}
                    </div>
                  );
                })}
              </div>
              <section
                className="calendar-agenda"
                aria-live="polite"
                aria-busy={isPending}
              >
                <h2>
                  {formatDay(selectedDay, {
                    weekday: "long",
                    day: "numeric",
                    month: "long",
                  })}
                </h2>
                {isPending ? (
                  <p>{th ? "กำลังโหลดกิจกรรม…" : "Loading activities…"}</p>
                ) : (
                  !isError &&
                  !agenda.length && (
                    <p>
                      {th
                        ? "ไม่มีนัดหมายในวันนี้"
                        : "No activities on this date."}
                    </p>
                  )
                )}
                {agenda.map((event) => (
                  <Link key={event.id} to={`/activities/${event.id}/show`}>
                    <time dateTime={event.start_at}>
                      {time(event.start_at)}
                    </time>
                    <span>
                      {event.subject ||
                        names.get(String(event.company_id)) ||
                        (th ? "ดูกิจกรรม" : "View activity")}
                      {event.subject && event.company_id != null && (
                        <small>{names.get(String(event.company_id))}</small>
                      )}
                    </span>
                    <ChevronRight className="size-4" aria-hidden="true" />
                  </Link>
                ))}
              </section>
            </div>
          </CardContent>
        </Card>
        <div className="flex flex-col gap-4">
          {remoteWorkspaceEnabled && !mineOnly && (
            <UnassignedFollowUps names={names} />
          )}
          <DesignSlots page="calendar">
            <FollowUpsPanel />
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">
                  {translate("ddc.calendar.coverage")}{" "}
                  {coverageReady &&
                    `(${coveredCompanies.length}/${companies.length})`}
                </CardTitle>
              </CardHeader>
              <CardContent>
                {!coverageReady ? (
                  <p role="status">
                    {companiesError || coverageError
                      ? th
                        ? "โหลดข้อมูลการเข้าพบไม่สำเร็จ"
                        : "Coverage unavailable."
                      : th
                        ? "กำลังโหลด…"
                        : "Loading…"}
                  </p>
                ) : (
                  <>
                    <p className="mb-2 text-xs text-muted-foreground">
                      {locale === "th"
                        ? `นับลูกค้าที่มีกิจกรรมสถานะ "เสร็จสิ้น" ตั้งแต่ ${sinceLabel} ถึงวันนี้ (${mineOnly ? "เฉพาะของฉัน" : "ทุกผู้ดูแล"})`
                        : `Companies with a completed activity since ${sinceLabel} (${mineOnly ? "mine only" : "all owners"})`}
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      <Button
                        type="button"
                        size="sm"
                        variant={
                          coverageTab === "covered" ? "secondary" : "ghost"
                        }
                        className="min-h-9 px-2 text-xs"
                        aria-pressed={coverageTab === "covered"}
                        onClick={() => setCoverageTab("covered")}
                      >
                        {locale === "th"
                          ? `เข้าพบแล้ว (${coveredCompanies.length})`
                          : `Covered (${coveredCompanies.length})`}
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant={
                          coverageTab === "uncovered" ? "secondary" : "ghost"
                        }
                        className="min-h-9 px-2 text-xs"
                        aria-pressed={coverageTab === "uncovered"}
                        onClick={() => setCoverageTab("uncovered")}
                      >
                        {locale === "th"
                          ? `ยังไม่เข้าพบ (${uncovered.length})`
                          : `Uncovered (${uncovered.length})`}
                      </Button>
                    </div>
                    <input
                      type="search"
                      className="ddc-select"
                      aria-label={
                        th ? "ค้นหาลูกค้าในสรุปการเข้าพบ" : "Search coverage"
                      }
                      placeholder={
                        th ? "ค้นหาชื่อหรือรหัสลูกค้า" : "Customer name or code"
                      }
                      value={customerQuery}
                      onChange={(event) => setCustomerQuery(event.target.value)}
                    />
                    <ul className="max-h-80 divide-y overflow-auto text-sm">
                      {coverageList.map((company) => (
                        <li key={company.id}>
                          <Link
                            to={`/companies/${company.id}/show`}
                            className="block py-2 text-primary hover:underline"
                          >
                            {company.name}
                          </Link>
                        </li>
                      ))}
                      {coverageList.length === 0 ? (
                        <li className="text-muted-foreground">
                          {translate("ddc.common.no_records")}
                        </li>
                      ) : null}
                    </ul>
                    {!customerQuery.trim() &&
                    coverageMatches.length > COVERAGE_LIMIT ? (
                      <Button
                        type="button"
                        variant="link"
                        className="min-h-11 px-0"
                        aria-expanded={showAllCoverage}
                        onClick={() => setShowAllCoverage((v) => !v)}
                      >
                        {showAllCoverage
                          ? th
                            ? `แสดง ${COVERAGE_LIMIT} อันดับแรก`
                            : `Show top ${COVERAGE_LIMIT}`
                          : th
                            ? `ดูทั้งหมด (${coverageMatches.length})`
                            : `View all (${coverageMatches.length})`}
                      </Button>
                    ) : null}
                  </>
                )}
              </CardContent>
            </Card>
          </DesignSlots>
        </div>
      </div>
    </div>
  );
};

ActivityCalendar.path = "/calendar";

function UnassignedFollowUps({
  names,
}: {
  names: ReadonlyMap<string, string>;
}) {
  const th = useDdcLocale() === "th";
  const { identity } = useGetIdentity();
  const { canAccess: canRead } = useCanAccess({
    resource: "action_items",
    action: "list",
  });
  const { canAccess: canUpdate } = useCanAccess({
    resource: "action_items",
    action: "update",
    record: { id: "unassigned", sales_id: null },
  });
  const provider = useContext(DataProviderContext);
  const refresh = useRefresh();
  const notify = useNotify();
  const [query, setQuery] = useState("");
  const [task, setTask] = useState<FollowUp | null>(null);
  const [recipient, setRecipient] = useState("");
  const [problem, setProblem] = useState("");
  const [saving, setSaving] = useState(false);
  const locked = useRef(false);
  const staff = useGetList<Employee>(
    "sales",
    {
      pagination: { page: 1, perPage: Number.MAX_SAFE_INTEGER },
      sort: { field: "first_name", order: "ASC" },
    },
    { enabled: !!canRead },
  );
  const pending = useGetList<FollowUp>(
    "action_items",
    {
      filter: { "status@in": "(open,in_progress)" },
      pagination: { page: 1, perPage: Number.MAX_SAFE_INTEGER },
      sort: { field: "due_date", order: "ASC" },
    },
    { enabled: !!canRead },
  );
  if (!canRead || staff.isPending || pending.isPending) return null;
  const directory = staff.data ?? [];
  const items = pending.data ?? [];
  const actor = directory.find(
    (row) => String(row.id) === String(identity?.id),
  );
  if (
    staff.isError ||
    pending.isError ||
    !actor ||
    (staff.total ?? 0) > directory.length ||
    (pending.total ?? 0) > items.length
  ) {
    return (
      <p
        role="status"
        className="rounded-lg border bg-card p-3 text-sm text-muted-foreground"
      >
        {th
          ? "ยังตรวจสอบผู้รับผิดชอบงานติดตามไม่ได้"
          : "Unable to verify follow-up owners."}
      </p>
    );
  }
  const unassigned = unassignedFollowUps(items, directory);
  if (!unassigned.length && !task) return null;
  const assignable = canUpdate && canOwnFollowUp(actor, true);
  const candidates = directory.filter((row) => canOwnFollowUp(row));
  const choice = candidates.find((row) => String(row.id) === recipient);
  const customer = (item: FollowUp) =>
    item.company_id == null ? "" : (names.get(String(item.company_id)) ?? "");
  const rows = unassigned.filter((item) =>
    [
      item.description,
      customer(item),
      item.due_date,
      referenceRole(item.description),
    ]
      .join(" ")
      .toLowerCase()
      .includes(query.trim().toLowerCase()),
  );
  const close = () => {
    setTask(null);
    setRecipient("");
    setProblem("");
  };
  const save = async () => {
    if (
      locked.current ||
      !assignable ||
      !choice ||
      !task ||
      !identity ||
      problem
    )
      return;
    locked.current = true;
    setSaving(true);
    try {
      await assignFollowUp(provider, identity.id, task, choice);
      close();
      refresh();
      notify((th ? "มอบหมายงานให้ " : "Assigned to ") + staffLabel(choice), {
        type: "success",
      });
    } catch (error) {
      const status = (error as { status?: number })?.status;
      setProblem(
        error instanceof FollowUpChanged || status === 409
          ? th
            ? "ข้อมูลมีการเปลี่ยนแปลง กรุณาซิงก์และตรวจสอบงานอีกครั้ง"
            : "The record changed. Sync and review it again."
          : status === 403
            ? th
              ? "ไม่มีสิทธิ์มอบหมายงานนี้"
              : "You cannot assign this follow-up."
            : th
              ? "ยังไม่ได้รับผลยืนยัน กรุณาซิงก์และตรวจสอบก่อนลองอีกครั้ง"
              : "No confirmation received. Sync and check the owner before trying again.",
      );
    } finally {
      locked.current = false;
      setSaving(false);
    }
  };
  return (
    <>
      <details className="min-w-0 rounded-xl border border-amber-200 bg-amber-50/80 text-amber-950 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-100">
        <summary className="cursor-pointer px-4 py-3 font-semibold">
          {th ? "งานติดตามรอมอบหมาย" : "Follow-ups needing an owner"} (
          {unassigned.length})
        </summary>
        <div className="space-y-2 px-4 pb-3 text-sm">
          <p>
            {th
              ? "งานที่ยังไม่เสร็จทุกช่วงเวลา ซึ่งไม่มีผู้รับผิดชอบหรือบัญชีเดิมไม่พร้อมใช้งาน"
              : "Open follow-ups across all dates with no owner or an unavailable account."}
          </p>
          <input
            type="search"
            className="ddc-select"
            value={query}
            aria-label={
              th ? "ค้นหางานรอมอบหมาย" : "Search unassigned follow-ups"
            }
            placeholder={
              th ? "ค้นหางาน ลูกค้า หรือบทบาท" : "Find a task, customer or role"
            }
            onChange={(event) => setQuery(event.target.value)}
          />
          <ul className="max-h-80 divide-y divide-amber-200 overflow-y-auto dark:divide-amber-900">
            {rows.map((item) => (
              <li key={item.id} className="space-y-1 py-2">
                <Link
                  className="line-clamp-2 font-medium hover:underline"
                  to={"/action_items/" + encodeURIComponent(item.id) + "/show"}
                >
                  {item.description || (th ? "ดูงานติดตาม" : "View follow-up")}
                </Link>
                {customer(item) && <p className="truncate">{customer(item)}</p>}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs">
                    {item.due_date || (th ? "ยังไม่มีกำหนด" : "No due date")}
                  </span>
                  {assignable && (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="text-foreground"
                      onClick={() => setTask(item)}
                    >
                      <UserRoundPlus aria-hidden="true" className="size-4" />
                      {th ? "มอบหมาย" : "Assign"}
                    </Button>
                  )}
                </div>
              </li>
            ))}
            {!rows.length && (
              <li className="py-3">
                {th ? "ไม่พบงานที่ค้นหา" : "No matching tasks."}
              </li>
            )}
          </ul>
        </div>
      </details>
      <Dialog
        open={!!task}
        onOpenChange={(open) => {
          if (!open && !locked.current) close();
        }}
      >
        {task && (
          <DialogContent className="max-h-[90dvh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>
                {th ? "มอบหมายงานติดตาม" : "Assign follow-up"}
              </DialogTitle>
              <DialogDescription>
                {th
                  ? "ตรวจสอบงานและเลือกผู้รับผิดชอบหนึ่งคนก่อนยืนยัน"
                  : "Review this task and select one employee before confirming."}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-1 rounded-lg bg-muted p-3 text-sm [overflow-wrap:anywhere]">
              {customer(task) && <strong>{customer(task)}</strong>}
              <p className="whitespace-pre-wrap">{task.description}</p>
              {task.due_date && (
                <p>
                  {th ? "กำหนดเสร็จ " : "Due "}
                  {task.due_date}
                </p>
              )}
              {referenceRole(task.description) && (
                <p>
                  {th ? "บทบาทตามแผน " : "Role in plan "}
                  {referenceRole(task.description)}
                </p>
              )}
            </div>
            <form
              className="space-y-4"
              onSubmit={(event) => {
                event.preventDefault();
                void save();
              }}
            >
              <label className="grid min-w-0 gap-2 font-medium">
                {th ? "ผู้รับผิดชอบใหม่" : "New owner"}
                <select
                  className="ddc-select"
                  value={recipient}
                  required
                  disabled={saving || !!problem || !assignable}
                  onChange={(event) => setRecipient(event.target.value)}
                >
                  <option value="">
                    {th ? "เลือกพนักงาน" : "Select employee"}
                  </option>
                  {candidates.map((row) => (
                    <option key={row.id} value={String(row.id)}>
                      {staffLabel(row)}
                    </option>
                  ))}
                </select>
              </label>
              {problem && (
                <p role="alert" className="text-sm text-destructive">
                  {problem}
                </p>
              )}
              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  disabled={saving}
                  onClick={close}
                >
                  {th ? "ยกเลิก" : "Cancel"}
                </Button>
                {problem ? (
                  <Button
                    type="button"
                    onClick={() => {
                      close();
                      window.dispatchEvent(new Event("ddc:workspace-check"));
                    }}
                  >
                    {th ? "ซิงก์ข้อมูลทีม" : "Sync team data"}
                  </Button>
                ) : (
                  <Button
                    type="submit"
                    disabled={!choice || saving || !assignable}
                  >
                    {saving
                      ? th
                        ? "กำลังบันทึก…"
                        : "Saving…"
                      : th
                        ? "ยืนยันมอบหมาย"
                        : "Confirm assignment"}
                  </Button>
                )}
              </DialogFooter>
            </form>
          </DialogContent>
        )}
      </Dialog>
    </>
  );
}
