import { SalesLink } from "./SalesLink";
import { useContext, useRef, useState } from "react";
import {
  CreateBase,
  Form,
  DataProviderContext,
  useCanAccess,
  useCreateContext,
  useGetList,
  useGetOne,
  useNotify,
  useRefresh,
  useRedirect,
  type RaRecord,
} from "ra-core";
import { useWatch } from "react-hook-form";
import {
  ArrowLeft,
  CalendarDays,
  Coins,
  FileText,
  Layers,
  Mail,
  Phone,
  Plus,
  Save,
  Trash2,
  UserRound,
  UsersRound,
} from "lucide-react";
import { Link } from "react-router";
import { FieldInput } from "../ui/FieldInput";
import { useDesignedFields } from "../ui/useDesignedFields";
import { formatMoney, useDdcLocale } from "../ui/labels";
import type { ResourceDef } from "../resources/schema";
import { useText } from "../features/fulfillment/presentation";
import { saveWorkspaceChanges } from "../providers/workspaceTransaction";
import { errorMessage } from "../features/useDdcDataProvider";
import { emptyQuoteRow, quotePreview } from "./SalesQuoteRows";
import "./SalesQuote.css";

type Props = { def: ResourceDef };

export function SalesQuote({ def }: Props) {
  const t = useText();
  return (
    <CreateBase redirect="show">
      <div className="sales-quote">
        <header>
          <Link
            aria-label={t("กลับไปยังใบเสนอราคา", "Back to quotations")}
            to="/quotations"
          >
            <ArrowLeft />
          </Link>
          <h1>
            <span className="ag-title">
              {t("สร้างใบเสนอราคา", "Create quotation")}
            </span>
          </h1>
        </header>
        <QuoteForm def={def} />
      </div>
    </CreateBase>
  );
}

function PartyLink({ company = false }: { company?: boolean }) {
  const t = useText();
  const id = useWatch({ name: company ? "company_id" : "contact_id" });
  return (
    <SalesLink
      resource={company ? "companies" : "contacts"}
      id={id}
      label={
        company
          ? t("ดูลูกค้า", "View customer")
          : t("ดูผู้ติดต่อ", "View contact")
      }
    />
  );
}

function ContactDetails() {
  const id = useWatch({ name: "contact_id" });
  const { canAccess } = useCanAccess({ resource: "contacts", action: "show" });
  const { data } = useGetOne(
    "contacts",
    { id },
    { enabled: !!canAccess && id != null && id !== "" },
  );
  const phone = canAccess && (data?.phone_jsonb?.[0]?.number || data?.phone);
  const email = canAccess && (data?.email_jsonb?.[0]?.email || data?.email);
  return (
    <div className="sales-contact">
      <span>
        <Phone aria-hidden />
        {phone || "—"}
      </span>
      <span>
        <Mail aria-hidden />
        {email || "—"}
      </span>
    </div>
  );
}

function QuoteForm({ def }: Props) {
  const t = useText();
  const locale = useDdcLocale();
  const provider = useContext(DataProviderContext);
  const { save } = useCreateContext();
  const redirect = useRedirect();
  const refresh = useRefresh();
  const notify = useNotify();
  const { canAccess: canCreateLine } = useCanAccess({
    resource: "quotation_items",
    action: "create",
  });
  const { canAccess: canReadProducts } = useCanAccess({
    resource: "products",
    action: "list",
  });
  const canBatch =
    !!canCreateLine && typeof provider?.runWorkspaceTransaction === "function";
  const { data: catalog } = useGetList(
    "products",
    {
      pagination: { page: 1, perPage: 1000 },
      sort: { field: "part_number", order: "ASC" },
    },
    { enabled: canBatch && !!canReadProducts },
  );
  const products = canReadProducts && catalog ? catalog : [];
  const { fields } = useDesignedFields(def, "form");
  const available = fields.filter((f) => !f.readOnly && !f.hideOnCreate);
  const field = (key: string) => {
    const item = available.find((f) => f.source === key);
    return item ? <FieldInput field={item} /> : null;
  };
  const additional = available.filter(
    (f) =>
      ![
        "subject",
        "company_id",
        "contact_id",
        "currency",
        "valid_until",
        "payment_terms",
      ].includes(f.source),
  );
  const defaults = Object.fromEntries(
    def.fields
      .filter((f) => f.defaultValue !== undefined)
      .map((f) => [f.source, f.defaultValue]),
  );
  const [rows, setRows] = useState(() => [emptyQuoteRow(1)]);
  const next = useRef(2);
  const busy = useRef(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const update = (key: number, patch: Partial<(typeof rows)[number]>) => {
    setError("");
    setRows((current) =>
      current.map((row) => (row.key === key ? { ...row, ...patch } : row)),
    );
  };
  const preview = quotePreview(rows);
  const byId = new Map(products.map((p) => [String(p.id), p]));
  const submit = async (data: Partial<RaRecord>) => {
    if (busy.current) return;
    setError("");
    if (preview.invalid >= 0) {
      const no = preview.invalid + 1;
      setError(
        t(
          "ตรวจสอบรายละเอียด จำนวน หน่วย และราคาต่อหน่วยในรายการที่ ",
          "Check description, quantity, unit and unit price on line ",
        ) + no,
      );
      return;
    }
    if (
      preview.active.length &&
      (!canBatch ||
        !Number.isFinite(preview.total) ||
        preview.active.some((row) => row.productId && !byId.has(row.productId)))
    ) {
      setError(
        t(
          "ไม่สามารถบันทึกรายการได้ โปรดตรวจสอบสิทธิ์ สินค้า และยอดรวม",
          "Check permissions, selected products and totals before saving.",
        ),
      );
      return;
    }
    busy.current = true;
    setSaving(true);
    try {
      if (!preview.active.length) return await save?.(data);
      // Creation and line totals share the existing revision-checked workspace write.
      // Approval remains a separate action on the persisted draft.
      const id = await saveWorkspaceChanges(
        provider,
        async (tx) => {
          const { data: quote } = await tx.create("quotations", { data });
          for (const [index, row] of preview.active.entries()) {
            await tx.create("quotation_items", {
              data: {
                ...row.value,
                product_id: byId.get(row.productId)?.id ?? null,
                quotation_id: quote.id,
                line_no: index + 1,
              },
            });
          }
          return quote.id;
        },
        true,
      );
      refresh();
      notify(
        t(
          "บันทึกร่างแล้ว ตรวจสอบรายการก่อนส่งอนุมัติ",
          "Draft saved. Review the lines before submitting for approval.",
        ),
        { type: "success" },
      );
      redirect("show", "quotations", id);
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      busy.current = false;
      setSaving(false);
    }
  };
  return (
    <Form
      defaultValues={defaults}
      onSubmit={submit}
      className="sales-quote-form"
    >
      <fieldset disabled={saving} aria-busy={saving}>
        <section className="ag-card sales-quote-banner">
          <div>
            <FileText aria-hidden />
            <strong>{t("ใบเสนอราคา", "Quotation")}</strong>
          </div>
          <span>
            {t("เลขที่ใบเสนอราคา", "Quotation no.")}
            <b>{t("ออกเลขเมื่อบันทึก", "Assigned on save")}</b>
          </span>
          <div>{field("subject")}</div>
          <strong>{t("สถานะ  กำลังจัดทำ", "Draft")}</strong>
        </section>
        <div className="sales-quote-parties">
          <section className="ag-card sales-input">
            <UsersRound aria-hidden />
            <div>
              {field("company_id")}
              <PartyLink company />
            </div>
          </section>
          <section className="ag-card sales-input">
            <UserRound aria-hidden />
            <div>
              {field("contact_id")}
              <PartyLink />
            </div>
            <ContactDetails />
          </section>
        </div>
        <div className="sales-quote-terms">
          <section className="ag-card sales-input">
            <CalendarDays aria-hidden />
            {field("valid_until")}
          </section>
          <section className="ag-card sales-input">
            <Coins aria-hidden />
            {field("payment_terms")}
          </section>
          <section className="ag-card sales-input">
            <Coins aria-hidden />
            {field("currency")}
          </section>
        </div>
        <section className="ag-card sales-lines">
          <h2>
            <Layers aria-hidden />
            {t("รายการสินค้า", "Line items")}
          </h2>
          {canBatch ? (
            <>
              <div className="sales-lines-scroll">
                <table>
                  <thead>
                    <tr>
                      {[
                        t("ลำดับ", "Line"),
                        t("รหัสสินค้า", "Part no."),
                        t("รายละเอียดสินค้า", "Description"),
                        t("จำนวน", "Quantity"),
                        t("หน่วย", "Unit"),
                        t("ราคาต่อหน่วย", "Unit price"),
                        t("จำนวนเงิน", "Amount"),
                        "",
                      ].map((label) => (
                        <th key={label}>{label}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((row, i) => (
                      <tr key={row.key}>
                        <td>{i + 1}</td>
                        <td>
                          <select
                            aria-label={
                              t("รหัสสินค้า", "Part no.") + " " + (i + 1)
                            }
                            value={row.productId}
                            onChange={(e) => {
                              const p = byId.get(e.target.value);
                              update(row.key, {
                                productId: e.target.value,
                                description: p
                                  ? [p.part_number, p.name]
                                      .filter(Boolean)
                                      .join(" ")
                                  : "",
                                uom: p?.uom || "pcs",
                              });
                            }}
                          >
                            <option value="">
                              {t("เลือกสินค้า", "Select part")}
                            </option>
                            {products.map((p) => (
                              <option key={p.id} value={p.id}>
                                {p.part_number || p.name}
                              </option>
                            ))}
                          </select>
                          {byId.has(row.productId) && (
                            <SalesLink
                              resource="products"
                              id={row.productId}
                              label={t("ดูสินค้า", "View product")}
                            />
                          )}
                        </td>
                        <td>
                          <input
                            aria-label={
                              t("รายละเอียดสินค้า", "Description") +
                              " " +
                              (i + 1)
                            }
                            value={row.description}
                            onChange={(e) =>
                              update(row.key, { description: e.target.value })
                            }
                          />
                        </td>
                        <td>
                          <input
                            aria-label={t("จำนวน", "Quantity") + " " + (i + 1)}
                            type="number"
                            min="0"
                            step="any"
                            value={row.quantity}
                            onChange={(e) =>
                              update(row.key, { quantity: e.target.value })
                            }
                          />
                        </td>
                        <td>
                          <input
                            aria-label={t("หน่วย", "Unit") + " " + (i + 1)}
                            value={row.uom}
                            onChange={(e) =>
                              update(row.key, { uom: e.target.value })
                            }
                          />
                        </td>
                        <td>
                          <input
                            aria-label={
                              t("ราคาต่อหน่วย", "Unit price") + " " + (i + 1)
                            }
                            type="number"
                            min="0"
                            step="any"
                            value={row.price}
                            onChange={(e) =>
                              update(row.key, { price: e.target.value })
                            }
                          />
                        </td>
                        <td>{formatMoney(preview.lines[i].amount, locale)}</td>
                        <td>
                          <button
                            type="button"
                            aria-label={
                              t("ลบรายการ", "Remove line") + " " + (i + 1)
                            }
                            onClick={() => {
                              setRows(rows.filter((x) => x.key !== row.key));
                              setError("");
                            }}
                          >
                            <Trash2 aria-hidden />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <button
                className="sales-plus"
                type="button"
                onClick={() =>
                  setRows([...rows, emptyQuoteRow(next.current++)])
                }
              >
                <Plus aria-hidden />
                {t("เพิ่มสินค้า", "Add product")}
              </button>
              <QuoteAmount total={preview.total} />
            </>
          ) : (
            <p>
              {t(
                "เพิ่มรายการสินค้าในหน้าร่างหลังบันทึก",
                "Add line items after saving the draft.",
              )}
            </p>
          )}
        </section>
        {additional.length > 0 && (
          <details className="ag-card sales-more">
            <summary>
              {t(
                "ข้อมูลเพิ่มเติม · RFQ เงื่อนไขการส่งมอบ และผู้รับผิดชอบ",
                "More details · RFQ, delivery terms and owner",
              )}
            </summary>
            <div>
              {additional.map((item) => (
                <FieldInput key={item.source} field={item} />
              ))}
            </div>
          </details>
        )}
        {error && (
          <p role="alert" className="ddc-banner-error">
            {error}
          </p>
        )}
        <div className="ag-card sales-quote-actions">
          <span>
            {t(
              "ตรวจสอบร่างและส่งอนุมัติได้หลังบันทึก",
              "Review and submit for approval after saving.",
            )}
          </span>
          <Link to="/quotations">{t("ยกเลิก", "Cancel")}</Link>
          <button type="submit" className="ag-primary">
            <Save aria-hidden />
            {saving
              ? t("กำลังบันทึก…", "Saving…")
              : t("บันทึกร่าง", "Save draft")}
          </button>
        </div>
      </fieldset>
    </Form>
  );
}

function QuoteAmount({ total }: { total: number | null }) {
  const currency = useWatch({ name: "currency" });
  const t = useText();
  const locale = useDdcLocale();
  return (
    <div className="sales-quote-total">
      {t("รวมก่อน VAT", "Total before VAT")}
      <strong>{formatMoney(total, locale, currency)}</strong>
    </div>
  );
}
