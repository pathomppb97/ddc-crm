import { jsonResponse } from "./http.ts";
import { mayRead, visibleRows, type subjectFor } from "./workspacePolicy.ts";
import { canAccessResource } from "../src/ddc/domain/permissions.ts";
const fields = {
  companies: [
    "id",
    "customer_code",
    "name",
    "province",
    "city",
    "customer_group_id",
  ],
  products: ["id", "part_number", "name", "unit", "product_family", "status"],
  activities: [
    "id",
    "company_id",
    "subject",
    "activity_type",
    "activity_date",
    "status",
    "sales_id",
  ],
  action_items: [
    "id",
    "company_id",
    "title",
    "subject",
    "due_date",
    "status",
    "sales_id",
  ],
  rfqs: ["id", "company_id", "rfq_number", "title", "status", "due_date"],
  quotations: [
    "id",
    "company_id",
    "quotation_number",
    "subject",
    "status",
    "revision",
  ],
  service_cases: [
    "id",
    "company_id",
    "case_number",
    "subject",
    "status",
    "priority",
  ],
  dev_projects: [
    "id",
    "company_id",
    "name",
    "project_number",
    "status",
    "stage",
  ],
};
export async function readCrmDirectory(
  request: Request,
  url: URL,
  db: D1Database,
  subject: ReturnType<typeof subjectFor>,
) {
  const key = url.pathname.slice("/api/crm/v1/".length) as keyof typeof fields;
  if (!Object.hasOwn(fields, key))
    return jsonResponse(404, { error: "Unknown CRM resource" });
  if (request.method !== "GET")
    return jsonResponse(405, { error: "GET required" });
  if (!mayRead(subject, key))
    return jsonResponse(403, { error: "Read denied" });
  const q = (url.searchParams.get("q") || "")
      .trim()
      .normalize("NFKC")
      .toLowerCase(),
    offset = Number(url.searchParams.get("offset") ?? 0),
    limit = Number(url.searchParams.get("limit") ?? 20);
  if (
    q.length > 120 ||
    !Number.isSafeInteger(offset) ||
    offset < 0 ||
    !Number.isInteger(limit) ||
    limit < 1 ||
    limit > 50
  )
    return jsonResponse(400, { error: "Invalid pagination or query" });
  const source = await db
    .prepare("SELECT body,revision FROM crm_collections WHERE name=?")
    .bind(key)
    .first<{ body: string; revision: number }>();
  const rows = visibleRows(subject, key, JSON.parse(source?.body ?? "[]"))
    .filter((record) =>
      canAccessResource(subject, { resource: key, action: "read", record }),
    )
    .map((r) => {
      const out = Object.fromEntries(
        fields[key]
          .filter((k) => ["number", "string", "boolean"].includes(typeof r[k]))
          .map((k) => [k, r[k]]),
      );
      if (key === "companies") {
        const m = (
          r.custom_fields as
            { d365_master?: Record<string, unknown> } | undefined
        )?.d365_master;
        if (m)
          for (const k of [
            "customer_account",
            "invoice_account",
            "company_chain",
            "original_code",
            "checked_on",
          ])
            if (typeof m[k] === "string") out[k] = m[k];
      }
      return out;
    })
    .filter(
      (row) =>
        !q ||
        Object.values(row).some((v) =>
          String(v).normalize("NFKC").toLowerCase().includes(q),
        ),
    );
  return jsonResponse(200, {
    resource: key,
    revision: source?.revision ?? 0,
    total: rows.length,
    next: offset + limit < rows.length ? offset + limit : null,
    rows: rows.slice(offset, offset + limit),
  });
}
