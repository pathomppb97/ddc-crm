import { agriculture } from "../agriculture/data";
import { generateCustomerListData } from "./customerListData";
import type { DdcDemoDb } from "./generateDemoData";
import { machineModelAddition } from "./machineModelData";

function resolveOwnerSalesId(ownerRole: string): number {
  const role = ownerRole.toLowerCase();
  if (role.includes("marketing")) return 5;
  if (
    role.includes("qa") ||
    role.includes("metallurgy") ||
    role.includes("procurement") ||
    role.includes("product") ||
    role.includes("engineer")
  )
    return 6;
  if (
    role.includes("cfo") ||
    role.includes("finance") ||
    role.includes("plant")
  )
    return 1;
  if (
    role.includes("sales admin") ||
    role.includes("sales ops") ||
    role.includes("it ") ||
    role.startsWith("it/")
  )
    return 0;
  if (
    role.includes("key account") ||
    role.includes("account manager") ||
    role.includes("kam")
  )
    return 3;
  return 2;
}

function parseTimingToIsoDate(timing: string): string {
  const text = timing.trim();
  if (/Dec\s*10,\s*2026/i.test(text)) return "2026-12-10";
  if (/Dec\s*20,\s*2026/i.test(text)) return "2026-12-20";
  if (/Dec\s*31,\s*2026/i.test(text)) return "2026-12-31";
  if (/Days\s*1[–-]15/i.test(text)) return "2026-12-15";
  if (/Jan\s*15,\s*2027/i.test(text)) return "2027-01-15";
  if (/Jan\s*31,\s*2027|Days\s*1[–-]45|Jan\s*2027/i.test(text))
    return "2027-01-31";
  if (/Feb\s*2027/i.test(text)) return "2027-02-28";
  if (/Mar\s*2027/i.test(text)) return "2027-03-31";
  if (/Apr\s*2027|Launch\s*Apr/i.test(text)) return "2027-04-30";
  if (/May\s*2027/i.test(text)) return "2027-05-31";
  if (/Jun\s*2027/i.test(text)) return "2027-06-30";
  if (/Jul\s*2027/i.test(text)) return "2027-07-31";
  if (/Aug\s*2027/i.test(text)) return "2027-08-31";
  if (/Sep\s*2027/i.test(text)) return "2027-09-30";
  if (/Oct\s*2027/i.test(text)) return "2027-10-31";
  if (/Nov\s*2027/i.test(text)) return "2027-11-30";
  if (/Q1\s*2027/i.test(text)) return "2027-03-31";
  if (/Q2\s*2027/i.test(text)) return "2027-06-30";
  if (/Q3\s*2027/i.test(text)) return "2027-09-30";
  if (/Q4\s*2027/i.test(text)) return "2027-12-15";
  return "2027-06-30";
}

/** Import source evidence without inventing executable deals or sales orders. */
export function generateAgricultureData(): DdcDemoDb {
  const db = generateCustomerListData();
  for (const [table, rows] of Object.entries(agriculture.tables))
    db[table] = structuredClone(rows);
  const actions = agriculture.actions.map((row, index) => ({
    id: 30001 + index,
    description: `[AG27-A${row.rank}] ${row.action}\nเป้าหมาย (KPI): ${row.kpi}`,
    status: "open",
    sales_id: resolveOwnerSalesId(String(row.owner_role ?? "")),
    company_id: null,
    due_date: parseTimingToIsoDate(String(row.timing ?? "")),
    completed_at: null,
  }));
  const customerActions = agriculture.customer_plan.map((row, index) => ({
    id: 30101 + index,
    company_id: row.company_id ?? null,
    description: `[AG27-C${row.Priority_Rank}] ${row.Customer_Account} (เป้าปี 2027: ${Math.round(Number(row.Target_2027_60M_THB ?? 0)).toLocaleString("en-US")} บาท)\nแผนดำเนินการ: ${row.KPI}`,
    status: "open",
    sales_id: resolveOwnerSalesId(String(row.Owner ?? "")),
    due_date: parseTimingToIsoDate(String(row.Due_Date ?? "")),
    completed_at: null,
  }));
  const gapActions = agriculture.gaps.map((row, index) => ({
    id: 30201 + index,
    description: `[${row["Gap ID"]}] ปิดช่องว่างข้อมูล: ${row["Missing / Incomplete Data"]}\nแนวทางแก้ไข: ${row["Action to Close Gap"]}`,
    status: "open",
    sales_id: resolveOwnerSalesId(String(row.Owner ?? "")),
    company_id: null,
    due_date: parseTimingToIsoDate(String(row["Target Close"] ?? "")),
    completed_at: null,
  }));
  db.action_items = [...actions, ...customerActions, ...gapActions];
  const origin = globalThis.location?.origin ?? "";
  const documents: Array<Record<string, unknown> & { id: number }> = [];
  const attach = (
    entity: string,
    id: number,
    title: string,
    file: string,
    row: unknown,
  ) => {
    const source = agriculture.source_files.find(
      (item) => item.relative === file,
    );
    if (!source) throw new Error(`Missing source snapshot: ${file}`);
    documents.push({
      id: 50001 + documents.length,
      entity_type: entity,
      entity_id: id,
      document_type_id: null,
      title,
      reference_no: `AG27 / row ${String(row)}`,
      revision: "Source snapshot 2026-11-26",
      external_url: `${origin}${source.url}`,
      notes: `Source: ${source.source_path}\nRecord row: ${String(row)}\nSHA-256: ${source.sha256}\nSource evidence only; approval, identity matching, dimensions and fitment require confirmation.`,
      sales_id: null,
      created_at: "2026-11-26T00:00:00.000Z",
    });
  };
  for (const row of agriculture.pipeline)
    attach(
      "companies",
      Number(row.company_id),
      "Agriculture 2027 · Field survey evidence",
      String(row.source_file),
      row.source_row,
    );
  for (const row of agriculture.customers)
    attach(
      "companies",
      Number(row.company_id),
      `Agriculture 2027 · ERP performance · ${row.CustomerCode}`,
      String(row.source_file),
      row.source_row,
    );
  for (const product of agriculture.tables.products) {
    const master = (
      product.custom_fields as { agriculture_master: Record<string, unknown> }
    ).agriculture_master;
    attach(
      "products",
      product.id,
      `Agriculture 2027 · SKU source · ${product.part_number}`,
      String(master.source_file),
      master.source_row,
    );
  }
  for (const [scenario, rows] of Object.entries(agriculture.scenarios)) {
    for (const row of rows) {
      if (row.product_id == null) continue;
      attach(
        "products",
        Number(row.product_id),
        `Agriculture 2027 · ${scenario} budget proposal (not actual sales)`,
        String(row.source_file),
        row.source_row,
      );
      documents[documents.length - 1].notes +=
        `\nProposed annual quantity: ${row.Total_Annual_Qty} ${row.Sales_Unit}\nProposed annual revenue: ${row.Total_Annual_Rev} THB Ex-VAT\nBudget unit price: ${row.Unit_Price_ExVAT} THB\nEvidence basis: ${row.Evidence_Basis}\nThese are scenario assumptions and require commercial approval.`;
    }
  }
  for (const row of agriculture.customer_plan) {
    if (row.company_id == null) continue;
    attach(
      "companies",
      Number(row.company_id),
      "Agriculture 2027 · Account budget and execution proposal",
      String(row.source_file),
      row.source_row,
    );
    documents[documents.length - 1].notes +=
      `\nProposed target: ${row.Target_2027_60M_THB} THB\nProducts: ${row.Target_Product}\nKPI: ${row.KPI}\nOwner role (assignment pending): ${row.Owner}\nTiming: ${row.Due_Date}\nThis is a planning target, not an awarded opportunity or customer purchase order.`;
  }
  db.document_references = documents;
  for (const [table, rows] of Object.entries(machineModelAddition().tables))
    db[table] = [...(db[table] ?? []), ...structuredClone(rows)];
  return db;
}
