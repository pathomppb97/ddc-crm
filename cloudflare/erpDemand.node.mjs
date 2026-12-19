import assert from "node:assert/strict";
import { test } from "node:test";
import {
  readInventory,
  readCatalogDemand,
  validDemandItems,
} from "./erpDemand.ts";

const line = (item, salesId, remain, unit = "EA") => ({
  SysDataAreaId: "ddc",
  ItemId: item,
  SalesId: salesId,
  LineNum: 1,
  SalesUnit: unit,
  RemainSalesPhysical: remain,
});
const onHand = (item, dim, qty) => ({
  dataAreaId: "ddc",
  ItemNumber: item,
  InventoryDimensionId: dim,
  PhysicalInventoryQuantity: qty,
});

function upstream(t, handler) {
  const calls = [];
  t.mock.method(globalThis, "fetch", async (url, init) => {
    assert.equal(init.method, "GET");
    assert.equal(url.searchParams.get("cross-company"), "true");
    calls.push(url);
    return Response.json({ value: handler(url) });
  });
  return calls;
}

test("sums backorder remain and on-hand per item; unknown stock stays null", async (t) => {
  const calls = upstream(t, (url) =>
    url.pathname === "/data/SalesLineCDREntities"
      ? [line("A", "SO1", 9000), line("A", "SO2", "0.5"), line("B", "SO3", 4)]
      : url.pathname === "/data/DVReleasedProducts"
        ? [
            { dataAreaId: "ddc", ItemNumber: "A", ProductName: "Blade A" },
            {
              dataAreaId: "ddc",
              ItemNumber: "B",
              ProductName: "(ยกเลิก) Gear B",
            },
          ]
        : [onHand("A", "D1", 3000), onHand("A", "D2", 5)],
  );
  const rows = await readCatalogDemand(
    "tok",
    ["A", "B"],
    AbortSignal.timeout(5000),
  );
  assert.deepEqual(rows, [
    {
      itemNumber: "A",
      backorder: "9000.5",
      units: ["EA"],
      salesOrders: 2,
      stock: "3005",
      shortage: "5995.5",
      erpName: "Blade A",
      cancelled: false,
    },
    {
      itemNumber: "B",
      backorder: "4",
      units: ["EA"],
      salesOrders: 1,
      stock: null,
      shortage: null,
      erpName: "(ยกเลิก) Gear B",
      cancelled: true,
    },
  ]);
  const demand = calls.find((u) => u.pathname === "/data/SalesLineCDREntities");
  assert.match(
    demand.searchParams.get("$filter"),
    /SalesStatus'Backorder' and \(ItemId eq 'A' or ItemId eq 'B'\)$/,
  );
});

test("splits items into chunks and pages with $skip", async (t) => {
  const items = Array.from({ length: 16 }, (_, i) => `I${i}`);
  const calls = upstream(t, (url) => {
    const skip = Number(url.searchParams.get("$skip") ?? 0);
    if (url.pathname !== "/data/SalesLineCDREntities" || skip > 0) return [];
    return url.searchParams.get("$filter").includes("'I0'")
      ? Array.from({ length: 1000 }, () => line("I0", "SO", 1))
      : [];
  });
  const rows = await readCatalogDemand("tok", items, AbortSignal.timeout(5000));
  assert.equal(rows[0].backorder, "1000");
  // 2 chunks x 3 entities, plus one continuation for the full first page.
  assert.equal(calls.length, 7);
  assert.equal(rows[0].erpName, null);
  assert.ok(calls.some((u) => u.searchParams.get("$skip") === "1000"));
});

test("only plain item codes reach the OData filter", () => {
  assert.deepEqual(
    validDemandItems([
      "1DD05009",
      "1DD05009",
      "x' or 1 eq 1",
      "",
      5,
      null,
      "A B",
    ]),
    ["1DD05009"],
  );
});

test("order inventory uses only inventory, separates FG, zero and absent dimensions", async (t) => {
  const calls = upstream(t, () => [
    {
      ...onHand("P1", "a", "10"),
      WarehouseId: "FG",
      AvailablePhysicalQuantity: 8,
    },
    {
      ...onHand("P1", "b", "3"),
      WarehouseId: "EN",
      AvailablePhysicalQuantity: "3",
    },
    {
      ...onHand("P2", "c", "0"),
      WarehouseId: "FG",
      AvailablePhysicalQuantity: "0",
    },
  ]);
  const rows = await readInventory(
    "test",
    ["P1", "P2", "P3"],
    new AbortController().signal,
  );
  assert.equal(calls.length, 1);
  assert.equal(calls[0].pathname, "/data/DDCInventOnHandDetails");
  assert.equal(rows[0].stock, "13");
  assert.equal(rows[0].available, "11");
  assert.equal(rows[0].fg, "10");
  assert.equal(rows[0].fgAvailable, "8");
  assert.equal(rows[1].stock, "0");
  assert.equal(rows[2].stock, null);
});
