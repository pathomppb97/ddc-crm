import {
  createElement,
  Suspense,
  useEffect,
  useState,
  lazy,
  type ReactNode,
  type MouseEvent,
} from "react";
import {
  useCanAccess,
  useCanAccessResources,
  useGetIdentity,
  useRefresh,
  useTranslate,
  useUserMenu,
  type CoreLayoutProps,
} from "ra-core";
import { ErrorBoundary } from "react-error-boundary";
import { Link, useLocation, matchPath } from "react-router";
import type { LucideIcon } from "lucide-react";
import {
  ChartColumn,
  MapPinned,
  Clock3,
  MapPin,
  CalendarDays,
  Briefcase,
  FlaskConical,
  Columns3,
  Ship,
  PanelRightOpen,
  ShoppingCart,
  ChevronDown,
  ChevronRight,
  BriefcaseBusiness,
  Headset,
  Boxes,
  SlidersHorizontal,
  Contact,
  Factory,
  FileText,
  LayoutDashboard,
  Menu,
  PlugZap,
  RefreshCw,
  Settings,
  ShieldCheck,
  SunMoon,
  Upload,
  UserRound,
  Users,
} from "lucide-react";
import { Error } from "@/components/admin/error";
import { Loading } from "@/components/admin/loading";
import { LocalesMenuButton } from "@/components/admin/locales-menu-button";
import { Notification } from "@/components/admin/notification";
import { useTheme } from "@/components/admin/use-theme";
import { ViewAs } from "./ViewAs";
import { adminView } from "../providers/viewAs";
import { UserMenu } from "@/components/admin/user-menu";
import { Button } from "@/components/ui/button";
import {
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
} from "@/components/ui/dropdown-menu";
import { lanAccountsEnabled } from "@/ddc/providers/lanAuth";
import { remoteWorkspaceEnabled } from "@/ddc/providers/remoteWorkspace";
import { useFulfillmentAccess } from "@/ddc/providers/useFulfillmentAccess";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  useSidebar,
} from "@/components/ui/sidebar";
import { DataImportProvider } from "@/components/atomic-crm/dataImport/DataImportProvider";
import { useConfigurationLoader } from "@/components/atomic-crm/root/useConfigurationLoader";
import { NotificationsBell } from "../features/NotificationsBell";
import { GROUP_LABELS, RESOURCE_DEFS } from "../resources/registry";
import type { Label, ResourceGroup } from "../resources/schema";
import { useLabel } from "../ui/labels";
import { DemoEnvironmentBadge } from "../ui/EnvironmentBadge";
import { DdcSearch } from "./DdcSearch";
import { WorkspaceSync } from "./WorkspaceSync";
import {
  activeAdminRequest,
  adminRequests,
  canCreateSoRequest,
  gateModulesForRole,
  isSuperAdmin,
  QUOTES_LABEL,
} from "./navAccess";
import { useNavCounts } from "./useNavCounts";
import {
  activeNavKey,
  bottomItemsFor,
  isNavActive,
  mainItemsFor,
  NAV_ITEMS,
  ROLE_LABELS,
  roleKind,
  roleNavFor,
  REQUESTS_PATH,
  SETTINGS_PATH,
} from "./roleNav";
import { MobileBottomBar } from "./MobileBottomBar";
import { useRoleLanding } from "./useRoleLanding";
import { isPreview, PreviewContext } from "../desktop/preview";
const DesktopPreview = lazy(() =>
  import("../desktop/DesktopPreview").then((m) => ({
    default: m.DesktopPreview,
  })),
);
import { CRM_SETTINGS_PATH } from "../features/settings/settingsLinks";
import ddcLogo from "./ddc-logo.png";
import "./fulfillment-shell.css";
import "./enterprise-shell.css";
import { useDesktop } from "../desktop/useDesktop";
import "../desktop/agriculture.css";
import {
  ERP_ENABLED,
  ERP_READ_ENABLED,
  isResourceEnabled,
} from "../featureFlags";
import { workspacePages } from "../pages/catalog";
import { WorkflowTrail } from "../features/WorkCenter";
import { PageIntroduction } from "../pages/PageIntroduction";

interface NavItem {
  to: string;
  label: Label;
  icon: LucideIcon;
  /** Resource used for the access check */
  resource: string;
  action?: string;
}

const extraItems: Partial<Record<ResourceGroup, NavItem[]>> = {
  customers: [
    {
      to: "/companies",
      label: { th: "ลูกค้า", en: "Customers" },
      icon: Users,
      resource: "companies",
    },
    {
      to: "/contacts",
      label: { th: "ผู้ติดต่อ", en: "Contacts" },
      icon: Contact,
      resource: "contacts",
    },
  ],
  erp: [
    {
      to: "/erp-integration",
      label: ERP_READ_ENABLED
        ? { th: "แดชบอร์ด ERP สด", en: "ERP live dashboard" }
        : { th: "การเชื่อมต่อ ERP", en: "ERP integration" },
      icon: PlugZap,
      resource: "erp_integration",
    },
  ],
  admin: [
    ...(lanAccountsEnabled
      ? [
          {
            to: "/lan-account",
            label: {
              th: "บัญชีเข้าสู่ระบบ / โปรไฟล์",
              en: "Login accounts & profile",
            },
            icon: UserRound,
            resource: "sales",
          },
        ]
      : []),
    ...(remoteWorkspaceEnabled
      ? []
      : [
          {
            to: "/sales",
            label: { th: "ผู้ใช้งาน", en: "Users" },
            icon: Users,
            resource: "sales",
          },
        ]),
    {
      to: "/permissions",
      label: { th: "สิทธิ์ตามบทบาท", en: "Role permissions" },
      icon: ShieldCheck,
      resource: "role_permissions",
      action: "edit",
    },
    {
      to: CRM_SETTINGS_PATH,
      label: { th: "ตั้งค่า CRM", en: "CRM settings" },
      icon: Settings,
      resource: "configuration",
      action: "edit",
    },
    {
      to: "/import",
      label: { th: "นำเข้าข้อมูล JSON", en: "JSON data import" },
      icon: Upload,
      resource: "configuration",
      action: "edit",
    },
  ],
};

/** Menu order inside each group (resources not listed come last). */
const NAV_ORDER = [
  "leads",
  "activities",
  "action_items",
  "rfqs",
  "quotations",
  "companies",
  "dealer_networks",
  "product_hierarchy_nodes",
  "products",
  "machine_models",
  "product_machine_applications",
  "manufacturers",
  "brands",
  "erp_sales_orders",
  "erp_deliveries",
  "erp_invoices",
  "erp_inventory_availability",
  "erp_price_list_entries",
  "business_models",
  "territories",
  "pipelines",
  "master_options",
  "custom_field_definitions",
  "approval_rules",
  "audit_log",
];
const rank = (name: string) =>
  NAV_ORDER.indexOf(name) + 1 || NAV_ORDER.length + 1;

const GROUP_ORDER: ResourceGroup[] = [
  "sales",
  "customers",
  "products",
  "engineering",
  "service",
  "erp",
  "admin",
];

const itemsOf = (group: ResourceGroup): NavItem[] => [
  ...(extraItems[group] ?? []),
  ...RESOURCE_DEFS.filter(
    (def) =>
      def.name !== "companies" &&
      def.group === group &&
      !def.childOnly &&
      isResourceEnabled(def.name),
  )
    .sort((a, b) => rank(a.name) - rank(b.name))
    .map((def) => ({
      to: `/${def.name}`,
      label: def.label.many,
      icon: def.icon ?? Factory,
      resource: def.name,
    })),
];

const NavItemLink = ({
  item,
  active,
  count,
}: {
  item: NavItem;
  active?: boolean;
  count?: number;
}) => {
  const label = useLabel();
  const { setOpenMobile } = useSidebar();
  const { pathname, search } = useLocation();
  const match = active ?? isNavActive(item.to, pathname, search);
  return (
    <SidebarMenuItem>
      <SidebarMenuButton
        render={
          <Link
            to={item.to}
            aria-current={match ? "page" : undefined}
            onClick={() => setOpenMobile(false)}
          />
        }
        isActive={Boolean(match)}
        tooltip={label(item.label)}
      >
        {createElement(item.icon)}
        <span>{label(item.label)}</span>
        {count ? <b className="ddc-nav-count">{count}</b> : null}
      </SidebarMenuButton>
    </SidebarMenuItem>
  );
};

const groupIcons: Record<string, LucideIcon> = {
  sales: BriefcaseBusiness,
  products: Boxes,
  customers: Contact,
  engineering: Factory,
  service: Headset,
  admin: SlidersHorizontal,
  erp: PlugZap,
};

const modules = GROUP_ORDER.filter(
  (group) => group !== "erp" || ERP_ENABLED || ERP_READ_ENABLED,
).map((group) => ({
  group: group as string,
  label: undefined as Label | undefined,
  items: itemsOf(group),
}));
const roleItems: NavItem[] = Object.values(NAV_ITEMS);
const custom: NavItem[] = workspacePages.map((page) => ({
  to: `/pages/${page.slug}`,
  label: { th: page.title, en: page.title },
  icon: LayoutDashboard,
  resource: "dashboard",
}));
const desktopExtras: NavItem[] = [
  {
    to: "/analytics",
    label: { th: "วิเคราะห์ยอดขาย", en: "Sales analytics" },
    resource: "dashboard",
    icon: ChartColumn,
  },
  {
    to: "/action_items",
    label: { th: "งานติดตาม", en: "Follow-ups" },
    resource: "action_items",
    icon: Briefcase,
  },
  {
    to: "/reports",
    label: { th: "รายงาน", en: "Reports" },
    resource: "dashboard",
    icon: FileText,
  },
  {
    to: "/coverage",
    label: { th: "แผนที่พื้นที่การขาย", en: "Market coverage" },
    resource: "companies",
    icon: MapPinned,
  },
  {
    to: "/customer_samples",
    label: { th: "ติดตามตัวอย่าง", en: "Sample tracking" },
    resource: "customer_samples",
    icon: FlaskConical,
  },
  {
    to: "/deals",
    label: { th: "โอกาสการขาย", en: "Sales pipeline" },
    resource: "deals",
    icon: Columns3,
  },
  {
    to: "/fulfillment?tab=procurement",
    label: { th: "จัดซื้อ", en: "Procurement" },
    resource: "fulfillment",
    icon: ShoppingCart,
  },
  {
    to: "/fulfillment?tab=shipments",
    label: { th: "ติดตามการจัดส่ง", en: "Shipments" },
    resource: "fulfillment",
    icon: Ship,
  },
];
const baseDestinations = [
  ...roleItems,
  ...custom,
  ...modules.flatMap((m) => m.items),
].filter((item, i, all) => all.findIndex((o) => o.to === item.to) === i);
const destinations = [...desktopExtras, ...baseDestinations].filter(
  (item, i, all) => all.findIndex((other) => other.to === item.to) === i,
);
const adminDestinations = [
  ...adminRequests,
  ...destinations.filter((item) => item.to !== REQUESTS_PATH),
];
const resourcesFor = (action: string) => [
  ...new Set(
    destinations
      .filter(
        (i) => i.resource !== "fulfillment" && (i.action ?? "list") === action,
      )
      .map((i) => i.resource),
  ),
];
const readResources = resourcesFor("list");
const editResources = resourcesFor("edit");

function useNavigation() {
  const { canAccess: read } = useCanAccessResources({
    resources: readResources,
    action: "list",
  });
  const { canAccess: edit } = useCanAccessResources({
    resources: editResources,
    action: "edit",
  });
  const desktop = useDesktop();
  const orders = useFulfillmentAccess();
  const { identity } = useGetIdentity();
  const roleKey = identity?.roleKey;
  const navCounts = useNavCounts(roleKey, orders);
  const { canAccess: createVisit } = useCanAccess({
    resource: "activities",
    action: "create",
  });
  const allowed = (item: NavItem) =>
    item.resource === "fulfillment"
      ? orders
      : item.to === SETTINGS_PATH
        ? isSuperAdmin(roleKey)
        : item.to === "/field-visit"
          ? createVisit
          : (item.action === "edit" ? edit : read)?.[item.resource];
  return {
    roleKey,
    counts: navCounts,
    primary: mainItemsFor(roleKey).filter(allowed),
    bottom: bottomItemsFor(roleKey).filter(allowed),
    fab: roleNavFor(roleKey).fab && orders && canCreateSoRequest(roleKey),
    custom: custom.filter(allowed),
    modules: gateModulesForRole(
      modules
        .map((m) => ({ ...m, items: m.items.filter(allowed) }))
        .filter((m) => m.items.length),
      roleKey,
    ),
    destinations: (!desktop
      ? baseDestinations
      : isSuperAdmin(roleKey) && remoteWorkspaceEnabled
        ? adminDestinations
        : destinations
    ).filter(allowed),
    orders,
  };
}
type Navigation = ReturnType<typeof useNavigation>;
const NavGroup = ({
  title,
  items,
  counts,
  single,
  selectedPath,
}: {
  title?: string;
  items: NavItem[];
  counts?: Record<string, number | undefined>;
  /** Highlight exactly one item, falling back to the base path. */
  single?: boolean;
  selectedPath?: string;
}) => {
  const { pathname, search } = useLocation();
  const current = single
    ? (selectedPath ?? activeNavKey(items, pathname, search))
    : undefined;
  return (
    <SidebarGroup>
      {title ? <SidebarGroupLabel>{title}</SidebarGroupLabel> : null}
      <SidebarGroupContent>
        <SidebarMenu>
          {items.map((item) => (
            <NavItemLink
              key={item.to + ("key" in item ? String(item.key) : "")}
              item={item}
              active={single ? current === item.to : undefined}
              count={"key" in item ? counts?.[String(item.key)] : undefined}
            />
          ))}
        </SidebarMenu>
      </SidebarGroupContent>
    </SidebarGroup>
  );
};

function ModuleMenu({ nav, omit }: { nav: Navigation; omit?: Set<string> }) {
  const label = useLabel();
  const { pathname } = useLocation();
  const { setOpen, isMobile, open } = useSidebar();
  const groups = omit
    ? nav.modules
        .map((m) => ({ ...m, items: m.items.filter((i) => !omit.has(i.to)) }))
        .filter((m) => m.items.length)
    : nav.modules;
  const current = groups.find((m) =>
    m.items.some((i) => matchPath({ path: i.to, end: false }, pathname)),
  )?.group;
  const [choice, choose] = useState<{ path: string; group?: string }>();
  const active = choice?.path === pathname ? choice.group : current;
  const [collapsed, setCollapsed] = useState<string[]>([]);
  const expandAll = !isMobile && isSuperAdmin(nav.roleKey);
  if (!groups.length) return null;
  return (
    <div className="ddc-modules">
      <SidebarGroupLabel>
        {label({ th: "ทุกเมนู", en: "All menus" })}
      </SidebarGroupLabel>
      {groups.map(({ group, items, label: custom }) => {
        const title = label(
          custom ?? GROUP_LABELS[group as ResourceGroup] ?? QUOTES_LABEL,
        );
        const expanded = expandAll
          ? !collapsed.includes(group)
          : active === group;
        return (
          <div key={group}>
            <button
              type="button"
              className="ddc-module-toggle"
              aria-label={title}
              title={title}
              aria-expanded={expanded}
              data-current={current === group}
              onClick={() => {
                if (!isMobile) setOpen(true);
                if (expandAll) {
                  setCollapsed((previous) =>
                    !open || previous.includes(group)
                      ? previous.filter((value) => value !== group)
                      : [...previous, group],
                  );
                  return;
                }
                choose({
                  path: pathname,
                  group: expanded && (isMobile || open) ? undefined : group,
                });
              }}
            >
              {createElement(groupIcons[group] ?? FileText, {
                "aria-hidden": true,
              })}
              <span>{title}</span>
              {expanded ? <ChevronDown /> : <ChevronRight />}
            </button>
            {expanded && (
              <div className="ddc-submenu">
                <NavGroup items={items} />
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
function FieldNavigation({ nav }: { nav: Navigation }) {
  const label = useLabel();
  const { pathname, search } = useLocation();
  const { open, setOpen } = useSidebar();
  const admin = isSuperAdmin(nav.roleKey);
  const paths = [
    "/",
    "/work",
    "/fulfillment",
    "/field-visit",
    "/timeline",
    "/companies",
    "/catalog",
    "/calendar",
  ];
  const titles: Record<string, [string, string, LucideIcon]> = {
    "/work": ["งานของฉัน", "My work", Briefcase],
    "/timeline": admin
      ? ["ทีมขาย · การเข้าพบ", "Sales team · Visits", Clock3]
      : ["ประวัติการเข้าพบ", "Visit history", Clock3],
    "/field-visit": ["บันทึกเข้าพบลูกค้า", "Log visit", MapPin],
    "/catalog": ["แค็ตตาล็อกสินค้า", "Product catalog", Boxes],
    "/calendar": ["ปฏิทินกิจกรรม", "Calendar", CalendarDays],
  };
  const available = (to: string) =>
    nav.primary.find((i) => i.to === to) ??
    nav.destinations.find((i) => i.to === to);
  const links = paths.flatMap((to) => {
    const item = available(to);
    if (
      !item ||
      (!remoteWorkspaceEnabled && ["/work", "/fulfillment"].includes(to))
    )
      return [];
    const name = titles[to];
    return [
      name
        ? { ...item, label: { th: name[0], en: name[1] }, icon: name[2] }
        : item,
    ];
  });
  const requestQueue = nav.primary.find((i) => i.to === REQUESTS_PATH);
  const queues =
    admin && remoteWorkspaceEnabled && nav.orders ? adminRequests : [];
  if (requestQueue && remoteWorkspaceEnabled && !admin) {
    links.splice(2, 0, requestQueue);
  }
  const query = new URLSearchParams(search);
  const tab = query.get("tab") ?? (query.has("request") ? "requests" : null);
  const active =
    pathname === "/fulfillment" &&
    tab &&
    ["procurement", "shipments", "requests"].includes(tab)
      ? queues.length && tab === "requests"
        ? activeAdminRequest(query)
        : pathname + "?tab=" + tab
      : pathname;
  const secondary = [
    "/analytics",
    "/reports",
    "/action_items",
    "/coverage",
    ...(queues.length ? [] : [REQUESTS_PATH]),
    "/fulfillment?tab=procurement",
    "/fulfillment?tab=shipments",
    "/customer_samples",
    "/deals",
    ...(admin ? ["/rfqs"] : []),
    "/quotations",
    "/machine_models",
    "/dev_projects",
    "/service_cases",
    "/settings",
  ].flatMap((to) => {
    const item = available(to);
    if (
      !item ||
      links.some((link) => link.to === to) ||
      (item.resource === "fulfillment" && !remoteWorkspaceEnabled) ||
      (item.resource === "machine_models" && !isSuperAdmin(nav.roleKey))
    )
      return [];
    return [item];
  });
  const current = secondary.find(
    (i) => active === i.to || active.startsWith(i.to + "/"),
  );
  const [expanded, expand] = useState<boolean>();
  const more = expanded ?? admin;
  const primary = links.slice();
  if (current && !more)
    primary.splice(
      current.to === "/analytics" ? 1 : primary.length,
      0,
      current,
    );
  const text = label({ th: "ระบบหลังบ้าน", en: "Back office" });
  return (
    <>
      <NavGroup
        title={label({ th: "งานขายภาคสนาม", en: "Field sales" })}
        items={primary}
        counts={nav.counts}
        selectedPath={pathname === "/fulfillment" ? active : undefined}
        single
      />
      {!!queues.length && (
        <NavGroup
          title={label({ th: "คำขอเปิด SO", en: "SO requests" })}
          items={queues}
          counts={nav.counts}
          selectedPath={active}
          single
        />
      )}
      <button
        className="ag-more"
        type="button"
        aria-label={text}
        title={text}
        aria-expanded={more && open}
        onClick={() => {
          if (!open) setOpen(true);
          expand(!more || !open);
        }}
      >
        {open ? (
          <>
            <span>{text}</span>
            {more ? <ChevronDown /> : <ChevronRight />}
          </>
        ) : (
          <PanelRightOpen />
        )}
      </button>
      {more && open && (
        <>
          <NavGroup
            items={secondary}
            counts={nav.counts}
            selectedPath={pathname === "/fulfillment" ? active : undefined}
            single
          />
          {!!nav.custom.length && <NavGroup items={nav.custom} />}
          <ModuleMenu
            nav={nav}
            omit={
              admin
                ? new Set([...primary, ...secondary].map((item) => item.to))
                : undefined
            }
          />
        </>
      )}
      {open && !more && <div className="ag-landscape" aria-hidden="true" />}
    </>
  );
}
const DdcSidebar = ({ nav }: { nav: Navigation }) => {
  const label = useLabel();
  const translate = useTranslate();
  const desktop = useDesktop();
  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="ddc-nav-brand">
        <Link
          to="/"
          aria-label="DDC Agriculture CRM"
          className="ddc-nav-brand-link group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0"
        >
          <span className="ddc-nav-brand-tile" aria-hidden="true">
            <img src={ddcLogo} alt="" width={288} height={84} />
          </span>
          <span className="ddc-nav-brand-text group-data-[collapsible=icon]:hidden">
            <strong>{desktop ? "Agriculture CRM" : "Agri CRM"}</strong>
            <small>{label(ROLE_LABELS[roleKind(nav.roleKey)])}</small>
          </span>
        </Link>
      </SidebarHeader>
      <SidebarContent className="px-1.5 py-2">
        {desktop ? (
          <FieldNavigation nav={nav} />
        ) : (
          <>
            <NavGroup
              title={
                remoteWorkspaceEnabled
                  ? label({ th: "งานประจำวัน", en: "Daily work" })
                  : translate("ddc.field.nav_section")
              }
              items={nav.primary}
              counts={nav.counts}
              single
            />
            {!!nav.custom.length && (
              <NavGroup
                title={label({ th: "หน้าเพิ่มเติม", en: "Workspace pages" })}
                items={nav.custom}
              />
            )}
            <ModuleMenu nav={nav} />
          </>
        )}
      </SidebarContent>
    </Sidebar>
  );
};

const UserMenuLink = ({
  to,
  icon,
  label,
}: {
  to: string;
  icon: LucideIcon;
  label: Label;
}) => {
  const text = useLabel();
  const menu = useUserMenu();
  return (
    <DropdownMenuItem
      onClick={menu?.onClose}
      render={<Link to={to} className="flex items-center gap-2" />}
    >
      {createElement(icon)}
      {text(label)}
    </DropdownMenuItem>
  );
};

const WorkspaceTools = () => {
  const label = useLabel();
  const refresh = useRefresh();
  const { theme, setTheme } = useTheme();
  const modes = {
    light: { th: "สว่าง", en: "Light" },
    dark: { th: "มืด", en: "Dark" },
    system: { th: "ตามระบบ", en: "System" },
  };
  return (
    <>
      <DropdownMenuSub>
        <DropdownMenuSubTrigger>
          <SunMoon />
          {label({ th: "โหมดสี", en: "Theme" })}
        </DropdownMenuSubTrigger>
        <DropdownMenuSubContent>
          <DropdownMenuRadioGroup value={theme} onValueChange={setTheme}>
            {Object.entries(modes).map(([value, name]) => (
              <DropdownMenuRadioItem key={value} value={value}>
                {label(name)}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuSubContent>
      </DropdownMenuSub>
      <DropdownMenuItem
        onClick={() => {
          if (remoteWorkspaceEnabled) {
            window.dispatchEvent(new Event("ddc:workspace-check"));
          } else refresh();
        }}
      >
        <RefreshCw />
        {label({ th: "รีเฟรชข้อมูลทั้งหมด", en: "Refresh all data" })}
      </DropdownMenuItem>
    </>
  );
};

const Header = ({ nav }: { nav: Navigation }) => {
  const label = useLabel();
  const { isMobile, open, openMobile, toggleSidebar } = useSidebar();
  const { canAccess } = useCanAccess({
    resource: "configuration",
    action: "edit",
  });
  return (
    <header className="ddc-workbar sticky top-0 z-10 flex h-14 min-w-0 shrink-0 items-center gap-2 px-3 backdrop-blur-sm md:px-6">
      <Button
        variant="ghost"
        size="icon-lg"
        aria-label={label({ th: "เมนูหลัก", en: "Main menu" })}
        aria-expanded={isMobile ? openMobile : open}
        onClick={toggleSidebar}
        data-sidebar="trigger"
      >
        <Menu aria-hidden="true" className="size-7" />
      </Button>
      <div className="flex min-w-0 flex-1 items-center gap-2">
        <DdcSearch items={nav.destinations} canReadOrders={nav.orders} />
      </div>
      {remoteWorkspaceEnabled && <ViewAs roleKey={nav.roleKey} />}
      {remoteWorkspaceEnabled && <WorkspaceSync />}
      <div className="ddc-header-actions flex items-center gap-1">
        <DemoEnvironmentBadge />
        <NotificationsBell />
        {import.meta.env.DEV &&
          canAccess &&
          ["localhost", "127.0.0.1"].includes(window.location.hostname) && (
            <a
              className="hidden rounded-md border border-border bg-card px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-muted md:inline-flex"
              href="http://127.0.0.1:5178/"
              target="_blank"
              rel="noreferrer"
            >
              Page Admin
            </a>
          )}
        <div className="ddc-order-locale">
          <LocalesMenuButton />
        </div>
        <UserMenu showLogout={!adminView}>
          <UserMenuLink
            to={lanAccountsEnabled ? "/lan-account" : "/profile"}
            icon={UserRound}
            label={
              lanAccountsEnabled
                ? { th: "บัญชีผู้ใช้", en: "User account" }
                : { th: "โปรไฟล์ของฉัน", en: "My profile" }
            }
          />
          <WorkspaceTools />
        </UserMenu>
      </div>
    </header>
  );
};

function SkipToContent() {
  const label = useLabel();
  return (
    <button
      type="button"
      className="ddc-skip"
      onClick={() => document.getElementById("main-content")?.focus()}
    >
      {label({ th: "ข้ามไปเนื้อหา", en: "Skip to content" })}
    </button>
  );
}

export const DdcLayout = ({
  children,
}: CoreLayoutProps & { children: ReactNode }) => {
  useConfigurationLoader();
  const nav = useNavigation();
  useRoleLanding(nav.roleKey);
  const { pathname } = useLocation();
  const [errorInfo, setErrorInfo] = useState<React.ErrorInfo | undefined>();
  const desktop = useDesktop();
  const [preview, setPreview] = useState<string | null>(null);
  const location = useLocation();
  useEffect(() => {
    setPreview(null);
  }, [location.key]);
  const inspect = (event: MouseEvent<HTMLElement>) => {
    if (
      !desktop ||
      preview ||
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.altKey ||
      event.shiftKey ||
      !(event.target instanceof Element)
    )
      return;
    const anchor = event.target.closest("a");
    if (
      !anchor ||
      anchor.target ||
      anchor.hasAttribute("download") ||
      anchor.closest("[data-no-preview],[role=dialog]") ||
      !event.currentTarget.contains(anchor)
    )
      return;
    const href = anchor.getAttribute("href") || "";
    if (!href.startsWith("#/") || !isPreview(href.slice(1), pathname)) return;
    event.preventDefault();
    event.stopPropagation();
    setPreview(href.slice(1));
  };
  return (
    <DataImportProvider>
      <SidebarProvider className="ff-shell">
        <SkipToContent />
        <DdcSidebar nav={nav} />
        <div className="flex min-h-svh w-full min-w-0 flex-col">
          <PreviewContext.Provider value={desktop ? setPreview : null}>
            <Header nav={nav} />
          </PreviewContext.Provider>
          <main
            id="main-content"
            onClickCapture={inspect}
            tabIndex={-1}
            className="mx-auto w-full min-w-0 max-w-screen-2xl flex-1 overflow-x-clip px-4 pb-20 md:px-6 md:pb-6 xl:px-9"
          >
            <ErrorBoundary
              resetKeys={[pathname]}
              onError={(_, info) => setErrorInfo(info)}
              fallbackRender={({ error, resetErrorBoundary }) => (
                <Error
                  error={error}
                  errorInfo={errorInfo}
                  resetErrorBoundary={resetErrorBoundary}
                />
              )}
            >
              <Suspense fallback={<Loading />}>
                <WorkflowTrail />
                <PageIntroduction />
                <PreviewContext.Provider value={desktop ? setPreview : null}>
                  {children}
                </PreviewContext.Provider>
              </Suspense>
              {preview && (
                <Suspense fallback={<Loading />}>
                  <DesktopPreview
                    key={preview}
                    path={preview}
                    close={() => setPreview(null)}
                  />
                </Suspense>
              )}
            </ErrorBoundary>
          </main>
        </div>
        <MobileBottomBar items={nav.bottom} fab={nav.fab} />
        <Notification mobileOffset={{ bottom: "76px" }} />
      </SidebarProvider>
    </DataImportProvider>
  );
};
