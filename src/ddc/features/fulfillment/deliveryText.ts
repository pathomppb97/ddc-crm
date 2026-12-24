export function deliveryText(row: {
  delivery_name?: string | null;
  delivery_address?: string | null;
}): string {
  return row.delivery_address
    ? [row.delivery_name, row.delivery_address].filter(Boolean).join(" · ")
    : "—";
}
