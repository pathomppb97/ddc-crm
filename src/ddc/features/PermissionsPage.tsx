import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, useSearchParams } from "react-router";
import {
  DEFAULT_ROLE_KEYS,
  defaultPermissionsFor,
} from "../domain/defaultPermissions";
import { lanAccountRequest, type LanAccount } from "../providers/lanAuth";
import { remoteWorkspaceEnabled } from "../providers/remoteWorkspace";
import { isResourceEnabled } from "../featureFlags";
import {
  useCreate,
  useDelete,
  useGetList,
  useNotify,
  useRefresh,
  useTranslate,
  useUpdate,
} from "ra-core";
import { RefreshCw, Search, UsersRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import "./account-access.css";
import { useDdcLocale, useLocalizedName } from "../ui/labels";
import {
  usePageDesign,
  designRows,
  canvasTarget,
  columnSize,
} from "../pages/pageDesign";

const ACTIONS = [
  "read",
  "create",
  "update",
  "delete",
  "approve",
  "export",
  "import",
] as const;
type Cell = "none" | "all" | "own";

const resourceKeys = Array.from(
  new Set(defaultPermissionsFor("super_admin").map((item) => item.resource)),
);

function RemotePermissions() {
  const isThai = useDdcLocale() === "th";
  const session = useQuery({
    queryKey: ["lan-account-session"],
    queryFn: () => lanAccountRequest<LanAccount>("session"),
    staleTime: 0,
    refetchOnMount: "always",
    retry: false,
  });
  if (session.isError)
    return (
      <p role="alert">
        {isThai ? "ตรวจสอบบัญชีไม่สำเร็จ" : "Could not verify your account."}{" "}
        <Button variant="outline" onClick={() => void session.refetch()}>
          {isThai ? "ลองใหม่" : "Retry"}
        </Button>
      </p>
    );
  if (!session.isFetchedAfterMount || session.isPending)
    return (
      <p role="status">{isThai ? "กำลังตรวจสอบบัญชี…" : "Checking account…"}</p>
    );
  if (session.data.roleKey !== "super_admin")
    return (
      <div className="aa-page">
        <p role="alert">
          {isThai
            ? "เฉพาะผู้ดูแลระบบสูงสุดเท่านั้นที่ดูตารางสิทธิ์ได้"
            : "Only the Super Admin can access this table."}
        </p>
        <Link className="text-primary underline" to="/lan-account">
          {isThai ? "ดูบัญชีของฉัน" : "View my account"}
        </Link>
      </div>
    );
  return <PermissionMatrix adminId={session.data.id} />;
}

export const PermissionsPage = () =>
  remoteWorkspaceEnabled ? <RemotePermissions /> : <PermissionMatrix />;

function PermissionMatrix({ adminId }: { adminId?: number }) {
  const remote = adminId !== undefined;
  const [params] = useSearchParams();
  const translate = useTranslate();
  const isThai = useDdcLocale() === "th";
  const t = (th: string, en: string) => (isThai ? th : en);
  const [search, setSearch] = useState("");
  const [saving, setSaving] = useState(false);
  const design = usePageDesign("permissions");
  const columns = designRows(
    ACTIONS.map((id) => ({ id, label: id, visible: true })),
    design.table,
  )
    .filter((row) => row.visible)
    .map((row) => row.id as (typeof ACTIONS)[number]);
  const notify = useNotify();
  const refresh = useRefresh();
  const localizedName = useLocalizedName();
  const [create] = useCreate();
  const [update] = useUpdate();
  const [remove] = useDelete();
  const {
    data: roleLabels = [],
    isPending: loadingRoles,
    isError: roleError,
  } = useGetList("ddc_roles", {
    pagination: { page: 1, perPage: 100 },
    sort: { field: "sort_order", order: "ASC" },
  });
  const {
    data: resourceLabels = [],
    isPending: loadingResources,
    isError: resourceError,
  } = useGetList("permission_resources", {
    pagination: { page: 1, perPage: 100 },
    sort: { field: "sort_order", order: "ASC" },
  });
  // The Worker uses the compiled grants. Workspace rows only provide translated labels.
  const roles = remote
    ? DEFAULT_ROLE_KEYS.map((key) => {
        const label = roleLabels.find((entry) => entry.key === key);
        return { key, name: label?.name ?? key, name_en: label?.name_en };
      })
    : roleLabels;
  const resources = remote
    ? resourceKeys.map((key) => {
        const label = resourceLabels.find((entry) => entry.key === key);
        return { key, name: label?.name ?? key, name_en: label?.name_en };
      })
    : resourceLabels;
  const [roleKey, setRoleKey] = useState(() => {
    const requested = params.get("role") ?? "";
    return remote && DEFAULT_ROLE_KEYS.includes(requested) ? requested : "";
  });
  const selectedRole = roleKey || (roles[0]?.key as string) || "";
  const {
    data: permissions = [],
    isPending: loadingPermissions,
    isFetching: fetching,
    isError: permissionError,
  } = useGetList(
    "role_permissions",
    {
      filter: { role_key: selectedRole },
      pagination: { page: 1, perPage: 1000 },
      sort: { field: "id", order: "ASC" },
    },
    { enabled: !remote && Boolean(selectedRole) },
  );
  const {
    data: users = [],
    isPending: loadingUsers,
    isError: userError,
  } = useGetList(
    "sales",
    {
      pagination: { page: 1, perPage: 500 },
      sort: { field: "first_name", order: "ASC" },
    },
    { enabled: !remote },
  );
  const accounts = useQuery({
    queryKey: ["lan-accounts", adminId],
    queryFn: () => lanAccountRequest<LanAccount[]>("users"),
    enabled: remote,
    staleTime: 0,
    retry: false,
  });
  const assigned = accounts.data?.filter(
    (account) => account.roleKey === selectedRole,
  );
  const active = assigned?.filter((account) => !account.disabled).length;
  const grants = useMemo(
    () =>
      new Map(
        defaultPermissionsFor(selectedRole).map((grant) => [
          `${grant.resource}:${grant.action}`,
          grant.scope,
        ]),
      ),
    [selectedRole],
  );

  const cellOf = useMemo(() => {
    const map = new Map(
      permissions.map((p) => [`${p.resource}:${p.action}`, p]),
    );
    return (resource: string, action: string) =>
      map.get(`${resource}:${action}`);
  }, [permissions]);

  const change = (resource: string, action: string, next: Cell) => {
    const current = cellOf(resource, action);
    if (remote || locked || next === (current?.scope ?? "none")) return;
    setSaving(true);
    const options = {
      onSuccess: () => {
        setSaving(false);
        refresh();
      },
      onError: (error: unknown) => {
        setSaving(false);
        notify(String(error), { type: "error" });
      },
    };
    if (next === "none") {
      if (current)
        remove(
          "role_permissions",
          { id: current.id, previousData: current },
          options,
        );
    } else if (current) {
      update(
        "role_permissions",
        { id: current.id, data: { scope: next }, previousData: current },
        options,
      );
    } else {
      create(
        "role_permissions",
        { data: { role_key: selectedRole, resource, action, scope: next } },
        options,
      );
    }
  };

  const displayed = resources.filter((resource) => {
    if (!isResourceEnabled(String(resource.key))) return false;
    const text = [resource.key, resource.name, resource.name_en]
      .join(" ")
      .toLowerCase();
    return text.includes(search.trim().toLowerCase());
  });
  const loading =
    loadingRoles ||
    loadingResources ||
    (!remote && !!selectedRole && loadingPermissions);
  const failed =
    roleError ||
    resourceError ||
    (!remote && !!selectedRole && permissionError);
  const locked = saving || (!remote && fetching) || loading || failed;
  const title = translate("ddc.permissions.title");
  return (
    <div className="aa-page">
      <header className="aa-heading">
        <h1>{title}</h1>
        {remote && (
          <Button
            nativeButton={false}
            render={
              <Link
                to={`/lan-account?manage=1${selectedRole === "super_admin" ? "" : "&role=" + encodeURIComponent(selectedRole)}`}
              />
            }
          >
            <UsersRound aria-hidden="true" />
            {t("เปลี่ยนบทบาทพนักงาน", "Change employee roles")}
          </Button>
        )}
      </header>
      <section className="aa-card">
        <div className="aa-tools aa-roles">
          <label>
            {translate("ddc.permissions.role")}
            <select
              value={selectedRole}
              disabled={loadingRoles || saving || !roles.length}
              onChange={(e) => setRoleKey(e.target.value)}
              aria-label={translate("ddc.permissions.role")}
            >
              {roles.map((role) => (
                <option key={role.key} value={role.key}>
                  {localizedName(role) || role.key}
                </option>
              ))}
            </select>
          </label>
          {remote && (
            <div className="aa-note" role="status">
              {accounts.isError ? (
                <>
                  {t(
                    "โหลดจำนวนบัญชีไม่สำเร็จ",
                    "Could not load account counts.",
                  )}{" "}
                  <Button
                    variant="outline"
                    onClick={() => void accounts.refetch()}
                  >
                    <RefreshCw />
                    {t("ลองใหม่", "Retry")}
                  </Button>
                </>
              ) : !accounts.data || !assigned || active === undefined ? (
                t("กำลังนับบัญชี…", "Loading account counts…")
              ) : (
                <>
                  <p>
                    {t(
                      `ใช้งาน ${active} บัญชี · ปิดใช้งาน ${assigned.length - active} บัญชี`,
                      `${active} active · ${assigned.length - active} disabled`,
                    )}
                  </p>
                  <p>
                    {t(
                      `ทั้งระบบ ${accounts.data.length} บัญชี · ${roles.length} บทบาท`,
                      `${accounts.data.length} accounts · ${roles.length} roles in total`,
                    )}
                  </p>
                </>
              )}
            </div>
          )}
          {!remote && selectedRole && !userError && !loadingUsers && (
            <span className="aa-note">
              {translate("ddc.permissions.users_with_role", {
                count: users.filter((u) => u.role_key === selectedRole).length,
              })}
            </span>
          )}
          <div className="aa-search">
            <Search aria-hidden="true" />
            <Input
              type="search"
              aria-label={t("ค้นหาประเภทข้อมูล", "Search resources")}
              placeholder={t("ค้นหาประเภทข้อมูล", "Search resources")}
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>
        </div>
        <div className="aa-matrix-foot">
          <p className="aa-note">
            {remote
              ? t(
                  "ตารางนี้ใช้ดูสิทธิ์ตามบทบาทเท่านั้น “ของตนเอง” หมายถึงข้อมูลที่ผู้ใช้รับผิดชอบ",
                  "This table shows role permissions. “Own” covers records assigned to the user.",
                )
              : t(
                  "เลือกสิทธิ์เพื่อบันทึกทีละช่อง ตัวเลือก “ของตนเอง” ใช้กับข้อมูลที่ผู้ใช้รับผิดชอบ",
                  "Each selection saves one permission. “Own” covers records assigned to the user.",
                )}
          </p>
          <span className="aa-note" role="status">
            {saving
              ? t("กำลังบันทึก…", "Saving…")
              : !failed && !loading && selectedRole
                ? t(
                    `${displayed.length} ประเภทข้อมูล`,
                    `${displayed.length} resources`,
                  )
                : null}
          </span>
        </div>
        {remote && selectedRole !== "super_admin" && (
          <p className="aa-note">
            {t(
              "การจัดการบัญชีพนักงาน การสำรองข้อมูล และการดูประวัติระบบ จำกัดเฉพาะผู้ดูแลระบบสูงสุด",
              "Only the Super Admin can manage employee accounts, download workspace backups or access the system audit log.",
            )}
          </p>
        )}
        {failed ? (
          <p role="alert" className="aa-message ddc-banner-error">
            {t("โหลดข้อมูลสิทธิ์ไม่สำเร็จ", "Could not load permissions.")}{" "}
            <Button type="button" variant="outline" onClick={refresh}>
              <RefreshCw />
              {t("ลองใหม่", "Retry")}
            </Button>
          </p>
        ) : loading ? (
          <p role="status">{t("กำลังโหลดสิทธิ์…", "Loading permissions…")}</p>
        ) : !selectedRole ? (
          <p>{t("ไม่พบบทบาท", "No roles found.")}</p>
        ) : !displayed.length ? (
          <p>{t("ไม่พบข้อมูลที่ตรงกัน", "No matching resources.")}</p>
        ) : (
          <div
            className="aa-scroll aa-matrix"
            role="region"
            aria-label={title}
            aria-busy={locked}
            tabIndex={0}
          >
            <table>
              <thead>
                <tr style={{ height: design.headerHeight }}>
                  <th scope="col">{translate("ddc.permissions.resource")}</th>
                  {columns.map((action) => (
                    <th
                      key={action}
                      scope="col"
                      {...canvasTarget("permissions", "table", action)}
                      style={columnSize(
                        design.table?.find((row) => row.id === action)?.width,
                      )}
                    >
                      {design.table?.find(
                        (row) => row.id === action && row.label !== action,
                      )?.label || translate(`ddc.permissions.action.${action}`)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {displayed.map((resource) => (
                  <tr key={resource.key}>
                    <th scope="row">
                      {localizedName(resource) || resource.key}
                    </th>
                    {columns.map((action) => {
                      if (remote) {
                        const scope =
                          grants.get(`${resource.key}:${action}`) ?? "none";
                        return (
                          <td key={action}>
                            <span
                              data-scope={scope}
                              className="inline-block rounded-md px-2 py-1 text-sm text-muted-foreground"
                            >
                              {scope === "all"
                                ? translate("ddc.permissions.scope.all")
                                : scope === "own"
                                  ? t("ของตนเอง", "Own")
                                  : t("ไม่มีสิทธิ์", "None")}
                            </span>
                          </td>
                        );
                      }
                      const current = cellOf(resource.key, action);
                      const value: Cell = current
                        ? (current.scope as Cell)
                        : "none";
                      return (
                        <td key={action}>
                          <select
                            value={value}
                            data-scope={value}
                            disabled={locked}
                            onChange={(event) =>
                              change(
                                resource.key,
                                action,
                                event.target.value as Cell,
                              )
                            }
                            aria-label={`${localizedName(resource)} ${translate(`ddc.permissions.action.${action}`)}`}
                          >
                            <option value="none">
                              {t("ไม่ให้สิทธิ์", "None")}
                            </option>
                            <option value="all">
                              {translate("ddc.permissions.scope.all")}
                            </option>
                            <option value="own">{t("ของตนเอง", "Own")}</option>
                          </select>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

PermissionsPage.path = "/permissions";
