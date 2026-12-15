import type { DataProvider, Identifier } from "ra-core";
import { saveWorkspaceChanges } from "../providers/workspaceTransaction";

export function hasQuoteQuantity(value: unknown) {
  return (
    (typeof value === "number" || typeof value === "string") &&
    Number.isFinite(Number(value)) &&
    Number(value) > 0
  );
}

interface QuotationLine {
  quantity: number;
  description: string;
  product_id: Identifier | null;
  rfq_item_id?: Identifier;
  uom: string;
  unit_price: number;
  discount_percent: number;
  lead_time_days?: number | null;
  notes: string | null;
}

export async function saveQuotationLines(
  provider: DataProvider | null,
  quotationId: Identifier,
  previousMax: number,
  lines: QuotationLine[],
) {
  if (!lines.length) return;
  if (lines.some((line) => !hasQuoteQuantity(line.quantity))) {
    throw new Error(
      "กรุณาระบุจำนวนที่มากกว่า 0 ทุกรายการ / Enter a positive quantity for every line.",
    );
  }
  await saveWorkspaceChanges(provider, async (tx) => {
    // Validate the latest local snapshot inside the queue, before creating any rows.
    if (typeof provider?.runWorkspaceTransaction === "function") {
      const existing = await tx.getList("quotation_items", {
        pagination: { page: 1, perPage: Number.MAX_SAFE_INTEGER },
        filter: { quotation_id: quotationId },
        sort: { field: "line_no", order: "ASC" },
      });
      const latestMax = existing.data.reduce(
        (max, line) => Math.max(max, Number(line.line_no) || 0),
        0,
      );
      const linkedItems = new Set(
        existing.data
          .filter((row) => row.rfq_item_id != null)
          .map((row) => String(row.rfq_item_id)),
      );
      if (
        latestMax !== previousMax ||
        lines.some(
          (line) =>
            line.rfq_item_id != null &&
            linkedItems.has(String(line.rfq_item_id)),
        )
      ) {
        throw new Error(
          "รายการในใบเสนอราคาเปลี่ยนแล้ว กรุณาโหลดหน้าใหม่ก่อนบันทึก / Quotation lines changed. Reload before saving.",
        );
      }
    }
    for (const [index, line] of lines.entries()) {
      await tx.create("quotation_items", {
        data: {
          ...line,
          quotation_id: quotationId,
          line_no: previousMax + index + 1,
        },
      });
    }
  });
}
