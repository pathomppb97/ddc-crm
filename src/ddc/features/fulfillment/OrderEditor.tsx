import { useState, type FormEvent, type Ref } from "react";
import { useGetList } from "ra-core";
import { useDesktop } from "@/ddc/desktop/useDesktop";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { SourceOrderDraft } from "../DashboardHistory";
import {
  bangkokToday,
  hasSubmittedPr,
  isImportedOrder,
  parseFulfillmentOrder,
  validatePrTransition,
  type FulfillmentLine,
  type FulfillmentOrder,
  type FulfillmentShipment,
  type PrStatus,
} from "@/ddc/domain/fulfillment";
import {
  type FulfillmentRecord,
  fulfillmentRequest,
  RegisterError,
} from "./client";
import {
  Field,
  Section,
  errorText,
  selectStyle,
  statusText,
  useText,
} from "./presentation";
import "./order-editor.css";

type CustomerOrder = NonNullable<FulfillmentOrder["customerOrder"]>;

const newLine = (): FulfillmentLine => ({
  id: crypto.randomUUID(),
  partNumber: "",
  unit: "",
  orderedQty: 0,
  prQty: null,
  allocatedQty: null,
  onHandQty: null,
  stockAsOf: null,
});
const newOrder = (): FulfillmentOrder => ({
  orderNo: "",
  companyId: "",
  orderDate: "",
  promisedDate: null,
  etaDate: null,
  stage: "open",
  notes: "",
  prNumber: "",
  poNumber: "",
  prStatus: "unassessed",
  lines: [newLine()],
  shipments: [],
});
const prStates: PrStatus[] = [
  "unassessed",
  "not_required",
  "draft",
  "submitted",
  "approved",
  "rejected",
  "ordered",
  "received",
];
const numberOrNull = (value: string) => (value === "" ? null : Number(value));
const columns = "ff-editor-grid";

export type OrderFocusSection =
  "stock" | "procurement" | "delivery" | "receipt" | "promise" | "stage";

export function OrderEditor({
  initial,
  focusSection,
  cancelRef,
  source,
  companyId,
  companyName,
  onSaved,
  onClose,
  reload,
}: {
  initial?: FulfillmentRecord;
  focusSection?: OrderFocusSection;
  cancelRef?: Ref<HTMLButtonElement>;
  source?: SourceOrderDraft;
  companyId?: string;
  companyName?: string;
  onSaved: (record: FulfillmentRecord) => void;
  onClose: () => void;
  reload: () => void;
}) {
  const t = useText();
  const [draft, setDraft] = useState<FulfillmentOrder>(() => {
    if (initial) return structuredClone(initial.data);
    const empty = { ...newOrder(), companyId: companyId ?? "" };
    if (!source) return empty;
    return {
      ...empty,
      orderNo: source.orderNo,
      customerOrder: { salesOrderNo: source.orderNo },
      companyId: source.companyId,
      lines: source.lines.map((line) => ({ ...newLine(), ...line })),
      notes: `Open SO export ${source.asOf} · open_so_agri_unified_clean.csv · rows ${source.sourceRows.join(", ")}`,
    };
  });
  const [recordId] = useState(() => initial?.id ?? crypto.randomUUID());
  const [search, setSearch] = useState("");
  const [selectedCustomerLabel, setSelectedCustomerLabel] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [split, setSplit] = useState<{ id: string; qty: string } | null>(null);
  const [changed, setChanged] = useState(false);
  const companyResults = useGetList("companies", {
    pagination: { page: 1, perPage: 200 },
    sort: { field: "name", order: "ASC" },
    filter: search.trim() ? { q: search.trim() } : {},
  });
  const products = useGetList("products", {
    pagination: { page: 1, perPage: 2000 },
    sort: { field: "part_number", order: "ASC" },
  });
  const directory = useGetList("sales", {
    pagination: { page: 1, perPage: 10000 },
    sort: { field: "username", order: "ASC" },
  });
  const basisLocked = initial && hasSubmittedPr(initial.data.prStatus);
  const imported = !!initial && isImportedOrder(initial.data.orderNo);
  const desktop = useDesktop();
  const receiptIndex =
    focusSection === "receipt"
      ? initial?.data.shipments.findIndex((s) => !s.receivedDate)
      : -1;
  const stockIndex =
    focusSection === "stock"
      ? Math.max(
          0,
          initial?.data.lines.findIndex((line) => line.allocatedQty === null) ??
            0,
        )
      : -1;
  const set = <K extends keyof FulfillmentOrder>(
    key: K,
    value: FulfillmentOrder[K],
  ) => {
    setChanged(true);
    setDraft((prev) => ({ ...prev, [key]: value }));
  };
  const customerField = (key: keyof CustomerOrder, value: string) => {
    const next = { ...draft.customerOrder, [key]: value };
    if (!value) delete next[key];
    set("customerOrder", next);
  };
  const lineField = (id: string, patch: Partial<FulfillmentLine>) =>
    set(
      "lines",
      draft.lines.map((line) =>
        line.id === id ? { ...line, ...patch } : line,
      ),
    );
  const shipmentField = (id: string, patch: Partial<FulfillmentShipment>) =>
    set(
      "shipments",
      draft.shipments.map((row) =>
        row.id === id ? { ...row, ...patch } : row,
      ),
    );
  const currentPr = initial?.data.prStatus;
  const allowedPr = prStates.filter(
    (status) =>
      status === currentPr ||
      (currentPr
        ? status !== "approved" &&
          status !== "rejected" &&
          validatePrTransition(currentPr, status)
        : !hasSubmittedPr(status)),
  );
  const today = bangkokToday();
  function leave(action: () => void) {
    if (
      !changed ||
      window.confirm(
        t("ยกเลิกการแก้ไขที่ยังไม่ได้บันทึก?", "Discard unsaved changes?"),
      )
    )
      action();
  }
  async function save(event: FormEvent) {
    event.preventDefault();
    if (saving) return;
    setError(null);
    setSaving(true);
    try {
      const data = parseFulfillmentOrder(draft);
      const result = await fulfillmentRequest<{ record: FulfillmentRecord }>(
        initial ? `/${recordId}` : "",
        {
          method: initial ? "PUT" : "POST",
          body: initial
            ? { expectedRevision: initial.revision, data }
            : { id: recordId, data },
        },
      );
      onSaved(result.record);
    } catch (e) {
      setError(e instanceof Error ? e : new Error(String(e)));
    } finally {
      setSaving(false);
    }
  }
  const names = companyResults.data ?? [];
  const selectedLabel =
    selectedCustomerLabel || companyName || `#${draft.companyId}`;
  return (
    <form
      onSubmit={save}
      className="ff-editor space-y-4"
      aria-label={t("แบบฟอร์มงาน", "Order form")}
    >
      <fieldset disabled={saving} className="min-w-0 space-y-4">
        <div className="ff-editor-heading">
          <div>
            <h1 className="text-2xl font-semibold">
              {initial
                ? t("แก้ไขงาน", "Edit order")
                : t("เปิดงานใหม่", "New order")}
            </h1>
            {draft.companyId && (
              <p>
                {names.find((c) => String(c.id) === draft.companyId)?.name ??
                  selectedLabel}
              </p>
            )}
          </div>
          {!desktop && (
            <Button
              ref={cancelRef}
              type="button"
              variant="outline"
              className="ff-outline"
              onClick={() => leave(onClose)}
            >
              {t("ยกเลิก", "Cancel")}
            </Button>
          )}
        </div>
        <Section title={t("ลูกค้าและคำสั่งซื้อ", "Customer and order")}>
          {source && (
            <p className="mb-3 rounded-md bg-muted p-3 text-sm">
              {t(
                "คัดลอกเลขที่ SO ลูกค้า พาร์ท และจำนวนสั่งจากรายงาน ณ " +
                  source.asOf +
                  " กรุณาตรวจว่างานยังเปิดอยู่และยืนยันวันที่รับ Order ก่อนบันทึก กำหนดส่งตามไฟล์ดูได้ใน Dashboard",
                "Order number, customer, parts and ordered quantities come from the " +
                  source.asOf +
                  " export. Confirm the order remains open and enter the actual order receipt date before saving. The original scheduled dispatch is in the dashboard.",
              )}
            </p>
          )}
          <div className={columns}>
            <Field label={t("ค้นชื่อลูกค้าใน CRM", "Search CRM customers")}>
              <Input
                type="search"
                disabled={basisLocked || !!draft.quotation}
                placeholder={t(
                  "พิมพ์ชื่อเพื่อกรองรายชื่อลูกค้า",
                  "Filter customer names",
                )}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </Field>
            <Field label={t("ลูกค้า *", "Customer *")}>
              <select
                required
                disabled={basisLocked || !!draft.quotation}
                className={selectStyle}
                value={draft.companyId}
                onChange={(e) => {
                  setSelectedCustomerLabel(
                    e.target.selectedOptions[0]?.text ?? "",
                  );
                  set("companyId", e.target.value);
                }}
              >
                <option value="">{t("เลือกลูกค้า", "Select customer")}</option>
                {draft.companyId &&
                  !names.some((c) => String(c.id) === draft.companyId) && (
                    <option value={draft.companyId}>{selectedLabel}</option>
                  )}
                {names.map((c) => (
                  <option key={c.id} value={String(c.id)}>
                    {String(c.name)} · #{c.id}
                  </option>
                ))}
              </select>
            </Field>
            <Field label={t("ผู้ติดต่อของลูกค้า", "Customer contact")}>
              <Input
                name="customerOrder.contact"
                maxLength={160}
                value={draft.customerOrder?.contact ?? ""}
                onChange={(e) => customerField("contact", e.target.value)}
              />
            </Field>
          </div>
          {companyResults.isError && (
            <p role="alert">
              {t("โหลดรายชื่อลูกค้าไม่สำเร็จ", "Customer lookup failed")}{" "}
              <Button
                variant="link"
                type="button"
                onClick={() => void companyResults.refetch()}
              >
                {t("ลองอีกครั้ง", "Retry")}
              </Button>
            </p>
          )}
          <div className={columns}>
            <Field
              label={t(
                "เลขที่ใบสั่งซื้อของลูกค้า (PO)",
                "Customer purchase order (PO)",
              )}
            >
              <Input
                name="customerOrder.customerPoNumber"
                maxLength={160}
                value={draft.customerOrder?.customerPoNumber ?? ""}
                onChange={(e) =>
                  customerField("customerPoNumber", e.target.value)
                }
              />
            </Field>
            <Field label={t("เลขที่ใบสั่งขาย (SO)", "Sales order (SO)")}>
              <Input
                name="customerOrder.salesOrderNo"
                maxLength={160}
                value={draft.customerOrder?.salesOrderNo ?? ""}
                onChange={(e) => customerField("salesOrderNo", e.target.value)}
              />
            </Field>
            {!imported && (
              <Field label={t("เลขที่ Order *", "Order number *")}>
                <Input
                  required
                  maxLength={160}
                  disabled={basisLocked || !!draft.quotation}
                  placeholder={t("เลขอ้างอิงงานใน CRM", "CRM order reference")}
                  value={draft.orderNo}
                  onChange={(e) => set("orderNo", e.target.value)}
                />
              </Field>
            )}
          </div>
          <div className="ff-editor-grid ff-editor-request">
            <Field label={t("ความต้องการของลูกค้า", "Customer requirements")}>
              <Textarea
                name="customerOrder.requirements"
                maxLength={1200}
                placeholder={t(
                  "รุ่น สเปก และเงื่อนไขที่ลูกค้าระบุ",
                  "Requested models, specifications and conditions",
                )}
                value={draft.customerOrder?.requirements ?? ""}
                onChange={(e) => customerField("requirements", e.target.value)}
              />
            </Field>
            <Field
              label={t("กำหนดส่งที่ลูกค้าขอ", "Customer delivery request")}
            >
              <Textarea
                name="customerOrder.deliveryRequest"
                maxLength={240}
                placeholder={t(
                  "วันที่หรือช่วงเวลาที่ขอ วิธีรับ และจุดส่ง",
                  "Requested date or window, pickup and destination",
                )}
                value={draft.customerOrder?.deliveryRequest ?? ""}
                onChange={(e) =>
                  customerField("deliveryRequest", e.target.value)
                }
              />
            </Field>
            <Field label={t("สิ่งที่ต้องติดตาม", "Next action")}>
              <Textarea
                name="customerOrder.nextStep"
                maxLength={800}
                placeholder={t(
                  "สิ่งที่รอยืนยันและผู้รับผิดชอบ",
                  "Pending confirmation and who will follow up",
                )}
                value={draft.customerOrder?.nextStep ?? ""}
                onChange={(e) => customerField("nextStep", e.target.value)}
              />
            </Field>
          </div>
          <div className="ff-editor-grid ff-editor-dates">
            <Field label={t("วันที่รับ Order *", "Order received date *")}>
              <Input
                required
                type="date"
                max={today}
                value={draft.orderDate}
                onChange={(e) => set("orderDate", e.target.value)}
              />
            </Field>
            <Field
              label={t("กำหนดถึงลูกค้าตามสัญญา", "Promised customer delivery")}
            >
              <Input
                type="date"
                min={draft.orderDate}
                autoFocus={focusSection === "promise"}
                value={draft.promisedDate ?? ""}
                onChange={(e) => set("promisedDate", e.target.value || null)}
              />
            </Field>
            <Field
              label={t(
                "คาดว่าจะถึงลูกค้าล่าสุด (ETA)",
                "Current arrival estimate (ETA)",
              )}
            >
              <Input
                type="date"
                min={draft.orderDate}
                value={draft.etaDate ?? ""}
                onChange={(e) => set("etaDate", e.target.value || null)}
              />
            </Field>
            <Field label={t("สถานะการทำงาน", "Work stage")}>
              <select
                className={selectStyle}
                autoFocus={focusSection === "stage"}
                value={draft.stage}
                onChange={(e) =>
                  set("stage", e.target.value as FulfillmentOrder["stage"])
                }
              >
                {(["open", "in_progress", "on_hold"] as const).map((s) => (
                  <option key={s} value={s}>
                    {statusText(s, t)}
                  </option>
                ))}
              </select>
            </Field>
          </div>
          <p className="text-sm text-muted-foreground">
            {t(
              "กรอกวันถึงตามสัญญาเมื่อยืนยันกับลูกค้าแล้ว และระบุ ETA เมื่อมีประมาณการล่าสุด",
              "Enter the promised arrival date once agreed with the customer. Use ETA for the latest estimate.",
            )}
          </p>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={!!draft.review}
              disabled={!!initial?.data.review}
              onChange={(e) =>
                set(
                  "review",
                  e.target.checked
                    ? { owner: "", date: "", reason: "", releaseBy: "" }
                    : undefined,
                )
              }
            />
            {t("นัดทบทวนการส่งมอบ / พักงาน", "Delivery or hold review")}
          </label>
          {draft.review && (
            <div className={columns}>
              <Field label={t("ผู้ติดตาม", "Follow-up owner")}>
                <select
                  className={selectStyle}
                  required
                  value={draft.review.owner}
                  onChange={(e) =>
                    set("review", { ...draft.review!, owner: e.target.value })
                  }
                >
                  <option value="">—</option>
                  {directory.data
                    ?.filter((s) => !s.disabled && s.username)
                    .map((s) => (
                      <option key={s.id} value={s.username}>
                        {s.username} · {s.first_name}
                      </option>
                    ))}
                </select>
              </Field>
              <Field label={t("วันทบทวน", "Review date")}>
                <Input
                  type="date"
                  required
                  value={draft.review.date}
                  onChange={(e) =>
                    set("review", { ...draft.review!, date: e.target.value })
                  }
                />
              </Field>
              <Field
                label={t("เหตุผล / เงื่อนไขพัก", "Reason / hold condition")}
              >
                <Input
                  required={draft.stage === "on_hold"}
                  value={draft.review.reason}
                  onChange={(e) =>
                    set("review", { ...draft.review!, reason: e.target.value })
                  }
                />
              </Field>
              <Field label={t("ผู้ปลดเงื่อนไข", "Release authority")}>
                <Input
                  required={draft.stage === "on_hold"}
                  value={draft.review.releaseBy}
                  onChange={(e) =>
                    set("review", {
                      ...draft.review!,
                      releaseBy: e.target.value,
                    })
                  }
                />
              </Field>
            </div>
          )}
          {imported ? (
            <details className="ff-editor-source">
              <summary>{t("ข้อมูลอ้างอิงเดิม", "Original references")}</summary>
              <p>
                {t("รหัสนำเข้าภายใน", "Internal import reference")}{" "}
                <strong>{draft.orderNo}</strong>
              </p>
              {draft.notes && <p>{draft.notes}</p>}
            </details>
          ) : (
            <Field
              label={t(
                "บันทึกความคืบหน้า / สาเหตุที่พักงาน",
                "Progress notes / hold reason",
              )}
            >
              <Textarea
                maxLength={4000}
                value={draft.notes}
                onChange={(e) => set("notes", e.target.value)}
              />
            </Field>
          )}
        </Section>
        <Section
          title={t("รายการสั่งซื้อและสต็อก", "Order lines and stock")}
          aside={
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={basisLocked || !!draft.quotation}
              onClick={() => set("lines", [...draft.lines, newLine()])}
            >
              <Plus />
              {t("เพิ่มพาร์ท", "Add line")}
            </Button>
          }
        >
          <p className="text-sm text-muted-foreground">
            {t(
              "กรอกตามผลตรวจคลัง ณ วันที่ระบุ ยอดจัดสรรเป็นยอดสะสมที่กันให้งานนี้ รวมจำนวนที่ส่งแล้ว เว้นว่างเมื่อยังไม่ทราบ",
              "Enter dated warehouse observations. Committed stock includes quantities already dispatched for this order. Leave unknown quantities blank.",
            )}
          </p>
          <datalist id="fulfillment-parts">
            {products.data
              ?.filter((p) => p.part_number)
              .map((p) => (
                <option key={p.id} value={String(p.part_number)}>
                  {String(p.name ?? "")}
                </option>
              ))}
          </datalist>
          {draft.lines.map((line, index) => (
            <fieldset className="min-w-0 rounded-md border p-3" key={line.id}>
              <legend className="px-1 text-sm font-semibold">
                {t("รายการ", "Line")} {index + 1}
              </legend>
              <div className={columns}>
                <Field label={t("รหัสสินค้า D365 *", "D365 item number *")}>
                  <Input
                    required
                    list="fulfillment-parts"
                    disabled={basisLocked || !!draft.quotation}
                    value={line.partNumber}
                    onChange={(e) =>
                      lineField(line.id, { partNumber: e.target.value })
                    }
                  />
                </Field>
                <Field label={t("จำนวนสั่ง *", "Ordered quantity *")}>
                  <Input
                    type="number"
                    min="0"
                    step="any"
                    required
                    disabled={basisLocked || !!draft.quotation}
                    value={line.orderedQty || ""}
                    onChange={(e) =>
                      lineField(line.id, { orderedQty: Number(e.target.value) })
                    }
                  />
                </Field>
                <Field label={t("หน่วย *", "Unit *")}>
                  <Input
                    required
                    disabled={basisLocked || !!draft.quotation}
                    value={line.unit}
                    onChange={(e) =>
                      lineField(line.id, { unit: e.target.value })
                    }
                  />
                </Field>
                <Field label={t("จำนวนขอซื้อใน PR", "PR requested quantity")}>
                  <Input
                    type="number"
                    min="0"
                    step="0.001"
                    max={line.orderedQty || undefined}
                    disabled={basisLocked}
                    value={line.prQty ?? ""}
                    onChange={(e) =>
                      lineField(line.id, {
                        prQty: numberOrNull(e.target.value),
                      })
                    }
                  />
                </Field>
                <Field
                  label={t("จัดสรรสะสมให้งานนี้", "Committed to this order")}
                >
                  <Input
                    autoFocus={index === stockIndex}
                    type="number"
                    min="0"
                    step="any"
                    value={line.allocatedQty ?? ""}
                    onChange={(e) =>
                      lineField(line.id, {
                        allocatedQty: numberOrNull(e.target.value),
                      })
                    }
                  />
                </Field>
                <Field
                  label={t("คลัง / ตำแหน่งเก็บ", "Warehouse / stock location")}
                >
                  <Input
                    maxLength={160}
                    value={line.stockLocation ?? ""}
                    onChange={(e) =>
                      lineField(line.id, {
                        stockLocation: e.target.value || null,
                      })
                    }
                  />
                </Field>
                <Field label={t("วันที่ตรวจสต็อก", "Stock observation date")}>
                  <Input
                    type="date"
                    max={today}
                    required={
                      line.allocatedQty !== null || line.onHandQty !== null
                    }
                    value={line.stockAsOf ?? ""}
                    onChange={(e) =>
                      lineField(line.id, { stockAsOf: e.target.value || null })
                    }
                  />
                </Field>
              </div>
              {draft.lines.length > 1 &&
                !basisLocked &&
                !draft.quotation &&
                !draft.shipments.some((s) => s.lineId === line.id) && (
                  <Button
                    className="mt-2"
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() =>
                      set(
                        "lines",
                        draft.lines.filter((l) => l.id !== line.id),
                      )
                    }
                  >
                    <Trash2 />
                    {t("ลบรายการนี้", "Remove line")}
                  </Button>
                )}
            </fieldset>
          ))}
        </Section>
        <Section
          title={t(
            "ใบขอซื้อและใบสั่งซื้อที่ออกให้ผู้ขาย",
            "Purchase requisition and supplier PO",
          )}
        >
          <div className={columns}>
            <Field label={t("สถานะ PR", "PR status")}>
              <select
                autoFocus={focusSection === "procurement"}
                className={selectStyle}
                value={draft.prStatus}
                onChange={(e) => set("prStatus", e.target.value as PrStatus)}
              >
                {allowedPr.map((s) => (
                  <option key={s} value={s}>
                    {statusText(s, t)}
                  </option>
                ))}
              </select>
            </Field>
            <Field label={t("เลขที่ PR", "PR number")}>
              <Input
                disabled={basisLocked}
                required={hasSubmittedPr(draft.prStatus)}
                value={draft.prNumber}
                onChange={(e) => set("prNumber", e.target.value)}
              />
            </Field>
            <Field label={t("เลขที่ PO", "PO number")}>
              <Input
                placeholder={t(
                  "เลขที่ PO ที่ออกให้ผู้ขาย",
                  "PO issued to the supplier",
                )}
                disabled={
                  !!initial &&
                  ["ordered", "received"].includes(initial.data.prStatus)
                }
                required={["ordered", "received"].includes(draft.prStatus)}
                value={draft.poNumber}
                onChange={(e) => set("poNumber", e.target.value)}
              />
            </Field>
          </div>
          <p className="text-sm text-muted-foreground">
            {t(
              "ระบุจำนวนขอซื้อเฉพาะพาร์ทที่ต้องการในแต่ละบรรทัด บันทึกร่างก่อนส่ง PR ให้ผู้มีสิทธิ์อีกคนอนุมัติ",
              "Enter a requested quantity on each part you need to purchase. Save a draft before submitting the PR to an independent approver.",
            )}
          </p>
        </Section>
        <Section
          title={t(
            "การจัดส่งและลูกค้ารับของ",
            "Dispatch and customer receipts",
          )}
          aside={
            <Button
              variant="outline"
              size="sm"
              type="button"
              autoFocus={focusSection === "delivery"}
              onClick={() =>
                set("shipments", [
                  ...draft.shipments,
                  {
                    id: crypto.randomUUID(),
                    lineId: draft.lines[0].id,
                    reference: "",
                    quantity: 0,
                    shippedDate: "",
                    receivedDate: null,
                  },
                ])
              }
            >
              <Plus />
              {t("เพิ่มเที่ยวส่ง", "Add dispatch")}
            </Button>
          }
        >
          {!draft.shipments.length && (
            <p className="text-sm text-muted-foreground">
              {t("ยังไม่มีรายการจัดส่ง", "No dispatches recorded.")}
            </p>
          )}
          {draft.shipments.map((row, index) => (
            <fieldset key={row.id} className="min-w-0 rounded-md border p-3">
              <legend className="px-1 text-sm font-semibold">
                {t("รายการจัดส่ง", "Dispatch line")} {index + 1}
              </legend>
              <div className={columns}>
                <Field label={t("พาร์ทที่จัดส่ง", "Order line")}>
                  <select
                    className={selectStyle}
                    value={row.lineId}
                    onChange={(e) =>
                      shipmentField(row.id, { lineId: e.target.value })
                    }
                  >
                    {draft.lines.map((l, i) => (
                      <option value={l.id} key={l.id}>
                        {i + 1} · {l.partNumber}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field
                  label={t(
                    "เลขใบส่งของ / Tracking *",
                    "Dispatch reference / tracking *",
                  )}
                >
                  <Input
                    required
                    value={row.reference}
                    onChange={(e) =>
                      shipmentField(row.id, { reference: e.target.value })
                    }
                  />
                </Field>
                <Field label={t("จำนวนที่ส่ง *", "Dispatched quantity *")}>
                  <Input
                    required
                    type="number"
                    step="any"
                    min="0"
                    value={row.quantity || ""}
                    onChange={(e) =>
                      shipmentField(row.id, {
                        quantity: Number(e.target.value),
                      })
                    }
                  />
                </Field>
                <Field label={t("วันที่ส่งจริง *", "Actual dispatch date *")}>
                  <Input
                    required
                    type="date"
                    min={draft.orderDate}
                    max={today}
                    value={row.shippedDate}
                    onChange={(e) =>
                      shipmentField(row.id, { shippedDate: e.target.value })
                    }
                  />
                </Field>
                <Field
                  label={t("วันที่ลูกค้ารับจริง", "Confirmed customer receipt")}
                >
                  <Input
                    type="date"
                    min={row.shippedDate}
                    max={today}
                    autoFocus={index === receiptIndex}
                    value={row.receivedDate ?? ""}
                    onChange={(e) =>
                      shipmentField(row.id, {
                        receivedDate: e.target.value || null,
                      })
                    }
                  />
                </Field>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                {!row.receivedDate && row.quantity > 0 && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setSplit({ id: row.id, qty: "" })}
                  >
                    {t("แยกจำนวนรับบางส่วน", "Split for partial receipt")}
                  </Button>
                )}
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() =>
                    set(
                      "shipments",
                      draft.shipments.filter((s) => s.id !== row.id),
                    )
                  }
                >
                  <Trash2 />
                  {t("ลบรายการส่ง", "Remove dispatch line")}
                </Button>
              </div>
              {split?.id === row.id && (
                <div className="mt-3 space-y-2">
                  <Field
                    label={t(
                      "จำนวนที่จะแยกไปบันทึกรับจริง",
                      "Quantity to split for receipt",
                    )}
                  >
                    <Input
                      type="number"
                      step="any"
                      min="0"
                      value={split.qty}
                      onChange={(e) =>
                        setSplit({ ...split, qty: e.target.value })
                      }
                    />
                  </Field>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={
                      !(
                        Number(split.qty) > 0 &&
                        Number(split.qty) < row.quantity
                      )
                    }
                    onClick={() => {
                      const qty = Number(split.qty);
                      const next = [...draft.shipments];
                      next.splice(
                        index,
                        1,
                        {
                          ...row,
                          quantity: Number((row.quantity - qty).toFixed(6)),
                        },
                        { ...row, id: crypto.randomUUID(), quantity: qty },
                      );
                      set("shipments", next);
                      setSplit(null);
                    }}
                  >
                    {t(
                      "แยกรายการ แล้วระบุวันที่รับในแถวใหม่",
                      "Split and enter receipt date on the new line",
                    )}
                  </Button>
                </div>
              )}
            </fieldset>
          ))}
        </Section>
        <div className={desktop ? "od-save-bar" : undefined}>
          {error && (
            <div className="space-y-2 text-sm text-destructive" role="alert">
              {errorText(error, t)}
              {error instanceof RegisterError &&
                error.status === 409 &&
                initial && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => leave(reload)}
                  >
                    {t("เปิดข้อมูลล่าสุด", "Open latest revision")}
                  </Button>
                )}
            </div>
          )}
          {desktop && (
            <Button
              ref={cancelRef}
              type="button"
              variant="outline"
              className="ff-outline"
              onClick={() => leave(onClose)}
            >
              {t("ยกเลิก", "Cancel")}
            </Button>
          )}
          <Button type="submit" className="ff-primary">
            {saving
              ? t("กำลังบันทึก…", "Saving…")
              : t("บันทึกงาน", "Save order")}
          </Button>
        </div>
      </fieldset>
    </form>
  );
}
