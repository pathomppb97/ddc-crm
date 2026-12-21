import { SalesLink } from "../desktop/SalesLink";
import { useDesktop } from "../desktop/useDesktop";
import { useContext, useMemo, useState } from "react";
import { Link } from "react-router";
import { QuoteOrderDraft } from "./QuoteOrderDraft";
import {
  DataProviderContext,
  useCanAccess,
  useGetIdentity,
  useGetList,
  useNotify,
  useRecordContext,
  useRedirect,
  useRefresh,
  useTranslate,
  type RaRecord,
} from "ra-core";
import { useQuery } from "@tanstack/react-query";
import {
  AlertTriangle,
  CheckCircle2,
  CopyPlus,
  Download,
  ListPlus,
  Send,
  XCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import {
  allowedManualTransitions,
  isEditable,
  REVISABLE_STATUSES,
  type QuotationStatus,
} from "../domain/quotationWorkflow";
import { hasPermission } from "../domain/permissions";
import { QUOTATION_STATUS_CHOICES } from "../resources/salesResources";
import { useDdcLocale, useLabel } from "../ui/labels";
import { errorMessage, useDdcDataProvider } from "./useDdcDataProvider";
import { QuotationMultiLineEditor } from "./QuotationMultiLineEditor";
import { hasQuoteQuantity, saveQuotationLines } from "./quotationBatch";

export const isQuotationLocked = (record: RaRecord) =>
  !isEditable(record.status as QuotationStatus);

/** Submission, approval, RFQ completeness import, customer status and revision of a quotation. */
export const QuotationWorkflowPanel = () => {
  const desktop = useDesktop();
  const record = useRecordContext();
  const dataProvider = useDdcDataProvider();
  const provider = useContext(DataProviderContext);
  const translate = useTranslate();
  const locale = useDdcLocale();
  const label = useLabel();
  const notify = useNotify();
  const refresh = useRefresh();
  const redirect = useRedirect();
  const { identity } = useGetIdentity();
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState(false);
  const [multiLineOpen, setMultiLineOpen] = useState(false);

  const { canAccess: canEdit } = useCanAccess({
    resource: "quotations",
    action: "edit",
    record,
  });
  const { data: access } = useQuery({
    queryKey: ["ddc", "access"],
    queryFn: () => dataProvider.getMyAccess(),
  });
  const { data: pending = [] } = useGetList(
    "quotation_approvals",
    {
      filter: { quotation_id: record?.id, status: "pending" },
      pagination: { page: 1, perPage: 20 },
      sort: { field: "id", order: "ASC" },
    },
    { enabled: record?.status === "pending_approval" },
  );
  const {
    data: quoteLines = [],
    isPending: loadingLines,
    isError: linesError,
  } = useGetList(
    "quotation_items",
    {
      filter: { quotation_id: record?.id },
      pagination: { page: 1, perPage: Number.MAX_SAFE_INTEGER },
      sort: { field: "line_no", order: "ASC" },
    },
    { enabled: record?.id != null },
  );
  const { data: rfqLines = [] } = useGetList(
    "rfq_items",
    {
      filter: { rfq_id: record?.rfq_id },
      pagination: { page: 1, perPage: Number.MAX_SAFE_INTEGER },
      sort: { field: "line_no", order: "ASC" },
    },
    { enabled: record?.rfq_id != null },
  );

  const rfqById = useMemo(
    () => new Map(rfqLines.map((item) => [String(item.id), item])),
    [rfqLines],
  );

  const missingRfqItems = useMemo(() => {
    if (!rfqLines.length) return [];
    const quotedRfqIds = new Set(
      quoteLines
        .filter((line) => line.rfq_item_id != null)
        .map((line) => String(line.rfq_item_id)),
    );
    return rfqLines.filter((item) => !quotedRfqIds.has(String(item.id)));
  }, [rfqLines, quoteLines]);

  const mismatchedLines = useMemo(
    () =>
      quoteLines.filter((line) => {
        if (line.rfq_item_id == null || line.product_id == null) return false;
        const rfqItem = rfqById.get(String(line.rfq_item_id));
        return (
          rfqItem?.product_id != null &&
          String(rfqItem.product_id) !== String(line.product_id)
        );
      }),
    [quoteLines, rfqById],
  );

  const zeroPriceLines = useMemo(
    () => quoteLines.filter((line) => Number(line.unit_price) === 0),
    [quoteLines],
  );

  if (!record) return null;

  const status = record.status as QuotationStatus;
  const editable = isEditable(status);
  const canApprove = access
    ? hasPermission(access, "quotations", "approve")
    : false;
  const isSubmitter = String(record.submitted_by) === String(identity?.id);
  const myApproval = pending.find(
    (a) =>
      access?.administrator ||
      a.required_role_key == null ||
      a.required_role_key === access?.roleKey,
  );

  const missingCommercialTerms = [
    !record.valid_until
      ? locale === "th"
        ? "วันหมดอายุใบเสนอราคา"
        : "Valid until"
      : null,
    !record.payment_terms
      ? locale === "th"
        ? "เงื่อนไขการชำระเงิน"
        : "Payment terms"
      : null,
    !record.delivery_terms
      ? locale === "th"
        ? "เงื่อนไขการส่งมอบ"
        : "Delivery terms"
      : null,
  ].filter(Boolean) as string[];

  const run = async (action: () => Promise<unknown>, success: string) => {
    setBusy(true);
    try {
      await action();
      notify(success, { type: "success" });
      setComment("");
      refresh();
    } catch (error) {
      notify(errorMessage(error), { type: "error" });
    } finally {
      setBusy(false);
    }
  };

  const missingQuantities = missingRfqItems.filter(
    (item) => !hasQuoteQuantity(item.quantity),
  );
  const importMissingFromRfq = async () => {
    if (!missingRfqItems.length) return;
    const previousMax = quoteLines.reduce(
      (max, line) => Math.max(max, Number(line.line_no) || 0),
      0,
    );
    const lines = missingRfqItems.map((item, index) => {
      const specNote = item.requested_specification
        ? `ข้อกำหนด RFQ: ${item.requested_specification}`
        : "";
      const priceNote =
        item.target_price == null
          ? "ดึงจาก RFQ: กรุณาตรวจสอบและกรอกราคาต่อหน่วยก่อนส่งอนุมัติ"
          : "";
      return {
        product_id: item.product_id ?? null,
        rfq_item_id: item.id,
        description: item.description || `รายการที่ ${previousMax + index + 1}`,
        quantity: Number(item.quantity),
        uom: item.uom || "pcs",
        unit_price:
          item.target_price != null && Number(item.target_price) >= 0
            ? Number(item.target_price)
            : 0,
        discount_percent: 0,
        notes: [specNote, priceNote].filter(Boolean).join("\n") || null,
      };
    });
    await saveQuotationLines(provider, record.id, previousMax, lines);
  };

  const statusLabel = (value: string) =>
    label(QUOTATION_STATUS_CHOICES.find((c) => c.id === value)?.label);

  return (
    <Card>
      <CardContent className="flex flex-col gap-3 pt-1">
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
          <div>
            <span className="text-muted-foreground">
              {translate("ddc.quotation.workflow")}:{" "}
            </span>
            <span className="font-semibold text-foreground">
              {statusLabel(status)}
            </span>
            {!editable ? (
              <span className="ml-2 text-xs text-muted-foreground">
                ({translate("ddc.quotation.locked_hint")})
              </span>
            ) : null}
          </div>
          <span className="text-xs text-muted-foreground tabular-nums">
            {locale === "th"
              ? `รายการในใบเสนอราคา ${quoteLines.length} รายการ`
              : `${quoteLines.length} quotation lines`}
          </span>
        </div>

        {desktop && (
          <div className="flex flex-wrap gap-2 empty:hidden">
            <SalesLink
              resource="companies"
              id={record.company_id}
              label={locale === "th" ? "ดูลูกค้า" : "View customer"}
            />
            <SalesLink
              resource="contacts"
              id={record.contact_id}
              label={locale === "th" ? "ดูผู้ติดต่อ" : "View contact"}
            />
            <SalesLink
              resource="deals"
              id={record.deal_id}
              label={locale === "th" ? "ดูดีล" : "View deal"}
            />
            <SalesLink
              resource="rfqs"
              id={record.rfq_id}
              label={locale === "th" ? "ดู RFQ" : "View RFQ"}
            />
          </div>
        )}
        {status === "accepted" &&
          !linesError &&
          !loadingLines &&
          !mismatchedLines.length && (
            <QuoteOrderDraft
              key={record.id}
              quote={record}
              items={quoteLines}
            />
          )}
        {/* Critical Integrity Guard: Product vs RFQ Mismatch on existing lines */}
        {mismatchedLines.length > 0 && (
          <div
            role="alert"
            className="ddc-banner-error flex items-start gap-2 rounded-lg p-3 text-xs font-medium"
          >
            <AlertTriangle
              className="mt-0.5 size-4 shrink-0"
              aria-hidden="true"
            />
            <span>
              {locale === "th"
                ? `พบรายการที่รหัสสินค้าไม่ตรงกับรายการ RFQ (ลำดับที่ ${mismatchedLines.map((l) => l.line_no).join(", ")}) กรุณาคลิกแก้ไขให้ตรงก่อนส่งลูกค้า`
                : `Product does not match the linked RFQ item on line(s) ${mismatchedLines.map((l) => l.line_no).join(", ")}. Review before sending to the customer.`}
            </span>
          </div>
        )}

        {/* Missing RFQ Items Alert + 1-Click Complete Import */}
        {editable &&
          !loadingLines &&
          !linesError &&
          missingRfqItems.length > 0 && (
            <div className="ddc-banner-warning flex flex-wrap items-center justify-between gap-3 rounded-lg p-3 text-xs">
              <div className="flex items-start gap-2 font-medium">
                <AlertTriangle
                  className="mt-0.5 size-4 shrink-0"
                  aria-hidden="true"
                />
                <span>
                  {locale === "th"
                    ? `ยังขาดรายการจาก RFQ ที่เชื่อมอยู่อีก ${missingRfqItems.length} รายการ (เพื่อป้องกันข้อมูลตกหล่นจากคำขอของลูกค้า)`
                    : `${missingRfqItems.length} line(s) from the linked RFQ are not yet on this quotation.`}
                </span>
              </div>
              {missingQuantities.length > 0 && (
                <p role="alert" className="basis-full text-sm">
                  {locale === "th"
                    ? "กรุณาแก้จำนวนใน RFQ ให้มากกว่า 0 ก่อนนำเข้า รายการ "
                    : "Enter a positive quantity in the RFQ before importing lines "}
                  {missingQuantities
                    .map((item) => item.line_no ?? item.id)
                    .join(", ")}
                  {" · "}
                  <Link
                    to={`/rfqs/${encodeURIComponent(record.rfq_id)}/show`}
                    className="font-semibold underline"
                  >
                    {locale === "th" ? "เปิด RFQ" : "Open RFQ"}
                  </Link>
                </p>
              )}
              {canEdit && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={busy || missingQuantities.length > 0}
                  onClick={() =>
                    run(
                      importMissingFromRfq,
                      locale === "th"
                        ? `นำเข้ารายการจาก RFQ ครบ ${missingRfqItems.length} รายการแล้ว กรุณาตรวจสอบราคาต่อหน่วย`
                        : `Imported ${missingRfqItems.length} missing RFQ lines. Review unit prices.`,
                    )
                  }
                >
                  <Download className="size-3.5" aria-hidden="true" />
                  {locale === "th"
                    ? `ดึงรายการจาก RFQ ที่ยังขาด (${missingRfqItems.length})`
                    : `Import missing RFQ lines (${missingRfqItems.length})`}
                </Button>
              )}
            </div>
          )}

        {/* Advisory completeness checks for editable quotations */}
        {editable &&
          (zeroPriceLines.length > 0 || missingCommercialTerms.length > 0) && (
            <div className="ddc-banner-info space-y-1 rounded-lg px-3.5 py-2.5 text-xs">
              {zeroPriceLines.length > 0 && (
                <p className="font-medium">
                  {locale === "th"
                    ? `ตรวจสอบราคา: มี ${zeroPriceLines.length} รายการที่ราคาต่อหน่วยเป็น 0 (ลำดับ ${zeroPriceLines.map((l) => l.line_no).join(", ")})`
                    : `Price check: ${zeroPriceLines.length} line(s) have unit price 0 (line ${zeroPriceLines.map((l) => l.line_no).join(", ")}).`}
                </p>
              )}
              {missingCommercialTerms.length > 0 && (
                <p>
                  {locale === "th"
                    ? `เงื่อนไขการค้าที่ยังไม่กรอก: ${missingCommercialTerms.join(", ")}`
                    : `Commercial terms not filled yet: ${missingCommercialTerms.join(", ")}`}
                </p>
              )}
            </div>
          )}

        <div className="flex flex-wrap gap-2">
          {canEdit && editable ? (
            <>
              <Button
                type="button"
                variant="outline"
                disabled={busy}
                onClick={() => setMultiLineOpen((open) => !open)}
              >
                <ListPlus className="size-4" aria-hidden="true" />
                {locale === "th"
                  ? "เพิ่มหลายรายการพร้อมกัน"
                  : "Add multiple lines"}
              </Button>
              <Button
                disabled={busy}
                onClick={() =>
                  run(
                    () => dataProvider.submitQuotation(record.id),
                    "ddc.quotation.submitted",
                  )
                }
              >
                <Send className="size-4" aria-hidden="true" />
                {translate("ddc.quotation.submit")}
              </Button>
            </>
          ) : null}
          {canEdit
            ? allowedManualTransitions(status).map((next) => (
                <Button
                  key={next}
                  variant={
                    next === "cancelled" || next === "declined"
                      ? "outline"
                      : "secondary"
                  }
                  disabled={busy}
                  onClick={() =>
                    run(
                      () => dataProvider.setQuotationStatus(record.id, next),
                      "ddc.quotation.status_changed",
                    )
                  }
                >
                  {translate("ddc.quotation.mark_as", {
                    status: statusLabel(next),
                  })}
                </Button>
              ))
            : null}
          {canEdit && REVISABLE_STATUSES.includes(status) ? (
            <Button
              variant="outline"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                try {
                  const revision = await dataProvider.createQuotationRevision(
                    record.id,
                  );
                  notify("ddc.quotation.revised", { type: "success" });
                  redirect(`/quotations/${revision.id}/show`);
                } catch (error) {
                  notify(errorMessage(error), { type: "error" });
                } finally {
                  setBusy(false);
                }
              }}
            >
              <CopyPlus className="size-4" aria-hidden="true" />
              {translate("ddc.quotation.revise")}
            </Button>
          ) : null}
        </div>
        {canEdit && editable && multiLineOpen ? (
          <QuotationMultiLineEditor
            quotationId={record.id}
            currency={String(record.currency || "THB")}
            existingMaxLineNo={quoteLines.reduce(
              (max, line) => Math.max(max, Number(line.line_no) || 0),
              0,
            )}
            existingTotal={quoteLines.reduce(
              (sum, line) => sum + Number(line.line_total ?? 0),
              0,
            )}
            onClose={() => setMultiLineOpen(false)}
          />
        ) : null}

        {status === "pending_approval" && canApprove && myApproval ? (
          <div className="flex flex-col gap-2 rounded-lg border border-border bg-muted/40 p-3.5">
            <p className="text-sm font-medium">
              {translate("ddc.quotation.your_decision")}
            </p>
            {isSubmitter ? (
              <p className="text-sm text-muted-foreground">
                {translate("ddc.quotation.self_approval_hint")}
              </p>
            ) : null}
            <Textarea
              value={comment}
              onChange={(event) => setComment(event.target.value)}
              placeholder={translate("ddc.quotation.comment_placeholder")}
              aria-label={translate("ddc.quotation.comment_placeholder")}
            />
            <div className="flex gap-2">
              <Button
                disabled={busy}
                onClick={() =>
                  run(
                    () =>
                      dataProvider.decideQuotationApproval(
                        myApproval.id,
                        "approved",
                        comment || undefined,
                      ),
                    "ddc.quotation.approved",
                  )
                }
              >
                <CheckCircle2 className="size-4" aria-hidden="true" />
                {translate("ddc.quotation.approve")}
              </Button>
              <Button
                variant="destructive"
                disabled={busy || !comment.trim()}
                onClick={() =>
                  run(
                    () =>
                      dataProvider.decideQuotationApproval(
                        myApproval.id,
                        "rejected",
                        comment,
                      ),
                    "ddc.quotation.rejected",
                  )
                }
              >
                <XCircle className="size-4" aria-hidden="true" />
                {translate("ddc.quotation.reject")}
              </Button>
            </div>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
};
