/**
 * Role-based navigation (redesign spec section 2, "menu per role").
 * Pure configuration: role -> main items (max 6), mobile bottom bar, landing.
 * Secondary items live under "ทุกเมนู" (the collapsible module list).
 * UI-only; server ACL stays the enforcement point.
 */
import type { LucideIcon } from "lucide-react";
import {
  CalendarDays,
  ClipboardCheck,
  ClipboardList,
  Eye,
  LayoutDashboard,
  Package,
  PhoneCall,
  Settings,
  Truck,
  UsersRound,
  Users,
} from "lucide-react";
import type { Label } from "../resources/schema";
import { VISITS_ROUTES } from "../features/visits/visitsLogic";

export type NavKey =
  | "work"
  | "myRequests"
  | "requestQueue"
  | "cocheck"
  | "orders"
  | "visitLog"
  | "customers"
  | "catalog"
  | "calendar"
  | "dashboard"
  | "team"
  | "settings";

export interface RoleNavItem {
  key: NavKey;
  to: string;
  label: Label;
  /** Short label for the mobile bottom bar. */
  short: Label;
  icon: LucideIcon;
  /** Resource used for the access check (`fulfillment` = order access hook). */
  resource: string;
  action?: string;
}

export type RoleKind = "sales" | "sales_admin" | "manager" | "admin" | "other";

export const REQUESTS_PATH = "/fulfillment?tab=requests";
export const ORDERS_PATH = "/fulfillment";
export const SETTINGS_PATH = "/settings";
const calendarPath =
  VISITS_ROUTES.find((r) => r.view === "calendar")?.path ?? "/calendar";
const timelinePath =
  VISITS_ROUTES.find((r) => r.view === "timeline")?.path ?? "/timeline";

const l = (th: string, en: string): Label => ({ th, en });

export const NAV_ITEMS: Record<NavKey, RoleNavItem> = {
  work: {
    key: "work",
    to: "/work",
    label: l("งานของฉัน", "My work"),
    short: l("งานของฉัน", "My work"),
    icon: ClipboardList,
    resource: "dashboard",
  },
  myRequests: {
    key: "myRequests",
    to: REQUESTS_PATH,
    label: l("คำขอ SO ของฉัน", "My SO requests"),
    short: l("คำขอ SO", "Requests"),
    icon: ClipboardCheck,
    resource: "fulfillment",
  },
  requestQueue: {
    key: "requestQueue",
    to: REQUESTS_PATH,
    label: l("คิวยืนยันคำขอ SO", "SO request queue"),
    short: l("คิวยืนยัน", "Queue"),
    icon: PhoneCall,
    resource: "fulfillment",
  },
  cocheck: {
    key: "cocheck",
    to: REQUESTS_PATH,
    label: l("รอตรวจร่วม", "Awaiting co-check"),
    short: l("รอตรวจ", "Co-check"),
    icon: Eye,
    resource: "fulfillment",
  },
  orders: {
    key: "orders",
    to: ORDERS_PATH,
    label: l("ออเดอร์และการส่งมอบ", "Orders & delivery"),
    short: l("ออเดอร์", "Orders"),
    icon: Truck,
    resource: "fulfillment",
  },
  visitLog: {
    key: "visitLog",
    to: "/field-visit",
    label: l("บันทึกเข้าพบ", "Log visit"),
    short: l("เข้าพบ", "Visit"),
    icon: ClipboardList,
    resource: "activities",
    action: "create",
  },
  customers: {
    key: "customers",
    to: "/companies",
    label: l("ลูกค้า", "Customers"),
    short: l("ลูกค้า", "Customers"),
    icon: Users,
    resource: "companies",
  },
  catalog: {
    key: "catalog",
    to: "/catalog",
    label: l("แค็ตตาล็อก", "Catalog"),
    short: l("สินค้า", "Catalog"),
    icon: Package,
    resource: "products",
  },
  calendar: {
    key: "calendar",
    to: calendarPath,
    label: l("ปฏิทิน", "Calendar"),
    short: l("ปฏิทิน", "Calendar"),
    icon: CalendarDays,
    resource: "activities",
  },
  dashboard: {
    key: "dashboard",
    to: "/",
    label: l("แดชบอร์ด", "Dashboard"),
    short: l("แดชบอร์ด", "Dashboard"),
    icon: LayoutDashboard,
    resource: "dashboard",
  },
  team: {
    key: "team",
    to: timelinePath,
    label: l("ทีมขาย (การเข้าพบ/งานติดตาม)", "Sales team (visits/follow-ups)"),
    short: l("ทีมขาย", "Team"),
    icon: UsersRound,
    resource: "activities",
  },
  settings: {
    key: "settings",
    to: SETTINGS_PATH,
    label: l("ตั้งค่าระบบ", "System settings"),
    short: l("ตั้งค่า", "Settings"),
    icon: Settings,
    resource: "configuration",
    action: "edit",
  },
};

export interface RoleNavConfig {
  main: NavKey[];
  /** Bottom bar tabs (the "ทุกเมนู" button is always appended). */
  bottom: NavKey[];
  /** Floating "+ คำขอ SO" button in the bottom bar. */
  fab: boolean;
  /** Static landing; the manager landing depends on the co-check queue. */
  landing: string;
}

export const ROLE_NAV: Record<RoleKind, RoleNavConfig> = {
  sales: {
    main: [
      "work",
      "myRequests",
      "visitLog",
      "customers",
      "catalog",
      "calendar",
    ],
    bottom: ["work", "visitLog", "customers"],
    fab: true,
    landing: "/work",
  },
  sales_admin: {
    main: ["requestQueue", "orders", "customers", "calendar"],
    bottom: ["requestQueue", "orders", "customers"],
    fab: true,
    landing: REQUESTS_PATH,
  },
  manager: {
    main: ["cocheck", "dashboard", "orders", "team", "customers"],
    bottom: ["cocheck", "dashboard", "orders", "customers"],
    fab: false,
    landing: "/",
  },
  admin: {
    main: [
      "dashboard",
      "work",
      "requestQueue",
      "orders",
      "customers",
      "settings",
    ],
    bottom: ["dashboard", "orders", "customers"],
    fab: false,
    landing: "/",
  },
  other: {
    main: ["dashboard", "work", "orders", "customers", "catalog", "calendar"],
    bottom: ["dashboard", "orders", "customers"],
    fab: false,
    landing: "/",
  },
};

export function roleKind(roleKey: unknown): RoleKind {
  switch (roleKey) {
    case "sales_rep":
    case "sales_engineer":
      return "sales";
    case "sales_admin":
      return "sales_admin";
    case "sales_manager":
      return "manager";
    case "super_admin":
      return "admin";
    default:
      return "other";
  }
}

export const roleNavFor = (roleKey: unknown) => ROLE_NAV[roleKind(roleKey)];

export const mainItemsFor = (roleKey: unknown): RoleNavItem[] =>
  roleNavFor(roleKey).main.map((key) => NAV_ITEMS[key]);

export const bottomItemsFor = (roleKey: unknown): RoleNavItem[] =>
  roleNavFor(roleKey).bottom.map((key) => NAV_ITEMS[key]);

/** Landing route; managers go to the co-check queue only when it has work. */
export function landingFor(roleKey: unknown, pendingCoCheck = 0): string {
  if (roleKind(roleKey) === "manager" && pendingCoCheck > 0)
    return REQUESTS_PATH;
  return roleNavFor(roleKey).landing;
}

/** Active state that also respects `?tab=` (requests vs order register). */
export function isNavActive(to: string, pathname: string, search: string) {
  const [path, query = ""] = to.split("?");
  if (path === "/" ? pathname !== "/" : !pathname.startsWith(path))
    return false;
  if (path !== "/" && pathname !== path && pathname[path.length] !== "/")
    return false;
  const want = new URLSearchParams(query).get("tab");
  const params = new URLSearchParams(search);
  // A deep link to one SO request belongs to the request queue tab.
  const have = params.get("tab") ?? (params.has("request") ? "requests" : null);
  if (want) return want === have;
  return path !== ORDERS_PATH || have !== "requests";
}

/** Role name shown under the sidebar logo. */
export const ROLE_LABELS: Record<RoleKind, Label> = {
  sales: l("ฝ่ายขาย", "Sales"),
  sales_admin: l("Sales Admin", "Sales Admin"),
  manager: l("ผู้จัดการฝ่ายขาย", "Sales manager"),
  admin: l("ผู้ดูแลระบบ", "Administrator"),
  other: l("ผู้ใช้งาน", "User"),
};

/**
 * The single highlighted item for the current route. Exact matches win;
 * otherwise any item on the same base path (e.g. `/fulfillment/...` or
 * `/fulfillment?request=` for a role without the order register) is used.
 */
export function activeNavKey(
  items: Pick<RoleNavItem, "to">[],
  pathname: string,
  search: string,
): string | undefined {
  const exact = items.find((i) => isNavActive(i.to, pathname, search));
  if (exact) return exact.to;
  const base = (to: string) => to.split("?")[0];
  return items.find(
    (i) =>
      base(i.to) !== "/" &&
      (pathname === base(i.to) || pathname.startsWith(base(i.to) + "/")),
  )?.to;
}
