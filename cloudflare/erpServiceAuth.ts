// Only this DDC environment may receive an application token from this Worker.
const TENANT_ID = "b9313e4a-150a-4e58-80cc-70b179e603f5";
const TOKEN_URL = `https://login.microsoftonline.com/${TENANT_ID}/oauth2/v2.0/token`;
const SCOPE = "https://ddcthailand.operations.dynamics.com/.default";
const MAX_CACHE_MS = 15 * 60 * 1000;
const RENEW_BEFORE_MS = 60 * 1000;

export interface ErpServiceEnv {
  ERP_TENANT_ID?: string;
  ERP_CLIENT_ID?: string;
  ERP_CLIENT_SECRET?: string;
}

const errors = {
  erp_service_not_configured: [
    503,
    "ERP application credentials are missing or misconfigured.",
  ],
  erp_service_auth_rejected: [
    503,
    "Microsoft Entra rejected the ERP application configuration.",
  ],
  erp_service_auth_unavailable: [
    503,
    "Microsoft Entra is temporarily unavailable.",
  ],
  erp_service_auth_invalid_response: [
    502,
    "Microsoft Entra returned an invalid token response.",
  ],
} as const;

export class ErpServiceAuthError extends Error {
  readonly code: keyof typeof errors;
  readonly status: number;

  constructor(code: keyof typeof errors) {
    const [status, message] = errors[code];
    super(message);
    this.name = "ErpServiceAuthError";
    this.code = code;
    this.status = status;
  }
}

type Credentials = { clientId: string; secret: string };
type Grant = { token: string; usableUntil: number };
type Cache = Credentials & { grant?: Grant; pending?: Promise<string> };
// An isolate serves a single deployed credential set. Rotation replaces the entire slot.
let cache: Cache | undefined;

function credentials(env: ErpServiceEnv): Credentials | undefined {
  const clientId = env.ERP_CLIENT_ID?.trim().toLowerCase();
  if (
    env.ERP_TENANT_ID?.trim().toLowerCase() === TENANT_ID &&
    clientId &&
    /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(clientId) &&
    env.ERP_CLIENT_SECRET?.trim()
  )
    return { clientId, secret: env.ERP_CLIENT_SECRET };
}

export function erpServiceConfigured(env: ErpServiceEnv): boolean {
  return Boolean(credentials(env));
}

function matches(slot: Cache | undefined, config: Credentials): slot is Cache {
  return slot?.clientId === config.clientId && slot.secret === config.secret;
}

async function acquire(config: Credentials): Promise<Grant> {
  const started = Date.now();
  let response: Response;
  try {
    response = await fetch(TOKEN_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        Accept: "application/json",
      },
      body: new URLSearchParams({
        grant_type: "client_credentials",
        scope: SCOPE,
        client_id: config.clientId,
        client_secret: config.secret,
      }).toString(),
      redirect: "manual",
      signal: AbortSignal.timeout(10_000),
    });
  } catch {
    throw new ErpServiceAuthError("erp_service_auth_unavailable");
  }
  if (!response.ok) {
    // A redirect can contain a different destination. Discard its location and body.
    void response.body?.cancel().catch(() => {});
    throw new ErpServiceAuthError(
      [400, 401, 403].includes(response.status)
        ? "erp_service_auth_rejected"
        : "erp_service_auth_unavailable",
    );
  }

  const result = await response
    .json<{
      token_type?: unknown;
      access_token?: unknown;
      expires_in?: unknown;
    } | null>()
    .catch(() => null);
  if (
    typeof result?.token_type !== "string" ||
    result.token_type.toLowerCase() !== "bearer" ||
    typeof result.access_token !== "string" ||
    result.access_token.length > 64 * 1024 ||
    !/^[A-Za-z0-9._~+/-]+=*$/.test(result.access_token) ||
    typeof result.expires_in !== "number" ||
    !Number.isSafeInteger(result.expires_in) ||
    result.expires_in < 1
  )
    throw new ErpServiceAuthError("erp_service_auth_invalid_response");

  const lifetime = Math.min(result.expires_in * 1000, MAX_CACHE_MS);
  const usableUntil =
    started + lifetime - Math.min(RENEW_BEFORE_MS, lifetime / 2);
  if (Date.now() >= usableUntil)
    throw new ErpServiceAuthError("erp_service_auth_unavailable");
  return { token: result.access_token, usableUntil };
}

export async function getErpServiceToken(
  env: ErpServiceEnv,
  ctx?: Pick<ExecutionContext, "waitUntil">,
): Promise<string> {
  const config = credentials(env);
  if (!config) throw new ErpServiceAuthError("erp_service_not_configured");
  if (!matches(cache, config)) cache = { ...config };
  const slot = cache;
  if (slot.grant && slot.grant.usableUntil > Date.now())
    return slot.grant.token;
  if (!slot.pending) {
    slot.grant = undefined;
    slot.pending = acquire(config)
      .then((grant) => {
        slot.grant = grant;
        console.log(
          JSON.stringify({ event: "erp_service_token", status: 200 }),
        );
        return grant.token;
      })
      .catch((error: unknown) => {
        const failure =
          error instanceof ErpServiceAuthError
            ? error
            : new ErpServiceAuthError("erp_service_auth_invalid_response");
        console.warn(
          JSON.stringify({
            event: "erp_service_token",
            status: failure.status,
            code: failure.code,
          }),
        );
        throw failure;
      })
      .finally(() => {
        slot.pending = undefined;
      });
    // Other requests may be waiting even if the request that started this fetch disconnects.
    ctx?.waitUntil(
      slot.pending.then(
        () => {},
        () => {},
      ),
    );
  }
  return slot.pending;
}

export function invalidateErpServiceToken(
  env: ErpServiceEnv,
  rejectedToken: string,
): void {
  const config = credentials(env);
  if (config && matches(cache, config) && cache.grant?.token === rejectedToken)
    cache.grant = undefined;
}
