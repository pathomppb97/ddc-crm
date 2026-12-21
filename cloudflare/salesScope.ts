export const isFieldSales = (role: string) =>
  role === "sales_rep" || role === "sales_engineer";

// The CRM assignment is authoritative. A shared account with conflicting owners
// cannot safely be separated into individual orders in F&O.
export async function salesAccounts(db: D1Database, id: number | "all") {
  const rows = await db
    .prepare(
      `SELECT json_extract(j.value,'$.custom_fields.d365_master.customer_account') AS code,
 CAST(json_extract(j.value,'$.id') AS TEXT) AS customer,
 CAST(json_extract(j.value,'$.sales_id') AS TEXT) AS owner
 FROM crm_collections c,json_each(c.body) j WHERE c.name=?
 AND json_extract(j.value,'$.custom_fields.d365_master.company')='ddc'
 AND json_extract(j.value,'$.custom_fields.d365_master.environment')='production'`,
    )
    .bind("companies")
    .all<{ code: string; customer: string; owner: string | null }>();
  const owned = new Map<string, Set<string>>();
  const blocked = new Set<string>();
  for (const row of rows.results) {
    if (!row.code || !row.customer) continue;
    if (id !== "all" && row.owner !== String(1000000 + id)) {
      if (row.owner && row.owner !== "0") blocked.add(row.code);
      continue;
    }
    const customers = owned.get(row.code) ?? new Set<string>();
    customers.add(row.customer);
    owned.set(row.code, customers);
  }
  for (const code of blocked) owned.delete(code);
  return owned;
}
