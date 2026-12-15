import { CoreAdminContext } from "ra-core";
import { expect, it, vi } from "vitest";
import { render } from "vitest-browser-react";
import type { StockOrder } from "@/ddc/domain/stockByPart";
import { StockByPart } from "./StockByPart";

it("surfaces conflicting reports at the same location and drills through to their source orders", async () => {
  function order(id: string, quantity: number): StockOrder {
    return {
      id,
      data: {
        orderNo: "SO-" + id,
        companyId: "1",
        orderDate: "2026-01-01",
        promisedDate: null,
        etaDate: null,
        stage: "open",
        notes: "",
        prStatus: "not_required",
        prNumber: "",
        poNumber: "",
        shipments: [],
        lines: [
          {
            id: "L1",
            partNumber: "DDC-14",
            unit: "pcs",
            orderedQty: 10,
            allocatedQty: 3,
            onHandQty: quantity,
            stockLocation: "Store A",
            stockAsOf: "2026-01-03",
          },
        ],
      },
    };
  }
  const onOpen = vi.fn();
  const screen = await render(
    <CoreAdminContext>
      <StockByPart
        orders={[order("123", 8), order("456", 9)]}
        onOpen={onOpen}
      />
    </CoreAdminContext>,
  );
  const search = screen.getByRole("searchbox");
  await screen.getByRole("combobox").selectOptions("check");
  await expect.element(screen.getByText("DDC-14 · pcs")).toBeVisible();
  await screen.getByText(/View reports from|ดูแหล่งข้อมูลจาก/).click();
  await expect
    .element(
      screen.getByText(
        /Same-date reports disagree|รายงานวันเดียวกันมียอดต่างกัน/,
      ),
    )
    .toBeVisible();
  await screen.getByRole("button", { name: "SO-456" }).click();
  expect(onOpen).toHaveBeenCalledWith("456");
  await search.fill("Store A");
  await expect.element(screen.getByText("DDC-14 · pcs")).toBeVisible();
  await search.fill("unmatched order");
  await expect
    .element(
      screen.getByText(
        /No parts match these filters|ไม่พบสินค้าที่ตรงกับตัวกรอง/,
      ),
    )
    .toBeVisible();
});
