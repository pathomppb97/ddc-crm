import { useState } from "react";
import { planStage } from "../planStage";
import { useQueryClient, useQuery } from "@tanstack/react-query";
import { useCanAccess, useGetList } from "ra-core";
import type { Plan, Forecast } from "../../domain/fulfillment";
import { fulfillmentRequest, type FulfillmentRecord } from "./client";
import { useErpCatalogDemand } from "../useErpCatalogDemand";
import { useText } from "./presentation";
type Props = {
  actor: number;
  create: boolean;
  records: FulfillmentRecord[];
  company: string | null;

  lane?: string;
  requestId?: string;
  open: (id: string) => void;
};
export function ForecastPanel(props: Props) {
  return (
    <section className="my-4">
      <Board {...props} />
    </section>
  );
}
function Board({
  actor,
  create,
  records,
  company,
  open,
  lane,
  requestId,
}: Props) {
  const cache = useQueryClient();
  const [scope, selectScope] = useState(
    lane === "forecast" ? "all" : (lane ?? "all"),
  );
  const [focus, focusOn] = useState(requestId);
  const t = useText();
  const query = useQuery({
    queryKey: ["forecasts", actor],
    queryFn: ({ signal }) =>
      fulfillmentRequest<{ plans: Plan[] }>("/forecasts", { signal }),
    refetchInterval: 60000,
    gcTime: 0,
    retry: false,
  });
  const requests = useQuery({
    queryKey: ["so-requests", actor],
    queryFn: ({ signal }) =>
      fulfillmentRequest<Queue>("/so-requests", { signal }),
    gcTime: 0,
    refetchInterval: 30000,
    retry: false,
  });
  const access = useCanAccess({ resource: "erp_integration", action: "list" });
  const needsStock = !!query.data?.plans.some((p) => p.data.item);
  const demand = useErpCatalogDemand(
    needsStock && !!access.canAccess,
    query.data?.plans
      .map((p) => p.data.item)
      .filter((code) => /^[A-Za-z0-9._-]{1,40}$/.test(code)) ?? [],
  );
  const customers = useGetList("companies", {
    pagination: { page: 1, perPage: 10000 },
    sort: { field: "name", order: "ASC" },
  });
  const products = useGetList("products", {
    pagination: { page: 1, perPage: 10000 },
    sort: { field: "part_number", order: "ASC" },
  });
  const [draft, set] = useState<Plan | null>(() =>
      lane === "forecast" && create && !company
        ? {
            id: crypto.randomUUID(),
            revision: 0,
            canEdit: true,
            data: {
              season: "",
              companyId: "",
              customer: "",
              item: "",
              description: "",
              unit: "",
              qty: 0,
              invoice: "",
              delivery: "",
            },
          }
        : null,
    ),
    [filter, search] = useState(""),
    [busy, wait] = useState(false),
    [error, warn] = useState("");
  const plans = query.data?.plans ?? [];
  const p = draft?.data;
  function change(fields: Partial<Forecast>) {
    if (draft) set({ ...draft, data: { ...draft.data, ...fields } });
  }
  const name = (id: string) =>
    String(customers.data?.find((c) => String(c.id) === id)?.name ?? "");
  const history = p?.companyId
    ? records.filter((r) => r.data.companyId === p.companyId)
    : [];
  const product = products.data?.find((r) => r.part_number === p?.item);
  const field = "rounded-md border bg-background px-3 py-2 min-w-0 w-full";
  const addresses = (id: string) =>
    id
      ? [
          ...new Set(
            [
              ...plans
                .filter((a) => a.data.companyId === id)
                .map((a) => a.data.delivery),
              ...records
                .filter((r) => r.data.companyId === id)
                .map((r) => r.data.customerOrder?.deliveryRequest),
            ].filter(Boolean),
          ),
        ]
      : [];
  if (query.isError)
    return (
      <p role="alert">
        Forecast unavailable ·{" "}
        <button onClick={() => void query.refetch()}>Retry</button>
      </p>
    );
  if (!query.data) return <p>Loading…</p>;
  return (
    <div className="mt-4 space-y-4 text-sm">
      {!draft && (
        <>
          {" "}
          <div
            className="flex flex-wrap gap-2"
            role="group"
            aria-label="SO workflow"
          >
            {[
              ["all", t("ทั้งหมด", "All")],
              ["confirm", t("รอยืนยัน / ส่งกลับ", "Confirm / returned")],
              ["pending", t("รออนุมัติ", "Review")],
              ["verify", t("ตรวจ ERP", "Check ERP")],
              ["issued", t("ออก SO แล้ว", "Issued")],
            ].map(([id, label]) => (
              <button
                key={id}
                type="button"
                className={scope === id && !focus ? "ff-primary" : "ff-outline"}
                onClick={() => {
                  selectScope(id);
                  focusOn(undefined);
                  search("");
                }}
              >
                {label} ·{" "}
                {
                  plans.filter(
                    (p) =>
                      (!company || p.data.companyId === company) &&
                      (id === "all" ||
                        (requests.data &&
                          planStage(p.id, requests.data) === id)),
                  ).length
                }
              </button>
            ))}
          </div>
          <div className="flex gap-3">
            <input
              className={field}
              aria-label="Filter forecast"
              placeholder={t(
                "ค้นหาซีซัน ลูกค้า หรือสินค้า",
                "Season, customer or item",
              )}
              value={filter}
              onChange={(e) => search(e.target.value)}
            />
            {create && !draft && (
              <button
                className="ff-outline whitespace-nowrap"
                onClick={() => {
                  warn("");
                  set({
                    id: crypto.randomUUID(),
                    revision: 0,
                    canEdit: true,
                    data: {
                      season: "",
                      companyId: company ?? "",
                      customer: name(company ?? ""),
                      item: "",
                      description: "",
                      unit: "",
                      qty: 0,
                      invoice: "",
                      delivery: "",
                    },
                  });
                }}
              >
                + {t("คำร้อง SO / Forecast", "SO request / Forecast")}
              </button>
            )}
          </div>
        </>
      )}{" "}
      {draft && p && (
        <form
          className="space-y-3 rounded-lg bg-muted/40 p-4"
          onSubmit={async (e) => {
            e.preventDefault();
            wait(true);
            warn("");
            try {
              await fulfillmentRequest("/forecasts", {
                method: "POST",
                body: {
                  id: draft.id,
                  data: p,
                  expectedRevision: draft.revision,
                },
              });
              set(null);
              search("");
              selectScope("all");
              focusOn(undefined);
              await cache.invalidateQueries({ queryKey: ["work-queue"] });
              await query.refetch();
            } catch (err) {
              warn(String(err));
            } finally {
              wait(false);
            }
          }}
        >
          <fieldset
            disabled={busy}
            className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3"
          >
            <label>
              Customer Account · CRM
              <select
                className={field}
                disabled={!!company}
                value={p.companyId}
                onChange={(e) =>
                  change({
                    companyId: e.target.value,
                    customer: name(e.target.value),
                    invoice: "",
                    delivery: "",
                  })
                }
              >
                <option value="">New / Pending ID</option>
                {customers.data?.map((c) => (
                  <option key={c.id} value={c.id}>
                    {String(c.name)} · CRM #{c.id}{" "}
                    {c.custom_fields?.d365_master?.customer_account
                      ? " · PROD " +
                        c.custom_fields.d365_master.customer_account
                      : ""}
                  </option>
                ))}
              </select>
            </label>
            {(
              [
                "customer",
                "invoice",
                "delivery",
                "season",
                "item",
                "description",
                "qty",
                "unit",
              ] as const
            ).map((k, i) => (
              <label key={k}>
                {
                  [
                    "Customer / ชื่อลูกค้า",
                    "Invoice Account",
                    "Delivery Address",
                    "Season / ซีซัน",
                    "D365 Item · optional",
                    "Product / รายการ",
                    "Forecast / จำนวน",
                    "Unit / หน่วย",
                  ][i]
                }
                <input
                  className={field}
                  required={!["invoice", "delivery", "item"].includes(k)}
                  readOnly={
                    k === "customer" && !!p.companyId && !!name(p.companyId)
                  }
                  list={
                    k === "item"
                      ? "fc-products"
                      : k === "delivery"
                        ? "fc-addresses"
                        : undefined
                  }
                  type={k === "qty" ? "number" : "text"}
                  min="0.001"
                  step="0.001"
                  maxLength={k === "delivery" ? 240 : 160}
                  value={p[k] || ""}
                  onChange={(e) => {
                    const v = e.target.value;
                    const match =
                      k === "item" &&
                      products.data?.find((r) => r.part_number === v);
                    change(
                      match
                        ? { item: v, description: String(match.name ?? v) }
                        : { [k]: k === "qty" ? Number(v) : v },
                    );
                  }}
                />
              </label>
            ))}
          </fieldset>
          <datalist id="fc-products">
            {products.data
              ?.filter((a) => a.part_number)
              .map((a) => (
                <option key={a.id} value={String(a.part_number)}>
                  {String(a.name)}
                </option>
              ))}
          </datalist>
          <datalist id="fc-addresses">
            {addresses(p.companyId).map((a) => (
              <option key={a} value={a} />
            ))}
          </datalist>
          {product && (
            <p>
              Master · {String(product.name)} · Spec:{" "}
              {String(product.specification ?? product.description ?? "—")} ·
              Price: {String(product.unit_price ?? product.price ?? "—")}
            </p>
          )}
          <strong>
            {t("ประวัติออเดอร์ที่เข้าถึงได้", "Accessible order history")}
          </strong>
          {p.item &&
            p.companyId &&
            !history.some((r) =>
              r.data.lines.some((l) => l.partNumber === p.item),
            ) && (
              <p role="status" className="text-amber-700">
                {t(
                  "ไม่พบรหัสนี้ในประวัติที่เห็น กรุณาตรวจสอบก่อนยืนยัน",
                  "Item not found in visible history. Verify before confirming.",
                )}
              </p>
            )}
          <div className="max-h-36 overflow-auto">
            {history.flatMap((r) =>
              r.data.lines.map((l) => (
                <div key={r.id + l.id}>
                  {r.data.orderDate} · {r.data.orderNo} · {l.partNumber} ·{" "}
                  {l.orderedQty} {l.unit}
                </div>
              )),
            )}
          </div>
          {error && <p role="alert">{error}</p>}
          <button disabled={busy} className="ff-outline">
            {t("ส่งคำร้อง SO (Forecast)", "Submit SO request (Forecast)")}
          </button>{" "}
          <button disabled={busy} type="button" onClick={() => set(null)}>
            {t("ยกเลิก", "Cancel")}
          </button>
        </form>
      )}
      {!draft && (
        <>
          {" "}
          <p>
            {requests.data?.productionEnabled
              ? "D365 · TEST / PRODUCTION"
              : t("ปลายทางคำร้อง: D365 TEST", "Destination: D365 TEST")}{" "}
            {needsStock && (
              <span>
                {" "}
                · {t("สต็อก D365 Production", "D365 Production stock")}:{" "}
                {demand.status === "ready"
                  ? (demand.snapshot
                      ? t("ข้อมูลสำรอง ไม่ใช่ Live · ", "Snapshot, not live · ")
                      : "") + demand.readAt
                  : demand.status === "error"
                    ? t(
                        "โหลดไม่ได้ ยังไม่ทราบยอด",
                        "Unavailable — quantity unknown",
                      )
                    : demand.status === "loading"
                      ? t("กำลังโหลด", "Loading")
                      : t("ไม่ได้เชื่อมต่อ", "Not connected")}
              </span>
            )}
          </p>
          {plans
            .filter(
              ({ data: a, id: planKey }) =>
                (!focus || planKey === focus) &&
                (scope === "all" ||
                  scope === "forecast" ||
                  (requests.data &&
                    planStage(planKey, requests.data) === scope)) &&
                (!company || a.companyId === company) &&
                [
                  "REQ-" + planKey.slice(0, 8),
                  a.customer,
                  a.item,
                  a.description,
                  a.season,
                  ...(requests.data?.requests ?? [])
                    .filter((r) => r.forecast_id === planKey)
                    .map((r) => r.erp_so),
                ]
                  .join(" ")
                  .toLowerCase()
                  .includes(filter.trim().toLowerCase()),
            )
            .map((plan) => {
              const a = plan.data,
                orders = records.filter((r) => r.data.forecastId === plan.id);
              const linked = (requests.data?.requests ?? []).filter((r) =>
                requestTouches(r, plan.id),
              );
              const siblings = plans.filter(
                (o) =>
                  o.id !== plan.id &&
                  o.data.item &&
                  o.data.companyId === a.companyId &&
                  !(requests.data?.requests ?? []).some(
                    (r) => r.status !== "rejected" && requestTouches(r, o.id),
                  ),
              );
              const production = linked.some(
                (r) =>
                  r.status !== "rejected" &&
                  r.body.environment === "production",
              );
              const issued = linked
                .filter(
                  (r) =>
                    r.status === "issued" &&
                    !orders.some((o) => o.data.orderNo === r.erp_so),
                )
                .reduce((v, r) => v + r.body.qty, 0);
              const actual = linked
                .filter((r) => r.status !== "rejected")
                .reduce((v, r) => v + r.body.qty, 0);
              const so =
                  issued +
                  orders.reduce(
                    (s, r) =>
                      s + r.data.lines.reduce((v, l) => v + l.orderedQty, 0),
                    0,
                  ),
                shipped = orders.reduce(
                  (s, r) =>
                    s + r.data.shipments.reduce((v, l) => v + l.quantity, 0),
                  0,
                );
              const stock =
                demand.status === "ready"
                  ? demand.byItem.get(a.item)
                  : undefined;
              const fmt = (n: number) =>
                n.toLocaleString("en-US", { maximumFractionDigits: 3 });
              return (
                <article
                  key={plan.id}
                  className="space-y-3 rounded-lg border p-4"
                >
                  <p className="font-semibold text-primary">
                    REQ-{plan.id.slice(0, 8).toUpperCase()} · {plan.requestedBy}{" "}
                    · {plan.channel ?? "CRM"} ·{" "}
                    {linked.length === 0
                      ? t("รอ Sales Admin ยืนยัน", "Awaiting Sales Admin")
                      : ""}
                  </p>
                  <h3 className="font-semibold">
                    {a.customer} · {a.season} · {a.description} (
                    {a.item || "Pending ID"}) · {a.unit}
                  </h3>
                  <p>
                    Invoice: {a.invoice || "—"} · Delivery: {a.delivery || "—"}
                  </p>
                  <div className="grid grid-cols-2 gap-2 md:grid-cols-6">
                    {[
                      fmt(a.qty),
                      fmt(so),
                      linked.some((r) => r.status !== "rejected")
                        ? fmt(actual)
                        : "—",
                      fmt(shipped),
                      fmt(so - shipped),
                      stock?.stock ?? "—",
                    ].map((v, i) => (
                      <div key={i} className="rounded-md bg-muted p-3">
                        {
                          [
                            "Forecast",
                            production ? "SO · PROD" : "SO · TEST",
                            "Actual · ยืนยันแล้ว",
                            "Shipped · ส่งแล้ว",
                            t("ค้างส่ง", "To ship"),
                            "On hand · PROD",
                          ][i]
                        }
                        <strong className="block text-lg tabular-nums">
                          {v}
                        </strong>
                      </div>
                    ))}
                  </div>
                  <p>
                    {so > a.qty
                      ? t("เกินแผน", "Above forecast")
                      : t("ยังไม่เปิด SO", "Not yet ordered")}
                    : {fmt(Math.abs(a.qty - so))}
                  </p>
                  {orders.map((r) => (
                    <button
                      key={r.id}
                      className="mr-4 underline"
                      onClick={() => open(r.id)}
                    >
                      {r.data.orderNo} ·{" "}
                      {fmt(r.data.lines.reduce((s, l) => s + l.orderedQty, 0))}{" "}
                      {a.unit} · {r.data.customerOrder?.deliveryRequest}
                    </button>
                  ))}
                  {plan.canEdit &&
                    !linked.some((r) => r.status !== "rejected") &&
                    !orders.length &&
                    !draft && (
                      <button
                        className="ff-outline"
                        onClick={() => {
                          warn("");
                          set(plan);
                        }}
                      >
                        {t("แก้ไข Forecast", "Edit forecast")}
                      </button>
                    )}
                  <RequestBox
                    plan={plan}
                    rows={linked}
                    siblings={siblings}
                    queue={requests.isError ? undefined : requests.data}
                    reload={async () => {
                      await Promise.all([
                        requests.refetch(),
                        cache.invalidateQueries({
                          queryKey: ["fulfillment-register"],
                        }),
                        cache.invalidateQueries({ queryKey: ["work-queue"] }),
                      ]);
                    }}
                    key={plan.id + ":" + plan.revision}
                    suggested={String(
                      customers.data?.find((c) => String(c.id) === a.companyId)
                        ?.custom_fields?.d365_master?.customer_account ?? "",
                    )}
                  />
                </article>
              );
            })}
          {!plans.length && !draft && (
            <p>{t("ยังไม่มี Forecast", "No forecasts yet")}</p>
          )}
        </>
      )}{" "}
    </div>
  );
}

export type Queue = {
  productionEnabled?: boolean;
  admin: boolean;
  manager: boolean;
  enabled: boolean;
  requests: RequestRow[];
};
type RequestRow = {
  id: string;
  forecast_id: string;
  requested_by: string;
  created_at: string;
  status: string;
  erp_so: string | null;
  erp_header: string | null;
  reviewed_by: string | null;
  reason: string | null;
  body: {
    qty: number;
    unit: string;
    receiptDate: string;
    confirmation: string;
    delivery: string;
    environment?: "test" | "production";
    confirmedChannel?: string;
    erpCustomer?: string;
    account: string;
    site: string;
    warehouse: string;
    location?: string;
    invoiceAccount?: string;
    lines?: {
      forecastId?: string;
      item: string;
      unit: string;
      description?: string;
      forecast?: number;
      qty: number;
    }[];
  };
};
/** True when a request covers this forecast as its first or a grouped line. */
function requestTouches(r: RequestRow, forecastId: string) {
  return (
    r.forecast_id === forecastId ||
    !!r.body.lines?.some((l) => l.forecastId === forecastId)
  );
}
const requestLines = (r: RequestRow, p: Plan["data"]) =>
  r.body.lines?.length
    ? r.body.lines
    : [{ item: p.item, unit: r.body.unit, qty: r.body.qty, forecast: p.qty }];
function RequestBox({
  plan,
  rows,
  siblings,
  queue,
  reload,
  suggested,
}: {
  plan: Plan;
  rows: RequestRow[];
  siblings: Plan[];
  queue?: Queue;
  reload: () => Promise<unknown>;
  suggested: string;
}) {
  const t = useText();
  const [busy, setBusy] = useState(false),
    [message, setMessage] = useState("");
  const p = plan.data;
  const [environment, target] = useState<"test" | "production">("test");
  const [test, setTest] = useState<{
    account: string;
    name: string;
    site: string;
    warehouse: string;
    invoice: string;
    locations: { id: string; address: string }[];
  } | null>(null);
  const [account, setAccount] = useState("");
  const [locationId, pick] = useState("");
  const [chosen, choose] = useState<string[]>([]);
  async function lookup() {
    setBusy(true);
    setMessage("");
    setTest(null);
    pick("");
    try {
      const result = await fulfillmentRequest<NonNullable<typeof test>>(
        "/so-requests",
        {
          method: "POST",
          body: {
            action: "lookup",
            environment,
            account: account.trim(),
            forecastId: plan.id,
            extra: chosen,
          },
        },
      );
      setTest(result);
    } catch (err) {
      setMessage(String(err));
    } finally {
      setBusy(false);
    }
  }
  async function send(body: object, form: HTMLFormElement) {
    setBusy(true);
    setMessage("");
    try {
      await fulfillmentRequest("/so-requests", { method: "POST", body });
      form.reset();
      setMessage(t("อัปเดตคำร้องแล้ว", "Request updated"));
    } catch (e) {
      setMessage(String(e));
    } finally {
      await reload();
      setBusy(false);
    }
  }
  const field = "block w-full rounded-md border bg-background p-2";
  const labels: Record<string, string> = {
    pending: t("รอ Sales Manager อนุมัติ", "Awaiting Sales Manager"),
    sending: t("กำลังส่งเข้า D365", "Sending to D365"),
    verify: t("ต้องตรวจผล ERP ห้ามส่งซ้ำ", "ERP verification required"),
    issued: t("D365 ออกเลขแล้ว", "D365 issued"),
    rejected: t("ส่งกลับ Sales Admin", "Returned to Sales Admin"),
  };
  return (
    <div className="space-y-3 border-t pt-3">
      {rows.map((r) => (
        <div key={r.id} className="rounded-lg bg-muted p-3">
          <strong>
            {r.body.environment === "production" ? "PRODUCTION · " : "TEST · "}
            {labels[r.status]} · {requestLines(r, p).length}{" "}
            {t("รายการ", "lines")} · {t("นัดถึงลูกค้า", "Customer receipt")}{" "}
            {r.body.receiptDate}
          </strong>
          <ul className="my-1 list-disc pl-5">
            {requestLines(r, p).map((l, i) => (
              <li key={i}>
                {l.item} {l.description ? "· " + l.description : ""} · Forecast{" "}
                {l.forecast ?? "—"} → Actual {l.qty} {l.unit}
              </li>
            ))}
          </ul>
          <p>
            Sales Admin: {r.requested_by} · {r.body.confirmedChannel ?? "CRM"} ·{" "}
            {new Date(r.created_at).toLocaleString("th-TH", {
              timeZone: "Asia/Bangkok",
            })}{" "}
            · {r.body.confirmation}
          </p>
          <p>
            {r.body.delivery} · Account: {r.body.account} {r.body.erpCustomer} ·
            Invoice: {r.body.invoiceAccount || "Default"} · {r.body.site}/
            {r.body.warehouse} · Location: {r.body.location || "Default"}
          </p>
          {r.reviewed_by && (
            <p>
              Sales Manager: {r.reviewed_by} · {r.reason}
            </p>
          )}
          {r.erp_so && (
            <strong>
              ERP {r.body.environment === "production" ? "PRODUCTION" : "TEST"}{" "}
              SO: {r.erp_so}
            </strong>
          )}
          {!r.erp_so && r.erp_header && <p>Header only: {r.erp_header}</p>}
          {queue?.manager && ["pending", "verify"].includes(r.status) && (
            <form
              className="mt-2 flex flex-wrap gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                const form = e.currentTarget;
                const action = (
                  (e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement
                )?.value;
                if (!action) return;
                if (
                  action === "approve" &&
                  !window.confirm(
                    (r.body.environment === "production"
                      ? "D365 PRODUCTION · สร้างใบขายจริง · "
                      : "D365 TEST · ") +
                      p.customer +
                      " · " +
                      requestLines(r, p)
                        .map((l) => l.item + " × " + l.qty + " " + l.unit)
                        .join(", ") +
                      " · " +
                      r.body.receiptDate +
                      " — " +
                      t("อนุมัติและส่งเข้า ERP?", "Approve and send?"),
                  )
                )
                  return;
                void send(
                  {
                    action,
                    id: r.id,
                    environment: r.body.environment ?? "test",
                    acknowledgement:
                      action === "approve" &&
                      r.body.environment === "production"
                        ? "PRODUCTION:" + r.id
                        : undefined,
                    reason: String(new FormData(form).get("reason") ?? ""),
                  },
                  form,
                );
              }}
            >
              {r.status === "pending" ? (
                <>
                  <input
                    className={field}
                    name="reason"
                    maxLength={500}
                    placeholder={t("เหตุผลเมื่อส่งกลับ", "Reason for return")}
                  />
                  <button className="ff-outline" disabled={busy} value="reject">
                    {t("ส่งกลับ", "Return")}
                  </button>
                  <button
                    className="ff-primary"
                    disabled={
                      busy ||
                      !(r.body.environment === "production"
                        ? queue.productionEnabled
                        : queue.enabled)
                    }
                    value="approve"
                  >
                    {r.body.environment === "production"
                      ? t(
                          "อนุมัติและเปิด SO จริง · PRODUCTION",
                          "Approve real PRODUCTION SO",
                        )
                      : t(
                          "อนุมัติและส่งเข้า D365 TEST",
                          "Approve and send to D365 TEST",
                        )}
                  </button>
                </>
              ) : (
                <button
                  disabled={
                    busy ||
                    !(r.body.environment === "production"
                      ? queue.productionEnabled
                      : queue.enabled)
                  }
                  value="verify"
                >
                  {t(
                    "ตรวจ ERP อีกครั้ง (อ่านเท่านั้น)",
                    "Recheck ERP (read only)",
                  )}
                </button>
              )}
              {!queue.enabled && <p>D365 Test not configured</p>}
            </form>
          )}
        </div>
      ))}
      {!queue ? (
        <p>{t("กำลังตรวจสอบคำร้อง / ยังไม่พร้อม", "Requests unavailable")}</p>
      ) : (
        queue.admin &&
        !rows.some((r) =>
          ["pending", "sending", "verify"].includes(r.status),
        ) &&
        (p.companyId && p.item ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const form = e.currentTarget,
                v = new FormData(form);
              void send(
                {
                  id: crypto.randomUUID(),
                  forecastId: plan.id,
                  revision: plan.revision,
                  environment,
                  qty: Number(v.get("qty")),
                  delivery: test?.locations
                    .find((a) => a.id === locationId)
                    ?.address.slice(0, 240),
                  receiptDate: v.get("date"),
                  confirmation: v.get("confirmation"),
                  account: v.get("account"),
                  site: v.get("site"),
                  warehouse: v.get("warehouse"),
                  location: v.get("location") || undefined,
                  invoiceAccount: v.get("invoiceAccount") || undefined,
                  extra: siblings
                    .filter((o) => chosen.includes(o.id))
                    .map((o) => ({
                      forecastId: o.id,
                      revision: o.revision,
                      qty: Number(v.get("qty-" + o.id)),
                    })),
                },
                form,
              );
            }}
          >
            <fieldset
              disabled={busy}
              className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3"
            >
              <legend className="mb-3 font-semibold">
                Sales Admin · {t("ยืนยันกับลูกค้า", "Customer confirmation")} ·
                D365 {environment.toUpperCase()}
              </legend>
              <label>
                Actual · {t("ยอดที่ลูกค้ายืนยัน", "Confirmed qty")} ({p.unit})
                <input
                  className={field}
                  required
                  name="qty"
                  type="number"
                  min="0.001"
                  step="0.001"
                />
              </label>
              {siblings.length > 0 && (
                <div className="col-span-full rounded-lg border p-3">
                  <p className="mb-2 font-medium">
                    {t(
                      "รวมสินค้าอื่นของลูกค้ารายนี้ในใบเดียวกัน (วันส่งและที่อยู่เดียวกัน)",
                      "Add other items of this customer to the same SO (same date and address)",
                    )}
                  </p>
                  {siblings.map((o) => (
                    <div
                      key={o.id}
                      className="flex flex-wrap items-center gap-3"
                    >
                      <label>
                        <input
                          type="checkbox"
                          checked={chosen.includes(o.id)}
                          onChange={(e) => {
                            choose(
                              e.target.checked
                                ? [...chosen, o.id]
                                : chosen.filter((x) => x !== o.id),
                            );
                            setTest(null);
                            pick("");
                          }}
                        />{" "}
                        {o.data.item} · {o.data.description} · Forecast{" "}
                        {o.data.qty} {o.data.unit}
                      </label>
                      {chosen.includes(o.id) && (
                        <label>
                          Actual ({o.data.unit})
                          <input
                            className={field}
                            required
                            name={"qty-" + o.id}
                            type="number"
                            min="0.001"
                            step="0.001"
                          />
                        </label>
                      )}
                    </div>
                  ))}
                </div>
              )}
              <label>
                {t("วันนัดส่งถึงลูกค้า", "Customer receipt date")}
                <input className={field} type="date" required name="date" />
              </label>
              <label>
                {t(
                  "หลักฐานการยืนยัน เช่น โทรคุยกับใคร",
                  "Confirmation note / contact",
                )}
                <input
                  className={field}
                  required
                  name="confirmation"
                  maxLength={240}
                />
              </label>
              <div className="col-span-full rounded-lg border p-3">
                {queue.productionEnabled && (
                  <label>
                    D365 · {t("ปลายทาง", "Destination")}{" "}
                    <select
                      className={field}
                      value={environment}
                      onChange={(e) => {
                        target(
                          e.target.value === "production"
                            ? "production"
                            : "test",
                        );
                        setTest(null);
                        pick("");
                        setAccount("");
                      }}
                    >
                      <option value="test">TEST</option>
                      <option value="production">
                        PRODUCTION · {t("ใบขายจริง", "Real order")}
                      </option>
                    </select>
                  </label>
                )}
                <p className="mb-2 text-xs text-muted-foreground">
                  {t("บัญชีอ้างอิง Production", "Production reference")}:{" "}
                  {suggested || "—"} ·{" "}
                  {t(
                    "ตรวจชื่อบัญชีก่อนเลือกจุดส่ง",
                    "Check the customer before choosing delivery",
                  )}
                </p>
                <div className="flex flex-wrap items-end gap-3">
                  <label className="grow">
                    D365 {environment.toUpperCase()} · Customer Account
                    <input
                      className={field}
                      name="account"
                      required
                      maxLength={60}
                      value={account}
                      onChange={(e) => {
                        setAccount(e.target.value);
                        setTest(null);
                        pick("");
                      }}
                    />
                  </label>
                  {suggested && (
                    <button
                      className="ff-outline"
                      type="button"
                      onClick={() => {
                        setAccount(suggested);
                        setTest(null);
                        pick("");
                      }}
                    >
                      {t("ใช้รหัสอ้างอิง", "Use reference")}
                    </button>
                  )}
                  <button
                    type="button"
                    className="ff-outline"
                    disabled={!account.trim() || !queue.enabled}
                    onClick={() => void lookup()}
                  >
                    {environment === "production"
                      ? "ตรวจ D365 Production"
                      : t("ตรวจ D365 Test", "Check D365 Test")}
                  </button>
                </div>
                {test && (
                  <div className="mt-3 grid gap-3 sm:grid-cols-3">
                    <strong className="col-span-full">
                      {test.account} · {test.name} · {p.item} / {p.unit}
                      {chosen.length > 0 &&
                        " + " + chosen.length + " " + t("รายการ", "lines")}
                    </strong>
                    <label>
                      Invoice Account
                      <input
                        className={field}
                        readOnly
                        name="invoiceAccount"
                        value={test.invoice}
                      />
                    </label>
                    <label>
                      Site
                      <input
                        className={field}
                        required
                        name="site"
                        defaultValue={test.site}
                      />
                    </label>
                    <label>
                      Warehouse
                      <input
                        className={field}
                        required
                        name="warehouse"
                        defaultValue={test.warehouse}
                      />
                    </label>
                    <label className="col-span-full">
                      Delivery Address · D365 {environment.toUpperCase()}
                      <select
                        required
                        className={field}
                        value={locationId}
                        onChange={(e) => pick(e.target.value)}
                        name="location"
                      >
                        <option value="">
                          {t("เลือกสถานที่นัดส่ง", "Choose delivery address")}
                        </option>
                        {test.locations.map((a) => (
                          <option key={a.id} value={a.id}>
                            {a.id} · {a.address}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                )}
              </div>
              <label className="col-span-full">
                <input type="checkbox" required />{" "}
                {t(
                  "ตรวจสอบรหัสลูกค้า สินค้า ที่อยู่รับสินค้า และวันนัดถึงกับลูกค้าแล้ว",
                  "Customer, item, address and receipt date verified",
                )}
              </label>
              <button disabled={!test || !locationId} className="ff-primary">
                {t(
                  "ยืนยันและส่งให้ Sales Manager",
                  "Confirm and send to Sales Manager",
                )}
              </button>
            </fieldset>
          </form>
        ) : (
          <p>Customer Account + Item required</p>
        ))
      )}
      {message && <p role="status">{message}</p>}
    </div>
  );
}
