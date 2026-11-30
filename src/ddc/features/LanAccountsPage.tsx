import { useState, type FormEvent } from "react";
import { useQuery } from "@tanstack/react-query";
import { Authenticated } from "ra-core";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DEFAULT_ROLE_KEYS } from "@/ddc/domain/defaultPermissions";
import { lanAccountRequest, type LanAccount } from "@/ddc/providers/lanAuth";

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
  const [pending, setPending] = useState(false);
  const [result, setResult] = useState<{ error: boolean; text: string }>();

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
    </div>
  );
}

export const LanAccountsPage = () => (
  <Authenticated>
    <AccountSettings />
  </Authenticated>
);
