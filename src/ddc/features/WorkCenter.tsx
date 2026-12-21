import { DailyDesk } from "../desktop/DailyDesk";
import { isSuperAdmin, soRequestLink } from "../layout/navAccess";
import { useDesktop } from "../desktop/useDesktop";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router";
import { useCanAccess, useGetIdentity } from "ra-core";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowUpRight,
  LockKeyhole,
  BookOpen,
  Plus,
  Truck,
  ClipboardCheck,
  CalendarDays,
  Inbox,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import flows from "./workRoutes.json";
import { fulfillmentRequest, readRegister } from "./fulfillment/client";
import { matches, orderRow } from "./fulfillment/register";
import { useFulfillmentAccess } from "../providers/useFulfillmentAccess";
import { useText, dateText } from "./fulfillment/presentation";
import { useOpenTasks, useRows, useBangkokDate } from "./useFollowUps";
import type { Plan } from "../domain/fulfillment";
import type { Queue } from "./fulfillment/ForecastPanel";
import {
  isCustomerFollowUp,
  requestGroups,
  stageLabels,
} from "./workCenterItems";
import { Button } from "@/components/ui/button";
import { PageHeader } from "../ui/PageHeader";
import { SalesHome } from "./salesHome/SalesHome";
import { buildSalesHome } from "./salesHome/model";
import "./workCenter.css";
const number = (x: number) => String(x + 1).padStart(2, "0");
const people = ["ผู้บริหาร", "ฝ่ายขาย", "แอดมินขาย", "ผู้ดูแลระบบ"];
const code = (i: number, j: number) => number(i) + "." + number(j);
function Destination({
  target,
  step,
}: {
  target: { code: string; label: string; to: string };
  step: string;
}) {
  const path = target.to.split("?")[0],
    res = path.split("/")[1];
  const resources: Record<string, string> = {
    fulfillment: "sales_orders",
    catalog: "products",
    timeline: "activities",
    "field-visit": "activities",
    calendar: "activities",
    profile: "reports",
    changelog: "reports",
    "lan-account": "reports",
  };
  const { canAccess } = useCanAccess({
    resource: resources[res] || res || "dashboard",
    action:
      path.endsWith("/create") || res === "field-visit" ? "create" : "list",
  });
  const { identity } = useGetIdentity();
  const allowed = ["settings", "permissions", "import", "lan-account"].includes(
    res,
  )
    ? identity?.roleKey === "super_admin"
    : canAccess;
  const dest =
    target.to + (target.to.includes("?") ? "&" : "?") + "flow=" + step;
  return allowed ? (
    <Link className="wc-dest" to={dest}>
      {target.label}
      <ArrowUpRight size={14} />
    </Link>
  ) : (
    <span className="wc-disabled" title="ไม่มีสิทธิ์ในบทบาทนี้">
      <LockKeyhole size={13} />
      {target.label}
    </span>
  );
}
export function WorkflowTrail() {
  const loc = useLocation();
  const step = new URLSearchParams(loc.search).get("flow");
  if (!step || loc.pathname === "/work" || !/^0[1-9]\.0[1-6]$/.test(step))
    return null;
  const [i, j] = step.split(".").map((v) => Number(v) - 1);
  const current = flows[i].steps[j];
  return (
    <nav className="wc-trail">
      <Link to={"/work?step=" + step}>← คู่มือ</Link>
      <b>
        {step} · {current.name}
      </b>
      <span>{people[current.role]}</span>
      {j < 5 && (
        <Link to={"/work?step=" + code(i, j + 1)}>
          ดูขั้นถัดไป: {flows[i].steps[j + 1].name} →
        </Link>
      )}
    </nav>
  );
}

function Guide({ step }: { step: string }) {
  const [, setParams] = useSearchParams();
  const [i, j] = step.split(".").map((v) => Number(v) - 1),
    flow = flows[i];
  return (
    <div className="work-center">
      <header>
        <Link className="wc-back" to="/work">
          <ChevronLeft size={17} /> กลับศูนย์งาน
        </Link>
        <label>
          คู่มือขั้นตอนงาน
          <select
            className="wc-select"
            value={i}
            onChange={(e) =>
              setParams({ step: code(Number(e.target.value), 0) })
            }
          >
            {flows.map((a, k) => (
              <option key={k} value={k}>
                {number(k)} · {a.title}
              </option>
            ))}
          </select>
        </label>
      </header>
      <section className="wc-route">
        <div className="wc-top">
          <h2>
            {number(i)} · {flow.title}
          </h2>
          <span>6 ขั้นตอน</span>
        </div>
        {flow.steps.map((s, k) => (
          <div className="wc-step" key={k} data-active={k === j}>
            <button onClick={() => setParams({ step: code(i, k) })}>
              <span>{number(k)}</span>
              <strong>{s.name}</strong>
              <small data-owner={s.role}>{people[s.role]}</small>
            </button>
            <div className="wc-actions">
              {s.targets.map((target) => (
                <Destination
                  key={target.code}
                  target={target}
                  step={code(i, k)}
                />
              ))}
            </div>
            {k === j && (
              <div className="wc-next">
                {k < 5 && (
                  <button onClick={() => setParams({ step: code(i, k + 1) })}>
                    {s.action} → {flow.steps[k + 1].name}
                  </button>
                )}
                {s.branches.map((b) => (
                  <button
                    key={b.label}
                    onClick={() => setParams({ step: b.step })}
                  >
                    {b.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        ))}
        <p className="wc-note">
          เลือกขั้นตอนเพื่อดูทางไปต่อ ·
          การเปลี่ยนหน้าจะไม่บันทึกหรืออนุมัติงานแทนคุณ
        </p>
      </section>
    </div>
  );
}
export function WorkCenter() {
  const [params] = useSearchParams();
  const step = params.get("step");
  return step && /^0[1-9]\.0[1-6]$/.test(step) ? (
    <Guide step={step} />
  ) : (
    <InboxPage />
  );
}
type Kind = "request" | "order" | "task";
type Entry = {
  id: string;
  kind: Kind;
  companyId?: string;
  title: string;
  detail: string;
  due: string;
  priority: number;
  status: string;
  url: string;
};
const symbols = { request: ClipboardCheck, order: Truck, task: CalendarDays };
function InboxPage() {
  const desktop = useDesktop();
  const t = useText(),
    today = useBangkokDate();
  const { identity } = useGetIdentity(),
    role = String(identity?.roleKey ?? "");
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const enabled = useFulfillmentAccess() && !!identity;
  const canTasks = !!useCanAccess({ resource: "action_items", action: "list" })
    .canAccess;
  const canCustomers = !!useCanAccess({ resource: "companies", action: "list" })
    .canAccess;
  const tasks = useOpenTasks(canTasks),
    customers = useRows("companies", canCustomers, "name");
  const customerNames = new Map(
    customers.data?.map((c) => [String(c.id), String(c.name)]),
  );
  const customer = (id: unknown) =>
    customerNames.get(String(id)) ??
    (id ? t("ลูกค้า #", "Customer #") + id : t("งานทั่วไป", "General"));
  const register = useQuery({
    queryKey: ["fulfillment-register", identity?.id],
    queryFn: ({ signal }) => readRegister(signal),
    enabled,
    gcTime: 0,
    retry: false,
    refetchInterval: 60000,
  });
  const board = useQuery({
    queryKey: ["work-queue", identity?.id],
    enabled: !!identity && enabled,
    queryFn: async ({ signal }) => {
      const [a, b] = await Promise.all([
        fulfillmentRequest<{ plans: Plan[] }>("/forecasts", { signal }),
        fulfillmentRequest<Queue>("/so-requests", { signal }),
      ]);
      return { plans: a.plans, queue: b };
    },
    retry: false,
    refetchInterval: 30000,
    gcTime: 0,
  });

  const entries: Entry[] = [];
  const labels = {
    request: t("คำร้อง SO", "SO requests"),
    order: t("ส่งมอบ", "Delivery"),
    task: t("งานติดตาม", "Follow-ups"),
  };
  const allActions = desktop && isSuperAdmin(role);
  const managing = ["sales_manager", "super_admin", "system_admin"].includes(
    role,
  );
  const groups = board.data
    ? requestGroups(board.data.plans, board.data.queue)
    : [];
  for (const g of groups) {
    if (g.stage === "issued") continue;
    const queue = board.data!.queue,
      head = g.plans[0],
      req = g.request;
    const mine =
      g.stage === "confirm" || g.stage === "returned"
        ? queue.admin && (!allActions || !g.plans.some((p) => p.canEdit))
        : queue.manager &&
          (!allActions || (g.stage !== "sending" && req?.canReview !== false));
    const missing = g.plans.some((p) => !p.data.item || !p.data.companyId);
    const status =
      g.stage === "confirm" && missing
        ? t("รอรหัส", "Missing ID")
        : t(...stageLabels[g.stage]);
    const live = req && g.stage !== "returned";
    entries.push({
      id: g.key,
      kind: "request",
      title: head.data.customer,
      detail: [
        "REQ-" + g.key.slice(0, 8).toUpperCase(),
        g.plans.length > 1
          ? head.data.description + " +" + (g.plans.length - 1)
          : head.data.description +
            " · " +
            (live ? req.body.qty : head.data.qty) +
            " " +
            head.data.unit,
      ].join(" · "),
      due: live ? req.body.receiptDate : "",
      priority: mine ? 0 : 4,
      status,
      url: "/fulfillment?tab=requests&request=" + encodeURIComponent(g.key),
    });
  }
  for (const r of register.data?.records ?? []) {
    const item = orderRow(r);
    if (!matches("open", item)) continue;
    const is = (v: Parameters<typeof matches>[0]) => matches(v, item);
    const [priority, status] = is("late")
      ? [0, t("เกินกำหนด", "Late")]
      : is("approval")
        ? [1, t("รออนุมัติ PR", "Review PR")]
        : is("hold")
          ? [2, t("พักงาน", "On hold")]
          : is("transit")
            ? [3, t("ติดตามรับของ", "In transit")]
            : is("short")
              ? [2, t("จัดสรรไม่ครบ", "Shortage")]
              : !r.data.promisedDate
                ? [5, t("รอนัดวันส่ง", "Set delivery date")]
                : [6, t("กำลังดำเนินการ", "In progress")];
    entries.push({
      id: r.id,
      kind: "order",
      title: customer(r.data.companyId),
      detail: [
        r.data.customerOrder?.salesOrderNo || r.data.orderNo,
        r.data.lines[0]?.partNumber,
        r.data.lines.length > 1 ? "+" + (r.data.lines.length - 1) : "",
      ]
        .filter(Boolean)
        .join(" · "),
      due: r.data.promisedDate || r.data.etaDate || "",
      priority,
      status,
      url: "/fulfillment?order=" + r.id,
    });
  }
  const myTasks = (tasks.data ?? []).filter((r) => {
    const mine =
      String(r.sales_id) === String(identity?.id) ||
      String(r.sales_id) === String(1000000 + Number(identity?.id));
    return (managing || r.sales_id == null || mine) && isCustomerFollowUp(r);
  });
  for (const r of myTasks) {
    const due = r.due_date || "",
      late = !!due && due < today;
    entries.push({
      id: String(r.id),
      kind: "task",
      companyId:
        allActions && r.company_id != null ? String(r.company_id) : undefined,
      title:
        r.company_id != null
          ? customer(r.company_id)
          : r.description || "#" + r.id,
      detail:
        r.company_id != null
          ? r.description || "#" + r.id
          : t("งานติดตาม", "Task") + " #" + r.id,
      due,
      priority: late ? 1 : due === today ? 2 : 7,
      status: late
        ? t("เลยนัด", "Overdue")
        : due === today
          ? t("วันนี้", "Today")
          : !r.sales_id
            ? t("รอมอบหมาย", "Unassigned")
            : t("รอติดตาม", "Follow up"),
      url: "/action_items/" + r.id + "/show",
    });
  }
  entries.sort(
    (a, b) =>
      a.priority - b.priority ||
      (a.due || "9999").localeCompare(b.due || "9999") ||
      a.title.localeCompare(b.title, "th"),
  );
  const kinds: Kind[] = [
    ...(enabled ? (["request", "order"] as const) : []),
    ...(canTasks ? (["task"] as const) : []),
  ];
  const scope = kinds.find((k) => k === params.get("queue")) ?? "all";
  const filtered = entries.filter((e) => scope === "all" || e.kind === scope);
  const size = 10,
    pages = Math.max(1, Math.ceil(filtered.length / size)),
    page = Math.min(
      pages,
      Math.max(1, parseInt(params.get("p") || "1", 10) || 1),
    );
  const move = (queue: string, p = 1) =>
    setParams({ queue, p: String(p) }, { replace: true });
  const loading =
    (enabled && (register.isPending || board.isPending)) ||
    (canTasks && tasks.isPending);
  const fetchedAt = Math.max(
    enabled ? register.dataUpdatedAt : 0,
    enabled ? board.dataUpdatedAt : 0,
    canTasks ? tasks.dataUpdatedAt : 0,
  );
  const failed = [
    enabled && register.isError && labels.order,
    enabled && board.isError && labels.request,
    canTasks && tasks.isError && labels.task,
  ].filter(Boolean);
  if (desktop && !params.has("queue") && !params.has("full"))
    return (
      <DailyDesk
        entries={entries}
        today={today}
        loading={loading}
        errors={failed.map(String)}
        canRequest={
          !!register.data?.permissions.create && role !== "sales_manager"
        }
      />
    );
  if (role === "sales" || role === "sales_engineer")
    return (
      <SalesHome
        data={buildSalesHome(
          groups,
          myTasks.filter((r) => r.sales_id != null),
          today,
          customer,
        )}
        name={String(identity?.fullName ?? "")}
        today={today}
        loading={loading}
        failed={failed.map(String)}
        canCreate={!!register.data?.permissions.create}
        t={t}
      />
    );
  return (
    <div className="work-center">
      <PageHeader
        title={t("ศูนย์งาน", "Work center")}
        count={loading ? null : entries.length}
        description={new Date(today + "T12:00:00+07:00").toLocaleDateString(
          t("th-TH", "en-GB"),
          { dateStyle: "full", timeZone: "Asia/Bangkok" },
        )}
        freshness={{
          at: fetchedAt || null,
          // The order register is the CRM copy of D365 sales orders.
          source: enabled
            ? t("CRM + D365 (สำเนาใน CRM)", "CRM + D365 (CRM copy)")
            : "CRM",
        }}
        primary={
          register.data?.permissions.create && role !== "sales_manager" ? (
            <Button
              nativeButton={false}
              className="min-h-11"
              render={
                <Link
                  to={
                    allActions
                      ? soRequestLink({})
                      : "/fulfillment?lane=forecast"
                  }
                />
              }
            >
              <Plus aria-hidden="true" />
              {t("สร้างคำขอ SO", "New SO request")}
            </Button>
          ) : null
        }
        overflow={[
          {
            key: "guide",
            label: t("คู่มือขั้นตอนงาน", "Workflow guide"),
            icon: BookOpen,
            onSelect: () => navigate("/work?step=01.01"),
          },
        ]}
      />
      <section className="wc-inbox">
        <div className="wc-tabs">
          {(["all", ...kinds] as const).map((k) => (
            <button key={k} aria-pressed={scope === k} onClick={() => move(k)}>
              {k === "all" ? t("ทั้งหมด", "All") : labels[k]}{" "}
              <span>
                {loading ||
                (k === "all" ? failed.length > 0 : failed.includes(labels[k]))
                  ? "…"
                  : entries.filter((r) => k === "all" || r.kind === k).length}
              </span>
            </button>
          ))}
        </div>
        {failed.length > 0 && (
          <p className="wc-alert" role="alert">
            {t("โหลดข้อมูลไม่ครบ", "Incomplete data")}: {failed.join(", ")}{" "}
            <button
              onClick={() => {
                if (enabled) {
                  void register.refetch();
                  void board.refetch();
                }
                if (canTasks) void tasks.refetch();
              }}
            >
              {t("ลองใหม่", "Retry")}
            </button>
          </p>
        )}
        <div className="wc-item wc-labels">
          <span>{t("ลูกค้า / รายละเอียด", "Customer / details")}</span>
          <span>{t("ประเภท", "Type")}</span>
          <span>{t("กำหนด / ETA", "Due / ETA")}</span>
          <span>{t("สถานะ", "Status")}</span>
        </div>
        {!filtered.length ? (
          <div className="wc-empty">
            <Inbox size={32} />
            {loading
              ? t("กำลังโหลดงาน…", "Loading…")
              : failed.length
                ? t("ข้อมูลไม่พร้อม", "Data unavailable")
                : t("ไม่มีงานค้างในหมวดนี้", "No open items in this queue")}
          </div>
        ) : (
          filtered.slice((page - 1) * size, page * size).map((e) => {
            const Icon = symbols[e.kind];
            return (
              <Link className="wc-item" key={e.kind + e.id} to={e.url}>
                <div className="wc-subject">
                  <i data-kind={e.kind}>
                    <Icon size={18} />
                  </i>
                  <div>
                    <strong title={e.title}>{e.title}</strong>
                    <p title={e.detail}>{e.detail}</p>
                  </div>
                </div>
                <span>{labels[e.kind]}</span>
                <span>{e.due ? dateText(e.due, t) : "—"}</span>
                <b data-priority={e.priority}>{e.status}</b>
                <ChevronRight size={16} />
              </Link>
            );
          })
        )}
        {pages > 1 && (
          <footer>
            <span>
              {(page - 1) * size + 1}–{Math.min(page * size, filtered.length)} /{" "}
              {filtered.length}
            </span>
            <button
              aria-label="Previous"
              disabled={page === 1}
              onClick={() => move(scope, page - 1)}
            >
              <ChevronLeft size={17} />
            </button>
            <button
              aria-label="Next"
              disabled={page === pages}
              onClick={() => move(scope, page + 1)}
            >
              <ChevronRight size={17} />
            </button>
          </footer>
        )}
      </section>
    </div>
  );
}
