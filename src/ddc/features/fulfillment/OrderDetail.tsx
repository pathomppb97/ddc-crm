import { DeliveryAddress } from "./DeliveryAddress";
import { useRef, useState } from "react";
import { useInfiniteQuery } from "@tanstack/react-query";
import { OrderPreviewLink as Link } from "./OrderPreviewLink";
import { Tabs } from "@base-ui/react/tabs";
import { useDesktop } from "@/ddc/desktop/useDesktop";
import { OrderExport } from "./OrderDesktop";
import {
  ArrowLeft,
  Maximize2,
  CalendarDays,
  ClipboardCheck,
  Clock3,
  Factory,
  Layers,
  ShoppingCart,
  Truck,
  FileText,
  Info,
  Package,
  Pencil,
  Store,
  UserRound,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  isImportedOrder,
  summarizeFulfillment,
  type FulfillmentOrder,
} from "@/ddc/domain/fulfillment";
import {
  fulfillmentRequest,
  type FulfillmentRecord,
  type HistoryEntry,
} from "./client";
import {
  dateText,
  days,
  errorText,
  Field,
  Metric,
  Section,
  statusText,
  useText,
} from "./presentation";
import { ErpBridge } from "../ErpBridge";
import type { OrderFocusSection } from "./OrderEditor";
import { OrderProgress } from "./OrderProgress";
import { OrderStock } from "./OrderStock";
import { orderQuantityText, orderRow } from "./register";
import "./order-detail.css";

export type DetailTab = "stock" | "procurement" | "delivery" | "history";

function documentNumber(value: string | undefined) {
  return value && !isImportedOrder(value) ? value : undefined;
}

function ProductLead({ data }: { data: FulfillmentOrder }) {
  const t = useText();
  const first = data.lines[0];
  const more = data.lines.length - 1;
  return (
    <p className="ff-product-lead">
      <Package aria-hidden="true" />
      <span>{first.partNumber}</span>
      <strong>{orderQuantityText([first], t)}</strong>
      {more > 0 && (
        <span className="ff-other-items">
          {t("และอีก", "and")} {more}{" "}
          {t("รายการ", more === 1 ? "more item" : "more items")}
        </span>
      )}
    </p>
  );
}

function OrderInstructions({ data }: { data: FulfillmentOrder }) {
  const t = useText();
  const order = data.customerOrder;
  if (!order) return null;
  const fields: [string, string | undefined][] = [
    [t("ผู้ติดต่อ", "Contact"), order.contact],
    [t("PO ลูกค้า", "Customer PO"), documentNumber(order.customerPoNumber)],
    [
      t("เลขที่ SO ที่ยืนยันแล้ว", "Confirmed SO"),
      documentNumber(order.salesOrderNo),
    ],
    [t("ช่วงส่งที่แจ้ง", "Requested timing"), order.deliveryRequest],
    [t("รายละเอียดที่ลูกค้าระบุ", "Customer requirements"), order.requirements],
    [t("ขั้นตอนถัดไป", "Next step"), order.nextStep],
  ];
  const items = fields.filter(([, value]) => value);
  if (!items.length) return null;
  return (
    <dl className="ff-order-instructions">
      {items.map(([label, value]) => (
        <Metric key={label} label={label} value={value} />
      ))}
    </dl>
  );
}

export function OrderDetail({
  record,
  company,
  actorId,
  onBack,
  onEdit: startEdit,
  onExpand,
  initialTab,
  onSaved,
  refresh,
}: {
  record: FulfillmentRecord;
  company: string;
  actorId: number;
  onBack: () => void;
  onEdit: (section: OrderFocusSection | undefined, tab: DetailTab) => void;
  onExpand?: (tab: DetailTab) => void;
  initialTab?: DetailTab;
  onSaved: (record: FulfillmentRecord) => void;
  refresh: () => void;
}) {
  const t = useText();
  const { data } = record;
  const desktop = useDesktop();
  const imported = isImportedOrder(data.orderNo);
  const displayCompany =
    !company.trim() || /^(ลูกค้า|Customer) #\S+$/i.test(company)
      ? t("ออเดอร์ลูกค้า", "Customer order")
      : company;
  const order = data.customerOrder;
  const customerPo = documentNumber(order?.customerPoNumber);
  const confirmedSo = documentNumber(order?.salesOrderNo);
  const customerLink =
    "/companies/" + encodeURIComponent(data.companyId) + "/show";
  const deliveryTab = useRef<HTMLButtonElement>(null);
  const historyTab = useRef<HTMLButtonElement>(null);
  const procurementTab = useRef<HTMLButtonElement>(null);
  const row = orderRow(record);
  const summary = row.summary;
  const [reason, setReason] = useState("");
  const [decision, setDecision] = useState<"approved" | "rejected" | null>(
    null,
  );
  const [error, setError] = useState<Error | null>(null);
  const [busy, setBusy] = useState(false);
  const history = useInfiniteQuery({
    queryKey: ["fulfillment-history", record.id, record.revision, actorId],
    queryFn: ({ pageParam, signal }) =>
      fulfillmentRequest<{ events: HistoryEntry[]; nextBefore: number | null }>(
        `/${record.id}/history${pageParam ? "?before=" + pageParam : ""}`,
        { signal },
      ),
    initialPageParam: null as number | null,
    getNextPageParam: (page) => page.nextBefore,
    retry: false,
  });
  const events = history.data?.pages.flatMap((page) => page.events) ?? [];
  const decisionEvent = events.find(
    (entry) => entry.action === "pr_approved" || entry.action === "pr_rejected",
  );
  const unknown = t("ยังไม่ทราบ", "Unknown");
  const no = t("ยังไม่ระบุ", "Not recorded");
  async function applyDecision() {
    if (!decision || busy) return;
    setBusy(true);
    setError(null);
    try {
      const response = await fulfillmentRequest<{ record: FulfillmentRecord }>(
        `/${record.id}/decision`,
        {
          method: "POST",
          body: {
            expectedRevision: record.revision,
            decision,
            reason: reason.trim(),
          },
        },
      );
      setDecision(null);
      setReason("");
      onSaved(response.record);
    } catch (e) {
      setError(e instanceof Error ? e : new Error(String(e)));
    } finally {
      setBusy(false);
    }
  }

  const onHold = summary.jobStatus === "on_hold";
  const nextStep = summary.finalReceiptDate ? undefined : order?.nextStep;
  const reviewStock =
    data.prStatus === "unassessed" &&
    data.lines.some(
      (line, i) =>
        summary.lines[i].toShipQty > 0 &&
        (line.onHandQty === null || line.allocatedQty === null),
    );
  const defaultTab =
    initialTab ??
    (data.prStatus === "submitted"
      ? "procurement"
      : summary.finalReceiptDate
        ? "delivery"
        : "stock");
  const [activeTab, setActiveTab] = useState<DetailTab>(defaultTab);
  const onEdit = (section?: OrderFocusSection) => startEdit(section, activeTab);
  const pendingReceipt = summary.lines.some((line) => line.inTransitQty > 0);
  const canDispatch =
    !onHold && summary.lines.some((line) => line.toShipQty > 0);
  const canReview =
    data.prStatus === "submitted" &&
    record.canApprove &&
    record.submittedBy !== actorId;
  const relevantTab = onHold
    ? { ref: historyTab, label: t("ดูประวัติงาน", "View history") }
    : nextStep && data.shipments.length
      ? { ref: deliveryTab, label: t("ดูการจัดส่ง", "View delivery") }
      : nextStep && !["unassessed", "not_required"].includes(data.prStatus)
        ? { ref: procurementTab, label: t("ดูการจัดซื้อ", "View purchasing") }
        : null;

  return (
    <div className={desktop ? "ff-detail od-detail" : "ff-detail"}>
      <nav className="ff-crumb" aria-label={t("เส้นทางการนำทาง", "Breadcrumb")}>
        {!onExpand && (
          <button
            type="button"
            aria-label={t("กลับทะเบียนงาน", "Back to register")}
            onClick={onBack}
          >
            <ArrowLeft aria-hidden="true" />
            {!desktop && t("ทะเบียนงาน", "Order register")}
          </button>
        )}
        {!desktop && <span aria-hidden="true">/</span>}
        <span aria-current="page" className={desktop ? "ag-title" : undefined}>
          {t("รายละเอียดออเดอร์", "Order details")}
        </span>
        {onExpand && (
          <button
            type="button"
            className="ff-outline"
            onClick={() => onExpand(activeTab)}
          >
            <Maximize2 aria-hidden="true" />
            {t("เปิดเต็มหน้า", "Open full page")}
          </button>
        )}
        {desktop && (
          <OrderExport
            entries={data.lines.map((_, index) => ({ row, index }))}
            print
          />
        )}
      </nav>
      <header className="ff-detail-title">
        {desktop && (
          <div className="od-factory">
            <Factory aria-hidden="true" />
          </div>
        )}
        <div>
          <div className="ff-detail-reference">
            {desktop && imported && (
              <div className="od-detail-code">
                <span>SO</span>
                <strong>{confirmedSo || "—"}</strong>
              </div>
            )}
            <h1>
              {imported ? (
                <Link to={customerLink}>{displayCompany}</Link>
              ) : (
                data.orderNo
              )}
            </h1>
            {desktop && !imported && (
              <Link className="od-detail-customer" to={customerLink}>
                {company}
              </Link>
            )}
            <span className="ff-job-status" data-status={summary.jobStatus}>
              {statusText(summary.jobStatus, t)}
            </span>
          </div>
          {imported ? (
            <ProductLead data={data} />
          ) : (
            !desktop && (
              <Link className="ff-order-company" to={customerLink}>
                <Store aria-hidden="true" />
                {company}
              </Link>
            )
          )}
          {data.quotation && (
            <p>
              <Link
                className="underline"
                to={
                  "/quotations/" +
                  encodeURIComponent(data.quotation.id) +
                  "/show"
                }
              >
                {data.quotation.number} R{data.quotation.revision}
              </Link>{" "}
              {data.quotation.reason}
            </p>
          )}
          {data.review && (
            <p>
              {t("ทบทวน", "Review")} ·{" "}
              {[
                data.review.date,
                data.review.owner,
                data.review.reason,
                data.review.releaseBy,
              ]
                .filter(Boolean)
                .join(" · ")}
            </p>
          )}
          {(order?.contact || confirmedSo || customerPo) && (
            <div className="ff-order-meta">
              {order?.contact && (
                <span>
                  <UserRound aria-hidden="true" />
                  {t("ผู้ติดต่อ", "Contact")} <strong>{order.contact}</strong>
                </span>
              )}
              {customerPo && (
                <span>
                  <FileText aria-hidden="true" />
                  {t("PO ลูกค้า", "Customer PO")} <strong>{customerPo}</strong>
                </span>
              )}
              {confirmedSo && !(desktop && imported) && (
                <span>
                  <FileText aria-hidden="true" />
                  {t("เลขที่ SO ที่ยืนยันแล้ว", "Confirmed SO")}{" "}
                  <strong>{confirmedSo}</strong>
                </span>
              )}
            </div>
          )}
        </div>
        {record.canEdit && (
          <Button type="button" className="ff-primary" onClick={() => onEdit()}>
            <Pencil aria-hidden="true" />
            {t("แก้ไขงาน", "Edit order")}
          </Button>
        )}
      </header>
      {desktop &&
        ((record.canEdit && !summary.finalReceiptDate) || canReview) && (
          <div
            className="od-work-actions"
            role="group"
            aria-label={t("ดำเนินการกับออเดอร์", "Order actions")}
          >
            {record.canEdit && onHold && (
              <button
                type="button"
                className="ff-primary"
                onClick={() => onEdit("stage")}
              >
                <Clock3 />
                {t("ทบทวนสถานะพักงาน", "Review hold")}
              </button>
            )}
            {record.canEdit && canDispatch && (
              <>
                <button
                  type="button"
                  className="ff-outline"
                  onClick={() => onEdit("promise")}
                >
                  <CalendarDays />
                  {data.promisedDate
                    ? t("เปลี่ยนกำหนดส่ง", "Change delivery date")
                    : t("ระบุกำหนดส่ง", "Set delivery date")}
                </button>
                <button
                  type="button"
                  className="ff-outline"
                  onClick={() => onEdit("stock")}
                >
                  <Layers />
                  {t("จัดสรรสต็อก", "Allocate stock")}
                </button>
                {data.prStatus !== "submitted" && (
                  <button
                    type="button"
                    className="ff-outline"
                    onClick={() => onEdit("procurement")}
                  >
                    <ShoppingCart />
                    {t("จัดการ PR / PO", "Manage PR / PO")}
                  </button>
                )}
              </>
            )}
            {canReview && (
              <button
                type="button"
                className="ff-primary"
                onClick={() => {
                  procurementTab.current?.click();
                  procurementTab.current?.focus();
                  procurementTab.current?.scrollIntoView({ block: "center" });
                }}
              >
                <ClipboardCheck />
                {t("ตรวจคำขอ PR", "Review PR")}
              </button>
            )}
            {record.canEdit && canDispatch && (
              <button
                type="button"
                className={
                  pendingReceipt || canReview ? "ff-outline" : "ff-primary"
                }
                onClick={() => onEdit("delivery")}
              >
                <Truck />
                {t("บันทึกการส่ง", "Record dispatch")}
              </button>
            )}
            {record.canEdit && pendingReceipt && (
              <button
                type="button"
                className="ff-primary"
                onClick={() => onEdit("receipt")}
              >
                <Package />
                {t("บันทึกลูกค้ารับของ", "Record receipt")}
              </button>
            )}
          </div>
        )}
      <OrderProgress data={data} summary={summary} desktop={desktop} />
      <ErpBridge order={data} />
      {(onHold || nextStep || reviewStock) && (
        <div className="ff-attention">
          <Info aria-hidden="true" />
          <p>
            {nextStep ? (
              <>
                <span>{t("ขั้นตอนถัดไป", "Next step")}</span> {nextStep}
              </>
            ) : onHold ? (
              imported ? (
                t(
                  "ตรวจสอบเงื่อนไขก่อนดำเนินการต่อ",
                  "Review the hold before proceeding.",
                )
              ) : (
                t("พักงาน", "On hold") + (data.notes ? " · " + data.notes : "")
              )
            ) : (
              t(
                "ตรวจสอบสต็อกเพื่อประเมินว่าต้องเปิด PR หรือไม่",
                "Check stock to determine whether a PR is needed.",
              )
            )}
          </p>
          {relevantTab ? (
            <Button
              type="button"
              className="ff-outline"
              variant="outline"
              onClick={() => {
                relevantTab.ref.current?.click();
                relevantTab.ref.current?.focus();
              }}
            >
              {relevantTab.label}
            </Button>
          ) : (
            !desktop &&
            record.canEdit &&
            reviewStock && (
              <Button
                type="button"
                className="ff-outline"
                variant="outline"
                onClick={() => onEdit("stock")}
              >
                {t("ตรวจสอบสต็อก", "Check stock")}
              </Button>
            )
          )}
        </div>
      )}
      <Tabs.Root
        value={activeTab}
        onValueChange={(value) => setActiveTab(value as DetailTab)}
      >
        <Tabs.List
          className="ff-detail-tabs"
          aria-label={t("รายละเอียดออเดอร์", "Order details")}
        >
          <Tabs.Tab value="stock">
            {desktop && <Layers aria-hidden="true" />}
            {t("สินค้าและสต็อก", "Products & stock")} ({data.lines.length})
          </Tabs.Tab>
          <Tabs.Tab value="procurement" ref={procurementTab}>
            {desktop && <ShoppingCart aria-hidden="true" />}
            {t("จัดซื้อ PR / PO", "Purchasing PR / PO")}
          </Tabs.Tab>
          <Tabs.Tab value="delivery" ref={deliveryTab}>
            {desktop && <Truck aria-hidden="true" />}
            {t("การจัดส่ง", "Delivery")}
          </Tabs.Tab>
          <Tabs.Tab value="history" ref={historyTab}>
            {desktop && <Clock3 aria-hidden="true" />}
            {t("บันทึกและประวัติ", "Notes & history")}
          </Tabs.Tab>
        </Tabs.List>
        <Tabs.Panel value="stock">
          <OrderStock record={record} summary={summary} desktop={desktop} />
        </Tabs.Panel>
        <Tabs.Panel value="procurement">
          <Section
            title={t(
              "การอนุมัติ PR และสถานะจัดซื้อ",
              "PR approval and procurement",
            )}
          >
            <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <Metric
                label={t("สถานะ PR", "PR status")}
                value={statusText(data.prStatus, t)}
              />
              <Metric
                label={t("เลขที่ PR", "PR number")}
                value={data.prNumber || no}
              />
              <Metric
                label={t("เลขที่ PO", "PO number")}
                value={data.poNumber || no}
              />
            </dl>
            {decisionEvent &&
              ["approved", "ordered", "received", "rejected"].includes(
                data.prStatus,
              ) && (
                <p className="text-sm">
                  {statusText(decisionEvent.data.prStatus, t)} ·{" "}
                  {decisionEvent.actor} · {dateText(decisionEvent.at, t, true)}
                  {decisionEvent.reason && (
                    <span className="block break-words">
                      {decisionEvent.reason}
                    </span>
                  )}
                </p>
              )}
            {!["unassessed", "not_required"].includes(data.prStatus) && (
              <ul className="space-y-1 text-sm">
                {data.lines
                  .filter((line) => (line.prQty ?? 0) > 0)
                  .map((line) => (
                    <li key={line.id} className="break-words">
                      {line.partNumber} · {t("ขอซื้อ", "Requested")}{" "}
                      <strong>
                        {line.prQty} {line.unit}
                      </strong>
                    </li>
                  ))}
              </ul>
            )}
            {data.prStatus === "submitted" &&
              (record.canApprove && record.submittedBy !== actorId ? (
                <div className="space-y-3 border-t pt-3">
                  <p className="text-sm">
                    {t(
                      "ตรวจสอบพาร์ท หน่วย และจำนวนขอซื้อด้านบนก่อนลงความเห็น",
                      "Review the listed parts, units and PR quantities before deciding.",
                    )}
                  </p>
                  {!decision ? (
                    <div className="flex flex-wrap gap-2">
                      <Button
                        type="button"
                        onClick={() => setDecision("approved")}
                      >
                        {t("อนุมัติ PR", "Approve PR")}
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => setDecision("rejected")}
                      >
                        {t("ปฏิเสธ PR", "Reject PR")}
                      </Button>
                    </div>
                  ) : (
                    <form
                      className="space-y-3"
                      onSubmit={(e) => {
                        e.preventDefault();
                        void applyDecision();
                      }}
                    >
                      <Field
                        label={
                          decision === "rejected"
                            ? t("เหตุผลที่ปฏิเสธ *", "Reason for rejection *")
                            : t("ความเห็นผู้อนุมัติ", "Approval note")
                        }
                      >
                        <Input
                          maxLength={2000}
                          required={decision === "rejected"}
                          value={reason}
                          onChange={(e) => setReason(e.target.value)}
                        />
                      </Field>
                      <div className="flex flex-wrap gap-2">
                        <Button
                          disabled={
                            busy || (decision === "rejected" && !reason.trim())
                          }
                          type="submit"
                        >
                          {decision === "approved"
                            ? t("ยืนยันอนุมัติ PR", "Confirm PR approval")
                            : t("ยืนยันปฏิเสธ PR", "Confirm PR rejection")}
                        </Button>
                        <Button
                          disabled={busy}
                          type="button"
                          variant="outline"
                          onClick={() => {
                            setDecision(null);
                            setError(null);
                            setReason("");
                          }}
                        >
                          {t("ยกเลิก", "Cancel")}
                        </Button>
                      </div>
                    </form>
                  )}
                  {error && (
                    <div role="alert" className="text-destructive">
                      {errorText(error, t)}{" "}
                      <Button type="button" variant="link" onClick={refresh}>
                        {t("อ่านข้อมูลล่าสุด", "Refresh order")}
                      </Button>
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">
                  {record.submittedBy === actorId
                    ? t(
                        "คุณเป็นผู้ส่ง PR นี้ อยู่ระหว่างรอผู้มีสิทธิ์อีกคนอนุมัติ",
                        "You submitted this PR. An independent approver must decide.",
                      )
                    : t(
                        "รอผู้มีสิทธิ์อนุมัติ PR",
                        "Awaiting a decision by an authorized approver.",
                      )}
                </p>
              ))}
          </Section>
        </Tabs.Panel>
        <Tabs.Panel value="delivery">
          {desktop && (
            <Link
              className="ff-primary od-track"
              to={
                "/fulfillment?tab=shipments&shipment=" +
                encodeURIComponent(record.id)
              }
            >
              <Truck aria-hidden="true" />
              {t("ติดตามการจัดส่ง", "Track shipment")}
            </Link>
          )}
          <Section
            title={t(
              "ระยะเวลาถึงลูกค้า (Lead time)",
              "Order-to-customer lead time",
            )}
          >
            <OrderInstructions data={data} />
            {confirmedSo && <DeliveryAddress so={confirmedSo} />}
            <dl className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              <Metric
                label={t("กำหนดถึงตามสัญญา", "Promised arrival")}
                value={dateText(data.promisedDate, t)}
              />
              <Metric
                label={t("คาดว่าจะถึงล่าสุด (ETA)", "Current ETA")}
                value={dateText(data.etaDate, t)}
              />
              <Metric
                label={t("วันที่ลูกค้ารับครบ", "Final customer receipt")}
                value={
                  summary.finalReceiptDate
                    ? dateText(summary.finalReceiptDate, t)
                    : t("รอลูกค้ารับครบ", "Awaiting full receipt")
                }
              />
              <Metric
                label={t("เลยกำหนดสัญญา", "Days past promise")}
                value={days(summary.daysLate, t)}
              />
              <Metric
                label={t("ตามสัญญา", "Planned lead time")}
                value={days(summary.plannedLeadDays, t)}
              />
              <Metric
                label={t("คาดการณ์", "Estimated lead time")}
                value={days(summary.estimatedLeadDays, t)}
              />
              <Metric
                label={t("ใช้จริงถึงรับครบ", "Actual lead time")}
                value={
                  summary.actualLeadDays === null
                    ? t("รอลูกค้ารับครบ", "Awaiting full receipt")
                    : days(summary.actualLeadDays, t)
                }
              />
              <Metric
                label={t("เวลาที่ผ่านไป", "Elapsed time")}
                value={days(summary.elapsedDays, t)}
              />
            </dl>
            <p className="text-xs text-muted-foreground">
              {t(
                "นับวันปฏิทินจากวันที่รับ Order ตามเวลาไทย ลูกค้ารับครบในวันเดียวกันเท่ากับ 0 วัน",
                "Calendar days from order receipt in Bangkok. Same-day delivery in full is 0 days.",
              )}
            </p>
          </Section>
          <Section
            title={t("รายละเอียดการจัดส่ง", "Dispatch and receipt records")}
          >
            <p className="font-semibold">
              {statusText(summary.deliveryStatus, t)}
            </p>
            {data.shipments.length === 0 && (
              <p className="text-sm text-muted-foreground">
                {t("ยังไม่มีรายการจัดส่ง", "No dispatches recorded.")}
              </p>
            )}
            {data.shipments.map((s) => {
              const line = data.lines.find((l) => l.id === s.lineId);
              return (
                <div
                  className="grid gap-2 border-t pt-3 text-sm sm:grid-cols-3"
                  key={s.id}
                >
                  <div className="min-w-0">
                    <strong className="break-all">{s.reference}</strong>
                    <p className="break-words">
                      {line?.partNumber} · {s.quantity} {line?.unit}
                    </p>
                  </div>
                  <p>
                    {t("ส่งจริง", "Dispatched")} · {dateText(s.shippedDate, t)}
                  </p>
                  <p>
                    {t("ลูกค้ารับ", "Customer receipt")} ·{" "}
                    {s.receivedDate
                      ? dateText(s.receivedDate, t)
                      : t("รอยืนยัน", "Unconfirmed")}
                  </p>
                </div>
              );
            })}
          </Section>
        </Tabs.Panel>
        <Tabs.Panel value="history">
          <Section
            title={t("บันทึกงาน", "Order notes")}
            aside={
              <span className="text-sm text-muted-foreground">
                {t("แก้ไขล่าสุดโดย", "Last updated by")} {record.updatedBy} ·{" "}
                {dateText(record.updatedAt, t, true)} · v{record.revision}
              </span>
            }
          >
            <dl className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              <Metric
                label={t("สถานะงาน", "Work stage")}
                value={statusText(summary.jobStatus, t)}
              />
              <Metric
                label={t("การส่งมอบ", "Delivery status")}
                value={statusText(summary.deliveryStatus, t)}
              />
              <Metric
                label={t("การจัดซื้อ", "Procurement")}
                value={statusText(data.prStatus, t)}
              />
              <Metric
                label={t("วันที่รับออเดอร์", "Order received")}
                value={dateText(data.orderDate, t)}
              />
            </dl>
            <OrderInstructions data={data} />
            {confirmedSo && <DeliveryAddress so={confirmedSo} />}
            {imported ? (
              <details className="ff-origin">
                <summary>
                  {t("ดูแหล่งที่มาและบันทึกเดิม", "Source and original notes")}
                </summary>
                <p>
                  {t("รหัสอ้างอิงภายใน", "Internal reference")} · {data.orderNo}
                </p>
                {data.notes && <p>{data.notes}</p>}
              </details>
            ) : (
              <p className="whitespace-pre-wrap break-words border-t pt-3">
                {data.notes || t("ยังไม่มีบันทึก", "No notes yet.")}
              </p>
            )}
          </Section>
          <Section title={t("ประวัติการเปลี่ยนแปลง", "Order history")}>
            {history.isLoading && (
              <p role="status">{t("กำลังอ่านประวัติ…", "Loading history…")}</p>
            )}
            {history.isError && (
              <p role="alert">
                {errorText(history.error, t)}{" "}
                <Button
                  type="button"
                  variant="link"
                  onClick={() => void history.refetch()}
                >
                  {t("ลองอีกครั้ง", "Retry")}
                </Button>
              </p>
            )}
            {events.map((entry) => {
              const snapshot = summarizeFulfillment(entry.data);
              const action =
                entry.action === "order_created"
                  ? t("เปิดงาน", "Order created")
                  : entry.action === "order_updated"
                    ? t("ปรับปรุงงาน", "Order updated")
                    : statusText(entry.data.prStatus, t);
              return (
                <div
                  className="grid gap-1 border-t pt-2 text-sm"
                  key={entry.revision}
                >
                  <div className="flex flex-wrap gap-x-3">
                    <strong>
                      v{entry.revision} · {action} · {entry.actor}
                    </strong>
                    <span>{dateText(entry.at, t, true)}</span>
                  </div>
                  <p>
                    {statusText(entry.data.prStatus, t)} ·{" "}
                    {statusText(snapshot.jobStatus, t)} ·{" "}
                    {statusText(snapshot.deliveryStatus, t)}
                  </p>
                  {entry.reason &&
                    (!imported || entry.action.startsWith("pr_")) && (
                      <p className="whitespace-pre-wrap break-words">
                        {entry.reason}
                      </p>
                    )}
                  <details>
                    <summary className="cursor-pointer text-primary">
                      {t("ดูรายละเอียด ณ เวลาบันทึก", "View recorded details")}
                    </summary>
                    <div className="mt-2 space-y-1 text-sm">
                      <OrderInstructions data={entry.data} />
                      <p>
                        {t("เลขอ้างอิง", "Reference")} · {entry.data.orderNo}
                      </p>
                      {entry.reason &&
                        imported &&
                        !entry.action.startsWith("pr_") && (
                          <p className="whitespace-pre-wrap break-words">
                            {entry.reason}
                          </p>
                        )}
                      {entry.data.notes && (
                        <p className="whitespace-pre-wrap break-words">
                          {entry.data.notes}
                        </p>
                      )}
                      <p>
                        PR · {entry.data.prNumber || no} · PO ·{" "}
                        {entry.data.poNumber || no}
                      </p>
                      <p>ETA · {dateText(entry.data.etaDate, t)}</p>
                      {entry.data.lines.map((line, i) => (
                        <p key={line.id} className="break-words">
                          {line.partNumber} ({line.unit}) ·{" "}
                          {t("สั่ง", "Ordered")} {line.orderedQty} · PR{" "}
                          {line.prQty ?? no} · {t("จัดสรร", "Committed")}{" "}
                          {line.allocatedQty ?? unknown} ·{" "}
                          {t("ส่ง", "Dispatched")}{" "}
                          {snapshot.lines[i].shippedQty} ·{" "}
                          {t("ลูกค้ารับ", "Customer receipt")}{" "}
                          {snapshot.lines[i].receivedQty}
                        </p>
                      ))}
                    </div>
                  </details>
                </div>
              );
            })}
            {history.hasNextPage && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={history.isFetchingNextPage}
                onClick={() => void history.fetchNextPage()}
              >
                {t("ดูประวัติก่อนหน้า", "Earlier history")}
              </Button>
            )}
          </Section>
        </Tabs.Panel>
      </Tabs.Root>
    </div>
  );
}
