import type { DataProvider, Identifier } from "ra-core";
import type { JsonTypes } from "@streamparser/json-whatwg";

type Row = JsonTypes.JsonObject;
type LinkMap = Record<string, Identifier>;

function key(value: unknown, field: string) {
  if (
    (typeof value !== "number" && typeof value !== "string") ||
    !String(value).trim()
  ) {
    throw new Error(`กรุณาระบุรหัส / Missing ID (${field})`);
  }
  return String(value);
}

function rows(source: Record<string, unknown>, type: string): Row[] {
  const list = source[type] ?? [];
  if (
    !Array.isArray(list) ||
    list.some((row) => !row || typeof row !== "object" || Array.isArray(row))
  ) {
    throw new Error(
      `รูปแบบไม่ถูกต้อง / Expected an array of records (${type})`,
    );
  }
  return list;
}

function ids(rows: Row[], section: string) {
  const result = new Set<string>();
  for (const row of rows) {
    const id = key(row.id, section + ".id");
    if (result.has(id))
      throw new Error(`รหัสซ้ำ / Duplicate ID (${section} ${id})`);
    result.add(id);
  }
  return result;
}

const normalize = (value: unknown) =>
  typeof value === "string" ? value.trim().toLowerCase() : "";

// Check references before any writes. Rows declared in the file take precedence
// over existing CRM identifiers and are inserted in parent-to-child order.
export async function prepareWorkspaceImport(
  source: unknown,
  provider: DataProvider,
) {
  if (!source || typeof source !== "object" || Array.isArray(source)) {
    throw new Error("รูปแบบไฟล์ไม่ถูกต้อง / Expected a CRM JSON object.");
  }
  const obj = source as Record<string, unknown>;
  const sales = rows(obj, "sales");
  const companies = rows(obj, "companies");
  const contacts = rows(obj, "contacts");
  const notes = rows(obj, "notes");
  const tasks = rows(obj, "tasks");
  if (
    !sales.length &&
    !companies.length &&
    !contacts.length &&
    !notes.length &&
    !tasks.length
  ) {
    throw new Error("ไม่พบรายการนำเข้า / No import records found.");
  }
  const companyIds = ids(companies, "companies");
  const contactIds = ids(contacts, "contacts");
  const salesIds = ids(sales, "sales");
  const salesMap: LinkMap = Object.create(null);
  const ownerIds = new Set<string>();
  for (const row of [...companies, ...contacts]) {
    if (row.sales_id != null) ownerIds.add(key(row.sales_id, "sales_id"));
  }
  for (const row of [...notes, ...tasks])
    ownerIds.add(key(row.sales_id, "sales_id"));
  if (sales.length || ownerIds.size) {
    const { data: directory } = await provider.getList("sales", {
      filter: {},
      pagination: { page: 1, perPage: Number.MAX_SAFE_INTEGER },
      sort: { field: "id", order: "ASC" },
    });
    for (const sale of sales) {
      const email = normalize(sale.email);
      const username = normalize(sale.username);
      const matches = directory.filter(
        (employee) =>
          (email || username) &&
          (!email || normalize(employee.email) === email) &&
          (!username || normalize(employee.username) === username),
      );
      if (matches.length !== 1) {
        throw new Error(
          `sales.id ${sale.id} ไม่ตรงกับบัญชีเดียวในระบบ กรุณาตรวจสอบอีเมลหรือชื่อผู้ใช้ การนำเข้าไม่สร้างบัญชีใหม่ / Match exactly one existing employee by email or username. Imports cannot create accounts.`,
        );
      }
      salesMap[String(sale.id)] = matches[0].id;
    }
    const directoryIds = new Map(
      directory.map((employee) => [String(employee.id), employee.id]),
    );
    for (const id of ownerIds) {
      if (salesIds.has(id)) continue;
      const employeeId = directoryIds.get(id);
      if (employeeId == null)
        throw new Error(`ไม่พบพนักงาน / Unknown sales_id ${id}`);
      salesMap[id] = employeeId;
    }
  }

  async function resolveExisting(
    resource: string,
    field: string,
    refs: string[],
    declared: Set<string>,
  ) {
    const requested = [...new Set(refs.filter((id) => !declared.has(id)))];
    const result: LinkMap = Object.create(null);
    if (!requested.length) return result;
    const { data } = await provider.getMany(resource, {
      ids: requested.map((id) => (String(Number(id)) === id ? Number(id) : id)),
    });
    for (const row of data) result[String(row.id)] = row.id;
    const missing = requested.find((id) => result[id] == null);
    if (missing != null)
      throw new Error(`ไม่พบรายการอ้างอิง / Unknown ${field} ${missing}`);
    return result;
  }
  const companyMap = await resolveExisting(
    "companies",
    "company_id",
    contacts
      .filter((row) => row.company_id != null)
      .map((row) => key(row.company_id, "company_id")),
    companyIds,
  );
  const contactMap = await resolveExisting(
    "contacts",
    "contact_id",
    [...notes, ...tasks].map((row) => key(row.contact_id, "contact_id")),
    contactIds,
  );
  return {
    companies,
    contacts,
    notes,
    tasks,
    salesMap,
    companyMap,
    contactMap,
  };
}
