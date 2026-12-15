import type { DataProvider, Identifier, RaRecord } from "ra-core";
import { agriculture } from "../agriculture/data";
import {
  DEFAULT_ROLE_KEYS,
  defaultPermissionsFor,
} from "../domain/defaultPermissions";
import { saveWorkspaceChanges } from "../providers/workspaceTransaction";

export type FollowUp = RaRecord & {
  status?: string;
  sales_id?: Identifier | null;
  company_id?: Identifier | null;
  description?: string;
  due_date?: string | null;
};
export type Employee = RaRecord & {
  username?: string;
  first_name?: string;
  last_name?: string;
  role_key?: string;
  disabled?: boolean;
};

const roles = new Map<string, string | null>();
function rememberRole(key: string, role: unknown) {
  const value = typeof role === "string" ? role.trim() : "";
  roles.set(key, roles.has(key) ? null : value || null);
}
for (const row of agriculture.actions)
  rememberRole("AG27-A" + row.rank, row.owner_role);
for (const row of agriculture.customer_plan)
  rememberRole("AG27-C" + row.Priority_Rank, row.Owner);
for (const row of agriculture.gaps)
  rememberRole(String(row["Gap ID"]), row.Owner);

export function referenceRole(description?: string) {
  const key = description?.match(/^\[([^\]\r\n]+)\](?:\s|$)/)?.[1];
  return key ? (roles.get(key) ?? null) : null;
}

function active(row?: Employee): row is Employee {
  return Boolean(
    row &&
    Number.isSafeInteger(row.id) &&
    Number(row.id) > 1_000_000 &&
    row.disabled === false &&
    row.username?.trim(),
  );
}

export function staffLabel(row: Employee) {
  const name = [row.first_name, row.last_name].filter(Boolean).join(" ").trim();
  return name && name !== row.username
    ? name + " · " + row.username
    : row.username || name;
}

export function canOwnFollowUp(row?: Employee, manageAll = false) {
  if (
    !active(row) ||
    !row.role_key ||
    !DEFAULT_ROLE_KEYS.includes(row.role_key)
  )
    return false;
  const grants = defaultPermissionsFor(row.role_key);
  return ["read", "update"].every((action) =>
    grants.some(
      (grant) =>
        grant.resource === "activities" &&
        grant.action === action &&
        (grant.scope === "all" || (!manageAll && grant.scope === "own")),
    ),
  );
}

export function unassignedFollowUps(items: FollowUp[], directory: Employee[]) {
  const owners = new Set(directory.filter(active).map((row) => String(row.id)));
  return items.filter(
    (item) =>
      (item.status === "open" || item.status === "in_progress") &&
      (item.sales_id == null || !owners.has(String(item.sales_id))),
  );
}

export class FollowUpChanged extends Error {}

// Confirm against the current workspace before committing a single owner change.
// The remote provider checks the collection revision again when writing.
export async function assignFollowUp(
  provider: DataProvider | null,
  actorId: Identifier,
  selected: FollowUp,
  owner: Employee,
) {
  if (
    !provider ||
    typeof provider.refreshWorkspace !== "function" ||
    (await provider.refreshWorkspace(false, true)) !== "current"
  )
    throw new FollowUpChanged();
  return saveWorkspaceChanges(
    provider,
    async (tx) => {
      const { data: task } = await tx.getOne<FollowUp>("action_items", {
        id: selected.id,
      });
      const { data: staff } = await tx.getList<Employee>("sales", {
        filter: {},
        sort: { field: "id", order: "ASC" },
        pagination: { page: 1, perPage: Number.MAX_SAFE_INTEGER },
      });
      const actor = staff.find((row) => String(row.id) === String(actorId));
      const target = staff.find((row) => row.id === owner.id);
      if (
        !canOwnFollowUp(actor, true) ||
        !target ||
        !canOwnFollowUp(target) ||
        target.username !== owner.username ||
        staffLabel(target) !== staffLabel(owner) ||
        !unassignedFollowUps([task], staff).length ||
        (
          [
            "id",
            "status",
            "sales_id",
            "company_id",
            "description",
            "due_date",
          ] as const
        ).some((field) => task[field] !== selected[field])
      ) {
        throw new FollowUpChanged();
      }
      const { data } = await tx.update<FollowUp>("action_items", {
        id: task.id,
        previousData: task,
        data: { sales_id: target.id },
      });
      if (data.id !== task.id || data.sales_id !== target.id)
        throw new FollowUpChanged();
    },
    true,
  );
}
