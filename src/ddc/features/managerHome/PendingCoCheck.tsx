import { CheckCircle2, FlaskConical, Inbox, Undo2 } from "lucide-react";
import { Link } from "react-router";
import type { RequestGroup } from "../fulfillment/requests/groups";
import { dateText, type Translate } from "../fulfillment/presentation";
import { qty } from "../forecastActual/useForecastActual";
import { coCheckLink } from "./useManagerQueue";

function Card({ group, t }: { group: RequestGroup; t: Translate }) {
  const r = group.request!;
  const production = r.body.environment === "production";
  const unit = group.lines[0]?.plan.data.unit ?? r.body.unit ?? "";
  return (
    <li className="mh-card">
      <div className="mh-card-head">
        <span className="mh-card-title">
          {group.customer || r.body.account}
        </span>
        <span className={production ? "mh-badge mh-badge-danger" : "mh-badge"}>
          <FlaskConical className="size-3.5" aria-hidden="true" />
          {production ? "D365 PRODUCTION" : "D365 TEST"}
        </span>
      </div>
      <dl className="mh-figures">
        <div>
          <dt>Forecast</dt>
          <dd>
            {qty(group.forecastTotal)} {unit}
          </dd>
        </div>
        <div>
          <dt>Actual</dt>
          <dd className="mh-strong">
            {qty(group.actualTotal ?? 0)} {unit}
          </dd>
        </div>
        <div>
          <dt>{t("วันส่ง", "Delivery")}</dt>
          <dd>{r.body.receiptDate || "—"}</dd>
        </div>
      </dl>
      <p className="mh-who">
        {t("ขอโดย ", "Requested by ")}
        {group.requester || r.requested_by}
        {" · "}
        {t(`${group.lines.length} รายการ`, `${group.lines.length} lines`)}
        {" · "}
        {dateText(r.created_at, t, true)}
      </p>
      <div className="mh-actions">
        <Link to={coCheckLink(group.key)} className="mh-btn mh-btn-primary">
          <CheckCircle2 className="size-4" aria-hidden="true" />
          {t("ตรวจและอนุมัติ", "Review & approve")}
        </Link>
        <Link to={coCheckLink(group.key)} className="mh-btn">
          <Undo2 className="size-4" aria-hidden="true" />
          {t("ส่งกลับ", "Return")}
        </Link>
      </div>
    </li>
  );
}

/** "Waiting for co-check" grid on the manager home. */
export function PendingCoCheck({
  groups,
  loading,
  t,
}: {
  groups: RequestGroup[];
  loading: boolean;
  t: Translate;
}) {
  return (
    <section className="mh-section" aria-labelledby="mh-pending-title">
      <div className="mh-section-head">
        <h2 id="mh-pending-title">{t("รอตรวจร่วม", "Waiting for co-check")}</h2>
        <span className="mh-count">{qty(groups.length)}</span>
      </div>
      {loading ? (
        <p role="status" className="text-sm text-muted-foreground">
          {t("กำลังอ่านคำขอเปิด SO…", "Loading SO requests…")}
        </p>
      ) : groups.length === 0 ? (
        <div className="mh-empty">
          <Inbox className="size-6" aria-hidden="true" />
          <p>
            {t(
              "ไม่มีคำขอเปิด SO ที่รอตรวจร่วม",
              "No SO request is waiting for co-check",
            )}
          </p>
        </div>
      ) : (
        <ul className="mh-grid">
          {groups.map((g) => (
            <Card key={g.key} group={g} t={t} />
          ))}
        </ul>
      )}
    </section>
  );
}
