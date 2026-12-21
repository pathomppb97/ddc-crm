import { createElement } from "react";
import { Link, useLocation } from "react-router";
import { LayoutGrid, Plus } from "lucide-react";
import { useSidebar } from "@/components/ui/sidebar";
import { useLabel } from "../ui/labels";
import { soRequestLink } from "./navAccess";
import { activeNavKey, type RoleNavItem } from "./roleNav";

/**
 * Mobile bottom bar per role: role tabs plus the "ทุกเมนู" drawer button
 * (four items), and a floating "+ คำขอ SO" action for Sales / Sales Admin.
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
  const current = activeNavKey(items, pathname, search);
  return (
    <>
      <nav
        aria-label={label({ th: "ทางลัด", en: "Quick access" })}
        className="ddc-mobile-bar md:hidden"
      >
        {items.map((item) => (
          <Link
            key={item.key}
            to={item.to}
            aria-current={current === item.to ? "page" : undefined}
          >
            {createElement(item.icon, { "aria-hidden": true })}
            <span>{label(item.short)}</span>
          </Link>
        ))}
        <button
          type="button"
          aria-expanded={openMobile}
          onClick={toggleSidebar}
        >
          <LayoutGrid aria-hidden="true" />
          {label({ th: "ทุกเมนู", en: "All menus" })}
        </button>
      </nav>
      {fab && (
        <Link
          to={soRequestLink({})}
          className="ddc-mobile-fab ddc-mobile-fab-float md:hidden"
          aria-label={label({ th: "สร้างคำขอ SO", en: "New SO request" })}
        >
          <Plus aria-hidden="true" />
          <span>{label({ th: "คำขอ SO", en: "SO request" })}</span>
        </Link>
      )}
    </>
  );
};
