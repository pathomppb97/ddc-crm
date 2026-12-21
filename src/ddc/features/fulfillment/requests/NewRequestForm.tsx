import { useEffect, useMemo, useRef, useState } from "react";
import { useGetList } from "ra-core";
import { ChevronLeft, Send, X } from "lucide-react";
import { bangkokToday } from "../../../domain/fulfillment";
import { fulfillmentRequest } from "../client";
import { dateText, useText } from "../presentation";
import { LineItemsEditor } from "./LineItemsEditor";
import {
  applyProduct,
  hasLineErrors,
  newLine,
  requestedDateError,
  type LineDraft,
} from "./lineDraft";
import { findProduct, productOptions } from "./products";
import {
  ActionBar,
  ActionButton,
  FormField,
  fieldClass,
  textareaClass,
} from "./ui";
import "./newRequestForm.css";

type Props = {
  company: string | null;
  item?: string | null;
  done: () => Promise<unknown>;
  cancel: () => void;
};

/** Sales / Sales Engineer: one customer, several lines; one forecast per line sharing a batch. */
export function NewRequestForm({ company, item, done, cancel }: Props) {
  const t = useText();
  const customers = useGetList("companies", {
    pagination: { page: 1, perPage: 10000 },
    sort: { field: "name", order: "ASC" },
  });
  const products = useGetList("products", {
    pagination: { page: 1, perPage: 10000 },
    sort: { field: "part_number", order: "ASC" },
  });
  const options = useMemo(() => productOptions(products.data), [products.data]);
  const [companyId, setCompanyId] = useState(company ?? "");
  const [customerName, setCustomerName] = useState("");
  const [season, setSeason] = useState("");
  const [requestedDate, setRequestedDate] = useState("");
  const [note, setNote] = useState("");
  const [lines, setLines] = useState<LineDraft[]>(() => [newLine(item ?? "")]);
  const [submitted, setSubmitted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const crmName = String(
    customers.data?.find((c) => String(c.id) === companyId)?.name ?? "",
  );
  // A deep-linked customer stays fixed only once it resolves to a CRM record.
  const lockedCustomer = !!company && !!crmName;
  // Deep-linked item (catalog / Customer 360): fill description and unit once the catalog loads.
  useEffect(() => {
    const match = item ? findProduct(options, item) : undefined;
    if (!match) return;
    setLines((current) =>
      current.map((l, i) =>
        i === 0 && l.item === item && !l.description
          ? applyProduct(l, match)
          : l,
      ),
    );
  }, [options, item]);
  const dateError = requestedDateError(requestedDate, t);
  const customerError =
    !crmName && !customerName.trim()
      ? t("เลือกลูกค้าหรือกรอกชื่อลูกค้า", "Choose or name the customer")
      : "";
  const seasonError = !season.trim() ? t("กรอกซีซัน", "Enter the season") : "";
  const show = (message: string) => (submitted ? message : "");
  const batchRef = useRef<string | undefined>(undefined);
  async function submit() {
    setSubmitted(true);
    if (customerError || seasonError || dateError || hasLineErrors(lines, t)) {
      setError(
        t("ตรวจสอบช่องที่มีข้อความสีแดง", "Check the fields marked in red"),
      );
      return;
    }
    setBusy(true);
    setError("");
    // Keep one batch across retries so lines saved earlier stay in the same request group.
    const batch = batchRef.current ?? (batchRef.current = crypto.randomUUID());
    let saved = 0;
    try {
      for (const l of lines) {
        await fulfillmentRequest("/forecasts", {
          method: "POST",
          body: {
            id: crypto.randomUUID(),
            expectedRevision: 0,
            data: {
              batch,
              season: season.trim(),
              companyId,
              customer: crmName || customerName.trim(),
              item: l.item.trim(),
              description: l.description.trim(),
              unit: l.unit.trim(),
              qty: Number(l.qty),
              invoice: "",
              delivery: note.trim(),
              requestedDate: requestedDate || undefined,
            },
          },
        });
        saved += 1;
      }
      batchRef.current = undefined;
      await done();
    } catch (err) {
      setError(
        String(err) +
          (saved
            ? ` · ${t("บันทึกแล้ว", "Saved")} ${saved}/${lines.length}`
            : ""),
      );
      if (saved) setLines(lines.slice(saved));
    } finally {
      setBusy(false);
    }
  }
  return (
    <form
      noValidate
      className="rq-detail rq-form nr-form space-y-5 text-sm"
      onSubmit={(e) => {
        e.preventDefault();
        void submit();
      }}
    >
      <header className="nr-head">
        <button
          type="button"
          className="nr-back"
          aria-label={t("กลับ", "Back")}
          disabled={busy}
          onClick={cancel}
        >
          <ChevronLeft aria-hidden="true" />
        </button>
        <div>
          <h2>
            {t("คำขอเปิด SO ใหม่ (Forecast)", "New SO request (Forecast)")}
          </h2>
          <p>
            {t(
              "กรอกตามที่ลูกค้าขอ Sales Admin จะยืนยันยอดจริงก่อนเปิด SO",
              "Enter what the customer asked for; Sales Admin confirms Actual before the SO",
            )}
          </p>
        </div>
      </header>
      <fieldset disabled={busy} className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label={t("ลูกค้า", "Customer")} htmlFor="rq-customer">
            <select
              id="rq-customer"
              className={fieldClass}
              disabled={lockedCustomer}
              value={companyId}
              onChange={(e) => setCompanyId(e.target.value)}
            >
              <option value="">
                {t("ลูกค้าใหม่ / ยังไม่มีรหัส", "New / Pending ID")}
              </option>
              {customers.data?.map((c) => (
                <option key={c.id} value={String(c.id)}>
                  {String(c.name)}
                </option>
              ))}
            </select>
          </FormField>
          {!crmName && (
            <FormField
              label={t("ชื่อลูกค้า", "Customer name")}
              htmlFor="rq-customer-name"
              error={show(customerError)}
            >
              <input
                id="rq-customer-name"
                className={fieldClass}
                maxLength={160}
                aria-invalid={show(customerError) ? true : undefined}
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
              />
            </FormField>
          )}
          <FormField
            label={t("ซีซัน", "Season")}
            htmlFor="rq-season"
            error={show(seasonError)}
          >
            <input
              id="rq-season"
              className={fieldClass}
              maxLength={160}
              aria-invalid={show(seasonError) ? true : undefined}
              value={season}
              onChange={(e) => setSeason(e.target.value)}
            />
          </FormField>
          <FormField
            label={t("วันที่ลูกค้าต้องการรับ", "Customer requested date")}
            htmlFor="rq-requested-date"
            error={dateError}
            hint={
              requestedDate
                ? dateText(requestedDate, t)
                : t("ไม่บังคับ", "Optional")
            }
          >
            <input
              id="rq-requested-date"
              type="date"
              className={fieldClass}
              min={bangkokToday()}
              aria-invalid={dateError ? true : undefined}
              value={requestedDate}
              onChange={(e) => setRequestedDate(e.target.value)}
            />
          </FormField>
          <FormField
            className="sm:col-span-2"
            label={t(
              "หมายเหตุ / ที่อยู่จัดส่งที่ขอ",
              "Note / requested delivery address",
            )}
            htmlFor="rq-note"
          >
            <textarea
              id="rq-note"
              className={textareaClass}
              maxLength={240}
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </FormField>
        </div>
        <LineItemsEditor
          lines={lines}
          onChange={setLines}
          products={options}
          loadingProducts={products.isPending}
          showAll={submitted}
        />
      </fieldset>
      {error && (
        <p role="alert" className="font-medium text-destructive">
          {error}
        </p>
      )}
      <ActionBar className="nr-actions">
        <ActionButton tone="primary" type="submit" disabled={busy}>
          <Send aria-hidden="true" />
          {t("ส่งให้ Sales Admin", "Send to Sales Admin")}
        </ActionButton>
        <ActionButton tone="secondary" disabled={busy} onClick={cancel}>
          <X aria-hidden="true" />
          {t("ยกเลิก", "Cancel")}
        </ActionButton>
        <p className="nr-helper">
          {t(
            "Sales Admin จะยืนยันยอดจริง (Actual) ต่อ · ",
            "Sales Admin confirms the Actual next · ",
          )}
          {lines.length} {t("รายการ", "lines")}
        </p>
      </ActionBar>
    </form>
  );
}
