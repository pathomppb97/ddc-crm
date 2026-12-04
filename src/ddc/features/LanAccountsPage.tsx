import { useState, type FormEvent } from "react";
import { useQuery } from "@tanstack/react-query";
import { Authenticated } from "ra-core";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DEFAULT_ROLE_KEYS } from "@/ddc/domain/defaultPermissions";
import { DDC_DEPARTMENT_CHOICES } from "@/components/atomic-crm/sales/SalesInputs";
import { lanAccountRequest, type LanAccount } from "@/ddc/providers/lanAuth";
import { remoteWorkspaceEnabled } from "@/ddc/providers/remoteWorkspace";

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
const fieldClass = "grid gap-1.5 text-xs font-medium text-muted-foreground";
const selectClass = "ddc-select w-auto min-w-40";

function AccountSettings() {
  const session = useQuery({
    queryKey: ["lan-account-session"],
    queryFn: () => lanAccountRequest<LanAccount>("session"),
    staleTime: 0,
  });
  const isAdmin = session.data?.roleKey === "super_admin";
  const accounts = useQuery({
    queryKey: ["lan-accounts"],
    queryFn: () => lanAccountRequest<LanAccount[]>("users"),
    enabled: isAdmin,
  });
  const profile = useQuery({
    queryKey: ["lan-account-profile"],
    queryFn: () => lanAccountRequest<UserProfile>("profile"),
    enabled: Boolean(session.data),
  });
  const [pending, setPending] = useState(false);
  const [result, setResult] = useState<{ error: boolean; text: string }>();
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
        throw new Error(body.error || `ส่งออกไม่สำเร็จ (${response.status})`);
      }
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      const today = new Date().toISOString().slice(0, 10);
      link.href = url;
      link.download = `ddc-crm-snapshot-${today}.json`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      setResult({ error: false, text: "ดาวน์โหลด Snapshot ฐานข้อมูลแล้ว" });
    } catch (error) {
      setResult({
        error: true,
        text: error instanceof Error ? error.message : "ดาวน์โหลดไม่สำเร็จ",
      });
    } finally {
      setExporting(false);
    }
  }

  async function loadAuditLogs() {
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
          body.error || `โหลดประวัติไม่สำเร็จ (${response.status})`,
        );
      }
      setAuditLogs(body.logs ?? []);
    } catch (error) {
      setResult({
        error: true,
        text: error instanceof Error ? error.message : "โหลดประวัติไม่สำเร็จ",
      });
    } finally {
      setLoadingLogs(false);
    }
  }

  async function mutate(action: string, data: object, message: string) {
    if (pending) return false;
    setPending(true);
    setResult(undefined);
    try {
      await lanAccountRequest(action, data);
      if (isAdmin && action !== "password") await accounts.refetch();
      setResult({ error: false, text: message });
      return true;
    } catch (error) {
      setResult({
        error: true,
        text: error instanceof Error ? error.message : "ดำเนินการไม่สำเร็จ",
      });
      return false;
    } finally {
      setPending(false);
    }
  }

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    const ok = await mutate(
      "profile",
      {
        first_name: String(values.get("first_name") ?? "").trim(),
        last_name: String(values.get("last_name") ?? "").trim(),
        email: String(values.get("email") ?? "").trim(),
        phone: String(values.get("phone") ?? "").trim(),
        department: String(values.get("department") ?? "").trim(),
        position: String(values.get("position") ?? "").trim(),
      },
      "บันทึกข้อมูลส่วนตัวเรียบร้อยแล้ว",
    );
    if (ok) {
      await profile.refetch();
    }
  }

  async function changePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    const newPassword = values.get("newPassword");
    if (newPassword !== values.get("confirmation")) {
      setResult({ error: true, text: "รหัสผ่านใหม่และการยืนยันไม่ตรงกัน" });
      return;
    }
    if (
      await mutate(
        "password",
        { currentPassword: values.get("currentPassword"), newPassword },
        "เปลี่ยนรหัสผ่านแล้ว",
      )
    ) {
      form.reset();
    }
  }

  async function createAccount(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    const password = String(values.get("password") ?? "");
    if (!password) {
      setResult({
        error: true,
        text: "กรุณากำหนดรหัสผ่านเริ่มต้น",
      });
      return;
    }
    if (
      await mutate(
        "users",
        {
          username: values.get("username"),
          roleKey: values.get("roleKey"),
          password,
        },
        "สร้างบัญชีผู้ใช้งานแล้ว สามารถส่งชื่อผู้ใช้และรหัสผ่านให้พนักงานเข้าสู่ระบบได้ทันที",
      )
    ) {
      form.reset();
    }
  }

  return (
    <div className="mx-auto w-full max-w-4xl space-y-6 py-5 pb-20">
      <div className="space-y-1 border-b border-border pb-4">
        <h1>บัญชีผู้ใช้งานระบบ</h1>
        <p className="text-sm text-muted-foreground">
          เฉพาะผู้ดูแลระบบ (Admin)
          เท่านั้นที่สร้างและกำหนดรหัสผ่านให้ผู้ใช้งานได้
          ส่วนผู้ใช้งานสามารถเปลี่ยนรหัสผ่านของตนเองได้ด้านล่าง
        </p>
        {session.data && (
          <p className="pt-1 text-xs text-muted-foreground">
            กำลังใช้งานในชื่อ{" "}
            <strong className="font-semibold text-foreground">
              {session.data.username}
            </strong>
          </p>
        )}
      </div>
      {session.isError && (
        <p
          role="alert"
          className="ddc-banner-error rounded-lg px-4 py-3 text-sm"
        >
          ไม่สามารถโหลดข้อมูลบัญชี กรุณาเข้าสู่ระบบใหม่
        </p>
      )}
      {result && (
        <p
          role={result.error ? "alert" : "status"}
          className={`rounded-lg px-4 py-3 text-sm font-medium ${
            result.error ? "ddc-banner-error" : "ddc-banner-success"
          }`}
        >
          {result.text}
        </p>
      )}
      {profile.data && (
        <form
          key={`${profile.data.id}-${profile.data.first_name}-${profile.data.email}`}
          onSubmit={saveProfile}
          className="space-y-4 rounded-lg border border-border bg-card p-5 shadow-(--shadow-card)"
        >
          <div className="space-y-1">
            <h2 className="text-base font-semibold">ข้อมูลส่วนตัวของฉัน</h2>
            <p className="text-xs text-muted-foreground">
              ผู้ใช้งานสามารถแก้ไขชื่อ อีเมล และข้อมูลติดต่อของตนเองได้ตลอดเวลา
              (บทบาทปัจจุบัน:{" "}
              <strong className="font-medium text-foreground">
                {profile.data.role_key}
              </strong>
              )
            </p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className={fieldClass}>
              รหัสพนักงาน / ชื่อผู้ใช้
              <Input value={profile.data.username} readOnly disabled />
            </label>
            <div className="hidden sm:block" />
            <label className={fieldClass}>
              ชื่อ
              <Input
                name="first_name"
                placeholder="เช่น สมชาย"
                defaultValue={profile.data.first_name}
                maxLength={100}
              />
            </label>
            <label className={fieldClass}>
              นามสกุล
              <Input
                name="last_name"
                placeholder="เช่น ใจดี"
                defaultValue={profile.data.last_name}
                maxLength={100}
              />
            </label>
            <label className={fieldClass}>
              อีเมล
              <Input
                name="email"
                type="email"
                placeholder="name@ddc.co.th"
                defaultValue={profile.data.email}
                maxLength={160}
              />
            </label>
            <label className={fieldClass}>
              เบอร์โทรศัพท์
              <Input
                name="phone"
                defaultValue={profile.data.phone}
                maxLength={40}
              />
            </label>
            <label className={fieldClass}>
              แผนก
              <select
                className="ddc-select w-full"
                name="department"
                defaultValue={profile.data.department}
              >
                <option value="">-- เลือกแผนก --</option>
                {DDC_DEPARTMENT_CHOICES.map((dept) => (
                  <option key={dept.id} value={dept.id}>
                    {dept.name}
                  </option>
                ))}
              </select>
            </label>
            <label className={fieldClass}>
              ตำแหน่ง
              <Input
                name="position"
                defaultValue={profile.data.position}
                maxLength={100}
              />
            </label>
          </div>
          <Button disabled={pending} type="submit">
            บันทึกข้อมูลส่วนตัว
          </Button>
        </form>
      )}
      <form
        onSubmit={changePassword}
        className="max-w-md space-y-4 rounded-lg border border-border bg-card p-5 shadow-(--shadow-card)"
      >
        <h2 className="text-base font-semibold">เปลี่ยนรหัสผ่าน</h2>
        <label className={fieldClass}>
          รหัสผ่านปัจจุบัน
          <Input
            name="currentPassword"
            type="password"
            autoComplete="current-password"
            required
            maxLength={128}
          />
        </label>
        <label className={fieldClass}>
          รหัสผ่านใหม่
          <Input
            name="newPassword"
            type="password"
            autoComplete="new-password"
            required
            maxLength={128}
          />
        </label>
        <label className={fieldClass}>
          ยืนยันรหัสผ่านใหม่
          <Input
            name="confirmation"
            type="password"
            autoComplete="new-password"
            required
            maxLength={128}
          />
        </label>
        <Button disabled={pending} type="submit">
          บันทึกรหัสผ่าน
        </Button>
      </form>
      {isAdmin && (
        <section className="space-y-4">
          <h2 className="text-base font-semibold">จัดการผู้ใช้ในองค์กร</h2>
          <form
            onSubmit={createAccount}
            className="flex flex-wrap items-end gap-3 rounded-lg border border-border bg-card p-5 shadow-(--shadow-card)"
          >
            <label className={fieldClass}>
              รหัสพนักงาน / ชื่อผู้ใช้
              <Input
                name="username"
                autoComplete="off"
                minLength={3}
                maxLength={32}
                required
              />
            </label>
            <label className={fieldClass}>
              รหัสผ่านเริ่มต้น
              <Input
                name="password"
                type="password"
                autoComplete="new-password"
                maxLength={128}
                required
              />
            </label>
            <label className={fieldClass}>
              ระดับสิทธิ์
              <select
                className={selectClass}
                name="roleKey"
                defaultValue="read_only"
              >
                {roles.map((role) => (
                  <option key={role}>{role}</option>
                ))}
              </select>
            </label>
            <Button disabled={pending} type="submit">
              สร้างบัญชี
            </Button>
          </form>
          {accounts.isError && <p role="alert">โหลดรายการผู้ใช้ไม่สำเร็จ</p>}
          <ul className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-card shadow-(--shadow-card)">
            {accounts.data?.map((account) => (
              <li
                key={account.id}
                className="flex flex-wrap items-center gap-3 p-3"
              >
                <span className="mr-auto font-medium">
                  {account.username}
                  {account.disabled ? " (ปิดใช้งาน)" : ""}
                </span>
                {account.roleKey === "super_admin" ? (
                  <span>Super Admin</span>
                ) : (
                  <>
                    <select
                      className={selectClass}
                      aria-label={`ระดับสิทธิ์ ${account.username}`}
                      disabled={pending}
                      value={account.roleKey}
                      onChange={(event) =>
                        void mutate(
                          "manage",
                          {
                            id: account.id,
                            operation: "role",
                            roleKey: event.target.value,
                          },
                          "เปลี่ยนสิทธิ์แล้ว",
                        )
                      }
                    >
                      {roles.map((role) => (
                        <option key={role}>{role}</option>
                      ))}
                    </select>
                    <Button
                      variant="outline"
                      disabled={pending}
                      onClick={() => {
                        const newPassword = window.prompt(
                          `กำหนดรหัสผ่านใหม่สำหรับ ${account.username}`,
                        );
                        if (newPassword === null) return;
                        if (
                          newPassword.length < 1 ||
                          newPassword.length > 128
                        ) {
                          setResult({
                            error: true,
                            text: "กรุณากรอกรหัสผ่านใหม่ (ไม่เกิน 128 ตัวอักษร)",
                          });
                          return;
                        }
                        void mutate(
                          "manage",
                          {
                            id: account.id,
                            operation: "reset",
                            newPassword,
                          },
                          "ตั้งรหัสผ่านใหม่แล้ว (ระบบได้ยกเลิกเซสชันเดิมของผู้ใช้อัตโนมัติ)",
                        );
                      }}
                    >
                      รีเซ็ตรหัสผ่าน
                    </Button>
                    <Button
                      variant="outline"
                      disabled={pending}
                      onClick={() =>
                        void mutate(
                          "manage",
                          {
                            id: account.id,
                            operation: account.disabled ? "enable" : "disable",
                          },
                          "อัปเดตสถานะบัญชีแล้ว",
                        )
                      }
                    >
                      {account.disabled ? "เปิดบัญชี" : "ปิดบัญชี"}
                    </Button>
                  </>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
      {isAdmin && remoteWorkspaceEnabled && (
        <section className="rounded-lg border bg-card p-5 space-y-4">
          <div className="space-y-1">
            <h2 className="text-base font-medium">
              สำรองข้อมูลและประวัติการแก้ไข (Database Backup &amp; Audit Log)
            </h2>
            <p className="text-xs text-muted-foreground">
              ส่งออกข้อมูลทั้งหมดในฐานข้อมูล D1 เป็นไฟล์ JSON
              และตรวจสอบประวัติการเปลี่ยนแปลงล่าสุด
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={exporting}
              onClick={() => void downloadSnapshot()}
            >
              {exporting
                ? "กำลังสร้าง Snapshot..."
                : "ดาวน์โหลด Snapshot ฐานข้อมูล (JSON)"}
            </Button>
            <Button
              type="button"
              variant="outline"
              disabled={loadingLogs}
              onClick={() => void loadAuditLogs()}
            >
              {loadingLogs ? "กำลังโหลด..." : "โหลดประวัติการแก้ไข (Audit Log)"}
            </Button>
          </div>
          {auditLogs !== null && (
            <div className="overflow-x-auto rounded-md border">
              {auditLogs.length === 0 ? (
                <p className="p-3 text-xs text-muted-foreground">
                  ยังไม่มีประวัติการแก้ไขในระบบ
                </p>
              ) : (
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b bg-muted/40 text-muted-foreground">
                      <th className="px-3 py-2 font-medium">เวลา</th>
                      <th className="px-3 py-2 font-medium">ผู้ดำเนินการ</th>
                      <th className="px-3 py-2 font-medium">บทบาท</th>
                      <th className="px-3 py-2 font-medium">การกระทำ</th>
                      <th className="px-3 py-2 font-medium">เป้าหมาย</th>
                      <th className="px-3 py-2 font-medium text-right">Rev</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {auditLogs.map((log) => (
                      <tr key={log.id}>
                        <td className="num whitespace-nowrap px-3 py-2 text-muted-foreground">
                          {log.created_at}
                        </td>
                        <td className="px-3 py-2 font-medium">
                          {log.actor_username || log.actor_id || "-"}
                        </td>
                        <td className="px-3 py-2 text-muted-foreground">
                          {log.actor_role || "-"}
                        </td>
                        <td className="px-3 py-2">{log.action}</td>
                        <td className="max-w-xs truncate px-3 py-2 text-muted-foreground">
                          {log.target || "-"}
                        </td>
                        <td className="num whitespace-nowrap px-3 py-2 text-right text-muted-foreground">
                          {log.revision ?? "-"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          )}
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
