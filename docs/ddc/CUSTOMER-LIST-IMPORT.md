# Customer List source import

The local CRM now uses `Customer List.xlsx`, sheet `Requirement`, as its operational starting data. The original Excel workbook is unchanged. No source records have been published or written to ERP. Supabase schema support is provided as a migration; the workbook data has been loaded into the local browser workspace, not a remote Supabase database.

## Relationships

| Parent | Child | Meaning |
| --- | --- | --- |
| Territory | Company | Region carried down from column A |
| Company | Contact | Named people in J, with aligned K–M fields only |
| Company | Source row | All original cells A–AJ, including blank cells |
| Company | Fleet | Grouped brand, quantity and seasonal capacity from G–I |
| Company | Requirement | Basecutter and Chopper requirements are separate |
| Requirement | Sample | Specification, quantity, raw dates and customer PIC |
| Requirement | Purchase quantity history | Separate 25-26 and 26-27 quantities |

Source rows are accessible from each customer's details and each imported child record. The imported evidence screens are read-only. Their raw fields remain grouped to avoid inventing pairings across multiline cells. No technical product master, RFQ, quotation, order number, testing outcome, owner, customer category, organization type or parent organization has been inferred.

## Import counts

| Entity | Records |
| --- | ---: |
| Customers | 129 |
| Contacts | 157 |
| Regions | 3 |
| Source rows | 129 |
| Fleet groups | 66 |
| Product requirement groups | 97 |
| Sample groups | 39 |
| Seasonal purchase quantity groups | 57 |

The IDs `CL-R005`, etc. are local import identifiers based on the Excel row. They are not ERP customer codes. Similar customer names and shared telephone numbers are not sufficient grounds for merging records. Existing company names that mention a group remain intact; no headquarters/branch relationship is asserted.

## Reconciliation and pending evidence

| Column | Detail sum | Workbook total (row 134) | Difference |
| --- | ---: | ---: | ---: |
| Q: Basecutter seasonal usage | 513,200 | 513,200 | 0 |
| X: 25-26 quantity | 15,030 | 14,240 | 790 |
| Y: 26-27 quantity | 118,400 | 118,400 | 0 |

The imported detail values take precedence over the inconsistent X134 total. The original total is retained in the [audit](customer-list-import-audit.json). This is a discrepancy in the source, not a corrected or approved business total.

There are 24 rows with unequal contact field lengths. Names are imported individually; a title, telephone or LINE field is attached only when that column has exactly the same number of nonblank entries as the names. Unmatched content remains available in the source record. One row contains purchase specification/date without a quantity, retained in the source record without inferring a season. These are listed in the audit.

Dates remain raw, including month-only dates, malformed strings and Excel serials. Sample existence does not imply a successful test. Column Y is a next-season quantity with no dedicated specification or date column; W/Z are not copied onto it. Quantities are source history, not validated ERP sales orders or revenue. Totals and calculation notes below row 133 are retained in the audit and are excluded from customer records.

## Local use

Open the normal CRM launcher in the parent workspace or use `npm run dev:demo -- --port 5180 --strictPort`. The Customers menu lists imported companies. Open a customer to see its related fleet, requirements, samples, seasonal quantities and source row. The sidebar also provides dedicated imported-evidence lists.

The imported baseline is saved in [customerList.json](../../src/ddc/data/customerList.json) and reloads every time the local application starts. **Interactive screen edits are session-only in the existing FakeRest mode.** This change does not turn demo authentication into production authentication or create a shared persistent team database. The original synthetic generator remains available for tests, but its operational records are not mixed with imported customers.

To regenerate the baseline after a revised source is approved, run `python scripts/import-customer-list.py "C:/Users/peace/Downloads/Customer List.xlsx"` (requires `openpyxl`). The script rewrites the normalized baseline and audit, using deterministic source-row identifiers. Rebuilding the local bundle is required when serving the production preview.

## Database support

[Migration](../../supabase/migrations/20261125085937_ddc_customer_list_relationships.sql) adds five evidence tables. Customer and requirement relationships use foreign keys, including composite source/company and requirement/company keys. Authenticated clients have SELECT access through the existing customer RLS policies. Client writes are not granted; backend import writes use the service role. No migration has been applied to a live database during this task.

References: [Supabase RLS](https://supabase.com/docs/guides/database/postgres/row-level-security), [PostgreSQL foreign keys](https://www.postgresql.org/docs/current/ddl-constraints.html#DDL-CONSTRAINTS-FK).

## Validation

- 28 focused tests passed across import logic, resource definitions, translations, database schema, foreign keys and evidence access policies.
- TypeScript checks, focused ESLint and the local production build passed.
- All 4,644 raw customer cells were compared against the original workbook. Its SHA-256 still matches the import manifest.
- Headless browser checks matched the expected display content across 674 rendered entries in seven resource screens; company relationship sections, original phone readback and baseline reload passed with no page errors. See [UI verification](customer-list-ui-verification.json). Contact-list checks cover names; unmatched contact fields remain explicitly pending.
- The build still emits warnings about bundle size, Vite configuration compatibility and Tailwind source maps. These do not prevent local use.
