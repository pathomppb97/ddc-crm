import { testDataProvider, type DataProvider } from "ra-core";
import { describe, expect, it, vi } from "vitest";
import { hasQuoteQuantity, saveQuotationLines } from "./quotationBatch";

const line = {
  description: "Part",
  product_id: 4,
  quantity: 2,
  uom: "pcs",
  unit_price: 10,
  discount_percent: 0,
  notes: null,
};

function fixture(
  existing: { id: number; line_no: number; rfq_item_id?: number }[] = [],
) {
  const commit = vi.fn();
  const create = vi.fn(
    async (_resource: string, { data }: { data: Record<string, unknown> }) => ({
      data: { ...data, id: 11 },
    }),
  );
  const tx = Object.assign(testDataProvider(), {
    create,
    getList: async () => ({ data: existing, total: existing.length }),
  });
  const provider = Object.assign(testDataProvider(), {
    async runWorkspaceTransaction<T>(work: (tx: DataProvider) => Promise<T>) {
      const result = await work(tx);
      commit();
      return result;
    },
  });
  return { provider, create, commit };
}

describe("Quotation batch persistence", () => {
  it("validates every quantity before creating the first line", async () => {
    for (const value of [
      null,
      undefined,
      "",
      false,
      0,
      -1,
      Infinity,
      "invalid",
    ])
      expect(hasQuoteQuantity(value)).toBe(false);
    expect(hasQuoteQuantity("2.5")).toBe(true);
    const { provider, create, commit } = fixture();
    await expect(
      saveQuotationLines(provider, 12, 0, [line, { ...line, quantity: 0 }]),
    ).rejects.toThrow("positive quantity");
    expect(create).not.toHaveBeenCalled();
    expect(commit).not.toHaveBeenCalled();
  });
  it("assigns consecutive line numbers and commits a complete RFQ import once", async () => {
    const { provider, create, commit } = fixture([{ id: 101, line_no: 5 }]);
    await saveQuotationLines(provider, 12, 5, [
      { ...line, rfq_item_id: 51 },
      { ...line, rfq_item_id: 52 },
    ]);
    expect(
      create.mock.calls.map(([, args]) => [
        args.data.quotation_id,
        args.data.line_no,
        args.data.rfq_item_id,
      ]),
    ).toEqual([
      [12, 6, 51],
      [12, 7, 52],
    ]);
    expect(commit).toHaveBeenCalledTimes(1);
  });
  it("rejects a failed second line without a commit", async () => {
    const { provider, create, commit } = fixture();
    create
      .mockResolvedValueOnce({ data: { id: 1 } })
      .mockRejectedValueOnce(new Error("Row failed"));
    await expect(
      saveQuotationLines(provider, 12, 0, [line, line]),
    ).rejects.toThrow("Row failed");
    expect(commit).not.toHaveBeenCalled();
  });
  it("detects an existing RFQ line and stale quotation numbering before insertion", async () => {
    const { provider, create } = fixture([
      { id: 1, line_no: 3, rfq_item_id: 8 },
    ]);
    await expect(saveQuotationLines(provider, 12, 0, [line])).rejects.toThrow(
      "changed",
    );
    await expect(
      saveQuotationLines(provider, 12, 3, [{ ...line, rfq_item_id: 8 }]),
    ).rejects.toThrow("changed");
    expect(create).not.toHaveBeenCalled();
  });
});
