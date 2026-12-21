import { crmFetch } from "@/ddc/providers/viewAs";
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  useCanAccess,
  useGetIdentity,
  useNotify,
  type RaRecord,
} from "ra-core";
import { Link } from "react-router";
import { Button } from "@/components/ui/button";
import { useDdcLocale } from "../ui/labels";
import { useRows } from "./useFollowUps";
import {
  demandGroups,
  qualityRows,
  possibleDuplicates,
} from "../domain/salesReadiness";
import { reviewState, validDay } from "../domain/followUp";
import { validQualification } from "../domain/salesPaths";
import { readRegister } from "./fulfillment/client";
import { useFulfillmentAccess } from "../providers/useFulfillmentAccess";
import { staffLabel, type Employee, type FollowUp } from "./followUpAssignment";
import { BulkAssign } from "./BulkAssign";
import { QuickContact } from "./QuickContact";

const field =
  "min-h-10 rounded-lg border bg-background px-2 min-w-0 max-w-full";
const link = "font-medium text-primary underline underline-offset-4";
const line =
  "flex flex-wrap items-center gap-3 border-t py-3 [overflow-wrap:anywhere]";
const href = (resource: string, id: unknown) =>
  "/" + resource + "/" + encodeURIComponent(String(id)) + "/show";
function useReadable(resource: string) {
  return !!useCanAccess({ resource, action: "list" }).canAccess;
}
function useText() {
  const th = useDdcLocale() === "th";
  return (a: string, b: string) => (th ? a : b);
}
type Props = {
  companies?: RaRecord[];
  tasks: FollowUp[];
  staff: Employee[];
  samples?: RaRecord[];
  development: boolean;
  manage: boolean;
  transfer: boolean;
  log: boolean;
};
export function SalesReadiness(props: Props) {
  const { companies, staff, tasks, development, samples } = props;
  const t = useText();
  const [q, search] = useState(""),
    [province, region] = useState(""),
    [owner, employee] = useState(""),
    [group, choose] = useState("");
  const options = useRows("master_options", useReadable("master_options"));
  const active = useMemo(
    () => staff.filter((s) => s.disabled === false),
    [staff],
  );
  const contacts = useRows("contacts", useReadable("contacts"));
  const filtered = useMemo(
    () =>
      companies?.filter(
        (c) =>
          (!province || province === c.province) &&
          (!group || String(c.customer_group_id) === group) &&
          (!owner ||
            (owner === "none"
              ? !active.some((a) => String(a.id) === String(c.sales_id))
              : owner === String(c.sales_id))) &&
          [c.name, c.customer_code, c.province]
            .join(" ")
            .toLowerCase()
            .includes(q.trim().toLowerCase()),
      ),
    [companies, province, group, owner, active, q],
  );
  if (!companies || !filtered)
    return (
      <p role="status">
        {t("กำลังตรวจสิทธิ์และข้อมูลลูกค้า", "Checking customer access")}
      </p>
    );
  const ids = new Set(filtered.map((c) => String(c.id)));
  const scoped = tasks.filter(
    (r) => !(q || owner || province || group) || ids.has(String(r.company_id)),
  );
  const scope = JSON.stringify([q, province, owner, group]);
  return (
    <div className="min-w-0 space-y-4">
      <h2 className="text-lg font-semibold">
        {development
          ? t("พัฒนาลูกค้า", "Sales development")
          : t("คุณภาพข้อมูล", "Data quality")}
      </h2>
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        <input
          className={field}
          type="search"
          aria-label={t("ค้นหาลูกค้า", "Search customers")}
          placeholder={t("ชื่อลูกค้า / รหัส", "Name / code")}
          value={q}
          onChange={(e) => search(e.target.value)}
        />
        <select
          className={field}
          aria-label={t("จังหวัด", "Province")}
          value={province}
          onChange={(e) => region(e.target.value)}
        >
          <option value="">{t("ทุกจังหวัด", "All provinces")}</option>
          {[
            ...new Set(
              companies.map((c) => String(c.province || "")).filter(Boolean),
            ),
          ]
            .sort()
            .map((p) => (
              <option key={p}>{p}</option>
            ))}
        </select>
        <select
          className={field}
          aria-label={t("ผู้ดูแลลูกค้า", "Account owner")}
          value={owner}
          onChange={(e) => employee(e.target.value)}
        >
          <option value="">{t("ผู้ดูแลทุกคน", "All owners")}</option>
          <option value="none">{t("ไม่มีผู้ดูแล", "No active owner")}</option>
          {active.map((s) => (
            <option key={s.id} value={s.id}>
              {staffLabel(s)}
            </option>
          ))}
        </select>
        <select
          className={field}
          aria-label={t("กลุ่มลูกค้า", "Customer group")}
          value={group}
          onChange={(e) => choose(e.target.value)}
        >
          <option value="">{t("ทุกกลุ่มลูกค้า", "All groups")}</option>
          {options.data
            ?.filter((o) => o.category === "customer_group")
            .map((o) => (
              <option key={o.id} value={o.id}>
                {o.name}
              </option>
            ))}
        </select>
      </div>
      {development ? (
        <Development
          key={scope}
          {...props}
          companies={filtered}
          samples={samples}
        />
      ) : (
        <Quality
          key={scope}
          {...props}
          companies={filtered}
          tasks={scoped}
          contacts={contacts.data}
          filtered={!!(q || owner || province || group)}
        />
      )}
    </div>
  );
}
function Quality({
  companies,
  samples,
  staff,
  tasks,
  contacts,
  manage,
  transfer,
  filtered,
}: Props & {
  companies: RaRecord[];
  contacts?: RaRecord[];
  filtered: boolean;
}) {
  const t = useText(),
    notify = useNotify();
  const { canAccess: canExport } = useCanAccess({
    resource: "reports",
    action: "export",
  });
  const [view, pick] = useState("owners"),
    [selection, select] = useState<string[]>([]);
  const [version, bump] = useState(0);
  const { identity } = useGetIdentity();
  const access = useFulfillmentAccess();
  const orders = useQuery({
    queryKey: ["fulfillment-register", identity?.id],
    enabled: access && !!identity,
    queryFn: ({ signal }) => readRegister(signal),
    gcTime: 0,
    refetchInterval: 60000,
  });
  const activity = useRows("activities", useReadable("activities"));
  const products = useRows("products", useReadable("products"));
  const applications = useRows(
    "product_machine_applications",
    useReadable("product_machine_applications"),
  );
  const linked = new Set(
    applications.data
      ?.filter(
        (a) =>
          a.verification_status === "verified" &&
          a.verified_by != null &&
          String(a.verification_source ?? "").trim(),
      )
      .map((a) => String(a.product_id)),
  );
  const unverified =
    applications.data &&
    products.data?.filter((p) => !linked.has(String(p.id)));
  const visible = new Set(companies.map((c) => String(c.id)));
  const scoped = orders.data?.records.filter((r) =>
    visible.has(r.data.companyId),
  );
  const checks = samples?.filter((s) => visible.has(String(s.company_id)));
  const missing =
    checks && activity.data
      ? checks.length -
        reviewState(checks, activity.data).bySample.size -
        reviewState(checks, activity.data).archived.size
      : undefined;
  const duplicates = useMemo(() => possibleDuplicates(companies), [companies]);
  const result = qualityRows(companies, tasks, staff, contacts);
  const taskView = view === "tasks" || view === "dates";
  const resource = taskView ? "action_items" : "companies";
  const assign = taskView ? manage : transfer;
  const lists: Record<string, [string, RaRecord[] | undefined]> = {
    owners: [t("ลูกค้าขาดผู้ดูแล", "Missing account owner"), result.owners],
    contacts: [t("ไม่มีผู้ติดต่อ", "Missing contacts"), result.missingContacts],
    tasks: [t("งานขาดผู้รับผิดชอบ", "Unassigned tasks"), result.noOwner],
    dates: [t("งานขาดวันนัด", "Undated tasks"), result.noDate],
    duplicates: [
      t("คู่ที่อาจซ้ำ", "Possible duplicates"),
      duplicates.map((d) => d.source),
    ],
  };
  const rows = lists[view][1] ?? [];
  const checked = rows.filter((r) => selection.includes(String(r.id)));
  const history = useQuery({
    queryKey: ["ownership-events", identity?.id, version],
    enabled: manage && transfer,
    queryFn: async () => {
      const res = await crmFetch("/api/crm/owner-history", {
        cache: "no-store",
      });
      if (!res.ok) throw Error("History unavailable");
      return (await res.json()).results as {
        actor_id: string;
        created_at: string;
        changes: string;
      }[];
    },
    gcTime: 0,
  });
  const staffName = (id: unknown) =>
    staff.find((s) => String(s.id) === String(id))?.username ??
    String(id ?? "—");
  const reset = () => {
    select([]);
    bump((n) => n + 1);
  };
  const download = async () => {
    try {
      const res = await crmFetch("/api/crm/quality-export", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          scope: view,
          ids: (checked.length ? checked : rows).map((r) => String(r.id)),
        }),
      });
      if (!res.ok) throw Error("Export denied");
      const { records } = (await res.json()) as { records: string[][] };
      const csv = [
        "issue,resource,id,customer_reference,owner_id,due_date",
        ...records.map((row) =>
          row
            .map(
              (v) =>
                '"' +
                String(v)
                  .replace(/^([\s]*[=+@-])/, "'$1")
                  .replaceAll('"', '""') +
                '"',
            )
            .join(","),
        ),
      ].join("\r\n");
      const a = document.createElement("a");
      a.href = URL.createObjectURL(
        new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" }),
      );
      a.download = "quality-" + view + ".csv";
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    } catch {
      notify(
        t(
          "ส่งออกไม่ได้ กรุณาตรวจสิทธิ์และโหลดใหม่",
          "Export unavailable. Check access and reload.",
        ),
        { type: "warning" },
      );
    }
  };
  return (
    <>
      <div className="rounded-xl border bg-muted/30 p-3">
        <strong>
          {t("ความครบถ้วน", "Completeness")} ·{" "}
          {contacts && result.checks
            ? Math.round((100 * result.passed) / result.checks) +
              "% (" +
              result.passed +
              "/" +
              result.checks +
              ")"
            : "—"}
        </strong>
        <p>
          {t(
            "ตรวจผู้ดูแลและผู้ติดต่อต่อลูกค้า ผู้ทำและวันนัดต่องานเปิด",
            "Checks owner and contact per customer, owner and date per open task",
          )}
        </p>
        <p className="text-xs text-muted-foreground">
          {companies.length} {t("ลูกค้า", "customers")} · {tasks.length}{" "}
          {t("งานเปิด", "open tasks")}{" "}
          {filtered &&
            t(
              "· เฉพาะงานที่ผูกกับลูกค้าที่กรอง",
              "· only linked tasks in filter",
            )}
        </p>
      </div>
      <div className="grid grid-cols-2 gap-2 lg:grid-cols-5">
        {Object.entries(lists).map(([k, [name, list]]) => (
          <button
            type="button"
            key={k}
            onClick={() => {
              pick(k);
              select([]);
            }}
            aria-pressed={view === k}
            className={
              "rounded-xl border p-3 text-left " +
              (view === k
                ? "bg-primary text-primary-foreground"
                : "hover:bg-muted")
            }
          >
            {name}
            <strong className="block text-xl">{list?.length ?? "—"}</strong>
          </button>
        ))}
      </div>
      <div className="flex flex-wrap gap-3">
        {[
          [
            "samples",
            t("ยังไม่ทบทวนตัวอย่าง", "Unreviewed samples") +
              " · " +
              (missing ?? "—"),
          ],
          [
            "deliveries",
            t("ขาดวันสัญญา", "Missing promise") +
              " · " +
              (scoped?.filter((r) => !r.data.promisedDate).length ?? "—"),
          ],
          [
            "deliveries",
            t("ขาด ETA", "Missing ETA") +
              " · " +
              (scoped?.filter((r) => !r.data.etaDate).length ?? "—"),
          ],
          [
            "deliveries",
            t("รายการส่งขาดวันรับ", "Shipment lines missing receipt") +
              " · " +
              (scoped?.reduce(
                (n, r) =>
                  n + r.data.shipments.filter((s) => !s.receivedDate).length,
                0,
              ) ?? "—"),
          ],
          ["metrics", t("ดีลข้อมูลไม่ครบ", "Incomplete deals")],
        ].map(([k, l]) => (
          <Link key={l} className={link} to={"/calendar?view=" + k}>
            {l}
          </Link>
        ))}
      </div>
      {unverified && (
        <details>
          <summary className="cursor-pointer">
            {t(
              "สินค้าที่ยังไม่มีหลักฐานยืนยันรุ่นรถ · ทั้งแค็ตตาล็อก",
              "Catalog parts without verified fitment",
            )}{" "}
            ({unverified.length})
          </summary>
          <div className="grid max-h-52 gap-2 overflow-auto py-3 sm:grid-cols-3">
            {unverified.map((p) => (
              <Link className={link} key={p.id} to={href("products", p.id)}>
                {p.part_number || p.name}
              </Link>
            ))}
          </div>
        </details>
      )}
      {manage && transfer && (
        <details>
          <summary className="cursor-pointer font-medium">
            {t("ประวัติโอนล่าสุด · ทุกกลุ่ม", "Recent transfers · all groups")}
          </summary>
          {history.isError && (
            <p role="alert">{t("อ่านประวัติไม่ได้", "History unavailable")}</p>
          )}
          {history.data?.map((e) => (
            <div key={e.created_at} className="border-t py-2">
              {new Date(e.created_at).toLocaleString("en-GB", {
                timeZone: "Asia/Bangkok",
              })}{" "}
              · {staffName(e.actor_id)}
              {(
                JSON.parse(e.changes) as {
                  resource: string;
                  id: string;
                  from: unknown;
                  to: unknown;
                }[]
              ).map((c) => (
                <Link
                  key={c.resource + c.id}
                  className={"block " + link}
                  to={href(c.resource, c.id)}
                >
                  {c.resource} #{c.id} · {staffName(c.from)} → {staffName(c.to)}
                </Link>
              ))}
            </div>
          ))}
        </details>
      )}
      {view === "duplicates" ? (
        <>
          <p>
            {t(
              "ตรวจคู่ที่พบด้วยตนเอง ระบบจะไม่รวมลูกค้าอัตโนมัติ",
              "Review candidates manually. No automatic merge.",
            )}
          </p>
          {duplicates.map((d) => (
            <div key={d.source.id + "/" + d.other.id} className={line}>
              {[d.source, d.other].map((c) => (
                <Link className={link} key={c.id} to={href("companies", c.id)}>
                  {String(c.name)} #{c.id}
                </Link>
              ))}
              {d.reasons.join(", ")}
            </div>
          ))}
        </>
      ) : (
        <>
          {rows.length > 0 && (
            <div className="flex flex-wrap items-center gap-3">
              {assign && view !== "contacts" && (
                <label>
                  <input
                    type="checkbox"
                    checked={checked.length === rows.length}
                    onChange={(e) =>
                      select(
                        e.target.checked ? rows.map((r) => String(r.id)) : [],
                      )
                    }
                  />{" "}
                  {t("เลือกทั้งหมดที่แสดง", "Select all visible")}
                </label>
              )}
              {canExport && assign && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => void download()}
                >
                  {t("ส่งออก CSV", "Export CSV")} (
                  {checked.length || rows.length})
                </Button>
              )}
            </div>
          )}
          {assign && checked.length > 0 && (
            <BulkAssign
              key={JSON.stringify(
                checked.map((r) => [
                  r.id,
                  r.sales_id,
                  r.due_date,
                  r.description,
                  r.name,
                ]),
              )}
              resource={resource}
              rows={checked}
              staff={staff}
              done={reset}
            />
          )}
          {!lists[view][1] ? (
            <p>{t("ตรวจสอบข้อมูลไม่ได้", "Unavailable")}</p>
          ) : (
            !rows.length && <p>{t("ไม่พบรายการ", "No matching records")}</p>
          )}
          <div className="max-h-[65vh] overflow-auto">
            {rows.map((r) => (
              <div className={line} key={r.id}>
                {assign && view !== "contacts" && (
                  <input
                    type="checkbox"
                    className="size-5"
                    aria-label={"#" + r.id}
                    checked={selection.includes(String(r.id))}
                    onChange={(e) =>
                      select(
                        e.target.checked
                          ? [...selection, String(r.id)]
                          : selection.filter((id) => id !== String(r.id)),
                      )
                    }
                  />
                )}
                <Link
                  className={"min-w-0 flex-1 " + link}
                  to={href(resource, r.id)}
                >
                  {r.customer_code || "#" + r.id} · {r.name || r.description}
                </Link>
                <span>
                  {r.province || r.due_date} · {staffName(r.sales_id)}
                </span>
              </div>
            ))}
          </div>
        </>
      )}
    </>
  );
}

function Development({
  companies,
  samples,
  log,
  tasks,
}: Props & { companies: RaRecord[] }) {
  const t = useText(),
    { identity } = useGetIdentity(),
    access = useFulfillmentAccess();
  const orders = useQuery({
    queryKey: ["fulfillment-register", identity?.id],
    enabled: access && !!identity,
    queryFn: ({ signal }) => readRegister(signal),
    gcTime: 0,
    refetchInterval: 60000,
  });
  const req = useRows(
    "customer_requirements",
    useReadable("customer_requirements"),
  );
  const history = useRows(
    "customer_purchase_history",
    useReadable("customer_purchase_history"),
  );
  const activity = useRows("activities", useReadable("activities"));
  const { canAccess: rfq } = useCanAccess({
    resource: "rfqs",
    action: "create",
  });
  const [segment, pick] = useState("all"),
    [status, filter] = useState("all");
  if (!samples || !req.data || !activity.data)
    return (
      <p>{t("กำลังตรวจสิทธิ์และข้อมูล", "Checking access and availability")}</p>
    );
  const groups = demandGroups(
    req.data,
    samples,
    history.data ?? [],
    orders.data?.records.map((r) => r.data.companyId),
  ).filter((g) => companies.some((c) => String(c.id) === g.id));
  const reviews = reviewState(samples, activity.data);
  const completed = activity.data
    .filter((a) => a.status === "completed")
    .sort((a, b) => String(b.start_at).localeCompare(String(a.start_at)));
  const labels: Record<string, string> = {
    all: t("ทุกความต้องการ", "All demand"),
    sample: t("ตัวอย่าง · ไม่พบออเดอร์", "Sample only"),
    demand: t("ความต้องการเท่านั้น", "Demand only"),
    both: t("ตัวอย่างและออเดอร์", "Sample & order"),
    ordered: t("ออเดอร์ · ไม่พบตัวอย่าง", "Order only"),
    unknown: t("ตรวจออเดอร์ไม่ได้", "Orders unavailable"),
  };
  const rows = groups.filter(
    (g) =>
      (segment === "all" || segment === g.segment) &&
      (status === "all" ||
        (status === "season" && g.season) ||
        (status === "new" &&
          !completed.some((a) => String(a.company_id) === g.id)) ||
        (status === "qualified" &&
          completed.some(
            (a) =>
              String(a.company_id) === g.id &&
              validQualification(a.qualification),
          )) ||
        (status === "undated" &&
          !tasks.some(
            (r) => String(r.company_id) === g.id && validDay(r.due_date),
          ))),
  );
  return (
    <>
      <div className="grid grid-cols-2 gap-2 lg:grid-cols-5">
        {Object.entries(labels)
          .filter(
            ([k]) =>
              k === "all" || (orders.data ? k !== "unknown" : k === "unknown"),
          )
          .map(([k, label]) => (
            <button
              key={k}
              className={
                "rounded-xl border p-3 text-left " +
                (segment === k
                  ? "bg-primary text-primary-foreground"
                  : "hover:bg-muted")
              }
              type="button"
              aria-pressed={segment === k}
              onClick={() => pick(k)}
            >
              {label}
              <strong className="block text-xl">
                {k === "all"
                  ? groups.length
                  : groups.filter((g) => g.segment === k).length}
              </strong>
            </button>
          ))}
      </div>
      <p className="text-xs text-muted-foreground">
        {t(
          "นับครั้งเดียวต่อรหัสลูกค้าที่มีความต้องการ เทียบเฉพาะออเดอร์ที่เข้าถึงได้ การจับคู่ยังไม่ยืนยันผลการขายจากตัวอย่าง",
          "One account per requirement group. Visible orders only. Matching does not prove conversion.",
        )}
      </p>
      <div className="flex flex-wrap items-center gap-3">
        <select
          className={field}
          aria-label={t("สถานะติดตาม", "Follow-up status")}
          value={status}
          onChange={(e) => filter(e.target.value)}
        >
          <option value="all">{t("ทุกสถานะ", "All statuses")}</option>
          {history.data && (
            <option value="season">
              {t("มีประวัติฤดูกาล", "With seasonal history")}
            </option>
          )}
          <option value="new">
            {t("ยังไม่พบกิจกรรมสำเร็จ", "No completed contact")}
          </option>
          <option value="qualified">
            {t("ยืนยันความต้องการแล้ว", "Qualified")}
          </option>
          <option value="undated">
            {t("ไม่มีงานเปิดพร้อมนัด", "No dated open task")}
          </option>
        </select>
        <strong>
          {rows.length} {t("ราย", "accounts")}
        </strong>
      </div>
      {rows.map((g) => {
        const c = companies.find((c) => String(c.id) === g.id)!;
        const belongs = (r: RaRecord) => String(r.company_id) === g.id;
        const current = completed.find(
          (a) => belongs(a) && validQualification(a.qualification),
        );
        const q = current?.qualification;
        const paths: Record<string, string> = {
          trial: t("ทดลองสินค้า", "Sample trial"),
          repeat: t("สั่งซ้ำ", "Repeat order"),
          development: t("พัฒนาสินค้าใหม่", "New development"),
        };
        const upcoming = tasks
          .filter(belongs)
          .filter((r) => validDay(r.due_date));
        return (
          <article
            className="space-y-2 rounded-xl border p-3 [overflow-wrap:anywhere]"
            key={g.id}
          >
            <div className="flex flex-wrap justify-between gap-2">
              <Link className={link} to={href("companies", c.id)}>
                {c.customer_code} · {c.name}
              </Link>
              <span>
                {labels[g.segment]}{" "}
                {g.season && t("· มีประวัติฤดูกาล", "· Seasonal history")}
              </span>
            </div>
            {req.data?.filter(belongs).map((r) => (
              <p key={r.id}>
                {[r.product_family, r.specification_raw, r.seasonal_usage_raw]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
            ))}
            {g.season && (
              <details>
                <summary className="cursor-pointer text-primary">
                  {t(
                    "ปริมาณตามฤดู · ไม่ใช่ยอดบิล",
                    "Seasonal quantities · not invoiced sales",
                  )}
                </summary>
                {history.data?.filter(belongs).map((h) => (
                  <p key={h.id}>
                    {[h.season, h.specification_raw, h.quantity_raw]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                ))}
              </details>
            )}
            {q && (
              <p className="rounded-lg bg-muted p-2">
                {[
                  paths[q.route],
                  q.coordinator,
                  q.need,
                  q.specification,
                  q.timing,
                  current?.outcome,
                ].join(" · ")}
              </p>
            )}
            {upcoming.map((r) => (
              <Link
                key={r.id}
                className={"block " + link}
                to={href("action_items", r.id)}
              >
                {r.due_date} · {r.description}
              </Link>
            ))}
            <div className="flex flex-wrap items-center gap-2">
              {log && <QuickContact company={c} qualify />}
              {log && <QuickContact company={c} />}
              {samples.filter(belongs).map((s) => (
                <div key={s.id} className="flex flex-wrap items-center gap-2">
                  #{s.id} ·{" "}
                  {String(
                    reviews.bySample.get(String(s.id))?.outcome ??
                      (reviews.archived.has(String(s.id))
                        ? t(
                            "ปิดงานถึง พ.ย. 2569 · ไม่ระบุผลทดสอบ",
                            "Closed through Nov 2026 · result unknown",
                          )
                        : t("รอทบทวน", "Pending review")),
                  )}{" "}
                  {log && <QuickContact company={c} sample={s} />}
                </div>
              ))}
              {access && (
                <Link
                  className={link}
                  to={"/fulfillment?companyId=" + encodeURIComponent(g.id)}
                >
                  {t("ตรวจออเดอร์ / สั่งซ้ำ", "Review orders / reorder")}
                </Link>
              )}
              {rfq && q?.route === "development" && (
                <Link
                  className={link}
                  to={
                    "/rfqs/create?source=" +
                    encodeURIComponent(JSON.stringify({ company_id: c.id }))
                  }
                >
                  {t("เปิด RFQ", "New RFQ")}
                </Link>
              )}
              {log && q?.route === "trial" && (
                <Link
                  className={link}
                  to={"/field-visit?companyId=" + encodeURIComponent(g.id)}
                >
                  {t("นัดสำรวจและทดลอง", "Survey and trial")}
                </Link>
              )}
            </div>
          </article>
        );
      })}
    </>
  );
}
