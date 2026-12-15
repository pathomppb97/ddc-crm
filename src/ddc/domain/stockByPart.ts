import {
  bangkokToday,
  summarizeFulfillment,
  type FulfillmentOrder,
} from "./fulfillment";

export interface StockOrder {
  id: string;
  data: FulfillmentOrder;
}

export interface StockOrderLine {
  orderId: string;
  orderNo: string;
  lineId: string;
  orderedQty: number;
  toShipQty: number;
  reservedQty: number | null;
  shortageQty: number | null;
  onHandQty: number | null;
  stockLocation: string | null;
  stockAsOf: string | null;
}

function total(quantities: number[]): number {
  return (
    quantities.reduce((sum, value) => sum + Math.round(value * 1000), 0) / 1000
  );
}

function summarizeObservedStock(lines: StockOrderLine[]) {
  const scopes = new Map<
    string | null,
    { date: string; values: Set<number>; observations: number }
  >();
  for (const line of lines) {
    if (line.onHandQty === null || !line.stockAsOf) continue;
    let latest = scopes.get(line.stockLocation);
    if (!latest || line.stockAsOf > latest.date) {
      latest = { date: line.stockAsOf, values: new Set(), observations: 0 };
      scopes.set(line.stockLocation, latest);
    }
    if (latest.date === line.stockAsOf) {
      latest.values.add(line.onHandQty);
      latest.observations++;
    }
  }
  const locations = [...scopes]
    .map(([location, latest]) => ({
      location,
      date: latest.date,
      observations: latest.observations,
      conflict: latest.values.size > 1,
      quantity: latest.values.size === 1 ? [...latest.values][0] : null,
    }))
    .sort(
      (a, b) =>
        b.date.localeCompare(a.date) ||
        (a.location ?? "").localeCompare(b.location ?? ""),
    );
  return {
    locations,
    quantity: locations.length === 1 ? locations[0].quantity : null,
    conflict: locations.some((location) => location.conflict),
  };
}

export function stockByPart(
  orders: readonly StockOrder[],
  today = bangkokToday(),
) {
  const groups = new Map<
    string,
    { partNumber: string; unit: string; lines: StockOrderLine[] }
  >();
  for (const { id, data } of orders) {
    const summary = summarizeFulfillment(data, today);
    data.lines.forEach((line, index) => {
      const partNumber = line.partNumber.trim();
      const unit = line.unit.trim();
      const key = JSON.stringify([partNumber, unit]);
      let group = groups.get(key);
      if (!group) {
        group = { partNumber, unit, lines: [] };
        groups.set(key, group);
      }
      const balance = summary.lines[index];
      group.lines.push({
        orderId: id,
        orderNo: data.orderNo,
        lineId: line.id,
        orderedQty: line.orderedQty,
        toShipQty: balance.toShipQty,
        reservedQty: balance.reservedRemainingQty,
        shortageQty: balance.shortageQty,
        onHandQty: line.onHandQty,
        stockLocation: line.stockLocation?.trim() || null,
        stockAsOf: line.stockAsOf,
      });
    });
  }
  return [...groups.entries()]
    .map(([key, { partNumber, unit, lines }]) => {
      const known = lines.filter(
        (line) => line.shortageQty !== null && line.reservedQty !== null,
      );
      return {
        key,
        partNumber,
        unit,
        lines,
        orderCount: new Set(lines.map((line) => line.orderId)).size,
        orderedQty: total(lines.map((line) => line.orderedQty)),
        toShipQty: total(lines.map((line) => line.toShipQty)),
        reservedKnownQty: known.length
          ? total(known.map((line) => line.reservedQty!))
          : null,
        shortageKnownQty: known.length
          ? total(known.map((line) => line.shortageQty!))
          : null,
        unknownAllocationLines: lines.length - known.length,
        stock: summarizeObservedStock(lines),
      };
    })
    .sort(
      (a, b) =>
        a.partNumber.localeCompare(b.partNumber) ||
        a.unit.localeCompare(b.unit),
    );
}
