import { Link } from "react-router";
import { ChevronRight, MapPin, Plus, Undo2, UserRound } from "lucide-react";
import { EmptyState } from "../../ui/StateViews";
import { dateText, type useText } from "../fulfillment/presentation";
import { stageLabels } from "../workCenterItems";
import { requestSteps, type SalesHomeData } from "./model";
import "./salesHome.css";

type Props = {
  data: SalesHomeData;
  name: string;
  today: string;
  loading: boolean;
  failed: string[];
  canCreate: boolean;
  t: ReturnType<typeof useText>;
};

const requestUrl = (key: string) =>
  "/fulfillment?tab=requests&request=" + encodeURIComponent(key);

/** Sales / Sales Engineer home: today's work first, then own SO requests. */
export function SalesHome({
  data,
  name,
  today,
  loading,
  failed,
  canCreate,
  t,
}: Props) {
  const steps = [
    t("Sales ขอ", "Request"),
    t("ยืนยัน Actual", "Actual"),
    t("Manager ตรวจ", "Manager"),
    t("เปิด SO D365", "D365 SO"),
  ];
  const day = new Date(today + "T12:00:00+07:00").toLocaleDateString(
    t("th-TH", "en-GB"),
    { dateStyle: "full", timeZone: "Asia/Bangkok" },
  );
  const stats = [
    { label: t("นัดวันนี้", "Due today"), value: data.todayTasks.length },
    {
      label: t("คำขอถูกส่งกลับ", "Returned"),
      value: data.returned.length,
      alert: data.returned.length > 0,
    },
    {
      label: t("ออก SO เดือนนี้", "SO issued this month"),
      value: data.issuedThisMonth,
    },
  ];
  const todo = data.returned.length + data.todayTasks.length;
  return (
    <div className="sales-home">
      <header className="sh-band">
        <div>
          <p>{day}</p>
          <h1>
            {t("สวัสดี", "Hello")} {name}
          </h1>
        </div>
        {canCreate && (
          <Link className="sh-primary" to="/fulfillment?lane=forecast">
            <Plus size={18} aria-hidden="true" />
            {t("สร้างคำขอ SO", "New SO request")}
          </Link>
        )}
      </header>
      {failed.length > 0 && (
        <p className="sh-alert" role="alert">
          {t("โหลดข้อมูลไม่ครบ", "Incomplete data")}: {failed.join(", ")}
        </p>
      )}
      <section className="sh-stats" aria-label={t("สรุป", "Summary")}>
        {stats.map((s) => (
          <div key={s.label} data-alert={s.alert || undefined}>
            <strong>{loading ? "…" : s.value}</strong>
            <span>{s.label}</span>
          </div>
        ))}
      </section>
      <div className="sh-columns">
        <section className="sh-card">
          <h2>
            {t("ต้องทำวันนี้", "To do today")}{" "}
            <span>{loading ? "…" : todo}</span>
          </h2>
          {!loading && !todo && (
            <EmptyState title={t("ไม่มีงานค้างวันนี้", "Nothing due today")} />
          )}
          {data.returned.map((r) => (
            <Link
              key={r.key}
              className="sh-row"
              data-tone="danger"
              to={requestUrl(r.key)}
            >
              <i>
                <Undo2 size={18} aria-hidden="true" />
              </i>
              <div>
                <strong>{r.customer}</strong>
                <p>{r.summary}</p>
                <p className="sh-reason">
                  {t("เหตุผลจาก Manager", "Manager reason")}: {r.reason || "—"}
                </p>
              </div>
              <ChevronRight size={16} aria-hidden="true" />
            </Link>
          ))}
          {data.todayTasks.map((task) => (
            <div
              key={task.id}
              className="sh-row"
              data-tone={task.due < today ? "late" : undefined}
            >
              <i>
                <MapPin size={18} aria-hidden="true" />
              </i>
              <div>
                <strong>{task.title}</strong>
                <p>
                  {task.detail}
                  {task.due < today && " · " + t("เลยนัด", "Overdue")}
                </p>
                <div className="sh-links">
                  {task.companyId && (
                    <Link to={"/field-visit?companyId=" + task.companyId}>
                      <MapPin size={15} aria-hidden="true" />
                      {t("เช็กอิน", "Check in")}
                    </Link>
                  )}
                  {task.companyId && (
                    <Link to={"/companies/" + task.companyId + "/show"}>
                      <UserRound size={15} aria-hidden="true" />
                      {t("ดูลูกค้า", "Customer")}
                    </Link>
                  )}
                  <Link to={"/action_items/" + task.id + "/show"}>
                    {t("รายละเอียด", "Details")}
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </section>
        <section className="sh-card">
          <h2>
            {t("คำขอ SO ของฉัน", "My SO requests")}{" "}
            <span>{loading ? "…" : data.requests.length}</span>
          </h2>
          {!loading && !data.requests.length && (
            <EmptyState title={t("ยังไม่มีคำขอ SO", "No SO requests yet")} />
          )}
          {data.requests.map((r) => (
            <Link key={r.key} className="sh-request" to={requestUrl(r.key)}>
              <div className="sh-request-head">
                <strong>{r.customer}</strong>
                <b data-stage={r.stage}>{t(...stageLabels[r.stage])}</b>
              </div>
              <p>
                {r.summary}
                {r.so && " · SO " + r.so}
                {r.date && " · " + dateText(r.date, t)}
              </p>
              <ol
                className="sh-steps"
                aria-label={t("ความคืบหน้า", "Progress")}
              >
                {requestSteps(r.stage).map((state, i) => (
                  <li
                    key={i}
                    data-state={state}
                    data-returned={
                      r.stage === "returned" && state === "current"
                        ? true
                        : undefined
                    }
                  >
                    <span />
                    <small>{steps[i]}</small>
                  </li>
                ))}
              </ol>
            </Link>
          ))}
        </section>
      </div>
    </div>
  );
}
