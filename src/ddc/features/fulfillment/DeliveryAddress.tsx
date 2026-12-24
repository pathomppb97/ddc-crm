import { useQuery } from "@tanstack/react-query";
import { fulfillmentRequest } from "./client";
import { useText } from "./presentation";
import { deliveryText } from "./deliveryText";

interface DeliveryRow {
  so: string;
  delivery_name?: string | null;
  delivery_address?: string | null;
}

/** Where D365 ships the confirmed SO. Read only: D365 is the only source. */
export function DeliveryAddress({ so }: { so: string }) {
  const t = useText();
  const orders = useQuery({
    queryKey: ["erp-delivery", so],
    queryFn: ({ signal }) =>
      fulfillmentRequest<{ rows: DeliveryRow[] }>(
        "/erp-orders?" + new URLSearchParams({ q: so }),
        { signal },
      ),
    retry: false,
    staleTime: 60000,
    gcTime: 0,
  });
  const row = orders.data?.rows?.find(
    (r) => r.so.toUpperCase() === so.toUpperCase(),
  );
  // Roles without the register, and SOs outside it, show nothing.
  if (!row) return null;
  return (
    <dl className="ff-order-instructions">
      <div>
        <dt>{t("สถานที่จัดส่ง (D365)", "Delivery address (D365)")}</dt>
        <dd>{deliveryText(row)}</dd>
      </div>
    </dl>
  );
}
