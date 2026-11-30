import { describe, expect, it } from "vitest";
import source from "../data/customerList.json";
import audit from "../../../docs/ddc/customer-list-import-audit.json";
import { generateCustomerListData } from "../demo/customerListData";

describe("Customer List source import", () => {
  it("loads the approved source without synthetic customer data", () => {
    const db = generateCustomerListData();
    expect(db.companies).toHaveLength(129);
    expect(db.contacts).toHaveLength(157);
    expect(db.deals).toEqual([]);
    expect(db.rfqs).toEqual([]);
    expect(db.products).toEqual([]);
    expect(db.companies.every((c) => c.sales_id === null)).toBe(true);
    expect(new Set(db.companies.map((c) => c.customer_code)).size).toBe(129);
  });

  it("keeps every child attached to the correct company and source row", () => {
    const tables = source.tables;
    const companies = new Set(tables.companies.map((r) => r.id));
    for (const table of [
      tables.customer_fleets,
      tables.customer_requirements,
      tables.customer_samples,
      tables.customer_purchase_history,
    ]) {
      for (const row of table) {
        expect(companies.has(row.company_id)).toBe(true);
        expect(
          tables.customer_source_rows.find((s) => s.id === row.source_id)
            ?.company_id,
        ).toBe(row.company_id);
      }
    }
    for (const row of [
      ...tables.customer_samples,
      ...tables.customer_purchase_history,
    ])
      expect(
        tables.customer_requirements.find((r) => r.id === row.requirement_id)
          ?.company_id,
      ).toBe(row.company_id);
  });

  it("preserves phone digits and the acknowledged quantity discrepancy", () => {
    const phone = source.tables.contacts.find((c) => c.phone_jsonb.length)
      ?.phone_jsonb[0].number;
    expect(phone).toMatch(/^0/);
    expect(audit.reconciliation.Q.imported_sum).toBe(513200);
    expect(audit.reconciliation.Y.imported_sum).toBe(118400);
    expect(audit.reconciliation.X.imported_sum).toBe(15030);
    expect(audit.reconciliation.X.source_total).toBe(14240);
    expect(
      audit.issues.filter((i) => i.kind === "contact_alignment"),
    ).toHaveLength(24);
  });

  it("does not attach next-season aggregate quantities to previous-season specifications", () => {
    for (const row of source.tables.customer_purchase_history.filter(
      (r) => r.season === "26-27",
    )) {
      expect(row.specification_raw).toBeNull();
      expect(row.sent_date_raw).toBeNull();
    }
  });
});
