"""Extract the approved customer workbook without guessing multiline relationships."""
import datetime
import hashlib
import json
import pathlib
import re
import sys

import openpyxl

ROOT = pathlib.Path(__file__).resolve().parents[1]
SOURCE = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else pathlib.Path.home() / "Downloads/Customer List.xlsx"
workbook = openpyxl.load_workbook(SOURCE, data_only=True)
sheet = workbook["Requirement"]
tables = {name: [] for name in ["companies", "contacts", "territories", "customer_source_rows", "customer_fleets", "customer_requirements", "customer_samples", "customer_purchase_history"]}
issues = []
region = None

def value(v):
    return v.isoformat() if isinstance(v, (datetime.datetime, datetime.date)) else v

def text(v):
    return str(value(v)).strip() if v is not None else None

def lines(v):
    return [s.strip() for s in str(v or "").splitlines() if s.strip()]

def add(table, **data):
    record = {"id": len(tables[table]) + 1, **data}
    tables[table].append(record)
    return record["id"]

for row_number, cells in enumerate(sheet.values, 1):
    if row_number < 5 or not cells[2] or not isinstance(cells[1], (int, float)):
        continue
    if cells[0]:
        region = text(cells[0])
    if region not in [r["name"] for r in tables["territories"]]:
        add("territories", name=region, code=f"CL-{len(tables['territories']) + 1}", name_en=None, country="TH", parent_id=None, is_active=True)
    territory = next(r["id"] for r in tables["territories"] if r["name"] == region)
    company_id = add("companies", customer_code=f"CL-R{row_number:03}", name=text(cells[2]), legal_name=None,
                     city=text(cells[3]), province=text(cells[4]), phone_number=text(cells[5]), territory_id=territory,
                     country="TH", sales_id=None, parent_company_id=None, org_type=None, category_id=None,
                     lifecycle_status_id=None, email=None, website=None, address=None, zipcode=None,
                     description=f"Customer List.xlsx / Requirement / row {row_number}. Imported source; ownership and organization type pending.",
                     nb_contacts=0, nb_deals=0, created_at=None, updated_at=None)
    source_id = add("customer_source_rows", company_id=company_id, source_file=SOURCE.name,
                    sheet_name=sheet.title, source_row=row_number, region=region, source_sequence=cells[1],
                    raw_cells={openpyxl.utils.get_column_letter(i): value(v) for i, v in enumerate(cells, 1)},
                    review_notes=None)
    common = dict(company_id=company_id, source_id=source_id)
    names = [re.sub(r"^\d+\s*[).]?\s*(?=\D)", "", name).strip() for name in lines(cells[9])]
    columns = [lines(cells[i]) for i in [10, 11, 12]]
    ambiguous = any(col and len(col) != len(names) for col in columns)
    if ambiguous:
        issues.append({"row": row_number, "kind": "contact_alignment", "message": "Contact fields have unequal lengths; names imported, unmatched fields retained only in source row."})
    for index, name in enumerate(names):
        title, phone, line = [col[index] if len(col) == len(names) else None for col in columns]
        add("contacts", company_id=company_id, company_name=text(cells[2]), first_name=name, last_name="",
            title=title, phone_jsonb=[{"number": phone, "type": "Work"}] if phone else [], email_jsonb=[],
            sales_id=None, tags=[], gender=None, has_newsletter=False, nb_tasks=0, avatar=None,
            first_seen=None, last_seen=None, status=None, linkedin_url=None,
            background=f"Customer List.xlsx / Requirement / row {row_number}; LINE: {line or 'Pending'}." + (" Review source contact alignment." if ambiguous else ""),
            custom_fields={"source_row": row_number, "line": line, "review_required": ambiguous})
    if any(cells[i] is not None for i in [6, 7, 8]):
        add("customer_fleets", **common, brands_raw=text(cells[6]), quantities_raw=text(cells[7]), capacity_kton_raw=text(cells[8]))
    for family, indices, sample_indices in [("Basecutter Blade", [13, 14, 15, 16], [17, 18, 19, 20, 21]), ("Chopper Blade", [26, 28, 29, 30], [31, 32, 33, 34, 35])]:
        requirement_values = [cells[i] for i in indices]
        sample_values = [cells[i] for i in sample_indices]
        purchase_exists = family == "Basecutter Blade" and any(cells[i] is not None for i in range(22, 26))
        if not any(v is not None for v in requirement_values + sample_values) and not purchase_exists and not (family == "Chopper Blade" and cells[27] is not None):
            continue
        requirement_id = add("customer_requirements", **common, product_family=family,
                             old_brands_raw=text(requirement_values[0]), specification_raw=text(requirement_values[1]),
                             target_cost_raw=text(requirement_values[2]), seasonal_usage_raw=text(requirement_values[3]),
                             blades_per_machine_raw=text(cells[27]) if family == "Chopper Blade" else None)
        if any(v is not None for v in sample_values):
            add("customer_samples", **common, requirement_id=requirement_id, product_family=family,
                specification_raw=text(sample_values[0]), quantity_raw=text(sample_values[1]), sample_date_raw=text(sample_values[2]),
                testing_date_raw=text(sample_values[3]), customer_pic_raw=text(sample_values[4]))
        if purchase_exists:
            for season, quantity_column in [("25-26", 23), ("26-27", 24)]:
                if cells[quantity_column] is not None:
                    add("customer_purchase_history", **common, requirement_id=requirement_id, season=season,
                        specification_raw=text(cells[22]) if season == "25-26" else None,
                        quantity_raw=text(cells[quantity_column]), sent_date_raw=text(cells[25]) if season == "25-26" else None,
                        review_notes="Source quantities only; PO number unavailable. Multiline values remain grouped; 26-27 has no dedicated specification or date columns.")
            if all(cells[i] is None for i in [23, 24]):
                issues.append({"row": row_number, "kind": "purchase_without_quantity", "message": "Purchase spec/date retained in source row; no season inferred."})
    tables["customer_source_rows"][-1]["review_notes"] = "Contact alignment requires review" if ambiguous else None

for company in tables["companies"]:
    company["nb_contacts"] = sum(c["company_id"] == company["id"] for c in tables["contacts"])

def numeric_sum(column):
    total = 0
    for row in tables["customer_source_rows"]:
        v = row["raw_cells"].get(column)
        if v is None:
            continue
        for part in str(v).splitlines():
            try:
                total += float(part.replace(",", ""))
            except ValueError:
                issues.append({"row": row["source_row"], "kind": f"nonnumeric_{column}", "message": str(v)})
    return total

audit = {"source_file": str(SOURCE), "source_sha256": hashlib.sha256(SOURCE.read_bytes()).hexdigest(),
         "sheet": sheet.title, "counts": {k: len(v) for k, v in tables.items()}, "issues": issues,
         "reconciliation": {c: {"imported_sum": numeric_sum(c), "source_total": value(sheet[f"{c}134"].value)} for c in ["Q", "X", "Y"]},
         "excluded_rows": [{"row": i, "cells": {openpyxl.utils.get_column_letter(j): value(v) for j, v in enumerate(r, 1) if v is not None}}
                           for i, r in enumerate(sheet.values, 1) if i >= 5 and not (r[2] and isinstance(r[1], (int, float))) and any(v is not None for v in r)]}
output = ROOT / "src/ddc/data/customerList.json"
output.parent.mkdir(parents=True, exist_ok=True)
output.write_text(json.dumps({"source_sha256": audit["source_sha256"], "tables": tables}, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
audit_path = ROOT / "docs/ddc/customer-list-import-audit.json"
audit_path.write_text(json.dumps(audit, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
print(json.dumps({"counts": audit["counts"], "reconciliation": audit["reconciliation"], "issues": len(issues)}, ensure_ascii=False))
