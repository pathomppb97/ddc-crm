import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import assert from "node:assert/strict";
import Papa from "papaparse";
import ExcelJS from "exceljs";

const root = path.resolve(
  process.argv[2] ||
    "C:/Users/peace/Desktop/Agriculture/DDC_Agriculture_2027_Master_Deliverables",
);
const analysis = path.join(root, "Analysis_Package");
const output = path.resolve("src/ddc/data/agriculture2027.json");
const publicRoot = path.resolve("public/agriculture-2027/sources");
const sha = (buffer) =>
  crypto.createHash("sha256").update(buffer).digest("hex");
const csv = (relative) => {
  const result = Papa.parse(
    fs
      .readFileSync(path.join(analysis, relative), "utf8")
      .replace(/^\uFEFF/, ""),
    { header: true, skipEmptyLines: "greedy" },
  );
  assert.equal(result.errors.length, 0, `CSV parse failure: ${relative}`);
  return result.data.map((row, index) => ({
    ...row,
    source_file: `Analysis_Package/${relative}`,
    source_row: index + 2,
  }));
};
const readJson = (relative) =>
  JSON.parse(fs.readFileSync(path.join(analysis, relative), "utf8"));
const number = (value) =>
  value === "" || value == null ? null : Number(value);
const sum = (rows, key) =>
  rows.reduce((total, row) => total + (number(row[key]) ?? 0), 0);
const close = (actual, expected, name) =>
  assert.ok(
    Math.abs(actual - expected) < 0.05,
    `${name}: ${actual} != ${expected}`,
  );
const normalize = (name) =>
  String(name ?? "")
    .normalize("NFKC")
    .toLowerCase()
    .replace(/น้ำ|นํ้า/g, "น้า")
    .replace(/บริษัท|จำกัด|มหาชน|โรงงาน|บจก\.?|หจก\.?/g, "")
    .replace(/[\s.,()_-]/g, "");
const old = JSON.parse(
  fs.readFileSync("src/ddc/data/customerList.json", "utf8"),
);
const companies = structuredClone(old.tables.companies);
const originalCustomerIds = new Set(companies.map((row) => row.id));
const byErp = new Map();
const matches = [];
const issues = [];
let nextCompany = 1001;
const findName = (name) => {
  const found = companies.filter(
    (row) => normalize(row.name) === normalize(name),
  );
  return found.length === 1 ? found[0] : null;
};
const evidence = (row) => ({
  file: row.source_file,
  row: row.source_row,
  as_of: "2026-11-26",
});
const pipeline = csv("cleaned_data/customer_pipeline_129_clean.csv");
assert.equal(pipeline.length, 129);
for (const row of pipeline) {
  const source = old.tables.customer_source_rows.find(
    (item) => item.source_row === number(row.Row),
  );
  const company = companies.find((item) => item.id === source?.company_id);
  assert.ok(
    company && normalize(company.name) === normalize(row.Company),
    `Survey identity mismatch at row ${row.Row}`,
  );
  company.custom_fields = {
    ...(company.custom_fields ?? {}),
    agriculture_survey: { ...row, evidence: evidence(row) },
  };
  row.company_id = company.id;
}
const customers = csv("cleaned_data/phase2_customer_analysis.csv");
for (const row of customers) {
  let company = findName(row.CustomerName);
  const method = company ? "unique_normalized_name" : "separate_erp_account";
  if (!company) {
    company = {
      id: nextCompany++,
      customer_code: row.CustomerCode,
      name: row.CustomerName,
      province: row.Province || null,
      country: null,
      sales_id: null,
      created_at: null,
      nb_contacts: 0,
      nb_deals: 0,
      description:
        "Source ERP account. Survey identity, ownership and legal details require confirmation.",
    };
    companies.push(company);
  }
  company.custom_fields = {
    ...(company.custom_fields ?? {}),
    erp_customer_code: row.CustomerCode,
    agriculture_performance: { ...row, evidence: evidence(row) },
  };
  byErp.set(row.CustomerCode, company.id);
  row.company_id = company.id;
  matches.push({
    erp_code: row.CustomerCode,
    source_name: row.CustomerName,
    company_id: company.id,
    crm_name: company.name,
    method,
    source_file: row.source_file,
    source_row: row.source_row,
  });
}
const actual = csv("cleaned_data/sales_actual_2026_jan_oct_clean.csv");
const orders = csv("cleaned_data/open_so_agri_unified_clean.csv");
const sku = csv("cleaned_data/product_sku_master_clean.csv");
const productAnalysis = csv("cleaned_data/phase2_product_analysis_sku.csv");
const scenarios = Object.fromEntries(
  ["60M", "80M", "100M"].map((name) => [
    name,
    csv(`cleaned_data/phase6_scenario_${name}_monthly_sku.csv`),
  ]),
);
assert.equal(
  new Set(sku.map((row) => row.ItemCode)).size,
  sku.length,
  "Duplicate SKU",
);
const familyIds = {
  "Base Cutter Blade": 7,
  "Chopper Blade": 6,
  "Sprocket (Agri)": 5,
};
const products = sku.map((row, index) => ({
  id: 10001 + index,
  part_number: row.ItemCode,
  name: row.ItemName,
  uom: row.Unit || null,
  node_id: familyIds[row.ProductGroup] ?? null,
  lifecycle_status_id: null,
  material: null,
  current_revision: null,
  sales_id: null,
  created_at: null,
  description: `${row.ProductGroup}. Source-backed SKU; dimensions and fitment require controlled drawings.`,
  custom_fields: {
    agriculture_master: { ...row, evidence: evidence(row) },
    agriculture_analysis:
      productAnalysis.find((item) => item.ItemCode === row.ItemCode) ?? null,
    photo_images: [],
    cad_images: [],
    drawing_status: "Pending",
    fitment_status: "unverified",
    classification_status: familyIds[row.ProductGroup]
      ? "existing_family"
      : "pending_existing_taxonomy_mapping",
  },
}));
const productIds = new Map(products.map((row) => [row.part_number, row.id]));
for (const row of [...actual, ...orders]) {
  row.company_id = byErp.get(row.CustomerCode) ?? null;
  row.product_id = productIds.get(row.ItemCode) ?? null;
  assert.ok(
    row.company_id && row.product_id,
    `Unlinked transaction ${row.CustomerCode}/${row.ItemCode}`,
  );
}
for (const rows of Object.values(scenarios)) {
  for (const row of rows) {
    row.product_id = productIds.get(row.Product_Code) ?? null;
    row.record_status = row.product_id
      ? "Existing SKU budget proposal"
      : "Proposed product code; engineering and ERP release pending";
  }
}
const specifications = [];
for (const product of products) {
  const row = product.custom_fields.agriculture_master;
  for (const [name, key, unit] of [
    ["Packing size (source)", "PackingSize", row.Unit],
    ["Historical weighted ASP 2026 (Ex-VAT)", "Weighted_ASP_2026_ExVAT", "THB"],
    ["Source audited unit cost", "Audited_Unit_Cost_THB", "THB"],
  ]) {
    if (number(row[key]) == null) continue;
    specifications.push({
      id: 20001 + specifications.length,
      product_id: product.id,
      spec_group: "specification",
      name,
      value: row[key],
      unit,
      source: `${row.source_file} row ${row.source_row}${key.includes("Cost") ? `; ${row.Cost_Source}` : ""}`,
      sort_order: specifications.length,
    });
  }
}
const opportunities = csv("cleaned_data/phase2_customer_opportunity_list.csv");
for (const row of opportunities) {
  const found = pipeline.filter(
    (item) => normalize(item.Company) === normalize(row.Company),
  );
  row.company_id = found.length === 1 ? found[0].company_id : null;
  assert.ok(row.company_id, `Unlinked survey opportunity: ${row.Company}`);
}
const customerPlan = csv("cleaned_data/phase9_customer_sales_plan_60M.csv");
for (const row of customerPlan) {
  row.company_id = findName(row.Customer_Account)?.id ?? null;
  row.link_status = row.company_id
    ? "Unique normalized account match"
    : "Account group or identity review required";
}
const valueOf = (cell) => {
  const value = cell.value;
  if (value && typeof value === "object" && "result" in value)
    return value.result;
  if (value && typeof value === "object" && "formula" in value) return null;
  return value instanceof Date ? value.toISOString().slice(0, 10) : value;
};
const workbook = new ExcelJS.Workbook();
await workbook.xlsx.readFile(
  path.join(root, "DDC_Agriculture_Sales_Budget_2027.xlsx"),
);
const sheetRows = (name, columns, keep) => {
  const result = [];
  workbook.getWorksheet(name).eachRow((row, index) => {
    if (!keep(valueOf(row.getCell(1)))) return;
    result.push({
      ...Object.fromEntries(
        columns.map((column, idx) => [column, valueOf(row.getCell(idx + 1))]),
      ),
      source_file: "DDC_Agriculture_Sales_Budget_2027.xlsx",
      source_sheet: name,
      source_row: index,
    });
  });
  return result;
};
const actions = sheetRows(
  "20_Action_Plan",
  [
    "rank",
    "priority",
    "action",
    "evidence",
    "target",
    "potential_impact_thb",
    "budget",
    "owner_role",
    "timing",
    "deliverable",
    "kpi",
    "dependency",
  ],
  (value) => typeof value === "number",
);
assert.equal(actions.length, 10);
const risks = sheetRows(
  "23_Risk_Register",
  [
    "risk_id",
    "category",
    "description",
    "likelihood",
    "impact",
    "score",
    "rating",
    "trigger",
    "countermeasure",
    "owner_role",
  ],
  (value) => /^RSK-/.test(value),
);
const kpis = sheetRows(
  "22_KPI_Tracker",
  [
    "kpi",
    "baseline",
    "target",
    "frequency",
    "owner_role",
    "data_source",
    "current_actual",
    "status",
  ],
  (value) => /^KPI-/.test(value),
);
const rawKpiSheet = workbook.getWorksheet("22_KPI_Tracker");
const kpiRows = [];
rawKpiSheet.eachRow((row, index) => {
  if (index < 5) return;
  const values = Array.from({ length: rawKpiSheet.columnCount }, (_, col) =>
    valueOf(row.getCell(col + 1)),
  );
  if (values[0] == null || values.every((value) => value == null)) return;
  kpiRows.push({
    values,
    source_file: "DDC_Agriculture_Sales_Budget_2027.xlsx",
    source_sheet: rawKpiSheet.name,
    source_row: index,
  });
});
const gantt = [];
const ganttSheet = workbook.getWorksheet("21_Gantt_Chart");
ganttSheet.eachRow((row, index) => {
  if (index < 5) return;
  const values = Array.from({ length: ganttSheet.columnCount }, (_, col) =>
    valueOf(row.getCell(col + 1)),
  );
  if (!values[0]) return;
  gantt.push({
    values,
    source_file: "DDC_Agriculture_Sales_Budget_2027.xlsx",
    source_sheet: ganttSheet.name,
    source_row: index,
  });
});
const gates = sheetRows(
  "23_Risk_Register",
  ["gate", "window", "condition", "adjustment", "authority"],
  (value) => /^(SCALE UP|HOLD|SCALE DOWN|EXPAND)/.test(value),
);
const summary = readJson("cleaned_data/phase1_audit_summary.json");
const forecast = readJson("forecast_results/phase5_forecast_summary.json");
close(
  sum(actual, "NetRevenue_ExVAT"),
  summary.actual_jan_oct_rev_ex_vat,
  "Actual revenue",
);
close(sum(actual, "Quantity"), summary.actual_jan_oct_qty, "Actual quantity");
assert.equal(actual.length, 125);
assert.equal(orders.length, 47);
const orderKeys = orders.map((row) =>
  [row.CustomerCode, row.SalesOrder, row.ItemCode, row.ShipDate].join("|"),
);
assert.equal(
  new Set(orderKeys).size,
  orderKeys.length,
  "Duplicate open SO natural keys",
);
const months = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];
for (const [name, rows] of Object.entries(scenarios)) {
  assert.equal(rows.length, 21);
  for (const row of rows) {
    for (const month of months) {
      assert.equal(
        number(row[`${month}_Qty`]) % number(row.Packing_Size),
        0,
        `${name}/${row.Product_Code}/${month} packing`,
      );
      close(
        number(row[`${month}_Qty`]) * number(row.Unit_Price_ExVAT),
        number(row[`${month}_Rev`]),
        "Monthly revenue",
      );
    }
    close(
      months.reduce((total, month) => total + number(row[`${month}_Rev`]), 0),
      number(row.Total_Annual_Rev),
      "Annual SKU revenue",
    );
  }
}
close(
  sum(customerPlan, "Target_2027_60M_THB"),
  sum(scenarios["60M"], "Total_Annual_Rev"),
  "Customer plan vs product plan",
);
const workbookActual = valueOf(
  workbook.getWorksheet("02_Actual_2026").getCell("D18"),
);
close(
  sum(actual, "NetRevenue_ExVAT"),
  workbookActual,
  "Workbook actual anchor",
);
for (const [name, sheet] of [
  ["60M", "10_Scenario_60M"],
  ["80M", "11_Scenario_80M"],
  ["100M", "12_Scenario_100M"],
])
  close(
    sum(scenarios[name], "Total_Annual_Rev"),
    valueOf(workbook.getWorksheet(sheet).getCell("AI26")),
    `${name} workbook parity`,
  );
issues.push({
  issue: "Source dictionary count drift",
  detail: `Data dictionary says 44 SKU rows and 46 backtests. Actual CSV contains ${sku.length} SKUs and ${csv("forecast_results/phase5_backtest_model_comparison.csv").length} backtests. CRM uses the actual parsed records.`,
  severity: "Review",
});
issues.push({
  issue: "Full-year baseline definition difference",
  detail: `Audit JSON includes October open SO: ${summary.fy2026_est_full_year_rev}; forecast/workbook full-year excludes October remainder: ${forecast.fy2026_est_full_year}. Difference: ${summary.oct_open_remainder_rev}. Both definitions are retained and labeled.`,
  severity: "Review",
});
issues.push({
  issue: "Planning codes are not released SKU",
  detail:
    "NEW-* codes remain budget proposals; no production-ready product, approved geometry, or fitment is inferred.",
  severity: "Pending",
});
issues.push({
  issue: "Survey PO is not an ERP sales order",
  detail:
    "129-account survey PO quantities are preserved as survey evidence; they are not inserted as confirmed SO or won opportunities.",
  severity: "Pending",
});
const sourceFiles = [];
const walk = (dir) =>
  fs
    .readdirSync(dir, { withFileTypes: true })
    .flatMap((entry) =>
      entry.isDirectory()
        ? walk(path.join(dir, entry.name))
        : [path.join(dir, entry.name)],
    );
const selected = walk(root).filter(
  (file) =>
    !path.basename(file).startsWith("~$") &&
    !file.includes("slide_qa_previews") &&
    !file.includes(`${path.sep}scripts${path.sep}`) &&
    !file.includes(`${path.sep}charts${path.sep}`),
);
for (const file of selected) {
  const relative = path.relative(root, file).replaceAll("\\", "/");
  const bytes = fs.readFileSync(file);
  const target = path.join(publicRoot, relative);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  if (fs.existsSync(target))
    assert.equal(
      sha(fs.readFileSync(target)),
      sha(bytes),
      `Source snapshot drift: ${relative}`,
    );
  else fs.writeFileSync(target, bytes);
  assert.equal(sha(fs.readFileSync(target)), sha(bytes));
  sourceFiles.push({
    relative,
    source_path: file,
    bytes: bytes.length,
    sha256: sha(bytes),
    url: `/agriculture-2027/sources/${relative.split("/").map(encodeURIComponent).join("/")}`,
  });
}
const bundle = {
  schema_version: 1,
  as_of: "2026-11-26",
  source_root: root,
  source_version: sha(
    Buffer.from(
      sourceFiles
        .map((file) => `${file.relative}:${file.sha256}`)
        .sort()
        .join("\n"),
    ),
  ),
  source_files: sourceFiles,
  tables: { companies, products, product_specifications: specifications },
  actual,
  orders,
  pipeline,
  customers,
  opportunities,
  customer_plan: customerPlan,
  scenarios,
  actions,
  risks,
  gates,
  kpis,
  kpi_rows: kpiRows,
  gantt,
  forecast,
  summary,
  monthly_2026: csv("cleaned_data/phase2_monthly_performance_2026.csv"),
  monthly_forecast: csv("forecast_results/phase5_forecast_2027_monthly.csv"),
  product_groups: csv("cleaned_data/phase2_product_analysis_group.csv"),
  product_analysis: productAnalysis,
  customer_product_matrix: csv(
    "cleaned_data/phase2_customer_product_matrix.csv",
  ),
  forecast_groups: csv(
    "forecast_results/phase5_forecast_2027_by_product_group.csv",
  ),
  backtests: csv("forecast_results/phase5_backtest_model_comparison.csv"),
  financials: csv("cleaned_data/phase7_financial_proforma.csv"),
  growth_bridge: csv("cleaned_data/phase6_revenue_growth_bridge.csv"),
  target_gaps: csv("cleaned_data/phase6_target_gap_5tier.csv"),
  decision_matrix: csv("cleaned_data/phase8_decision_matrix.csv"),
  marketing: csv("cleaned_data/phase9_marketing_plan_60M.csv"),
  assumptions: csv("Assumption_Register.csv"),
  gaps: csv("Data_Gap_Register.csv"),
  source_register: csv("Source_Register.csv"),
  quality_issues: csv("cleaned_data/data_quality_issues_log.csv"),
  import_issues: issues,
  account_matches: matches,
  validation: {
    original_customers_preserved: companies.filter((row) =>
      originalCustomerIds.has(row.id),
    ).length,
    survey_accounts: pipeline.length,
    companies: companies.length,
    erp_accounts: customers.length,
    sku: sku.length,
    actual_lines: actual.length,
    open_so_lines: orders.length,
    actual_revenue: Math.round(sum(actual, "NetRevenue_ExVAT") * 100) / 100,
    actual_quantity: sum(actual, "Quantity"),
    scenario_totals: Object.fromEntries(
      Object.entries(scenarios).map(([name, rows]) => [
        name,
        Math.round(sum(rows, "Total_Annual_Rev") * 100) / 100,
      ]),
    ),
    matched_erp_to_survey: matches.filter(
      (row) => row.method === "unique_normalized_name",
    ).length,
    new_erp_accounts: matches.filter(
      (row) => row.method === "separate_erp_account",
    ).length,
    packing_checks: 21 * 12 * 3,
    packing_failures: 0,
    unlinked_transactions: 0,
    duplicate_so_keys: 0,
    source_snapshot_hashes_verified: sourceFiles.length,
  },
};
fs.writeFileSync(output, `${JSON.stringify(bundle, null, 2)}\n`, "utf8");
fs.mkdirSync("docs/ddc", { recursive: true });
fs.writeFileSync(
  "docs/ddc/agriculture-2027-import-audit.json",
  `${JSON.stringify({ ...bundle.validation, source_version: bundle.source_version, account_matches: matches, issues }, null, 2)}\n`,
);
process.stdout.write(`${JSON.stringify(bundle.validation, null, 2)}\n`);
