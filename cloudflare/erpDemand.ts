import { ErpMcpError } from "./erpMcp.ts";
import { decimal, odataGet, quantity, type Entity } from "./erpOData.ts";

// Catalog item numbers are interpolated into an OData literal, so only plain
// codes are accepted (no quotes, spaces or operators).
const ITEM_PATTERN = /^[A-Za-z0-9._-]{1,40}$/;
export const MAX_DEMAND_ITEMS = 100;
const ITEMS_PER_REQUEST = 15;
const ROWS_PER_PAGE = 1000;
const MAX_PAGES_PER_CHUNK = 20;

export interface ItemDemand {
  itemNumber: string;
  /** Sum of RemainSalesPhysical on Backorder lines (DDC open-demand rule). */
  backorder: string;
  units: string[];
  salesOrders: number;
  /** Physical on-hand across all dimensions, or null when ERP has no on-hand rows. */
  stock: string | null;
  /** backorder - stock, or null when stock is unknown. */
  shortage: string | null;
  /** D365 ProductName (the master name), or null when the item is not released in ddc. */
  erpName: string | null;
  /** True when D365 marks the product cancelled with the "(ยกเลิก)" name prefix. */
  cancelled: boolean;
}

/** DDC marks discontinued products in D365 by prefixing ProductName. */
export const CANCELLED_PREFIX = "(ยกเลิก)";

export function validDemandItems(items: unknown[]): string[] {
  const unique = [
    ...new Set(
      items.filter(
        (item): item is string =>
          typeof item === "string" && ITEM_PATTERN.test(item),
      ),
    ),
  ];
  return unique.slice(0, MAX_DEMAND_ITEMS);
}

function orFilter(field: string, items: string[]): string {
  return "(" + items.map((item) => `${field} eq '${item}'`).join(" or ") + ")";
}

async function readAll(
  load: (top: number, skip: number) => Promise<Entity[]>,
): Promise<Entity[]> {
  const rows: Entity[] = [];
  for (let page = 0; page < MAX_PAGES_PER_CHUNK; page++) {
    const batch = await load(ROWS_PER_PAGE, rows.length);
    rows.push(...batch);
    if (batch.length < ROWS_PER_PAGE) return rows;
  }
  throw new ErpMcpError(
    503,
    "erp_demand_scan_limit",
    "ERP returned more demand rows than one read allows.",
  );
}

function text(row: Entity, field: string, max = 64): string {
  const value = row[field];
  if (typeof value !== "string" || value.length > max)
    throw new ErpMcpError(
      502,
      "erp_odata_contract",
      "ERP returned an unexpected OData response.",
    );
  return value;
}

export async function readCatalogDemand(
  accessToken: string,
  items: string[],
  signal: AbortSignal,
): Promise<ItemDemand[]> {
  const backorder = new Map<string, bigint>();
  const units = new Map<string, Set<string>>();
  const orders = new Map<string, Set<string>>();
  const stock = new Map<string, bigint>();
  const names = new Map<string, string>();
  const wanted = new Set(items);
  for (let i = 0; i < items.length; i += ITEMS_PER_REQUEST) {
    const chunk = items.slice(i, i + ITEMS_PER_REQUEST);
    const [lines, onHand, products] = await Promise.all([
      readAll((top, skip) =>
        odataGet(accessToken, signal, {
          set: "SalesLineCDREntities",
          companyField: "SysDataAreaId",
          filter:
            "SysDataAreaId eq 'ddc' and SalesStatus eq Microsoft.Dynamics.DataEntities.SalesStatus'Backorder' and " +
            orFilter("ItemId", chunk),
          fields: [
            "SysDataAreaId",
            "ItemId",
            "SalesId",
            "LineNum",
            "SalesUnit",
            "RemainSalesPhysical",
          ],
          order: ["SalesId", "LineNum"],
          top,
          skip,
        }),
      ),
      readAll((top, skip) =>
        odataGet(accessToken, signal, {
          set: "DDCInventOnHandDetails",
          filter: "dataAreaId eq 'ddc' and " + orFilter("ItemNumber", chunk),
          fields: [
            "dataAreaId",
            "ItemNumber",
            "InventoryDimensionId",
            "PhysicalInventoryQuantity",
          ],
          order: ["ItemNumber", "InventoryDimensionId"],
          top,
          skip,
        }),
      ),
      readAll((top, skip) =>
        odataGet(accessToken, signal, {
          set: "DVReleasedProducts",
          filter: "dataAreaId eq 'ddc' and " + orFilter("ItemNumber", chunk),
          fields: ["dataAreaId", "ItemNumber", "ProductName"],
          order: ["ItemNumber"],
          top,
          skip,
        }),
      ),
    ]);
    for (const product of products) {
      const item = text(product, "ItemNumber");
      if (wanted.has(item)) names.set(item, text(product, "ProductName", 200));
    }
    for (const line of lines) {
      const item = text(line, "ItemId");
      if (!wanted.has(item)) continue;
      backorder.set(
        item,
        (backorder.get(item) ?? 0n) + decimal(line.RemainSalesPhysical),
      );
      units.set(
        item,
        (units.get(item) ?? new Set()).add(text(line, "SalesUnit")),
      );
      orders.set(
        item,
        (orders.get(item) ?? new Set()).add(text(line, "SalesId")),
      );
    }
    for (const row of onHand) {
      const item = text(row, "ItemNumber");
      if (!wanted.has(item)) continue;
      stock.set(
        item,
        (stock.get(item) ?? 0n) + decimal(row.PhysicalInventoryQuantity),
      );
    }
  }
  return items.map((itemNumber) => {
    const open = backorder.get(itemNumber) ?? 0n;
    const onHand = stock.get(itemNumber);
    const erpName = names.get(itemNumber) ?? null;
    return {
      itemNumber,
      backorder: quantity(open),
      units: [...(units.get(itemNumber) ?? [])].sort(),
      salesOrders: orders.get(itemNumber)?.size ?? 0,
      stock: onHand === undefined ? null : quantity(onHand),
      shortage: onHand === undefined ? null : quantity(open - onHand),
      erpName,
      cancelled: erpName?.startsWith(CANCELLED_PREFIX) ?? false,
    };
  });
}

// Inventory is independent of sales-line and released-product permissions.
export async function readInventory(
  token: string,
  items: string[],
  signal: AbortSignal,
) {
  const totals: ReturnType<typeof summarizeInventory> = [];
  for (let i = 0; i < items.length; i += ITEMS_PER_REQUEST) {
    const chunk = items.slice(i, i + ITEMS_PER_REQUEST);
    const rows = await readAll((top, skip) =>
      odataGet(token, signal, {
        set: "DDCInventOnHandDetails",
        filter: "dataAreaId eq 'ddc' and " + orFilter("ItemNumber", chunk),
        fields: [
          "dataAreaId",
          "ItemNumber",
          "InventoryDimensionId",
          "WarehouseId",
          "PhysicalInventoryQuantity",
          "AvailablePhysicalQuantity",
        ],
        order: ["ItemNumber", "InventoryDimensionId"],
        top,
        skip,
      }),
    );
    totals.push(...summarizeInventory(chunk, rows));
  }
  return totals;
}
export function summarizeInventory(items: string[], rows: Entity[]) {
  const balances = new Map<
    string,
    {
      physical: bigint;
      available: bigint;
      fg: bigint;
      fgAvailable: bigint;
      hasFg: boolean;
    }
  >();
  for (const row of rows) {
    const id = text(row, "ItemNumber");
    if (!items.includes(id)) continue;
    const value = balances.get(id) ?? {
      physical: 0n,
      available: 0n,
      fg: 0n,
      fgAvailable: 0n,
      hasFg: false,
    };
    const physical = decimal(row.PhysicalInventoryQuantity),
      available = decimal(row.AvailablePhysicalQuantity);
    value.physical += physical;
    value.available += available;
    if (row.WarehouseId === "FG") {
      value.fg += physical;
      value.fgAvailable += available;
      value.hasFg = true;
    }
    balances.set(id, value);
  }
  return items.map((itemNumber) => {
    const v = balances.get(itemNumber);
    return {
      itemNumber,
      stock: v ? quantity(v.physical) : null,
      available: v ? quantity(v.available) : null,
      fg: v?.hasFg ? quantity(v.fg) : null,
      fgAvailable: v?.hasFg ? quantity(v.fgAvailable) : null,
    };
  });
}
