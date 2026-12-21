import { AdminCenter } from "../../desktop/AdminCenter";
import { remoteWorkspaceEnabled } from "../../providers/remoteWorkspace";
import { useDesktop } from "../../desktop/useDesktop";
import { useGetIdentity } from "ra-core";
import { Link } from "react-router";
import { ChevronRight, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { lanAccountsEnabled } from "@/ddc/providers/lanAuth";
import { useLabel } from "../../ui/labels";
import { isSuperAdmin } from "../../layout/navAccess";
import { settingsSections } from "./settingsLinks";

/** `#/settings`: super_admin hub for users, permissions, master data, D365. */
export function SettingsHub() {
  const label = useLabel();
  const desktop = useDesktop();
  const { identity, isPending } = useGetIdentity();
  if (isPending) return null;
  if (!isSuperAdmin(identity?.roleKey))
    return (
      <div
        role="status"
        className="mx-auto mt-10 flex max-w-md flex-col items-center gap-3 text-center"
      >
        <ShieldAlert aria-hidden="true" className="size-8 text-amber-600" />
        <p className="font-medium">
          {label({ th: "ไม่มีสิทธิ์เข้าหน้านี้", en: "No access" })}
        </p>
        <p className="text-sm text-muted-foreground">
          {label({
            th: "หน้าตั้งค่าระบบใช้ได้เฉพาะผู้ดูแลระบบสูงสุด",
            en: "System settings are for the super admin only.",
          })}
        </p>
        <Button className="min-h-11" render={<Link to="/" />}>
          {label({ th: "กลับหน้าแรก", en: "Back to home" })}
        </Button>
      </div>
    );
  return (
    <div className="flex flex-col gap-6 py-4">
      {desktop && remoteWorkspaceEnabled && identity && (
        <AdminCenter actor={identity.id} />
      )}
      <h1 className="text-xl font-semibold">
        {label({ th: "ตั้งค่าระบบ", en: "System settings" })}
      </h1>
      {settingsSections({ lanAccounts: lanAccountsEnabled }).map((section) => (
        <section
          id={"settings-" + section.key}
          tabIndex={-1}
          key={section.key}
          className="flex flex-col gap-2"
        >
          <h2 className="text-sm font-semibold text-muted-foreground">
            {label(section.title)}
          </h2>
          <ul className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
            {section.links.map((link) => (
              <li key={link.to}>
                <Button
                  variant="outline"
                  className="h-auto min-h-11 w-full justify-between gap-3 px-4 py-3 text-left whitespace-normal"
                  render={<Link to={link.to} />}
                >
                  <span className="flex flex-col gap-0.5">
                    <span className="font-medium">{label(link.label)}</span>
                    <span className="text-xs font-normal text-muted-foreground">
                      {label(link.hint)}
                    </span>
                  </span>
                  <ChevronRight aria-hidden="true" />
                </Button>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

SettingsHub.path = "/settings";
