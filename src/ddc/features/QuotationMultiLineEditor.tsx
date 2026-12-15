import { useContext, useMemo, useState } from "react";
import {
  DataProviderContext,
  useGetList,
  useNotify,
  useRefresh,
} from "ra-core";
import { AlertTriangle, Plus, Save, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { lineTotal } from "../domain/quotationWorkflow";
import { formatMoney, useDdcLocale } from "../ui/labels";
import { errorMessage } from "./useDdcDataProvider";
import { saveQuotationLines } from "./quotationBatch";

interface ProductOption {
  id: number | string;
  part_number?: string;
  name?: string;
  uom?: string;
  custom_fields?: {
    agriculture_master?: {
      Weighted_ASP_2026_ExVAT?: string | number;
    };
  };
}

interface DraftLine {
  key: string;
  productId: string;
  description: string;
  quantity: string;
  uom: string;
  unitPrice: string;
  discountPercent: string;
  leadTimeDays: string;
  notes: string;
}

const makeEmptyLine = (): DraftLine => ({
  key: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
  productId: "",
  description: "",
  quantity: "",
  uom: "pcs",
  unitPrice: "",
  discountPercent: "0",
  leadTimeDays: "",
  notes: "",
});

/**
 * Multi-line batch entry panel for adding 2..N product lines to an editable quotation
 * on a single screen without navigating back and forth per item.
 */
export const QuotationMultiLineEditor = ({
  quotationId,
  currency,
  existingMaxLineNo,
  existingTotal,
  onClose,
}: {
  quotationId: number | string;
  currency: string;
  existingMaxLineNo: number;
  existingTotal: number;
  onClose: () => void;
}) => {
  const locale = useDdcLocale();
  const provider = useContext(DataProviderContext);
  const notify = useNotify();
  const refresh = useRefresh();

  const [rows, setRows] = useState<DraftLine[]>(() => [
    makeEmptyLine(),
    makeEmptyLine(),
  ]);
  const [saving, setSaving] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  const { data: products = [] } = useGetList<ProductOption>("products", {
    pagination: { page: 1, perPage: 1000 },
    sort: { field: "part_number", order: "ASC" },
  });

  const productById = useMemo(
    () => new Map(products.map((p) => [String(p.id), p])),
    [products],
  );

  const updateRow = (key: string, patch: Partial<DraftLine>) => {
    setValidationError(null);
    setRows((prev) =>
      prev.map((row) => (row.key === key ? { ...row, ...patch } : row)),
    );
  };

  const handleSelectProduct = (key: string, productId: string) => {
    const prod = productById.get(productId);
    if (!prod) {
      updateRow(key, { productId: "" });
      return;
    }
    const desc = [prod.part_number, prod.name].filter(Boolean).join(" ").trim();
    updateRow(key, {
      productId,
      description: desc,
      uom: prod.uom || "pcs",
    });
  };

  const rowTotals = useMemo(
    () =>
      rows.map((row) => {
        const qty = Number(row.quantity);
        const price = Number(row.unitPrice);
        const disc = Number(row.discountPercent || 0);
        if (
          row.unitPrice.trim() === "" ||
          !Number.isFinite(qty) ||
          !Number.isFinite(price) ||
          !Number.isFinite(disc) ||
          qty <= 0 ||
          price < 0 ||
          disc < 0 ||
          disc > 100
        ) {
          return null;
        }
        return lineTotal({
          quantity: qty,
          unit_price: price,
          discount_percent: disc,
        });
      }),
    [rows],
  );

  const batchTotal = rowTotals.reduce<number>(
    (sum, val) => sum + (val ?? 0),
    0,
  );

  const handleSaveAll = async () => {
    // Filter out completely untouched blank rows if user added extra
    const activeRows = rows.filter(
      (r) =>
        r.productId !== "" ||
        r.description.trim() !== "" ||
        r.quantity.trim() !== "" ||
        r.unitPrice.trim() !== "",
    );
    if (activeRows.length === 0) {
      setValidationError(
        locale === "th"
          ? "กรุณากรอกข้อมูลสินค้าอย่างน้อย 1 รายการก่อนบันทึก"
          : "Please fill in at least one product line before saving.",
      );
      return;
    }

    // All-or-nothing pre-validation before writing any line
    for (let i = 0; i < activeRows.length; i += 1) {
      const r = activeRows[i];
      const displayNo = existingMaxLineNo + i + 1;
      if (!r.description.trim()) {
        setValidationError(
          locale === "th"
            ? `รายการลำดับที่ ${displayNo}: กรุณาระบุรายละเอียดสินค้า`
            : `Line ${displayNo}: Description is required.`,
        );
        return;
      }
      const qty = Number(r.quantity);
      if (!Number.isFinite(qty) || qty <= 0) {
        setValidationError(
          locale === "th"
            ? `รายการลำดับที่ ${displayNo}: จำนวนต้องมากกว่า 0`
            : `Line ${displayNo}: Quantity must be greater than 0.`,
        );
        return;
      }
      if (!r.uom.trim()) {
        setValidationError(
          locale === "th"
            ? `รายการลำดับที่ ${displayNo}: กรุณาระบุหน่วย (เช่น pcs, set)`
            : `Line ${displayNo}: Unit of measure is required.`,
        );
        return;
      }
      const price = Number(r.unitPrice);
      if (r.unitPrice.trim() === "" || !Number.isFinite(price) || price < 0) {
        setValidationError(
          locale === "th"
            ? `รายการลำดับที่ ${displayNo}: กรุณากรอกราคาต่อหน่วยให้ถูกต้อง (>= 0)`
            : `Line ${displayNo}: Enter a valid unit price (>= 0).`,
        );
        return;
      }
      const disc = Number(r.discountPercent || 0);
      if (!Number.isFinite(disc) || disc < 0 || disc > 100) {
        setValidationError(
          locale === "th"
            ? `รายการลำดับที่ ${displayNo}: ส่วนลดต้องอยู่ระหว่าง 0 ถึง 100%`
            : `Line ${displayNo}: Discount must be between 0 and 100%.`,
        );
        return;
      }
    }

    setSaving(true);
    setValidationError(null);
    try {
      const lines = activeRows.map((r) => {
        const prod = r.productId ? productById.get(r.productId) : undefined;
        return {
          product_id: prod ? prod.id : null,
          description: r.description.trim(),
          quantity: Number(r.quantity),
          uom: r.uom.trim(),
          unit_price: Number(r.unitPrice),
          discount_percent: Number(r.discountPercent || 0),
          lead_time_days: r.leadTimeDays.trim() ? Number(r.leadTimeDays) : null,
          notes: r.notes.trim() || null,
        };
      });
      await saveQuotationLines(provider, quotationId, existingMaxLineNo, lines);
      notify(
        locale === "th"
          ? `เพิ่มรายการเสนอราคาเรียบร้อยแล้ว ${activeRows.length} รายการ`
          : `Added ${activeRows.length} quotation line(s)`,
        { type: "success" },
      );
      refresh();
      onClose();
    } catch (error) {
      setValidationError(errorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="space-y-3 rounded-lg border border-border bg-muted/35 p-4"
      inert={saving}
      aria-busy={saving}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
        <div>
          <h3 className="text-sm font-semibold text-foreground">
            {locale === "th"
              ? "เพิ่มรายการสินค้าหลายรายการพร้อมกัน"
              : "Add multiple product lines"}
          </h3>
          <p className="text-xs text-muted-foreground">
            {locale === "th"
              ? "เลือกสินค้าเพื่อเติมรายละเอียดและหน่วยอัตโนมัติ ระบบจะรันเลขลำดับและคำนวณยอดรวมให้ทันที"
              : "Pick products to auto-fill description and unit. Line numbers and totals update automatically."}
          </p>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label={locale === "th" ? "ปิด" : "Close"}
          onClick={onClose}
        >
          <X className="size-4" aria-hidden="true" />
        </Button>
      </div>

      {validationError && (
        <div
          role="alert"
          className="ddc-banner-error flex items-center gap-2 rounded-md px-3 py-2 text-xs font-medium"
        >
          <AlertTriangle className="size-4 shrink-0" aria-hidden="true" />
          <span>{validationError}</span>
        </div>
      )}

      <div className="space-y-2.5">
        {rows.map((row, idx) => {
          const lineNo = existingMaxLineNo + idx + 1;
          const total = rowTotals[idx];
          const prod = row.productId
            ? productById.get(row.productId)
            : undefined;
          const refAspRaw =
            prod?.custom_fields?.agriculture_master?.Weighted_ASP_2026_ExVAT;
          const refAsp =
            refAspRaw != null && String(refAspRaw).trim() !== ""
              ? Number(refAspRaw)
              : null;

          return (
            <div
              key={row.key}
              className="rounded-lg border border-border bg-card p-3 space-y-2.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 text-xs font-semibold text-foreground tabular-nums">
                  <span className="flex size-5 items-center justify-center rounded bg-secondary text-primary">
                    {lineNo}
                  </span>
                  {locale === "th" ? `รายการที่ ${lineNo}` : `Line ${lineNo}`}
                </span>
                <div className="flex items-center gap-3">
                  {refAsp != null && Number.isFinite(refAsp) && refAsp > 0 && (
                    <span className="text-[11px] text-muted-foreground tabular-nums">
                      {locale === "th"
                        ? `อ้างอิงเฉลี่ย 2026: ${formatMoney(refAsp, locale, "THB")}`
                        : `2026 Avg ref: ${formatMoney(refAsp, locale, "THB")}`}
                    </span>
                  )}
                  <span className="text-xs font-semibold text-primary tabular-nums">
                    {total != null ? formatMoney(total, locale, currency) : "-"}
                  </span>
                  {rows.length > 1 && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-xs"
                      aria-label={locale === "th" ? "ลบแถวนี้" : "Remove row"}
                      onClick={() =>
                        setRows((prev) => prev.filter((r) => r.key !== row.key))
                      }
                    >
                      <Trash2
                        className="size-3.5 text-muted-foreground"
                        aria-hidden="true"
                      />
                    </Button>
                  )}
                </div>
              </div>

              <div className="grid gap-2.5 md:grid-cols-12">
                <label className="flex flex-col gap-1 text-xs md:col-span-5">
                  <span className="font-medium text-muted-foreground">
                    {locale === "th"
                      ? "สินค้า (เลือกจากแค็ตตาล็อก)"
                      : "Product"}
                  </span>
                  <select
                    value={row.productId}
                    onChange={(e) =>
                      handleSelectProduct(row.key, e.target.value)
                    }
                    className="ddc-select"
                  >
                    <option value="">
                      {locale === "th"
                        ? "เลือกสินค้า (หรือกรอกรายละเอียดเอง)"
                        : "Select product (or enter custom)"}
                    </option>
                    {products.map((p) => (
                      <option key={String(p.id)} value={String(p.id)}>
                        {[p.part_number, p.name].filter(Boolean).join(" · ")}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="flex flex-col gap-1 text-xs md:col-span-7">
                  <span className="font-medium text-muted-foreground">
                    {locale === "th" ? "รายละเอียดสินค้า *" : "Description *"}
                  </span>
                  <Input
                    value={row.description}
                    onChange={(e) =>
                      updateRow(row.key, { description: e.target.value })
                    }
                    placeholder={
                      locale === "th"
                        ? "รหัสและชื่อสินค้าที่แสดงในใบเสนอราคา"
                        : "Part code and item description"
                    }
                  />
                </label>

                <label className="flex flex-col gap-1 text-xs md:col-span-2">
                  <span className="font-medium text-muted-foreground">
                    {locale === "th" ? "จำนวน *" : "Qty *"}
                  </span>
                  <Input
                    type="number"
                    min="0.001"
                    step="any"
                    value={row.quantity}
                    onChange={(e) =>
                      updateRow(row.key, { quantity: e.target.value })
                    }
                  />
                </label>

                <label className="flex flex-col gap-1 text-xs md:col-span-2">
                  <span className="font-medium text-muted-foreground">
                    {locale === "th" ? "หน่วย *" : "Unit *"}
                  </span>
                  <Input
                    value={row.uom}
                    onChange={(e) =>
                      updateRow(row.key, { uom: e.target.value })
                    }
                    placeholder="pcs"
                  />
                </label>

                <label className="flex flex-col gap-1 text-xs md:col-span-3">
                  <span className="font-medium text-muted-foreground">
                    {locale === "th"
                      ? `ราคาต่อหน่วย (${currency}) *`
                      : `Unit price (${currency}) *`}
                  </span>
                  <Input
                    type="number"
                    min="0"
                    step="0.0001"
                    value={row.unitPrice}
                    onChange={(e) =>
                      updateRow(row.key, { unitPrice: e.target.value })
                    }
                    placeholder="0.00"
                  />
                </label>

                <label className="flex flex-col gap-1 text-xs md:col-span-2">
                  <span className="font-medium text-muted-foreground">
                    {locale === "th" ? "ส่วนลด %" : "Discount %"}
                  </span>
                  <Input
                    type="number"
                    min="0"
                    max="100"
                    step="0.01"
                    value={row.discountPercent}
                    onChange={(e) =>
                      updateRow(row.key, { discountPercent: e.target.value })
                    }
                  />
                </label>

                <label className="flex flex-col gap-1 text-xs md:col-span-3">
                  <span className="font-medium text-muted-foreground">
                    {locale === "th"
                      ? "ระยะเวลาผลิต (วัน)"
                      : "Lead time (days)"}
                  </span>
                  <Input
                    type="number"
                    min="0"
                    step="1"
                    value={row.leadTimeDays}
                    onChange={(e) =>
                      updateRow(row.key, { leadTimeDays: e.target.value })
                    }
                    placeholder={locale === "th" ? "เช่น 14" : "e.g. 14"}
                  />
                </label>
              </div>
            </div>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setRows((prev) => [...prev, makeEmptyLine()])}
        >
          <Plus className="size-4" aria-hidden="true" />
          {locale === "th" ? "เพิ่มอีก 1 บรรทัด" : "Add another row"}
        </Button>

        <div className="flex flex-wrap items-center gap-4">
          <div className="text-right text-xs">
            <div className="text-muted-foreground">
              {locale === "th"
                ? `ยอดชุดนี้: ${formatMoney(batchTotal, locale, currency)}`
                : `Batch subtotal: ${formatMoney(batchTotal, locale, currency)}`}
            </div>
            <div className="font-semibold text-foreground tabular-nums">
              {locale === "th"
                ? `ยอดรวมใบเสนอราคาหลังบันทึก: ${formatMoney(existingTotal + batchTotal, locale, currency)}`
                : `New quotation total: ${formatMoney(existingTotal + batchTotal, locale, currency)}`}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={saving}
              onClick={onClose}
            >
              {locale === "th" ? "ยกเลิก" : "Cancel"}
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={saving}
              onClick={handleSaveAll}
            >
              <Save className="size-4" aria-hidden="true" />
              {saving
                ? locale === "th"
                  ? "กำลังบันทึก..."
                  : "Saving..."
                : locale === "th"
                  ? `บันทึกทั้งหมด (${rows.length} แถว)`
                  : `Save all (${rows.length} rows)`}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};
