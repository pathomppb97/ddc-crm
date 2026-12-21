import { useState } from "react";
import { Minus, Plus, LocateFixed } from "lucide-react";
import { useDdcLocale } from "../ui/labels";
import provinces from "./provinces.json";
import "./coverage.css";

import { provinceName } from "./provinceNames";

export function ProvinceMap({
  counts,
  onSelect,
  selected = "",
}: {
  counts: Record<string, number>;
  onSelect?: (name: string) => void;
  selected?: string;
}) {
  const lang = useDdcLocale();
  const [zoom, setZoom] = useState(1);
  const values = new Map<string, number>();
  for (const [name, count] of Object.entries(counts)) {
    const key = provinceName(name);
    if (key) values.set(key, (values.get(key) ?? 0) + count);
  }
  const focus = provinces.find((p) => p.th === selected);
  const [cx, cy] = focus?.xy ?? [278, 320];
  const markers: typeof provinces = [];
  const ranked = provinces
    .filter((p) => values.get(p.th))
    .sort(
      (a, b) =>
        Number(b.th === selected) - Number(a.th === selected) ||
        (values.get(b.th) ?? 0) - (values.get(a.th) ?? 0),
    );
  for (const p of ranked) {
    if (
      markers.length < 8 &&
      markers.every(
        (q) => Math.hypot(p.xy[0] - q.xy[0], p.xy[1] - q.xy[1]) > 47 / zoom,
      )
    )
      markers.push(p);
  }
  const choose = (name: string) => onSelect?.(selected === name ? "" : name);
  return (
    <div className="ag-geo">
      <svg
        viewBox={`${Math.max(0, Math.min(550 - 550 / zoom, cx - 275 / zoom))} ${Math.max(0, Math.min(700 - 700 / zoom, cy - 350 / zoom))} ${550 / zoom} ${700 / zoom}`}
        aria-label={
          lang === "th" ? "แผนที่ลูกค้าตามจังหวัด" : "Customers by province"
        }
      >
        {provinces.map((p) => {
          const n = values.get(p.th) ?? 0;
          const text = p[lang] + " · " + n;
          return (
            <path
              key={p.th}
              d={p.d}
              aria-label={text}
              role={onSelect ? "button" : undefined}
              tabIndex={onSelect && n ? 0 : undefined}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  choose(p.th);
                }
              }}
              onClick={() => choose(p.th)}
              fill={
                p.th === selected || (!onSelect && n)
                  ? "#00532c"
                  : n >= 50
                    ? "#006732"
                    : n >= 10
                      ? "#58bb6a"
                      : n
                        ? "#b3e6a5"
                        : "#e3efde"
              }
              stroke="white"
              strokeWidth={0.95 / zoom}
            >
              <title>{text}</title>
            </path>
          );
        })}
        {markers.map((p) => (
          <g
            key={p.th}
            pointerEvents="none"
            transform={`translate(${p.xy.join(" ")}) scale(${1 / zoom})`}
          >
            <path
              d="M0 4 Q-21 -16 -21 -26 A21 21 0 1 1 21 -26 Q21 -16 0 4Z"
              fill="#006437"
              stroke="#fff"
              strokeWidth="2"
            />
            <text
              y="-20"
              fill="white"
              textAnchor="middle"
              fontSize="18"
              fontWeight="700"
            >
              {values.get(p.th)}
            </text>
          </g>
        ))}
      </svg>
      <div className="ag-map-tools">
        <button
          type="button"
          aria-label="Zoom in"
          disabled={zoom >= 4}
          onClick={() => setZoom(zoom * 2)}
        >
          <Plus />
        </button>
        <button
          type="button"
          aria-label="Zoom out"
          disabled={zoom === 1}
          onClick={() => setZoom(zoom / 2)}
        >
          <Minus />
        </button>
        <button
          type="button"
          aria-label="Reset map"
          onClick={() => {
            setZoom(1);
            onSelect?.("");
          }}
        >
          <LocateFixed />
        </button>
      </div>
      <a
        className="ag-map-credit"
        href="https://github.com/GeoThai/boundaries"
        target="_blank"
        rel="noreferrer"
      >
        GeoThai, from OCHA COD-AB and the Royal Thai Survey Department
      </a>
    </div>
  );
}
