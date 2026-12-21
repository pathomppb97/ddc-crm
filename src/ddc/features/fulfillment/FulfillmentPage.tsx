import { TestOrderTrace } from "./TestOrderTrace";
import { findTestOrders } from "./register";
import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useGetIdentity, useGetMany } from "ra-core";
import { useLocation, useSearchParams } from "react-router";
import { useIsMobile } from "@/hooks/use-mobile";
import { usePreview } from "@/ddc/desktop/preview";
import { useDesktop } from "@/ddc/desktop/useDesktop";
import { OrderRange } from "./OrderDesktop";
import { OrderProcurement } from "./OrderProcurement";
import { OrderShipments } from "./OrderShipments";
import type { SourceOrderDraft } from "../DashboardHistory";
import {
  Boxes,
  ChevronDown,
  ChevronRight,
  ClipboardList,
  Clock,
  FileText,
  Layers,
  Package,
  Plus,
  RefreshCw,
  Search,
  ShoppingCart,
  Truck,
  TriangleAlert,
  X,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import {
  compareOrders,
  matches,
  matchesOrderReference,
  orderRow,
  type OrderSort,
  type RegisterView,
} from "./register";
import { OrderTable, RegisterPagination } from "./OrderTable";
import "./fulfillment.css";
import {
  readRegister,
  type FulfillmentRecord,
  type RegisterResponse,
  RegisterError,
} from "./client";
import { OrderDetail, type DetailTab } from "./OrderDetail";
import { OrderEditor, type OrderFocusSection } from "./OrderEditor";
import { ErpOrderRegister } from "./ErpOrderRegister";
import { ForecastPanel } from "./ForecastPanel";
import { requestRoute } from "./requests/route";
import { StockByPart } from "./StockByPart";
import { dateText, errorText, statusText, useText } from "./presentation";
import "./orders-desktop.css";

const pageSize = 5;
const metrics = [
  ["open", ClipboardList, "hold"],
  ["short", Package, "unchecked"],
  ["approval", FileText, "prUnknown"],
  ["late", Clock, "promiseMissing"],
] as const;
const desktopMetrics = [
  ["open", Layers, "hold"],
  ["purchasing", ShoppingCart, "approval", "prUnknown"],
  ["allocated", Package, "short", "unchecked"],
  ["late", TriangleAlert, "promiseMissing"],
] as const;

export function FulfillmentPage({
  embedded = false,
  onEditingChange,
}: { embedded?: boolean; onEditingChange?: (editing: boolean) => void } = {}) {
  const t = useText();
  const mobile = useIsMobile();
  const desktop = useDesktop();
  const showRecord = usePreview();
  const [part, setPart] = useState("");
  const [range, setRange] = useState({ from: "", to: "" });
  const [params, setParams] = useSearchParams();
  const location = useLocation();
  const {
    identity,
    error: identityError,
    refetch: retryIdentity,
  } = useGetIdentity();
  const client = useQueryClient();
  const queryKey = ["fulfillment-register", identity?.id];
  const register = useQuery({
    queryKey,
    queryFn: ({ signal }) => readRegister(signal),
    enabled: !!identity,
    retry: false,
    gcTime: 0,
    refetchInterval: 60_000,
  });
  const [editor, setEditor] = useState<{
    initial?: FulfillmentRecord;
    focusSection?: OrderFocusSection;
    source?: SourceOrderDraft;
  } | null>(() => {
    const source = location.state?.sourceOrder as SourceOrderDraft | undefined;
    return source &&
      source.companyId === params.get("companyId") &&
      source.lines?.length &&
      !params.has("order")
      ? { source }
      : null;
  });
  useEffect(() => {
    onEditingChange?.(!!editor);
  }, [onEditingChange, editor]);
  const [preview, setPreview] = useState<{
    id: string;
    tab?: DetailTab;
    editing?: FulfillmentRecord;
    section?: OrderFocusSection;
  } | null>(null);
  const cancelPreview = useRef<HTMLButtonElement>(null);
  const [notice, setNotice] = useState("");
  const soParam = params.get("so") ?? "";
  const [search, setSearch] = useState(soParam);
  useEffect(() => {
    setSearch(soParam);
    setPage(1);
  }, [soParam]);
  const [page, setPage] = useState(1);
  const listHeading = useRef<HTMLHeadingElement>(null);
  const [sort, setSort] = useState<OrderSort>("newest");
  const loaded = !!register.data;
  useEffect(() => {
    if (soParam && loaded && !embedded)
      listHeading.current?.scrollIntoView({ block: "center" });
  }, [soParam, loaded, embedded]);
  const orderId = params.get("order");
  const companyFilter = params.get("companyId");
  function setView(nextView: RegisterView) {
    const next = new URLSearchParams(params);
    if (nextView === "all") next.delete("status");
    else next.set("status", nextView);
    setPage(1);
    setParams(next, { replace: true });
  }
  const records = register.data?.records ?? [];
  const ids = [
    ...new Set([
      ...records.map((r) => r.data.companyId),
      ...(companyFilter ? [companyFilter] : []),
    ]),
  ];
  const customers = useGetMany(
    "companies",
    { ids: ids.map((id) => (String(Number(id)) === id ? Number(id) : id)) },
    { enabled: ids.length > 0 },
  );
  const names = new Map(
    (customers.data ?? []).map((c) => [String(c.id), String(c.name)]),
  );
  const customer = (id: string) =>
    names.get(id) ?? `${t("ลูกค้า", "Customer")} #${id}`;
  const selected = records.find((r) => r.id === orderId);
  const previewed = preview && records.find((row) => row.id === preview.id);
  function editInPlace(
    initial: FulfillmentRecord,
    section?: OrderFocusSection,
  ) {
    if (!initial.canEdit) return;
    if (!desktop || embedded) return edit(initial, section);
    setNotice("");
    setPreview({ id: initial.id, editing: initial, section });
  }
  function inspect(id: string, tab?: DetailTab) {
    const panel = params.get("panel");
    if (panel === "edit") {
      const item = records.find((r) => r.id === id);
      if (item?.canEdit) {
        editInPlace(item);
        return;
      }
    }
    if (
      !tab &&
      (panel === "delivery" ||
        panel === "procurement" ||
        panel === "history" ||
        panel === "stock")
    )
      tab = panel;
    if (!desktop || embedded) return open(id, tab);
    setNotice("");
    setPreview({ id, tab });
  }
  function open(id: string | null, tab?: DetailTab) {
    setPreview(null);
    const next = new URLSearchParams(params);
    if (id) next.set("order", id);
    else next.delete("order");
    setEditor(null);
    setNotice("");
    setParams(next, { state: tab ? { fulfillmentTab: tab } : null });
    if (!embedded) window.scrollTo({ top: 0 });
  }
  function edit(initial?: FulfillmentRecord, focusSection?: OrderFocusSection) {
    if (initial && !initial.canEdit) return;
    setNotice("");
    setEditor({ initial, focusSection });
    if (!embedded) window.scrollTo({ top: 0 });
  }
  function saved(record: FulfillmentRecord) {
    client.setQueryData<RegisterResponse>(queryKey, (old) =>
      old
        ? {
            ...old,
            records: [record, ...old.records.filter((r) => r.id !== record.id)],
          }
        : old,
    );
    if (preview?.id === record.id)
      setPreview({ id: record.id, tab: preview.tab });
    else open(record.id);
    setNotice(t("บันทึกแล้ว", "Saved"));
    void client.invalidateQueries({ queryKey });
  }
  const erpView = params.has("erpOrders");
  const mirrorAllowed = [
    "sales_manager",
    "sales_rep",
    "sales_engineer",
    "sales_admin",
    "super_admin",
    "system_admin",
  ].includes(String(identity?.roleKey));
  const requestLink = requestRoute(params);
  const requestsView = requestLink.view;
  const board = desktop && !erpView && !requestsView ? params.get("tab") : null;
  const purchasing = board === "procurement";
  const shipments = board === "shipments";
  const desktopOrders = desktop && !requestsView && !erpView;
  const requestCompany = requestLink.company;
  function navigateRequests(change: {
    queue?: string;
    request?: string | null;
    creating?: boolean;
  }) {
    const next = new URLSearchParams(params);
    next.set("tab", "requests");
    next.delete("lane");
    if (change.queue !== undefined) {
      next.delete("request");
      if (change.queue === "all") next.delete("queue");
      else next.set("queue", change.queue);
    }
    if (change.request !== undefined) {
      if (change.request) next.set("request", change.request);
      else next.delete("request");
    }
    if (change.creating !== undefined) {
      next.delete("request");
      if (change.creating) next.set("new", "1");
      else {
        next.delete("new");
        next.delete("item");
        next.delete("company");
      }
    }
    if (desktop && showRecord && change.request)
      return showRecord("/fulfillment?" + next.toString());
    setParams(next);
    if (!embedded) window.scrollTo({ top: 0 });
  }
  const heading = t("ออเดอร์และการส่งมอบ", "Orders & delivery");
  function switchView(requests: boolean) {
    const next = new URLSearchParams();
    if (companyFilter) next.set("companyId", companyFilter);
    if (requests) next.set("tab", "requests");
    setSearch("");
    setPage(1);
    setParams(next);
  }
  if (identityError)
    return (
      <div role="alert" className="space-y-2 py-4">
        <p>
          {t(
            "อ่านบัญชี CRM ปัจจุบันไม่สำเร็จ",
            "Could not load the current CRM account.",
          )}
        </p>
        <Button
          type="button"
          variant="outline"
          onClick={() => void retryIdentity()}
        >
          {t("ลองอีกครั้ง", "Retry")}
        </Button>
      </div>
    );
  if (register.isPending && !register.data)
    return (
      <p className="py-6" role="status">
        {t("กำลังโหลดทะเบียนงาน…", "Loading the order register…")}
      </p>
    );
  const denied =
    register.error instanceof RegisterError &&
    [401, 403].includes(register.error.status);
  if (register.isError && (!register.data || denied))
    return (
      <div className="space-y-3 py-6">
        <h1>{heading}</h1>
        <p role="alert">{errorText(register.error, t)}</p>
        <Button
          type="button"
          onClick={() => {
            if (
              register.error instanceof RegisterError &&
              register.error.status === 401
            )
              window.location.reload();
            else void register.refetch();
          }}
        >
          {t("ลองอีกครั้ง", "Retry")}
        </Button>
      </div>
    );
  const cutoff = params.get("lineThrough") ?? "";
  const scoped = records
    .filter(
      (r) =>
        !cutoff ||
        (/^LINE-/i.test(r.data.orderNo) && r.data.orderDate <= cutoff),
    )
    .filter((r) => !companyFilter || r.data.companyId === companyFilter)
    .map(orderRow);
  const views: Record<RegisterView, string> = {
    all: t("ทุกสถานะ", "All statuses"),
    stockMissing: t("ขาดยอดตรวจนับ", "Missing stock count"),
    promiseMissing: t("ยังไม่ระบุวันตามสัญญา", "No promised date"),
    allocationMissing: t("ขาดยอดจัดสรร", "Missing allocation"),
    prUnknown: t("ยังไม่ประเมิน PR", "PR unassessed"),
    etaMissing: t("ยังขาด ETA", "Missing ETA"),
    approvalGranted: t("อนุมัติ PR แล้วหรือขั้นถัดไป", "PR approved or later"),
    dispatched: t("มีการส่งออกแล้ว", "With a dispatch"),
    open: t("งานเปิด", "Open orders"),
    purchasing: t("รอจัดซื้อ", "Purchasing"),
    allocated: t("จัดสรรครบ รอส่ง", "Allocated, awaiting dispatch"),
    short: t("จัดสรรไม่ครบ", "Allocation shortage"),
    unchecked: t("รอยืนยันยอดจัดสรร", "Allocation unknown"),
    approval: t("รออนุมัติ PR", "Pending PR approval"),
    hold: t("พักงาน", "On hold"),
    approved: statusText("approved", t),
    rejected: statusText("rejected", t),
    ordered: statusText("ordered", t),
    received: t("รับของจากผู้ขายแล้ว", "Supplier delivery received"),
    partialReceipt: statusText("partially_received", t),
    atRisk: t("ETA ช้ากว่ากำหนดสัญญา", "ETA later than promise"),
    late: t("เกินกำหนดส่ง", "Overdue"),
    transit: t("อยู่ระหว่างขนส่ง", "In transit"),
    complete: t("ลูกค้ารับครบ", "Delivered in full"),
  };
  const q = search.trim().toLocaleLowerCase();
  const statusParam = params.get("status") ?? "all";
  const view: RegisterView = Object.hasOwn(views, statusParam)
    ? (statusParam as RegisterView)
    : "all";
  const isFiltered =
    view !== "all" || !!q || (desktop && !!(part || range.from || range.to));
  const count = (key: RegisterView) =>
    scoped.filter((row) => matches(key, row)).length;
  const filtered = scoped.filter((item) => {
    const data = item.record.data;
    return (
      matches(view, item) &&
      (!desktop ||
        ((!part || data.lines.some((line) => line.partNumber === part)) &&
          (!range.from ||
            (!!data.promisedDate && data.promisedDate >= range.from)) &&
          (!range.to ||
            (!!data.promisedDate && data.promisedDate <= range.to)))) &&
      (!q ||
        matchesOrderReference(data, customer(data.companyId), q) ||
        data.lines.some((line) =>
          line.partNumber.toLocaleLowerCase().includes(q),
        ))
    );
  });
  filtered.sort((a, b) => compareOrders(sort, a, b));
  const stockLabel = t("สรุปสต็อกตามพาร์ท", "Stock and orders by part");
  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const visiblePage = Math.min(pages, page);
  const offset = (visiblePage - 1) * pageSize;
  const lastRead = new Date(register.dataUpdatedAt);
  return (
    <div className="ff-page">
      {register.isError && (
        <p role="alert" className="text-sm text-destructive">
          {t(
            "รีเฟรชไม่สำเร็จ กำลังแสดงข้อมูลที่อ่านได้ครั้งล่าสุด",
            "Refresh failed. Showing the last successful read.",
          )}{" "}
          <Button
            size="sm"
            variant="link"
            onClick={() => void register.refetch()}
          >
            {t("ลองอีกครั้ง", "Retry")}
          </Button>
        </p>
      )}
      {!preview && notice && (
        <p role="status" className="text-sm font-medium">
          {notice}
        </p>
      )}
      {editor && (editor.initial || register.data?.permissions.create) ? (
        <OrderEditor
          key={editor.initial?.id ?? "create"}
          initial={editor.initial}
          focusSection={editor.focusSection}
          source={editor.source}
          companyId={companyFilter ?? undefined}
          companyName={
            editor.initial
              ? customer(editor.initial.data.companyId)
              : companyFilter
                ? customer(companyFilter)
                : undefined
          }
          onSaved={saved}
          onClose={() => {
            setEditor(null);
            if (!embedded) window.scrollTo({ top: 0 });
          }}
          reload={() => {
            setEditor(null);
            void register.refetch();
          }}
        />
      ) : selected ? (
        <OrderDetail
          key={selected.id + "-" + selected.revision}
          record={selected}
          company={customer(selected.data.companyId)}
          actorId={register.data!.actorId}
          onBack={() => open(null)}
          initialTab={location.state?.fulfillmentTab}
          onEdit={(section) => edit(selected, section)}
          onSaved={saved}
          refresh={() => void register.refetch()}
        />
      ) : orderId ? (
        <div className="space-y-2">
          <p role="status">
            {t(
              "ไม่พบ Order ที่เปิดได้ด้วยบัญชีนี้",
              "This order is unavailable to your account.",
            )}
          </p>
          <Button type="button" onClick={() => open(null)}>
            {t("กลับทะเบียนงาน", "Back to register")}
          </Button>
        </div>
      ) : purchasing ? (
        <OrderProcurement
          rows={scoped}
          customer={customer}
          onOpen={inspect}
          onEdit={(initial) => editInPlace(initial, "procurement")}
        />
      ) : shipments ? (
        <OrderShipments
          rows={scoped}
          customer={customer}
          companies={customers.data ?? []}
          onOpen={inspect}
          onEdit={editInPlace}
        />
      ) : (
        <div
          className={desktopOrders ? "ff-register od-register" : "ff-register"}
        >
          {!requestsView && (
            <header className="ff-heading">
              <div>
                <h1>
                  {desktopOrders && <Truck aria-hidden="true" />}
                  {heading}
                </h1>
                <p>
                  {t("อัปเดตล่าสุด", "Last updated")}{" "}
                  {register.dataUpdatedAt ? (
                    <time dateTime={lastRead.toISOString()}>
                      {dateText(lastRead.toISOString(), t)}
                      {t(" เวลา ", " at ")}
                      {lastRead.toLocaleTimeString(t("th-TH", "en-GB"), {
                        timeZone: "Asia/Bangkok",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                      {t(" น.", "")}
                    </time>
                  ) : (
                    "—"
                  )}
                </p>
              </div>
              <div className="ff-actions">
                <button
                  type="button"
                  className="ff-outline"
                  aria-busy={register.isFetching}
                  disabled={register.isFetching}
                  onClick={() => {
                    void register.refetch();
                    if (requestsView)
                      for (const k of ["forecasts", "so-requests"])
                        void client.invalidateQueries({
                          queryKey: [k, identity?.id],
                        });
                  }}
                >
                  <RefreshCw
                    className={
                      register.isFetching ? "motion-safe:animate-spin" : ""
                    }
                    aria-hidden="true"
                  />
                  <span className={desktopOrders ? "sr-only" : ""}>
                    {t("รีเฟรช", "Refresh")}
                  </span>
                </button>
                {!erpView &&
                  !requestsView &&
                  register.data?.permissions.create &&
                  !register.data.permissions.requestOnly && (
                    <button
                      type="button"
                      className="ff-primary"
                      onClick={() => edit()}
                    >
                      <Plus aria-hidden="true" />
                      {t("บันทึกออเดอร์เดิม", "Record existing order")}
                    </button>
                  )}
              </div>
            </header>
          )}
          {params.has("panel") && (
            <p className="my-3 rounded-lg border bg-card p-3">
              {t(
                "เลือกออเดอร์จากทะเบียนด้านล่างเพื่อเปิดขั้นตอน",
                "Select an order below to open",
              )}{" "}
              · {params.get("panel")}{" "}
              <button
                className="ml-3 underline"
                onClick={() => {
                  const next = new URLSearchParams(params);
                  next.delete("panel");
                  setParams(next);
                }}
              >
                {t("กลับมุมมองปกติ", "Reset")}
              </button>
            </p>
          )}
          <nav className="wc-tabs wc-orders-tabs" aria-label="Order workspace">
            <button
              aria-pressed={!requestsView && !erpView}
              onClick={() => {
                if (requestsView || erpView) switchView(false);
              }}
            >
              {t("ทะเบียน LINE/จัดส่ง", "LINE / delivery register")}
            </button>
            <button
              aria-pressed={requestsView}
              onClick={() => {
                if (!requestsView) switchView(true);
              }}
            >
              {t("คำขอเปิด SO", "SO requests")}
            </button>
            {mirrorAllowed && (
              <button
                aria-pressed={erpView}
                onClick={() => setParams({ erpOrders: "1" })}
              >
                {t("SO ใน D365", "SO in D365")}
              </button>
            )}
          </nav>
          {erpView && mirrorAllowed ? (
            <>
              {!soParam && (
                <TestOrderTrace
                  rows={findTestOrders(
                    register.data?.testOrders ?? [],
                    "",
                    companyFilter,
                  )}
                  query=""
                />
              )}
              <ErpOrderRegister
                key={soParam}
                actor={register.data!.actorId}
                so={soParam}
              />
            </>
          ) : requestsView ? (
            <ForecastPanel
              detailOnly={embedded && !!requestLink.requestKey}
              key={(requestCompany ?? "") + "|" + (requestLink.item ?? "")}
              actor={register.data!.actorId}
              create={register.data!.permissions.create}
              company={requestCompany}
              requestKey={requestLink.requestKey}
              filter={params.get("queue")}
              creating={requestLink.creating}
              item={requestLink.item}
              navigate={navigateRequests}
            />
          ) : (
            <>
              <div className="ff-scope my-3 flex flex-wrap items-center gap-3 text-sm">
                <label>
                  {t(
                    "ตรวจ LINE ตามวันที่รับออเดอร์ ถึง",
                    "LINE orders received through",
                  )}{" "}
                  <input
                    className="rounded border p-2"
                    type="date"
                    value={cutoff}
                    onChange={(e) => {
                      const next = new URLSearchParams(params);
                      if (e.target.value)
                        next.set("lineThrough", e.target.value);
                      else next.delete("lineThrough");
                      setPage(1);
                      setParams(next);
                    }}
                  />
                </label>
                {cutoff && (
                  <button
                    className="ff-outline"
                    onClick={() => {
                      const next = new URLSearchParams(params);
                      next.delete("lineThrough");
                      setParams(next);
                      setPage(1);
                    }}
                  >
                    {t("ล้างวันตัดรอบ", "Clear cutoff")}
                  </button>
                )}
                <select
                  className="max-w-full rounded border bg-background p-2"
                  aria-label="Customer snapshot"
                  value={companyFilter ?? ""}
                  onChange={(e) => {
                    const next = new URLSearchParams(params);
                    if (e.target.value) next.set("companyId", e.target.value);
                    else next.delete("companyId");
                    setPage(1);
                    setParams(next);
                  }}
                >
                  <option value="">
                    {t("ลูกค้าทั้งหมด", "All customers")}
                  </option>
                  {ids.map((id) => (
                    <option key={id} value={id}>
                      {customer(id)}
                    </option>
                  ))}
                </select>
              </div>
              {companyFilter && (
                <details className="my-3 rounded-lg border p-4">
                  <summary className="cursor-pointer font-semibold">
                    Confirm Order · {customer(companyFilter)} · {scoped.length}
                  </summary>
                  {records
                    .filter(
                      (r) =>
                        r.data.companyId === companyFilter &&
                        (!cutoff ||
                          (/^LINE-/i.test(r.data.orderNo) &&
                            r.data.orderDate <= cutoff)),
                    )
                    .map(({ id, data: d }) => (
                      <div key={id} className="border-t py-2 text-sm">
                        <button
                          className="font-semibold underline"
                          onClick={() => inspect(id)}
                        >
                          {d.orderDate} · {d.orderNo}
                        </button>{" "}
                        · SO: {d.customerOrder?.salesOrderNo || "—"} · PO:{" "}
                        {d.customerOrder?.customerPoNumber || "—"} · Delivery:{" "}
                        {d.customerOrder?.deliveryRequest || "—"} · ETA:{" "}
                        {d.etaDate || "—"}
                        {d.lines.map((l) => (
                          <p key={l.id}>
                            {l.partNumber} · {l.orderedQty} {l.unit} ·{" "}
                            {t("ส่งแล้ว", "Shipped")}{" "}
                            {d.shipments
                              .filter((s) => s.lineId === l.id)
                              .reduce((n, s) => n + s.quantity, 0)
                              .toLocaleString("en-US", {
                                maximumFractionDigits: 3,
                              })}
                          </p>
                        ))}
                      </div>
                    ))}
                </details>
              )}
              <div className="ff-metrics">
                {(desktop ? desktopMetrics : metrics).map(
                  ([key, Icon, ...related]) => (
                    <div className="ff-panel ff-metric-card" key={key}>
                      <button
                        type="button"
                        className="ff-metric"
                        data-metric={key}
                        aria-pressed={view === key}
                        onClick={() => setView(view === key ? "all" : key)}
                      >
                        <span className="ff-metric-icon">
                          <Icon aria-hidden="true" />
                        </span>
                        <span>
                          {views[key]}
                          <strong>{count(key)}</strong>
                        </span>
                      </button>
                      <div className="od-related">
                        {related.map((relatedKey) => (
                          <button
                            key={relatedKey}
                            type="button"
                            className="ff-related"
                            data-metric={relatedKey}
                            aria-pressed={view === relatedKey}
                            onClick={() =>
                              setView(view === relatedKey ? "all" : relatedKey)
                            }
                          >
                            <span>
                              {desktop && relatedKey === "unchecked"
                                ? t("รอยืนยัน", "Unknown")
                                : views[relatedKey]}
                            </span>
                            <strong>{count(relatedKey)}</strong>
                            <ChevronRight aria-hidden="true" />
                          </button>
                        ))}
                      </div>
                    </div>
                  ),
                )}
              </div>
              <section
                className="ff-panel ff-list"
                aria-labelledby="ff-list-title"
              >
                <div className="ff-toolbar">
                  <div className="ff-list-title">
                    <div className="ff-result-summary">
                      <h2 id="ff-list-title" ref={listHeading} tabIndex={-1}>
                        {t("รายการออเดอร์จริง", "Operational orders")}{" "}
                        <span aria-live="polite">
                          {isFiltered
                            ? t(
                                `${filtered.length} จาก ${scoped.length}`,
                                `${filtered.length} of ${scoped.length}`,
                              )
                            : filtered.length}
                        </span>
                      </h2>
                      {isFiltered && (
                        <button
                          type="button"
                          className="ff-clear"
                          onClick={() => {
                            setSearch("");
                            setPart("");
                            setRange({ from: "", to: "" });
                            setView("all");
                            listHeading.current?.focus({ preventScroll: true });
                          }}
                        >
                          <X aria-hidden="true" />
                          {t("ล้างตัวกรอง", "Clear filters")}
                        </button>
                      )}
                    </div>
                    <Dialog
                      key={params.get("panel") ?? "list"}
                      defaultOpen={params.get("panel") === "summary"}
                    >
                      <DialogTrigger
                        className="ff-outline"
                        aria-label={stockLabel}
                      >
                        <Boxes aria-hidden="true" />
                        {mobile ? t("สรุปสต็อก", "Stock by part") : stockLabel}
                      </DialogTrigger>
                      <DialogContent className="max-h-[88dvh] overflow-y-auto p-4 sm:max-w-4xl sm:p-6">
                        <DialogTitle className="pr-9 text-xl font-semibold">
                          {stockLabel}
                        </DialogTitle>
                        <StockByPart
                          orders={filtered.map(({ record }) => record)}
                          customer={customer}
                          onOpen={inspect}
                        />
                      </DialogContent>
                    </Dialog>
                  </div>
                  <div className="ff-filters">
                    <div className="ff-search">
                      <Search aria-hidden="true" />
                      <input
                        type="search"
                        aria-label={t("ค้นหางาน", "Search orders")}
                        value={search}
                        placeholder={
                          desktop
                            ? t(
                                "ค้นหา SO, ลูกค้า หรือสินค้า",
                                "SO, customer or part",
                              )
                            : t(
                                "ลูกค้า สินค้า เลข SO หรือเลขคำร้อง",
                                "Customer, part, SO or request",
                              )
                        }
                        onChange={(e) => {
                          setSearch(e.target.value);
                          setPage(1);
                        }}
                      />
                    </div>
                    {desktop && (
                      <OrderRange
                        range={range}
                        label={t("ช่วงส่งตามสัญญา", "Promised dates")}
                        onChange={(value) => {
                          setRange(value);
                          setPage(1);
                        }}
                      />
                    )}
                    <div>
                      <select
                        aria-label={t("กรองตามสถานะ", "Filter status")}
                        data-active={view !== "all"}
                        value={view}
                        onChange={(e) =>
                          setView(e.target.value as RegisterView)
                        }
                      >
                        {(Object.keys(views) as RegisterView[])
                          .filter(
                            (v) =>
                              desktop ||
                              view === v ||
                              !["allocated", "purchasing"].includes(v),
                          )
                          .map((v) => (
                            <option key={v} value={v}>
                              {views[v]}
                            </option>
                          ))}
                      </select>
                      <ChevronDown aria-hidden="true" />
                    </div>
                    {desktop && (
                      <div>
                        <select
                          aria-label={t("กรองตามสินค้า", "Filter by part")}
                          value={part}
                          onChange={(e) => {
                            setPart(e.target.value);
                            setPage(1);
                          }}
                        >
                          <option value="">
                            {t("ทุกสินค้า", "All products")}
                          </option>
                          {[
                            ...new Set(
                              records.flatMap(({ data }) =>
                                data.lines.map((line) => line.partNumber),
                              ),
                            ),
                          ]
                            .sort((a, b) => a.localeCompare(b, "th"))
                            .map((item) => (
                              <option key={item} value={item}>
                                {item}
                              </option>
                            ))}
                        </select>
                        <ChevronDown aria-hidden="true" />
                      </div>
                    )}
                    <div>
                      <select
                        aria-label={t("เรียงลำดับ", "Sort orders")}
                        value={sort}
                        onChange={(e) => {
                          setSort(e.target.value as OrderSort);
                          setPage(1);
                        }}
                      >
                        <option value="newest">
                          {t("ออเดอร์ใหม่สุดก่อน", "Newest first")}
                        </option>
                        <option value="oldest">
                          {t("ออเดอร์เก่าสุดก่อน", "Oldest first")}
                        </option>
                        <option value="due">
                          {t("กำหนดส่งใกล้สุด", "Earliest due date")}
                        </option>
                        <option value="updated">
                          {t("อัปเดตล่าสุดก่อน", "Recently updated")}
                        </option>
                      </select>
                      <ChevronDown aria-hidden="true" />
                    </div>
                  </div>
                </div>
                {!filtered.length ? (
                  <div className="space-y-2 px-5 py-8" role="status">
                    <h2 className="font-semibold">
                      {scoped.length
                        ? t("ไม่พบงานที่ตรงกับตัวกรอง", "No matching orders")
                        : t(
                            "ยังไม่มี Order ในทะเบียนนี้",
                            "No orders in this register",
                          )}
                    </h2>
                    <p className="text-sm text-muted-foreground">
                      {scoped.length
                        ? t(
                            "ลองค้นหาด้วยเลขที่เอกสารหรือเปลี่ยนตัวกรอง",
                            "Try another reference or change the status filter.",
                          )
                        : t(
                            "เมื่อบันทึก Order แรก จะแสดงยอดสั่งซื้อและสต็อกที่ตรวจยืนยันสำหรับงานนั้น",
                            "The first saved order will show its ordered quantities and confirmed stock observations.",
                          )}
                    </p>
                  </div>
                ) : (
                  <>
                    <OrderTable
                      desktop={desktop}
                      rows={filtered.slice(offset, offset + pageSize)}
                      onEdit={editInPlace}
                      customer={customer}
                      onOpen={inspect}
                    />
                    <RegisterPagination
                      page={visiblePage}
                      pages={pages}
                      total={filtered.length}
                      start={offset + 1}
                      end={Math.min(offset + pageSize, filtered.length)}
                      onPage={(n) => {
                        setPage(n);
                        const title = listHeading.current;
                        if (
                          !embedded &&
                          title &&
                          title.getBoundingClientRect().top < 68
                        ) {
                          title.focus({ preventScroll: true });
                          window.scrollTo({
                            top:
                              window.scrollY +
                              title.getBoundingClientRect().top -
                              88,
                          });
                        }
                      }}
                    />
                  </>
                )}
              </section>
            </>
          )}
        </div>
      )}
      {preview && previewed && (
        <Dialog
          open
          onOpenChange={(open) => {
            if (open) return;
            if (preview.editing && cancelPreview.current) {
              cancelPreview.current.click();
              return;
            }
            setPreview(null);
          }}
        >
          <DialogContent className="od-order-dialog w-[94vw] gap-0 p-0 sm:max-w-[1400px]">
            <DialogTitle className="sr-only">
              {t("รายละเอียดออเดอร์", "Order details") +
                " · " +
                customer(previewed.data.companyId)}
            </DialogTitle>
            <div
              className="ff-page od-dialog-body"
              key={preview.editing ? "edit" : "details"}
            >
              {notice && <p role="status">{notice}</p>}
              {preview.editing && previewed.canEdit ? (
                <OrderEditor
                  initial={preview.editing}
                  focusSection={preview.section}
                  cancelRef={cancelPreview}
                  companyName={customer(previewed.data.companyId)}
                  onSaved={saved}
                  onClose={() =>
                    setPreview(
                      preview.tab ? { id: preview.id, tab: preview.tab } : null,
                    )
                  }
                  reload={() => {
                    setPreview(null);
                    void register.refetch();
                  }}
                />
              ) : (
                <OrderDetail
                  key={previewed.id + "-" + previewed.revision}
                  record={previewed}
                  company={customer(previewed.data.companyId)}
                  actorId={register.data!.actorId}
                  initialTab={preview.tab}
                  onBack={() => setPreview(null)}
                  onExpand={(tab) => open(previewed.id, tab)}
                  onEdit={(section, tab) => {
                    setNotice("");
                    setPreview({
                      ...preview,
                      tab,
                      editing: previewed,
                      section,
                    });
                  }}
                  onSaved={saved}
                  refresh={() => void register.refetch()}
                />
              )}
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
