import { crmFetch, readCrmJson } from "@/ddc/providers/viewAs";
import type { FulfillmentOrder } from "@/ddc/domain/fulfillment";

export interface FulfillmentRecord {
  id: string;
  revision: number;
  ownerId: number;
  updatedAt: string;
  updatedBy: string;
  canEdit: boolean;
  canApprove: boolean;
  submittedBy: number | null;
  data: FulfillmentOrder;
}

export type TestOrder = {
  so: string;
  reference: string;
  checkedAt: string;
  forecastId: string | null;
  companyId: string | null;
  customer: string | null;
  forecast: number | null;
  seller: string | null;
  salesAdmin: string | null;
  manager: string | null;
  confirmedAt: string | null;
  approvedAt: string | null;
  account: string;
  item: string;
  qty: number;
  unit: string;
  receipt: string;
  status: string;
  lineStatus: string;
  actual?: number;
  sourceForecast?: number;
};
export interface RegisterResponse {
  testOrders?: TestOrder[];
  records: FulfillmentRecord[];
  permissions: { create: boolean; requestOnly?: boolean };
  actorId: number;
  nextAfter: string | null;
}

export interface HistoryEntry {
  revision: number;
  action: string;
  actor: string;
  at: string;
  data: FulfillmentOrder;
  reason: string | null;
}

export class RegisterError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly code?: string,
  ) {
    super(message);
  }
}

export async function fulfillmentRequest<T>(
  path: string,
  options: {
    method?: "POST" | "PUT";
    body?: object;
    signal?: AbortSignal;
  } = {},
): Promise<T> {
  const response = await crmFetch(`/api/crm/fulfillment${path}`, {
    method: options.method ?? "GET",
    credentials: "same-origin",
    cache: "no-store",
    signal: options.signal,
    headers: {
      Accept: "application/json",
      ...(options.body && { "Content-Type": "application/json" }),
    },
    body: options.body ? JSON.stringify(options.body) : undefined,
  });
  const result = await readCrmJson(response).catch(() => null);
  if (!response.ok || !result) {
    throw new RegisterError(
      response.status,
      result?.error || `HTTP ${response.status}`,
      result?.code,
    );
  }
  return result as T;
}

export async function readRegister(
  signal: AbortSignal,
): Promise<RegisterResponse> {
  const first = await fulfillmentRequest<RegisterResponse>("", { signal });
  const indexed = new Map(first.records.map((record) => [record.id, record]));
  const seen = new Set<string>();
  let after = first.nextAfter;
  while (after) {
    if (seen.has(after)) throw new Error("Repeated order cursor");
    seen.add(after);
    const next = await fulfillmentRequest<RegisterResponse>(
      `?after=${encodeURIComponent(after)}`,
      { signal },
    );
    for (const record of next.records) indexed.set(record.id, record);
    after = next.nextAfter;
  }
  return {
    ...first,
    records: [...indexed.values()].sort((a, b) =>
      b.updatedAt.localeCompare(a.updatedAt),
    ),
    nextAfter: null,
  };
}
