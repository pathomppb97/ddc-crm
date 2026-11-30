import fs from "node:fs";
import path from "node:path";
import Papa from "papaparse";
import ExcelJS from "exceljs";
const print = (value) => process.stdout.write(`${value}\n`);

const root =
  process.argv[2] ||
  "C:/Users/peace/Desktop/Agriculture/DDC_Agriculture_2027_Master_Deliverables";
const analysis = path.join(root, "Analysis_Package");
for (const dir of ["cleaned_data", "forecast_results"]) {
  for (const file of fs
    .readdirSync(path.join(analysis, dir))
    .filter((name) => name.endsWith(".csv"))) {
    const parsed = Papa.parse(
      fs
        .readFileSync(path.join(analysis, dir, file), "utf8")
        .replace(/^\uFEFF/, ""),
      { header: true, skipEmptyLines: true },
    );
    print(
      JSON.stringify({
        file,
        rows: parsed.data.length,
        columns: parsed.meta.fields,
        sample: parsed.data[0],
        parseErrors: parsed.errors.length,
      }),
    );
  }
}
const customers = JSON.parse(
  fs.readFileSync("src/ddc/data/customerList.json", "utf8"),
);
print(
  JSON.stringify({
    currentTables: Object.fromEntries(
      Object.entries(customers.tables).map(([key, rows]) => [key, rows.length]),
    ),
  }),
);
const workbook = new ExcelJS.Workbook();
await workbook.xlsx.readFile(
  path.join(root, "DDC_Agriculture_Sales_Budget_2027.xlsx"),
);
print(
  JSON.stringify({
    workbook: workbook.worksheets.map((sheet) => ({
      name: sheet.name,
      rows: sheet.rowCount,
      columns: sheet.columnCount,
    })),
  }),
);
for (const sheet of workbook.worksheets.filter((sheet) =>
  /Action|Gantt|Timeline|Roadmap|Risk|KPI|SKU|Validation|Customer/i.test(
    sheet.name,
  ),
)) {
  print(
    JSON.stringify({
      sheet: sheet.name,
      data: sheet.getSheetValues().slice(0, 26),
    }),
  );
}
