import { useMemo, useState } from "react";
import { ChevronDown } from "lucide-react";
import { Link } from "react-router";
import { Button } from "@/components/ui/button";
import type {
  DashboardLineItem,
  DashboardLineOrder,
} from "../domain/dashboardEvidenceTypes";
import { lineItemUnit } from "../domain/dashboardSalesTrend";
import { useText, type Translate } from "./fulfillment/presentation";

type Product = {
  total: number;
  sources: { order: DashboardLineOrder; item: DashboardLineItem }[];
};

function groupProducts(orders: DashboardLineOrder[]) {
  const groups = new Map<
    string,
    { total: number; products: Map<string, Product> }
  >();
  let lines = 0;
  for (const order of orders) {
    for (const item of order.lines) {
      const unit = lineItemUnit(item);
      const group = groups.get(unit) ?? {
        total: 0,
        products: new Map<string, Product>(),
      };
      const product: Product = group.products.get(item.partNumber) ?? {
        total: 0,
        sources: [],
      };
      // Fulfillment quantities have up to three decimal places.
      const qty = Math.round(item.orderedQty * 1000);
      product.total += qty;
      product.sources.push({ order, item });
      group.total += qty;
      group.products.set(item.partNumber, product);
      groups.set(unit, group);
      lines++;
    }
  }
  return { groups, lines };
}

function unitLabel(unit: string, t: Translate) {
  if (unit === "blade") return t("ใบ", "blades");
  if (unit === "pcs") return t("ชิ้น", "pcs");
  if (unit === "set") return t("ชุด", "sets");
  return unit;
}

export function DashboardLineProducts({
  orders,
  unresolved,
  period,
}: {
  orders: DashboardLineOrder[];
  unresolved: number;
  period: string;
}) {
  const t = useText();
  const fmt = (value: number) =>
    value.toLocaleString(t("th-TH", "en-GB"), { maximumFractionDigits: 3 });
  const { groups, lines } = useMemo(() => groupProducts(orders), [orders]);
  const [choice, setChoice] = useState("");
  const [showAll, setShowAll] = useState(false);
  const units = [...groups.keys()].sort();
  const unit = groups.has(choice) ? choice : (units[0] ?? "");
  const products = [...(groups.get(unit)?.products ?? [])].sort(
    ([a, x], [b, y]) => y.total - x.total || a.localeCompare(b),
  );
  const max = products[0]?.[1].total ?? 1;

  return (
    <>
      <p className="text-xs text-muted-foreground">
        {t("ตามวันที่รับออเดอร์", "By order date")} · {period}
      </p>
      {unresolved > 0 && (
        <p className="text-xs">
          {t(
            "ไม่รวมรายการที่ยังระบุลูกค้าหรือกลุ่มสินค้าไม่ได้",
            "Excluded lines with an unverified customer or product family",
          )}{" "}
          · {fmt(unresolved)}
        </p>
      )}
      {!lines ? (
        <p role="status" className="text-sm text-muted-foreground">
          {t(
            "ไม่พบสินค้าที่ลูกค้าสั่งตามตัวกรองนี้",
            "No customer order lines match these filters.",
          )}
        </p>
      ) : (
        <>
          <div className="space-y-2">
            <p className="text-sm">
              <strong className="tabular-nums">{fmt(orders.length)}</strong>{" "}
              {t("ออเดอร์", "orders")} · {fmt(lines)} {t("รายการ", "lines")}
            </p>
            <div
              className="flex flex-wrap gap-1.5"
              role="group"
              aria-label={t("เลือกหน่วยสั่งซื้อ", "Select order unit")}
            >
              {units.map((key) => (
                <button
                  type="button"
                  key={key}
                  className="min-w-0 flex-auto break-words rounded-md border px-2 py-2 text-sm font-semibold tabular-nums hover:bg-muted aria-pressed:border-primary aria-pressed:bg-primary/10 aria-pressed:text-primary"
                  aria-pressed={key === unit}
                  onClick={() => {
                    setChoice(key);
                    setShowAll(false);
                  }}
                >
                  {fmt(groups.get(key)!.total / 1000)} {unitLabel(key, t)}
                </button>
              ))}
            </div>
          </div>
          <ol className="space-y-3">
            {products
              .slice(0, showAll ? undefined : 8)
              .map(([part, product]) => (
                <li key={JSON.stringify([unit, part])}>
                  <details className="group">
                    <summary className="grid cursor-pointer gap-1 rounded-sm text-sm hover:bg-muted/50">
                      <span className="flex items-center gap-2">
                        <ChevronDown
                          aria-hidden="true"
                          className="size-3.5 shrink-0 text-muted-foreground group-open:rotate-180"
                        />
                        <span className="min-w-0 flex-1 break-words leading-snug">
                          {part}
                        </span>
                        <strong className="tabular-nums">
                          {fmt(product.total / 1000)} {unitLabel(unit, t)}
                        </strong>
                      </span>
                      <span
                        aria-hidden="true"
                        className="block h-2 overflow-hidden rounded-sm bg-muted"
                      >
                        <span
                          className="block h-full rounded-sm bg-primary"
                          style={{ width: (product.total / max) * 100 + "%" }}
                        />
                      </span>
                    </summary>
                    <ul className="mt-1 divide-y text-xs">
                      {product.sources.map(({ order, item }) => (
                        <li
                          key={JSON.stringify([order.id, item.id])}
                          className="space-y-1 py-2"
                        >
                          <Link
                            className="break-words text-primary underline underline-offset-2"
                            to={`/fulfillment?order=${encodeURIComponent(order.id)}`}
                          >
                            {order.customerName}
                          </Link>
                          <p className="tabular-nums">
                            {order.orderDate} · {fmt(item.orderedQty)}{" "}
                            {unitLabel(unit, t)}
                            {order.stage === "on_hold" &&
                              t(" · พักงาน", " · On hold")}
                          </p>
                        </li>
                      ))}
                    </ul>
                  </details>
                </li>
              ))}
          </ol>
          {products.length > 8 && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              aria-expanded={showAll}
              onClick={() => setShowAll(!showAll)}
            >
              {showAll
                ? t("แสดง 8 อันดับแรก", "Show top 8")
                : t(
                    `ดูสินค้าทั้ง ${fmt(products.length)} รายการ`,
                    `Show all ${fmt(products.length)} products`,
                  )}
            </Button>
          )}
        </>
      )}
    </>
  );
}
