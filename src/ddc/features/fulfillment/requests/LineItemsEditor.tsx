import { useState } from "react";
import { Minus, Plus, Trash2 } from "lucide-react";
import { useText } from "../presentation";
import { ItemCombobox } from "./ItemCombobox";
import {
  applyProduct,
  lineErrors,
  newLine,
  type LineDraft,
  type LineField,
} from "./lineDraft";
import type { ProductOption } from "./products";
import { ActionButton, FormField, fieldClass } from "./ui";

type Props = {
  lines: LineDraft[];
  onChange: (lines: LineDraft[]) => void;
  products: ProductOption[];
  loadingProducts?: boolean;
  /** Show every error, not only touched fields (after a submit attempt). */
  showAll: boolean;
};

/** Sales Forecast lines: one card per line, searchable item, inline validation. */
export function LineItemsEditor({
  lines,
  onChange,
  products,
  loadingProducts,
  showAll,
}: Props) {
  const t = useText();
  const [touched, setTouched] = useState<Set<string>>(() => new Set());
  const touch = (key: string, field: LineField) =>
    setTouched((prev) => new Set(prev).add(key + ":" + field));
  function update(key: string, patch: Partial<LineDraft>) {
    onChange(lines.map((l) => (l.key === key ? { ...l, ...patch } : l)));
  }
  function pick(key: string, product: ProductOption) {
    onChange(lines.map((l) => (l.key === key ? applyProduct(l, product) : l)));
  }
  return (
    <section className="space-y-3" aria-labelledby="rq-lines-title">
      <h3 id="rq-lines-title" className="text-base font-semibold">
        {t("รายการสินค้า (Forecast)", "Items (Forecast)")} · {lines.length}
      </h3>
      <ol className="rq-editor">
        {lines.map((l, i) => {
          const n = i + 1;
          const errors = lineErrors(l, t);
          const shownError = (field: LineField) =>
            showAll || touched.has(l.key + ":" + field)
              ? errors[field]
              : undefined;
          const id = (field: string) => `rq-${l.key}-${field}`;
          const control = (field: "description" | "unit" | "qty") => ({
            id: id(field),
            className: fieldClass,
            "aria-invalid": shownError(field) ? true : undefined,
            "aria-describedby": shownError(field)
              ? id(field) + "-error"
              : undefined,
            onBlur: () => touch(l.key, field),
          });
          return (
            <li key={l.key} className="rq-line" data-testid="line-card">
              <div className="rq-line-head">
                <span className="font-semibold">
                  {t("รายการที่", "Line")} {n}
                </span>
                {lines.length > 1 && (
                  <ActionButton
                    tone="destructive"
                    aria-label={t("ลบรายการที่", "Remove line") + " " + n}
                    onClick={() =>
                      onChange(lines.filter((x) => x.key !== l.key))
                    }
                  >
                    <Trash2 aria-hidden="true" />
                    {t("ลบ", "Remove")}
                  </ActionButton>
                )}
              </div>
              <FormField
                className="rq-line-item"
                label={t("รหัสสินค้า D365", "D365 item")}
                htmlFor={id("item")}
              >
                <ItemCombobox
                  id={id("item")}
                  label={t("รหัสสินค้า", "Item") + " " + n}
                  value={l.item}
                  options={products}
                  loading={loadingProducts}
                  onType={(item) => update(l.key, { item })}
                  onPick={(p) => pick(l.key, p)}
                />
              </FormField>
              <FormField
                className="rq-line-desc"
                label={t("รายการ", "Description")}
                htmlFor={id("description")}
                error={shownError("description")}
                errorId={id("description") + "-error"}
              >
                <input
                  {...control("description")}
                  aria-label={t("รายการ", "Description") + " " + n}
                  maxLength={160}
                  value={l.description}
                  onChange={(e) =>
                    update(l.key, { description: e.target.value })
                  }
                />
              </FormField>
              <FormField
                label={t("หน่วย", "Unit")}
                htmlFor={id("unit")}
                error={shownError("unit")}
                errorId={id("unit") + "-error"}
              >
                <input
                  {...control("unit")}
                  aria-label={t("หน่วย", "Unit") + " " + n}
                  maxLength={160}
                  value={l.unit}
                  onChange={(e) => update(l.key, { unit: e.target.value })}
                />
              </FormField>
              <FormField
                label="Forecast"
                htmlFor={id("qty")}
                error={shownError("qty")}
                errorId={id("qty") + "-error"}
              >
                <div className="rq-qty-stepper">
                  <button
                    type="button"
                    className="rq-qty-btn"
                    aria-label={
                      t("ลดจำนวนรายการที่", "Decrease quantity line") + " " + n
                    }
                    onClick={() => {
                      const cur = Number.parseInt(l.qty, 10);
                      const next = Number.isFinite(cur)
                        ? Math.max(1, cur - 1)
                        : 1;
                      update(l.key, { qty: String(next) });
                    }}
                  >
                    <Minus aria-hidden="true" className="size-4" />
                  </button>
                  <input
                    {...control("qty")}
                    className={fieldClass + " tabular-nums text-center"}
                    aria-label={"Forecast " + n}
                    inputMode="numeric"
                    value={l.qty}
                    onChange={(e) => update(l.key, { qty: e.target.value })}
                  />
                  <button
                    type="button"
                    className="rq-qty-btn"
                    aria-label={
                      t("เพิ่มจำนวนรายการที่", "Increase quantity line") +
                      " " +
                      n
                    }
                    onClick={() => {
                      const cur = Number.parseInt(l.qty, 10);
                      const next = Number.isFinite(cur)
                        ? Math.max(1, cur + 1)
                        : 1;
                      update(l.key, { qty: String(next) });
                    }}
                  >
                    <Plus aria-hidden="true" className="size-4" />
                  </button>
                </div>
              </FormField>
            </li>
          );
        })}
      </ol>
      <ActionButton
        tone="secondary"
        className="w-full sm:w-auto"
        onClick={() => onChange([...lines, newLine()])}
      >
        <Plus aria-hidden="true" />
        {t("เพิ่มรายการ", "Add line")}
      </ActionButton>
    </section>
  );
}
