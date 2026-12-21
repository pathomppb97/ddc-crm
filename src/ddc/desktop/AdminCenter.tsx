import { crmFetch } from "@/ddc/providers/viewAs";
import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { useCanAccess } from "ra-core";
import { Link } from "react-router";
import {
  CheckCircle2,
  ChevronRight,
  ClipboardCheck,
  CloudUpload,
  Copy,
  Database,
  FileSearch,
  History,
  Layers,
  PlugZap,
  Puzzle,
  RefreshCcw,
  Settings,
  ShieldCheck,
  UserX,
  Users,
} from "lucide-react";
import { qualityRows, possibleDuplicates } from "../domain/salesReadiness";
import { useRows } from "../features/useFollowUps";
import {
  coCheckLink,
  useManagerQueue,
} from "../features/managerHome/useManagerQueue";
import { erpRequest } from "../features/erpReadClient";
import { ERP_READ_ENABLED } from "../featureFlags";
import { useText } from "../features/fulfillment/presentation";
import { useFulfillmentAccess } from "../providers/useFulfillmentAccess";
import { readRegister } from "../features/fulfillment/client";
import { inventoryCode } from "../features/fulfillment/inventoryCode";
import "./admin.css";

type LogEntry = {
  id: number;
  created_at: string;
  actor_username?: string;
  action: string;
};
function dateTime(value: string) {
  const date = new Date(value);
  return Number.isFinite(date.valueOf())
    ? date.toLocaleString("th-TH", {
        timeZone: "Asia/Bangkok",
        dateStyle: "short",
        timeStyle: "short",
      })
    : "—";
}
export function AdminCenter({ actor }: { actor: number | string }) {
  const t = useText();
  const customers = useRows("companies"),
    staff = useRows("sales");
  const orders = useFulfillmentAccess();
  const queue = useManagerQueue(orders ? actor : undefined);
  const register = useQuery({
    queryKey: ["fulfillment-register", actor],
    enabled: orders,
    queryFn: ({ signal }) => readRegister(signal),
    gcTime: 0,
    retry: false,
  });
  const erp =
    useCanAccess({ resource: "erp_integration", action: "list" }).canAccess &&
    ERP_READ_ENABLED;
  const health = useQuery({
    queryKey: ["crm-erp-health", actor],
    enabled: !!erp,
    queryFn: ({ signal }) =>
      erpRequest<{
        health: { started: string; auth?: number; inventory?: number } | null;
      }>("bridge?domain=health", { signal }),
    gcTime: 0,
    retry: false,
    refetchInterval: 60000,
  });
  const audit = useQuery({
    queryKey: ["admin-recent-activity", actor],
    queryFn: async ({ signal }) => {
      const response = await crmFetch("/api/crm/audit-logs?limit=5", {
        signal,
        credentials: "same-origin",
      });
      if (!response.ok) throw new Error("Audit unavailable");
      return ((await response.json()) as { logs: LogEntry[] }).logs;
    },
    gcTime: 0,
    retry: false,
    meta: { persist: false },
  });
  const missing =
    customers.data && staff.data
      ? qualityRows(customers.data, [], staff.data, undefined).owners.length
      : null;
  const duplicates = useMemo(
    () => (customers.data ? possibleDuplicates(customers.data).length : null),
    [customers.data],
  );
  const noCode = register.data?.records
    .flatMap((r) => r.data.lines)
    .filter((l) => !inventoryCode(l.partNumber)).length;
  const status = health.data?.health;
  const ready = status?.auth === 200 && status.inventory === 200;
  const menus = [
    {
      Icon: Users,
      name: "ผู้ใช้และสิทธิ์",
      en: "Users & permissions",
      to: "/lan-account?manage=1",
    },
    { Icon: Database, name: "ข้อมูลหลัก", en: "Master data", id: "master" },
    { Icon: CloudUpload, name: "นำเข้าข้อมูล", en: "Import", to: "/import" },
    {
      Icon: ClipboardCheck,
      name: "อนุมัติรายการ",
      en: "Approvals",
      to: orders
        ? "/fulfillment?tab=requests&queue=cocheck"
        : "/approval_rules",
    },
    {
      Icon: FileSearch,
      name: "บันทึกการใช้งาน",
      en: "Audit log",
      to: "/lan-account?audit=1",
    },
    {
      Icon: Settings,
      name: "ตั้งค่าระบบ",
      en: "System settings",
      to: "/settings/crm",
    },
  ];
  return (
    <div className="ag-layout ag-admin">
      <header className="ag-head">
        <h1 className="ag-title">{t("ศูนย์ผู้ดูแลระบบ", "Admin center")}</h1>
        <Link className="ag-alt" to="/permissions">
          <ShieldCheck />
          {t("ตรวจสิทธิ์ตามบทบาท", "Review role permissions")}
        </Link>
        <button
          type="button"
          className="ag-primary"
          disabled={audit.isFetching}
          onClick={() => {
            void audit.refetch();
            if (erp) void health.refetch();
            if (orders) void register.refetch();
          }}
        >
          <RefreshCcw />
          {t("รีเฟรชสถานะและประวัติ", "Refresh status and history")}
        </button>
      </header>
      <div className="ag-admin-row">
        <section className="ag-card">
          <h2 className="ag-caption">
            <ShieldCheck />
            {t("การจัดการระบบ", "System management")}
          </h2>
          <div className="ag-admin-tools">
            {menus.map(({ Icon, name, en, to, id }) => {
              const content = (
                <>
                  <Icon />
                  {t(name, en)}
                  <small>{t(en, name)}</small>
                </>
              );
              return to ? (
                <Link key={name} to={to}>
                  {content}
                </Link>
              ) : (
                <button
                  key={name}
                  onClick={() => {
                    const item = document.getElementById("settings-" + id);
                    if (item) {
                      item.focus({ preventScroll: true });
                      window.scrollTo({
                        top:
                          item.getBoundingClientRect().top +
                          window.scrollY -
                          85,
                      });
                    }
                  }}
                >
                  {content}
                </button>
              );
            })}
          </div>
        </section>
        <section className="ag-card">
          <h2 className="ag-caption">
            <Layers />
            {t("คุณภาพข้อมูล", "Data quality")}
          </h2>
          {[
            {
              Icon: UserX,
              th: "ลูกค้าที่ไม่มีผู้ดูแล",
              en: "Missing owners",
              n: missing,
              to: "/calendar?view=quality",
            },
            {
              Icon: Copy,
              th: "คู่ลูกค้าที่อาจซ้ำ",
              en: "Possible duplicate pairs",
              n: duplicates,
              to: "/calendar?view=quality",
            },
            {
              Icon: Puzzle,
              th: "รายการที่ยังไม่มีรหัสสินค้า",
              en: "Unmapped order lines",
              n: noCode,
              to: "/fulfillment",
            },
          ].map(({ Icon, th, en, n, to }) => (
            <div className="ag-admin-quality" key={en}>
              <Icon />
              <span>
                {t(th, en)}
                <small>{t(en, th)}</small>
              </span>
              <b>{n ?? "—"}</b>
              <Link to={to}>
                {t("ตรวจสอบ", "Review")}
                <ChevronRight />
              </Link>
            </div>
          ))}
        </section>
      </div>
      {erp && (
        <section className="ag-card ag-admin-erp">
          <Link to="/erp-integration" className="ag-caption">
            <PlugZap />
            {t("สถานะการเชื่อมต่อ D365", "D365 status")}
          </Link>
          <strong>
            {ready && !health.isError && <CheckCircle2 />}
            {health.isError
              ? t("ตรวจสอบไม่ได้", "Check failed")
              : health.isFetching
                ? t("กำลังตรวจสอบ", "Checking")
                : !status
                  ? t("รอข้อมูล", "Awaiting data")
                  : ready
                    ? t("เชื่อมต่อสำเร็จ", "Last check OK")
                    : t("ต้องตรวจสอบ", "Review connection")}
          </strong>
          <span>
            {t("ตรวจล่าสุด", "Checked")} ·{" "}
            {status ? dateTime(status.started) : "—"}
          </span>
          <button
            className="ag-primary"
            disabled={health.isFetching}
            onClick={() => void health.refetch()}
          >
            <RefreshCcw />
            {t("รีเฟรชสถานะ", "Refresh status")}
          </button>
        </section>
      )}
      <div className="ag-admin-row">
        <section className="ag-card">
          <div className="ag-flex">
            <h2 className="ag-caption mr-auto">
              <ClipboardCheck />
              {t("รายการรอตรวจร่วม", "Pending co-checks")}
            </h2>
            <Link to="/fulfillment?tab=requests&queue=cocheck">
              {t("ดูทั้งหมด", "See all")} (
              {orders && !queue.error && !queue.isPending
                ? queue.pending.length
                : "—"}
              ) ›
            </Link>
          </div>
          <table className="ag-sheet">
            <thead>
              <tr>
                <th>{t("ลูกค้า", "Customer")}</th>
                <th>{t("ผู้ขอ", "Requester")}</th>
                <th>{t("วันรับ", "Receipt")}</th>
              </tr>
            </thead>
            <tbody>
              {queue.pending.slice(0, 3).map((row) => (
                <tr key={row.key}>
                  <td>
                    <Link to={coCheckLink(row.key)}>{row.customer}</Link>
                    {row.request?.canReview === false && (
                      <small className="block text-muted-foreground">
                        {t("รอผู้ตรวจคนอื่น", "Another reviewer required")}
                      </small>
                    )}
                  </td>
                  <td>{row.requester}</td>
                  <td>{row.request?.body.receiptDate || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {!queue.pending.length && (
            <p>
              {!orders || queue.error
                ? t("ไม่สามารถอ่านคิวได้", "Queue unavailable")
                : queue.isPending
                  ? "…"
                  : t("ไม่มีคำขอที่รอตรวจร่วม", "No pending requests")}
            </p>
          )}
        </section>
        <section className="ag-card">
          <div className="ag-flex">
            <h2 className="ag-caption mr-auto">
              <History />
              {t("บันทึกการใช้งานล่าสุด", "Recent activity")}
            </h2>
            <Link to="/lan-account?audit=1">{t("ดูประวัติ", "History")} ›</Link>
          </div>
          <table className="ag-sheet">
            <thead>
              <tr>
                <th>{t("เวลา", "Time")}</th>
                <th>{t("ผู้ใช้", "Actor")}</th>
                <th>{t("การดำเนินการ", "Action")}</th>
              </tr>
            </thead>
            <tbody>
              {audit.data?.slice(0, 3).map((row) => (
                <tr key={row.id}>
                  <td>{dateTime(row.created_at)}</td>
                  <td>{row.actor_username || "—"}</td>
                  <td>{row.action}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {!audit.data?.length && (
            <p>
              {audit.isError
                ? t("อ่านประวัติไม่ได้", "History unavailable")
                : audit.isPending
                  ? "…"
                  : t("ยังไม่มีบันทึก", "No activity")}
            </p>
          )}
        </section>
      </div>
    </div>
  );
}
