import { createElement, Suspense, useState, type ReactNode } from "react";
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
import { Link, useMatch, useLocation, matchPath } from "react-router";
import type { LucideIcon } from "lucide-react";
import {
  CalendarDays,
  ChevronDown,
  ChevronRight,
  ClipboardList,
  BriefcaseBusiness,
  Headset,
  Boxes,
  SlidersHorizontal,
  LayoutGrid,
  Clock,
  Contact,
  Factory,
  Kanban,
  LayoutDashboard,
  Menu,
  Package,
  PlugZap,
  RefreshCw,
  Settings,
  ShieldCheck,
  SunMoon,
  Truck,
  Upload,
  UserRound,
  Users,
} from "lucide-react";
import { Error } from "@/components/admin/error";
import { Loading } from "@/components/admin/loading";
import { LocalesMenuButton } from "@/components/admin/locales-menu-button";
import { Notification } from "@/components/admin/notification";
import { useTheme } from "@/components/admin/use-theme";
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
import { DdcSearch } from "./DdcSearch";
import { WorkspaceSync } from "./WorkspaceSync";
import { gateModulesForRole } from "./navAccess";
import ddcLogo from "./ddc-logo.png";
import "./fulfillment-shell.css";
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

const extraItems: Partial<Record<ResourceGroup | "home", NavItem[]>> = {
  home: [
    ...(remoteWorkspaceEnabled
      ? [
          {
            to: "/work",
            label: { th: "ศูนย์งาน", en: "Work center" },
            icon: ClipboardList,
            resource: "dashboard",
          },
        ]
      : []),
    {
      to: "/",
      label: { th: "แดชบอร์ด", en: "Dashboard" },
      icon: LayoutDashboard,
      resource: "dashboard",
    },
    ...(remoteWorkspaceEnabled
      ? [
          {
            to: "/fulfillment",
            label: {
              th: "ออเดอร์และการส่งมอบ",
              en: "Orders & delivery",
            },
            icon: Truck,
            resource: "sales_orders",
          },
        ]
      : []),
    {
      to: "/field-visit",
      label: { th: "บันทึกเข้าพบลูกค้า", en: "Log customer visit" },
      icon: ClipboardList,
      resource: "activities",
      action: "create",
    },
    {
      to: "/timeline",
      label: { th: "ประวัติการเข้าพบ", en: "Visit history" },
      icon: Clock,
      resource: "activities",
    },
    {
      to: "/companies",
      label: { th: "ลูกค้า", en: "Customers" },
      icon: Users,
      resource: "companies",
    },
    {
      to: "/catalog",
      label: { th: "แค็ตตาล็อกสินค้า", en: "Product catalog" },
      icon: Package,
      resource: "products",
    },
    {
      to: "/calendar",
      label: { th: "ปฏิทินกิจกรรม", en: "Activity calendar" },
      icon: CalendarDays,
      resource: "activities",
    },
  ],
  sales: [
    {
      to: "/deals",
      label: { th: "โอกาสการขาย", en: "Opportunities" },
      icon: Kanban,
      resource: "deals",
    },
  ],
  customers: [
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
      to: "/settings",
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

const NavItemLink = ({ item }: { item: NavItem }) => {
  const label = useLabel();
  const { setOpenMobile } = useSidebar();
  const match = useMatch({ path: item.to, end: item.to === "/" });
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
      </SidebarMenuButton>
    </SidebarMenuItem>
  );
};

const groupIcons: Record<ResourceGroup, LucideIcon> = {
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
).map((group) => ({ group, items: itemsOf(group) }));
const primary = extraItems.home ?? [];
const custom: NavItem[] = workspacePages.map((page) => ({
  to: `/pages/${page.slug}`,
  label: { th: page.title, en: page.title },
  icon: LayoutDashboard,
  resource: "dashboard",
}));
const destinations = [
  ...primary,
  ...custom,
  ...modules.flatMap((m) => m.items),
];
const resourcesFor = (action: string) => [
  ...new Set(
    destinations
      .filter((i) => i.to !== "/fulfillment" && (i.action ?? "list") === action)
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
  const orders = useFulfillmentAccess();
  const { identity } = useGetIdentity();
  const { canAccess: createVisit } = useCanAccess({
    resource: "activities",
    action: "create",
  });
  const allowed = (item: NavItem) =>
    item.to === "/fulfillment"
      ? orders
      : item.to === "/field-visit"
        ? createVisit
        : (item.action === "edit" ? edit : read)?.[item.resource];
  return {
    primary: primary.filter(allowed),
    custom: custom.filter(allowed),
    modules: gateModulesForRole(
      modules
        .map((m) => ({ ...m, items: m.items.filter(allowed) }))
        .filter((m) => m.items.length),
      identity?.roleKey,
    ),
    destinations: destinations.filter(allowed),
    orders,
  };
}
type Navigation = ReturnType<typeof useNavigation>;
const NavGroup = ({ title, items }: { title?: string; items: NavItem[] }) => (
  <SidebarGroup>
    {title ? <SidebarGroupLabel>{title}</SidebarGroupLabel> : null}
    <SidebarGroupContent>
      <SidebarMenu>
        {items.map((item) => (
          <NavItemLink key={item.to} item={item} />
        ))}
      </SidebarMenu>
    </SidebarGroupContent>
  </SidebarGroup>
);

function ModuleMenu({ nav }: { nav: Navigation }) {
  const label = useLabel();
  const { pathname } = useLocation();
  const { setOpen, isMobile, open } = useSidebar();
  const current = nav.modules.find((m) =>
    m.items.some((i) => matchPath({ path: i.to, end: false }, pathname)),
  )?.group;
  const [choice, choose] = useState<{ path: string; group?: ResourceGroup }>();
  const active = choice?.path === pathname ? choice.group : current;
  if (!nav.modules.length) return null;
  return (
    <div className="ddc-modules">
      <SidebarGroupLabel>
        {label({ th: "ระบบหลังบ้าน", en: "Back office" })}
      </SidebarGroupLabel>
      {nav.modules.map(({ group, items }) => {
        const title = label(GROUP_LABELS[group]);
        const expanded = active === group;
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
                choose({
                  path: pathname,
                  group: expanded && (isMobile || open) ? undefined : group,
                });
              }}
            >
              {createElement(groupIcons[group], { "aria-hidden": true })}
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
const DdcSidebar = ({ nav }: { nav: Navigation }) => {
  const label = useLabel();
  const translate = useTranslate();
  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="ddc-nav-brand">
        <Link
          to="/"
          aria-label="DDC Agriculture CRM"
          className="ddc-nav-brand-link group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0"
        >
          <img
            src={ddcLogo}
            alt=""
            width={288}
            height={84}
            className="h-5 w-auto shrink-0 object-contain group-data-[collapsible=icon]:h-3.5"
          />
          <span
            aria-hidden="true"
            className="ddc-nav-brand-divider group-data-[collapsible=icon]:hidden"
          />
          <span className="ddc-nav-brand-sub group-data-[collapsible=icon]:hidden">
            Agriculture CRM
          </span>
        </Link>
      </SidebarHeader>
      <SidebarContent className="px-1.5 py-2">
        <NavGroup
          title={
            remoteWorkspaceEnabled
              ? label({ th: "งานประจำวัน", en: "Daily work" })
              : translate("ddc.field.nav_section")
          }
          items={nav.primary}
        />
        {!!nav.custom.length && (
          <NavGroup
            title={label({ th: "หน้าเพิ่มเติม", en: "Workspace pages" })}
            items={nav.custom}
          />
        )}
        <ModuleMenu nav={nav} />
      </SidebarContent>
    </Sidebar>
  );
};

const mobileLabels: Record<string, Label> = {
  "/work": { th: "ศูนย์งาน", en: "Work" },
  "/": { th: "หน้าหลัก", en: "Home" },
  "/fulfillment": { th: "ออเดอร์", en: "Orders" },
  "/companies": { th: "ลูกค้า", en: "Customers" },
  "/field-visit": { th: "เข้าพบ", en: "Visit" },
  "/catalog": { th: "สินค้า", en: "Catalog" },
};
const MobileBottomBar = ({ nav }: { nav: Navigation }) => {
  const { pathname } = useLocation();
  const { toggleSidebar, openMobile } = useSidebar();
  const label = useLabel();
  const tabs = [
    remoteWorkspaceEnabled ? "/work" : "/",
    nav.orders ? "/fulfillment" : "/catalog",
    "/field-visit",
    "/companies",
  ];
  return (
    <nav
      aria-label={label({ th: "ทางลัด", en: "Quick access" })}
      className="ddc-mobile-bar md:hidden"
    >
      {tabs.map((path) => {
        const item = nav.primary.find((i) => i.to === path);
        if (!item) return null;
        return (
          <Link
            key={path}
            to={path}
            aria-current={
              matchPath({ path, end: path === "/" }, pathname)
                ? "page"
                : undefined
            }
          >
            {createElement(item.icon, { "aria-hidden": true })}
            <span>{label(mobileLabels[path])}</span>
          </Link>
        );
      })}
      <button type="button" aria-expanded={openMobile} onClick={toggleSidebar}>
        <LayoutGrid aria-hidden="true" />
        {label({ th: "ทุกเมนู", en: "Menus" })}
      </button>
    </nav>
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
      {remoteWorkspaceEnabled && <WorkspaceSync />}
      <div className="ddc-header-actions flex items-center gap-1">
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
        <UserMenu>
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
  const { pathname } = useLocation();
  const [errorInfo, setErrorInfo] = useState<React.ErrorInfo | undefined>();
  return (
    <DataImportProvider>
      <SidebarProvider className="ff-shell">
        <SkipToContent />
        <DdcSidebar nav={nav} />
        <div className="flex min-h-svh w-full min-w-0 flex-col">
          <Header nav={nav} />
          <main
            id="main-content"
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
                {children}
              </Suspense>
            </ErrorBoundary>
          </main>
        </div>
        <MobileBottomBar nav={nav} />
        <Notification mobileOffset={{ bottom: "76px" }} />
      </SidebarProvider>
    </DataImportProvider>
  );
};
