import { useMemo, useState } from "react";
import { useGetList, useTranslate } from "ra-core";
import { Link } from "react-router";
import { Package, Plus, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useDdcLocale } from "../../ui/labels";
import { partImages } from "../PartImages";

export const PartCatalogPage = () => {
  const locale = useDdcLocale();
  const translate = useTranslate();
  const [query, setQuery] = useState("");
  const [familyFilter, setFamilyFilter] = useState("all");

  const { data: products = [], isPending } = useGetList("products", {
    pagination: { page: 1, perPage: 1000 },
    sort: { field: "part_number", order: "ASC" },
  });
  const { data: families = [] } = useGetList("product_hierarchy_nodes", {
    filter: { level: "family" },
    pagination: { page: 1, perPage: 50 },
    sort: { field: "sort_order", order: "ASC" },
  });
  const { data: activityProducts = [] } = useGetList("activity_products", {
    pagination: { page: 1, perPage: 2000 },
    sort: { field: "id", order: "ASC" },
  });

  const demandByProduct = useMemo(() => {
    const map = new Map<string, number>();
    for (const row of activityProducts) {
      if (row.product_id == null || row.quantity == null) continue;
      const k = String(row.product_id);
      map.set(k, (map.get(k) ?? 0) + Number(row.quantity));
    }
    return map;
  }, [activityProducts]);

  const familyNameById = useMemo(
    () =>
      new Map(
        families.map((f) => [
          String(f.id),
          locale === "en" && f.name_en ? String(f.name_en) : String(f.name),
        ]),
      ),
    [families, locale],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return products.filter((p) => {
      if (familyFilter === "other") {
        if (p.node_id != null) return false;
      } else if (familyFilter !== "all" && String(p.node_id) !== familyFilter) {
        return false;
      }
      if (!q) return true;
      return [p.part_number, p.name, p.name_en, p.material, p.description].some(
        (v) =>
          String(v ?? "")
            .toLowerCase()
            .includes(q),
      );
    });
  }, [products, familyFilter, query]);

  return (
    <div className="mx-auto max-w-6xl space-y-5 py-5 pb-24 md:pb-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="tabular-nums">
            {translate("ddc.field.part_catalog")} ({filtered.length})
          </h1>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {locale === "th"
              ? "ค้นหาพาร์ทเกษตร DDC เพื่อเปิดดูสเปคหน้างานหรือเพิ่มเข้าบันทึกการเข้าพบ"
              : "Field reference for DDC Agriculture parts and field demand totals"}
          </p>
        </div>
        <Button
          size="default"
          variant="outline"
          nativeButton={false}
          render={<Link to="/products" />}
        >
          {locale === "th" ? "จัดการสินค้าทั้งหมด" : "Manage products"}
        </Button>
      </div>

      <div className="space-y-2.5">
        <div className="relative max-w-xl">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              locale === "th"
                ? "ค้นหารหัสพาร์ท (1DD05011) ขนาด (5mm, 17T) หรือรุ่นรถ (JD, CASE, CAMECO)"
                : "Search part number, spec, or machine model"
            }
            className="h-10 bg-card pl-9"
          />
        </div>
        <div className="flex gap-1.5 overflow-x-auto pb-0.5">
          <button
            type="button"
            onClick={() => setFamilyFilter("all")}
            data-active={familyFilter === "all"}
            className="ddc-chip"
          >
            {locale === "th" ? "ทั้งหมด" : "All"}
          </button>
          {families.map((f) => (
            <button
              key={String(f.id)}
              type="button"
              onClick={() => setFamilyFilter(String(f.id))}
              data-active={familyFilter === String(f.id)}
              className="ddc-chip"
            >
              {locale === "en" && f.name_en ? f.name_en : f.name}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setFamilyFilter("other")}
            data-active={familyFilter === "other"}
            className="ddc-chip"
          >
            {locale === "th" ? "Shear Plate / อื่นๆ" : "Shear Plate / Other"}
          </button>
        </div>
      </div>

      {isPending ? (
        <div
          className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3"
          aria-busy="true"
        >
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="h-36 animate-pulse rounded-lg border border-border bg-card"
            />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-2 py-12 text-center">
            <Package
              className="size-8 text-muted-foreground/60"
              aria-hidden="true"
            />
            <p className="text-sm text-muted-foreground">
              {locale === "th"
                ? "ไม่พบพาร์ทที่ตรงกับคำค้นหา ลองเปลี่ยนหมวดหมู่หรือล้างคำค้น"
                : "No parts match your search. Try another category or clear the query."}
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((prod, idx) => {
            const thumb = partImages(prod.custom_fields?.photo_images)[0]?.src;
            const demand = demandByProduct.get(String(prod.id)) ?? 0;
            const famName =
              prod.node_id != null
                ? familyNameById.get(String(prod.node_id))
                : undefined;
            return (
              <Card
                key={String(prod.id)}
                size="sm"
                className="flex flex-col justify-between"
              >
                <CardContent className="flex flex-1 flex-col gap-3">
                  <div className="flex items-start gap-3">
                    {thumb ? (
                      <img
                        src={thumb}
                        alt={String(prod.part_number)}
                        className="size-16 shrink-0 rounded-md border border-border bg-muted/60 object-cover"
                        loading={idx < 3 ? "eager" : "lazy"}
                      />
                    ) : (
                      <div className="flex size-16 shrink-0 items-center justify-center rounded-md border border-border bg-muted text-muted-foreground">
                        <Package className="size-6" aria-hidden="true" />
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="rounded bg-secondary px-1.5 py-0.5 font-mono text-xs font-semibold text-foreground">
                          {prod.part_number}
                        </span>
                        {famName && (
                          <span className="truncate text-xs text-muted-foreground">
                            {famName}
                          </span>
                        )}
                      </div>
                      <Link
                        to={`/products/${prod.id}/show`}
                        className="mt-1.5 block text-sm font-semibold leading-snug text-foreground underline-offset-2 hover:text-primary hover:underline"
                      >
                        {prod.name}
                      </Link>
                      {demand > 0 && (
                        <div className="mt-1 text-xs font-medium text-primary tabular-nums">
                          {locale === "th"
                            ? `ยอดต้องการภาคสนาม: ${demand.toLocaleString("th-TH")} ${prod.uom || "pcs"}`
                            : `Field demand: ${demand.toLocaleString("en-US")} ${prod.uom || "pcs"}`}
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="mt-auto flex items-center justify-between gap-2 border-t border-border pt-3">
                    <Link
                      to={`/products/${prod.id}/show`}
                      className="text-xs font-medium text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
                    >
                      {locale === "th"
                        ? "ดูสเปคและรายละเอียด"
                        : "View specs & details"}
                    </Link>
                    <Button
                      size="sm"
                      variant="outline"
                      nativeButton={false}
                      render={<Link to={`/field-visit?productId=${prod.id}`} />}
                    >
                      <Plus className="size-3.5" aria-hidden="true" />
                      {locale === "th" ? "บันทึกพบลูกค้า" : "Add to visit"}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
};

PartCatalogPage.path = "/catalog";
