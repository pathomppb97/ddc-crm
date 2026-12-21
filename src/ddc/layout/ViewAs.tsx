import { useState } from "react";
import { useGetIdentity, useNotify } from "ra-core";
import {
  ChevronDown,
  ChevronRight,
  Eye,
  Search,
  Undo2,
  Users,
  ShieldCheck,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { useDesktop } from "../desktop/useDesktop";
import { DEFAULT_ROLE_KEYS } from "../domain/defaultPermissions";
import { roleLabels } from "../domain/roleLabels";
import { useRows } from "../features/useFollowUps";
import { useText } from "../features/fulfillment/presentation";
import { adminView, switchView } from "../providers/viewAs";
import { isSuperAdmin } from "./navAccess";

const roles = DEFAULT_ROLE_KEYS.filter((role) => role !== "super_admin");

export function ViewAs({ roleKey }: { roleKey: unknown }) {
  const desktop = useDesktop();
  if (!adminView && (!isSuperAdmin(roleKey) || !desktop)) return null;
  return <ViewControl />;
}

function ViewControl() {
  const t = useText();
  const notify = useNotify();
  const { identity } = useGetIdentity();
  const [open, setOpen] = useState(false);
  const role = roleLabels[identity?.roleKey];
  const title =
    adminView?.target.startsWith("role:") && role
      ? t(...role)
      : identity?.fullName;
  const change = (target: string | null, keepPage = false) => {
    try {
      switchView(target, keepPage);
    } catch {
      notify(
        t(
          "สลับมุมมองไม่ได้ โปรดตรวจสิทธิ์จัดเก็บข้อมูลในเบราว์เซอร์",
          "Cannot switch views. Check browser storage permissions.",
        ),
        { type: "warning" },
      );
    }
  };
  const exit = t("กลับเป็น Super Admin", "Return to Super Admin");
  return (
    <div className="flex shrink-0 items-center gap-1">
      <button
        type="button"
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
        className={
          "inline-flex min-h-10 items-center gap-2 rounded-xl border px-3 text-sm font-semibold " +
          (adminView
            ? "border-amber-400 bg-amber-100 text-amber-950!"
            : "border-emerald-200 bg-emerald-50 text-emerald-900! hover:bg-emerald-100")
        }
      >
        <Eye className="size-4" />
        {adminView ? (
          <span className="text-left leading-tight">
            <span className="block max-w-[16vw] truncate" title={title}>
              {title}
            </span>
            <span className="text-xs">{t("ดูอย่างเดียว", "Read only")}</span>
          </span>
        ) : (
          t("ดูในมุมมองของ", "View as")
        )}
        <ChevronDown className="size-4" />
      </button>
      {adminView && (
        <button
          type="button"
          onClick={() => change(null)}
          title={exit}
          aria-label={exit}
          className="inline-flex h-10 items-center gap-1 rounded-xl border bg-background px-3 text-sm font-semibold hover:bg-muted"
        >
          <Undo2 className="size-4" />
          <span className="hidden xl:inline">{exit}</span>
        </button>
      )}
      <Dialog open={open} onOpenChange={setOpen}>
        {open && <ViewPicker change={change} />}
      </Dialog>
    </div>
  );
}

function ViewPicker({
  change,
}: {
  change: (target: string | null, keepPage?: boolean) => void;
}) {
  const t = useText();
  const [byRole, setByRole] = useState(false);
  const [search, setSearch] = useState("");
  const [keep, setKeep] = useState(false);
  const staff = useRows("sales");
  const options = byRole
    ? roles.map((role) => ({
        id: "role:" + role,
        name: t(...roleLabels[role]),
        detail: role,
        role,
      }))
    : (staff.data ?? [])
        .filter(
          (person) =>
            person.disabled === false && roles.includes(person.role_key),
        )
        .map((person) => {
          const name =
            [person.first_name, person.last_name]
              .filter(Boolean)
              .join(" ")
              .trim() || person.username;
          const label = t(...roleLabels[person.role_key]);
          return {
            id: "user:" + person.id,
            name,
            detail:
              name === person.username
                ? label
                : person.username + " · " + label,
            role: person.role_key,
          };
        });
  const filtered = options
    .filter((o) =>
      [o.name, o.role, o.detail, ...roleLabels[o.role]]
        .join(" ")
        .toLowerCase()
        .replaceAll("_", " ")
        .includes(search.trim().toLowerCase().replaceAll("_", " ")),
    )
    .sort((a, b) => a.name.localeCompare(b.name));
  const placeholder = t(
    "ค้นหาชื่อ บัญชี หรือบทบาท",
    "Search name, account or role",
  );
  return (
    <DialogContent className="flex! max-h-[88dvh] flex-col gap-3 sm:max-w-lg">
      <DialogTitle className="flex items-center gap-2 text-xl">
        <Eye className="size-5 text-primary" />
        {t("ดูในมุมมองของ", "View as")}
      </DialogTitle>
      <DialogDescription>
        {t(
          "ดูเมนูและข้อมูลตามสิทธิ์ที่เลือก โดยบันทึกหรืออนุมัติแทนพนักงานไม่ได้ กรุณาบันทึกงานก่อนสลับมุมมอง",
          "Preview menus and data without saving or approving on anyone’s behalf. Save your work before switching.",
        )}
      </DialogDescription>
      <div className="grid grid-cols-2 gap-1 rounded-xl bg-muted p-1">
        {[false, true].map((value) => (
          <button
            key={String(value)}
            type="button"
            aria-pressed={byRole === value}
            onClick={() => {
              setByRole(value);
              setSearch("");
            }}
            className="flex h-10 items-center justify-center gap-2 rounded-lg text-sm font-semibold aria-pressed:bg-background aria-pressed:text-primary aria-pressed:shadow-sm"
          >
            {value ? (
              <ShieldCheck className="size-4" />
            ) : (
              <Users className="size-4" />
            )}
            {value ? t("ตามบทบาท", "By role") : t("ตามพนักงาน", "By employee")}
          </button>
        ))}
      </div>
      {byRole && (
        <p className="text-sm text-muted-foreground">
          {t(
            "แสดงสิทธิ์ของบทบาทโดยไม่มีงานหรือลูกค้าส่วนตัว หากต้องการดูงานที่ได้รับมอบหมาย ให้เลือกตามพนักงาน",
            "Role preview has no personal assignments. Select an employee to see assigned work.",
          )}
        </p>
      )}
      <label className="flex h-10 shrink-0 items-center gap-2 rounded-lg border px-3 focus-within:ring-2 focus-within:ring-primary">
        <Search className="size-4 text-muted-foreground" />
        <input
          type="search"
          aria-label={placeholder}
          placeholder={placeholder}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="min-w-0 flex-1 bg-transparent text-sm outline-none"
        />
      </label>
      <div className="min-h-12 max-h-[40vh] divide-y overflow-y-auto">
        {filtered.map((item) => (
          <button
            type="button"
            key={item.id}
            onClick={() => change(item.id, keep)}
            className="flex w-full items-center gap-3 rounded-lg px-2 py-3 text-left hover:bg-muted focus-visible:bg-muted"
          >
            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-emerald-50 font-bold text-emerald-800">
              {byRole ? (
                <ShieldCheck className="size-5" />
              ) : (
                item.name.slice(0, 1).toUpperCase()
              )}
            </span>
            <span className="min-w-0 flex-1 break-words">
              <strong className="block">{item.name}</strong>
              <small className="text-muted-foreground">{item.detail}</small>
            </span>
            {item.id === adminView?.target && (
              <small className="text-primary">{t("กำลังดู", "Current")}</small>
            )}
            <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
          </button>
        ))}
        {!filtered.length && (
          <p role="status" className="p-3 text-sm">
            {!byRole && staff.isPending
              ? t("กำลังโหลด…", "Loading…")
              : !byRole && staff.error
                ? t("โหลดรายชื่อไม่ได้", "Could not load employees")
                : t("ไม่พบรายการ", "No matches")}
          </p>
        )}
      </div>
      <label className="flex items-center gap-2 border-t pt-3 text-sm">
        <input
          type="checkbox"
          className="size-4 accent-green-800"
          checked={keep}
          onChange={(e) => setKeep(e.target.checked)}
        />
        {t(
          "เปรียบเทียบหน้าเดิมแทนการเปิดหน้าแรก",
          "Compare this page instead of opening the home page",
        )}
      </label>
      {adminView && (
        <button
          type="button"
          className="rounded-lg bg-primary py-2 font-semibold text-primary-foreground"
          onClick={() => change(null)}
        >
          {t("กลับเป็น Super Admin", "Return to Super Admin")}
        </button>
      )}
    </DialogContent>
  );
}
