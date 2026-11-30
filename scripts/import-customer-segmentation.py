"""Extract the customer directory evidence from the 2026 segmentation workbook."""

import argparse
from hashlib import sha256
from io import BytesIO
import json
from pathlib import Path
import re

from openpyxl import load_workbook


def extract(path: Path) -> dict:
    content = path.read_bytes()
    workbook = load_workbook(BytesIO(content), read_only=True, data_only=True)
    sheets = {
        "active": ("02_All_Customers_Detail", 4, 51),
        "openOrders": ("04_Open_SO_Pipeline", 4, 21),
        "inactive": ("05_Inactive_and_New", 24, 33),
    }
    result = {
        "file": path.name,
        "sha256": sha256(content).hexdigest(),
        "sheets": {},
    }
    try:
        for section, (sheet_name, header_row, last_row) in sheets.items():
            sheet = workbook[sheet_name]
            values = list(sheet.iter_rows(min_row=header_row, max_row=last_row, values_only=True))
            headers = list(values[0])
            while headers and headers[-1] is None:
                headers.pop()
            if not headers or len(set(headers)) != len(headers) or None in headers:
                raise ValueError(f"Missing or duplicate headers in {sheet_name}")
            records = []
            for offset, row in enumerate(values[1:], start=1):
                if type(row[0]) is not int or row[0] != offset or not row[1] or not row[2]:
                    raise ValueError(f"Unexpected customer row in {sheet_name}:{header_row + offset}")
                if section != "inactive" and not re.fullmatch(r"[A-Z0-9]+(?:\s*,\s*[A-Z0-9]+)*", row[1]):
                    raise ValueError(f"Unexpected ERP code in {sheet_name}:{header_row + offset}")
                records.append({"row": header_row + offset, "cells": list(row[:len(headers)])})
            result["sheets"][section] = {"sheet": sheet_name, "headers": headers, "records": records}
    finally:
        workbook.close()
    return result


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("workbook", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    data = extract(args.workbook)
    args.output.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(data["sha256"], {key: len(value["records"]) for key, value in data["sheets"].items()})
