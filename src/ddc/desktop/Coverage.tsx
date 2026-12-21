import { useState } from "react";
import { CanAccess, useGetList, type RaRecord } from "ra-core";
import { Link, Navigate } from "react-router";
import {
  ChartNoAxesColumn,
  ChevronLeft,
  ChevronRight,
  Layers,
  MapPin,
  Plus,
  Store,
  Users,
} from "lucide-react";
import { useDesktop } from "./useDesktop";
import { useText } from "../features/fulfillment/presentation";
import { provinceName } from "./provinceNames";
import { ProvinceMap } from "./ProvinceMap";

export function Coverage() {
  const desktop = useDesktop();
  return desktop ? (
    <CanAccess
      resource="companies"
      action="list"
      accessDenied={<Navigate to="/" replace />}
    >
      <Territory />
    </CanAccess>
  ) : (
    <Navigate to="/companies" replace />
  );
}
function Territory() {
  const t = useText();
  const {
    data = [],
    isPending,
    error,
    refetch,
  } = useGetList<RaRecord>("companies", {
    pagination: { page: 1, perPage: 100000 },
    sort: { field: "name", order: "ASC" },
  });
  const [province, pick] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const choose = (s: string) => {
    pick(s);
    setPage(0);
  };
  const counts: Record<string, number> = {};
  for (const row of data) {
    const name = provinceName(row.province);
    if (name) counts[name] = (counts[name] ?? 0) + 1;
  }
  const ranked = Object.entries(counts).sort((a, b) => b[1] - a[1]);
  const missing =
    data.length - Object.values(counts).reduce((a, b) => a + b, 0);
  const filtered = data.filter(
    (r) =>
      (!province || (provinceName(r.province) || "-") === province) &&
      [r.name, r.customer_code, r.province].some((x) =>
        String(x ?? "")
          .toLowerCase()
          .includes(search.trim().toLowerCase()),
      ),
  );
  const max = Math.max(0, Math.ceil(filtered.length / 5) - 1),
    index = Math.min(page, max);
  return (
    <div className="ag-layout">
      <header className="ag-head">
        <h1 className="ag-title" style={{ marginRight: 0 }}>
          {t("แผนที่พื้นที่การขาย", "Market coverage map")}
        </h1>
        <span className="mr-auto">{t("Market Coverage Map", "")}</span>
        <CanAccess resource="territories" action="create">
          <Link className="ag-primary" to="/territories/create">
            <Plus />
            {t("เพิ่มพื้นที่การขาย", "New territory")}
          </Link>
        </CanAccess>
      </header>
      {error ? (
        <button onClick={() => void refetch()}>
          {t("โหลดข้อมูลไม่สำเร็จ ลองใหม่", "Read failed. Retry")}
        </button>
      ) : isPending ? (
        <p role="status">{t("กำลังโหลด", "Loading")}</p>
      ) : (
        <div className="ag-coverage">
          <div className="ag-card ag-map">
            <ProvinceMap
              counts={counts}
              onSelect={choose}
              selected={province}
            />
            <aside>
              <h2 className="ag-caption">
                <Layers />
                {t("พื้นที่การขาย", "Coverage")}
              </h2>
              {["≥ 50", "10 – 49", "1 – 9", "0"].map((s, i) => (
                <p key={s}>
                  <i
                    style={{
                      background: ["#006732", "#58bb6a", "#b3e6a5", "#e3efde"][
                        i
                      ],
                    }}
                  />
                  {s} {t("ลูกค้า", "customers")}
                </p>
              ))}
            </aside>
          </div>
          <div className="ag-layout">
            <section className="ag-card">
              <h2 className="ag-caption">
                <ChartNoAxesColumn />
                {t("อันดับจังหวัดตามจำนวนลูกค้า", "Top provinces by customers")}
              </h2>
              {ranked.slice(0, 3).map(([name, n], i) => (
                <button
                  className="ag-rank"
                  key={name}
                  onClick={() => choose(name)}
                >
                  <b>{i + 1}</b>
                  <strong>{name}</strong>
                  <span>
                    {n} {t("ลูกค้า", "customers")}
                  </span>
                  <meter min={0} max={ranked[0][1]} value={n} />
                  {((100 * n) / data.length).toFixed(1)}%
                </button>
              ))}
              <button className="text-sm underline" onClick={() => choose("-")}>
                {t("ไม่สามารถระบุจังหวัดได้", "Unmapped")} · {missing}
              </button>
            </section>
            <section className="ag-card">
              <h2 className="ag-caption">
                <Users />
                {t("รายชื่อลูกค้าในพื้นที่การขาย", "Customer directory")}
              </h2>
              <div className="ag-flex">
                <MapPin />
                <select
                  aria-label={t("จังหวัด", "Province")}
                  value={province}
                  onChange={(e) => choose(e.target.value)}
                >
                  <option value="">
                    {t("จังหวัดทั้งหมด", "All provinces")}
                  </option>
                  {[...new Set([...Object.keys(counts), province])]
                    .sort()
                    .filter((x) => x && x !== "-")
                    .map((s) => (
                      <option key={s}>{s}</option>
                    ))}
                  <option value="-">{t("ไม่ระบุ", "Unmapped")}</option>
                </select>
                <input
                  type="search"
                  aria-label={t("ค้นหาลูกค้า", "Search customers")}
                  value={search}
                  placeholder={t("ค้นหาชื่อลูกค้า", "Customer name")}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(0);
                  }}
                />
              </div>
              <table className="ag-sheet">
                <thead>
                  <tr>
                    <th>{t("ลูกค้า", "Customer")}</th>
                    <th>{t("จังหวัด", "Province")}</th>
                    <th>{t("รหัสลูกค้า", "Customer ID")}</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.slice(index * 5, index * 5 + 5).map((row) => (
                    <tr key={row.id}>
                      <td>
                        <Link to={`/companies/${row.id}/show`}>
                          <Store size={18} />
                          {row.name || "#" + row.id}
                        </Link>
                      </td>
                      <td>
                        {row.province && !/^unknown$/i.test(row.province)
                          ? row.province
                          : "—"}
                      </td>
                      <td>{row.customer_code || "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <footer className="ag-flex">
                <span className="mr-auto">
                  {filtered.length ? index * 5 + 1 : 0}–
                  {Math.min(index * 5 + 5, filtered.length)} / {filtered.length}
                </span>
                <button
                  aria-label="Previous"
                  disabled={!index}
                  onClick={() => setPage(index - 1)}
                >
                  <ChevronLeft />
                </button>
                {index + 1} / {max + 1}
                <button
                  aria-label="Next"
                  disabled={index === max}
                  onClick={() => setPage(index + 1)}
                >
                  <ChevronRight />
                </button>
              </footer>
            </section>
          </div>
        </div>
      )}
    </div>
  );
}
