import { CoreAdminContext } from "ra-core";
import { expect, it } from "vitest";
import { render } from "vitest-browser-react";
import type { TrendDocument } from "../domain/dashboardSalesTrend";
import { ProductRanking } from "./ProductRanking";

const row = (
  partNumber: string,
  itemName: string,
  valueExVat: number,
  customerName: string,
) =>
  ({
    partNumber,
    itemName,
    valueExVat,
    customerName,
    customerCode: customerName,
    unit: "EA",
    quantity: 5,
    openQty: null,
    valuation: "invoiced",
  }) as TrendDocument;

it("opens a product group from the chart, then the buyers of a product", async () => {
  const screen = await render(
    <CoreAdminContext>
      <ProductRanking
        rows={[
          row("B1", "ใบมีดตัดโคนอ้อย 5mm", 300, "Mill"),
          row("F1", "ใบพัดลม CASE", 100, "Farm"),
        ]}
      />
    </CoreAdminContext>,
  );
  await expect.element(screen.getByText("75.0%")).toBeVisible();
  await expect.element(screen.getByText("B1", { exact: true })).toBeVisible();

  document
    .querySelector('circle[data-group="fan"]')!
    .dispatchEvent(new MouseEvent("click", { bubbles: true }));
  await expect
    .element(screen.getByText("B1", { exact: true }))
    .not.toBeInTheDocument();
  await screen.getByText("F1", { exact: true }).click();
  await expect.element(screen.getByText("Farm")).toBeVisible();

  await screen.getByRole("button", { name: /ทุกกลุ่ม|All groups/ }).click();
  await expect.element(screen.getByText("B1", { exact: true })).toBeVisible();
});
