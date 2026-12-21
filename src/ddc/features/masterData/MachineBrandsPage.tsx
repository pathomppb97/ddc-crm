import { useMemo, useState } from "react";
import { useGetIdentity, useGetList } from "ra-core";
import { Link } from "react-router";
import {
  CircleCheck,
  CircleOff,
  Factory,
  Pencil,
  Plus,
  SearchX,
  Tag,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { isSuperAdmin } from "../../layout/navAccess";
import { useText } from "../fulfillment/presentation";
import {
  filterMachineBrands,
  mergeMachineBrands,
  type BrandRow,
  type MachineBrand,
  type MachineModelRow,
  type ManufacturerRow,
} from "./machineBrands";

const ALL = { page: 1, perPage: 5000 };
const BY_NAME = { field: "name", order: "ASC" as const };

/**
 * "แบรนด์เครื่องจักร": one admin page for the overlapping manufacturers and
 * brands tables. Editing stays on the existing record screens; only
 * super_admin sees the edit and create buttons.
 */
export const MachineBrandsPage = () => {
  const t = useText();
  const { identity } = useGetIdentity();
  const canEdit = isSuperAdmin(identity?.roleKey);
  const [query, setQuery] = useState("");
  const makers = useGetList<ManufacturerRow & { id: string | number }>(
    "manufacturers",
    { pagination: ALL, sort: BY_NAME },
  );
  const brands = useGetList<BrandRow & { id: string | number }>("brands", {
    pagination: ALL,
    sort: BY_NAME,
  });
  const models = useGetList<MachineModelRow & { id: string | number }>(
    "machine_models",
    { pagination: ALL, sort: { field: "id", order: "ASC" } },
  );
  const rows = useMemo(
    () =>
      mergeMachineBrands(
        makers.data ?? [],
        brands.data ?? [],
        models.data ?? [],
      ),
    [makers.data, brands.data, models.data],
  );
  const visible = filterMachineBrands(rows, query);
  const pending = makers.isPending || brands.isPending;
  const failed = makers.error || brands.error;

  return (
    <section className="flex flex-col gap-4 py-2">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="ddc-register-title text-xl font-semibold">
            {t("แบรนด์เครื่องจักร", "Machine brands")}
            {!pending && <span>{rows.length.toLocaleString()}</span>}
          </h1>
          <p className="text-sm text-muted-foreground">
            {t(
              "รวมผู้ผลิตเครื่องจักรและแบรนด์เดิมไว้ในที่เดียว ใช้กับรุ่นรถและแค็ตตาล็อก",
              "Machine makers and legacy brands in one list, used by models and the catalog",
            )}
          </p>
        </div>
        {canEdit ? (
          <Button
            className="min-h-11 gap-2"
            nativeButton={false}
            render={<Link to="/manufacturers/create" />}
          >
            <Plus aria-hidden="true" />
            {t("เพิ่มแบรนด์เครื่องจักร", "Add machine brand")}
          </Button>
        ) : null}
      </header>
      <Input
        type="search"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder={t(
          "ค้นหาชื่อ รหัส หรือประเทศ",
          "Search name, code, country",
        )}
        aria-label={t("ค้นหาแบรนด์", "Search brands")}
        className="min-h-11 text-base"
      />
      {pending ? (
        <p className="ddc-empty" role="status">
          {t("กำลังโหลดแบรนด์…", "Loading brands…")}
        </p>
      ) : failed ? (
        <div className="ddc-empty" role="alert">
          {t("โหลดข้อมูลไม่สำเร็จ", "Brands could not be loaded")}
          <Button
            variant="outline"
            className="min-h-11"
            onClick={() => {
              void makers.refetch();
              void brands.refetch();
            }}
          >
            {t("ลองอีกครั้ง", "Retry")}
          </Button>
        </div>
      ) : !visible.length ? (
        <div className="ddc-empty" role="status">
          <SearchX aria-hidden="true" />
          <strong>
            {rows.length
              ? t("ไม่พบแบรนด์ที่ตรงกับคำค้น", "No matching brands")
              : t("ยังไม่มีแบรนด์เครื่องจักร", "No machine brands yet")}
          </strong>
        </div>
      ) : (
        <ul className="divide-y rounded-xl border bg-card">
          {visible.map((row) => (
            <BrandRowItem key={row.key} row={row} canEdit={canEdit} />
          ))}
        </ul>
      )}
    </section>
  );
};

MachineBrandsPage.path = "/machine-brands";

function BrandRowItem({
  row,
  canEdit,
}: {
  row: MachineBrand;
  canEdit: boolean;
}) {
  const t = useText();
  const editTo =
    row.manufacturerId != null
      ? `/manufacturers/${encodeURIComponent(String(row.manufacturerId))}`
      : `/brands/${encodeURIComponent(String(row.brandId))}`;
  return (
    <li className="grid gap-2 p-4 md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_auto] md:items-center">
      <div className="min-w-0">
        <p className="flex items-center gap-2 font-semibold">
          {row.manufacturerId != null ? (
            <Factory className="size-4 shrink-0" aria-hidden="true" />
          ) : (
            <Tag className="size-4 shrink-0" aria-hidden="true" />
          )}
          <span className="truncate">{row.name}</span>
        </p>
        <p className="text-sm text-muted-foreground">
          {[
            row.country,
            row.brandCode ? `${t("รหัส", "Code")} ${row.brandCode}` : null,
            row.manufacturerId == null
              ? t("แบรนด์สินค้าเดิม", "Legacy product brand")
              : null,
          ]
            .filter(Boolean)
            .join(" · ") || "—"}
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span
          className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${
            row.active
              ? "bg-emerald-100 text-emerald-900"
              : "bg-muted text-muted-foreground"
          }`}
        >
          {row.active ? (
            <CircleCheck className="size-3.5" aria-hidden="true" />
          ) : (
            <CircleOff className="size-3.5" aria-hidden="true" />
          )}
          {row.active ? t("ใช้งาน", "Active") : t("ไม่ใช้งาน", "Inactive")}
        </span>
        <span className="text-muted-foreground">
          {t(`${row.modelCount} รุ่นรถ`, `${row.modelCount} models`)}
        </span>
      </div>
      {canEdit ? (
        <Button
          variant="outline"
          className="min-h-11 gap-2 md:justify-self-end"
          nativeButton={false}
          render={
            <Link
              to={editTo}
              aria-label={t(`แก้ไข ${row.name}`, `Edit ${row.name}`)}
            />
          }
        >
          <Pencil aria-hidden="true" />
          {t("แก้ไข", "Edit")}
        </Button>
      ) : null}
    </li>
  );
}
