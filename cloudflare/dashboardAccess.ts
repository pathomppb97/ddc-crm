export type DashboardAccount = {
  id: number;
  username: string;
  role_key: string;
};
type Scope = "all" | "own";
export type DashboardGrants = Map<string, Scope>;

export async function loadDashboardReadGrants(
  db: D1Database,
  account: DashboardAccount,
): Promise<DashboardGrants> {
  if (account.role_key === "super_admin") return new Map([["*", "all"]]);
  const { results } = await db
    .prepare(
      `SELECT json_extract(p.value,'$.resource') AS resource, json_extract(p.value,'$.scope') AS scope
     FROM crm_collections c, json_each(c.body) p WHERE c.name='role_permissions'
       AND json_extract(p.value,'$.role_key')=? AND json_extract(p.value,'$.action')='read'`,
    )
    .bind(account.role_key)
    .all<{ resource: string; scope: Scope }>();
  const grants: DashboardGrants = new Map();
  for (const { resource, scope } of results) {
    if (
      resource !== "*" &&
      (scope === "all" || (scope === "own" && !grants.has(resource)))
    )
      grants.set(resource, scope);
  }
  return grants;
}

export function dashboardScope(grants: DashboardGrants, resource: string) {
  return grants.get("*") ?? grants.get(resource);
}

export async function restrictedDashboardResources(
  db: D1Database,
  account: DashboardAccount,
): Promise<Set<string>> {
  if (account.role_key === "super_admin") return new Set();
  const { results } = await db
    .prepare(
      `SELECT DISTINCT json_extract(p.value,'$.resource') AS resource FROM crm_collections c, json_each(c.body) p
     WHERE c.name='role_field_permissions' AND json_extract(p.value,'$.role_key')=?
       AND json_extract(p.value,'$.access_level') IN ('hidden','masked')`,
    )
    .bind(account.role_key)
    .all<{ resource: string }>();
  return new Set(results.map((row) => row.resource));
}
