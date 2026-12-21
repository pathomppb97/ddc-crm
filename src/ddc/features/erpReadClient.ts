import { crmFetch } from "@/ddc/providers/viewAs";
export class ErpRequestError extends Error {
  readonly status: number;

  readonly code?: string;

  constructor(status: number, message: string, code?: string) {
    super(message);
    this.status = status;
    this.code = code;
  }

  get serviceSetupFailed() {
    return (
      this.code === "erp_service_not_configured" ||
      this.code === "erp_service_auth_rejected"
    );
  }
}

export async function erpRequest<T>(
  path:
    | `bridge?${string}`
    | "status"
    | "demand"
    | `inventory?${string}`
    | `read?${string}`,
  { signal }: { signal: AbortSignal },
): Promise<T> {
  const response = await crmFetch(`/api/erp/${path}`, {
    method: "GET",
    signal,
    credentials: "same-origin",
    cache: "no-store",
  });
  const payload = await response.json().catch(() => null);
  if (!response.ok || !payload) {
    throw new ErpRequestError(
      response.status,
      typeof payload?.error === "string"
        ? payload.error
        : `HTTP ${response.status}`,
      typeof payload?.code === "string" ? payload.code : undefined,
    );
  }
  return payload as T;
}
