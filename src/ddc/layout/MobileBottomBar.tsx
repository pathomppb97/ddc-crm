import { createElement } from "react";
import { Link, useLocation } from "react-router";
import { LayoutGrid, Plus } from "lucide-react";
import { useSidebar } from "@/components/ui/sidebar";
import { useLabel } from "../ui/labels";
import { soRequestLink } from "./navAccess";
import { isNavActive, type RoleNavItem } from "./roleNav";

/**
 * Mobile bottom bar per role: up to four tabs, an optional "+ คำขอ SO"
 * floating action (Sales / Sales Admin) and the "ทุกเมนู" drawer button.
 */
export const MobileBottomBar = ({
  items,
  fab,
}: {
  items: RoleNavItem[];
  fab: boolean;
}) => {
  const { pathname, search } = useLocation();
  const { toggleSidebar, openMobile } = useSidebar();
  const label = useLabel();
  const tabs = items.map((item) => (
    <Link
      key={item.key}
      to={item.to}
      aria-current={isNavActive(item.to, pathname, search) ? "page" : undefined}
    >
      {createElement(item.icon, { "aria-hidden": true })}
      <span>{label(item.short)}</span>
    </Link>
  ));
  const half = Math.floor(tabs.length / 2);
  return (
    <nav
      aria-label={label({ th: "ทางลัด", en: "Quick access" })}
      className="ddc-mobile-bar md:hidden"
    >
      {fab ? tabs.slice(0, half) : tabs}
      {fab && (
        <Link
          to={soRequestLink({})}
          className="ddc-mobile-fab"
          aria-label={label({ th: "สร้างคำขอ SO", en: "New SO request" })}
        >
          <Plus aria-hidden="true" />
          <span>{label({ th: "+ คำขอ SO", en: "+ SO request" })}</span>
        </Link>
      )}
      {fab && tabs.slice(half)}
      <button type="button" aria-expanded={openMobile} onClick={toggleSidebar}>
        <LayoutGrid aria-hidden="true" />
        {label({ th: "ทุกเมนู", en: "All menus" })}
      </button>
    </nav>
  );
};
