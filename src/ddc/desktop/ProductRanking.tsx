import { useState } from "react";
import { ArrowLeft, ChevronDown, ChevronRight } from "lucide-react";
import {
  customersOf,
  productMix,
  type MixGroup,
  type MixKey,
} from "../domain/productMix";
import { rankProducts, type RankBy } from "../domain/productRanking";
import type { TrendDocument } from "../domain/dashboardSalesTrend";
import { useText } from "../features/fulfillment/presentation";

type Group = MixGroup<TrendDocument>;

// Validated for colour-blind separation in this order; grey is always "Other".
const colors: Record<MixKey, string> = {
  base: "#00794f",
  chopper: "#f2a600",
  gear: "#257de0",
  fan: "#f47230",
  blade: "#6a4ce2",
  shear: "#ee7fac",
  other: "#8a9a93",
};
const count = (n: number) =>
  n.toLocaleString("en-US", { maximumFractionDigits: 4 });
const baht = (value: number, digits = 2) =>
  (value < 0 ? "−" : "") +
  "฿" +
  Math.abs(value).toLocaleString("en-US", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
const percent = (share: number | null) =>
  share === null ? "—" : (share * 100).toFixed(1) + "%";

const RADIUS = 40;
const LENGTH = 2 * Math.PI * RADIUS;

function Donut({
  groups,
  active,
  onHover,
  onSelect,
}: {
  groups: Group[];
  active: MixKey | null;
  onHover: (key: MixKey | null) => void;
  onSelect: (key: MixKey) => void;
}) {
  const t = useText();
  const shown = groups.find((g) => g.key === active);
  const total = groups.reduce((n, g) => n + Math.round(g.value * 100), 0) / 100;
  const slices = groups.filter((g) => g.share !== null);
  const gap = slices.length > 1 ? 0.8 : 0;
  return (
    <div className="ms-donut">
      {/* The list beside the chart offers the same actions to the keyboard. */}
      <svg viewBox="0 0 100 100" aria-hidden="true">
        {slices.map((g, i) => {
          const start = slices
            .slice(0, i)
            .reduce((n, s) => n + (s.share ?? 0) * LENGTH, 0);
          const length = Math.max(0.6, (g.share ?? 0) * LENGTH - gap);
          return (
            <circle
              key={g.key}
              cx="50"
              cy="50"
              r={RADIUS}
              fill="none"
              stroke={colors[g.key]}
              strokeWidth={active === g.key ? 19 : 16}
              strokeDasharray={`${length} ${LENGTH - length}`}
              strokeDashoffset={-start}
              transform="rotate(-90 50 50)"
              opacity={active && active !== g.key ? 0.35 : 1}
              data-group={g.key}
              onMouseEnter={() => onHover(g.key)}
              onMouseLeave={() => onHover(null)}
              onClick={() => onSelect(g.key)}
            />
          );
        })}
      </svg>
      <div>
        <span>{shown ? t(...shown.label) : t("รวมสุทธิ", "Net total")}</span>
        <strong>{baht(shown ? shown.value : total, 0)}</strong>
        {shown && <span>{percent(shown.share)}</span>}
      </div>
    </div>
  );
}

function Products({ rows, color }: { rows: TrendDocument[]; color: string }) {
  const t = useText();
  const [by, setBy] = useState<RankBy>("value");
  const [limit, setLimit] = useState(10);
  const products = rankProducts(rows, by);
  const amount = (p: (typeof products)[number]) =>
    Math.max(0, by === "value" ? (p.value ?? 0) : p.quantity);
  // Quantities are comparable only inside one unit.
  const longest = (unit: string) =>
    Math.max(
      ...products.filter((p) => by === "value" || p.unit === unit).map(amount),
    ) || 1;
  return (
    <>
      <div className="ms-rank-head">
        <span>
          {count(products.length)} {t("สินค้า", "products")}
        </span>
        <label>
          {t("เรียงตาม", "Sort by")}{" "}
          <select value={by} onChange={(e) => setBy(e.target.value as RankBy)}>
            <option value="value">{t("มูลค่า", "Value")}</option>
            <option value="quantity">{t("จำนวน", "Quantity")}</option>
          </select>
        </label>
      </div>
      <ol className="ms-rank">
        {products.slice(0, limit).map((p, i) => (
          <li key={p.key}>
            <details>
              <summary>
                <span>{i + 1}</span>
                <span className="ms-identity">
                  <b>{p.itemName || p.partNumber}</b>
                  <span>{p.partNumber}</span>
                </span>
                <span className="ms-number">
                  <b>{p.value === null ? "—" : baht(p.value)}</b>
                  <span>
                    {count(p.quantity)} {p.unit}
                  </span>
                </span>
                <ChevronDown size={16} aria-hidden="true" />
                <i className="ms-bar" aria-hidden="true">
                  <i
                    style={{
                      width: (100 * amount(p)) / longest(p.unit) + "%",
                      background: color,
                    }}
                  />
                </i>
              </summary>
              <div className="ms-buyers">
                <strong>{t("ลูกค้าที่ซื้อ", "Customers")}</strong>
                {customersOf(
                  rows.filter(
                    (r) =>
                      r.unit === p.unit &&
                      (r.partNumber || r.itemName) ===
                        (p.partNumber || p.itemName),
                  ),
                ).map((c) => (
                  <div key={c.name}>
                    <span>{c.name}</span>
                    <span>
                      {count(c.quantity)} {p.unit}
                    </span>
                    <b>{p.value === null ? "—" : baht(c.value)}</b>
                  </div>
                ))}
              </div>
            </details>
          </li>
        ))}
      </ol>
      {products.length > limit && (
        <button
          type="button"
          className="ms-more"
          onClick={() => setLimit((v) => v + 20)}
        >
          {t("ดูเพิ่ม", "Show more")} ({count(products.length - limit)})
        </button>
      )}
    </>
  );
}

/** Product groups of the selected month; choosing one opens its products. */
export function ProductRanking({ rows }: { rows: TrendDocument[] }) {
  const t = useText();
  const [selected, setSelected] = useState<MixKey | null>(null);
  const [hovered, setHovered] = useState<MixKey | null>(null);
  const groups = productMix(rows);
  const current = groups.find((g) => g.key === selected);
  const toggle = (key: MixKey) =>
    setSelected((now) => (now === key ? null : key));
  return (
    <div className="ms-mix">
      <section aria-label={t("สัดส่วนกลุ่มสินค้า", "Product group share")}>
        <Donut
          groups={groups}
          active={hovered ?? current?.key ?? null}
          onHover={setHovered}
          onSelect={toggle}
        />
        <ul className="ms-groups">
          {[...groups]
            .sort((a, b) => b.value - a.value)
            .map((g) => (
              <li key={g.key}>
                <button
                  type="button"
                  aria-pressed={g.key === current?.key}
                  onClick={() => toggle(g.key)}
                  onMouseEnter={() => setHovered(g.key)}
                  onMouseLeave={() => setHovered(null)}
                >
                  <i style={{ background: colors[g.key] }} aria-hidden="true" />
                  <span>{t(...g.label)}</span>
                  <b>{percent(g.share)}</b>
                  <span>{baht(g.value, 0)}</span>
                  <ChevronRight size={15} aria-hidden="true" />
                </button>
              </li>
            ))}
        </ul>
        {groups.some((g) => g.value < 0) && (
          <p>
            {t(
              "กลุ่มที่ยอดติดลบจากใบลดหนี้ไม่แสดงในวงกลม",
              "Groups below zero after credit notes are not drawn.",
            )}
          </p>
        )}
      </section>
      <section
        className="ms-products"
        aria-label={t("สินค้าในกลุ่ม", "Products in group")}
      >
        <div className="ms-mix-title">
          <h4>
            {current
              ? t(...current.label)
              : t("สินค้าขายดีทุกกลุ่ม", "Top products, all groups")}
          </h4>
          {current && (
            <button type="button" onClick={() => setSelected(null)}>
              <ArrowLeft size={15} aria-hidden="true" />
              {t("ทุกกลุ่ม", "All groups")}
            </button>
          )}
        </div>
        <Products
          key={current?.key ?? "all"}
          rows={current?.rows ?? rows}
          color={current ? colors[current.key] : "#00794f"}
        />
      </section>
    </div>
  );
}
