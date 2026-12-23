import { useMemo, useState } from "react";
import {
  CanAccess,
  useCanAccess,
  useGetIdentity,
  useGetList,
  useNotify,
  useTranslate,
} from "ra-core";
import { Link } from "react-router";
import {
  Boxes,
  ClipboardPlus,
  FileSpreadsheet,
  Layers,
  LayoutGrid,
  Package,
  Plus,
  Search,
  Settings,
  Wrench,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useDdcLocale } from "../../ui/labels";
import { partMedia, PartThumbnail } from "../PartImages";
import { demandByUnit, matchesPart } from "./fieldOverview";
import { useErpCatalogDemand } from "../useErpCatalogDemand";
import { ErpDemandLine, ErpDemandStatus } from "./ErpDemandLine";
import { canCreateSoRequest, soRequestLink } from "../../layout/navAccess";
import { useFulfillmentAccess } from "../../providers/useFulfillmentAccess";
import {
  harvesterModels,
  partFitment,
  type HoleType,
} from "../../domain/partFitment";
import "./field-workspace.css";
import { useDesktop } from "../../desktop/useDesktop";
import { FieldDetails } from "../../desktop/FieldLinks";
import { downloadXlsx } from "../spreadsheet";
import "../../desktop/FieldCatalog.css";

const mediaPriority = { cad: 0, illustration: 1, photo: 2, missing: 3 };

const HoleBadge = ({ holes, th }: { holes: HoleType; th: boolean }) => (
  <span className="part-holes">
    <svg viewBox="0 0 14 10" aria-hidden="true">
      <circle cx="3.5" cy={holes === "offset" ? 7.5 : 5} r="2" />
      <circle cx="10.5" cy={holes === "offset" ? 2.5 : 5} r="2" />
    </svg>
    {holes === "offset"
      ? th
        ? "รูเยื้อง"
        : "Offset holes"
      : th
        ? "รูตรง"
        : "Straight holes"}
  </span>
);

export const PartCatalogPage = () => {
  const desktop = useDesktop();
  const notify = useNotify();
  const [exporting, setExporting] = useState(false);
  const locale = useDdcLocale();
  const translate = useTranslate();
  const [query, setQuery] = useState("");
  const [familyFilter, setFamilyFilter] = useState("all");
  const [modelFilter, setModelFilter] = useState("all");
  const [imageFilter, setImageFilter] = useState("all");
  const [sortOrder, setSortOrder] = useState("images");
  const [demandOnly, setDemandOnly] = useState(false);
  const th = locale === "th";
  const { identity } = useGetIdentity();
  const canRequestSo =
    useFulfillmentAccess() && canCreateSoRequest(identity?.roleKey);
  const { canAccess: canVisit } = useCanAccess({
    resource: "activities",
    action: "create",
  });
  const { canAccess: canReadErp = false } = useCanAccess({
    resource: "erp_integration",
    action: "list",
  });
  const erpDemand = useErpCatalogDemand(canReadErp);
  const reset = () => {
    setQuery("");
    setFamilyFilter("all");
    setModelFilter("all");
    setDemandOnly(false);
    setImageFilter("all");
  };

  const {
    data: products = [],
    isPending,
    isError,
    refetch,
  } = useGetList("products", {
    pagination: { page: 1, perPage: 1000 },
    sort: { field: "part_number", order: "ASC" },
  });
  const { data: families = [] } = useGetList("product_hierarchy_nodes", {
    filter: { level: "family" },
    pagination: { page: 1, perPage: 50 },
    sort: { field: "sort_order", order: "ASC" },
  });
  const {
    data: activityProducts = [],
    isPending: demandPending,
    isError: demandError,
  } = useGetList("activity_products", {
    pagination: { page: 1, perPage: 2000 },
    sort: { field: "id", order: "ASC" },
  });

  const demandByProduct = useMemo(
    () => demandByUnit(activityProducts, products),
    [activityProducts, products],
  );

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

  const modelCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of products) {
      const model = partFitment(p.part_number)?.model;
      if (model) counts.set(model, (counts.get(model) ?? 0) + 1);
    }
    return counts;
  }, [products]);

  const matches = useMemo(() => {
    return products
      .filter((p) => {
        if (demandOnly && !demandByProduct.has(String(p.id))) return false;
        if (familyFilter === "other") {
          if (p.node_id != null) return false;
        } else if (
          familyFilter !== "all" &&
          String(p.node_id) !== familyFilter
        ) {
          return false;
        }
        if (
          modelFilter !== "all" &&
          partFitment(p.part_number)?.model !== modelFilter
        ) {
          return false;
        }
        return matchesPart(p, query);
      })
      .map((prod) => ({
        prod,
        images: partMedia(prod.part_number, prod.custom_fields),
      }));
  }, [products, familyFilter, modelFilter, query, demandOnly, demandByProduct]);
  const withImages = matches.filter(({ images }) => images.length > 0).length;
  const withStep = matches.filter(
    ({ images }) => images[0]?.original?.kind === "cad",
  ).length;
  const withDraft = matches.filter(
    ({ images }) => images[0]?.original?.kind === "illustration",
  ).length;
  const filtered = matches.filter(({ images }) => {
    if (imageFilter === "all") return true;
    if (imageFilter === "available") return images.length > 0;
    if (imageFilter === "missing") return images.length === 0;
    return images[0]?.original?.kind === imageFilter;
  });

  if (sortOrder === "images") {
    filtered.sort(
      (a, b) =>
        mediaPriority[a.images[0]?.kind ?? "missing"] -
        mediaPriority[b.images[0]?.kind ?? "missing"],
    );
  }

  const exportParts = async () => {
    if (exporting || !filtered.length) return;
    setExporting(true);
    try {
      await downloadXlsx(
        [
          { key: "part_number", header: th ? "รหัสสินค้า" : "Part number" },
          { key: "name", header: th ? "ชื่อสินค้า" : "Product name" },
          { key: "material", header: th ? "วัสดุ" : "Material" },
          { key: "current_revision", header: th ? "ฉบับแก้ไข" : "Revision" },
          { key: "uom", header: th ? "หน่วย" : "Unit" },
        ],
        filtered.map(({ prod }) => prod),
        "DDC-catalog.xlsx",
        translate("ddc.field.part_catalog"),
      );
    } catch {
      notify(th ? "ส่งออกสินค้าไม่สำเร็จ" : "Export failed", { type: "error" });
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="field-workspace field-catalog">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="tabular-nums ag-title">
            {desktop && <Boxes />}
            {translate("ddc.field.part_catalog")}
          </h1>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {locale === "th"
              ? "STEP คือภาพเรนเดอร์จากไฟล์แบบ ส่วน DRAFT คือภาพจำลองประกอบการขาย โปรดตรวจสอบแบบก่อนยืนยันสเปก"
              : "STEP renders come from CAD files. DRAFT renders are illustrative. Check the drawing before confirming specifications."}
          </p>
          <ErpDemandStatus demand={erpDemand} th={th} />
        </div>
        {desktop && (
          <CanAccess resource="products" action="export">
            <button
              type="button"
              className="ag-alt"
              disabled={exporting || !filtered.length}
              onClick={() => void exportParts()}
            >
              <FileSpreadsheet />
              {exporting ? "…" : th ? "ส่งออก Excel" : "Export Excel"}
            </button>
          </CanAccess>
        )}
        <Button
          size="default"
          variant="outline"
          nativeButton={false}
          render={<Link to="/products" />}
        >
          {locale === "th" ? "จัดการสินค้าทั้งหมด" : "Manage products"}
        </Button>
        {desktop && (
          <CanAccess resource="products" action="create">
            <Link to="/products/create" className="ag-primary">
              <Plus />
              {th ? "เพิ่มสินค้าใหม่" : "Add product"}
            </Link>
          </CanAccess>
        )}
      </div>

      <section
        className="field-filters"
        aria-label={th ? "ค้นหาและกรองสินค้า" : "Search and filter products"}
      >
        <div className="field-filter-row">
          <div className="relative min-w-0 flex-1">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            />
            <Input
              type="search"
              aria-label={th ? "ค้นหาสินค้า" : "Search products"}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={
                locale === "th"
                  ? "ค้นหารหัสพาร์ท ชื่อ ขนาด หรือรุ่นรถ"
                  : "Search part number, spec, or machine model"
              }
              className="h-10 bg-card pl-9"
            />
          </div>
          <select
            className="ddc-select ddc-select--inline"
            aria-label={th ? "สถานะภาพสินค้า" : "Product images"}
            value={imageFilter}
            onChange={(event) => setImageFilter(event.target.value)}
          >
            <option value="all">
              {th
                ? `ทั้งหมด · มีภาพ ${withImages}/${matches.length}`
                : `All · ${withImages}/${matches.length} with images`}
            </option>
            <option value="available">
              {th ? "มีภาพสินค้า" : "With images"} ({withImages})
            </option>
            <option value="cad">
              {th ? "เรนเดอร์จาก STEP" : "STEP renders"} ({withStep})
            </option>
            <option value="illustration">
              {th ? "ภาพจำลอง DRAFT" : "DRAFT renders"} ({withDraft})
            </option>
            <option value="missing">
              {th ? "รอภาพสินค้า" : "Awaiting images"} (
              {matches.length - withImages})
            </option>
          </select>
          <label className="field-check">
            <input
              type="checkbox"
              checked={demandOnly}
              onChange={(e) => setDemandOnly(e.target.checked)}
              disabled={!demandOnly && (demandPending || demandError)}
            />
            {th ? "มีความต้องการจากการเข้าพบ" : "With field demand"}
          </label>
        </div>
        <div className="field-chips">
          <button
            type="button"
            onClick={() => setFamilyFilter("all")}
            data-active={familyFilter === "all"}
            aria-pressed={familyFilter === "all"}
            className="ddc-chip"
          >
            {desktop && <LayoutGrid />}
            {locale === "th" ? "ทั้งหมด" : "All"}
            {desktop && " (" + products.length + ")"}
          </button>
          {families.map((f) => (
            <button
              key={String(f.id)}
              type="button"
              onClick={() => setFamilyFilter(String(f.id))}
              data-active={familyFilter === String(f.id)}
              aria-pressed={familyFilter === String(f.id)}
              className="ddc-chip"
            >
              {desktop &&
                (/sprocket/i.test(f.name_en) ? (
                  <Settings />
                ) : /blade/i.test(f.name_en) ? (
                  <Layers />
                ) : (
                  <Wrench />
                ))}
              {locale === "en" && f.name_en ? f.name_en : f.name}
              {desktop &&
                " (" +
                  products.filter((p) => String(p.node_id) === String(f.id))
                    .length +
                  ")"}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setFamilyFilter("other")}
            data-active={familyFilter === "other"}
            aria-pressed={familyFilter === "other"}
            className="ddc-chip"
          >
            {desktop && <Package />}
            {locale === "th" ? "Shear Plate / อื่นๆ" : "Shear Plate / Other"}
            {desktop &&
              " (" + products.filter((p) => p.node_id == null).length + ")"}
          </button>
        </div>
        <div className="field-results">
          <span role="status">
            {th
              ? `แสดง ${filtered.length} จาก ${products.length} พาร์ท`
              : `Showing ${filtered.length} of ${products.length} parts`}
          </span>
          <div className="flex flex-wrap items-center gap-3">
            <select
              className="ddc-select ddc-select--inline"
              aria-label={th ? "การเรียงสินค้า" : "Product order"}
              value={sortOrder}
              onChange={(event) => setSortOrder(event.target.value)}
            >
              <option value="images">
                {th ? "สินค้ามีภาพก่อน" : "Images first"}
              </option>
              <option value="code">
                {th ? "เรียงตามรหัส" : "Part number"}
              </option>
            </select>
            {(query ||
              demandOnly ||
              familyFilter !== "all" ||
              modelFilter !== "all" ||
              imageFilter !== "all") && (
              <button type="button" onClick={reset}>
                {th ? "ล้างตัวกรอง" : "Clear filters"}
              </button>
            )}
          </div>
        </div>
        {demandError && (
          <p role="alert">
            {th
              ? "โหลดข้อมูลความต้องการจากการเข้าพบไม่สำเร็จ"
              : "Field demand could not be loaded."}
          </p>
        )}
      </section>

      <div className="part-browse">
        <section className="part-models" aria-labelledby="part-models-title">
          <h2 id="part-models-title">
            {th ? "รุ่นรถตัดอ้อย" : "Harvester model"}
          </h2>
          <div>
            {[
              { key: "all", label: th ? "ทุกรุ่น" : "All models" },
              ...harvesterModels,
            ].map(({ key, label }) => {
              const count =
                key === "all" ? products.length : (modelCounts.get(key) ?? 0);
              return (
                <button
                  key={key}
                  type="button"
                  aria-pressed={modelFilter === key}
                  disabled={!count && modelFilter !== key}
                  onClick={() => setModelFilter(key)}
                >
                  {label}
                  <span>{count}</span>
                </button>
              );
            })}
          </div>
        </section>
        <div className="part-results">
          {isError ? (
            <div role="alert" className="field-results">
              {th ? "โหลดรายการสินค้าไม่สำเร็จ" : "Could not load products."}
              <button type="button" onClick={() => void refetch()}>
                {th ? "ลองอีกครั้ง" : "Retry"}
              </button>
            </div>
          ) : isPending || (demandOnly && demandPending) ? (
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
            <div className="field-products">
              {filtered.map(({ prod, images }, idx) => {
                const demand = demandByProduct.get(String(prod.id));
                const holes = partFitment(prod.part_number)?.holes;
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
                      <PartThumbnail
                        images={images}
                        partNumber={prod.part_number}
                        eager={idx < 3}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="rounded bg-secondary px-1.5 py-0.5 font-mono text-xs font-semibold text-foreground">
                            {prod.part_number}
                          </span>
                          {holes && <HoleBadge holes={holes} th={th} />}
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
                          {locale === "en" && prod.name_en
                            ? prod.name_en
                            : prod.name}
                        </Link>
                        <ErpDemandLine
                          demand={erpDemand}
                          partNumber={String(prod.part_number)}
                          crmName={String(prod.name ?? "")}
                          th={th}
                        />
                        {demand && (
                          <div className="mt-1 text-xs font-medium text-primary tabular-nums">
                            {th ? "ยอดที่ต้องการ " : "Field demand "}
                            {[...demand]
                              .map(
                                ([unit, qty]) =>
                                  `${qty.toLocaleString(th ? "th-TH" : "en-GB")} ${unit || (th ? "ไม่ระบุหน่วย" : "unit unknown")}`,
                              )
                              .join(" · ")}
                          </div>
                        )}
                      </div>
                      <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
                        {desktop ? (
                          <FieldDetails
                            resource="products"
                            id={prod.id}
                            label={th ? "ดูสเปก" : "View specs"}
                            context={prod.part_number}
                          />
                        ) : (
                          <Link
                            to={`/products/${prod.id}/show`}
                            className="text-xs font-medium text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
                          >
                            {locale === "th"
                              ? "ดูสเปคและรายละเอียด"
                              : "View specs & details"}
                          </Link>
                        )}
                        {canVisit && (
                          <Button
                            size="sm"
                            variant="outline"
                            nativeButton={false}
                            render={
                              <Link
                                to={`/field-visit?productId=${encodeURIComponent(prod.id)}`}
                              />
                            }
                            aria-label={
                              th
                                ? `เพิ่ม ${prod.part_number} ในบันทึก`
                                : `Add ${prod.part_number} to visit`
                            }
                          >
                            <Plus className="size-3.5" aria-hidden="true" />
                            {locale === "th" ? "เพิ่มในบันทึก" : "Add to visit"}
                          </Button>
                        )}
                        {canRequestSo && prod.part_number && (
                          <Button
                            size="sm"
                            variant="outline"
                            nativeButton={false}
                            render={
                              <Link
                                to={soRequestLink({
                                  item: String(prod.part_number),
                                })}
                              />
                            }
                            aria-label={
                              th
                                ? `เพิ่ม ${prod.part_number} ในคำขอ SO`
                                : `Add ${prod.part_number} to SO request`
                            }
                          >
                            <ClipboardPlus
                              className="size-3.5"
                              aria-hidden="true"
                            />
                            {th ? "เพิ่มในคำขอ SO" : "Add to SO request"}
                          </Button>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

PartCatalogPage.path = "/catalog";
