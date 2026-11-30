import { useEffect, useMemo, useRef } from "react";
import { useGetList, useGetOne, useRecordContext } from "ra-core";
import { useFormContext, useWatch } from "react-hook-form";
import {
  AlertTriangle,
  CheckCircle2,
  FileText,
  Info,
  RefreshCw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { lineTotal } from "../domain/quotationWorkflow";
import { formatMoney, useDdcLocale } from "../ui/labels";

interface ProductRecord {
  id: number | string;
  part_number?: string;
  name?: string;
  name_en?: string;
  uom?: string;
  custom_fields?: {
    agriculture_master?: {
      PackingSize?: string | number;
      Weighted_ASP_2026_ExVAT?: string | number;
    };
  };
}

interface RfqItemRecord {
  id: number | string;
  rfq_id?: number | string;
  line_no?: number;
  product_id?: number | string | null;
  customer_part_number?: string | null;
  description?: string | null;
  quantity?: number | null;
  uom?: string | null;
  target_price?: number | null;
  currency?: string | null;
  requested_specification?: string | null;
  requested_delivery_date?: string | null;
  drawing_no?: string | null;
  drawing_revision?: string | null;
}

const isBlank = (value: unknown) =>
  value === null || value === undefined || String(value).trim() === "";

const productDescription = (product: ProductRecord) =>
  [product.part_number, product.name].filter(Boolean).join(" ").trim();

/**
 * Safeguards customer quotation line creation & editing:
 * - Auto-assigns sequential line_no & warns on duplicates
 * - Syncs product, description, quantity, and unit from linked RFQ item or product
 * - Alerts immediately if selected Product disagrees with the linked RFQ item
 * - Surfaces RFQ technical specs/drawings/target price so customer requirements are never missed
 * - Computes live line total and updated quotation total before saving
 */
export const QuotationItemFormAssistant = () => {
  const locale = useDdcLocale();
  const record = useRecordContext();
  const form = useFormContext();
  const isEdit = record?.id != null;

  const quotationId = useWatch({ name: "quotation_id" });
  const lineNo = useWatch({ name: "line_no" });
  const productId = useWatch({ name: "product_id" });
  const rfqItemId = useWatch({ name: "rfq_item_id" });
  const description = useWatch({ name: "description" });
  const quantity = useWatch({ name: "quantity" });
  const uom = useWatch({ name: "uom" });
  const unitPrice = useWatch({ name: "unit_price" });
  const discountPercent = useWatch({ name: "discount_percent" });
  const notes = useWatch({ name: "notes" });

  const { data: quotation } = useGetOne(
    "quotations",
    { id: quotationId },
    { enabled: !isBlank(quotationId) },
  );
  const { data: customer } = useGetOne(
    "companies",
    { id: quotation?.company_id },
    { enabled: !isBlank(quotation?.company_id) },
  );
  const { data: siblingLines = [] } = useGetList(
    "quotation_items",
    {
      filter: { quotation_id: quotationId },
      pagination: { page: 1, perPage: 500 },
      sort: { field: "line_no", order: "ASC" },
    },
    { enabled: !isBlank(quotationId) },
  );
  const { data: product } = useGetOne<ProductRecord>(
    "products",
    { id: productId },
    { enabled: !isBlank(productId) },
  );
  const { data: rfqItem } = useGetOne<RfqItemRecord>(
    "rfq_items",
    { id: rfqItemId },
    { enabled: !isBlank(rfqItemId) },
  );
  const { data: rfqProduct } = useGetOne<ProductRecord>(
    "products",
    { id: rfqItem?.product_id ?? "" },
    {
      enabled:
        !isBlank(rfqItem?.product_id) &&
        String(rfqItem?.product_id) !== String(productId ?? ""),
    },
  );

  // Track auto-filled values so manual user edits are never overwritten
  const lastAutoDescRef = useRef<string | null>(null);
  const lastAutoUomRef = useRef<string | null>(null);
  const lastRfqItemIdRef = useRef<string | null>(
    isEdit && !isBlank(record?.rfq_item_id) ? String(record.rfq_item_id) : null,
  );
  const lastProductIdRef = useRef<string | null>(
    isEdit && !isBlank(record?.product_id) ? String(record.product_id) : null,
  );

  // 1. Auto-assign sequential line_no on Create
  useEffect(() => {
    if (isEdit || isBlank(quotationId) || !isBlank(lineNo)) return;
    const maxLine = siblingLines.reduce(
      (max, row) => Math.max(max, Number(row.line_no) || 0),
      0,
    );
    form.setValue("line_no", maxLine + 1, { shouldDirty: false });
  }, [isEdit, quotationId, lineNo, siblingLines, form]);

  // 2. Auto-sync from linked RFQ item when user selects an RFQ item
  useEffect(() => {
    if (isBlank(rfqItemId) || !rfqItem) return;
    const key = String(rfqItem.id);
    if (lastRfqItemIdRef.current === key) return;
    lastRfqItemIdRef.current = key;

    if (!isBlank(rfqItem.product_id) && isBlank(form.getValues("product_id"))) {
      form.setValue("product_id", rfqItem.product_id, { shouldDirty: true });
      lastProductIdRef.current = String(rfqItem.product_id);
    }
    const curDesc = form.getValues("description");
    if (
      !isBlank(rfqItem.description) &&
      (isBlank(curDesc) || curDesc === lastAutoDescRef.current)
    ) {
      form.setValue("description", rfqItem.description, { shouldDirty: true });
      lastAutoDescRef.current = String(rfqItem.description);
    }
    if (rfqItem.quantity != null && isBlank(form.getValues("quantity"))) {
      form.setValue("quantity", rfqItem.quantity, { shouldDirty: true });
    }
    const curUom = form.getValues("uom");
    if (
      !isBlank(rfqItem.uom) &&
      (isBlank(curUom) || curUom === lastAutoUomRef.current || curUom === "pcs")
    ) {
      form.setValue("uom", rfqItem.uom, { shouldDirty: true });
      lastAutoUomRef.current = String(rfqItem.uom);
    }
  }, [rfqItemId, rfqItem, form]);

  // 3. Auto-fill description & uom from selected Product (non-destructive)
  useEffect(() => {
    if (isBlank(productId) || !product) return;
    const key = String(product.id);
    if (lastProductIdRef.current === key) return;
    lastProductIdRef.current = key;

    const suggestedDesc = productDescription(product);
    const curDesc = form.getValues("description");
    if (
      suggestedDesc &&
      (isBlank(curDesc) || curDesc === lastAutoDescRef.current)
    ) {
      form.setValue("description", suggestedDesc, { shouldDirty: true });
      lastAutoDescRef.current = suggestedDesc;
    }

    const suggestedUom = product.uom || "pcs";
    const curUom = form.getValues("uom");
    if (
      isBlank(curUom) ||
      curUom === lastAutoUomRef.current ||
      curUom === "pcs"
    ) {
      form.setValue("uom", suggestedUom, { shouldDirty: true });
      lastAutoUomRef.current = suggestedUom;
    }
  }, [productId, product, form]);

  const otherLines = useMemo(
    () =>
      siblingLines.filter(
        (row) => !isEdit || String(row.id) !== String(record?.id),
      ),
    [siblingLines, isEdit, record?.id],
  );

  const duplicateLineNo = useMemo(() => {
    const num = Number(lineNo);
    if (!Number.isFinite(num) || num <= 0) return false;
    return otherLines.some((row) => Number(row.line_no) === num);
  }, [otherLines, lineNo]);

  const duplicateRfqItem = useMemo(() => {
    if (isBlank(rfqItemId)) return false;
    return otherLines.some(
      (row) =>
        row.rfq_item_id != null &&
        String(row.rfq_item_id) === String(rfqItemId),
    );
  }, [otherLines, rfqItemId]);

  const productRfqMismatch =
    !isBlank(rfqItem?.product_id) &&
    !isBlank(productId) &&
    String(rfqItem?.product_id) !== String(productId);

  const syncFromRfqItem = () => {
    if (!rfqItem) return;
    if (!isBlank(rfqItem.product_id)) {
      form.setValue("product_id", rfqItem.product_id, { shouldDirty: true });
      lastProductIdRef.current = String(rfqItem.product_id);
    }
    if (!isBlank(rfqItem.description)) {
      form.setValue("description", rfqItem.description, { shouldDirty: true });
      lastAutoDescRef.current = String(rfqItem.description);
    }
    if (rfqItem.quantity != null) {
      form.setValue("quantity", rfqItem.quantity, { shouldDirty: true });
    }
    if (!isBlank(rfqItem.uom)) {
      form.setValue("uom", rfqItem.uom, { shouldDirty: true });
      lastAutoUomRef.current = String(rfqItem.uom);
    }
  };

  const appendSpecToNotes = () => {
    if (!rfqItem?.requested_specification) return;
    const specLine = `ข้อกำหนดลูกค้า (RFQ): ${rfqItem.requested_specification}`;
    const existing = String(notes ?? "").trim();
    if (existing.includes(rfqItem.requested_specification)) return;
    form.setValue("notes", existing ? `${existing}\n${specLine}` : specLine, {
      shouldDirty: true,
    });
  };

  const currency = String(quotation?.currency || "THB");
  const qtyNum = Number(quantity);
  const priceNum = Number(unitPrice);
  const discNum = Number(discountPercent ?? 0);
  const canCompute =
    !isBlank(quantity) &&
    !isBlank(unitPrice) &&
    Number.isFinite(qtyNum) &&
    Number.isFinite(priceNum) &&
    qtyNum > 0 &&
    priceNum >= 0 &&
    Number.isFinite(discNum) &&
    discNum >= 0 &&
    discNum <= 100;

  const grossAmount = canCompute ? qtyNum * priceNum : null;
  const computedLineTotal = canCompute
    ? lineTotal({
        quantity: qtyNum,
        unit_price: priceNum,
        discount_percent: discNum,
      })
    : null;
  const existingOtherTotal = otherLines.reduce(
    (sum, row) => sum + Number(row.line_total ?? 0),
    0,
  );
  const projectedQuotationTotal =
    computedLineTotal != null ? existingOtherTotal + computedLineTotal : null;

  const refAspRaw =
    product?.custom_fields?.agriculture_master?.Weighted_ASP_2026_ExVAT;
  const refAspNum =
    refAspRaw != null && String(refAspRaw).trim() !== ""
      ? Number(refAspRaw)
      : null;

  return (
    <div className="mt-4 space-y-3">
      {/* Critical Mismatch Guard: Selected Product disagrees with linked RFQ item */}
      {productRfqMismatch && (
        <div
          role="alert"
          className="ddc-banner-error flex flex-wrap items-center justify-between gap-3 rounded-lg p-3.5 text-sm"
        >
          <div className="flex items-start gap-2.5">
            <AlertTriangle
              className="mt-0.5 size-4 shrink-0"
              aria-hidden="true"
            />
            <div className="space-y-0.5">
              <p className="font-semibold">
                {locale === "th"
                  ? "คำเตือน: สินค้าที่เลือกไม่ตรงกับรายการ RFQ ของลูกค้า"
                  : "Warning: Selected product does not match the linked RFQ item"}
              </p>
              <p className="text-xs opacity-90">
                {locale === "th"
                  ? `รายการ RFQ อ้างอิง ${rfqProduct ? productDescription(rfqProduct) : (rfqItem?.description ?? `#${rfqItem?.product_id}`)} แต่ช่องสินค้าเลือก ${product ? productDescription(product) : `#${productId}`}`
                  : `RFQ item specifies ${rfqProduct ? productDescription(rfqProduct) : (rfqItem?.description ?? `#${rfqItem?.product_id}`)}, while Product is set to ${product ? productDescription(product) : `#${productId}`}.`}
              </p>
            </div>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={syncFromRfqItem}
          >
            <RefreshCw className="size-3.5" aria-hidden="true" />
            {locale === "th" ? "ใช้สินค้าตาม RFQ" : "Sync from RFQ item"}
          </Button>
        </div>
      )}

      {/* Duplicate line_no guard */}
      {duplicateLineNo && (
        <div
          role="alert"
          className="ddc-banner-warning flex items-center gap-2 rounded-lg px-3.5 py-2.5 text-xs font-medium"
        >
          <AlertTriangle className="size-4 shrink-0" aria-hidden="true" />
          <span>
            {locale === "th"
              ? `ลำดับที่ ${lineNo} ซ้ำกับรายการที่มีอยู่แล้วในใบเสนอราคานี้ กรุณาเปลี่ยนเลขลำดับเพื่อไม่ให้รายการทับซ้อน`
              : `Line ${lineNo} is already used on this quotation. Choose a unique line number.`}
          </span>
        </div>
      )}

      {/* Duplicate RFQ item guard */}
      {duplicateRfqItem && (
        <div
          role="alert"
          className="ddc-banner-warning flex items-center gap-2 rounded-lg px-3.5 py-2.5 text-xs font-medium"
        >
          <AlertTriangle className="size-4 shrink-0" aria-hidden="true" />
          <span>
            {locale === "th"
              ? "รายการ RFQ นี้ถูกเพิ่มในใบเสนอราคาแล้ว โปรดตรวจสอบเพื่อป้องกันการเสนอราคาซ้ำให้ลูกค้า"
              : "This RFQ item is already quoted on another line of this quotation."}
          </span>
        </div>
      )}

      {/* Zero unit price advisory */}
      {canCompute && priceNum === 0 && (
        <div
          role="status"
          className="ddc-banner-warning flex items-center gap-2 rounded-lg px-3.5 py-2.5 text-xs font-medium"
        >
          <Info className="size-4 shrink-0" aria-hidden="true" />
          <span>
            {locale === "th"
              ? "ราคาต่อหน่วยเป็น 0.00 กรุณาตรวจสอบก่อนบันทึกและส่งให้ลูกค้า (ยกเว้นกรณีของแถมหรือตัวอย่างฟรี)"
              : "Unit price is 0.00. Confirm before sending to the customer unless this is a free sample."}
          </span>
        </div>
      )}

      {/* Linked RFQ Customer Technical Requirements (Zero Missed Specs) */}
      {rfqItem && (
        <div className="rounded-lg border border-border bg-card p-4 shadow-(--shadow-card)">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-foreground">
              <FileText className="size-4 text-primary" aria-hidden="true" />
              <span>
                {locale === "th"
                  ? "ข้อมูลทางเทคนิคจากรายการ RFQ (ตรวจสอบไม่ให้ตกหล่น)"
                  : "Linked RFQ customer specifications"}
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              <Button
                type="button"
                variant="outline"
                size="xs"
                onClick={syncFromRfqItem}
              >
                <RefreshCw className="size-3" aria-hidden="true" />
                {locale === "th"
                  ? "ดึงจำนวน/หน่วย/รายละเอียดจาก RFQ"
                  : "Pull qty/unit/desc"}
              </Button>
              {rfqItem.requested_specification && (
                <Button
                  type="button"
                  variant="ghost"
                  size="xs"
                  onClick={appendSpecToNotes}
                >
                  {locale === "th"
                    ? "แนบข้อกำหนดลงหมายเหตุ"
                    : "Copy spec to notes"}
                </Button>
              )}
            </div>
          </div>
          <dl className="mt-3 grid gap-x-6 gap-y-2 text-xs sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <dt className="text-muted-foreground">
                {locale === "th" ? "จำนวนตาม RFQ" : "Requested qty"}
              </dt>
              <dd className="mt-0.5 font-semibold text-foreground tabular-nums">
                {rfqItem.quantity != null
                  ? `${Number(rfqItem.quantity).toLocaleString()} ${rfqItem.uom || ""}`.trim()
                  : "-"}
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground">
                {locale === "th"
                  ? "ราคาเป้าหมายลูกค้า"
                  : "Customer target price"}
              </dt>
              <dd className="mt-0.5 font-semibold text-foreground tabular-nums">
                {rfqItem.target_price != null
                  ? formatMoney(
                      Number(rfqItem.target_price),
                      locale,
                      rfqItem.currency || currency,
                    )
                  : "-"}
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground">
                {locale === "th"
                  ? "รหัสชิ้นส่วนลูกค้า / เลขที่แบบ"
                  : "Customer part / Drawing"}
              </dt>
              <dd className="mt-0.5 font-mono text-foreground">
                {[
                  rfqItem.customer_part_number,
                  rfqItem.drawing_no
                    ? `${rfqItem.drawing_no}${rfqItem.drawing_revision ? ` Rev.${rfqItem.drawing_revision}` : ""}`
                    : null,
                ]
                  .filter(Boolean)
                  .join(" / ") || "-"}
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground">
                {locale === "th"
                  ? "วันส่งมอบที่ลูกค้าต้องการ"
                  : "Requested delivery"}
              </dt>
              <dd className="mt-0.5 font-medium text-foreground tabular-nums">
                {rfqItem.requested_delivery_date || "-"}
              </dd>
            </div>
            {rfqItem.requested_specification && (
              <div className="sm:col-span-2 lg:col-span-4">
                <dt className="text-muted-foreground">
                  {locale === "th"
                    ? "ข้อกำหนดที่ลูกค้าระบุ"
                    : "Requested specification"}
                </dt>
                <dd className="mt-0.5 whitespace-pre-line text-foreground">
                  {rfqItem.requested_specification}
                </dd>
              </div>
            )}
          </dl>
        </div>
      )}

      {/* Live Line-Total Calculation & Quotation Context Bar */}
      <div className="rounded-lg border border-border bg-muted/45 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2.5 text-xs">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-muted-foreground">
            {quotation?.quotation_no && (
              <span>
                {locale === "th" ? "ใบเสนอราคา: " : "Quotation: "}
                <strong className="font-semibold text-foreground">
                  {quotation.quotation_no}
                </strong>
              </span>
            )}
            {customer?.name && (
              <span>
                {locale === "th" ? "ลูกค้า: " : "Customer: "}
                <strong className="font-semibold text-foreground">
                  {customer.name}
                </strong>
              </span>
            )}
            <span className="tabular-nums">
              {locale === "th"
                ? `มีรายการอยู่แล้ว ${otherLines.length} รายการ`
                : `${otherLines.length} other lines`}
            </span>
          </div>
          {refAspNum != null && Number.isFinite(refAspNum) && refAspNum > 0 && (
            <span className="text-xs text-muted-foreground tabular-nums">
              {locale === "th"
                ? `ราคาอ้างอิงเฉลี่ยปี 2026 (Ex-VAT): ${formatMoney(refAspNum, locale, "THB")}`
                : `2026 Avg ref (Ex-VAT): ${formatMoney(refAspNum, locale, "THB")}`}
            </span>
          )}
        </div>

        <div className="mt-3 grid gap-3 sm:grid-cols-3">
          <div>
            <p className="text-xs text-muted-foreground">
              {locale === "th" ? "ยอดก่อนส่วนลด" : "Subtotal before discount"}
            </p>
            <p className="mt-0.5 text-base font-semibold text-foreground tabular-nums">
              {grossAmount != null
                ? formatMoney(grossAmount, locale, currency)
                : "-"}
            </p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">
              {locale === "th"
                ? `ยอดรวมรายการนี้ (หลังส่วนลด ${Number.isFinite(discNum) ? discNum : 0}%)`
                : `Net line total (${Number.isFinite(discNum) ? discNum : 0}% off)`}
            </p>
            <p className="mt-0.5 text-lg font-semibold text-primary tabular-nums">
              {computedLineTotal != null
                ? formatMoney(computedLineTotal, locale, currency)
                : "-"}
            </p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">
              {locale === "th"
                ? "ยอดรวมใบเสนอราคาทั้งหมด (หลังบันทึก)"
                : "Projected quotation total"}
            </p>
            <p className="mt-0.5 text-base font-semibold text-foreground tabular-nums">
              {projectedQuotationTotal != null
                ? formatMoney(projectedQuotationTotal, locale, currency)
                : "-"}
            </p>
          </div>
        </div>

        {!isBlank(description) &&
          !isBlank(uom) &&
          canCompute &&
          !productRfqMismatch &&
          !duplicateLineNo && (
            <p className="mt-3 flex items-center gap-1.5 text-xs text-muted-foreground">
              <CheckCircle2
                className="size-3.5 text-primary"
                aria-hidden="true"
              />
              <span>
                {locale === "th"
                  ? "ข้อมูลหลักครบถ้วน (สินค้า/รายละเอียด, จำนวน, หน่วย, ราคา) พร้อมบันทึก"
                  : "Core line fields (description, quantity, unit, price) are complete."}
              </span>
            </p>
          )}
      </div>

      {/* Existing Lines Overview on the Same Quotation (Multi-Item Visibility) */}
      {otherLines.length > 0 && (
        <div className="overflow-hidden rounded-lg border border-border bg-card shadow-(--shadow-card)">
          <div className="flex items-center justify-between border-b border-border bg-muted/40 px-4 py-2 text-xs font-semibold text-foreground">
            <span>
              {locale === "th"
                ? `รายการอื่นที่มีอยู่แล้วในใบเสนอราคานี้ (${otherLines.length} รายการ)`
                : `Existing lines on this quotation (${otherLines.length})`}
            </span>
            <span className="tabular-nums text-muted-foreground">
              {formatMoney(existingOtherTotal, locale, currency)}
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-border text-muted-foreground">
                  <th className="px-3 py-2 font-medium">
                    {locale === "th" ? "ลำดับ" : "#"}
                  </th>
                  <th className="px-3 py-2 font-medium">
                    {locale === "th" ? "รายละเอียด" : "Description"}
                  </th>
                  <th className="px-3 py-2 text-right font-medium">
                    {locale === "th" ? "จำนวน" : "Qty"}
                  </th>
                  <th className="px-3 py-2 text-right font-medium">
                    {locale === "th" ? "ราคา/หน่วย" : "Unit price"}
                  </th>
                  <th className="px-3 py-2 text-right font-medium">
                    {locale === "th" ? "รวม" : "Total"}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {otherLines.map((row) => (
                  <tr key={String(row.id)}>
                    <td className="px-3 py-2 font-medium tabular-nums">
                      {row.line_no}
                    </td>
                    <td className="max-w-xs truncate px-3 py-2 text-foreground">
                      {row.description || "-"}
                    </td>
                    <td className="px-3 py-2 text-right tabular-nums">
                      {Number(row.quantity ?? 0).toLocaleString()}{" "}
                      {row.uom || ""}
                    </td>
                    <td className="px-3 py-2 text-right tabular-nums">
                      {formatMoney(
                        Number(row.unit_price ?? 0),
                        locale,
                        currency,
                      )}
                    </td>
                    <td className="px-3 py-2 text-right font-medium tabular-nums">
                      {formatMoney(
                        Number(row.line_total ?? 0),
                        locale,
                        currency,
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

/**
 * Assistant for RFQ line items (`rfq_items`):
 * - Auto-assigns sequential line_no on Create
 * - Auto-fills description & uom from selected Product
 * - Warns on duplicate line_no within the same RFQ
 */
export const RfqItemFormAssistant = () => {
  const locale = useDdcLocale();
  const record = useRecordContext();
  const form = useFormContext();
  const isEdit = record?.id != null;

  const rfqId = useWatch({ name: "rfq_id" });
  const lineNo = useWatch({ name: "line_no" });
  const productId = useWatch({ name: "product_id" });

  const { data: siblingLines = [] } = useGetList(
    "rfq_items",
    {
      filter: { rfq_id: rfqId },
      pagination: { page: 1, perPage: 500 },
      sort: { field: "line_no", order: "ASC" },
    },
    { enabled: !isBlank(rfqId) },
  );
  const { data: product } = useGetOne<ProductRecord>(
    "products",
    { id: productId },
    { enabled: !isBlank(productId) },
  );

  const lastAutoDescRef = useRef<string | null>(null);
  const lastAutoUomRef = useRef<string | null>(null);
  const lastProductIdRef = useRef<string | null>(
    isEdit && !isBlank(record?.product_id) ? String(record.product_id) : null,
  );

  useEffect(() => {
    if (isEdit || isBlank(rfqId) || !isBlank(lineNo)) return;
    const maxLine = siblingLines.reduce(
      (max, row) => Math.max(max, Number(row.line_no) || 0),
      0,
    );
    form.setValue("line_no", maxLine + 1, { shouldDirty: false });
  }, [isEdit, rfqId, lineNo, siblingLines, form]);

  useEffect(() => {
    if (isBlank(productId) || !product) return;
    const key = String(product.id);
    if (lastProductIdRef.current === key) return;
    lastProductIdRef.current = key;

    const suggestedDesc = productDescription(product);
    const curDesc = form.getValues("description");
    if (
      suggestedDesc &&
      (isBlank(curDesc) || curDesc === lastAutoDescRef.current)
    ) {
      form.setValue("description", suggestedDesc, { shouldDirty: true });
      lastAutoDescRef.current = suggestedDesc;
    }

    const suggestedUom = product.uom || "pcs";
    const curUom = form.getValues("uom");
    if (
      isBlank(curUom) ||
      curUom === lastAutoUomRef.current ||
      curUom === "pcs"
    ) {
      form.setValue("uom", suggestedUom, { shouldDirty: true });
      lastAutoUomRef.current = suggestedUom;
    }
  }, [productId, product, form]);

  const duplicateLineNo = useMemo(() => {
    const num = Number(lineNo);
    if (!Number.isFinite(num) || num <= 0) return false;
    return siblingLines.some(
      (row) =>
        (!isEdit || String(row.id) !== String(record?.id)) &&
        Number(row.line_no) === num,
    );
  }, [siblingLines, lineNo, isEdit, record?.id]);

  if (!duplicateLineNo) return null;

  return (
    <div
      role="alert"
      className="ddc-banner-warning mt-4 flex items-center gap-2 rounded-lg px-3.5 py-2.5 text-xs font-medium"
    >
      <AlertTriangle className="size-4 shrink-0" aria-hidden="true" />
      <span>
        {locale === "th"
          ? `ลำดับที่ ${lineNo} ซ้ำกับรายการที่มีอยู่แล้วใน RFQ นี้ กรุณาเปลี่ยนเลขลำดับ`
          : `Line ${lineNo} already exists on this RFQ. Choose a unique line number.`}
      </span>
    </div>
  );
};
