import { adminView } from "@/ddc/providers/viewAs";
import { validDecision, type Decision } from "../../domain/followUp";
import {
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
} from "react";
import {
  DataProviderContext,
  type Identifier,
  useCanAccess,
  useDataProvider,
  useGetIdentity,
  useGetList,
  useNotify,
  useTranslate,
} from "ra-core";
import { useNavigate, useSearchParams } from "react-router";
import {
  AlertTriangle,
  CalendarDays,
  Camera,
  Check,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  ChevronDown,
  ChevronUp,
  Clock,
  ExternalLink,
  ImagePlus,
  LocateFixed,
  MapPin,
  MessageCircle,
  Minus,
  Phone,
  Package,
  Plus,
  RotateCcw,
  Save,
  Search,
  Tractor,
  Trash2,
  UserPlus,
  Users,
  X,
  FilePlus2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { findDuplicateCandidates } from "../../domain/duplicates";
import {
  buildGoogleMapsUrl,
  compressFieldImage,
  computeCapacityTotals,
  computeEstimatedSeasonQty,
  CUSTOMER_GROUPS,
  extractCoordsFromText,
  formatThaiDateTime,
  PHOTO_TAGS,
  REPLACEMENT_INTERVAL_UNITS,
  toLineUrl,
  toTelHref,
  totalFleetVehicles,
  type CustomerGroupCode,
  type FleetEntry,
  type ReplacementIntervalUnit,
} from "../../domain/fieldSales";
import { useDdcLocale } from "../../ui/labels";
import { partMedia, PartThumbnail } from "../PartImages";
import { soRequestPath } from "../visits/visitsLogic";
import { remoteWorkspaceEnabled } from "../../providers/remoteWorkspace";
import { uploadMediaFile } from "../../providers/mediaStorage";
import {
  CustomerGroupBadge,
  CustomerGroupIcon,
  useCustomerGroupOptions,
} from "./CustomerGroupBadge";
import { CustomerLocationFields } from "./CustomerLocationFields";
import { matchesPart } from "./fieldOverview";
import { visitDraftKey } from "./visitPersistence";
import { saveWorkspaceChanges } from "../../providers/workspaceTransaction";
import { bangkokToday } from "../../domain/bangkokDay";
import "./field-workspace.css";
import { useDesktop } from "../../desktop/useDesktop";
import { FieldDetails } from "../../desktop/FieldLinks";
import "../../desktop/FieldVisit.css";

interface SelectedPartLine {
  key: string;
  productId: number | string | null;
  partNumber: string;
  name: string;
  quantity: number;
  uom: string;
  urgency: "immediate" | "this_season" | "inquiry";
  isCustom: boolean;
}

interface DraftContact {
  tempId: string;
  name: string;
  role: string;
  phone: string;
  lineId: string;
}

interface DraftPartUsage {
  tempId: string;
  partLabel: string;
  qtyPerChange: string;
  intervalValue: string;
  intervalUnit: ReplacementIntervalUnit;
  currentBrand: string;
}

interface DraftPhoto {
  id: string;
  tag: "part_sample" | "machine" | "shop" | "business_card" | "other";
  caption: string;
  fileName: string;
  src: string;
  approxKb?: number;
}

interface FieldVisitDraft {
  companyId: string | null;
  creatingNewCustomer: boolean;
  newCustomerName: string;
  newCustomerGroupCode: CustomerGroupCode;
  newCustomerProvince: string;
  newCustomerCity: string;
  newCustomerPhone: string;
  activityTypeCode: string;
  locationText: string;
  lat: number | null;
  lng: number | null;
  gpsAccuracyM: number | null;
  updateCustomerLocation: boolean;
  selectedContactIds: string[];
  pendingContacts: DraftContact[];
  partLines: SelectedPartLine[];
  createRfq: boolean;
  capExpanded: boolean;
  capSeason: string;
  capRole: "owner" | "service_shop" | "dealer_network";
  capFleets: FleetEntry[];
  capTonsPerVehicle: string;
  capTotalTons: string;
  capPartUsage: DraftPartUsage[];
  photos: DraftPhoto[];
  summary: string;
  outcome: string;
  decision: Decision;
  followUpDate: string;
}

const emptyDraft = (): FieldVisitDraft => ({
  companyId: null,
  creatingNewCustomer: false,
  newCustomerName: "",
  newCustomerGroupCode: "farm_owner",
  newCustomerProvince: "",
  newCustomerCity: "",
  newCustomerPhone: "",
  activityTypeCode: "onsite_visit",
  locationText: "",
  lat: null,
  lng: null,
  gpsAccuracyM: null,
  updateCustomerLocation: true,
  selectedContactIds: [],
  pendingContacts: [],
  partLines: [],
  createRfq: false,
  capExpanded: false,
  capSeason: "2569/70",
  capRole: "owner",
  capFleets: [{ brand: "", model: "", count: 0 }],
  capTonsPerVehicle: "",
  capTotalTons: "",
  capPartUsage: [
    {
      tempId: "usage-1",
      partLabel: "",
      qtyPerChange: "",
      intervalValue: "",
      intervalUnit: "tons",
      currentBrand: "",
    },
  ],
  photos: [],
  summary: "",
  outcome: "",
  decision: "follow",
  followUpDate: "",
});

const ROLE_CHIPS = [
  "เจ้าของ",
  "ผู้จัดการ",
  "หัวหน้าช่าง / ช่าง",
  "จัดซื้อ / พัสดุ",
  "วิศวกร",
];

const QUICK_ACTIVITY_TYPES = [
  { code: "onsite_visit", th: "เข้าพบหน้างาน", en: "Onsite visit" },
  { code: "dealer_visit", th: "เยี่ยมดีลเลอร์/ร้าน", en: "Dealer visit" },
  { code: "phone_call", th: "โทรศัพท์", en: "Phone call" },
  { code: "line_chat", th: "แชท LINE", en: "LINE chat" },
  { code: "sample_delivery", th: "ส่งตัวอย่างทดสอบ", en: "Sample delivery" },
  { code: "follow_up", th: "ติดตามผล", en: "Follow-up" },
];

export const FieldVisitPage = () => {
  const th = useDdcLocale() === "th";
  const {
    identity,
    isPending: identityPending,
    isError: identityError,
  } = useGetIdentity();
  const { canAccess, isPending } = useCanAccess({
    resource: "activities",
    action: "create",
  });
  if (isPending || identityPending)
    return (
      <p role="status">{th ? "กำลังตรวจสอบสิทธิ์…" : "Checking access…"}</p>
    );
  if (identityError || identity?.id == null || !String(identity.id).trim())
    return (
      <p role="alert">
        {th
          ? "ตรวจสอบบัญชีไม่สำเร็จ โปรดเข้าสู่ระบบอีกครั้ง"
          : "Could not verify your account. Sign in again."}
      </p>
    );
  if (!canAccess)
    return (
      <p role="alert">
        {th
          ? "บัญชีนี้ไม่มีสิทธิ์บันทึกการเข้าพบ"
          : "This account cannot log visits."}
      </p>
    );
  const draftKey = visitDraftKey(identity.id);
  return (
    <FieldVisitForm
      key={draftKey}
      draftKey={draftKey}
      accountId={identity.id}
    />
  );
};

const FieldVisitForm = ({
  draftKey,
  accountId,
}: {
  draftKey: string;
  accountId: Identifier;
}) => {
  const locale = useDdcLocale();
  const translate = useTranslate();
  const notify = useNotify();
  const navigate = useNavigate();
  const dataProvider = useDataProvider();
  const workspaceProvider = useContext(DataProviderContext);
  const [searchParams, setSearchParams] = useSearchParams();
  const desktop = useDesktop();
  const [activeSection, setActiveSection] = useState(0);
  const [pendingCustomerId, setPendingCustomerId] = useState<string>();
  const { groups, byCode, resolveForCompany } = useCustomerGroupOptions();

  const [draft, setDraft] = useState<FieldVisitDraft>(() => {
    try {
      const raw = adminView ? null : localStorage.getItem(draftKey);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<FieldVisitDraft>;
        return { ...emptyDraft(), ...parsed };
      }
    } catch {
      // Ignore corrupt local draft
    }
    return searchParams.get("sample") === "1"
      ? { ...emptyDraft(), activityTypeCode: "sample_delivery" }
      : emptyDraft();
  });
  const [restoredDraft, setRestoredDraft] = useState<boolean>(() => {
    try {
      return JSON.stringify(draft) !== JSON.stringify(emptyDraft());
    } catch {
      return false;
    }
  });

  const [draftLocalError, setDraftLocalError] = useState(false);
  const th = locale === "th";
  const [customerSearch, setCustomerSearch] = useState("");
  const [partSearch, setPartSearch] = useState("");
  const [partLimit, setPartLimit] = useState(24);
  const [familyFilter, setFamilyFilter] = useState<string>("all");
  const [customPartName, setCustomPartName] = useState("");
  const [customPartQty, setCustomPartQty] = useState("");
  const [contactFormOpen, setContactFormOpen] = useState(false);
  const [contactInput, setContactInput] = useState<
    Omit<DraftContact, "tempId">
  >({
    name: "",
    role: "เจ้าของ",
    phone: "",
    lineId: "",
  });
  const [gpsBusy, setGpsBusy] = useState(false);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [activePhotoTag, setActivePhotoTag] =
    useState<DraftPhoto["tag"]>("part_sample");
  const [lightboxPhoto, setLightboxPhoto] = useState<DraftPhoto | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const saveInProgress = useRef(false);
  const [nowText, setNowText] = useState(() =>
    formatThaiDateTime(new Date(), locale),
  );

  const cameraRef = useRef<HTMLInputElement>(null);
  const galleryRef = useRef<HTMLInputElement>(null);

  // Live clock for auto-timestamp visibility
  useEffect(() => {
    setNowText(formatThaiDateTime(new Date(), locale));
    const timer = window.setInterval(() => {
      setNowText(formatThaiDateTime(new Date(), locale));
    }, 30_000);
    return () => window.clearInterval(timer);
  }, [locale]);

  // Persist draft locally (excluding oversized photos beyond 4MB safeguard)
  useEffect(() => {
    if (adminView) return;
    try {
      const payload = JSON.stringify(draft);
      if (payload === JSON.stringify(emptyDraft())) {
        localStorage.removeItem(draftKey);
        setDraftLocalError(false);
      } else if (payload.length < 3_500_000) {
        localStorage.setItem(draftKey, payload);
        setDraftLocalError(false);
      } else {
        setDraftLocalError(true);
      }
    } catch {
      setDraftLocalError(true);
    }
  }, [draft, draftKey]);

  // Master data queries
  const {
    data: companies = [],
    total: customerTotal,
    isPending: customersPending,
    isError: customersError,
  } = useGetList("companies", {
    pagination: { page: 1, perPage: 2000 },
    sort: { field: "name", order: "ASC" },
  });
  const {
    data: products = [],
    isPending: productsPending,
    isError: productsError,
    refetch: refetchProducts,
  } = useGetList("products", {
    pagination: { page: 1, perPage: 1000 },
    sort: { field: "part_number", order: "ASC" },
  });
  const { data: families = [] } = useGetList("product_hierarchy_nodes", {
    filter: { level: "family" },
    pagination: { page: 1, perPage: 50 },
    sort: { field: "sort_order", order: "ASC" },
  });
  const { data: activityTypes = [] } = useGetList("master_options", {
    filter: { category: "activity_type" },
    pagination: { page: 1, perPage: 50 },
    sort: { field: "sort_order", order: "ASC" },
  });

  const selectedCompany = useMemo(
    () =>
      draft.companyId
        ? (companies.find((c) => String(c.id) === String(draft.companyId)) ??
          null)
        : null,
    [companies, draft.companyId],
  );
  const pendingCustomer = pendingCustomerId
    ? companies.find((c) => String(c.id) === pendingCustomerId)
    : undefined;
  const { canAccess: canEditCompany, isPending: companyAccessPending } =
    useCanAccess({
      resource: "companies",
      action: "update",
      record: selectedCompany ?? undefined,
      enabled: !!selectedCompany,
    });
  const checkingPin =
    !!selectedCompany &&
    draft.lat != null &&
    draft.lng != null &&
    companyAccessPending;

  // Contacts, Capacity, Part Usage & Excel Fleet for the chosen customer
  const { data: companyContacts = [] } = useGetList(
    "contacts",
    {
      filter: selectedCompany ? { company_id: selectedCompany.id } : {},
      pagination: { page: 1, perPage: 100 },
      sort: { field: "id", order: "ASC" },
    },
    { enabled: Boolean(selectedCompany) },
  );
  const { data: existingCapacities = [] } = useGetList(
    "customer_capacity_profiles",
    {
      filter: selectedCompany ? { company_id: selectedCompany.id } : {},
      pagination: { page: 1, perPage: 5 },
      sort: { field: "updated_at", order: "DESC" },
    },
    { enabled: Boolean(selectedCompany) },
  );
  const { data: existingPartUsages = [] } = useGetList(
    "customer_part_usage",
    {
      filter: selectedCompany ? { company_id: selectedCompany.id } : {},
      pagination: { page: 1, perPage: 30 },
      sort: { field: "updated_at", order: "DESC" },
    },
    { enabled: Boolean(selectedCompany) },
  );
  const { data: excelFleets = [] } = useGetList(
    "customer_fleets",
    {
      filter: selectedCompany ? { company_id: selectedCompany.id } : {},
      pagination: { page: 1, perPage: 10 },
      sort: { field: "id", order: "ASC" },
    },
    { enabled: Boolean(selectedCompany) },
  );

  // Apply URL prefill (?companyId=... or ?productId=...) once master lists arrive
  const appliedParamRef = useRef<string>("");
  useEffect(() => {
    const paramKey = searchParams.toString();
    if (!paramKey || appliedParamRef.current === paramKey) return;
    const companyIdParam = searchParams.get("companyId");
    const productIdParam = searchParams.get("productId");

    if (companyIdParam && companies.length > 0) {
      const target = companies.find(
        (c) => String(c.id) === String(companyIdParam),
      );
      if (target) {
        if (String(target.id) !== draft.companyId) {
          if (desktop && (draft.companyId || draft.creatingNewCustomer)) {
            setPendingCustomerId(String(target.id));
          } else {
            selectExistingCompany(target);
          }
        }
        appliedParamRef.current = paramKey;
      }
    }
    if (productIdParam && products.length > 0) {
      const prod = products.find(
        (p) => String(p.id) === String(productIdParam),
      );
      if (prod) {
        setDraft((prev) => {
          if (
            prev.partLines.some(
              (line) => String(line.productId) === String(prod.id),
            )
          ) {
            return prev;
          }
          return {
            ...prev,
            partLines: [
              ...prev.partLines,
              {
                key: `prod-${prod.id}`,
                productId: prod.id,
                partNumber: String(prod.part_number ?? ""),
                name: String(prod.name ?? ""),
                quantity: 0,
                uom: String(prod.uom || "pcs"),
                urgency: "this_season",
                isCustom: false,
              },
            ],
          };
        });
        appliedParamRef.current = paramKey;
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams, companies.length, products.length]);

  // Hydrate capacity defaults when switching customer
  const hydratedCapForRef = useRef<string | null>(
    restoredDraft ? draft.companyId : null,
  );
  useEffect(() => {
    if (!selectedCompany) return;
    const cid = String(selectedCompany.id);
    if (hydratedCapForRef.current === cid) return;
    const latestCap = existingCapacities[0];
    if (latestCap) {
      hydratedCapForRef.current = cid;
      const fleets = Array.isArray(latestCap.fleet_breakdown)
        ? (latestCap.fleet_breakdown as FleetEntry[])
        : [];
      setDraft((prev) => ({
        ...prev,
        capSeason: String(latestCap.season_label || "2569/70"),
        capRole:
          (latestCap.capacity_role as FieldVisitDraft["capRole"]) || "owner",
        capFleets: fleets.length
          ? fleets
          : [
              {
                brand: "",
                model: "",
                count: Number(latestCap.total_vehicles || 0),
              },
            ],
        capTonsPerVehicle:
          latestCap.tons_per_vehicle != null
            ? String(latestCap.tons_per_vehicle)
            : "",
        capTotalTons:
          latestCap.total_tons_per_season != null
            ? String(latestCap.total_tons_per_season)
            : "",
        capPartUsage: existingPartUsages.length
          ? existingPartUsages.map((u) => ({
              tempId: `db-${u.id}`,
              partLabel: String(u.part_label ?? ""),
              qtyPerChange:
                u.qty_per_change != null ? String(u.qty_per_change) : "",
              intervalValue:
                u.change_interval_value != null
                  ? String(u.change_interval_value)
                  : "",
              intervalUnit:
                (u.change_interval_unit as ReplacementIntervalUnit) || "tons",
              currentBrand: String(u.current_brand ?? ""),
            }))
          : prev.capPartUsage,
      }));
    }
  }, [selectedCompany, existingCapacities, existingPartUsages]);

  function selectExistingCompany(company: Record<string, any>) {
    const coords =
      company.latitude != null && company.longitude != null
        ? { lat: Number(company.latitude), lng: Number(company.longitude) }
        : extractCoordsFromText(
            `${company.google_maps_url ?? ""} ${company.name ?? ""} ${company.address ?? ""}`,
          );
    const locParts = [
      company.city ? `อ.${company.city}` : null,
      company.province ? `จ.${company.province}` : null,
      company.location_note || null,
    ].filter(Boolean);
    hydratedCapForRef.current = null;
    setDraft((prev) => ({
      ...prev,
      companyId: String(company.id),
      creatingNewCustomer: false,
      lat: coords?.lat ?? prev.lat,
      lng: coords?.lng ?? prev.lng,
      locationText: locParts.join(" ") || prev.locationText,
      selectedContactIds: [],
    }));
    setCustomerSearch("");
  }

  // Filtered customer list
  const filteredCompanies = useMemo(() => {
    const q = customerSearch.trim().normalize("NFKC").toLowerCase();
    if (!q) {
      return companies.filter(
        (company) => !/^(?:ERP_Code_|รหัส ERP )/i.test(company.name ?? ""),
      );
    }
    return companies.filter((c) => {
      const source = c.custom_fields?.customer_segmentation_2026;
      return [
        c.name,
        c.customer_code,
        c.custom_fields?.d365_master?.customer_account,
        c.custom_fields?.d365_master?.invoice_account,
        c.custom_fields?.d365_master?.original_name,
        c.custom_fields?.d365_master?.original_code,
        c.province,
        c.city,
        c.phone_number,
        ...(Array.isArray(source?.erp_codes) ? source.erp_codes : []),
        ...(Array.isArray(source?.names) ? source.names : []),
      ].some((val) =>
        String(val ?? "")
          .normalize("NFKC")
          .toLowerCase()
          .includes(q),
      );
    });
  }, [companies, customerSearch]);

  // Duplicate check when creating a new customer (fuzzy score + Thai substring match)
  const duplicateCandidates = useMemo(() => {
    const rawName = draft.newCustomerName.trim();
    if (
      !draft.creatingNewCustomer ||
      (!rawName && !draft.newCustomerPhone.trim())
    )
      return [];
    const strict = findDuplicateCandidates(
      {
        name: rawName,
        phone_number: draft.newCustomerPhone,
      },
      companies,
    );
    const seen = new Set(strict.map((m) => String(m.record.id)));
    const norm = (s: string) =>
      s
        .normalize("NFKC")
        .replace(/น\u0e4d\u0e32/g, "น้ำ")
        .toLowerCase()
        .replace(/[\s_(),.\-/]+/g, "");
    const needle = norm(rawName);
    const substringMatches =
      needle.length >= 4
        ? companies
            .filter((c) => {
              if (seen.has(String(c.id))) return false;
              const hay = norm(String(c.name ?? ""));
              return (
                hay.includes(needle) ||
                (hay.length >= 4 && needle.includes(hay))
              );
            })
            .map((record) => ({
              record,
              score: 0.75,
              reasons: ["name"],
            }))
        : [];
    return [...strict, ...substringMatches].slice(0, 4);
  }, [
    draft.creatingNewCustomer,
    draft.newCustomerName,
    draft.newCustomerPhone,
    companies,
  ]);

  // Filtered products
  const filteredProducts = useMemo(() => {
    const q = partSearch.trim().toLowerCase();
    return products.filter((p) => {
      if (familyFilter !== "all") {
        if (familyFilter === "other") {
          if (p.node_id != null) return false;
        } else if (String(p.node_id) !== familyFilter) {
          return false;
        }
      }
      return matchesPart(p, q);
    });
  }, [products, familyFilter, partSearch]);

  const totalVehicles = totalFleetVehicles(draft.capFleets);
  const totalTonsNum = draft.capTotalTons ? Number(draft.capTotalTons) : null;

  // Assign group directly to an existing company if unassigned
  const handleQuickAssignGroup = async (groupCode: CustomerGroupCode) => {
    if (!selectedCompany) return;
    const optionId = byCode.get(groupCode)?.optionId;
    if (!optionId) return;
    try {
      await dataProvider.update("companies", {
        id: selectedCompany.id,
        previousData: selectedCompany,
        data: { ...selectedCompany, customer_group_id: optionId },
      });
      notify(
        locale === "th"
          ? "อัปเดตกลุ่มลูกค้าเรียบร้อยแล้ว"
          : "Customer group updated",
        { type: "success" },
      );
    } catch (error) {
      notify(error instanceof Error ? error.message : String(error), {
        type: "error",
      });
    }
  };

  // GPS Capture
  const handleCaptureGps = () => {
    if (!navigator.geolocation) {
      notify(translate("ddc.field.gps_unavailable"), { type: "warning" });
      return;
    }
    setGpsBusy(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lng = Number(pos.coords.longitude.toFixed(6));
        const acc = Math.round(pos.coords.accuracy || 0);
        setDraft((prev) => ({
          ...prev,
          lat,
          lng,
          gpsAccuracyM: acc,
          locationText:
            prev.locationText ||
            `GPS ${lat.toFixed(5)}, ${lng.toFixed(5)}${acc ? ` (±${acc} ม.)` : ""}`,
        }));
        setGpsBusy(false);
        notify(translate("ddc.field.gps_captured"), { type: "success" });
      },
      () => {
        setGpsBusy(false);
        notify(translate("ddc.field.gps_unavailable"), { type: "warning" });
      },
      { enableHighAccuracy: true, timeout: 10_000, maximumAge: 30_000 },
    );
  };

  // Handle pasting a Google Maps URL or DMS coords into locationText
  const handleLocationInputChange = (value: string) => {
    const parsed = extractCoordsFromText(value);
    setDraft((prev) => ({
      ...prev,
      locationText: value,
      ...(parsed ? { lat: parsed.lat, lng: parsed.lng } : {}),
    }));
  };

  // Parts cart operations
  const adjustProductQty = (product: Record<string, any>, delta: number) => {
    setDraft((prev) => {
      const existing = prev.partLines.find(
        (l) => !l.isCustom && String(l.productId) === String(product.id),
      );
      if (existing) {
        const nextQty = Math.max(0, existing.quantity + delta);
        if (nextQty === 0) {
          return {
            ...prev,
            partLines: prev.partLines.filter((l) => l.key !== existing.key),
          };
        }
        return {
          ...prev,
          partLines: prev.partLines.map((l) =>
            l.key === existing.key ? { ...l, quantity: nextQty } : l,
          ),
        };
      }
      if (delta <= 0) return prev;
      return {
        ...prev,
        partLines: [
          ...prev.partLines,
          {
            key: `prod-${product.id}`,
            productId: product.id,
            partNumber: String(product.part_number ?? ""),
            name: String(product.name ?? ""),
            quantity: delta,
            uom: String(product.uom || "pcs"),
            urgency: "this_season",
            isCustom: false,
          },
        ],
      };
    });
  };

  const updatePartLine = (key: string, patch: Partial<SelectedPartLine>) => {
    setDraft((prev) => ({
      ...prev,
      partLines: prev.partLines.map((line) =>
        line.key === key ? { ...line, ...patch } : line,
      ),
    }));
  };

  const addCustomPartLine = () => {
    const name = customPartName.trim();
    const qty = Number(customPartQty);
    if (!name) return;
    if (!Number.isFinite(qty) || qty <= 0) {
      document.getElementById("visit-custom-qty")?.focus();
      notify(
        th
          ? "กรุณาระบุจำนวนพาร์ทมากกว่า 0"
          : "Enter a part quantity greater than zero.",
        { type: "warning" },
      );
      return;
    }
    setDraft((prev) => ({
      ...prev,
      partLines: [
        ...prev.partLines,
        {
          key: `custom-${Date.now()}`,
          productId: null,
          partNumber: "CUSTOM",
          name,
          quantity: qty,
          uom: "pcs",
          urgency: "this_season",
          isCustom: true,
        },
      ],
    }));
    setCustomPartName("");
    setCustomPartQty("");
  };

  // Inline contact addition (staged in draft, persisted on save)
  const addPendingContact = () => {
    if (!contactInput.name.trim()) {
      notify(
        locale === "th"
          ? "กรุณาระบุชื่อผู้ติดต่อ"
          : "Please enter contact name",
        { type: "warning" },
      );
      return;
    }
    const created: DraftContact = {
      tempId: `pending-${Date.now()}`,
      name: contactInput.name.trim(),
      role: contactInput.role.trim(),
      phone: contactInput.phone.trim(),
      lineId: contactInput.lineId.trim(),
    };
    setDraft((prev) => ({
      ...prev,
      pendingContacts: [...prev.pendingContacts, created],
    }));
    setContactInput({ name: "", role: "เจ้าของ", phone: "", lineId: "" });
    setContactFormOpen(false);
  };

  // Photos capture / attach with auto-compression
  const handlePhotosPicked = async (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);
    event.target.value = "";
    if (!files.length) return;
    setPhotoBusy(true);
    try {
      const processed: DraftPhoto[] = [];
      for (const file of files) {
        const compressed = await compressFieldImage(file, 1400, 0.78);
        const blob = await (await fetch(compressed.dataUrl)).blob();
        const uploaded = await uploadMediaFile(
          blob,
          "field-visits",
          compressed.fileName || "visit-photo.jpg",
        );
        processed.push({
          id: crypto.randomUUID(),
          tag: activePhotoTag,
          caption: "",
          fileName: compressed.fileName,
          src: uploaded.url,
          approxKb: compressed.approxKb,
        });
      }
      setDraft((prev) => ({
        ...prev,
        photos: [...prev.photos, ...processed],
      }));
    } catch (error) {
      notify(
        error instanceof Error
          ? error.message
          : locale === "th"
            ? "ไม่สามารถอ่านรูปภาพได้"
            : "Could not process image",
        { type: "error" },
      );
    } finally {
      setPhotoBusy(false);
    }
  };

  // Capacity bidirectional update
  const handleCapTonnageChange = (
    field: "tonsPerVehicle" | "totalTons",
    raw: string,
  ) => {
    const num = raw.trim() === "" ? null : Number(raw);
    const calc = computeCapacityTotals({
      totalVehicles,
      tonsPerVehicle:
        field === "tonsPerVehicle"
          ? num
          : draft.capTonsPerVehicle
            ? Number(draft.capTonsPerVehicle)
            : null,
      totalTons:
        field === "totalTons"
          ? num
          : draft.capTotalTons
            ? Number(draft.capTotalTons)
            : null,
      editedField: field,
    });
    setDraft((prev) => ({
      ...prev,
      capTonsPerVehicle:
        field === "tonsPerVehicle"
          ? raw
          : calc.tonsPerVehicle != null
            ? String(calc.tonsPerVehicle)
            : "",
      capTotalTons:
        field === "totalTons"
          ? raw
          : calc.totalTons != null
            ? String(calc.totalTons)
            : "",
    }));
  };

  const handleFleetRowChange = (index: number, patch: Partial<FleetEntry>) => {
    setDraft((prev) => {
      const nextFleets = prev.capFleets.map((row, i) =>
        i === index ? { ...row, ...patch } : row,
      );
      const nextVeh = totalFleetVehicles(nextFleets);
      const calc = computeCapacityTotals({
        totalVehicles: nextVeh,
        tonsPerVehicle: prev.capTonsPerVehicle
          ? Number(prev.capTonsPerVehicle)
          : null,
        totalTons: prev.capTotalTons ? Number(prev.capTotalTons) : null,
        editedField: "vehicles",
      });
      return {
        ...prev,
        capFleets: nextFleets,
        capTonsPerVehicle:
          calc.tonsPerVehicle != null
            ? String(calc.tonsPerVehicle)
            : prev.capTonsPerVehicle,
        capTotalTons:
          calc.totalTons != null ? String(calc.totalTons) : prev.capTotalTons,
      };
    });
  };

  const handleClearDraft = () => {
    setSaveError("");
    setDraft(emptyDraft());
    setRestoredDraft(false);
    setCustomerSearch("");
    setPartSearch("");
  };

  const handleSaveVisit = async (openSoRequest = false) => {
    if (saveInProgress.current || photoBusy || gpsBusy || checkingPin) return;
    if (!selectedCompany && !draft.creatingNewCustomer) {
      document.getElementById("visit-customer-search")?.focus();
      notify(
        locale === "th"
          ? "กรุณาเลือกลูกค้า หรือกดเพิ่มลูกค้าใหม่ก่อนบันทึก"
          : "Please select or create a customer first",
        { type: "warning" },
      );
      return;
    }
    if (draft.creatingNewCustomer && !draft.newCustomerName.trim()) {
      document.getElementById("visit-new-customer")?.focus();
      notify(
        locale === "th" ? "กรุณาระบุชื่อลูกค้าใหม่" : "Enter customer name",
        { type: "warning" },
      );
      return;
    }
    if (customPartName.trim() || customPartQty.trim()) {
      document.getElementById("visit-custom-name")?.focus();
      notify(
        th
          ? "เพิ่มพาร์ทนอกแค็ตตาล็อกลงในรายการหรือล้างช่องก่อนบันทึก"
          : "Add the unlisted part to the visit or clear its fields before saving.",
        { type: "warning" },
      );
      return;
    }
    if (
      draft.capExpanded &&
      draft.capPartUsage.some(
        (row) =>
          !row.partLabel.trim() &&
          (row.currentBrand.trim() || row.qtyPerChange || row.intervalValue),
      )
    ) {
      goToSection(4);
      notify(
        th
          ? "กรุณาระบุชื่อพาร์ทในรอบเปลี่ยนอะไหล่"
          : "Enter the part name for each replacement interval.",
        { type: "warning" },
      );
      return;
    }
    const zeroQtyPart = draft.partLines.find(
      (line) => !Number.isFinite(line.quantity) || line.quantity <= 0,
    );
    if (zeroQtyPart) {
      document.getElementById("visit-qty-" + zeroQtyPart.key)?.focus();
      notify(
        locale === "th"
          ? `กรุณาระบุจำนวนมากกว่า 0 สำหรับพาร์ท ${zeroQtyPart.partNumber || zeroQtyPart.name} หรือลบรายการออกก่อนบันทึก`
          : `Enter a quantity greater than 0 for ${zeroQtyPart.partNumber || zeroQtyPart.name}, or remove it before saving`,
        { type: "warning" },
      );
      return;
    }

    const outcome =
      draft.outcome.trim() ||
      (draft.decision === "follow" ? draft.summary.trim() : "");
    if (!validDecision(draft.decision, draft.followUpDate, outcome)) {
      goToSection(6);
      notify(
        th
          ? "ระบุผลหรือเหตุผล และเลือกวันนัดตั้งแต่วันนี้สำหรับงานที่ยังไม่ปิด"
          : "Enter an outcome and a current or future date for open work.",
        { type: "warning" },
      );
      return;
    }
    saveInProgress.current = true;
    setSaving(true);
    setSaveError("");
    try {
      const { companyId } = await saveWorkspaceChanges(
        workspaceProvider,
        async (tx) => {
          const nowIso = new Date().toISOString();
          let companyId = selectedCompany?.id;
          let companyName =
            selectedCompany?.name ?? draft.newCustomerName.trim();
          const groupOptionId =
            byCode.get(draft.newCustomerGroupCode)?.optionId ?? null;
          const mapsUrl = buildGoogleMapsUrl(
            draft.lat,
            draft.lng,
            draft.locationText,
          );

          // 1. Create or update customer (Group & GPS location)
          if (companyId == null) {
            const createdCompany = await tx.create("companies", {
              data: {
                name: draft.newCustomerName.trim(),
                customer_group_id: groupOptionId,
                province: draft.newCustomerProvince.trim() || null,
                city: draft.newCustomerCity.trim() || null,
                phone_number: draft.newCustomerPhone.trim() || null,
                country: "TH",
                org_type: "standalone",
                latitude: draft.lat,
                longitude: draft.lng,
                google_maps_url: mapsUrl,
                location_note: draft.locationText.trim() || null,
                sales_id: accountId,
              },
            });
            companyId = createdCompany.data.id;
            companyName = createdCompany.data.name;
          } else if (
            canEditCompany &&
            draft.updateCustomerLocation &&
            draft.lat != null &&
            draft.lng != null
          ) {
            await tx.update("companies", {
              id: companyId,
              previousData: selectedCompany!,
              data: {
                ...selectedCompany,
                latitude: draft.lat,
                longitude: draft.lng,
                google_maps_url: mapsUrl,
                location_note:
                  draft.locationText.trim() ||
                  selectedCompany?.location_note ||
                  null,
              },
            });
          }

          // 2. Create any newly added contacts
          const createdContactIds: Array<number | string> = [];
          for (let i = 0; i < draft.pendingContacts.length; i += 1) {
            const ct = draft.pendingContacts[i];
            const parts = ct.name.trim().split(/\s+/);
            const firstName = parts[0] ?? ct.name.trim();
            const lastName = parts.slice(1).join(" ");
            const res = await tx.create("contacts", {
              data: {
                first_name: firstName,
                last_name: lastName,
                title: ct.role || null,
                company_id: companyId,
                company_name: companyName,
                line_id: ct.lineId || null,
                phone_jsonb: ct.phone
                  ? [{ number: ct.phone, type: "Work" }]
                  : [],
                email_jsonb: [],
                is_primary: companyContacts.length === 0 && i === 0,
                sales_id: accountId,
                first_seen: nowIso,
                last_seen: nowIso,
                tags: [],
              },
            });
            createdContactIds.push(res.data.id);
          }

          // 3. Create Activity (Visit Timeline Log)
          const matchedType =
            activityTypes.find((opt) => opt.code === draft.activityTypeCode) ??
            activityTypes[0];
          const typeLabel =
            QUICK_ACTIVITY_TYPES.find((t) => t.code === draft.activityTypeCode)
              ?.th ?? "เข้าพบลูกค้า";
          const subject = `${typeLabel} · ${companyName}`;
          const activityRes = await tx.create("activities", {
            data: {
              activity_type_id: matchedType?.id ?? null,
              subject,
              company_id: companyId,
              start_at: nowIso,
              logged_at: nowIso,
              location: draft.locationText.trim() || null,
              checkin_lat: draft.lat,
              checkin_lng: draft.lng,
              checkin_accuracy_m: draft.gpsAccuracyM,
              status: "completed",
              discussion: draft.summary.trim() || null,
              outcome,
              ...(import.meta.env.VITE_REMOTE_WORKSPACE === "true"
                ? { contact_decision: draft.decision }
                : {}),
              follow_up_date: draft.followUpDate || null,
              sales_id: accountId,
            },
          });
          const activityId = activityRes.data.id;

          // 4. Link contacts met -> activity_participants
          const allMetContactIds = [
            ...draft.selectedContactIds,
            ...createdContactIds.map(String),
          ];
          for (const contactId of allMetContactIds) {
            await tx.create("activity_participants", {
              data: {
                activity_id: activityId,
                contact_id: Number.isNaN(Number(contactId))
                  ? contactId
                  : Number(contactId),
              },
            });
          }

          // 5. Persist DDC Parts needed + Qty -> activity_products
          for (const line of draft.partLines) {
            await tx.create("activity_products", {
              data: {
                activity_id: activityId,
                product_id: line.productId,
                custom_part_name: line.isCustom ? line.name : null,
                quantity: line.quantity,
                uom: line.uom || "pcs",
                urgency: line.urgency,
                notes: line.isCustom
                  ? line.name
                  : `${line.partNumber} · ${line.name}`,
              },
            });
          }

          // 5b. Optional: Auto-create RFQ + rfq_items when checked
          if (draft.createRfq && draft.partLines.length > 0) {
            const rfqRes = await tx.create("rfqs", {
              data: {
                company_id: companyId,
                contact_id: allMetContactIds[0]
                  ? Number(allMetContactIds[0]) || allMetContactIds[0]
                  : null,
                subject: `RFQ จากการเข้าพบ · ${companyName}`,
                received_date: bangkokToday(new Date(nowIso)),
                customer_requirements: draft.summary.trim() || null,
                status: "registered",
                engineering_review_status: "not_required",
                follow_up_date: draft.followUpDate || null,
                sales_id: accountId,
              },
            });
            for (let idx = 0; idx < draft.partLines.length; idx += 1) {
              const line = draft.partLines[idx];
              await tx.create("rfq_items", {
                data: {
                  rfq_id: rfqRes.data.id,
                  line_no: idx + 1,
                  product_id: line.productId,
                  description: `${line.partNumber} ${line.name}`.trim(),
                  quantity: line.quantity,
                  uom: line.uom || "pcs",
                },
              });
            }
          }

          // 6. Persist Field Photos -> activity_photos
          for (const ph of draft.photos) {
            await tx.create("activity_photos", {
              data: {
                company_id: companyId,
                activity_id: activityId,
                photo_tag: ph.tag,
                caption: ph.caption.trim() || ph.fileName,
                file_name: ph.fileName,
                image_src: ph.src,
                latitude: draft.lat,
                longitude: draft.lng,
                taken_at: nowIso,
                sales_id: accountId,
              },
            });
          }

          // 7. Persist Customer Capacity & Part Replacement Frequency (if opened/filled)
          const validFleets = draft.capFleets.filter(
            (f) => f.brand.trim() || f.model.trim() || Number(f.count) > 0,
          );
          const capVehicles = totalFleetVehicles(validFleets);
          const capTotalTons = draft.capTotalTons
            ? Number(draft.capTotalTons)
            : null;
          const capTonsPerVeh = draft.capTonsPerVehicle
            ? Number(draft.capTonsPerVehicle)
            : null;

          if (
            draft.capExpanded &&
            (validFleets.length > 0 ||
              capTotalTons != null ||
              capTonsPerVeh != null)
          ) {
            await tx.create("customer_capacity_profiles", {
              data: {
                company_id: companyId,
                season_label: draft.capSeason || "2569/70",
                capacity_role: draft.capRole,
                total_vehicles: capVehicles || null,
                tons_per_vehicle: capTonsPerVeh,
                total_tons_per_season: capTotalTons,
                fleet_breakdown: validFleets,
                sales_id: accountId,
              },
            });
          }
          if (draft.capExpanded) {
            for (const u of draft.capPartUsage) {
              if (!u.partLabel.trim()) continue;
              const qtyChange = u.qtyPerChange ? Number(u.qtyPerChange) : null;
              const intVal = u.intervalValue ? Number(u.intervalValue) : null;
              const estSeason = computeEstimatedSeasonQty({
                qtyPerChange: qtyChange,
                intervalValue: intVal,
                intervalUnit: u.intervalUnit,
                totalTonsPerSeason: capTotalTons,
                totalVehicles: capVehicles,
              });
              await tx.create("customer_part_usage", {
                data: {
                  company_id: companyId,
                  part_label: u.partLabel.trim(),
                  qty_per_change: qtyChange,
                  change_interval_value: intVal,
                  change_interval_unit: u.intervalUnit,
                  estimated_season_qty: estSeason,
                  current_brand: u.currentBrand.trim() || null,
                  recorded_activity_id: activityId,
                  sales_id: accountId,
                },
              });
            }
          }

          // 8. Optional follow-up reminder -> action_items
          if (draft.followUpDate) {
            await tx.create("action_items", {
              data: {
                activity_id: activityId,
                company_id: companyId,
                description:
                  draft.outcome.trim() ||
                  draft.summary.trim() ||
                  `ติดตามผลลูกค้า ${companyName}`,
                due_date: draft.followUpDate,
                ...(import.meta.env.VITE_REMOTE_WORKSPACE === "true"
                  ? { contact_decision: draft.decision }
                  : {}),
                status: "open",
                sales_id: accountId,
              },
            });
          }

          return { companyId, activityId };
        },
      );

      try {
        if (!adminView) localStorage.removeItem(draftKey);
      } catch {
        notify(
          th
            ? "บันทึกแล้ว แต่ล้างแบบร่างในเครื่องไม่สำเร็จ"
            : "Saved, but the local draft could not be cleared.",
          { type: "warning" },
        );
      }
      setDraft(emptyDraft());
      notify(translate("ddc.field.saved_visit"), { type: "success" });
      navigate(
        openSoRequest
          ? soRequestPath(companyId)
          : `/companies/${companyId}/show`,
      );
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : th
            ? "ไม่สามารถบันทึกการเข้าพบได้"
            : "Unable to save this visit.";
      setSaveError(message);
      notify(message, { type: "error" });
    } finally {
      saveInProgress.current = false;
      setSaving(false);
    }
  };

  // Steps 1 and 7 are required. Other sections validate any values the user enters.
  const completed = [
    Boolean(
      selectedCompany ||
      (draft.creatingNewCustomer && draft.newCustomerName.trim()),
    ),
    Boolean(draft.lat != null || draft.locationText.trim()),
    draft.selectedContactIds.length + draft.pendingContacts.length > 0,
    draft.partLines.length > 0 && draft.partLines.every((l) => l.quantity > 0),
    draft.capExpanded && (totalVehicles > 0 || Boolean(draft.capTotalTons)),
    draft.photos.length > 0,
    validDecision(
      draft.decision,
      draft.followUpDate,
      draft.outcome.trim() ||
        (draft.decision === "follow" ? draft.summary : ""),
    ),
  ];
  const completedSteps = completed.filter(Boolean).length;
  const sections = th
    ? [
        "ลูกค้า",
        "สถานที่",
        "ผู้ติดต่อ",
        "สินค้า",
        "การใช้งาน",
        "รูปภาพ",
        "สรุปและบันทึก",
      ]
    : [
        "Customer",
        "Location",
        "Contacts",
        "Products",
        "Usage",
        "Photos",
        "Review & save",
      ];
  const goToSection = (index: number) => {
    if (desktop) setActiveSection(index);
    const section = document.getElementById("visit-section-" + (index + 1));
    section?.focus({ preventScroll: true });
    section?.scrollIntoView({ block: "start" });
  };
  const keepVisitDraft = () => {
    setPendingCustomerId(undefined);
    const next = new URLSearchParams(searchParams);
    next.delete("companyId");
    setSearchParams(next, { replace: true });
  };

  const selectedGroupResolution = selectedCompany
    ? resolveForCompany(selectedCompany)
    : null;

  const participants = [
    ...companyContacts
      .filter((c) => draft.selectedContactIds.includes(String(c.id)))
      .map((c) => [c.first_name, c.last_name].filter(Boolean).join(" ")),
    ...draft.pendingContacts.map((c) => c.name),
  ];
  const type = QUICK_ACTIVITY_TYPES.find(
    (item) => item.code === draft.activityTypeCode,
  );
  const sectionIcons = [
    Users,
    MapPin,
    UserPlus,
    Package,
    Tractor,
    Camera,
    ClipboardList,
  ];
  useEffect(() => {
    if (!desktop) return;
    const cards = Array.from(
      document.querySelectorAll<HTMLElement>(
        ".field-visit [id^=visit-section-]",
      ),
    );
    let frame = 0;
    const updateActive = () => {
      const current = cards.filter(
        (card) =>
          card.getBoundingClientRect().top <=
          Math.max(220, window.innerHeight * 0.35),
      ).length;
      // A short last step cannot always scroll to the top on taller screens.
      const last = cards[cards.length - 1]?.getBoundingClientRect();
      const atReview = last && last.bottom <= window.innerHeight + 1;
      setActiveSection(atReview ? cards.length - 1 : Math.max(0, current - 1));
      frame = 0;
    };
    const schedule = () => {
      if (!frame) frame = window.requestAnimationFrame(updateActive);
    };
    document.addEventListener("scroll", schedule, true);
    schedule();
    return () => {
      document.removeEventListener("scroll", schedule, true);
      cancelAnimationFrame(frame);
    };
  }, [desktop]);

  return (
    <div
      className="field-workspace field-visit"
      aria-busy={saving}
      inert={saving}
    >
      {/* Top Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1>
            {desktop ? (
              <>
                <MapPin />
                {th ? "บันทึกเข้าพบลูกค้า" : "Field visit"}
                {th && <small>Field Visit</small>}
              </>
            ) : (
              translate("ddc.field.quick_visit")
            )}
          </h1>
          <p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground tabular-nums">
            <Clock className="size-3.5" aria-hidden="true" />
            <span>
              {locale === "th" ? "บันทึกเวลาอัตโนมัติ " : "Auto-timestamp "}
              {nowText}
            </span>
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span
            className="rounded-md border border-border bg-card px-2.5 py-1 text-xs font-semibold text-foreground tabular-nums"
            title={
              locale === "th"
                ? "เลือกลูกค้าในส่วนที่ 1 และระบุผลการเข้าพบในส่วนที่ 7"
                : "Select a customer in step 1 and record the result in step 7."
            }
          >
            {completedSteps}/7 {locale === "th" ? "ส่วน" : "sections"}
          </span>
          {(draft.companyId ||
            draft.newCustomerName ||
            draft.partLines.length > 0 ||
            draft.summary) && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleClearDraft}
            >
              <RotateCcw className="size-3.5" aria-hidden="true" />
              {translate("ddc.field.clear_draft")}
            </Button>
          )}
        </div>
      </div>

      <nav
        className="visit-nav"
        aria-label={th ? "ไปยังส่วนของบันทึก" : "Visit sections"}
      >
        <select
          className="ddc-select"
          value=""
          aria-label={th ? "ไปยังส่วน" : "Go to section"}
          onChange={(event) => goToSection(Number(event.target.value))}
        >
          <option value="" disabled>
            {th ? "ไปยังส่วน…" : "Go to section…"}
          </option>
          {sections.map((section, index) => (
            <option key={section} value={index}>
              {index + 1}. {section}
              {completed[index] ? " ✓" : ""}
            </option>
          ))}
        </select>
        {sections.map((section, index) => {
          const Icon = sectionIcons[index];
          return (
            <button
              key={section}
              type="button"
              onClick={() => goToSection(index)}
              data-complete={completed[index]}
              aria-current={
                desktop && activeSection === index ? "step" : undefined
              }
            >
              {desktop && <Icon aria-hidden="true" />}
              <span aria-hidden="true">
                {completed[index] ? <Check className="size-4" /> : index + 1}
              </span>
              {section}
            </button>
          );
        })}
      </nav>
      {draftLocalError && (
        <p role="alert" className="ddc-banner-warning rounded-lg p-3 text-sm">
          {th
            ? "เก็บร่างล่าสุดในเครื่องไม่ได้ โปรดบันทึกการเข้าพบก่อนออกจากหน้า"
            : "The latest draft could not be stored on this device. Save the visit before leaving."}
        </p>
      )}
      {restoredDraft && (
        <div className="ddc-banner-info flex items-center justify-between rounded-lg px-3.5 py-2.5 text-xs font-medium">
          <span>{translate("ddc.field.draft_restored")}</span>
          <button
            type="button"
            className="underline"
            onClick={() => setRestoredDraft(false)}
          >
            {locale === "th" ? "รับทราบ" : "Dismiss"}
          </button>
        </div>
      )}

      {/* SECTION 1: CUSTOMER + 5 GROUPS (REQ 1 & 4) */}
      <Card
        tabIndex={-1}
        id="visit-section-1"
        role="region"
        aria-label={sections[0]}
      >
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between gap-2">
            <CardTitle className="flex items-center gap-2 text-base font-semibold">
              <span className="flex size-6 shrink-0 items-center justify-center rounded-md bg-secondary text-xs font-semibold text-primary tabular-nums">
                1
              </span>
              {locale === "th"
                ? "ลูกค้าและกลุ่มลูกค้า *"
                : "Customer and group *"}
            </CardTitle>
            {(selectedCompany || draft.creatingNewCustomer) && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() =>
                  setDraft((prev) => ({
                    ...prev,
                    companyId: null,
                    creatingNewCustomer: false,
                  }))
                }
              >
                {locale === "th" ? "เปลี่ยนลูกค้า" : "Change"}
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          {selectedCompany ? (
            <div className="space-y-2.5 rounded-lg border border-border bg-muted/45 p-3.5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="ddc-banner-success fd-visit-selected rounded px-1.5 py-0.5 text-[11px] font-semibold">
                      {desktop && <Check aria-hidden="true" />}
                      {desktop
                        ? th
                          ? "เลือกลูกค้าแล้ว"
                          : "Customer selected"
                        : th
                          ? "มีในระบบแล้ว"
                          : "Existing"}
                    </span>
                    {selectedCompany.customer_code && (
                      <span className="font-mono text-xs text-muted-foreground">
                        {selectedCompany.customer_code}
                      </span>
                    )}
                    {desktop && (
                      <FieldDetails
                        resource="companies"
                        id={selectedCompany.id}
                        label={th ? "ดูข้อมูลลูกค้า" : "Customer details"}
                      />
                    )}
                  </div>
                  <div className="mt-1 text-base font-bold">
                    {selectedCompany.name}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {[
                      selectedCompany.city ? `อ.${selectedCompany.city}` : null,
                      selectedCompany.province
                        ? `จ.${selectedCompany.province}`
                        : null,
                      selectedCompany.phone_number,
                    ]
                      .filter(Boolean)
                      .join(" · ") || "—"}
                  </div>
                </div>
                {selectedGroupResolution?.group && (
                  <CustomerGroupBadge
                    code={selectedGroupResolution.group.code}
                    inferred={selectedGroupResolution.inferred}
                  />
                )}
              </div>

              {/* 1-tap group confirmation if legacy customer has no group_id yet */}
              {canEditCompany && selectedCompany.customer_group_id == null && (
                <div className="border-t pt-2.5">
                  <p className="mb-1.5 text-xs text-muted-foreground">
                    {locale === "th"
                      ? "ลูกค้ารายนี้ยังไม่ได้ระบุกลุ่ม — แตะเลือกกลุ่มลูกค้า (1–5):"
                      : "Assign customer group (1–5):"}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {groups.map((g) => (
                      <button
                        key={g.code}
                        type="button"
                        onClick={() => handleQuickAssignGroup(g.code)}
                        className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border bg-background px-2.5 py-1.5 text-xs font-medium hover:bg-secondary"
                      >
                        <CustomerGroupIcon code={g.code} />
                        <span>
                          {g.order}. {locale === "en" ? g.labelEn : g.labelTh}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : draft.creatingNewCustomer ? (
            <div className="space-y-3 rounded-xl border bg-muted/20 p-3.5">
              <div className="text-sm font-semibold text-primary">
                +{" "}
                {locale === "th"
                  ? "เพิ่มลูกค้าใหม่เข้าสู่ระบบ"
                  : "Add New Customer"}
              </div>
              <div>
                <label
                  htmlFor="visit-new-customer"
                  className="text-xs font-medium text-muted-foreground"
                >
                  {locale === "th"
                    ? "ชื่อลูกค้า / โรงงาน / ร้าน / อู่ / ไร่ *"
                    : "Customer name *"}
                </label>
                <Input
                  id="visit-new-customer"
                  aria-required="true"
                  value={draft.newCustomerName}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      newCustomerName: e.target.value,
                    }))
                  }
                  placeholder={
                    locale === "th"
                      ? "เช่น ไร่อ้อยลุงสมหมาย หรือ อู่ช่างต้อม"
                      : "Customer name"
                  }
                  className="mt-1 h-11"
                />
              </div>

              {/* Live Duplicate Warning */}
              {duplicateCandidates.length > 0 && (
                <div
                  role="alert"
                  className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs dark:border-amber-800 dark:bg-amber-950/50"
                >
                  <p className="flex items-center gap-1.5 font-semibold text-amber-900 dark:text-amber-200">
                    <AlertTriangle className="size-4 shrink-0" />
                    {locale === "th"
                      ? "พบลูกค้าชื่อ/เบอร์คล้ายกันในระบบแล้ว:"
                      : "Similar existing customers found:"}
                  </p>
                  <div className="mt-2 space-y-1.5">
                    {duplicateCandidates.map((m) => (
                      <div
                        key={String(m.record.id)}
                        className="flex items-center justify-between gap-2 rounded-lg bg-background/80 px-2.5 py-1.5"
                      >
                        <div className="min-w-0">
                          <div className="truncate font-semibold">
                            {m.record.name}
                          </div>
                          <div className="text-muted-foreground">
                            {Math.round(m.score * 100)}%{" "}
                            {m.record.province
                              ? `· จ.${m.record.province}`
                              : ""}
                          </div>
                        </div>
                        <Button
                          type="button"
                          size="sm"
                          onClick={() => selectExistingCompany(m.record)}
                        >
                          {locale === "th" ? "เลือกรายนี้" : "Use this"}
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* 5 Customer Groups (Large Tappable Buttons) */}
              <div>
                <label className="text-xs font-medium text-muted-foreground">
                  {locale === "th"
                    ? "กลุ่มลูกค้า (เลือก 1 แตะ) *"
                    : "Customer group *"}
                </label>
                <div className="mt-1.5 grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-5">
                  {CUSTOMER_GROUPS.map((g) => {
                    const active = draft.newCustomerGroupCode === g.code;
                    return (
                      <button
                        key={g.code}
                        type="button"
                        onClick={() =>
                          setDraft((prev) => ({
                            ...prev,
                            newCustomerGroupCode: g.code,
                          }))
                        }
                        className={`flex min-h-12 items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                          active
                            ? "border-primary bg-primary text-primary-foreground shadow-xs"
                            : "bg-background hover:bg-secondary"
                        }`}
                      >
                        <CustomerGroupIcon
                          code={g.code}
                          className="size-4 shrink-0"
                        />
                        <span>
                          {g.order}. {locale === "en" ? g.labelEn : g.labelTh}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid gap-2.5 sm:grid-cols-3">
                <CustomerLocationFields
                  province={draft.newCustomerProvince}
                  district={draft.newCustomerCity}
                  locale={locale}
                  onChange={(province, district) =>
                    setDraft((prev) => ({
                      ...prev,
                      newCustomerProvince: province,
                      newCustomerCity: district,
                    }))
                  }
                />
                <div>
                  <label className="text-xs text-muted-foreground">
                    {locale === "th" ? "เบอร์โทรร้าน/สำนักงาน" : "Main phone"}
                  </label>
                  <Input
                    inputMode="tel"
                    aria-label={th ? "เบอร์โทรร้านหรือสำนักงาน" : "Main phone"}
                    value={draft.newCustomerPhone}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        newCustomerPhone: e.target.value,
                      }))
                    }
                    placeholder="08x-xxx-xxxx"
                    className="mt-1 h-11"
                  />
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-2.5">
              <div className="relative">
                <Search className="pointer-events-none absolute top-3.5 left-3 size-4 text-muted-foreground" />
                <Input
                  id="visit-customer-search"
                  aria-label={th ? "ค้นหาลูกค้า" : "Search customers"}
                  type="search"
                  value={customerSearch}
                  onChange={(e) => setCustomerSearch(e.target.value)}
                  placeholder={
                    locale === "th"
                      ? "ค้นหาชื่อลูกค้า, โรงงาน, อู่, ไร่, จังหวัด หรือรหัสลูกค้า..."
                      : "Search customer name, code, province or phone..."
                  }
                  className="h-11 pl-9"
                />
              </div>

              <p role="status" className="text-xs text-muted-foreground">
                {customersPending
                  ? locale === "th"
                    ? "กำลังโหลดรายชื่อลูกค้า…"
                    : "Loading customers…"
                  : customersError
                    ? locale === "th"
                      ? "โหลดรายชื่อลูกค้าไม่สำเร็จ"
                      : "Could not load customers"
                    : locale === "th"
                      ? `แสดง ${filteredCompanies.length} จาก ${customerTotal ?? companies.length} รายในฐานลูกค้า`
                      : `Showing ${filteredCompanies.length} of ${customerTotal ?? companies.length} customer records`}
              </p>

              <div className="max-h-64 space-y-1.5 overflow-y-auto pr-0.5">
                {filteredCompanies.map((c) => {
                  const res = resolveForCompany(c);
                  return (
                    <button
                      key={String(c.id)}
                      type="button"
                      onClick={() => selectExistingCompany(c)}
                      className="flex min-h-12 w-full items-center justify-between gap-2 rounded-xl border bg-background px-3 py-2 text-left transition hover:bg-secondary/60"
                    >
                      <div className="min-w-0">
                        <div className="truncate text-sm font-semibold">
                          {c.name}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {[
                            c.customer_code,
                            c.city ? `อ.${c.city}` : null,
                            c.province ? `จ.${c.province}` : null,
                          ]
                            .filter(Boolean)
                            .join(" · ")}
                        </div>
                      </div>
                      {res.group && (
                        <CustomerGroupBadge
                          code={res.group.code}
                          inferred={res.inferred}
                        />
                      )}
                    </button>
                  );
                })}
                {!customersPending &&
                  !customersError &&
                  filteredCompanies.length === 0 && (
                    <p className="py-3 text-center text-xs text-muted-foreground">
                      {locale === "th"
                        ? "ไม่พบลูกค้ารายนี้ในระบบ — กดปุ่มด้านล่างเพื่อเพิ่มใหม่"
                        : "No matching customer found — add a new one below"}
                    </p>
                  )}
              </div>

              <Button
                type="button"
                variant="outline"
                className="h-11 w-full border-dashed border-primary text-primary hover:bg-primary/5"
                onClick={() =>
                  setDraft((prev) => ({
                    ...prev,
                    creatingNewCustomer: true,
                    newCustomerName: customerSearch.trim(),
                  }))
                }
              >
                <Plus className="size-4" />
                {locale === "th"
                  ? `ยังไม่มีในระบบ? เพิ่มลูกค้าใหม่${customerSearch.trim() ? ` "${customerSearch.trim()}"` : ""}`
                  : `Add new customer${customerSearch.trim() ? ` "${customerSearch.trim()}"` : ""}`}
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* SECTION 2: LOCATION / GPS (REQ 3) */}
      <Card
        tabIndex={-1}
        id="visit-section-2"
        role="region"
        aria-label={sections[1]}
      >
        <CardHeader className="pb-3">
          <CardTitle className="flex flex-wrap items-center justify-between gap-2 text-base">
            <span className="flex items-center gap-2">
              <span className="flex size-6 shrink-0 items-center justify-center rounded-md bg-secondary text-xs font-semibold text-primary tabular-nums">
                2
              </span>
              {locale === "th" ? "สถานที่และพิกัดลูกค้า" : "Customer location"}
            </span>
            {draft.lat != null && draft.lng != null && (
              <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                <MapPin className="size-3.5" />
                {draft.lat.toFixed(4)}, {draft.lng.toFixed(4)}
              </span>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2.5">
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              className="h-11 flex-1 border-primary/50 text-primary"
              disabled={gpsBusy}
              onClick={handleCaptureGps}
            >
              <LocateFixed className="size-4" />
              {gpsBusy
                ? locale === "th"
                  ? "กำลังจับพิกัด GPS..."
                  : "Capturing GPS..."
                : locale === "th"
                  ? "ปักหมุดพิกัดปัจจุบัน (GPS)"
                  : "Capture Current GPS"}
            </Button>
            {(draft.lat != null || draft.locationText.trim()) && (
              <Button
                type="button"
                variant="secondary"
                className="h-11"
                nativeButton={false}
                render={
                  <a
                    href={
                      buildGoogleMapsUrl(
                        draft.lat,
                        draft.lng,
                        draft.locationText,
                      ) ?? "#"
                    }
                    target="_blank"
                    rel="noopener noreferrer"
                  />
                }
              >
                <ExternalLink className="size-4" />
                Google Maps
              </Button>
            )}
          </div>
          <Input
            aria-label={th ? "สถานที่หรือพิกัด" : "Location or coordinates"}
            value={draft.locationText}
            onChange={(e) => handleLocationInputChange(e.target.value)}
            placeholder={
              locale === "th"
                ? "ชื่อสถานที่ / อำเภอ-จังหวัด / หรือวางลิงก์ Google Maps หรือพิกัด"
                : "Location note, district/province, or paste Google Maps URL"
            }
            className="h-11"
          />
          {selectedCompany &&
            draft.lat != null &&
            !checkingPin &&
            !canEditCompany && (
              <p className="text-sm text-muted-foreground">
                {th
                  ? "พิกัดนี้จะบันทึกเฉพาะการเข้าพบ โดยคงพิกัดหลักของลูกค้าไว้"
                  : "This GPS pin will be saved with the visit only. The customer's primary pin will stay unchanged."}
              </p>
            )}
          {selectedCompany && draft.lat != null && canEditCompany && (
            <label className="flex items-center gap-2 text-xs text-muted-foreground">
              <input
                type="checkbox"
                checked={draft.updateCustomerLocation}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    updateCustomerLocation: e.target.checked,
                  }))
                }
                className="size-4 accent-primary"
              />
              {locale === "th"
                ? "อัปเดตพิกัดนี้เป็นพิกัดหลักของลูกค้าด้วย"
                : "Also save as customer's primary GPS pin"}
            </label>
          )}
        </CardContent>
      </Card>

      {/* SECTION 3: MULTI-CONTACTS + LINE ID (REQ 5) */}
      <Card
        tabIndex={-1}
        id="visit-section-3"
        role="region"
        aria-label={sections[2]}
      >
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between gap-2">
            <CardTitle className="flex items-center gap-2 text-base">
              <span className="flex size-6 shrink-0 items-center justify-center rounded-md bg-secondary text-xs font-semibold text-primary tabular-nums">
                3
              </span>
              {locale === "th"
                ? "ผู้ติดต่อ (เพิ่มได้มากกว่า 1 ชื่อ)"
                : "Contacts (Multiple allowed)"}
            </CardTitle>
            <Button
              type="button"
              variant="outline"
              size="sm"
              aria-expanded={contactFormOpen}
              onClick={() => setContactFormOpen((v) => !v)}
            >
              <UserPlus className="size-4" />
              {locale === "th" ? "เพิ่มผู้ติดต่อ" : "Add contact"}
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-2.5">
          {/* Existing contacts of selected customer */}
          {selectedCompany && companyContacts.length > 0 && (
            <div className="space-y-1.5">
              <p className="text-xs text-muted-foreground">
                {locale === "th"
                  ? "ติ๊กเลือกผู้ติดต่อที่พบในรอบนี้:"
                  : "Select contacts met on this visit:"}
              </p>
              {companyContacts.map((ct) => {
                const cid = String(ct.id);
                const checked = draft.selectedContactIds.includes(cid);
                const phone = ct.phone_jsonb?.[0]?.number ?? "";
                const fullName = [ct.first_name, ct.last_name]
                  .filter(Boolean)
                  .join(" ");
                return (
                  <div
                    key={cid}
                    className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5 ${
                      checked ? "border-primary bg-primary/5" : "bg-background"
                    }`}
                  >
                    <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() =>
                          setDraft((prev) => ({
                            ...prev,
                            selectedContactIds: checked
                              ? prev.selectedContactIds.filter((x) => x !== cid)
                              : [...prev.selectedContactIds, cid],
                          }))
                        }
                        className="size-4 accent-primary"
                      />
                      <div className="min-w-0">
                        <div className="truncate text-sm font-semibold">
                          {fullName}
                          {ct.title ? (
                            <span className="ml-1.5 text-xs font-normal text-muted-foreground">
                              · {ct.title}
                            </span>
                          ) : null}
                        </div>
                        <div className="flex flex-wrap gap-x-3 text-xs text-muted-foreground">
                          {phone ? <span>📞 {phone}</span> : null}
                          {ct.line_id ? (
                            <span>💬 LINE: {ct.line_id}</span>
                          ) : null}
                        </div>
                      </div>
                    </label>
                    <div className="flex shrink-0 items-center gap-1">
                      {phone && toTelHref(phone) && (
                        <Button
                          type="button"
                          size="icon"
                          variant="ghost"
                          className="size-9"
                          render={<a href={toTelHref(phone)!} />}
                          nativeButton={false}
                          aria-label={`${th ? "โทรหา" : "Call"} ${fullName}`}
                        >
                          <Phone className="size-4" />
                        </Button>
                      )}
                      {ct.line_id && toLineUrl(ct.line_id) && (
                        <Button
                          type="button"
                          size="icon"
                          variant="ghost"
                          className="size-9 text-emerald-600"
                          render={
                            <a
                              href={toLineUrl(ct.line_id)!}
                              target="_blank"
                              rel="noopener noreferrer"
                            />
                          }
                          nativeButton={false}
                          aria-label={`LINE ${fullName}`}
                        >
                          <MessageCircle className="size-4" />
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Newly staged contacts */}
          {draft.pendingContacts.length > 0 && (
            <div className="space-y-1.5">
              {draft.pendingContacts.map((ct) => (
                <div
                  key={ct.tempId}
                  className="flex items-center justify-between gap-2 rounded-xl border border-emerald-300 bg-emerald-50/50 px-3 py-2 text-sm dark:border-emerald-900 dark:bg-emerald-950/30"
                >
                  <div className="min-w-0">
                    <div className="font-semibold">
                      {ct.name}{" "}
                      <span className="text-xs font-normal text-muted-foreground">
                        {ct.role ? `· ${ct.role}` : ""} (
                        {locale === "th" ? "เพิ่มใหม่" : "New"})
                      </span>
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {ct.phone || "—"}{" "}
                      {ct.lineId ? `· LINE: ${ct.lineId}` : ""}
                    </div>
                  </div>
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    onClick={() =>
                      setDraft((prev) => ({
                        ...prev,
                        pendingContacts: prev.pendingContacts.filter(
                          (x) => x.tempId !== ct.tempId,
                        ),
                      }))
                    }
                  >
                    <Trash2 className="size-4 text-destructive" />
                  </Button>
                </div>
              ))}
            </div>
          )}

          {/* Inline Add Contact Form */}
          {(contactFormOpen ||
            (draft.creatingNewCustomer &&
              draft.pendingContacts.length === 0)) && (
            <div className="space-y-2.5 rounded-xl border bg-muted/20 p-3">
              <div className="grid gap-2 sm:grid-cols-2">
                <Input
                  aria-label={th ? "ชื่อผู้ติดต่อ" : "Contact name"}
                  value={contactInput.name}
                  onChange={(e) =>
                    setContactInput((p) => ({ ...p, name: e.target.value }))
                  }
                  placeholder={
                    locale === "th"
                      ? "ชื่อ / ชื่อเล่น * (เช่น คุณเป้, ช่างเอ็ม)"
                      : "Name / nickname *"
                  }
                  className="h-11"
                />
                <Input
                  aria-label={th ? "ตำแหน่งหรือบทบาท" : "Role or title"}
                  value={contactInput.role}
                  onChange={(e) =>
                    setContactInput((p) => ({ ...p, role: e.target.value }))
                  }
                  placeholder={
                    locale === "th" ? "ตำแหน่ง / บทบาท" : "Role / title"
                  }
                  className="h-11"
                />
                <Input
                  inputMode="tel"
                  aria-label={th ? "เบอร์โทร" : "Phone"}
                  value={contactInput.phone}
                  onChange={(e) =>
                    setContactInput((p) => ({ ...p, phone: e.target.value }))
                  }
                  placeholder={
                    locale === "th" ? "เบอร์โทร (08x-xxx-xxxx)" : "Phone"
                  }
                  className="h-11"
                />
                <Input
                  aria-label={th ? "LINE ID" : "LINE ID"}
                  value={contactInput.lineId}
                  onChange={(e) =>
                    setContactInput((p) => ({ ...p, lineId: e.target.value }))
                  }
                  placeholder="LINE ID"
                  className="h-11"
                />
              </div>
              <div className="flex flex-wrap gap-1.5">
                {ROLE_CHIPS.map((role) => (
                  <button
                    key={role}
                    type="button"
                    onClick={() => setContactInput((p) => ({ ...p, role }))}
                    className={`rounded-full border px-2.5 py-1 text-xs ${
                      contactInput.role === role
                        ? "border-primary bg-primary text-primary-foreground"
                        : "bg-background hover:bg-secondary"
                    }`}
                  >
                    {role}
                  </button>
                ))}
              </div>
              <div className="flex justify-end gap-2">
                {contactFormOpen && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setContactFormOpen(false)}
                  >
                    {locale === "th" ? "ปิด" : "Cancel"}
                  </Button>
                )}
                <Button type="button" size="sm" onClick={addPendingContact}>
                  <Check className="size-4" />
                  {locale === "th" ? "เพิ่มเข้าลิสต์ผู้ติดต่อ" : "Add to list"}
                </Button>
              </div>
            </div>
          )}

          {!selectedCompany &&
            !draft.creatingNewCustomer &&
            draft.pendingContacts.length === 0 &&
            !contactFormOpen && (
              <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Users className="size-4" />
                {locale === "th"
                  ? "เลือกลูกค้าด้านบนเพื่อดูรายชื่อผู้ติดต่อเดิม หรือกด 'เพิ่มผู้ติดต่อ'"
                  : "Select a customer above or click 'Add contact'"}
              </p>
            )}
        </CardContent>
      </Card>

      {/* SECTION 4: DDC PARTS NEEDED & QUANTITY (REQ 2) */}
      <Card
        tabIndex={-1}
        id="visit-section-4"
        role="region"
        aria-label={sections[3]}
      >
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between gap-2">
            <CardTitle className="flex items-center gap-2 text-base">
              <span className="flex size-6 shrink-0 items-center justify-center rounded-md bg-secondary text-xs font-semibold text-primary tabular-nums">
                4
              </span>
              {locale === "th"
                ? "สินค้าที่ต้องการและจำนวน"
                : "Products and quantities"}
            </CardTitle>
            <span className="rounded-full bg-secondary px-2.5 py-0.5 text-xs font-semibold">
              {draft.partLines.length} {locale === "th" ? "รายการ" : "items"}
            </span>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          {/* Selected Cart */}
          {draft.partLines.length > 0 && (
            <div className="space-y-2 rounded-xl border border-primary/30 bg-primary/5 p-3">
              <div className="text-xs font-semibold text-primary">
                {locale === "th"
                  ? "รายการพาร์ทที่เลือกไว้:"
                  : "Selected parts:"}
              </div>
              {draft.partLines.map((line) => (
                <div
                  key={line.key}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-background p-2.5"
                >
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-mono font-semibold text-muted-foreground">
                      {line.partNumber}
                    </div>
                    <div className="text-sm font-semibold">
                      {desktop && line.productId != null ? (
                        <FieldDetails resource="products" id={line.productId}>
                          {line.name || line.partNumber}
                        </FieldDetails>
                      ) : (
                        line.name
                      )}
                    </div>
                    {line.quantity <= 0 && (
                      <div className="mt-0.5 text-xs font-medium text-amber-700 dark:text-amber-300">
                        {locale === "th"
                          ? "กรุณาระบุจำนวนที่ลูกค้ายืนยันก่อนบันทึก"
                          : "Please enter customer-confirmed quantity before saving"}
                      </div>
                    )}
                  </div>
                  <div className="visit-quantity flex items-center gap-1.5">
                    <Button
                      type="button"
                      size="icon"
                      variant="outline"
                      className="size-9"
                      aria-label={
                        locale === "th"
                          ? `ลดจำนวน ${line.partNumber || line.name} ลง 10`
                          : `Decrease ${line.partNumber || line.name} quantity by 10`
                      }
                      onClick={() =>
                        updatePartLine(line.key, {
                          quantity: Math.max(0, line.quantity - 10),
                        })
                      }
                    >
                      <Minus className="size-4" aria-hidden="true" />
                    </Button>
                    <Input
                      type="number"
                      inputMode="decimal"
                      min={0}
                      aria-label={
                        locale === "th"
                          ? `จำนวน ${line.partNumber || line.name}`
                          : `Quantity for ${line.partNumber || line.name}`
                      }
                      aria-invalid={line.quantity <= 0}
                      id={"visit-qty-" + line.key}
                      value={line.quantity}
                      onChange={(e) =>
                        updatePartLine(line.key, {
                          quantity: Math.max(0, Number(e.target.value) || 0),
                        })
                      }
                      className="h-9 w-20 text-center font-bold tabular-nums"
                    />
                    <Button
                      type="button"
                      size="icon"
                      variant="outline"
                      className="size-9"
                      aria-label={
                        locale === "th"
                          ? `เพิ่มจำนวน ${line.partNumber || line.name} อีก 10`
                          : `Increase ${line.partNumber || line.name} quantity by 10`
                      }
                      onClick={() =>
                        updatePartLine(line.key, {
                          quantity: line.quantity + 10,
                        })
                      }
                    >
                      <Plus className="size-4" aria-hidden="true" />
                    </Button>
                    <select
                      aria-label={
                        locale === "th"
                          ? `หน่วยของ ${line.partNumber || line.name}`
                          : `Unit for ${line.partNumber || line.name}`
                      }
                      value={line.uom}
                      onChange={(e) =>
                        updatePartLine(line.key, { uom: e.target.value })
                      }
                      className="h-9 rounded-md border bg-background px-2 text-xs"
                    >
                      <option value="pcs">{th ? "ชิ้น" : "pcs"}</option>
                      <option value="set">{th ? "ชุด" : "set"}</option>
                      <option value="box">{th ? "กล่อง" : "box"}</option>
                    </select>
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      className="size-9 text-destructive"
                      aria-label={
                        locale === "th"
                          ? `ลบรายการ ${line.partNumber || line.name}`
                          : `Remove ${line.partNumber || line.name}`
                      }
                      onClick={() =>
                        setDraft((prev) => ({
                          ...prev,
                          partLines: prev.partLines.filter(
                            (item) => item.key !== line.key,
                          ),
                        }))
                      }
                    >
                      <Trash2 className="size-4" aria-hidden="true" />
                    </Button>
                  </div>
                </div>
              ))}
              <label className="flex items-center gap-2 pt-1 text-xs font-medium">
                <input
                  type="checkbox"
                  checked={draft.createRfq}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      createRfq: e.target.checked,
                    }))
                  }
                  className="size-4 accent-primary"
                />
                {locale === "th"
                  ? "สร้างคำขอเสนอราคา (RFQ) พร้อมรายการพาร์ทเหล่านี้ต่ออัตโนมัติ"
                  : "Also create an RFQ with these part lines automatically"}
              </label>
            </div>
          )}

          {/* Category filter chips */}
          <div className="flex gap-1.5 overflow-x-auto pb-1">
            <button
              type="button"
              aria-pressed={familyFilter === "all"}
              onClick={() => {
                setFamilyFilter("all");
                setPartLimit(24);
              }}
              className={`min-h-9 shrink-0 rounded-full border px-3 py-1 text-xs font-medium ${
                familyFilter === "all"
                  ? "border-primary bg-primary text-primary-foreground"
                  : "bg-background hover:bg-secondary"
              }`}
            >
              {locale === "th" ? "ทั้งหมด" : "All"}
            </button>
            {families.map((fam) => (
              <button
                key={String(fam.id)}
                type="button"
                aria-pressed={familyFilter === String(fam.id)}
                onClick={() => {
                  setFamilyFilter(String(fam.id));
                  setPartLimit(24);
                }}
                className={`min-h-9 shrink-0 rounded-full border px-3 py-1 text-xs font-medium ${
                  familyFilter === String(fam.id)
                    ? "border-primary bg-primary text-primary-foreground"
                    : "bg-background hover:bg-secondary"
                }`}
              >
                {locale === "en" && fam.name_en ? fam.name_en : fam.name}
              </button>
            ))}
            <button
              type="button"
              aria-pressed={familyFilter === "other"}
              onClick={() => {
                setFamilyFilter("other");
                setPartLimit(24);
              }}
              className={`min-h-9 shrink-0 rounded-full border px-3 py-1 text-xs font-medium ${
                familyFilter === "other"
                  ? "border-primary bg-primary text-primary-foreground"
                  : "bg-background hover:bg-secondary"
              }`}
            >
              {locale === "th" ? "Shear Plate / อื่นๆ" : "Shear Plate / Other"}
            </button>
          </div>

          <div className="relative">
            <Search className="pointer-events-none absolute top-3.5 left-3 size-4 text-muted-foreground" />
            <Input
              aria-label={th ? "ค้นหาพาร์ท" : "Search parts"}
              type="search"
              value={partSearch}
              onChange={(e) => {
                setPartSearch(e.target.value);
                setPartLimit(24);
              }}
              placeholder={
                locale === "th"
                  ? "ค้นหารหัสพาร์ท DDC, สเปค (5mm, 17T) หรือรุ่นรถ (JD, CASE, A8000)..."
                  : "Search part number, spec, or machine model..."
              }
              className="h-11 pl-9"
            />
          </div>

          <div className="field-results">
            <span role="status">
              {productsError
                ? th
                  ? "โหลดสินค้าไม่สำเร็จ"
                  : "Could not load parts."
                : productsPending
                  ? th
                    ? "กำลังโหลดสินค้า…"
                    : "Loading parts…"
                  : th
                    ? `แสดง ${Math.min(partLimit, filteredProducts.length)} จาก ${filteredProducts.length} พาร์ท`
                    : `Showing ${Math.min(partLimit, filteredProducts.length)} of ${filteredProducts.length} parts`}
            </span>
            {productsError ? (
              <button type="button" onClick={() => void refetchProducts()}>
                {th ? "ลองอีกครั้ง" : "Retry"}
              </button>
            ) : (
              (partSearch || familyFilter !== "all") && (
                <button
                  type="button"
                  onClick={() => {
                    setPartSearch("");
                    setFamilyFilter("all");
                    setPartLimit(24);
                  }}
                >
                  {th ? "ล้างตัวกรอง" : "Clear filters"}
                </button>
              )
            )}
          </div>
          <div className="grid max-h-72 gap-2 overflow-y-auto pr-0.5 sm:grid-cols-2">
            {filteredProducts.slice(0, partLimit).map((prod) => {
              const line = draft.partLines.find(
                (l) => !l.isCustom && String(l.productId) === String(prod.id),
              );
              return (
                <div
                  key={String(prod.id)}
                  className={`flex flex-col justify-between gap-2 rounded-xl border p-2.5 ${
                    line ? "border-primary bg-primary/5" : "bg-background"
                  }`}
                >
                  <div className="flex items-start gap-2.5">
                    <PartThumbnail
                      images={partMedia(prod.part_number, prod.custom_fields)}
                      partNumber={prod.part_number}
                      variant="visit"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-mono text-xs font-semibold text-muted-foreground">
                          {prod.part_number}
                        </span>
                        {line && (
                          <span className="rounded-full bg-primary px-2 py-0.5 text-xs font-bold text-primary-foreground tabular-nums">
                            {line.quantity}
                          </span>
                        )}
                      </div>
                      <div className="line-clamp-2 text-xs font-semibold">
                        {locale === "en" && prod.name_en
                          ? prod.name_en
                          : prod.name}
                      </div>
                      {desktop && (
                        <FieldDetails
                          resource="products"
                          id={prod.id}
                          label={th ? "ดูสเปก" : "Specs"}
                          context={prod.part_number}
                        />
                      )}
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {[1, 10, 50, 100].map((step) => (
                      <Button
                        key={step}
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-8 flex-1 px-1.5 text-xs"
                        aria-label={
                          (th ? "เพิ่ม " : "Add ") +
                          step +
                          " · " +
                          (prod.part_number || prod.name)
                        }
                        onClick={() => adjustProductQty(prod, step)}
                      >
                        +{step}
                      </Button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>

          {filteredProducts.length > partLimit && (
            <Button
              type="button"
              variant="outline"
              onClick={() => setPartLimit((count) => count + 24)}
            >
              {th ? "แสดงสินค้าเพิ่มเติม" : "Show more parts"}
            </Button>
          )}

          {/* Custom / Unlisted Part */}
          <div className="flex flex-wrap gap-2 border-t pt-3">
            <Input
              aria-label={th ? "ชื่อพาร์ทนอกแค็ตตาล็อก" : "Unlisted part name"}
              id="visit-custom-name"
              value={customPartName}
              onChange={(e) => setCustomPartName(e.target.value)}
              placeholder={
                locale === "th"
                  ? "+ พาร์ทใหม่ / นอกแค็ตตาล็อก (ระบุชื่อหรือสเปค)"
                  : "+ Custom / unlisted part name"
              }
              className="h-10 min-w-44 flex-1"
            />
            <Input
              type="number"
              inputMode="decimal"
              min={1}
              aria-label={
                th ? "จำนวนพาร์ทนอกแค็ตตาล็อก" : "Unlisted part quantity"
              }
              id="visit-custom-qty"
              placeholder={th ? "จำนวน" : "Qty"}
              value={customPartQty}
              onChange={(e) => setCustomPartQty(e.target.value)}
              className="h-10 w-20 text-center"
            />
            <Button
              type="button"
              variant="secondary"
              className="h-10"
              onClick={addCustomPartLine}
            >
              <Plus className="size-4" />
              {locale === "th" ? "เพิ่มพาร์ท" : "Add"}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* SECTION 5: USAGE CAPACITY & PART REPLACEMENT FREQUENCY (REQ 8) */}
      <Card
        tabIndex={-1}
        id="visit-section-5"
        role="region"
        aria-label={sections[4]}
      >
        <CardHeader className="pb-3">
          <button
            type="button"
            onClick={() =>
              setDraft((prev) => ({
                ...prev,
                capExpanded: !prev.capExpanded,
              }))
            }
            aria-expanded={draft.capExpanded}
            className="flex w-full items-center justify-between gap-2 text-left"
          >
            <CardTitle className="flex items-center gap-2 text-base">
              <span className="flex size-6 shrink-0 items-center justify-center rounded-md bg-secondary text-xs font-semibold text-primary tabular-nums">
                5
              </span>
              <span>
                {locale === "th"
                  ? "การใช้งานรถและรอบเปลี่ยนพาร์ท"
                  : "Usage Capacity (Fleet · Tonnage · Replacement Frequency)"}
              </span>
            </CardTitle>
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-primary">
              {draft.capExpanded ? (
                <>
                  {locale === "th" ? "ย่อ" : "Hide"}
                  <ChevronUp className="size-4" />
                </>
              ) : (
                <>
                  {locale === "th" ? "เปิดกรอก" : "Expand"}
                  <ChevronDown className="size-4" />
                </>
              )}
            </span>
          </button>
          {!draft.capExpanded && (
            <p className="mt-1 text-xs text-muted-foreground">
              {totalVehicles > 0 || draft.capTotalTons
                ? `🚜 ${totalVehicles} คัน · ${draft.capTotalTons ? Number(draft.capTotalTons).toLocaleString("th-TH") : "—"} ตัน/ฤดู`
                : excelFleets.length > 0
                  ? `ข้อมูล Excel เดิม: ${excelFleets[0].brands_raw ?? ""} (${excelFleets[0].quantities_raw ?? ""})`
                  : locale === "th"
                    ? "แตะเพื่อบันทึกจำนวนรถ ปริมาณการตัดอ้อย (ตัน/คัน หรือ ตัน/ฤดู) และความถี่การเปลี่ยนอะไหล่"
                    : "Tap to record vehicle fleet, harvest tonnage, and part replacement frequency"}
            </p>
          )}
        </CardHeader>

        {draft.capExpanded && (
          <CardContent className="space-y-4 border-t pt-4">
            {excelFleets.length > 0 && (
              <div className="rounded-xl border bg-muted/40 p-2.5 text-xs text-muted-foreground">
                <span className="font-semibold text-foreground">
                  อ้างอิงข้อมูลสำรวจ Excel เดิม:{" "}
                </span>
                {excelFleets
                  .map((f) =>
                    [
                      f.brands_raw?.replace(/\n/g, ", "),
                      f.quantities_raw
                        ? `จำนวน: ${f.quantities_raw.replace(/\n/g, "/")}`
                        : null,
                      f.capacity_kton_raw
                        ? `กำลังตัด: ${f.capacity_kton_raw} พันตัน`
                        : null,
                    ]
                      .filter(Boolean)
                      .join(" · "),
                  )
                  .join(" | ")}
              </div>
            )}

            <div className="grid gap-2.5 sm:grid-cols-2">
              <div>
                <label className="text-xs font-medium text-muted-foreground">
                  {locale === "th" ? "ฤดูเก็บเกี่ยว" : "Harvest season"}
                </label>
                <Input
                  value={draft.capSeason}
                  onChange={(e) =>
                    setDraft((p) => ({ ...p, capSeason: e.target.value }))
                  }
                  className="mt-1 h-10"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-muted-foreground">
                  {locale === "th" ? "ลักษณะการใช้งานรถ" : "Fleet role"}
                </label>
                <select
                  value={draft.capRole}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      capRole: e.target.value as FieldVisitDraft["capRole"],
                    }))
                  }
                  className="mt-1 h-10 w-full rounded-md border bg-background px-3 text-sm"
                >
                  <option value="owner">เจ้าของรถ / ใช้งานตัดอ้อยเอง</option>
                  <option value="service_shop">
                    อู่ซ่อม / ดูแลรถให้ลูกค้า
                  </option>
                  <option value="dealer_network">
                    ดีลเลอร์ / ร้านอะไหล่ (รถในเครือข่าย)
                  </option>
                </select>
              </div>
            </div>

            {/* Fleet Breakdown */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-xs font-semibold">
                  <Tractor className="size-4" />
                  {locale === "th"
                    ? `จำนวนรถของลูกค้า (รวม ${totalVehicles} คัน)`
                    : `Vehicles (Total: ${totalVehicles})`}
                </span>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    setDraft((p) => ({
                      ...p,
                      capFleets: [
                        ...p.capFleets,
                        { brand: "", model: "", count: 0 },
                      ],
                    }))
                  }
                >
                  <Plus className="size-3.5" />
                  {locale === "th" ? "เพิ่มยี่ห้อรถ" : "Add brand"}
                </Button>
              </div>
              {draft.capFleets.map((row, idx) => (
                <div
                  key={idx}
                  className="grid grid-cols-[1fr_1fr_76px_36px] items-center gap-2"
                >
                  <Input
                    value={row.brand}
                    onChange={(e) =>
                      handleFleetRowChange(idx, { brand: e.target.value })
                    }
                    placeholder="ยี่ห้อ (John Deere, Case...)"
                    className="h-10"
                  />
                  <Input
                    value={row.model}
                    onChange={(e) =>
                      handleFleetRowChange(idx, { model: e.target.value })
                    }
                    placeholder="รุ่น (CH570, A8000...)"
                    className="h-10"
                  />
                  <Input
                    type="number"
                    inputMode="numeric"
                    min={0}
                    value={row.count}
                    onChange={(e) =>
                      handleFleetRowChange(idx, {
                        count: Math.max(0, Number(e.target.value) || 0),
                      })
                    }
                    className="h-10 text-center font-semibold"
                  />
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    onClick={() =>
                      setDraft((p) => ({
                        ...p,
                        capFleets: p.capFleets.filter((_, i) => i !== idx),
                      }))
                    }
                  >
                    <X className="size-4 text-muted-foreground" />
                  </Button>
                </div>
              ))}
            </div>

            {/* Bidirectional Tonnage Calculator */}
            <div className="grid gap-3 rounded-xl border bg-muted/20 p-3 sm:grid-cols-2">
              <div>
                <label className="text-xs font-medium text-muted-foreground">
                  {locale === "th"
                    ? "ตัดได้กี่ตัน / 1 คัน / ฤดู"
                    : "Tons / vehicle / season"}
                </label>
                <Input
                  type="number"
                  inputMode="decimal"
                  min={0}
                  value={draft.capTonsPerVehicle}
                  onChange={(e) =>
                    handleCapTonnageChange("tonsPerVehicle", e.target.value)
                  }
                  placeholder="เช่น 15000"
                  className="mt-1 h-11 font-semibold tabular-nums"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-muted-foreground">
                  {locale === "th"
                    ? "ตัดรวมทั้งหมดกี่ตัน / 1 ฤดูเก็บเกี่ยว"
                    : "Total tons / harvest season"}
                </label>
                <Input
                  type="number"
                  inputMode="decimal"
                  min={0}
                  value={draft.capTotalTons}
                  onChange={(e) =>
                    handleCapTonnageChange("totalTons", e.target.value)
                  }
                  placeholder="คำนวณอัตโนมัติ"
                  className="mt-1 h-11 font-semibold tabular-nums"
                />
              </div>
              <p className="text-xs text-muted-foreground sm:col-span-2">
                {locale === "th"
                  ? `กรอกช่องใดช่องหนึ่ง ระบบจะคำนวณสลับคู่กับจำนวนรถ (${totalVehicles} คัน) ให้อัตโนมัติ`
                  : `Enter either field to auto-calculate with ${totalVehicles} vehicle(s).`}
              </p>
            </div>

            {/* Part Replacement Frequency */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold">
                  {locale === "th"
                    ? "ความถี่ในการเปลี่ยนอะไหล่แต่ละพาร์ท"
                    : "Part replacement frequency"}
                </span>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    setDraft((p) => ({
                      ...p,
                      capPartUsage: [
                        ...p.capPartUsage,
                        {
                          tempId: `usage-${Date.now()}`,
                          partLabel: "",
                          qtyPerChange: "",
                          intervalValue: "",
                          intervalUnit: "tons",
                          currentBrand: "",
                        },
                      ],
                    }))
                  }
                >
                  <Plus className="size-3.5" />
                  {locale === "th" ? "เพิ่มพาร์ท" : "Add part"}
                </Button>
              </div>
              {draft.capPartUsage.map((u, idx) => {
                const estSeason = computeEstimatedSeasonQty({
                  qtyPerChange: u.qtyPerChange ? Number(u.qtyPerChange) : null,
                  intervalValue: u.intervalValue
                    ? Number(u.intervalValue)
                    : null,
                  intervalUnit: u.intervalUnit,
                  totalTonsPerSeason: totalTonsNum,
                  totalVehicles,
                });
                return (
                  <div
                    key={u.tempId}
                    className="space-y-2 rounded-xl border bg-background p-3"
                  >
                    <div className="grid gap-2 sm:grid-cols-[1fr_150px_36px]">
                      <Input
                        value={u.partLabel}
                        onChange={(e) =>
                          setDraft((p) => ({
                            ...p,
                            capPartUsage: p.capPartUsage.map((row, i) =>
                              i === idx
                                ? { ...row, partLabel: e.target.value }
                                : row,
                            ),
                          }))
                        }
                        placeholder="ชื่อพาร์ท เช่น ใบมีดตัดโคน, ใบมีดสับ, สเตอร์"
                        className="h-10"
                      />
                      <Input
                        value={u.currentBrand}
                        onChange={(e) =>
                          setDraft((p) => ({
                            ...p,
                            capPartUsage: p.capPartUsage.map((row, i) =>
                              i === idx
                                ? { ...row, currentBrand: e.target.value }
                                : row,
                            ),
                          }))
                        }
                        placeholder="ยี่ห้อเดิม (BUSSOLA...)"
                        className="h-10"
                      />
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        onClick={() =>
                          setDraft((p) => ({
                            ...p,
                            capPartUsage: p.capPartUsage.filter(
                              (_, i) => i !== idx,
                            ),
                          }))
                        }
                      >
                        <Trash2 className="size-4 text-muted-foreground" />
                      </Button>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span>
                        {locale === "th" ? "ใช้ครั้งละ" : "Qty/change"}
                      </span>
                      <Input
                        type="number"
                        inputMode="decimal"
                        value={u.qtyPerChange}
                        onChange={(e) =>
                          setDraft((p) => ({
                            ...p,
                            capPartUsage: p.capPartUsage.map((row, i) =>
                              i === idx
                                ? { ...row, qtyPerChange: e.target.value }
                                : row,
                            ),
                          }))
                        }
                        className="h-9 w-20 text-center font-semibold"
                      />
                      <span>
                        {locale === "th" ? "ชิ้น · เปลี่ยนทุกๆ" : "pcs every"}
                      </span>
                      <Input
                        type="number"
                        inputMode="decimal"
                        value={u.intervalValue}
                        onChange={(e) =>
                          setDraft((p) => ({
                            ...p,
                            capPartUsage: p.capPartUsage.map((row, i) =>
                              i === idx
                                ? { ...row, intervalValue: e.target.value }
                                : row,
                            ),
                          }))
                        }
                        className="h-9 w-24 text-center font-semibold"
                      />
                      <select
                        value={u.intervalUnit}
                        onChange={(e) =>
                          setDraft((p) => ({
                            ...p,
                            capPartUsage: p.capPartUsage.map((row, i) =>
                              i === idx
                                ? {
                                    ...row,
                                    intervalUnit: e.target
                                      .value as ReplacementIntervalUnit,
                                  }
                                : row,
                            ),
                          }))
                        }
                        className="h-9 rounded-md border bg-background px-2 text-xs"
                      >
                        {REPLACEMENT_INTERVAL_UNITS.map((unit) => (
                          <option key={unit.id} value={unit.id}>
                            {locale === "en" ? unit.labelEn : unit.labelTh}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="flex items-center justify-between border-t pt-2 text-xs">
                      <span className="text-muted-foreground">
                        {locale === "th"
                          ? "ประมาณการความต้องการใช้ / ฤดู:"
                          : "Estimated seasonal demand:"}
                      </span>
                      <span className="font-bold text-primary tabular-nums">
                        {estSeason != null
                          ? `${estSeason.toLocaleString("th-TH")} ${locale === "th" ? "ชิ้น/ฤดู" : "pcs/season"}`
                          : locale === "th"
                            ? "ระบุตันรวมเพื่อคำนวณ"
                            : "Enter total tons"}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        )}
      </Card>

      {/* SECTION 6: FIELD PHOTOS (CAMERA / GALLERY + AUTO-COMPRESS) (REQ 7) */}
      <Card
        tabIndex={-1}
        id="visit-section-6"
        role="region"
        aria-label={sections[5]}
      >
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between gap-2">
            <CardTitle className="flex items-center gap-2 text-base">
              <span className="flex size-6 shrink-0 items-center justify-center rounded-md bg-secondary text-xs font-semibold text-primary tabular-nums">
                6
              </span>
              {locale === "th"
                ? "รูปภาพหน้างาน / ตัวอย่างชิ้นส่วน"
                : "Site & Part Photos"}
            </CardTitle>
            <span className="text-xs text-muted-foreground">
              {draft.photos.length}{" "}
              {locale === "th" ? "รูป · บีบอัดอัตโนมัติ" : "photos"}
            </span>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          {/* Select category tag before taking photo */}
          <div className="flex flex-wrap gap-1.5">
            {PHOTO_TAGS.map((tag) => (
              <button
                key={tag.id}
                type="button"
                onClick={() => setActivePhotoTag(tag.id)}
                className={`rounded-full border px-2.5 py-1 text-xs font-medium ${
                  activePhotoTag === tag.id
                    ? "border-primary bg-primary text-primary-foreground"
                    : "bg-background hover:bg-secondary"
                }`}
              >
                {locale === "en" ? tag.labelEn : tag.labelTh}
              </button>
            ))}
          </div>

          <input
            ref={cameraRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="sr-only"
            onChange={handlePhotosPicked}
          />
          <input
            ref={galleryRef}
            type="file"
            accept="image/*"
            multiple
            className="sr-only"
            onChange={handlePhotosPicked}
          />

          <div className="grid grid-cols-2 gap-2.5">
            <Button
              type="button"
              variant="outline"
              className="h-12 border-primary/50 text-primary"
              disabled={photoBusy}
              onClick={() => cameraRef.current?.click()}
            >
              <Camera className="size-4" />
              {photoBusy
                ? locale === "th"
                  ? "กำลังย่อรูป..."
                  : "Processing..."
                : locale === "th"
                  ? "ถ่ายรูป"
                  : "Take photo"}
            </Button>
            <Button
              type="button"
              variant="outline"
              className="h-12"
              disabled={photoBusy}
              onClick={() => galleryRef.current?.click()}
            >
              <ImagePlus className="size-4" />
              {locale === "th" ? "แนบรูปจากเครื่อง" : "Attach images"}
            </Button>
          </div>

          {draft.photos.length > 0 && (
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              {draft.photos.map((ph) => {
                const tagMeta = PHOTO_TAGS.find((t) => t.id === ph.tag);
                return (
                  <div
                    key={ph.id}
                    className="overflow-hidden rounded-xl border bg-background"
                  >
                    <div className="relative">
                      <button
                        type="button"
                        className="block w-full"
                        onClick={() => setLightboxPhoto(ph)}
                      >
                        <img
                          src={ph.src}
                          alt={ph.caption || ph.fileName}
                          className="h-32 w-full object-cover"
                        />
                      </button>
                      <button
                        type="button"
                        aria-label={`${th ? "ลบรูป" : "Remove photo"} ${ph.caption || ph.fileName}`}
                        onClick={() =>
                          setDraft((p) => ({
                            ...p,
                            photos: p.photos.filter((x) => x.id !== ph.id),
                          }))
                        }
                        className="absolute top-1.5 right-1.5 flex size-6 items-center justify-center rounded-full bg-black/75 text-white"
                      >
                        <X className="size-3.5" />
                      </button>
                      <span className="absolute bottom-1.5 left-1.5 rounded bg-black/70 px-1.5 py-0.5 text-[11px] text-white">
                        {locale === "en" ? tagMeta?.labelEn : tagMeta?.labelTh}
                        {ph.approxKb ? ` · ${ph.approxKb} KB` : ""}
                      </span>
                    </div>
                    <div className="p-2">
                      <Input
                        aria-label={
                          (th ? "คำอธิบายรูป " : "Caption for ") + ph.fileName
                        }
                        value={ph.caption}
                        onChange={(e) =>
                          setDraft((p) => ({
                            ...p,
                            photos: p.photos.map((x) =>
                              x.id === ph.id
                                ? { ...x, caption: e.target.value }
                                : x,
                            ),
                          }))
                        }
                        placeholder={
                          locale === "th" ? "คำอธิบายรูป (ถ้ามี)" : "Caption"
                        }
                        className="h-8 text-xs"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* SECTION 7: SUMMARY, ACTIVITY TYPE & SAVE TO TIMELINE (REQ 6) */}
      <Card
        tabIndex={-1}
        id="visit-section-7"
        role="region"
        aria-label={sections[6]}
      >
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <span className="flex size-6 shrink-0 items-center justify-center rounded-md bg-secondary text-xs font-semibold text-primary tabular-nums">
              7
            </span>
            {locale === "th"
              ? "สรุปการเข้าพบและนัดติดตาม"
              : "Visit summary and follow-up"}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex flex-wrap gap-1.5">
            {QUICK_ACTIVITY_TYPES.map((tp) => (
              <button
                key={tp.code}
                aria-pressed={draft.activityTypeCode === tp.code}
                type="button"
                onClick={() =>
                  setDraft((p) => ({ ...p, activityTypeCode: tp.code }))
                }
                className={`min-h-9 rounded-full border px-3 py-1 text-xs font-medium ${
                  draft.activityTypeCode === tp.code
                    ? "border-primary bg-primary text-primary-foreground"
                    : "bg-background hover:bg-secondary"
                }`}
              >
                {locale === "en" ? tp.en : tp.th}
              </button>
            ))}
          </div>

          <label className="field-labelled" htmlFor="visit-summary">
            {th ? "รายละเอียดการเข้าพบ" : "Visit notes"}
          </label>
          <Textarea
            id="visit-summary"
            rows={3}
            value={draft.summary}
            onChange={(e) =>
              setDraft((p) => ({ ...p, summary: e.target.value }))
            }
            placeholder={
              locale === "th"
                ? "สรุปผลการเข้าพบ ความต้องการ ราคาเป้าหมาย คู่แข่ง หรือปัญหาที่ลูกค้าพบ..."
                : "Visit summary, requirements, competitor notes..."
            }
          />

          <div className="grid gap-2.5 sm:grid-cols-2">
            <div>
              <label
                htmlFor="visit-outcome"
                className="text-xs text-muted-foreground"
              >
                {locale === "th"
                  ? "ผลลัพธ์ / สิ่งที่ต้องทำต่อ"
                  : "Outcome / next step"}
              </label>
              <Input
                id="visit-outcome"
                value={draft.outcome}
                onChange={(e) =>
                  setDraft((p) => ({ ...p, outcome: e.target.value }))
                }
                placeholder={
                  locale === "th"
                    ? "เช่น ส่งตัวอย่าง 2 ใบ, ทำใบเสนอราคา"
                    : "e.g. Send sample, prepare quote"
                }
                className="mt-1 h-11"
              />
            </div>
            <label className="text-xs">
              {th ? "ดำเนินการต่อ" : "Disposition"}
              <select
                className="mt-1 block h-11 w-full rounded-md border bg-background px-2"
                value={draft.decision}
                onChange={(e) => {
                  const decision = e.target.value as Decision;
                  setDraft((p) => ({
                    ...p,
                    decision,
                    followUpDate: decision === "close" ? "" : p.followUpDate,
                  }));
                }}
              >
                <option value="follow">{th ? "ติดตามต่อ" : "Follow up"}</option>
                <option value="pause">
                  {th ? "พักและทบทวน" : "Pause for review"}
                </option>
                <option value="close">
                  {th ? "ปิดพร้อมเหตุผล" : "Close with reason"}
                </option>
              </select>
            </label>
            <div>
              <label
                htmlFor="visit-follow-up"
                className="text-xs text-muted-foreground"
              >
                {locale === "th"
                  ? draft.decision === "pause"
                    ? "วันทบทวน"
                    : "วันนัดติดตามครั้งถัดไป"
                  : draft.decision === "pause"
                    ? "Review date"
                    : "Next follow-up date"}
              </label>
              <Input
                type="date"
                id="visit-follow-up"
                min={bangkokToday()}
                disabled={draft.decision === "close"}
                value={draft.followUpDate}
                onChange={(e) =>
                  setDraft((p) => ({ ...p, followUpDate: e.target.value }))
                }
                className="mt-1 h-11"
              />
            </div>
          </div>

          <div className="visit-review">
            <button type="button" onClick={() => goToSection(0)}>
              {selectedCompany?.name ||
                (draft.creatingNewCustomer && draft.newCustomerName.trim()) ||
                (th ? "เลือกลูกค้าก่อนบันทึก" : "Select a customer to save")}
            </button>
            <button type="button" onClick={() => goToSection(3)}>
              {draft.partLines.some((line) => line.quantity <= 0)
                ? th
                  ? "ตรวจสอบจำนวนสินค้า"
                  : "Check quantities"
                : th
                  ? `สินค้า ${draft.partLines.length} รายการ`
                  : `${draft.partLines.length} products`}
            </button>
          </div>
          {saveError && (
            <div
              role="alert"
              className="ddc-banner-error rounded-lg p-3 text-sm"
            >
              <strong className="block">
                {th
                  ? "ยังยืนยันการบันทึกไม่ได้ ข้อมูลยังอยู่ในแบบฟอร์ม"
                  : "Save not confirmed. Your entries remain in the form."}
              </strong>
              <p>{saveError}</p>
              <p>
                {th
                  ? "ตรวจสอบประวัติการเข้าพบก่อนลองอีกครั้ง เพื่อป้องกันรายการซ้ำ"
                  : "Check visit history before retrying to avoid duplicate records."}
              </p>
            </div>
          )}
          <Button
            type="button"
            size="lg"
            className="h-12 w-full text-base font-bold"
            disabled={saving || photoBusy || gpsBusy || checkingPin}
            onClick={() => handleSaveVisit()}
          >
            <Save className="size-5" />
            {saving
              ? locale === "th"
                ? "กำลังบันทึกข้อมูล..."
                : "Saving visit..."
              : locale === "th"
                ? "บันทึกการเข้าพบ"
                : "Save visit"}
          </Button>
          {remoteWorkspaceEnabled && (
            <Button
              type="button"
              size="lg"
              variant="outline"
              className="h-12 w-full text-base font-bold"
              disabled={saving || photoBusy || gpsBusy || checkingPin}
              onClick={() => handleSaveVisit(true)}
            >
              <FilePlus2 className="size-5" />
              {locale === "th"
                ? "บันทึก + เปิดคำขอ SO"
                : "Save + open SO request"}
            </Button>
          )}
        </CardContent>
      </Card>

      {desktop && (
        <aside className="fd-visit-summary ag-card">
          <h2 className="ag-caption">
            <ClipboardList />
            {th ? "สรุปการเข้าพบ" : "Visit summary"}
          </h2>
          <div className="fd-visit-actions">
            <button
              type="button"
              className="fd-control"
              onClick={() => goToSection(activeSection - 1)}
              disabled={!activeSection}
            >
              <ChevronLeft />
              {th ? "ย้อนกลับ" : "Back"}
            </button>
            {activeSection < 5 && (
              <button
                type="button"
                className="fd-control fd-visit-next"
                onClick={() => goToSection(activeSection + 1)}
              >
                {th ? "ถัดไป" : "Next"} · {sections[activeSection + 1]}
                <ChevronRight />
              </button>
            )}
            {activeSection === 6 ? (
              <button
                type="button"
                className="ag-primary"
                disabled={saving || photoBusy || gpsBusy || checkingPin}
                onClick={() => handleSaveVisit()}
              >
                <Save aria-hidden="true" />
                {saving
                  ? th
                    ? "กำลังบันทึก…"
                    : "Saving…"
                  : th
                    ? "บันทึกการเข้าพบนี้"
                    : "Save this visit"}
              </button>
            ) : (
              <button
                type="button"
                className="ag-primary"
                onClick={() => goToSection(6)}
              >
                <ClipboardList aria-hidden="true" />
                {th ? "ไปยังสรุปและบันทึก" : "Go to review & save"}
              </button>
            )}
          </div>
          <p className="fd-visit-help">
            {th
              ? "กรอกส่วนที่ 1 และ 7 ให้ครบ หากยังไม่ปิดงาน ให้ระบุวันติดตามหรือวันทบทวน"
              : "Complete steps 1 and 7. For open visits, choose a follow-up or review date."}
          </p>
          <dl>
            <div>
              <dt>
                <Users />
                {th ? "ลูกค้า" : "Customer"}
              </dt>
              <dd aria-live="polite">
                {selectedCompany?.name ||
                  (draft.creatingNewCustomer && draft.newCustomerName) ||
                  "—"}
              </dd>
            </div>
            <div>
              <dt>
                <MapPin />
                {th ? "พื้นที่" : "Province"}
              </dt>
              <dd>
                {selectedCompany?.province ||
                  (draft.creatingNewCustomer && draft.newCustomerProvince) ||
                  draft.locationText ||
                  "—"}
              </dd>
            </div>
            <div>
              <dt>
                <Clock />
                {th ? "เวลาปัจจุบัน" : "Current time"}
              </dt>
              <dd>{nowText}</dd>
            </div>
            <div>
              <dt>
                <Users />
                {th ? "ผู้เข้าพบ" : "Attendees"}
              </dt>
              <dd>{participants.join(", ") || "—"}</dd>
            </div>
            <div>
              <dt>
                <CalendarDays />
                {th ? "กิจกรรม" : "Activity"}
              </dt>
              <dd>{type?.[locale] || "—"}</dd>
            </div>
            <div>
              <dt>
                <Package />
                {th ? "สินค้า" : "Products"}
              </dt>
              <dd>
                {draft.partLines.length
                  ? draft.partLines.map((line) => (
                      <p key={line.key}>
                        {line.partNumber || line.name} × {line.quantity}{" "}
                        {line.uom}
                      </p>
                    ))
                  : "—"}
              </dd>
            </div>
            {draft.summary && (
              <div>
                <dt>
                  <MessageCircle />
                  {th ? "รายละเอียด" : "Notes"}
                </dt>
                <dd>{draft.summary}</dd>
              </div>
            )}
          </dl>
          {!draftLocalError && (
            <small>
              {th
                ? "เก็บแบบร่างอัตโนมัติในเครื่องนี้"
                : "Draft saved automatically on this device"}
            </small>
          )}
        </aside>
      )}
      {pendingCustomer && (
        <Dialog
          open
          onOpenChange={(open) => {
            if (!open) keepVisitDraft();
          }}
        >
          <DialogContent>
            <DialogTitle>
              {th
                ? "มีแบบร่างการเข้าพบลูกค้าอื่น"
                : "A different customer has an unfinished visit"}
            </DialogTitle>
            <p>
              {th ? "แบบร่างปัจจุบัน" : "Current draft"} ·{" "}
              <strong>
                {selectedCompany?.name ||
                  draft.newCustomerName ||
                  (th ? "ลูกค้าใหม่" : "New customer")}
              </strong>
            </p>
            <p>
              {th
                ? "หากเริ่มใหม่ ระบบจะล้างแบบร่างเดิมแล้วเลือกลูกค้า"
                : "Starting over will discard the current draft and select"}{" "}
              <strong>{pendingCustomer.name}</strong>
            </p>
            <div className="flex flex-wrap gap-2">
              <Button type="button" onClick={keepVisitDraft}>
                {th ? "ทำแบบร่างเดิมต่อ" : "Keep working on draft"}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  handleClearDraft();
                  selectExistingCompany(pendingCustomer);
                  setPendingCustomerId(undefined);
                  goToSection(0);
                }}
              >
                {th
                  ? "ล้างแบบร่างและเริ่มใหม่"
                  : "Discard draft and start over"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      )}
      {/* Photo Lightbox */}
      {lightboxPhoto && (
        <Dialog open onOpenChange={(open) => !open && setLightboxPhoto(null)}>
          <DialogContent className="max-h-[90vh] overflow-auto sm:max-w-3xl">
            <DialogTitle>
              {lightboxPhoto.caption || lightboxPhoto.fileName}
            </DialogTitle>
            <img
              src={lightboxPhoto.src}
              alt={lightboxPhoto.caption || lightboxPhoto.fileName}
              className="mt-2 max-h-[72vh] w-full rounded object-contain"
            />
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
};

FieldVisitPage.path = "/field-visit";
