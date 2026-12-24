import { useQuery } from "@tanstack/react-query";
import { useGetList } from "ra-core";
import { Link } from "react-router";
import { fulfillmentRequest } from "../fulfillment/client";
import { useText } from "../fulfillment/presentation";

type ErpOrderRow = {
  so: string;
  account: string;
  customer: string;
  status: string;
  receipt: string;
};

type ErpOrderResponse = {
  rows: ErpOrderRow[];
  sync?: { accounts: number; orders: number };
};

/**
 * Surfaces real D365 Production sales orders (117+ synced) and real CRM field
 * intelligence (companies, fleets, blade requirements, purchase history, samples)
 * directly on the Manager Dashboard.
 */
export function RealDataSnapshot({
  actor,
}: {
  actor: string | number | undefined;
}) {
  const t = useText();
  const erpOrders = useQuery({
    queryKey: ["manager-erp-orders-snapshot", actor],
    queryFn: ({ signal }) =>
      fulfillmentRequest<ErpOrderResponse>("/erp-orders?q=&offset=0", {
        signal,
      }),
    enabled: actor != null,
    refetchInterval: 60_000,
    retry: false,
  });

  const companies = useGetList("companies", {
    pagination: { page: 1, perPage: 1 },
  });
  const fleets = useGetList("customer_fleets", {
    pagination: { page: 1, perPage: 1 },
  });
  const reqs = useGetList("customer_requirements", {
    pagination: { page: 1, perPage: 1 },
  });
  const purchases = useGetList("customer_purchase_history", {
    pagination: { page: 1, perPage: 1 },
  });
  const samples = useGetList("customer_samples", {
    pagination: { page: 1, perPage: 1 },
  });

  const rows = erpOrders.data?.rows ?? [];
  const totalSo = erpOrders.data?.sync?.orders ?? rows.length;
  const hasCrmStats =
    (companies.total ?? 0) > 0 ||
    (fleets.total ?? 0) > 0 ||
    (reqs.total ?? 0) > 0;

  if (!rows.length && !hasCrmStats) return null;

  return (
    <section
      className="grid grid-cols-1 gap-4 lg:grid-cols-2"
      aria-label={t("ข้อมูลจริงจาก D365 และฐานลูกค้า", "Live D365 & CRM data")}
    >
      {rows.length > 0 && (
        <div className="rounded-[var(--radius-card)] border border-[var(--color-rule)] bg-[var(--color-cotton)] p-4">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-[var(--color-ink)]">
                {t(
                  "ใบสั่งขายจริงจาก D365 Production (ใบที่เปิดอยู่และ 90 วันล่าสุด)",
                  "D365 Production sales orders (open and last 90 days)",
                )}
              </h2>
              <p className="text-xs text-[var(--color-ink-muted)] tabular-nums">
                {t(
                  `ซิงก์จริง ${totalSo} ใบ · อัปเดตอัตโนมัติทุก 5 นาที`,
                  `${totalSo} synced orders · refreshed every 5 min`,
                )}
              </p>
            </div>
            <Link
              to="/fulfillment?erpOrders=1"
              className="text-xs font-semibold text-[var(--color-brand)] hover:underline"
            >
              {t("ดูทั้งหมด →", "View all →")}
            </Link>
          </div>
          <ul className="divide-y divide-[var(--color-rule)] border-t border-[var(--color-rule)]">
            {rows.slice(0, 5).map((r) => (
              <li
                key={r.so}
                className="flex items-center justify-between gap-2 py-2 text-xs"
              >
                <div className="min-w-0">
                  <span className="font-mono font-semibold text-[var(--color-ink)]">
                    {r.so}
                  </span>{" "}
                  <span className="truncate text-[var(--color-ink-2)]">
                    · {r.customer || r.account}
                  </span>
                </div>
                <span className="shrink-0 rounded-full bg-[var(--color-paper-2)] px-2 py-0.5 font-medium text-[var(--color-ink-2)]">
                  {r.status || "—"}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {hasCrmStats && (
        <div className="rounded-[var(--radius-card)] border border-[var(--color-rule)] bg-[var(--color-cotton)] p-4">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-[var(--color-ink)]">
                {t(
                  "ฐานข้อมูลลูกค้าและภาคสนามจริง",
                  "Real customer & field intelligence",
                )}
              </h2>
              <p className="text-xs text-[var(--color-ink-muted)]">
                {t(
                  "ข้อมูลจริงในระบบ CRM พร้อมใช้งาน",
                  "Verified records available in CRM",
                )}
              </p>
            </div>
            <Link
              to="/companies"
              className="text-xs font-semibold text-[var(--color-brand)] hover:underline"
            >
              {t("เปิดทะเบียนลูกค้า →", "Open customers →")}
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {[
              [t("ลูกค้าทั้งหมด", "Customers"), companies.total ?? 0],
              [t("กองรถตัดอ้อย", "Harvester fleets"), fleets.total ?? 0],
              [t("ความต้องการใบมีด", "Blade demand"), reqs.total ?? 0],
              [t("ประวัติสั่งซื้อ", "Purchase history"), purchases.total ?? 0],
              [t("ตัวอย่างทดสอบ", "Samples & trials"), samples.total ?? 0],
            ].map(([label, count]) => (
              <div
                key={String(label)}
                className="rounded-[var(--radius-input)] border border-[var(--color-rule)] bg-[var(--color-paper)] p-2.5"
              >
                <div className="text-xs text-[var(--color-ink-muted)]">
                  {label}
                </div>
                <div className="text-lg font-bold tabular-nums text-[var(--color-ink)]">
                  {count}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
