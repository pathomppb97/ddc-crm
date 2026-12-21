import {
  lazy,
  Suspense,
  useCallback,
  useContext,
  useRef,
  useState,
  type ReactElement,
} from "react";
import {
  CanAccess,
  Resource,
  ListBase,
  ResourceContextProvider,
} from "ra-core";
import { ArrowLeft, Expand, X } from "lucide-react";
import {
  Link,
  Route,
  Routes,
  UNSAFE_NavigationContext,
  createPath,
  parsePath,
  useNavigate,
  type To,
} from "react-router";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogClose,
} from "@/components/ui/dialog";
import { useText } from "../features/fulfillment/presentation";
import { bangkokToday } from "../domain/bangkokDay";
import { ActionItemDialog, ActionItemsDialog } from "./ActionItems";
import { FieldRegister } from "./FieldRegister";
import { ddcResourceElements } from "../resources/ddcResources";
import { getResourceDef } from "../resources/registry";
import { DdcContactShow } from "../features/contacts/DdcContactShow";
import { DashboardView } from "../features/DdcDashboard";
import { VisitsHub } from "../features/visits/VisitsHub";
import { isPreview, PreviewContext } from "./preview";
import "./preview.css";

const Fulfillment = lazy(() =>
  import("../features/fulfillment/FulfillmentPage").then((m) => ({
    default: m.FulfillmentPage,
  })),
);
const resources = new Map<string, ReactElement>(
  ddcResourceElements().map((el) => [el.props.name, el]),
);
type Entry = { url: string; state?: unknown };
type Props = { path: string; close: () => void };

function readFilter(search: URLSearchParams) {
  try {
    const values = JSON.parse(search.get("filter") || "{}");
    return values && typeof values === "object" && !Array.isArray(values)
      ? values
      : {};
  } catch {
    return {};
  }
}

export function DesktopPreview({ path, close }: Props) {
  const entry = parsePath(path);
  const params = new URLSearchParams(entry.search);
  const action = entry.pathname?.match(/^\/action_items\/([^/]+)\/show/);
  if (action)
    return (
      <ActionItemDialog id={decodeURIComponent(action[1])} onClose={close} />
    );
  if (entry.pathname === "/action_items")
    return <ActionItemsDialog filter={readFilter(params)} onClose={close} />;
  if (entry.pathname === "/calendar" && params.get("view") === "overdue")
    return (
      <ActionItemsDialog
        filter={{
          "status@in": "(open,in_progress)",
          "due_date@lt": bangkokToday(),
        }}
        onClose={close}
      />
    );
  return <PreviewWindow path={path} close={close} />;
}

function PreviewWindow({ path, close }: Props) {
  const t = useText();
  const navigate = useNavigate();
  const outer = useContext(UNSAFE_NavigationContext);
  const [stack, setStack] = useState<Entry[]>([{ url: path }]);
  const [editing, setEditing] = useState(false);
  const [guard, setGuard] = useState(false);
  const [dirty, setDirty] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  const current = stack[stack.length - 1];
  const location = parsePath(current.url);
  const name = location.pathname || "/";
  const resource = name.split("/")[1];
  const creating = name === "/activities/create";
  const discard = () =>
    !dirty ||
    window.confirm(
      t(
        "ปิดและละทิ้งข้อมูลที่ยังไม่บันทึกหรือไม่",
        "Discard unsaved changes and close?",
      ),
    );
  const def = getResourceDef(resource);
  const params = new URLSearchParams(location.search);
  const title = creating
    ? t("สร้างกิจกรรม", "Create activity")
    : resource === "fulfillment"
      ? params.has("order")
        ? t("รายละเอียดออเดอร์", "Order details")
        : params.has("request")
          ? t("คำขอเปิด SO", "SO request")
          : t("การส่งมอบ", "Deliveries")
      : resource === "reports"
        ? params.get("focus") === "invoices"
          ? t("ยอดออกบิลสุทธิก่อน VAT", "Net billed before VAT")
          : params.get("focus") === "survey"
            ? t("ความต้องการสินค้า", "Product demand")
            : t("รายงาน", "Reports")
        : resource === "calendar"
          ? t("ตารางกิจกรรม", "Activity schedule")
          : resource === "deals"
            ? t("โอกาสการขาย", "Opportunity")
            : resource === "contacts"
              ? t("ผู้ติดต่อ", "Contact")
              : def
                ? t(def.label.one.th, def.label.one.en)
                : t("รายละเอียด", "Details");
  const back = () => {
    if (!discard()) return;
    setDirty(false);
    if (editing) {
      setGuard(true);
      return;
    }
    if (stack.length > 1) {
      setStack((s) => s.slice(0, -1));
      panel.current?.scrollTo(0, 0);
    } else close();
  };
  const move = (to: To, state?: unknown, replace = false) => {
    const url = typeof to === "string" ? to : createPath(to);
    const next = parsePath(url);
    const dest = next.pathname || name;
    if (creating && dest !== name) {
      if (!/^\/activities\/[^/]+\/show/.test(dest) && !discard()) return;
      setDirty(false);
      if (dest === "/activities" || dest === "/calendar" || dest === "/work") {
        close();
        return;
      }
      replace = true;
    }
    if (editing && dest !== name) {
      setGuard(true);
      return;
    }
    if (
      dest === "/fulfillment" &&
      params.has("order") &&
      !new URLSearchParams(next.search).has("order") &&
      !new URLSearchParams(next.search).has("tab")
    ) {
      back();
      return;
    }
    if (
      dest === name ||
      isPreview(url, name) ||
      dest === "/reports" ||
      (dest === "/fulfillment" && !url.includes("new=1"))
    ) {
      const item = { url, state };
      const swap = replace || (dest === name && resource !== "fulfillment");
      setStack((s) => (swap ? [...s.slice(0, -1), item] : [...s, item]));
      if (!swap || dest !== name || resource === "reports")
        panel.current?.scrollTo(0, 0);
      return;
    }
    close();
    navigate(url, { state });
  };
  // Scope navigation inside the dialog. Preserve the parent URL, mounted list and filters.
  const local = {
    ...outer,
    navigator: {
      ...outer.navigator,
      push: (to: To, state?: unknown) => move(to, state),
      replace: (to: To, state?: unknown) => move(to, state, true),
      go: (delta: number) => {
        if (delta < 0) back();
      },
    },
  };
  const list = name === "/companies" || name === "/customer_samples";
  const denied = (
    <p role="status">
      {t(
        "บัญชีนี้ไม่มีสิทธิ์ดูข้อมูล",
        "You do not have access to this record",
      )}
    </p>
  );
  const updateEditing = useCallback((value: boolean) => {
    setEditing(value);
    if (!value) setGuard(false);
  }, []);
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) {
          if (editing) setGuard(true);
          else if (discard()) close();
        }
      }}
    >
      <DialogContent
        className="pv-shell"
        showCloseButton={false}
        aria-describedby={undefined}
      >
        <header className="pv-toolbar">
          {stack.length > 1 && (
            <button type="button" disabled={editing} onClick={back}>
              <ArrowLeft />
              {t("ย้อนกลับ", "Back")}
            </button>
          )}
          <DialogTitle>{title}</DialogTitle>
          {!editing && !dirty && (
            <Link data-no-preview to={current.url} onClick={close}>
              <Expand />
              {t("เปิดหน้าเต็ม", "Open full page")}
            </Link>
          )}
          <DialogClose className="pv-close" aria-label={t("ปิด", "Close")}>
            <X />
          </DialogClose>
        </header>
        {guard && (
          <p className="px-6 text-sm" role="alert">
            {t(
              "กรุณาบันทึกหรือยกเลิกการแก้ไขก่อนปิด",
              "Save or cancel your changes before closing",
            )}
          </p>
        )}
        <div
          className="pv-surface"
          ref={panel}
          onChangeCapture={() => {
            if (creating) setDirty(true);
          }}
        >
          <Suspense
            fallback={<p role="status">{t("กำลังโหลด…", "Loading…")}</p>}
          >
            <PreviewContext.Provider value={null}>
              <UNSAFE_NavigationContext.Provider value={local}>
                <Routes
                  location={{ ...location, state: current.state ?? null }}
                >
                  <Route
                    path="/fulfillment"
                    element={
                      <Fulfillment embedded onEditingChange={updateEditing} />
                    }
                  />
                  <Route path="/reports" element={<DashboardView embedded />} />
                  <Route path="/calendar" element={<VisitsHub />} />
                  <Route
                    path="/contacts/*"
                    element={<Resource name="contacts" show={DdcContactShow} />}
                  />
                  {def && list && (
                    <Route
                      path={name}
                      element={
                        <CanAccess
                          resource={resource}
                          action="list"
                          accessDenied={denied}
                        >
                          <ResourceContextProvider value={resource}>
                            <ListBase
                              resource={resource}
                              perPage={7}
                              sort={{
                                field: resource === "companies" ? "name" : "id",
                                order: "ASC",
                              }}
                              filterDefaultValues={readFilter(params)}
                              disableSyncWithLocation
                              storeKey={false}
                            >
                              <FieldRegister def={def} preview>
                                <Link
                                  className="fd-control"
                                  to={current.url}
                                  data-no-preview
                                  onClick={(event) => {
                                    if (
                                      event.ctrlKey ||
                                      event.metaKey ||
                                      event.shiftKey ||
                                      event.altKey
                                    )
                                      return;
                                    event.preventDefault();
                                    close();
                                    navigate(current.url);
                                  }}
                                >
                                  {t("เปิดหน้ารายการ", "Open register")}
                                </Link>
                              </FieldRegister>
                            </ListBase>
                          </ResourceContextProvider>
                        </CanAccess>
                      }
                    />
                  )}
                  {def && !list && (
                    <Route
                      path={"/" + resource + "/*"}
                      element={resources.get(resource) ?? denied}
                    />
                  )}
                  <Route path="*" element={denied} />
                </Routes>
              </UNSAFE_NavigationContext.Provider>
            </PreviewContext.Provider>
          </Suspense>
        </div>
      </DialogContent>
    </Dialog>
  );
}
