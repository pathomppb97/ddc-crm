import {
  EvidenceAccessError,
  useDashboardEvidence,
} from "../providers/useDashboardEvidence";
import { useGetIdentity } from "ra-core";
import { Link } from "react-router";
import { ArrowUpRight, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getResourceDef } from "../resources/registry";
import type {
  DashboardEvidenceMetric,
  DashboardEvidenceSource,
} from "../domain/dashboardEvidenceTypes";
import { dateText, useText, type Translate } from "./fulfillment/presentation";
import {
  activityCoverage,
  evidenceSources,
  fulfillmentCoverage,
  type MetricDefinition,
} from "./dashboardEvidenceLabels";

const registerPath = (resource: string) =>
  resource === "fulfillment"
    ? "/fulfillment"
    : resource === "tasks" || getResourceDef(resource)?.childOnly
      ? null
      : `/${resource}?filter=%7B%7D&displayedFilters=%7B%7D&page=1`;
const number = (value: number, t: Translate) =>
  value.toLocaleString(t("th-TH", "en-GB"), { maximumFractionDigits: 1 });
const words = (pair: readonly [string, string], t: Translate) =>
  t(pair[0], pair[1]);
const linkStyle =
  "inline-flex max-w-full items-center gap-1 text-primary underline underline-offset-2 hover:text-foreground";

function Scope({
  source,
  t,
}: {
  source: DashboardEvidenceSource;
  t: Translate;
}) {
  if (source.scope === "linked")
    return <>{t("ตามสิทธิ์ข้อมูลที่อ้างอิง", "Readable parent records")}</>;
  return (
    <>
      {source.scope === "own"
        ? t(
            "เฉพาะรายการในขอบเขตบัญชีของคุณ",
            "Records within your account scope",
          )
        : t("ทุกทีมในทะเบียนนี้", "All teams in this register")}
    </>
  );
}

function Coverage({
  definitions,
  metrics,
  t,
}: {
  definitions: MetricDefinition[];
  metrics: Map<string, DashboardEvidenceMetric>;
  t: Translate;
}) {
  return (
    <ul className="divide-y">
      {definitions
        .filter((def) => metrics.has(def.key))
        .map((def) => {
          const metric = metrics.get(def.key)!;
          const { value, denominator } = metric;
          const known = value !== null && denominator !== null;
          const deficit = known ? Math.max(0, denominator - value) : null;
          const route = def.route ?? registerPath(metric.source);
          const label = words(def.name, t);
          return (
            <li
              key={def.key}
              className="grid gap-1 py-2.5 text-sm sm:grid-cols-[minmax(0,1fr)_minmax(10rem,0.8fr)] sm:gap-x-4"
            >
              <span>{label}</span>
              <span className="font-medium tabular-nums">
                {!known
                  ? t("ข้อมูลไม่เพียงพอ", "Insufficient data")
                  : denominator === 0
                    ? t("ยังไม่มีรายการที่ใช้คำนวณ", "No eligible records")
                    : `${number(value, t)} / ${number(denominator, t)} ${words(def.base, t)} · ${number((100 * value) / denominator, t)}%`}
              </span>
              {deficit !== null && deficit > 0 && (
                <div className="text-xs text-muted-foreground sm:col-span-2">
                  <strong className="text-foreground">
                    {t("ยังไม่มีหลักฐานครบ", "Without matching evidence")} ·{" "}
                    {number(deficit, t)} {words(def.base, t)}.
                  </strong>{" "}
                  {def.missing && words(def.missing, t)}{" "}
                  {!!metric.reviewIds?.length && (
                    <span className="mt-1 flex flex-wrap items-center gap-2">
                      <span>
                        {t(
                          "เปิดรายการที่ต้องตรวจ",
                          "Review individual records",
                        )}{" "}
                        ({metric.reviewIds.length}/{number(deficit, t)})
                      </span>
                      {metric.reviewIds.map((id) => (
                        <Link
                          key={id}
                          className={linkStyle}
                          to={`/${metric.source}/${encodeURIComponent(id)}/show`}
                          aria-label={label + " #" + id}
                        >
                          #{id}
                        </Link>
                      ))}
                    </span>
                  )}
                  {route && (
                    <Link
                      to={route}
                      className={linkStyle}
                      aria-label={
                        t("ตรวจสอบรายการ", "Review records") + " · " + label
                      }
                    >
                      {t("ตรวจสอบรายการ", "Review records")}
                      <ArrowUpRight className="size-3" aria-hidden="true" />
                    </Link>
                  )}
                </div>
              )}
            </li>
          );
        })}
    </ul>
  );
}

const workIndicators = [
  [
    "stockShortLines",
    "บรรทัดพาร์ทที่ยืนยันว่าจัดสรรไม่ครบ",
    "Lines with confirmed allocation shortages",
    "short",
  ],
  ["openOrders", "งานที่ยังเปิดอยู่", "Open orders", "open"],
  ["prSubmitted", "PR รออนุมัติ", "PRs awaiting approval", "approval"],
  ["ordersOverdue", "งานเปิดเกินกำหนดสัญญา", "Overdue open orders", "late"],
  [
    "ordersInTransit",
    "งานที่มีของระหว่างขนส่ง",
    "Orders in transit",
    "transit",
  ],
  ["delivered", "ลูกค้ารับครบ", "Delivered in full", "complete"],
  [
    "averageLeadDays",
    "Lead time เฉลี่ยถึงลูกค้ารับครบ",
    "Average order-to-receipt lead time",
    "complete",
  ],
] as const;

const movement = [
  ["ordersOnHold", "งานที่พักไว้", "On hold", "hold"],
  ["dispatched", "มีการส่งออกแล้ว", "With a dispatch", "dispatched"],
  [
    "prApproved",
    "PR ผ่านอนุมัติ รวมขั้นตอนหลังอนุมัติ",
    "Approved PRs including later stages",
    "approvalGranted",
  ],
  ["prRejected", "PR ถูกปฏิเสธ", "Rejected PRs", "rejected"],
  [
    "prOrdered",
    "ออก PO แล้ว รอรับจากผู้ขาย",
    "PO issued, awaiting supplier receipt",
    "ordered",
  ],
  ["prReceived", "รับของจากผู้ขายแล้ว", "Supplier goods received", "received"],
] as const;

function Operations({
  source,
  metrics,
  t,
}: {
  source: DashboardEvidenceSource | undefined;
  metrics: Map<string, DashboardEvidenceMetric>;
  t: Translate;
}) {
  if (!source)
    return (
      <p className="text-sm text-muted-foreground">
        {t(
          "บัญชีนี้ไม่มีสิทธิ์อ่านทะเบียน Order",
          "Your account cannot read the fulfillment register.",
        )}
      </p>
    );
  if (source.count === null)
    return (
      <p className="text-sm">
        {t(
          "อ่านแหล่งข้อมูล Order ไม่ได้ สถานะงาน สต็อก PR และการส่งมอบยังไม่ทราบ",
          "The order source is unavailable. Work, stock, PR and delivery statuses are unknown.",
        )}
      </p>
    );
  return (
    <section
      className="space-y-3"
      aria-label={t("สถานะ Order ปัจจุบัน", "Current order status")}
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="font-semibold">
          {t("Order ในทะเบียนติดตาม", "Fulfillment register")} ·{" "}
          {number(source.count, t)}
        </h3>
        <Link to="/fulfillment" className={linkStyle}>
          {t("เปิดทะเบียน Order", "Open fulfillment register")}
          <ArrowUpRight className="size-3.5" aria-hidden="true" />
        </Link>
      </div>
      <p className="text-xs text-muted-foreground">
        <Scope source={source} t={t} />
      </p>
      {source.count === 0 ? (
        <p className="rounded-md bg-muted/55 p-3 text-sm">
          {t(
            "ยังไม่มี Order ที่ทีมบันทึกในขอบเขตนี้ จึงยังระบุยอดสต็อก สถานะ PR การส่งมอบ หรือ Lead time จากทะเบียนนี้ไม่ได้ เปิดงานจาก Order ที่ยืนยันแล้วเพื่อเริ่มติดตาม",
            "No fulfillment orders have been recorded in this scope. Stock, PR, delivery and lead time are unknown here. Enter a confirmed order to begin tracking.",
          )}
        </p>
      ) : (
        <>
          <div className="grid gap-px overflow-hidden rounded-md border bg-border sm:grid-cols-2 xl:grid-cols-3">
            {workIndicators.map(([key, th, en, status]) => {
              const metric = metrics.get(key);
              const unavailable = metric?.value == null;
              const average = key === "averageLeadDays";
              const measurable = average && (metric?.denominator ?? 0) > 0;
              return (
                <Link
                  key={key}
                  to={"/fulfillment?status=" + status}
                  className="flex min-w-0 flex-col gap-1 bg-card p-3 hover:bg-muted"
                >
                  <span className="text-sm">{t(th, en)}</span>
                  <strong className="text-xl tabular-nums">
                    {unavailable || (average && !measurable)
                      ? "—"
                      : number(metric.value!, t) +
                        (average ? " " + t("วัน", "days") : "")}
                  </strong>
                  {key === "stockShortLines" && metric?.denominator != null && (
                    <small className="text-muted-foreground">
                      {t("บรรทัดที่ประเมินได้", "Assessed lines")} ·{" "}
                      {number(metric.denominator, t)}
                    </small>
                  )}
                  {key === "ordersOverdue" && metric?.denominator != null && (
                    <small className="text-muted-foreground">
                      {t(
                        "งานเปิดที่มีวันกำหนดถึง",
                        "Open orders with a promise",
                      )}{" "}
                      · {number(metric.denominator, t)}
                    </small>
                  )}
                  {key === "prSubmitted" && metric?.denominator != null && (
                    <small className="text-muted-foreground">
                      {t(
                        "Order ที่มี PR ตั้งแต่ร่างขึ้นไป",
                        "Orders with a PR, including drafts",
                      )}{" "}
                      · {number(metric.denominator, t)}
                    </small>
                  )}
                  {average && (
                    <small className="text-muted-foreground">
                      {measurable
                        ? t(
                            "จากงานที่ลูกค้ารับครบ",
                            "Completed orders in average",
                          ) +
                          " · " +
                          number(metric!.denominator!, t)
                        : metric?.denominator == null
                          ? t(
                              "หลักฐานไม่เพียงพอในขอบเขตนี้",
                              "Insufficient evidence in this scope",
                            )
                          : t(
                              "รอวันที่ลูกค้ารับครบ",
                              "Awaiting confirmed final receipt",
                            )}
                    </small>
                  )}
                  {!average && unavailable && (
                    <small>{t("ยังไม่มีข้อมูล", "Unknown")}</small>
                  )}
                </Link>
              );
            })}
          </div>
          <details className="rounded-md border px-3 py-2">
            <summary className="cursor-pointer text-sm font-medium">
              {t("ขั้นตอนจัดซื้อและจัดส่ง", "Procurement and dispatch stages")}
            </summary>
            <ul className="mt-2 grid gap-2 text-sm sm:grid-cols-2">
              {movement.map(([key, th, en, status]) => {
                const m = metrics.get(key);
                return (
                  <li key={key}>
                    <Link
                      to={"/fulfillment?status=" + status}
                      className={linkStyle}
                    >
                      {t(th, en)} ·{" "}
                      {m?.value === null || m?.value === undefined
                        ? t("ยังไม่ทราบ", "Unknown")
                        : number(m.value, t)}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </details>
          <details className="rounded-md border px-3 py-2" open>
            <summary className="cursor-pointer text-sm font-medium">
              {t("ความครบถ้วนของข้อมูล Order", "Order data coverage")}
            </summary>
            <Coverage
              definitions={fulfillmentCoverage}
              metrics={metrics}
              t={t}
            />
          </details>
        </>
      )}
    </section>
  );
}

export function DashboardEvidence() {
  const t = useText();
  const { error: identityError, refetch: retryIdentity } = useGetIdentity();
  const evidence = useDashboardEvidence();
  const data = evidence.data;
  const denied =
    evidence.error instanceof EvidenceAccessError &&
    [401, 403].includes(evidence.error.status);
  const sources = new Map((data?.sources ?? []).map((s) => [s.key, s]));
  const metrics = new Map((data?.metrics ?? []).map((m) => [m.key, m]));
  const allowed = evidenceSources.filter((s) => sources.has(s.key));
  const withheld = evidenceSources.filter((s) => !sources.has(s.key));
  const populated = allowed.filter(
    (s) => (sources.get(s.key)?.count ?? 0) > 0,
  ).length;
  const empty = allowed.filter((s) => sources.get(s.key)?.count === 0).length;
  const unavailable = allowed.length - populated - empty;
  const overdue = metrics.get("actionsOverdue");
  const documentLinks = metrics.get("distinctDocumentLinks");
  const coreRegisters = [
    "companies",
    "action_items",
    "customer_requirements",
    "products",
  ].flatMap((key) => {
    const source = sources.get(key);
    const def = evidenceSources.find((d) => d.key === key);
    return source && def ? [{ source, def }] : [];
  });
  return (
    <section
      aria-label={t(
        "สถานะงานและความครบถ้วนของข้อมูล",
        "Operations and data coverage",
      )}
      className="min-w-0 space-y-4 rounded-lg border bg-card p-4 sm:p-5"
    >
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-lg font-semibold">
            {t(
              "สถานะงานและความครบถ้วนของข้อมูล",
              "Operations and data coverage",
            )}
          </h2>
          <p className="mt-1 text-xs text-muted-foreground">
            {t(
              "รวมทุกช่วงเวลาตามสิทธิ์ของคุณ ส่วนนี้ไม่ใช้ตัวกรองยอดขาย",
              "All dates within your access scope. Sales filters do not apply here.",
            )}
          </p>
        </div>
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={evidence.isFetching}
          onClick={() => {
            if (identityError) void retryIdentity();
            else if (
              evidence.error instanceof EvidenceAccessError &&
              evidence.error.status === 401
            )
              window.location.reload();
            else void evidence.refetch();
          }}
        >
          <RefreshCw className="size-3.5" />
          {t("อ่านสถานะล่าสุด", "Refresh operations")}
        </Button>
      </header>
      {evidence.isPending && !identityError && (
        <p role="status" className="text-sm">
          {t("กำลังอ่านทะเบียนจาก CRM…", "Reading CRM registers…")}
        </p>
      )}
      {(identityError || evidence.isError) && (
        <p role="alert" className="text-sm">
          {identityError
            ? t("อ่านบัญชีผู้ใช้ไม่สำเร็จ", "Could not load your CRM account.")
            : denied
              ? (evidence.error as EvidenceAccessError).status === 401
                ? t(
                    "เซสชัน CRM หมดอายุ กรุณาเข้าสู่ระบบอีกครั้ง",
                    "Your CRM session expired. Sign in again.",
                  )
                : t(
                    "บัญชีนี้ไม่มีสิทธิ์ดูแหล่งข้อมูลในรายงานนี้",
                    "Your account cannot read the sources in this report.",
                  )
              : data
                ? t(
                    "อ่านข้อมูลรอบล่าสุดไม่สำเร็จ กำลังแสดงข้อมูลตามเวลาที่อ่านสำเร็จด้านล่าง",
                    "Refresh failed. Showing the last successful read below.",
                  )
                : t(
                    "อ่านรายงานจาก CRM ไม่สำเร็จ กรุณาลองอีกครั้ง",
                    "Could not read the CRM report. Please retry.",
                  )}
        </p>
      )}
      {data && !denied && !identityError && (
        <>
          <p className="text-xs text-muted-foreground">
            {t("อ่านจาก CRM เมื่อ", "CRM read at")}{" "}
            <time dateTime={data.generatedAt}>
              {dateText(data.generatedAt, t, true)}
            </time>{" "}
            ({t("เวลาไทย", "Bangkok")})
          </p>
          {coreRegisters.length > 0 && (
            <dl className="grid grid-cols-2 gap-x-3 gap-y-2 border-y py-3 md:grid-cols-4">
              {coreRegisters.map(({ source, def }) => (
                <div key={def.key} className="min-w-0">
                  <dt className="text-xs text-muted-foreground">
                    <Link to={registerPath(def.key)!} className={linkStyle}>
                      {words(def.name, t)}
                      <ArrowUpRight className="size-3" aria-hidden="true" />
                    </Link>
                  </dt>
                  <dd className="mt-1 font-semibold tabular-nums">
                    {source.count === null
                      ? t("ยังอ่านไม่ได้", "Unavailable")
                      : number(source.count, t)}
                  </dd>
                </div>
              ))}
            </dl>
          )}
          <Operations
            source={sources.get("fulfillment")}
            metrics={metrics}
            t={t}
          />
          {overdue?.value != null && (
            <div className="flex flex-wrap items-baseline justify-between gap-2 border-t pt-3 text-sm">
              <span>
                {t(
                  "งานติดตามที่เลยกำหนดและยังเปิดอยู่",
                  "Overdue open follow-ups",
                )}{" "}
                <strong>{number(overdue.value, t)}</strong>
              </span>
              <Link to="/calendar" className={linkStyle}>
                {t("เปิดปฏิทินงานติดตาม", "Open follow-up calendar")}
                <ArrowUpRight className="size-3" aria-hidden="true" />
              </Link>
            </div>
          )}
          <details className="rounded-md border px-3 py-2">
            <summary className="cursor-pointer text-sm font-medium">
              {t(
                "ตรวจความครบถ้วนของข้อมูลลูกค้า งานขาย และพาร์ท",
                "Review customer, sales and part data coverage",
              )}
            </summary>
            {activityCoverage.some((d) => metrics.has(d.key)) ? (
              <Coverage
                definitions={activityCoverage}
                metrics={metrics}
                t={t}
              />
            ) : (
              <p className="mt-2 text-sm">
                {t(
                  "ไม่มีหัวข้อที่อ่านได้ในขอบเขตนี้",
                  "No coverage measures are available in this scope.",
                )}
              </p>
            )}
            {documentLinks?.value != null && (
              <p className="border-t pt-2 text-xs text-muted-foreground">
                {t(
                  "URL อ้างอิงที่ไม่ซ้ำในทะเบียน",
                  "Distinct URLs recorded in document references",
                )}{" "}
                · {number(documentLinks.value, t)}.{" "}
                {t(
                  "การเข้าถึงไฟล์ต้องตรวจที่ปลายทาง",
                  "File availability requires a separate check.",
                )}
              </p>
            )}
          </details>
          <details className="rounded-md border px-3 py-2">
            <summary className="cursor-pointer text-sm font-medium">
              {t("ทะเบียนข้อมูล CRM", "CRM source registers")} ·{" "}
              {t("มีข้อมูล", "With records")} {populated} · {t("ว่าง", "Empty")}{" "}
              {empty}
              {unavailable > 0 &&
                " · " + t("อ่านไม่ได้", "Unavailable") + " " + unavailable}
            </summary>
            <ul className="mt-2 divide-y">
              {allowed.map((def) => {
                const source = sources.get(def.key)!;
                const route = registerPath(def.key);
                const title = words(def.name, t);
                return (
                  <li
                    key={def.key}
                    className="grid gap-1 py-2 text-sm sm:grid-cols-[minmax(0,1.3fr)_minmax(8rem,.6fr)_minmax(0,1fr)]"
                  >
                    <span>
                      {route ? (
                        <Link className={linkStyle} to={route}>
                          {title}
                          <ArrowUpRight className="size-3" aria-hidden="true" />
                        </Link>
                      ) : (
                        title
                      )}
                    </span>
                    <strong className="tabular-nums">
                      {source.count === null
                        ? t("ไม่พบแหล่งข้อมูล", "Source unavailable")
                        : number(source.count, t) +
                          " " +
                          t("รายการ", "records")}
                    </strong>
                    <span className="text-xs text-muted-foreground">
                      <Scope t={t} source={source} />
                      {source.updatedAt &&
                        " · " +
                          t("ปรับปรุง", "Updated") +
                          " " +
                          dateText(source.updatedAt, t, true)}
                    </span>
                    {source.count === 0 && (
                      <span className="text-xs text-muted-foreground sm:col-span-3">
                        {words(def.empty, t)}
                      </span>
                    )}
                  </li>
                );
              })}
            </ul>
            {withheld.length > 0 && (
              <p className="border-t pt-2 text-xs text-muted-foreground">
                {t("ทะเบียนนอกสิทธิ์การอ่าน", "Registers outside your access")}{" "}
                · {withheld.map((s) => words(s.name, t)).join(", ")}
              </p>
            )}
          </details>
        </>
      )}
    </section>
  );
}
