import { describe, expect, it } from "vitest";
import { agriculture, amount, sumRows } from "../agriculture/data";
import { generateAgricultureData } from "../demo/agricultureData";
import original from "../data/customerList.json";

describe("Agriculture 2027 source import", () => {
  it("preserves all existing customers, contacts and survey evidence", () => {
    const db = generateAgricultureData();
    for (const customer of original.tables.companies) {
      const imported = db.companies.find((row) => row.id === customer.id);
      expect(imported).toMatchObject(customer);
    }
    expect(db.contacts).toEqual(original.tables.contacts);
    expect(db.customer_source_rows).toEqual(
      original.tables.customer_source_rows,
    );
    expect(agriculture.pipeline).toHaveLength(129);
    expect(
      new Set(agriculture.pipeline.map((row) => row.company_id)).size,
    ).toBe(129);
  });

  it("reconciles net invoice revenue and retains credit notes", () => {
    expect(agriculture.actual).toHaveLength(125);
    expect(sumRows(agriculture.actual, "NetRevenue_ExVAT")).toBeCloseTo(
      6285889.6,
      2,
    );
    expect(sumRows(agriculture.actual, "Quantity")).toBe(49473);
    expect(
      agriculture.actual.filter((row) => amount(row.NetRevenue_ExVAT) < 0),
    ).toHaveLength(7);
    for (const row of [...agriculture.actual, ...agriculture.orders]) {
      expect(
        agriculture.tables.companies.some(
          (company) => company.id === row.company_id,
        ),
      ).toBe(true);
      expect(
        agriculture.tables.products.some(
          (product) => product.id === row.product_id,
        ),
      ).toBe(true);
    }
  });

  it("does not turn survey POs or budgets into confirmed deals or ERP orders", () => {
    const db = generateAgricultureData();
    expect(db.deals).toEqual([]);
    expect(db.erp_sales_orders).toEqual([]);
    expect(agriculture.orders).toHaveLength(47);
    expect(
      agriculture.orders.some((row) =>
        String(row.PriceStatus).includes("Unpriced"),
      ),
    ).toBe(true);
    expect(agriculture.tables.products).toHaveLength(47);
    expect(
      agriculture.tables.products.some((row) =>
        String(row.part_number).startsWith("NEW-"),
      ),
    ).toBe(false);
  });

  it("reconciles all monthly quantities and budgets without packing violations", () => {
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
    for (const [name, rows] of Object.entries(agriculture.scenarios)) {
      for (const row of rows) {
        for (const month of months) {
          expect(amount(row[`${month}_Qty`]) % amount(row.Packing_Size)).toBe(
            0,
          );
          expect(
            amount(row[`${month}_Qty`]) * amount(row.Unit_Price_ExVAT),
          ).toBeCloseTo(amount(row[`${month}_Rev`]), 2);
        }
      }
      expect(sumRows(rows, "Total_Annual_Rev")).toBeCloseTo(
        agriculture.validation.scenario_totals[
          name as keyof typeof agriculture.scenarios
        ],
        2,
      );
    }
    expect(
      sumRows(agriculture.customer_plan, "Target_2027_60M_THB"),
    ).toBeCloseTo(60000003.3, 2);
  });

  it("retains source lineage, separates account groups and leaves ownership pending", () => {
    expect(agriculture.source_files.length).toBeGreaterThan(40);
    for (const source of agriculture.source_files)
      expect(source.sha256).toMatch(/^[a-f0-9]{64}$/);
    for (const row of agriculture.actual)
      expect(row.source_row).toBeGreaterThan(1);
    expect(
      agriculture.customer_plan.some((row) => row.company_id === null),
    ).toBe(true);
    const db = generateAgricultureData();
    expect(db.action_items.length).toBeGreaterThanOrEqual(30);
    expect(
      db.action_items.every(
        (row) =>
          typeof row.sales_id === "number" &&
          typeof row.due_date === "string" &&
          /^\d{4}-\d{2}-\d{2}$/.test(row.due_date) &&
          row.status === "open",
      ),
    ).toBe(true);
    expect(agriculture.import_issues).toHaveLength(4);
  });
});
