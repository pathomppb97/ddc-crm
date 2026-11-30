import { describe, expect, it } from "vitest";
import fakeRestDataProvider from "ra-data-fakerest";
import { withLifecycleCallbacks } from "ra-core";
import {
  createFakeRestDdcCallbacks,
  createFakeRestDdcMethods,
} from "./fakerestDdc";

const buildProvider = () => {
  const db = {
    sales: [
      {
        id: 1,
        first_name: "Admin",
        last_name: "DDC",
        administrator: true,
        role_key: "super_admin",
        disabled: false,
      },
    ],
    role_permissions: [],
    approval_rules: [
      {
        id: 1,
        currency: "THB",
        min_amount: 0,
        max_amount: null,
        approver_role_key: "sales_manager",
        is_active: true,
        sort_order: 1,
      },
    ],
    products: [
      {
        id: 10021,
        part_number: "1DD17004",
        name: "ลูกกลิ้งโซ่สะพาน CAMECO",
        uom: "pcs",
      },
      {
        id: 10028,
        part_number: "1DD17610",
        name: "Base Cutter Shear Plate FG10",
        uom: "set",
      },
    ],
    companies: [{ id: 1, name: "โรงงานน้ำตาลตัวอย่าง" }],
    rfqs: [
      { id: 1, rfq_no: "RFQ-2026-00001", company_id: 1, status: "registered" },
    ],
    rfq_items: [
      {
        id: 11,
        rfq_id: 1,
        line_no: 1,
        product_id: 10021,
        description: "1DD17004 ลูกกลิ้งโซ่สะพาน CAMECO",
        quantity: 10,
        uom: "pcs",
      },
    ],
    quotations: [
      {
        id: 1,
        quotation_no: "QT-2026-00001",
        company_id: 1,
        rfq_id: 1,
        currency: "THB",
        status: "draft",
        revision: 0,
        total_amount: 0,
      },
    ],
    quotation_items: [],
    quotation_approvals: [],
    notifications: [],
    audit_log: [],
  };
  const getUser = () => db.sales[0];
  const base = fakeRestDataProvider(db, false, 0);
  const provider = withLifecycleCallbacks(
    base,
    createFakeRestDdcCallbacks(getUser),
  );
  const methods = createFakeRestDdcMethods(provider, getUser);
  return { provider, methods };
};

describe("quotation_items customer data integrity", () => {
  it("auto-fills description/uom from product, recomputes total on create & delete, and rejects duplicate line_no", async () => {
    const { provider } = buildProvider();

    const line1 = await provider.create("quotation_items", {
      data: {
        quotation_id: 1,
        line_no: 1,
        product_id: 10021,
        rfq_item_id: 11,
        quantity: 10,
        unit_price: 3800,
        discount_percent: 5,
      },
    });
    expect(line1.data.description).toBe("1DD17004 ลูกกลิ้งโซ่สะพาน CAMECO");
    expect(line1.data.uom).toBe("pcs");
    expect(line1.data.line_total).toBe(36100);

    let qt = await provider.getOne("quotations", { id: 1 });
    expect(qt.data.total_amount).toBe(36100);

    // Reject duplicate line_no on same quotation
    await expect(
      provider.create("quotation_items", {
        data: {
          quotation_id: 1,
          line_no: 1,
          product_id: 10028,
          description: "Duplicate line",
          quantity: 2,
          uom: "set",
          unit_price: 500,
        },
      }),
    ).rejects.toThrow(/Line number 1 already exists/);

    const line2 = await provider.create("quotation_items", {
      data: {
        quotation_id: 1,
        line_no: 2,
        product_id: 10028,
        description: "1DD17610 Base Cutter Shear Plate FG10",
        quantity: 2,
        uom: "set",
        unit_price: 500,
        discount_percent: 0,
      },
    });

    qt = await provider.getOne("quotations", { id: 1 });
    expect(qt.data.total_amount).toBe(37100);

    // Deleting line2 must recalculate total_amount back to 36100 (never leave stale total)
    await provider.delete("quotation_items", {
      id: line2.data.id,
      previousData: line2.data,
    });
    qt = await provider.getOne("quotations", { id: 1 });
    expect(qt.data.total_amount).toBe(36100);
  });

  it("blocks invalid numeric inputs and blocks deleting lines of a submitted/locked quotation", async () => {
    const { provider, methods } = buildProvider();

    await expect(
      provider.create("quotation_items", {
        data: {
          quotation_id: 1,
          line_no: 1,
          description: "Bad qty",
          quantity: 0,
          uom: "pcs",
          unit_price: 100,
        },
      }),
    ).rejects.toThrow(/Quantity must be greater than 0/);

    await expect(
      provider.create("quotation_items", {
        data: {
          quotation_id: 1,
          line_no: 1,
          description: "Bad discount",
          quantity: 1,
          uom: "pcs",
          unit_price: 100,
          discount_percent: 120,
        },
      }),
    ).rejects.toThrow(/Discount percent must be between 0 and 100/);

    const line1 = await provider.create("quotation_items", {
      data: {
        quotation_id: 1,
        line_no: 1,
        product_id: 10021,
        quantity: 5,
        unit_price: 1000,
        discount_percent: 0,
      },
    });

    await methods.submitQuotation(1);

    await expect(
      provider.delete("quotation_items", {
        id: line1.data.id,
        previousData: line1.data,
      }),
    ).rejects.toThrow(/locked in status pending_approval/);
  });
});
