import { useState } from "react";
import { SalesReadiness } from "./SalesReadiness";
import { AccountHandoff } from "./AccountHandoff";
import { useCanAccess, useGetIdentity, type RaRecord } from "ra-core";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router";
import { useDdcLocale } from "../ui/labels";
import { useFulfillmentAccess } from "../providers/useFulfillmentAccess";
import { readRegister } from "./fulfillment/client";
import { summarizeFulfillment } from "../domain/fulfillment";
import {
  commercialStats,
  monthlyOutlook,
  overdueTasks,
  reviewState,
  taskKind,
  validDay,
} from "../domain/followUp";
import { QuickContact, ReviewEvidence } from "./QuickContact";
import {
  staffLabel,
  unassignedFollowUps,
  type Employee,
} from "./followUpAssignment";
import { useRows, useBangkokDate, useOpenTasks } from "./useFollowUps";

function useText() {
  const th = useDdcLocale() === "th";
  return (a: string, b: string) => (th ? a : b);
}
const link = "font-medium text-primary underline underline-offset-4";
const control = "min-h-10 min-w-0 rounded-lg border bg-background px-2";
const item =
  "flex flex-wrap items-center justify-between gap-3 border-t py-3 [overflow-wrap:anywhere]";
const url = (view: string) => "/calendar?view=" + view;
function useRead(resource: string) {
  return !!useCanAccess({ resource, action: "list" }).canAccess;
}
export function SalesQueue({ view }: { view?: string }) {
  const t = useText(),
    today = useBangkokDate();
  const { identity } = useGetIdentity();
  const canRead = useRead("action_items");
  const { canAccess: log } = useCanAccess({
    resource: "activities",
    action: "create",
  });
  const { canAccess: manage } = useCanAccess({
    resource: "action_items",
    action: "update",
    record: { id: "unassigned", sales_id: null },
  });
  const pending = useOpenTasks(canRead),
    staff = useRows<Employee>("sales", canRead);
  const { canAccess: transfer } = useCanAccess({
    resource: "companies",
    action: "update",
    record: { id: "unassigned", sales_id: null },
  });
  const customers = useRows("companies", useRead("companies"), "name");
  const samples = useRows("customer_samples", useRead("customer_samples"));
  const [owner, setOwner] = useState(""),
    [date, setDate] = useState(""),
    [query, setQuery] = useState("");
  if (!identity || !canRead) return null;
  const tasks = pending.data ?? [],
    directory = staff.data ?? [];
  const companies = new Map(customers.data?.map((c) => [String(c.id), c]));
  const names = new Map(directory.map((s) => [String(s.id), staffLabel(s)]));
  const mine = tasks.filter((r) => String(r.sales_id) === String(identity.id));
  const overdue = overdueTasks(mine, identity.id, today);
  const unowned = unassignedFollowUps(tasks, directory);
  const customerTasks = tasks.filter((r) => taskKind(r) === "customer");
  const filters = {
    overdue: [t("ของฉันเลยนัด", "My overdue"), overdue],
    today: [
      t("ของฉันวันนี้", "My day"),
      mine.filter((r) => r.due_date === today),
    ],
    mine: [t("งานของฉัน", "My open tasks"), mine],
    customer: [t("งานลูกค้า", "Customer tasks"), customerTasks],
    plan: [
      t("แผนลูกค้า", "Account plans"),
      tasks.filter((r) => taskKind(r) === "plan"),
    ],
    internal: [
      t("งานภายใน", "Internal work"),
      tasks.filter((r) => taskKind(r) === "internal"),
    ],
    unassigned: [t("รอมอบหมาย", "Unassigned"), unowned],
    undated: [
      t("ไม่มีวันนัด", "No date"),
      tasks.filter((r) => !validDay(r.due_date)),
    ],
  } as const;
  const heading = t("งานวันนี้", "Today’s work");
  const key =
    view && Object.hasOwn(filters, view)
      ? (view as keyof typeof filters)
      : "today";
  const selected = filters[key];
  const show = selected[1].filter(
    (r) =>
      (!owner || String(r.sales_id) === owner) &&
      (!date || r.due_date === date) &&
      [r.description, companies.get(String(r.company_id))?.name]
        .join(" ")
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  const tabs = view
    ? Object.keys(filters)
    : [
        "overdue",
        "today",
        "mine",
        ...(manage ? ["unassigned", "undated"] : []),
      ];
  const failed = staff.isError || pending.isError;
  return (
    <section
      className="my-3 min-w-0 space-y-3 rounded-2xl border bg-card p-4 text-sm shadow-sm"
      aria-label={heading}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-semibold">
          {heading}{" "}
          <span className="text-sm font-normal text-muted-foreground">
            · {today} ICT
          </span>
        </h2>
        <Link to="/calendar" className={link}>
          {t("ปฏิทินและมอบหมายงาน", "Calendar & assignment")}
        </Link>
      </div>
      {failed ? (
        <p role="alert">{t("อ่านคิวงานไม่สำเร็จ", "Cannot load queue")}</p>
      ) : pending.isPending || staff.isPending ? (
        <p>…</p>
      ) : (
        <>
          <nav className="flex flex-wrap gap-2">
            <Link
              to={url("quality")}
              className="inline-flex min-h-10 items-center rounded-lg border px-3 font-medium"
              aria-current={view === "quality" ? "page" : undefined}
            >
              {t("คุณภาพข้อมูล", "Data quality")}
            </Link>
            <Link
              to={url("development")}
              className="inline-flex min-h-10 items-center rounded-lg border px-3 font-medium"
              aria-current={view === "development" ? "page" : undefined}
            >
              {t("พัฒนาลูกค้า", "Sales development")}
            </Link>
            {[...tabs, "samples", "deliveries", "metrics"].map((id) => {
              const f = filters[id as keyof typeof filters];
              const label = f
                ? f[0]
                : id === "samples"
                  ? t("ทวนตัวอย่าง", "Samples")
                  : id === "deliveries"
                    ? t("รอยืนยันส่งมอบ", "Delivery review")
                    : t("ผลการติดตาม", "Performance");
              return (
                <Link
                  key={id}
                  to={url(id)}
                  className={
                    "inline-flex min-h-10 items-center gap-2 rounded-lg border px-3 font-medium " +
                    (view === id
                      ? "bg-primary text-primary-foreground"
                      : "hover:bg-muted")
                  }
                  aria-current={view === id ? "page" : undefined}
                >
                  {label}
                  {f && (
                    <strong
                      className={
                        id === "overdue" && view !== id && f[1].length
                          ? "text-red-600"
                          : ""
                      }
                    >
                      {f[1].length}
                    </strong>
                  )}
                </Link>
              );
            })}
          </nav>
          {view === "unassigned" && manage && transfer && customers.data && (
            <AccountHandoff
              companies={customers.data}
              staff={directory}
              tasks={tasks}
            />
          )}
          {!view &&
            [...overdue, ...filters.today[1]].slice(0, 3).map((r) => (
              <Link
                key={r.id}
                className="block truncate text-primary"
                to={url(r.due_date === today ? "today" : "overdue")}
              >
                {r.due_date} · {companies.get(String(r.company_id))?.name}{" "}
                {r.description}
              </Link>
            ))}
          {(view === "quality" || view === "development") && (
            <SalesReadiness
              key={view}
              development={view === "development"}
              companies={customers.data}
              tasks={tasks}
              staff={directory}
              samples={samples.data}
              manage={!!manage}
              transfer={!!transfer}
              log={!!log}
            />
          )}
          {view &&
            view !== "quality" &&
            view !== "development" &&
            (["samples", "deliveries", "metrics"].includes(view) ? (
              <ReviewQueue
                view={view}
                companies={companies}
                samples={samples.data}
                log={!!log}
                tasksReady={
                  customerTasks.filter(
                    (r) => !unowned.includes(r) && validDay(r.due_date),
                  ).length
                }
                taskCount={customerTasks.length}
              />
            ) : (
              <>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="mr-auto font-semibold">
                    {selected[0]} ({show.length})
                  </h3>
                  <input
                    type="search"
                    aria-label={t("ค้นหาในคิว", "Search queue")}
                    className={control}
                    placeholder={t("ชื่อลูกค้า หรือ งาน", "Customer or task")}
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                  />
                  {!["today", "mine", "overdue", "unassigned"].includes(
                    key,
                  ) && (
                    <select
                      className={control}
                      aria-label={t("ผู้รับผิดชอบ", "Owner")}
                      value={owner}
                      onChange={(e) => setOwner(e.target.value)}
                    >
                      <option value="">{t("ทุกคน", "All owners")}</option>
                      {directory.map((s) => (
                        <option key={s.id} value={s.id}>
                          {staffLabel(s)}
                        </option>
                      ))}
                    </select>
                  )}
                  <input
                    className={control}
                    aria-label={t("วันที่นัด", "Due date")}
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                  />
                </div>
                {show.length === 0 && (
                  <p>{t("ไม่มีงานในกลุ่มนี้", "No matching tasks")}</p>
                )}
                {show.map((r) => {
                  const c = companies.get(String(r.company_id)),
                    sample = samples.data?.find(
                      (s) =>
                        r.sample_id === s.id && s.company_id === r.company_id,
                    );
                  return (
                    <div className={item} key={r.id}>
                      <div className="min-w-0 flex-1 basis-52 space-y-1">
                        <p className="text-xs text-muted-foreground">
                          {r.due_date || "—"} ·{" "}
                          {unowned.includes(r)
                            ? filters.unassigned[0]
                            : names.get(String(r.sales_id))}{" "}
                          · {filters[taskKind(r)][0]}{" "}
                          {r.contact_decision === "pause" &&
                            t("· พัก", "· Paused")}
                        </p>
                        {c && (
                          <Link
                            className={link}
                            to={"/companies/" + c.id + "/show"}
                          >
                            {c.name}
                          </Link>
                        )}
                        <Link
                          className="block"
                          to={"/action_items/" + r.id + "/show"}
                        >
                          {r.description}
                        </Link>
                      </div>
                      {log &&
                        c &&
                        mine.includes(r) &&
                        taskKind(r) === "customer" &&
                        (!r.sample_id || sample) && (
                          <QuickContact company={c} task={r} sample={sample} />
                        )}
                    </div>
                  );
                })}
              </>
            ))}
        </>
      )}
    </section>
  );
}

function ReviewQueue({
  view,
  companies,
  samples,
  log,
  tasksReady,
  taskCount,
}: {
  view: string;
  companies: Map<string, RaRecord>;
  samples?: RaRecord[];
  log: boolean;
  tasksReady: number;
  taskCount: number;
}) {
  const t = useText(),
    today = useBangkokDate();
  const { identity } = useGetIdentity();
  const access = useFulfillmentAccess();
  const register = useQuery({
    queryKey: ["fulfillment-register", identity?.id],
    queryFn: ({ signal }) => readRegister(signal),
    enabled: access && !!identity,
    refetchInterval: 60000,
    gcTime: 0,
  });
  const activity = useRows("activities", useRead("activities"));
  const history = useRows(
    "customer_purchase_history",
    useRead("customer_purchase_history"),
  );
  const requirements = useRows(
    "customer_requirements",
    useRead("customer_requirements"),
  );
  const rfqs = useRows("rfqs", useRead("rfqs") && view === "metrics"),
    quotes = useRows("quotations", useRead("quotations") && view === "metrics");
  const [segment, setSegment] = useState("all");
  const [search, setSearch] = useState("");
  const unavailable = t("ยังประเมินไม่ได้", "Not assessable");
  const ratio = (n: number, d: number) =>
    d ? n + " / " + d + " · " + Math.round((100 * n) / d) + "%" : unavailable;
  const orders = register.data?.records.map((r) => ({
    ...r,
    summary: summarizeFulfillment(r.data, today),
  }));
  const state = reviewState(samples ?? [], activity.data ?? []);
  const missing = t(
    "ข้อมูลไม่พร้อมหรือไม่มีสิทธิ์",
    "Data unavailable or access restricted",
  );
  if (view === "metrics") {
    const stats = commercialStats(rfqs.data ?? [], quotes.data ?? []);
    const due =
      orders?.filter(
        (r) =>
          r.data.promisedDate &&
          r.data.promisedDate <= today &&
          r.summary.finalReceiptDate,
      ) ?? [];
    const metrics = [
      [
        t(
          "งานลูกค้าที่มีผู้ดูแลและวันนัด",
          "Customer tasks with owner and date",
        ),
        ratio(tasksReady, taskCount),
      ],
      [
        t(
          "ลูกค้าทดลองจริงที่มีผลพร้อมหลักฐาน",
          "Confirmed trials with evidence",
        ),
        samples && activity.data
          ? ratio(state.verified, state.tested)
          : missing,
      ],
      [
        t("ยังไม่ยืนยันว่าทดลอง", "Trial not confirmed"),
        samples && activity.data ? state.unknown : missing,
      ],
      [
        t(
          "มัธยฐานวันจากรับ RFQ ถึงส่งราคาครั้งแรก",
          "Median calendar days to first quote",
        ),
        rfqs.data && quotes.data
          ? (stats.median?.toFixed(1) ?? unavailable)
          : missing,
      ],
      [
        t(
          "รับข้อเสนอ · ฉบับล่าสุดที่ตัดสินแล้ว",
          "Accepted · latest decided quotes",
        ),
        quotes.data ? ratio(stats.accepted, stats.decided) : missing,
      ],
      [
        t(
          "รับครบตรงเวลา · ถึงกำหนดและมีวันรับครบ",
          "On time · due and fully receipted",
        ),
        orders
          ? ratio(
              due.filter(
                (r) => r.summary.finalReceiptDate! <= r.data.promisedDate!,
              ).length,
              due.length,
            )
          : missing,
      ],
      [
        t("ขาดวันสัญญา", "Missing promise"),
        orders?.filter((r) => !r.data.promisedDate).length ?? missing,
      ],
      [
        t(
          "ส่งแล้วแต่ขาดวันรับ · รายออเดอร์",
          "Shipped, missing receipt · orders",
        ),
        orders?.filter((r) => r.data.shipments.some((s) => !s.receivedDate))
          .length ?? missing,
      ],
      [
        t("ถึงกำหนดแล้วยังรับไม่ครบ", "Due without full receipt"),
        orders?.filter(
          (r) =>
            r.data.promisedDate &&
            r.data.promisedDate <= today &&
            !r.summary.finalReceiptDate,
        ).length ?? missing,
      ],
    ];
    return (
      <>
        <p>
          {t(
            "ทุกช่วงเวลา · เฉพาะข้อมูลที่เข้าถึงได้",
            "All dates · visible records only",
          )}
        </p>
        {metrics.map(([label, value]) => (
          <div key={label} className={item}>
            {label}
            <strong>{value}</strong>
          </div>
        ))}
        <Outlook />
        {rfqs.data &&
          quotes.data &&
          stats.pending.map((r) => (
            <Link
              key={r.id}
              className={"block " + link}
              to={"/rfqs/" + r.id + "/show"}
            >
              RFQ #{r.id} · {t("ยังไม่ส่ง", "Unsent")} {r.age}{" "}
              {t("วัน", "days")}
            </Link>
          ))}
      </>
    );
  }
  if (view === "deliveries")
    return !orders ? (
      <p>{missing}</p>
    ) : (
      <>
        <p>
          {t(
            "ออเดอร์ที่ยังต้องยืนยันวันส่ง วันรับ หรือเงื่อนไขพักงาน",
            "Check delivery dates, receipt and holds",
          )}
        </p>
        {orders
          .filter(
            (r) =>
              !r.summary.finalReceiptDate &&
              (r.data.stage === "on_hold" ||
                r.data.review != null ||
                !r.data.promisedDate ||
                !r.data.etaDate ||
                r.data.shipments.some((s) => !s.receivedDate)),
          )
          .map(({ id, data }) => (
            <Link className={item} key={id} to={"/fulfillment?order=" + id}>
              <strong className={link}>
                {companies.get(data.companyId)?.name} · {data.orderNo}
              </strong>
              <span>
                {[
                  data.stage === "on_hold" && t("พักงาน", "Hold"),
                  !data.promisedDate && t("ขาดวันสัญญา", "No promise"),
                  !data.etaDate && t("ขาด ETA", "No ETA"),
                  data.shipments.some((s) => !s.receivedDate) &&
                    t("รอหลักฐานรับ", "Await receipt"),
                  data.review?.date,
                  data.review?.owner,
                  data.review?.reason,
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </span>
            </Link>
          ))}
      </>
    );
  if (!samples || !activity.data) return <p>{missing}</p>;
  const purchased = new Set(orders?.map((o) => o.data.companyId));
  const seasonal = new Set(history.data?.map((r) => String(r.company_id)));
  const contacted = new Set(
    activity.data
      .filter((a) => a.status === "completed")
      .map((a) => String(a.company_id)),
  );
  const sampled = new Set(samples.map((s) => String(s.company_id)));
  const rows = (
    segment === "requirements"
      ? Array.from(
          new Map(
            requirements.data?.map((r) => [String(r.company_id), r]),
          ).values(),
        ).filter(
          (r) =>
            !sampled.has(String(r.company_id)) &&
            !purchased.has(String(r.company_id)),
        )
      : samples
  )
    .filter((r) => {
      const id = String(r.company_id);
      return (
        (segment !== "unmatched" || !purchased.has(id)) &&
        (segment !== "untouched" || !contacted.has(id)) &&
        (segment === "requirements" ||
          segment === "all" ||
          (segment === "closed") === state.archived.has(String(r.id))) &&
        (segment !== "waiting" || !state.bySample.has(String(r.id))) &&
        [companies.get(id)?.name, r.specification_raw, r.product_family]
          .join(" ")
          .toLowerCase()
          .includes(search.trim().toLowerCase())
      );
    })
    .sort(
      (a, b) =>
        Number(seasonal.has(String(b.company_id))) -
        Number(seasonal.has(String(a.company_id))),
    );
  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <select
          className={control}
          aria-label={t("กลุ่มติดตาม", "Review group")}
          value={segment}
          onChange={(e) => setSegment(e.target.value)}
        >
          <option value="all">{t("ตัวอย่างทั้งหมด", "All samples")}</option>
          <option value="closed">
            {t("ปิดงานถึง พ.ย. 2569", "Closed through Nov 2026")}
          </option>
          <option value="waiting">{t("ยังไม่ทบทวน", "Not reviewed")}</option>
          <option value="untouched">
            {t("ยังไม่พบกิจกรรมสำเร็จ", "No completed activity")}
          </option>
          {orders && (
            <option value="unmatched">
              {t("ตัวอย่าง · ไม่พบออเดอร์ที่เข้าถึงได้", "No visible order")}
            </option>
          )}
          {orders && requirements.data && (
            <option value="requirements">
              {t("ความต้องการ · ไม่พบตัวอย่างหรือออเดอร์", "Demand only")}
            </option>
          )}
        </select>
        <input
          type="search"
          className={control}
          placeholder={t("ค้นหาลูกค้า / สเปก", "Customer / specification")}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <strong>{rows.length}</strong>
      </div>
      <p className="text-muted-foreground">
        {t(
          "เทียบตามรหัสลูกค้าเท่านั้น ยังไม่ยืนยันการซื้อจากผลทดลอง",
          "Matched by customer only. Trial conversion is unverified.",
        )}
      </p>
      {rows.map((r) => {
        const id = String(r.company_id),
          company = companies.get(id),
          sample = segment !== "requirements" ? r : undefined;
        const a = sample ? state.bySample.get(String(r.id)) : undefined;
        return (
          <div key={r.id} className={item}>
            <div className="min-w-0 flex-1 basis-52 space-y-1">
              <Link className={link} to={"/companies/" + id + "/show"}>
                {company?.name || "#" + id}
              </Link>
              <p>
                {[r.product_family, r.specification_raw, r.sample_date_raw]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
              <p className="text-xs text-muted-foreground">
                {[
                  sample &&
                    state.archived.has(String(r.id)) &&
                    t(
                      "ปิดงานถึง พ.ย. 2569 · ไม่ระบุผลทดสอบ",
                      "Closed through Nov 2026 · result unknown",
                    ),
                  seasonal.has(id) && t("มีประวัติรายฤดู", "Season history"),
                  contacted.has(id) && t("มีกิจกรรมแล้ว", "Contact recorded"),
                  purchased.has(id) && t("พบออเดอร์", "Order found"),
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
              {a && (
                <>
                  <ReviewEvidence activity={a} />
                  <p>{String(a.outcome ?? "")}</p>
                </>
              )}
            </div>
            {log && company && (
              <QuickContact company={company} sample={sample} />
            )}
          </div>
        );
      })}
    </>
  );
}

function Outlook() {
  const t = useText();
  const deals = useRows("deals", useRead("deals")),
    stages = useRows("pipeline_stages", useRead("pipeline_stages")),
    staff = useRows<Employee>("sales");
  if (!deals.data || !stages.data || !staff.data) return null;
  const { groups, incomplete } = monthlyOutlook(
    deals.data,
    stages.data,
    staff.data,
  );
  const money = (v: number) =>
    v.toLocaleString("en-US", { maximumFractionDigits: 2 });
  return (
    <section className="space-y-2 rounded-xl border p-3">
      <h3 className="font-semibold">
        {t(
          "ยอดดีลเปิดตามเดือนคาดปิดและผู้ดูแล",
          "Open opportunities by expected close month and owner",
        )}
      </h3>
      <p className="text-xs text-muted-foreground">
        {t(
          "แยกสกุลเงิน · ไม่รวมออเดอร์และยอดบิล",
          "Separate currencies · excludes orders and invoices",
        )}
      </p>
      {!groups.length && (
        <p>{t("ยังไม่มียอดที่ประเมินได้", "No eligible amounts yet")}</p>
      )}
      {groups.map((g) => (
        <details key={JSON.stringify([g.month, g.owner, g.currency])}>
          <summary className="cursor-pointer">
            {g.month} ·{" "}
            {staffLabel(staff.data.find((s) => String(s.id) === g.owner)!)} ·{" "}
            {money(g.amount)} {g.currency} · {t("ถ่วงน้ำหนัก", "Weighted")}{" "}
            {money(g.weighted)} {g.currency}
          </summary>
          {g.ids.map((id) => (
            <Link
              className={"block " + link}
              key={id}
              to={"/deals/" + id + "/show"}
            >
              {deals.data.find((d) => d.id === id)?.name || "#" + id}
            </Link>
          ))}
        </details>
      ))}
      <details>
        <summary className="cursor-pointer">
          {t("ดีลที่ข้อมูลไม่ครบ", "Incomplete opportunities")} (
          {incomplete.length})
        </summary>
        {incomplete.map((d) => (
          <Link
            className={"block " + link}
            key={d.id}
            to={"/deals/" + d.id + "/show"}
          >
            {String(d.name ?? d.id)}
          </Link>
        ))}
      </details>
    </section>
  );
}
