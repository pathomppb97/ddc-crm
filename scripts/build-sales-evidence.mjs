import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import ExcelJS from "exceljs";
import Papa from "papaparse";

const root = fileURLToPath(new URL("../", import.meta.url));
const publicSources = path.join(root, "public/agriculture-2027/sources");
const dataDir = path.join(root, "src/ddc/data");
const archive = JSON.parse(
  fs.readFileSync(path.join(dataDir, "agriculture2027.json"), "utf8"),
);
const output = path.join(dataDir, "salesEvidence.json");
const declaredFiles = new Map(
  archive.source_files.map((file) => [file.relative, file]),
);
const sources = new Map(
  archive.source_register.map((source) => [source["Source ID"], source]),
);
const accounts = new Map(
  archive.account_matches.map((account) => [
    account.erp_code,
    account.company_id,
  ]),
);
const items = new Map(
  archive.tables.products.map((item) => [item.part_number, item.id]),
);
const integrity = new Map();
const invoicesFile =
  "Analysis_Package/cleaned_data/sales_actual_2026_jan_oct_clean.csv";
const ordersFile =
  "Analysis_Package/cleaned_data/open_so_agri_unified_clean.csv";

function verifiedBytes(relative) {
  const manifest = declaredFiles.get(relative);
  assert.ok(manifest, `Missing source manifest entry for ${relative}`);
  const bytes = fs.readFileSync(path.join(publicSources, relative));
  const matches = (candidate) =>
    candidate.length === manifest.bytes &&
    createHash("sha256").update(candidate).digest("hex") === manifest.sha256;
  if (matches(bytes)) {
    integrity.set(relative, "exact");
  } else {
    assert.ok(relative.endsWith(".csv"), `Source bytes differ: ${relative}`);
    // On Windows Git can also normalize embedded LF characters inside quoted CSV fields.
    const restored = bytes
      .toString("utf8")
      .split('"')
      .map((piece, index) => (index % 2 ? piece.replace(/\r\n/g, "\n") : piece))
      .join('"');
    assert.ok(
      matches(Buffer.from(restored, "utf8")),
      `Source content differs: ${relative}`,
    );
    integrity.set(relative, "embedded_newlines");
  }
  return bytes;
}

function csvRecords(relative) {
  const csv = Papa.parse(
    verifiedBytes(relative)
      .toString("utf8")
      .replace(/^\uFEFF/, ""),
    { header: true, skipEmptyLines: "greedy" },
  );
  assert.equal(csv.errors.length, 0, `Could not parse ${relative}`);
  return csv.data;
}

const catalog = csvRecords("Analysis_Package/Source_Register.csv");
for (const code of ["INT-01", "INT-02", "INT-03"]) {
  assert.equal(catalog[sources.get(code).source_row - 2]["Source ID"], code);
  assert.equal(
    catalog[sources.get(code).source_row - 2]["URL / File Location"],
    sources.get(code)["URL / File Location"],
  );
}

async function rawSheet(code) {
  const reference = sources.get(code)["URL / File Location"].split("!")[0];
  const relative = "Resource/" + reference.replaceAll("_", " ");
  const book = new ExcelJS.Workbook();
  await book.xlsx.load(verifiedBytes(relative));
  return book.getWorksheet("Sheet1");
}

function rawData(sheet, requiredColumns) {
  const headings = sheet.getRow(1).values;
  const columns = Object.fromEntries(
    requiredColumns.map((name) => {
      const index = headings.indexOf(name);
      assert.ok(index > 0, `Missing workbook column ${name}`);
      return [name, index];
    }),
  );
  const rows = new Map();
  sheet.eachRow((row, number) => {
    if (number === 1 || !row.getCell(columns[requiredColumns[0]]).value) return;
    const values = {};
    for (const [name, index] of Object.entries(columns)) {
      const cell = row.getCell(index).value;
      values[name] =
        cell instanceof Date ? cell.toISOString().slice(0, 10) : cell;
    }
    rows.set(number, values);
  });
  return rows;
}

function verifiedProjection(relative, records) {
  const source = csvRecords(relative);
  assert.equal(
    source.length,
    records.length,
    `Projection row count for ${relative}`,
  );
  return records.map((row, index) => {
    assert.equal(row.source_file, relative);
    assert.equal(row.source_row, index + 2);
    for (const [column, value] of Object.entries(source[index])) {
      assert.equal(
        row[column],
        value,
        `CSV source drift at ${relative}, row ${index + 2}, ${column}`,
      );
    }
    assert.equal(
      accounts.get(row.CustomerCode),
      row.company_id,
      "Customer identity mismatch",
    );
    assert.equal(
      items.get(row.ItemCode),
      row.product_id,
      "Part identity mismatch",
    );
    return row;
  });
}

function numeric(value) {
  assert.ok(
    value !== null && value !== undefined && String(value).trim().length,
  );
  const number = Number(value);
  assert.ok(Number.isFinite(number), "Invalid numeric evidence");
  return number;
}

function shared(row) {
  return {
    companyId: String(row.company_id),
    productId: String(row.product_id),
    customerCode: row.CustomerCode,
    customerName: row.CustomerName,
    partNumber: row.ItemCode,
    itemName: row.ItemName,
    unit: row.Unit,
    quantity: numeric(row.Quantity),
    sourceFile: row.source_file,
    sourceRow: row.source_row,
  };
}

const actualSheet = await rawSheet("INT-01");
const actualRaw = rawData(actualSheet, [
  "InvoiceNumber",
  "InvoiceDate",
  "SalesInvoiceHeadersV2.SalesOrderNumber",
  "Item Customer",
  "Item",
  "Quantity",
  "Total",
]);
const actual = verifiedProjection(invoicesFile, archive.actual);
assert.equal(actualRaw.size, actual.length);
const actualWorkbookRows = new Set();
const actualEvidence = actual.map((row) => {
  const workbookRow = numeric(row.Row_ID);
  const raw = actualRaw.get(workbookRow);
  assert.ok(raw, "Invoice workbook row missing");
  assert.ok(
    !actualWorkbookRows.has(workbookRow),
    "Repeated invoice workbook row",
  );
  actualWorkbookRows.add(workbookRow);
  for (const [rawKey, field] of [
    ["InvoiceNumber", "InvoiceNumber"],
    ["InvoiceDate", "InvoiceDate"],
    ["SalesInvoiceHeadersV2.SalesOrderNumber", "SalesOrderNumber"],
    ["Item Customer", "CustomerCode"],
    ["Item", "ItemCode"],
  ]) {
    assert.equal(
      String(raw[rawKey]),
      row[field],
      `Invoice workbook mismatch at row ${workbookRow}: ${field}`,
    );
  }
  assert.equal(numeric(raw.Quantity), numeric(row.Quantity));
  assert.ok(
    Math.abs(numeric(raw.Total) - numeric(row.NetRevenue_ExVAT)) < 0.005,
  );
  assert.ok(["True", "False"].includes(row.IsCreditNote));
  return {
    ...shared(row),
    id: `invoice-line-${row.source_row}`,
    kind: row.IsCreditNote === "True" ? "credit_note" : "invoice",
    orderNo: row.SalesOrderNumber,
    documentNo: row.InvoiceNumber,
    date: row.InvoiceDate,
    period: row.InvoiceDate.slice(0, 7),
    openQty: null,
    valueExVat: numeric(row.NetRevenue_ExVAT),
    valuation: "invoiced",
    priceBasis: "Invoice line net, excluding VAT",
    sourceId: "INT-01",
    workbookRow,
    corroboratingBladesRow: null,
  };
});

const bladeSheet = await rawSheet("INT-02");
const bladeRaw = rawData(bladeSheet, [
  "Sales order",
  "Customer",
  "Item number",
  "Ship date",
  "Deliver remainder",
  "Quantity",
]);
const orderKey = (...parts) => JSON.stringify(parts);
const bladeRowsByKey = new Map();
for (const [number, row] of bladeRaw) {
  const key = orderKey(
    row.Customer,
    row["Sales order"],
    row["Item number"],
    row["Ship date"],
  );
  assert.ok(!bladeRowsByKey.has(key), "Duplicate source blade order key");
  bladeRowsByKey.set(key, { number, row });
}
const rawOrderSource = new Map(
  ["INT-02", "INT-03"].map((id) => [
    sources.get(id)["URL / File Location"].split("!")[0],
    id,
  ]),
);
const orders = verifiedProjection(ordersFile, archive.orders);
const orderKeys = new Set();
const orderEvidence = orders.map((row) => {
  const key = orderKey(
    row.CustomerCode,
    row.SalesOrder,
    row.ItemCode,
    row.ShipDate,
  );
  assert.ok(!orderKeys.has(key), "Duplicate open order identity");
  orderKeys.add(key);
  const sourceId = rawOrderSource.get(row.Source);
  assert.ok(sourceId, "Unknown open order source");
  const blade = bladeRowsByKey.get(key);
  if (sourceId === "INT-02")
    assert.ok(blade, "Missing attributed blade workbook row");
  if (blade) {
    assert.equal(numeric(blade.row["Deliver remainder"]), numeric(row.OpenQty));
    assert.equal(numeric(blade.row.Quantity), numeric(row.Quantity));
  }
  assert.equal(numeric(row.DeliverRemainder), numeric(row.OpenQty));
  assert.ok(
    [
      "Unpriced_SO_Estimate",
      "Priced_Verified_SKU",
      "Priced_Verified_CustSKU",
    ].includes(row.PriceStatus),
  );
  return {
    ...shared(row),
    id: `open-line-${row.source_row}`,
    kind: "open_order",
    orderNo: row.SalesOrder,
    documentNo: row.SalesOrder,
    date: row.ShipDate,
    period: row.ShipDate.slice(0, 7),
    openQty: numeric(row.OpenQty),
    valueExVat: numeric(row.Value_ExVAT),
    valuation:
      row.PriceStatus === "Unpriced_SO_Estimate"
        ? "estimated_price"
        : "verified_price",
    priceBasis: row.PriceBasis,
    sourceId,
    workbookRow: sourceId === "INT-02" ? blade.number : null,
    corroboratingBladesRow: blade?.number ?? null,
  };
});
for (const key of bladeRowsByKey.keys())
  assert.ok(orderKeys.has(key), "Unrepresented blade workbook line");

function fileGroup(relative) {
  if (relative.startsWith("Resource/")) return "inputs";
  if (relative.includes("/forecast_results/")) return "forecast";
  if (/\/phase[6-9]_/.test(relative)) return "plan";
  if (relative.includes("/cleaned_data/")) return "datasets";
  if (relative.startsWith("Analysis_Package/")) return "method";
  return "reports";
}

const files = archive.source_files.map((file) => {
  const bytes = verifiedBytes(file.relative);
  assert.equal(
    file.url,
    "/agriculture-2027/sources/" +
      file.relative.split("/").map(encodeURIComponent).join("/"),
  );
  const rows = file.relative.endsWith(".csv")
    ? csvRecords(file.relative).length
    : null;
  return {
    relative: file.relative,
    url: file.url,
    bytes: bytes.length,
    rows,
    group: fileGroup(file.relative),
    integrity: integrity.get(file.relative),
  };
});
const gaps = csvRecords("Analysis_Package/Data_Gap_Register.csv").map(
  (row) => ({
    id: row["Gap ID"],
    description: row["Missing / Incomplete Data"],
    impact: row["Impact on Analysis"],
    handling: row["Handling Applied (Zero Fabrication)"],
    action: row["Action to Close Gap"],
    owner: row.Owner,
    target: row["Target Close"],
  }),
);
const context = {
  surveyAccounts: archive.validation.survey_accounts,
  plannedCustomers: new Set(
    archive.customer_plan.map((row) => row.Customer_Account),
  ).size,
  scenarioTargets: Object.keys(archive.scenarios),
  forecastStatus: archive.forecast.forecast_status,
  forecastThb: {
    downside: numeric(archive.forecast.forecast_2027_downside),
    base: numeric(archive.forecast.forecast_2027_base),
    upside: numeric(archive.forecast.forecast_2027_upside),
  },
};
const sourceCatalog = { files, gaps, context };
const rows = [...orderEvidence, ...actualEvidence];
const invoiceMonths = actualEvidence.map((row) => row.period).sort();
const orderDates = orderEvidence.map((row) => row.date).sort();
const coverage = {
  invoices: { from: invoiceMonths[0] + "-01", to: sources.get("INT-01").Date },
  orders: { from: orderDates[0], to: orderDates.at(-1) },
};
const serialized = [
  "{",
  `  "asOf": ${JSON.stringify(archive.as_of)},`,
  `  "coverage": ${JSON.stringify(coverage)},`,
  `  "catalog": ${JSON.stringify(sourceCatalog)},`,
  '  "rows": [',
  rows.map((row) => "    " + JSON.stringify(row)).join(",\n"),
  "  ]",
  "}",
  "",
].join("\n");
if (process.argv.includes("--check")) {
  assert.ok(
    fs.readFileSync(output, "utf8") === serialized,
    "Sales evidence projection needs regeneration",
  );
} else {
  fs.writeFileSync(output, serialized, "utf8");
}
process.stdout.write(
  `Verified ${actualEvidence.length} invoice/credit lines, ${orderEvidence.length} unique open-order lines, ${bladeRowsByKey.size} corroborating blade workbook rows. As of ${archive.as_of}.\n`,
);
