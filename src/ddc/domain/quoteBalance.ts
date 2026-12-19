import type { FulfillmentOrder } from "./fulfillment.ts";
import type { Row } from "./followUp.ts";

export function quoteBalance(
  q: Row,
  items: Row[],
  products: Row[],
  orders: FulfillmentOrder[],
) {
  if (
    q.status !== "accepted" ||
    !q.quotation_no ||
    !Number.isSafeInteger(q.revision) ||
    q.company_id == null
  )
    throw Error("ต้องใช้ใบเสนอราคาฉบับตอบรับ");
  const used = new Map<string, number>();
  for (const o of orders) {
    if (o.quotation?.id !== String(q.id)) continue;
    for (const l of o.lines)
      used.set(l.id, (used.get(l.id) ?? 0) + Math.round(l.orderedQty * 1000));
  }
  const rows = items.filter((l) => String(l.quotation_id) === String(q.id));
  if (!rows.length) throw Error("ไม่พบรายการเสนอราคา");
  return rows.map((l) => {
    const id = String(l.id),
      part = products.find(
        (p) => String(p.id) === String(l.product_id),
      )?.part_number,
      qty = Number(l.quantity);
    if (
      typeof part !== "string" ||
      !part.trim() ||
      typeof l.uom !== "string" ||
      !l.uom.trim() ||
      !Number.isFinite(qty) ||
      qty <= 0 ||
      qty !== Number(qty.toFixed(3))
    )
      throw Error("ตรวจรหัสสินค้า หน่วย และจำนวนในใบเสนอราคา");
    const left = (Math.round(qty * 1000) - (used.get(id) ?? 0)) / 1000;
    return { id, partNumber: part.trim(), unit: l.uom.trim(), left, qty };
  });
}
export function validateConversion(
  data: FulfillmentOrder,
  quotes: Row[],
  items: Row[],
  products: Row[],
  orders: FulfillmentOrder[],
) {
  const ref = data.quotation;
  const q = quotes.find((r) => String(r.id) === ref?.id);
  if (
    !ref ||
    !q ||
    String(q.company_id) !== data.companyId ||
    q.quotation_no !== ref.number ||
    q.revision !== ref.revision ||
    quotes.some(
      (r) =>
        r.quotation_no === ref.number &&
        r.id !== q.id &&
        Number(r.revision) >= ref.revision,
    )
  )
    throw Error("ตรวจลูกค้าและฉบับเสนอราคาล่าสุด");
  const rows = quoteBalance(q, items, products, orders);
  for (const line of data.lines) {
    const row = rows.find((x) => x.id === line.id);
    if (
      !row ||
      line.partNumber !== row.partNumber ||
      line.unit !== row.unit ||
      line.orderedQty > row.left
    )
      throw Error("รายการไม่ตรงหรือจำนวนเกินยอดคงเหลือ");
  }
  if (
    rows.some(
      (x) =>
        x.left > 0 &&
        data.lines.find((l) => l.id === x.id)?.orderedQty !== x.left,
    ) &&
    !ref.reason
  )
    throw Error("ระบุเหตุผลเมื่อแบ่งยอด");
}
