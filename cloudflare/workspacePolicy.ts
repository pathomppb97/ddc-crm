import { validQualification } from "../src/ddc/domain/salesPaths.ts";
import { validDecision, validReview } from "../src/ddc/domain/followUp.ts";
import {
  allowedManualTransitions,
  assertCanDecide,
  isEditable,
  lineTotal,
  requiredApprovals,
  statusAfterDecision,
  type ApprovalRule,
  type QuotationStatus,
} from "../src/ddc/domain/quotationWorkflow.ts";
import { defaultPermissionsFor } from "../src/ddc/domain/defaultPermissions.ts";
import {
  canAccessResource,
  type PermissionSubject,
} from "../src/ddc/domain/permissions.ts";

type Row = Record<string, unknown>;
type Actor = { id: number; role_key: string };
type Account = Actor & { username: string; disabled: number };
export type Change = {
  table_name: string;
  record_id: string;
  action: "INSERT" | "DELETE" | "UPDATE";
  changed_fields: string[];
};
export const subjectFor = (
  actor: Actor,
): PermissionSubject & { roleKey: string } => ({
  roleKey: actor.role_key,
  salesId: 1_000_000 + actor.id,
  administrator: actor.role_key === "super_admin",
  permissions: defaultPermissionsFor(actor.role_key),
});

const aliases: Record<string, string> = {
  tags: "contacts",
  document_references: "products",
};
const managed = new Set([
  "sales",
  "role_permissions",
  "audit_log",
  "permission_resources",
  "ddc_roles",
]);
const shared = new Set([
  "sales",
  "configuration",
  "option_categories",
  "notifications",
  "approval_rules",
]);
export function mayRead(subject: PermissionSubject, name: string) {
  if (name === "role_permissions") return false;
  if (shared.has(name)) return true;
  if (name === "app_settings" || name === "ddc_roles")
    return subject.administrator;
  return canAccessResource(subject, {
    resource: aliases[name] ?? name,
    action: "read",
  });
}

export function employeeDirectory(
  accounts: Account[],
  rows: Row[],
  subject: PermissionSubject,
) {
  const profiles = new Map(rows.map((row) => [Number(row.id), row]));
  return accounts.map((account) => {
    const id = 1_000_000 + account.id;
    const profile = profiles.get(id);
    const canSeeDetails =
      subject.administrator ||
      subject.salesId === id ||
      canAccessResource(subject, { resource: "users", action: "read" });
    return {
      id,
      user_id: String(id),
      username: account.username,
      first_name: profile?.first_name || account.username,
      last_name: profile?.last_name || "",
      role_key: account.role_key,
      administrator: account.role_key === "super_admin",
      disabled: Boolean(account.disabled),
      ...(canSeeDetails
        ? {
            email: profile?.email || "",
            phone: profile?.phone || "",
            department: profile?.department || "",
            position: profile?.position || "",
          }
        : {}),
    };
  });
}
export function visibleRows(
  subject: PermissionSubject,
  name: string,
  rows: Row[],
) {
  if (!mayRead(subject, name)) return [];
  return name === "notifications"
    ? rows.filter(
        (r) => String(r.recipient_sales_id) === String(subject.salesId),
      )
    : rows;
}
function index(rows: Row[]) {
  const records = new Map<string, Row>();
  for (const row of rows) {
    if (
      !row ||
      Array.isArray(row) ||
      !(
        (typeof row.id === "string" && row.id.length > 0) ||
        (typeof row.id === "number" && Number.isSafeInteger(row.id))
      )
    )
      return null;
    const id = String(row.id);
    if (records.has(id)) return null;
    records.set(id, row);
  }
  return records;
}
function differences(a: Row, b: Row) {
  return Array.from(new Set([...Object.keys(a), ...Object.keys(b)])).filter(
    (key) => JSON.stringify(a[key]) !== JSON.stringify(b[key]),
  );
}

// A client posts complete collections. Authorize the actual changed rows on
// both sides of each edit, never ownership supplied by the new row alone.
export function evaluatePatch(
  subject: ReturnType<typeof subjectFor>,
  name: string,
  stored: Row[],
  incoming: Row[],
  parents: Map<string, Row[]>,
  oldParents: Map<string, Row[]>,
) {
  if (managed.has(name) || !mayRead(subject, name)) return null;
  const prior = visibleRows(subject, name, stored);
  const before = index(prior),
    after = index(incoming);
  if (!before || !after) return null;
  const changes: Change[] = [];
  const can = (action: string, row: Row, tables: Map<string, Row[]>) => {
    if (subject.administrator) return true;
    const table = aliases[name] ?? name;
    const parentKeys: Record<string, [string, string]> = {
      activity_participants: ["activities", "activity_id"],
      activity_photos: ["activities", "activity_id"],
      activity_products: ["activities", "activity_id"],
      rfq_items: ["rfqs", "rfq_id"],
      quotation_items: ["quotations", "quotation_id"],
      quotation_approvals: ["quotations", "quotation_id"],
      deal_products: ["deals", "deal_id"],
      deal_competitors: ["deals", "deal_id"],
    };
    const link = parentKeys[name];
    const parent = link
      ? tables.get(link[0])?.find((p) => String(p.id) === String(row[link[1]]))
      : undefined;
    if (link && !parent) return false;
    if (
      link &&
      action === "create" &&
      !canAccessResource(subject, {
        resource: table,
        action: "update",
        record: parent,
      })
    )
      return false;
    if (
      action === "create" &&
      ["activities", "activity_photos", "action_items"].includes(name) &&
      row.sales_id != null &&
      String(row.sales_id) !== String(subject.salesId) &&
      !canAccessResource(subject, {
        resource: table,
        action: "update",
        record: {},
      })
    )
      return false;
    return canAccessResource(subject, {
      resource: table,
      action,
      record: parent ?? row,
    });
  };
  for (const id of new Set([...before.keys(), ...after.keys()])) {
    const a = before.get(id),
      b = after.get(id);
    const fields = differences(a ?? {}, b ?? {});
    if (!fields.length) continue;
    if (name === "customer_samples") return null;
    if (
      ["deals", "rfqs", "quotations"].includes(name) &&
      b?.trial_activity_id != null &&
      (!a ||
        fields.some((k) => ["trial_activity_id", "company_id"].includes(k)))
    ) {
      const source = parents
        .get("activities")
        ?.find((r) => String(r.id) === String(b.trial_activity_id));
      if (
        !mayRead(subject, "activities") ||
        !source ||
        String(source.company_id) !== String(b.company_id) ||
        !validReview(source.trial_review) ||
        source.trial_review.status !== "passed" ||
        source.status !== "completed"
      )
        return null;
    }
    if (name === "activities") {
      if (
        a?.qualification &&
        (!b ||
          fields.some((k) =>
            [
              "qualification",
              "status",
              "company_id",
              "sales_id",
              "outcome",
              "start_at",
            ].includes(k),
          ))
      )
        return null;
      if (b?.qualification) {
        if (
          (a && !a.qualification) ||
          !b.contact_decision ||
          !validQualification(b.qualification)
        )
          return null;
      }
      if (
        b?.trial_passed &&
        (!validReview(b.trial_review) || b.trial_review.status !== "passed")
      )
        return null;
      if (a && b?.trial_review && !a.trial_review) return null;
      if (
        a?.trial_review &&
        (!b ||
          fields.some((k) =>
            [
              "trial_review",
              "trial_passed",
              "company_id",
              "outcome",
              "status",
              "sales_id",
              "start_at",
              "contact_decision",
              "follow_up_date",
            ].includes(k),
          ))
      )
        return null;
      if (b?.trial_review) {
        const review = b.trial_review;
        if (
          !validReview(review) ||
          !b.contact_decision ||
          !parents
            .get("customer_samples")
            ?.some(
              (s) =>
                String(s.id) === review.sampleId &&
                String(s.company_id) === String(b.company_id),
            )
        )
          return null;
      }
      if (!a && b?.contact_decision) {
        if (
          String(b.sales_id) !== String(subject.salesId) ||
          b.status !== "completed" ||
          !parents
            .get("companies")
            ?.some((c) => String(c.id) === String(b.company_id)) ||
          !validDecision(b.contact_decision, b.follow_up_date, b.outcome)
        )
          return null;
        const tasks = parents.get("action_items") ?? [];
        const linked = tasks.filter((r) => String(r.activity_id) === id);
        if (
          b.contact_decision === "close"
            ? linked.length !== 0
            : linked.length !== 1 ||
              linked[0].due_date !== b.follow_up_date ||
              linked[0].status !== "open" ||
              String(linked[0].company_id) !== String(b.company_id) ||
              String(linked[0].sales_id) !== String(subject.salesId)
        )
          return null;
        if (b.resolved_task_id != null) {
          const old = oldParents
            .get("action_items")
            ?.find((r) => String(r.id) === String(b.resolved_task_id));
          const now = tasks.find(
            (r) => String(r.id) === String(b.resolved_task_id),
          );
          if (
            !old ||
            !["open", "in_progress"].includes(String(old.status)) ||
            String(old.sales_id) !== String(subject.salesId) ||
            String(old.company_id) !== String(b.company_id) ||
            now?.status !== "done" ||
            String(now.resolved_activity_id) !== id
          )
            return null;
        }
      }
    }
    let permitted = false;
    if (name === "notifications") {
      permitted =
        Boolean(a && b && fields.every((k) => k === "read_at")) ||
        Boolean(
          !a &&
          b &&
          parents.has("quotations") &&
          (canAccessResource(subject, {
            resource: "quotations",
            action: "update",
          }) ||
            canAccessResource(subject, {
              resource: "quotations",
              action: "approve",
            })),
        );
    } else if (a && b) {
      permitted = can("update", a, oldParents) && can("update", b, parents);
      if (
        name === "companies" &&
        fields.length === 1 &&
        fields[0] === "nb_contacts" &&
        parents.has("contacts")
      ) {
        const count = (rows: Row[] | undefined) =>
          rows?.filter((r) => String(r.company_id) === id).length ?? 0;
        const diff =
          count(parents.get("contacts")) - count(oldParents.get("contacts"));
        permitted ||=
          diff !== 0 && Number(a.nb_contacts ?? 0) + diff === b.nb_contacts;
      }
    } else if (a) permitted = can("delete", a, oldParents);
    else if (b) permitted = can("create", b, parents);
    if (
      name === "quotation_approvals" ||
      name === "quotations" ||
      name === "quotation_items"
    ) {
      const relevant = (tables: Map<string, Row[]>, key: string, q: unknown) =>
        tables.get(key)?.filter((r) => String(r.quotation_id) === String(q)) ??
        [];
      const quote = (tables: Map<string, Row[]>, q: unknown) =>
        tables.get("quotations")?.find((r) => String(r.id) === String(q));
      const priorSteps = (q: unknown) =>
        relevant(oldParents, "quotation_approvals", q);
      const steps = (q: unknown) => relevant(parents, "quotation_approvals", q);
      const decided = (q: unknown) =>
        steps(q).filter(
          (step) =>
            ["approved", "rejected"].includes(String(step.status)) &&
            priorSteps(q).some(
              (old) => old.id === step.id && old.status === "pending",
            ),
        );
      if (name === "quotation_approvals") {
        if (!b) return null;
        const q = quote(oldParents, b.quotation_id),
          next = quote(parents, b.quotation_id);
        if (!next) return null;
        if (!a) {
          if (
            b.status !== "pending" ||
            !q ||
            !isEditable(q.status as QuotationStatus) ||
            next.status !== "pending_approval"
          )
            return null;
        } else if (b.status === "cancelled") {
          if (
            a.status !== "pending" ||
            fields.some((k) => k !== "status") ||
            next.status !== "rejected" ||
            !decided(b.quotation_id).some((step) => step.status === "rejected")
          )
            return null;
          permitted = canAccessResource(subject, {
            resource: "quotations",
            action: "approve",
          });
        } else {
          if (
            !q ||
            !["approved", "rejected"].includes(String(b.status)) ||
            String(b.decided_by) !== String(subject.salesId) ||
            fields.some(
              (k) =>
                !["decided_at", "decided_by", "status", "comment"].includes(k),
            ) ||
            (b.status === "rejected" && !String(b.comment ?? "").trim())
          )
            return null;
          try {
            assertCanDecide(
              {
                salesId: subject.salesId!,
                administrator: subject.administrator,
                roleKey: subject.roleKey,
                canApprove: canAccessResource(subject, {
                  resource: "quotations",
                  action: "approve",
                }),
              },
              {
                status: String(a.status),
                required_role_key:
                  a.required_role_key == null
                    ? null
                    : String(a.required_role_key),
              },
              {
                status: q.status as QuotationStatus,
                submitted_by: String(q.submitted_by),
              },
              { allowSelfApproval: false },
            );
          } catch {
            return null;
          }
          const pending = steps(q.id).filter(
            (step) => step.status === "pending",
          ).length;
          if (
            next.status !==
            statusAfterDecision(b.status as "approved" | "rejected", pending)
          )
            return null;
          permitted = true;
        }
      }
      if (name === "quotation_items") {
        if (
          a &&
          (!isEditable(
            quote(oldParents, a.quotation_id)?.status as QuotationStatus,
          ) ||
            (b && a.quotation_id !== b.quotation_id))
        )
          return null;
        if (
          b &&
          (!isEditable(
            quote(parents, b.quotation_id)?.status as QuotationStatus,
          ) ||
            !Number.isFinite(Number(b.quantity)) ||
            Number(b.quantity) <= 0)
        )
          return null;
      }
      if (name === "quotations") {
        if (!a && b?.status !== "draft") return null;
        if (a && !b && !isEditable(a.status as QuotationStatus)) return null;
        if (a && b) {
          if (a.status === b.status && !isEditable(a.status as QuotationStatus))
            return null;
          if (a.status !== b.status) {
            if (b.status === "pending_approval") {
              if (
                !isEditable(a.status as QuotationStatus) ||
                String(b.submitted_by) !== String(subject.salesId)
              )
                return null;
              const lines = relevant(oldParents, "quotation_items", id);
              if (!lines.length) return null;
              let total = 0;
              for (const row of lines) {
                const quantity = Number(row.quantity),
                  unit_price = Number(row.unit_price),
                  discount_percent = Number(row.discount_percent ?? 0);
                if (
                  ![quantity, unit_price, discount_percent].every(
                    Number.isFinite,
                  ) ||
                  quantity <= 0 ||
                  unit_price < 0 ||
                  discount_percent < 0 ||
                  discount_percent > 100
                )
                  return null;
                total += lineTotal({ quantity, unit_price, discount_percent });
              }
              if (
                Math.abs(total - Number(b.total_amount)) > 0.00001 ||
                !Number.isFinite(Number(b.total_amount))
              )
                return null;
              const rules = requiredApprovals(
                { currency: String(b.currency), total_amount: total },
                (oldParents.get("approval_rules") ??
                  []) as unknown as ApprovalRule[],
              );
              const pending = steps(id).filter(
                (step) => step.status === "pending",
              );
              if (
                rules.length !== pending.length ||
                !rules.every((rule) =>
                  pending.some(
                    (step) =>
                      step.rule_id === rule.ruleId &&
                      step.required_role_key === rule.requiredRoleKey,
                  ),
                )
              )
                return null;
            } else if (b.status === "approved" || b.status === "rejected") {
              if (
                a.status !== "pending_approval" ||
                fields.some((k) => k !== "status" && k !== "approved_at") ||
                !decided(id).some((step) => step.status === b.status)
              )
                return null;
              permitted = canAccessResource(subject, {
                resource: "quotations",
                action: "approve",
              });
            } else if (b.status === "superseded") {
              if (
                !parents
                  .get("quotations")
                  ?.some(
                    (row) =>
                      row.previous_revision_id === a.id &&
                      row.quotation_no === a.quotation_no &&
                      Number(row.revision) === Number(a.revision) + 1,
                  )
              )
                return null;
            } else if (
              !allowedManualTransitions(a.status as QuotationStatus).includes(
                b.status as QuotationStatus,
              ) ||
              fields.some(
                (k) => !["status", "sent_at", "decided_at"].includes(k),
              )
            )
              return null;
          }
        }
      }
    }
    if (!permitted) return null;
    changes.push({
      table_name: name,
      record_id: id,
      action: !a ? "INSERT" : !b ? "DELETE" : "UPDATE",
      changed_fields: fields,
    });
  }
  // Notifications for other recipients never travel back to the sender.
  const rows =
    name === "notifications"
      ? [
          ...stored.filter(
            (r) => String(r.recipient_sales_id) !== String(subject.salesId),
          ),
          ...incoming,
        ]
      : incoming;
  if (!index(rows)) return null;
  return { rows, changes };
}

export function projectAudit(
  events: {
    id: number;
    actor_id: string;
    created_at: string;
    detail_json: string;
  }[],
) {
  return events.flatMap((event) => {
    const changes =
      (JSON.parse(event.detail_json || "{}") as { changes?: Change[] })
        .changes ?? [];
    return changes.map((change, i) => ({
      ...change,
      id: "history-" + event.id + "-" + i,
      actor_sales_id: Number(event.actor_id),
      occurred_at: event.created_at,
      old_data: null,
      new_data: null,
    }));
  });
}
