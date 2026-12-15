import { useMemo, useState } from "react";
import { useCanAccess, useGetList, useTranslate } from "ra-core";
import { Link, useSearchParams } from "react-router";
import {
  CalendarDays,
  Clock,
  ExternalLink,
  FileSpreadsheet,
  MapPin,
  Package,
  Plus,
  Search,
  User,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  buildGoogleMapsUrl,
  formatThaiDateTime,
  PHOTO_TAGS,
} from "../../domain/fieldSales";
import { useDdcLocale } from "../../ui/labels";
import { downloadXlsx } from "../spreadsheet";
import { matchesPart } from "./fieldOverview";
import "./field-workspace.css";
import {
  CustomerGroupBadge,
  CustomerGroupIcon,
  useCustomerGroupOptions,
} from "./CustomerGroupBadge";

export const VisitTimelinePage = () => {
  const locale = useDdcLocale();
  const translate = useTranslate();
  const { groups, resolveForCompany } = useCustomerGroupOptions();
  const th = locale === "th";
  const { canAccess: canVisit } = useCanAccess({
    resource: "activities",
    action: "create",
  });
  const [params, setParams] = useSearchParams();
  const companyId = params.get("companyId");
  const [withFollowUp, setWithFollowUp] = useState(false);

  const [query, setQuery] = useState("");
  const [groupFilter, setGroupFilter] = useState<string>("all");
  const [salesFilter, setSalesFilter] = useState<string>("all");
  const [lightbox, setLightbox] = useState<{
    src: string;
    title: string;
  } | null>(null);

  const {
    data: activities = [],
    total,
    isPending,
    isError,
    refetch,
  } = useGetList("activities", {
    filter: companyId
      ? {
          company_id:
            String(Number(companyId)) === companyId
              ? Number(companyId)
              : companyId,
        }
      : {},
    pagination: { page: 1, perPage: 200 },
    sort: { field: "logged_at", order: "DESC" },
  });
  const { data: companies = [] } = useGetList("companies", {
    pagination: { page: 1, perPage: 2000 },
    sort: { field: "name", order: "ASC" },
  });
  const { data: salesList = [] } = useGetList("sales", {
    pagination: { page: 1, perPage: 200 },
    sort: { field: "first_name", order: "ASC" },
  });
  const { data: activityProducts = [] } = useGetList("activity_products", {
    pagination: { page: 1, perPage: 1000 },
    sort: { field: "id", order: "ASC" },
  });
  const { data: activityPhotos = [] } = useGetList("activity_photos", {
    pagination: { page: 1, perPage: 500 },
    sort: { field: "taken_at", order: "DESC" },
  });
  const { data: participants = [] } = useGetList("activity_participants", {
    pagination: { page: 1, perPage: 1000 },
    sort: { field: "id", order: "ASC" },
  });
  const { data: contacts = [] } = useGetList("contacts", {
    pagination: { page: 1, perPage: 2000 },
    sort: { field: "id", order: "ASC" },
  });
  const { data: products = [] } = useGetList("products", {
    pagination: { page: 1, perPage: 1000 },
    sort: { field: "id", order: "ASC" },
  });
  const { data: activityTypes = [] } = useGetList("master_options", {
    filter: { category: "activity_type" },
    pagination: { page: 1, perPage: 50 },
    sort: { field: "sort_order", order: "ASC" },
  });

  const companyById = useMemo(
    () => new Map(companies.map((c) => [String(c.id), c])),
    [companies],
  );
  const salesById = useMemo(
    () => new Map(salesList.map((s) => [String(s.id), s])),
    [salesList],
  );
  const productById = useMemo(
    () => new Map(products.map((p) => [String(p.id), p])),
    [products],
  );
  const contactById = useMemo(
    () => new Map(contacts.map((c) => [String(c.id), c])),
    [contacts],
  );
  const typeById = useMemo(
    () => new Map(activityTypes.map((t) => [String(t.id), t])),
    [activityTypes],
  );

  const productsByActivity = useMemo(() => {
    const map = new Map<string, typeof activityProducts>();
    for (const item of activityProducts) {
      const k = String(item.activity_id);
      map.set(k, [...(map.get(k) ?? []), item]);
    }
    return map;
  }, [activityProducts]);

  const photosByActivity = useMemo(() => {
    const map = new Map<string, typeof activityPhotos>();
    for (const ph of activityPhotos) {
      if (ph.activity_id == null) continue;
      const k = String(ph.activity_id);
      map.set(k, [...(map.get(k) ?? []), ph]);
    }
    return map;
  }, [activityPhotos]);

  const participantsByActivity = useMemo(() => {
    const map = new Map<string, typeof participants>();
    for (const pt of participants) {
      const k = String(pt.activity_id);
      map.set(k, [...(map.get(k) ?? []), pt]);
    }
    return map;
  }, [participants]);

  const sortedAndFiltered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return [...activities]
      .sort(
        (a, b) =>
          new Date(b.logged_at ?? b.start_at ?? b.created_at ?? 0).getTime() -
          new Date(a.logged_at ?? a.start_at ?? a.created_at ?? 0).getTime(),
      )
      .filter((act) => {
        if (companyId && String(act.company_id) !== companyId) return false;
        if (withFollowUp && !act.follow_up_date) return false;
        const company =
          act.company_id != null
            ? companyById.get(String(act.company_id))
            : undefined;
        if (groupFilter !== "all") {
          const resolved = company ? resolveForCompany(company) : null;
          if (resolved?.group?.code !== groupFilter) return false;
        }
        if (salesFilter !== "all" && String(act.sales_id) !== salesFilter) {
          return false;
        }
        if (!q) return true;
        if (
          productsByActivity.get(String(act.id))?.some((line) => {
            const product = productById.get(String(line.product_id));
            return (
              (product && matchesPart(product, q)) ||
              [line.custom_part_name, line.notes].some((value) =>
                String(value ?? "")
                  .toLowerCase()
                  .includes(q),
              )
            );
          })
        )
          return true;
        if (
          participantsByActivity.get(String(act.id))?.some((person) => {
            const contact = contactById.get(String(person.contact_id));
            return (
              contact &&
              [contact.first_name, contact.last_name]
                .filter(Boolean)
                .join(" ")
                .toLowerCase()
                .includes(q)
            );
          })
        )
          return true;
        return [
          act.subject,
          act.discussion,
          act.outcome,
          act.location,
          company?.name,
          company?.customer_code,
          company?.province,
        ].some((val) =>
          String(val ?? "")
            .toLowerCase()
            .includes(q),
        );
      });
  }, [
    activities,
    companyId,
    companyById,
    withFollowUp,
    productsByActivity,
    productById,
    participantsByActivity,
    contactById,
    groupFilter,
    salesFilter,
    query,
    resolveForCompany,
  ]);

  const resetFilters = () => {
    setQuery("");
    setGroupFilter("all");
    setSalesFilter("all");
    setWithFollowUp(false);
  };
  const hasFilters =
    !!query || groupFilter !== "all" || salesFilter !== "all" || withFollowUp;
  const visitUrl = companyId
    ? `/field-visit?companyId=${encodeURIComponent(companyId)}`
    : "/field-visit";

  const handleExport = () => {
    const rows = sortedAndFiltered.map((act) => {
      const comp =
        act.company_id != null
          ? companyById.get(String(act.company_id))
          : undefined;
      const rep =
        act.sales_id != null ? salesById.get(String(act.sales_id)) : undefined;
      const parts = (productsByActivity.get(String(act.id)) ?? []).map((p) => {
        const prod = p.product_id
          ? productById.get(String(p.product_id))
          : null;
        const label = prod
          ? `${prod.part_number} ${prod.name}`
          : p.custom_part_name || p.notes || "";
        return `${label}${p.quantity != null ? ` (${p.quantity} ${p.uom || "pcs"})` : ""}`;
      });
      return {
        logged_at: formatThaiDateTime(act.logged_at ?? act.start_at, "th"),
        sales: rep ? `${rep.first_name} ${rep.last_name ?? ""}`.trim() : "",
        customer: comp?.name ?? "",
        group: comp ? (resolveForCompany(comp).group?.labelTh ?? "") : "",
        location: act.location ?? comp?.province ?? "",
        parts: parts.join("; "),
        summary: act.discussion ?? "",
        outcome: act.outcome ?? "",
        follow_up: act.follow_up_date ?? "",
      };
    });
    downloadXlsx(
      [
        { key: "logged_at", header: "วัน-เวลาที่ลงข้อมูล" },
        { key: "sales", header: "พนักงานขาย" },
        { key: "customer", header: "ลูกค้า" },
        { key: "group", header: "กลุ่มลูกค้า" },
        { key: "location", header: "สถานที่/พิกัด" },
        { key: "parts", header: "พาร์ท DDC & จำนวน" },
        { key: "summary", header: "รายละเอียดการเข้าพบ" },
        { key: "outcome", header: "ผลลัพธ์" },
        { key: "follow_up", header: "วันติดตาม" },
      ],
      rows,
      `ddc-visit-timeline-${new Date().toISOString().slice(0, 10)}.xlsx`,
    );
  };

  return (
    <div className="field-workspace field-history">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1>{translate("ddc.field.visit_timeline")}</h1>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {locale === "th"
              ? "เรียงจากบันทึกล่าสุดของทีมขาย"
              : "Sales team visits, most recent first"}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="default"
            disabled={sortedAndFiltered.length === 0}
            onClick={handleExport}
          >
            <FileSpreadsheet className="size-4" aria-hidden="true" />
            {translate("ddc.import.export_excel")}
          </Button>
          {canVisit && (
            <Button
              size="default"
              nativeButton={false}
              render={<Link to={visitUrl} />}
            >
              <Plus className="size-4" aria-hidden="true" />
              {translate("ddc.field.quick_visit")}
            </Button>
          )}
        </div>
      </div>

      {/* Inline Search & Group Filter Strip */}
      <section
        className="field-filters"
        aria-label={th ? "ค้นหาและกรองประวัติ" : "Search and filter visits"}
      >
        {companyId && (
          <div className="field-results">
            <Link
              className="font-semibold text-primary"
              to={`/companies/${encodeURIComponent(companyId)}/show`}
            >
              {companyById.get(companyId)?.name ??
                (th ? "ข้อมูลลูกค้า" : "Customer profile")}
            </Link>
            <button
              type="button"
              onClick={() => {
                const next = new URLSearchParams(params);
                next.delete("companyId");
                setParams(next);
              }}
            >
              {th ? "ดูทุกลูกค้า" : "All customers"}
            </button>
          </div>
        )}
        <div className="field-filter-row">
          <div className="relative min-w-0 flex-1">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            />
            <Input
              type="search"
              aria-label={th ? "ค้นหาประวัติการเข้าพบ" : "Search visits"}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={
                locale === "th"
                  ? "ค้นหาลูกค้า ผู้ติดต่อ จังหวัด พาร์ท หรือบันทึก"
                  : "Search customer, contact, province, part or notes"
              }
              className="h-9 bg-card pl-9"
            />
          </div>
          <select
            value={salesFilter}
            onChange={(e) => setSalesFilter(e.target.value)}
            aria-label={locale === "th" ? "พนักงานขาย" : "Sales representative"}
            className="ddc-select ddc-select--inline"
          >
            <option value="all">
              {locale === "th" ? "พนักงานขายทั้งหมด" : "All reps"}
            </option>
            {salesList.map((s) => (
              <option key={String(s.id)} value={String(s.id)}>
                {s.first_name} {s.last_name}
              </option>
            ))}
          </select>
          <label className="field-check">
            <input
              type="checkbox"
              checked={withFollowUp}
              onChange={(e) => setWithFollowUp(e.target.checked)}
            />
            {th ? "มีวันนัดติดตาม" : "Has a follow-up date"}
          </label>
        </div>

        <div className="field-chips">
          <button
            type="button"
            onClick={() => setGroupFilter("all")}
            data-active={groupFilter === "all"}
            aria-pressed={groupFilter === "all"}
            className="ddc-chip"
          >
            {locale === "th" ? "ทุกกลุ่ม" : "All groups"}
          </button>
          {groups.map((g) => (
            <button
              key={g.code}
              type="button"
              onClick={() => setGroupFilter(g.code)}
              data-active={groupFilter === g.code}
              aria-pressed={groupFilter === g.code}
              className="ddc-chip"
            >
              <CustomerGroupIcon code={g.code} className="size-3.5" />
              <span>{locale === "en" ? g.labelEn : g.labelTh}</span>
            </button>
          ))}
        </div>
        <div className="field-results">
          <span role="status">
            {th
              ? `พบ ${sortedAndFiltered.length} รายการ`
              : `${sortedAndFiltered.length} matching visits`}
            {total != null &&
              total > activities.length &&
              (th
                ? ` จาก ${activities.length} รายการล่าสุดใน ${total} รายการ`
                : ` among the latest ${activities.length} of ${total}`)}
          </span>
          {hasFilters && (
            <button type="button" onClick={resetFilters}>
              {th ? "ล้างตัวกรอง" : "Clear filters"}
            </button>
          )}
        </div>
      </section>

      {/* Timeline Feed */}
      {isError ? (
        <div role="alert" className="field-results">
          {th ? "โหลดประวัติไม่สำเร็จ" : "Could not load visits."}
          <button type="button" onClick={() => void refetch()}>
            {th ? "ลองอีกครั้ง" : "Retry"}
          </button>
        </div>
      ) : isPending ? (
        <div className="space-y-3" aria-busy="true">
          {Array.from({ length: 3 }).map((_, idx) => (
            <div
              key={idx}
              className="h-32 animate-pulse rounded-lg border border-border bg-card"
            />
          ))}
        </div>
      ) : sortedAndFiltered.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-3 py-12 text-center">
            <Clock
              className="size-8 text-muted-foreground/60"
              aria-hidden="true"
            />
            <p className="text-sm text-muted-foreground">
              {locale === "th"
                ? "ไม่พบบันทึกการเข้าพบตามเงื่อนไขนี้"
                : "No visits match these filters."}
            </p>
            {canVisit && (
              <Button
                variant="outline"
                nativeButton={false}
                render={<Link to={visitUrl} />}
              >
                <Plus className="size-4" aria-hidden="true" />
                {translate("ddc.field.quick_visit")}
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <ol className="space-y-3.5 border-l border-border pl-5">
          {sortedAndFiltered.map((act) => {
            const company =
              act.company_id != null
                ? companyById.get(String(act.company_id))
                : undefined;
            const resolvedGroup = company ? resolveForCompany(company) : null;
            const rep =
              act.sales_id != null
                ? salesById.get(String(act.sales_id))
                : undefined;
            const typeOpt =
              act.activity_type_id != null
                ? typeById.get(String(act.activity_type_id))
                : undefined;
            const parts = productsByActivity.get(String(act.id)) ?? [];
            const photos = photosByActivity.get(String(act.id)) ?? [];
            const met = participantsByActivity.get(String(act.id)) ?? [];
            const mapsUrl = buildGoogleMapsUrl(
              act.checkin_lat ?? company?.latitude,
              act.checkin_lng ?? company?.longitude,
              act.location,
            );

            return (
              <li key={String(act.id)} className="relative">
                <span
                  aria-hidden="true"
                  className="absolute top-5 -left-[25px] size-2.5 rounded-full border-2 border-background bg-primary"
                />
                <Card>
                  <CardContent className="space-y-2.5 pt-1">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="inline-flex items-center gap-1.5 font-semibold text-primary tabular-nums">
                        <Clock className="size-3.5" aria-hidden="true" />
                        {formatThaiDateTime(
                          act.logged_at ?? act.start_at ?? act.created_at,
                          locale,
                        )}
                      </span>
                      <div className="flex flex-wrap items-center gap-2">
                        {typeOpt && (
                          <span className="rounded bg-secondary px-2 py-0.5 font-medium text-secondary-foreground">
                            {locale === "en" && typeOpt.name_en
                              ? typeOpt.name_en
                              : typeOpt.name}
                          </span>
                        )}
                        <Link
                          to={`/activities/${act.id}/show`}
                          className="font-semibold text-primary underline-offset-2 hover:underline"
                        >
                          {locale === "th" ? "รายละเอียด" : "Details"}
                        </Link>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2">
                      {company ? (
                        <Link
                          to={`/companies/${company.id}/show`}
                          className="text-base font-semibold text-foreground underline-offset-2 hover:text-primary hover:underline"
                        >
                          {company.name}
                        </Link>
                      ) : (
                        <span className="text-base font-semibold text-foreground">
                          {act.subject}
                        </span>
                      )}
                      {resolvedGroup?.group && (
                        <CustomerGroupBadge
                          code={resolvedGroup.group.code}
                          inferred={resolvedGroup.inferred}
                        />
                      )}
                    </div>

                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                      <span className="inline-flex items-center gap-1">
                        <User className="size-3.5" aria-hidden="true" />
                        {rep
                          ? `${rep.first_name} ${rep.last_name ?? ""}`.trim()
                          : locale === "th"
                            ? "ทีมขาย DDC"
                            : "DDC Sales"}
                      </span>
                      {met.length > 0 && (
                        <span>
                          {locale === "th" ? "ผู้ติดต่อที่พบ: " : "Met: "}
                          {met
                            .map((pt) => {
                              const ct = pt.contact_id
                                ? contactById.get(String(pt.contact_id))
                                : null;
                              return ct
                                ? `${ct.first_name} ${ct.last_name ?? ""}`.trim()
                                : pt.external_name || "";
                            })
                            .filter(Boolean)
                            .join(", ")}
                        </span>
                      )}
                      {(act.location || act.checkin_lat != null) && (
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="size-3.5" aria-hidden="true" />
                          {act.location ||
                            `${Number(act.checkin_lat).toFixed(4)}, ${Number(act.checkin_lng).toFixed(4)}`}
                          {mapsUrl && (
                            <a
                              href={mapsUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-0.5 text-primary underline"
                            >
                              <ExternalLink
                                className="size-3"
                                aria-hidden="true"
                              />
                              Maps
                            </a>
                          )}
                        </span>
                      )}
                    </div>

                    {act.discussion && (
                      <p className="whitespace-pre-line text-sm leading-relaxed text-foreground">
                        {act.discussion}
                      </p>
                    )}
                    {act.outcome && (
                      <p className="text-xs text-muted-foreground">
                        <span className="font-semibold text-foreground">
                          {locale === "th" ? "ผลลัพธ์: " : "Outcome: "}
                        </span>
                        {act.outcome}
                      </p>
                    )}

                    {/* DDC Parts requested */}
                    {parts.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {parts.map((line) => {
                          const prod = line.product_id
                            ? productById.get(String(line.product_id))
                            : null;
                          return (
                            <span
                              key={String(line.id)}
                              className="inline-flex items-center gap-1.5 rounded-md border border-border bg-muted/60 px-2.5 py-1 text-xs font-medium"
                            >
                              <Package
                                className="size-3.5 text-primary"
                                aria-hidden="true"
                              />
                              <span>
                                {prod
                                  ? `${prod.part_number} ${prod.name}`
                                  : line.custom_part_name || line.notes}
                              </span>
                              {line.quantity != null && (
                                <strong className="font-semibold text-primary tabular-nums">
                                  ×{" "}
                                  {Number(line.quantity).toLocaleString(
                                    "th-TH",
                                  )}{" "}
                                  {line.uom || "pcs"}
                                </strong>
                              )}
                            </span>
                          );
                        })}
                      </div>
                    )}

                    {/* Photos strip */}
                    {photos.length > 0 && (
                      <div className="flex gap-2 overflow-x-auto pt-1">
                        {photos.map((ph) => {
                          const tagMeta = PHOTO_TAGS.find(
                            (t) => t.id === ph.photo_tag,
                          );
                          return (
                            <button
                              key={String(ph.id)}
                              type="button"
                              onClick={() =>
                                setLightbox({
                                  src: ph.image_src,
                                  title:
                                    ph.caption || tagMeta?.labelTh || "Photo",
                                })
                              }
                              className="shrink-0 overflow-hidden rounded-md border border-border transition-opacity hover:opacity-85"
                            >
                              <img
                                src={ph.image_src}
                                alt={ph.caption || "Field photo"}
                                className="h-20 w-28 object-cover"
                              />
                            </button>
                          );
                        })}
                      </div>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-2">
                      {act.follow_up_date && (
                        <div className="inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-xs font-medium ddc-banner-warning">
                          <CalendarDays
                            className="size-3.5"
                            aria-hidden="true"
                          />
                          <span>
                            {locale === "th" ? "นัดติดตาม: " : "Follow-up: "}
                            {act.follow_up_date}
                          </span>
                        </div>
                      )}
                      {canVisit && company && (
                        <Link
                          to={`/field-visit?companyId=${encodeURIComponent(company.id)}`}
                          className="field-visit-link"
                        >
                          <Plus aria-hidden="true" className="size-4" />
                          {th
                            ? "บันทึกการเข้าพบครั้งใหม่"
                            : "Log another visit"}
                        </Link>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </li>
            );
          })}
        </ol>
      )}

      {lightbox && (
        <Dialog open onOpenChange={(open) => !open && setLightbox(null)}>
          <DialogContent className="max-h-[90vh] overflow-auto sm:max-w-3xl">
            <DialogTitle>{lightbox.title}</DialogTitle>
            <img
              src={lightbox.src}
              alt={lightbox.title}
              className="mt-2 max-h-[72vh] w-full rounded object-contain"
            />
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
};

VisitTimelinePage.path = "/timeline";
