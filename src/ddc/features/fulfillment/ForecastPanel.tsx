import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useGetList } from "ra-core";
import type { Plan } from "../../domain/fulfillment";
import { fulfillmentRequest } from "./client";
import { useText } from "./presentation";
import { buildGroups, roleOf } from "./requests/groups";
import { NewRequestForm } from "./requests/NewRequestForm";
import { RequestDetail } from "./requests/RequestDetail";
import { RequestList } from "./requests/RequestList";
import type { Queue } from "./requests/types";
import { ActionButton } from "./requests/ui";
import "./requests/requests.css";

export type { Queue } from "./requests/types";

type Props = {
  actor: number;
  create: boolean;
  company: string | null;
  /** Group key of the open request detail (C5 `request`). */
  requestKey?: string | null;
  /** New-request form open (C5 `new=1`) with an optional prefilled item. */
  creating?: boolean;
  item?: string | null;
  navigate: (next: { request?: string | null; creating?: boolean }) => void;
};

/** Request-centric "SO requests" screen: one row per request group. */
export function ForecastPanel({
  actor,
  create,
  company,
  requestKey,
  creating,
  item,
  navigate,
}: Props) {
  const t = useText();
  const cache = useQueryClient();
  const forecasts = useQuery({
    queryKey: ["forecasts", actor],
    queryFn: ({ signal }) =>
      fulfillmentRequest<{ plans: Plan[] }>("/forecasts", { signal }),
    refetchInterval: 60000,
    gcTime: 0,
    retry: false,
  });
  const requests = useQuery({
    queryKey: ["so-requests", actor],
    queryFn: ({ signal }) =>
      fulfillmentRequest<Queue>("/so-requests", { signal }),
    gcTime: 0,
    refetchInterval: 30000,
    retry: false,
  });
  const customers = useGetList("companies", {
    pagination: { page: 1, perPage: 10000 },
    sort: { field: "name", order: "ASC" },
  });
  async function reload() {
    await Promise.all([
      forecasts.refetch(),
      requests.refetch(),
      cache.invalidateQueries({ queryKey: ["fulfillment-register"] }),
      cache.invalidateQueries({ queryKey: ["work-queue"] }),
    ]);
  }
  if (forecasts.isError)
    return (
      <div role="alert" className="my-4 flex flex-wrap items-center gap-3">
        {t("โหลดคำขอไม่ได้", "Requests unavailable")}
        <ActionButton onClick={() => void forecasts.refetch()}>
          {t("ลองใหม่", "Retry")}
        </ActionButton>
      </div>
    );
  if (!forecasts.data) return <p>{t("กำลังโหลด…", "Loading…")}</p>;
  const queue = requests.isError ? undefined : requests.data;
  const role = roleOf(queue);
  const groups = buildGroups(
    forecasts.data.plans.filter(
      (p) => !company || p.data.companyId === company,
    ),
    queue?.requests ?? [],
  );
  const canCreate = create || role === "admin";
  if (creating && canCreate)
    return (
      <section className="my-4">
        <NewRequestForm
          company={company}
          item={item}
          cancel={() => navigate({ creating: false })}
          done={async () => {
            await reload();
            navigate({ creating: false });
          }}
        />
      </section>
    );
  const selected = requestKey
    ? groups.find(
        (g) => g.key === requestKey || g.plans.some((p) => p.id === requestKey),
      )
    : undefined;
  if (selected)
    return (
      <section className="my-4">
        <RequestDetail
          group={selected}
          role={role}
          queue={queue}
          back={() => navigate({ request: null })}
          reload={reload}
          suggested={String(
            customers.data?.find((c) => String(c.id) === selected.companyId)
              ?.custom_fields?.d365_master?.customer_account ?? "",
          )}
        />
      </section>
    );
  return (
    <section className="my-4">
      {requestKey && (
        <p role="status">{t("ไม่พบคำขอนี้", "Request not found")}</p>
      )}
      <RequestList
        groups={groups}
        role={role}
        canCreate={canCreate}
        select={(key) => navigate({ request: key })}
        create={() => navigate({ creating: true })}
      />
    </section>
  );
}
