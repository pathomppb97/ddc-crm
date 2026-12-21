import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";
import { Link, useSearchParams } from "react-router";
import { useQuery } from "@tanstack/react-query";
import { Authenticated } from "ra-core";
import {
  Check,
  Database,
  Download,
  History,
  KeyRound,
  LockKeyhole,
  RefreshCw,
  Search,
  ShieldCheck,
  UserRound,
  UserRoundPlus,
  UsersRound,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { DEFAULT_ROLE_KEYS } from "@/ddc/domain/defaultPermissions";
import { DDC_DEPARTMENT_CHOICES } from "@/components/atomic-crm/sales/SalesInputs";
import { lanAccountRequest, type LanAccount } from "@/ddc/providers/lanAuth";
import { remoteWorkspaceEnabled } from "@/ddc/providers/remoteWorkspace";
import { useDdcLocale } from "../ui/labels";
import "./account-access.css";
interface AuditLogEntry {
  id: number;
  actor_id: string | null;
  actor_username: string | null;
  actor_role: string | null;
  action: string;
  target: string | null;
  revision: number | null;
  detail_json: string | null;
  created_at: string;
}

interface UserProfile {
  id: number;
  username: string;
  role_key: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  department: string;
  position: string;
}

const roles = DEFAULT_ROLE_KEYS.filter((role) => role !== "super_admin");
const roleLabels: Record<string, [string, string]> = {
  super_admin: ["ผู้ดูแลระบบสูงสุด", "Super Admin"],
  system_admin: ["ผู้ดูแลระบบ", "System Administrator"],
  data_admin: ["ผู้ดูแลข้อมูล", "Data Admin"],
  release_manager: ["ผู้จัดการการปล่อยระบบ", "Release Manager"],
  executive_viewer: ["ผู้บริหารดูรายงาน", "Executive Viewer"],
  management: ["ผู้บริหาร", "Management"],
  sales_manager: ["ผู้จัดการฝ่ายขาย", "Sales Manager"],
  sales_admin: ["แอดมินฝ่ายขาย", "Sales Admin"],
  sales_engineer: ["วิศวกรฝ่ายขาย", "Sales Engineer"],
  sales_rep: ["พนักงานขาย", "Sales Representative"],
  marketing: ["การตลาด", "Marketing"],
  engineering: ["วิศวกรรม", "Engineering"],
  finance: ["การเงิน", "Finance"],
  quality: ["คุณภาพ", "Quality"],
  read_only: ["อ่านอย่างเดียว", "Read-Only"],
};

type Change = { account: LanAccount } & (
  | { operation: "reset" | "disable" | "enable" }
  | { operation: "role"; roleKey: string }
);
type FeedbackScope = "password" | "profile" | "users" | "manage" | "backup";
type Feedback = { scope: FeedbackScope; error: boolean; text: string };

function AccountSettings() {
  const locale = useDdcLocale();
  const t = useCallback(
    (th: string, en: string) => (locale === "en" ? en : th),
    [locale],
  );
  const roleName = (key: string) =>
    roleLabels[key]?.[locale === "en" ? 1 : 0] ?? key;
  const roleOptions = roles.map((role) => (
    <option key={role} value={role}>
      {roleName(role)}
    </option>
  ));
  const [change, setChange] = useState<Change>();
  const [search, setSearch] = useState("");
  const [params, setParams] = useSearchParams();
  const requestedRole = params.get("role") ?? "";
  const demoPreset = params.get("demo") === "sales_admin";
  const [createdDemo, setCreatedDemo] = useState("");
  const [showDemo, setShowDemo] = useState(false);

  const roleFilter = DEFAULT_ROLE_KEYS.includes(requestedRole)
    ? requestedRole
    : "";
  const manageHeading = useRef<HTMLHeadingElement>(null);
  const focusManagement = params.get("manage") === "1";
  const [profileVersion, setProfileVersion] = useState(0);
  const setRoleFilter = (key: string) => {
    const next = new URLSearchParams(params);
    if (key) next.set("role", key);
    else next.delete("role");
    setParams(next, { replace: true, preventScrollReset: true });
  };
  const [filter, setFilter] = useState("all");
  const [result, setResult] = useState<Feedback>();
  const [dialogError, setDialogError] = useState("");
  const feedback = (scope: FeedbackScope) =>
    result?.scope === scope && (
      <p
        role={result.error ? "alert" : "status"}
        className={
          result.error
            ? "aa-message ddc-banner-error"
            : "aa-message ddc-banner-success"
        }
      >
        {result.text}
      </p>
    );
  const session = useQuery({
    queryKey: ["lan-account-session"],
    queryFn: () => lanAccountRequest<LanAccount>("session"),
    staleTime: 0,
    retry: false,
    refetchOnMount: "always",
  });
  const user =
    session.isFetchedAfterMount && !session.isError ? session.data : undefined;
  const isAdmin = user?.roleKey === "super_admin";
  const accounts = useQuery({
    queryKey: ["lan-accounts", user?.id],
    queryFn: () => lanAccountRequest<LanAccount[]>("users"),
    enabled: isAdmin,
    refetchOnMount: "always",
    staleTime: 0,
    retry: false,
  });
  const profile = useQuery({
    queryKey: ["lan-account-profile", user?.id],
    queryFn: () => lanAccountRequest<UserProfile>("profile"),
    enabled: Boolean(user),
    refetchOnMount: "always",
    retry: false,
    refetchOnWindowFocus: false,
    staleTime: 0,
  });
  useEffect(() => {
    if (!isAdmin || !focusManagement || profile.isPending || accounts.isPending)
      return;
    const heading = manageHeading.current;
    heading?.focus({ preventScroll: true });
    heading?.scrollIntoView({ block: "start" });
  }, [isAdmin, focusManagement, profile.isPending, accounts.isPending]);
  const [pending, setPending] = useState(false);

  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[] | null>(null);
  const [loadingLogs, setLoadingLogs] = useState(false);
  const [exporting, setExporting] = useState(false);

  async function downloadSnapshot() {
    if (exporting) return;
    setExporting(true);
    setResult(undefined);
    try {
      const response = await fetch("/api/crm/export", {
        credentials: "same-origin",
      });
      if (!response.ok) {
        const body = (await response.json().catch(() => ({}))) as {
          error?: string;
        };
        throw new Error(
          body.error ||
            t(
              `ส่งออกไม่สำเร็จ (${response.status})`,
              `Export failed (${response.status})`,
            ),
        );
      }
      const snapshot = (await response.json()) as {
        mediaManifest?: {
          media_key: string;
          byte_size: number;
          content_type: string;
        }[];
      };
      if (!Array.isArray(snapshot.mediaManifest))
        throw new Error(
          t(
            "ไม่ได้รับรายการไฟล์แนบ กรุณาลองใหม่",
            "Missing attachment manifest. Try again.",
          ),
        );
      // Keep each encoded file in a separate blob to avoid constructing one giant string.
      const parts: BlobPart[] = [
        JSON.stringify(snapshot).slice(0, -1),
        ',"mediaFiles":[',
      ];
      for (const file of snapshot.mediaManifest) {
        if (!/^media\/d1-[a-z-]+\/[a-f0-9-]+\.[a-z]+$/.test(file.media_key))
          throw new Error("Invalid media reference");
        const download = await fetch("/api/media/" + file.media_key, {
          credentials: "same-origin",
          cache: "no-store",
        });
        const content = await download.blob();
        if (
          !download.ok ||
          content.size !== file.byte_size ||
          content.type !== file.content_type
        )
          throw new Error(
            t(
              "ดึงไฟล์แนบไม่ครบ กรุณาลองใหม่",
              "The attachment download was incomplete. Try again.",
            ),
          );
        const dataUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result));
          reader.onerror = () => reject(reader.error);
          reader.readAsDataURL(content);
        });
        if (parts.length > 2) parts.push(",");
        parts.push(
          new Blob([JSON.stringify({ key: file.media_key, dataUrl })]),
        );
      }
      parts.push("]}");
      const blob = new Blob(parts, { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      const today = new Date().toISOString().slice(0, 10);
      link.href = url;
      link.download = `ddc-crm-snapshot-${today}.json`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      setResult({
        scope: "backup",
        error: false,
        text: t("เริ่มดาวน์โหลดข้อมูลแล้ว", "Snapshot download started."),
      });
    } catch (error) {
      setResult({
        scope: "backup",
        error: true,
        text:
          error instanceof Error
            ? error.message
            : t("ดาวน์โหลดไม่สำเร็จ", "Download failed."),
      });
    } finally {
      setExporting(false);
    }
  }

  const loadAuditLogs = useCallback(async () => {
    if (loadingLogs) return;
    setLoadingLogs(true);
    setResult(undefined);
    try {
      const response = await fetch("/api/crm/audit-logs?limit=50", {
        credentials: "same-origin",
      });
      const body = (await response.json().catch(() => ({}))) as {
        logs?: AuditLogEntry[];
        error?: string;
      };
      if (!response.ok) {
        throw new Error(
          body.error ||
            t(
              `โหลดประวัติไม่สำเร็จ (${response.status})`,
              `Could not load audit history (${response.status})`,
            ),
        );
      }
      setAuditLogs(body.logs ?? []);
    } catch (error) {
      setResult({
        scope: "backup",
        error: true,
        text:
          error instanceof Error
            ? error.message
            : t("โหลดประวัติไม่สำเร็จ", "Could not load audit history."),
      });
    } finally {
      setLoadingLogs(false);
    }
  }, [loadingLogs, t]);

  const auditHeading = useRef<HTMLHeadingElement>(null);
  const auditOpened = useRef(false);
  const focusAudit = params.get("audit") === "1";
  useEffect(() => {
    if (!focusAudit) {
      auditOpened.current = false;
      return;
    }
    if (
      auditOpened.current ||
      !isAdmin ||
      !remoteWorkspaceEnabled ||
      profile.isPending ||
      accounts.isPending ||
      !auditHeading.current
    )
      return;
    auditOpened.current = true;
    auditHeading.current.focus({ preventScroll: true });
    auditHeading.current.scrollIntoView({ block: "center" });
    void loadAuditLogs();
  }, [
    isAdmin,
    focusAudit,
    profile.isPending,
    accounts.isPending,
    loadAuditLogs,
  ]);

  async function mutate(
    action: Exclude<FeedbackScope, "backup">,
    data: { operation?: string; [key: string]: unknown },
    message: string,
  ) {
    if (pending) return false;
    setPending(true);
    setResult(undefined);
    setDialogError("");
    try {
      await lanAccountRequest(action, data);
      if (
        remoteWorkspaceEnabled &&
        (action === "profile" ||
          action === "users" ||
          (action === "manage" && data.operation !== "reset"))
      ) {
        window.dispatchEvent(new Event("ddc:workspace-check"));
      }
      let refreshFailed = false;
      if (action === "profile") {
        const refreshed = await profile.refetch();
        refreshFailed = refreshed.isError;
        if (!refreshFailed) setProfileVersion((version) => version + 1);
      } else if (isAdmin && (action === "users" || action === "manage")) {
        refreshFailed = (await accounts.refetch()).isError;
      }
      setResult({
        scope: action,
        error: refreshFailed,
        text: refreshFailed
          ? t(
              "บันทึกแล้ว แต่โหลดข้อมูลล่าสุดไม่สำเร็จ กรุณาโหลดข้อมูลอีกครั้ง",
              "Saved, but the latest data could not be loaded. Refresh to check the update.",
            )
          : message,
      });
      return true;
    } catch (error) {
      const text =
        error instanceof Error
          ? error.message
          : t("ดำเนินการไม่สำเร็จ", "Could not save changes.");
      if (action === "manage") setDialogError(text);
      else setResult({ scope: action, error: true, text });
      return false;
    } finally {
      setPending(false);
    }
  }

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    const data = Object.fromEntries(
      [
        "first_name",
        "last_name",
        "email",
        "phone",
        "department",
        "position",
      ].map((key) => [key, String(values.get(key) ?? "").trim()]),
    );
    await mutate(
      "profile",
      data,
      t("บันทึกข้อมูลส่วนตัวเรียบร้อยแล้ว", "Profile saved."),
    );
  }

  async function changePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    const newPassword = values.get("newPassword");
    if (newPassword !== values.get("confirmation")) {
      setResult({
        scope: "password",
        error: true,
        text: t(
          "รหัสผ่านใหม่และการยืนยันไม่ตรงกัน",
          "The new passwords do not match.",
        ),
      });
      form.querySelector<HTMLInputElement>("[name=confirmation]")?.focus();
      return;
    }
    if (
      await mutate(
        "password",
        { currentPassword: values.get("currentPassword"), newPassword },
        t("เปลี่ยนรหัสผ่านแล้ว", "Password changed."),
      )
    )
      form.reset();
  }

  async function createAccount(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    const username = String(values.get("username") ?? "")
      .trim()
      .toLowerCase();
    if (
      await mutate(
        "users",
        {
          username,
          roleKey: values.get("roleKey"),
          password: values.get("password"),
        },
        t(`สร้างบัญชี ${username} แล้ว`, `Created account ${username}.`),
      )
    ) {
      if (
        demoPreset &&
        username === "demo.salesadmin" &&
        values.get("roleKey") === "sales_admin"
      ) {
        setCreatedDemo(String(values.get("password")));
        setShowDemo(false);
      }
      form.reset();
      setSearch("");
      setFilter("all");
      if (roleFilter) setRoleFilter("");
    }
  }

  function requestChange(next: Change) {
    setResult(undefined);
    setDialogError("");
    setChange(next);
  }

  async function saveChange(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!change || pending) return;
    const { account, operation } = change;
    const current = accounts.data?.find((item) => item.id === account.id);
    if (
      accounts.isError ||
      !current ||
      current.roleKey !== account.roleKey ||
      current.disabled !== account.disabled
    ) {
      setDialogError(
        t(
          "ข้อมูลบัญชีเปลี่ยนไป กรุณาปิดหน้าต่างนี้แล้วตรวจสอบอีกครั้ง",
          "The account changed. Close this dialog and review it again.",
        ),
      );
      return;
    }
    const data = { id: account.id, operation };
    const values = new FormData(event.currentTarget);
    const newPassword = values.get("newPassword");
    if (operation === "reset" && newPassword !== values.get("confirmation")) {
      setDialogError(
        t(
          "รหัสผ่านใหม่และการยืนยันไม่ตรงกัน",
          "The new passwords do not match.",
        ),
      );
      event.currentTarget
        .querySelector<HTMLInputElement>("[name=confirmation]")
        ?.focus();
      return;
    }
    const payload =
      change.operation === "role"
        ? { ...data, roleKey: change.roleKey }
        : operation === "reset"
          ? { ...data, newPassword }
          : data;
    const message =
      operation === "reset"
        ? t("ตั้งรหัสผ่านใหม่แล้ว", "Password reset")
        : operation === "role"
          ? t("เปลี่ยนสิทธิ์แล้ว", "Role changed")
          : t("อัปเดตสถานะบัญชีแล้ว", "Account status updated");
    if (await mutate("manage", payload, `${message} · ${account.username}`))
      setChange(undefined);
  }

  const person =
    !profile.isError && profile.isFetchedAfterMount ? profile.data : undefined;
  const query = search.trim().toLowerCase();
  const visibleAccounts = (
    accounts.isError || !accounts.isFetchedAfterMount
      ? undefined
      : accounts.data
  )?.filter((account) => {
    if (roleFilter && account.roleKey !== roleFilter) return false;
    if (
      (filter === "disabled" && !account.disabled) ||
      (filter === "active" && account.disabled)
    )
      return false;
    return [account.username, account.roleKey, roleName(account.roleKey)].some(
      (value) => value.toLowerCase().includes(query),
    );
  });
  const dialogTitle =
    change &&
    {
      reset: t("รีเซ็ตรหัสผ่าน", "Reset password"),
      role: t("เปลี่ยนระดับสิทธิ์", "Change role"),
      enable: t("เปิดบัญชี", "Enable account"),
      disable: t("ปิดบัญชี", "Disable account"),
    }[change.operation];

  return (
    <div className="aa-page">
      <header className="aa-heading">
        <h1>{t("บัญชีผู้ใช้งานระบบ", "User account")}</h1>
        {user && (
          <div className="aa-identity">
            <ShieldCheck />
            {user.username}
            <span>{roleName(user.roleKey)}</span>
          </div>
        )}
      </header>
      {!session.isError && !user && (
        <p role="status">{t("กำลังโหลดบัญชี…", "Loading account…")}</p>
      )}
      {session.isError && (
        <p role="alert" className="aa-message ddc-banner-error">
          {t(
            "ไม่สามารถโหลดข้อมูลบัญชี กรุณาเข้าสู่ระบบใหม่",
            "Could not load your account. Please sign in again.",
          )}
        </p>
      )}
      {user && (
        <div className="aa-personal">
          <section className="aa-card">
            <h2>
              <UserRound />
              {t("ข้อมูลส่วนตัวของฉัน", "My profile")}
            </h2>
            {profile.isPending && (
              <p role="status">{t("กำลังโหลดข้อมูล…", "Loading profile…")}</p>
            )}
            {profile.isError && (
              <p role="alert">
                {t(
                  "โหลดข้อมูลส่วนตัวไม่สำเร็จ",
                  "Could not load your profile.",
                )}{" "}
                <Button
                  variant="outline"
                  onClick={() => void profile.refetch()}
                >
                  <RefreshCw />
                  {t("ลองใหม่", "Retry")}
                </Button>
              </p>
            )}
            {person && (
              <form
                key={`${person.id}-${profileVersion}`}
                onSubmit={saveProfile}
              >
                <fieldset disabled={pending} className="aa-fields min-w-0">
                  <label>
                    {t("รหัสพนักงาน / ชื่อผู้ใช้", "Employee ID / Username")}
                    <Input readOnly value={person.username} />
                  </label>
                  <label>
                    {t("บทบาทปัจจุบัน", "Current role")}
                    <Input readOnly value={roleName(person.role_key)} />
                  </label>
                  <label>
                    {t("ชื่อ", "First name")}
                    <Input
                      name="first_name"
                      autoComplete="given-name"
                      defaultValue={person.first_name}
                      maxLength={100}
                    />
                  </label>
                  <label>
                    {t("นามสกุล", "Last name")}
                    <Input
                      name="last_name"
                      autoComplete="family-name"
                      defaultValue={person.last_name}
                      maxLength={100}
                    />
                  </label>
                  <label>
                    {t("อีเมล", "Email")}
                    <Input
                      name="email"
                      type="email"
                      autoComplete="email"
                      defaultValue={person.email}
                      maxLength={160}
                    />
                  </label>
                  <label>
                    {t("เบอร์โทรศัพท์", "Phone")}
                    <Input
                      name="phone"
                      type="tel"
                      autoComplete="tel"
                      defaultValue={person.phone}
                      maxLength={40}
                    />
                  </label>
                  <label>
                    {t("แผนก", "Department")}
                    <select name="department" defaultValue={person.department}>
                      <option value="">
                        {t("เลือกแผนก", "Select department")}
                      </option>
                      {person.department &&
                        !DDC_DEPARTMENT_CHOICES.some(
                          (dept) => dept.id === person.department,
                        ) && (
                          <option value={person.department}>
                            {person.department}
                          </option>
                        )}
                      {DDC_DEPARTMENT_CHOICES.map((dept) => (
                        <option key={dept.id} value={dept.id}>
                          {dept.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    {t("ตำแหน่ง", "Position")}
                    <Input
                      name="position"
                      autoComplete="organization-title"
                      defaultValue={person.position}
                      maxLength={100}
                    />
                  </label>
                </fieldset>
                <Button disabled={pending} type="submit">
                  <Check />
                  {t("บันทึกข้อมูลส่วนตัว", "Save profile")}
                </Button>
              </form>
            )}
            {feedback("profile")}
          </section>
          <section className="aa-card">
            <h2>
              <LockKeyhole />
              {t("เปลี่ยนรหัสผ่าน", "Change password")}
            </h2>
            <form onSubmit={changePassword}>
              <input
                type="hidden"
                autoComplete="username"
                value={user.username}
              />
              <label>
                {t("รหัสผ่านปัจจุบัน", "Current password")}
                <Input
                  name="currentPassword"
                  type="password"
                  autoComplete="current-password"
                  required
                  maxLength={128}
                />
              </label>
              <label>
                {t("รหัสผ่านใหม่", "New password")}
                <Input
                  name="newPassword"
                  type="password"
                  autoComplete="new-password"
                  required
                  maxLength={128}
                />
              </label>
              <label>
                {t("ยืนยันรหัสผ่านใหม่", "Confirm new password")}
                <Input
                  name="confirmation"
                  type="password"
                  autoComplete="new-password"
                  required
                  maxLength={128}
                />
              </label>
              {feedback("password")}
              <Button disabled={pending} type="submit" variant="outline">
                <KeyRound />
                {t("บันทึกรหัสผ่าน", "Save password")}
              </Button>
            </form>
          </section>
        </div>
      )}
      {isAdmin && (
        <section className="aa-card">
          <div className="aa-heading">
            <h2 ref={manageHeading} tabIndex={-1} className="scroll-mt-24">
              <UsersRound />
              {t("จัดการผู้ใช้ในองค์กร", "Manage employee accounts")}
            </h2>
            {remoteWorkspaceEnabled && (
              <Link
                className="font-medium text-primary underline underline-offset-4"
                to={
                  roleFilter
                    ? `/permissions?role=${encodeURIComponent(roleFilter)}`
                    : "/permissions"
                }
              >
                {t("ดูสิทธิ์ตามบทบาท", "View role permissions")}
              </Link>
            )}
          </div>
          <form key={String(demoPreset)} onSubmit={createAccount}>
            {demoPreset && (
              <p className="aa-note">
                Demo · Sales Admin — ตรวจยอดและวันที่รับสินค้า ไม่สามารถอนุมัติ
                SO
              </p>
            )}
            <div className="aa-fields aa-create">
              <label>
                {t("รหัสพนักงาน / ชื่อผู้ใช้", "Employee ID / Username")}
                <Input
                  name="username"
                  defaultValue={demoPreset ? "demo.salesadmin" : ""}
                  autoComplete="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  minLength={3}
                  maxLength={32}
                  pattern="[A-Za-z0-9][A-Za-z0-9._\-]{2,31}"
                  aria-describedby="account-id-format"
                  required
                />
              </label>
              <label>
                {t("รหัสผ่านเริ่มต้น", "Initial password")}
                <Input
                  name="password"
                  type="password"
                  autoComplete="new-password"
                  maxLength={128}
                  required
                />
              </label>
              <label>
                {t("ระดับสิทธิ์", "Role")}
                <select
                  name="roleKey"
                  defaultValue={demoPreset ? "sales_admin" : "read_only"}
                >
                  {roleOptions}
                </select>
              </label>
              <Button disabled={pending} type="submit">
                <UserRoundPlus />
                {t("สร้างบัญชี", "Create account")}
              </Button>
            </div>
            <p className="aa-note" id="account-id-format">
              {t(
                "ชื่อผู้ใช้ยาว 3–32 ตัว เริ่มด้วยอักษรอังกฤษหรือตัวเลข และใช้จุด ขีดกลาง หรือขีดล่างได้",
                "Use 3–32 characters. Start with a letter or number. Periods, hyphens and underscores are allowed.",
              )}
            </p>
            {feedback("users")}
            {createdDemo && (
              <div className="space-y-2 rounded-lg border bg-muted p-3">
                <strong>demo.salesadmin · Sales Admin</strong>
                <p>
                  {t(
                    "รหัสเริ่มต้นจะแสดงได้เฉพาะหน้านี้ก่อนรีเฟรช โปรดเปลี่ยนหลังเข้าครั้งแรก",
                    "Available until refresh. Change on first login.",
                  )}
                </p>
                <input
                  className="rounded border bg-background p-2 font-mono"
                  type={showDemo ? "text" : "password"}
                  readOnly
                  value={createdDemo}
                  aria-label="Demo initial password"
                  autoComplete="off"
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowDemo(!showDemo)}
                >
                  {showDemo
                    ? t("ซ่อน", "Hide")
                    : t("ดูรหัสเริ่มต้น", "Reveal initial password")}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setCreatedDemo("")}
                >
                  {t("ปิดและล้าง", "Dismiss")}
                </Button>
              </div>
            )}
          </form>
          <div className="aa-tools">
            <div className="aa-search">
              <Search aria-hidden="true" />
              <Input
                type="search"
                aria-label={t("ค้นหาบัญชี", "Search accounts")}
                placeholder={t(
                  "ค้นหาชื่อผู้ใช้หรือบทบาท",
                  "Search username or role",
                )}
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>
            <select
              aria-label={t("กรองตามบทบาท", "Filter by role")}
              value={roleFilter}
              onChange={(event) => setRoleFilter(event.target.value)}
            >
              <option value="">{t("ทุกบทบาท", "All roles")}</option>
              {DEFAULT_ROLE_KEYS.map((key) => (
                <option key={key} value={key}>
                  {roleName(key)}
                </option>
              ))}
            </select>
            <select
              value={filter}
              aria-label={t("สถานะบัญชี", "Account status")}
              onChange={(event) => setFilter(event.target.value)}
            >
              <option value="all">{t("ทุกสถานะ", "All statuses")}</option>
              <option value="active">{t("ใช้งาน", "Active")}</option>
              <option value="disabled">{t("ปิดใช้งาน", "Disabled")}</option>
            </select>
            {visibleAccounts && (
              <span className="aa-note" role="status">
                {t(
                  `${visibleAccounts.length} จาก ${accounts.data?.length} บัญชี`,
                  `${visibleAccounts.length} of ${accounts.data?.length} accounts`,
                )}
              </span>
            )}
          </div>
          {accounts.isError && (
            <p role="alert">
              {t("โหลดรายการผู้ใช้ไม่สำเร็จ", "Could not load accounts.")}{" "}
              <Button variant="outline" onClick={() => void accounts.refetch()}>
                <RefreshCw />
                {t("ลองใหม่", "Retry")}
              </Button>
            </p>
          )}
          {accounts.isPending && (
            <p role="status">{t("กำลังโหลดรายการผู้ใช้…", "Loading users…")}</p>
          )}
          {feedback("manage")}
          {visibleAccounts?.length === 0 && (
            <p>{t("ไม่พบบัญชีที่ตรงกัน", "No matching accounts")}</p>
          )}
          <ul className="aa-users">
            {visibleAccounts?.map((account) => (
              <li key={account.id}>
                <div className="aa-person">
                  <strong>{account.username}</strong>
                  <span className="aa-status" data-disabled={account.disabled}>
                    {account.disabled
                      ? t("ปิดใช้งาน", "Disabled")
                      : t("ใช้งาน", "Active")}
                  </span>
                </div>
                {account.roleKey === "super_admin" ? (
                  <span>{roleName(account.roleKey)}</span>
                ) : (
                  <>
                    <select
                      aria-label={`${t("ระดับสิทธิ์", "Role")} ${account.username}`}
                      disabled={pending}
                      value={account.roleKey}
                      onChange={(event) =>
                        requestChange({
                          account,
                          operation: "role",
                          roleKey: event.target.value,
                        })
                      }
                    >
                      {roleOptions}
                    </select>
                    <div className="aa-actions">
                      <Button
                        variant="outline"
                        disabled={pending}
                        onClick={() =>
                          requestChange({ account, operation: "reset" })
                        }
                      >
                        <KeyRound />
                        {t("รีเซ็ตรหัสผ่าน", "Reset password")}
                      </Button>
                      <Button
                        variant="outline"
                        className={account.disabled ? "" : "aa-danger"}
                        disabled={pending}
                        onClick={() =>
                          requestChange({
                            account,
                            operation: account.disabled ? "enable" : "disable",
                          })
                        }
                      >
                        {account.disabled
                          ? t("เปิดบัญชี", "Enable account")
                          : t("ปิดบัญชี", "Disable account")}
                      </Button>
                    </div>
                  </>
                )}
              </li>
            ))}
          </ul>
          <Dialog
            open={!!change}
            onOpenChange={(open) => {
              if (!open && !pending) setChange(undefined);
            }}
          >
            {change && (
              <DialogContent className="aa-dialog" showCloseButton={false}>
                <DialogTitle>
                  {dialogTitle} · {change.account.username}
                </DialogTitle>
                <DialogDescription>
                  {change.operation === "role"
                    ? t(
                        `เปลี่ยนจาก ${roleName(change.account.roleKey)} เป็น ${roleName(change.roleKey)} ผู้ใช้จะต้องเข้าสู่ระบบใหม่`,
                        `Change from ${roleName(change.account.roleKey)} to ${roleName(change.roleKey)}. The user will need to sign in again.`,
                      )
                    : change.operation === "disable"
                      ? t(
                          "ผู้ใช้นี้จะออกจากระบบและไม่สามารถเข้าสู่ระบบได้จนกว่าจะเปิดบัญชีอีกครั้ง",
                          "The user will be signed out and unable to sign in until you re-enable the account.",
                        )
                      : change.operation === "enable"
                        ? t(
                            "ผู้ใช้นี้จะเข้าสู่ระบบได้อีกครั้ง",
                            "The user will be able to sign in again.",
                          )
                        : t(
                            "ผู้ใช้นี้จะออกจากระบบและต้องใช้รหัสผ่านใหม่เมื่อเข้าสู่ระบบครั้งถัดไป",
                            "The user will be signed out and will need the new password to sign in again.",
                          )}
                </DialogDescription>
                <form onSubmit={saveChange}>
                  {change.operation === "reset" && (
                    <>
                      <input
                        type="hidden"
                        autoComplete="username"
                        value={change.account.username}
                      />
                      <label>
                        {t("รหัสผ่านใหม่", "New password")}
                        <Input
                          type="password"
                          name="newPassword"
                          autoComplete="new-password"
                          required
                          maxLength={128}
                        />
                      </label>
                      <label>
                        {t("ยืนยันรหัสผ่านใหม่", "Confirm new password")}
                        <Input
                          type="password"
                          name="confirmation"
                          autoComplete="new-password"
                          required
                          maxLength={128}
                        />
                      </label>
                    </>
                  )}
                  {dialogError && (
                    <p role="alert" className="aa-message ddc-banner-error">
                      {dialogError}
                    </p>
                  )}
                  <DialogFooter>
                    <Button
                      type="button"
                      variant="outline"
                      disabled={pending}
                      onClick={() => setChange(undefined)}
                    >
                      {t("ยกเลิก", "Cancel")}
                    </Button>
                    <Button
                      type="submit"
                      variant={
                        change.operation === "disable"
                          ? "destructive"
                          : "default"
                      }
                      disabled={pending}
                    >
                      {pending ? t("กำลังบันทึก…", "Saving…") : dialogTitle}
                    </Button>
                  </DialogFooter>
                </form>
              </DialogContent>
            )}
          </Dialog>
        </section>
      )}
      {isAdmin && remoteWorkspaceEnabled && (
        <section className="aa-card">
          <h2 ref={auditHeading} tabIndex={-1}>
            <Database />
            {t(
              "สำรองข้อมูลและประวัติการแก้ไข",
              "Database backup and audit log",
            )}
          </h2>
          <p>
            {t(
              "รวมข้อมูลลูกค้า ออเดอร์ ประวัติการส่งมอบ และไฟล์แนบในฐานข้อมูลกลาง เก็บไฟล์นี้ในพื้นที่ที่จำกัดสิทธิ์เท่านั้น",
              "Includes CRM records, orders, shipment history and D1 attachments. Store this file in a restricted location.",
            )}
          </p>
          <div className="aa-actions">
            <Button
              type="button"
              variant="outline"
              disabled={exporting}
              onClick={() => void downloadSnapshot()}
            >
              <Download />
              {exporting
                ? t("กำลังสร้างไฟล์…", "Preparing file…")
                : t(
                    "ดาวน์โหลดข้อมูลพร้อมไฟล์แนบ (JSON)",
                    "Download database snapshot (JSON)",
                  )}
            </Button>
            <Button
              type="button"
              variant="outline"
              disabled={loadingLogs}
              onClick={() => void loadAuditLogs()}
            >
              <History />
              {loadingLogs
                ? t("กำลังโหลด…", "Loading…")
                : t("โหลดประวัติการแก้ไข (Audit Log)", "Load audit log")}
            </Button>
          </div>
          {feedback("backup")}
          {auditLogs !== null &&
            (auditLogs.length === 0 ? (
              <p>
                {t("ยังไม่มีประวัติการแก้ไขในระบบ", "No audit history found.")}
              </p>
            ) : (
              <div
                className="aa-scroll"
                role="region"
                tabIndex={0}
                aria-label={t("ประวัติการแก้ไขล่าสุด", "Recent audit log")}
              >
                <table>
                  <thead>
                    <tr>
                      {[
                        t("เวลา", "Time"),
                        t("ผู้ดำเนินการ", "User"),
                        t("บทบาท", "Role"),
                        t("การกระทำ", "Action"),
                        t("เป้าหมาย", "Target"),
                        "Rev",
                      ].map((label) => (
                        <th scope="col" key={label}>
                          {label}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {auditLogs.map((log) => (
                      <tr key={log.id}>
                        <td>{log.created_at}</td>
                        <td>{log.actor_username || log.actor_id || "—"}</td>
                        <td>
                          {log.actor_role ? roleName(log.actor_role) : "—"}
                        </td>
                        <td>{log.action}</td>
                        <td>{log.target || "—"}</td>
                        <td>{log.revision ?? "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ))}
        </section>
      )}
    </div>
  );
}

export const LanAccountsPage = () => (
  <Authenticated>
    <AccountSettings />
  </Authenticated>
);
