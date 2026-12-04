const DDC_TENANT_ID = "b9313e4a-150a-4e58-80cc-70b179e603f5";
const ERP_SCOPE = "https://ddcthailand.operations.dynamics.com/mcp/mcp.tools";
// These resource identifiers belong to the Dynamics ERP principal in the DDC tenant.
const ERP_DELEGATED_SCOPES = new Set([
  ERP_SCOPE,
  "mcp.tools",
  "https://erp.dynamics.com/mcp/mcp.tools",
  "https://erp.dynamics.com/mcp.tools",
  "00000015-0000-0000-c000-000000000000/mcp.tools",
]);
const FLOW_COOKIE = "__Host-ddc_erp_oauth";
const FLOW_SECONDS = 600;
const MAX_CODE_BYTES = 32 * 1024;
const MAX_GRANT_SECONDS = 3600;
const encoder = new TextEncoder();
const decoder = new TextDecoder();

export interface ErpOAuthEnv {
  DB: D1Database;
  ERP_TENANT_ID?: string;
  ERP_CLIENT_ID?: string;
  ERP_CLIENT_SECRET?: string;
}

type Settings = { clientId: string; clientSecret: string; authority: string };
type Grant = { ciphertext: string; expires: number };
type Flow = { state: string; verifier: string; expires: number };

function settings(env: ErpOAuthEnv): Settings | null {
  const clientId = env.ERP_CLIENT_ID?.trim().toLowerCase();
  if (
    env.ERP_TENANT_ID?.trim().toLowerCase() !== DDC_TENANT_ID ||
    !clientId ||
    !/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(clientId) ||
    !env.ERP_CLIENT_SECRET?.trim()
  )
    return null;
  return {
    clientId,
    clientSecret: env.ERP_CLIENT_SECRET,
    authority: `https://login.microsoftonline.com/${DDC_TENANT_ID}/oauth2/v2.0`,
  };
}

function json(status: number, body: unknown, cookie?: string): Response {
  const headers = new Headers({
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "private, no-store",
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "no-referrer",
  });
  if (cookie) headers.set("Set-Cookie", cookie);
  return new Response(JSON.stringify(body), { status, headers });
}

function checkPost(request: Request): Response | null {
  if (request.method !== "POST") return json(405, { error: "POST required" });
  const url = new URL(request.url);
  if (
    request.headers.get("Origin") !== url.origin ||
    url.protocol !== "https:"
  ) {
    return json(403, { error: "A same-origin HTTPS request is required" });
  }
  return null;
}

function cookie(value: string, seconds: number): string {
  return `${FLOW_COOKIE}=${value}; Path=/; Max-Age=${seconds}; Secure; HttpOnly; SameSite=Strict`;
}

function base64url(bytes: Uint8Array): string {
  return btoa(String.fromCharCode(...bytes))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replace(/=+$/, "");
}

function bytesFromBase64url(value: string): Uint8Array<ArrayBuffer> {
  return Uint8Array.from(
    atob(value.replaceAll("-", "+").replaceAll("_", "/")),
    (c) => c.charCodeAt(0),
  );
}

function randomValue(): string {
  return base64url(crypto.getRandomValues(new Uint8Array(32)));
}

async function digest(value: string): Promise<string> {
  const bytes = await crypto.subtle.digest("SHA-256", encoder.encode(value));
  return base64url(new Uint8Array(bytes));
}

async function encryptionKey(config: Settings, sessionHash: string) {
  const material = await crypto.subtle.importKey(
    "raw",
    encoder.encode(config.clientSecret),
    "HKDF",
    false,
    ["deriveKey"],
  );
  return crypto.subtle.deriveKey(
    {
      name: "HKDF",
      hash: "SHA-256",
      salt: encoder.encode(
        `ddc-erp-oauth-v1|${DDC_TENANT_ID}|${config.clientId}`,
      ),
      info: encoder.encode(sessionHash),
    },
    material,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}

async function seal(
  key: CryptoKey,
  purpose: string,
  plaintext: string,
): Promise<string> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const bytes = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv, additionalData: encoder.encode(purpose) },
    key,
    encoder.encode(plaintext),
  );
  return `${base64url(iv)}.${base64url(new Uint8Array(bytes))}`;
}

async function unseal(
  key: CryptoKey,
  purpose: string,
  value: string,
): Promise<string | null> {
  try {
    const [iv, data, extra] = value.split(".");
    if (extra !== undefined || iv?.length !== 16 || !data) return null;
    const bytes = await crypto.subtle.decrypt(
      {
        name: "AES-GCM",
        iv: bytesFromBase64url(iv),
        additionalData: encoder.encode(purpose),
      },
      key,
      bytesFromBase64url(data),
    );
    return decoder.decode(bytes);
  } catch {
    return null;
  }
}

const epoch = () => Math.floor(Date.now() / 1000);
const asIso = (seconds: number) => new Date(seconds * 1000).toISOString();
const flowPurpose = (url: URL) => `flow|${url.origin}|${ERP_SCOPE}`;
const grantPurpose = (url: URL, expires: number) =>
  `token|${url.origin}|${ERP_SCOPE}|${expires}`;

async function grantFor(
  request: Request,
  env: ErpOAuthEnv,
  sessionHash: string,
) {
  const config = settings(env);
  if (!config) return null;
  const row = await env.DB.prepare(
    "SELECT ciphertext, expires FROM crm_erp_grants WHERE session_hash = ? AND expires > ?",
  )
    .bind(sessionHash, epoch())
    .first<Grant>();
  if (!row) return null;
  const key = await encryptionKey(config, sessionHash);
  const token = await unseal(
    key,
    grantPurpose(new URL(request.url), row.expires),
    row.ciphertext,
  );
  return token
    ? { token, expires: row.expires, ciphertext: row.ciphertext }
    : null;
}

// Call only after the Worker has verified that the CRM session and account are active.
export async function getErpAccessToken(
  request: Request,
  env: ErpOAuthEnv,
  sessionHash: string,
) {
  return (await grantFor(request, env, sessionHash))?.token ?? null;
}

export async function invalidateErpAccessToken(
  request: Request,
  env: ErpOAuthEnv,
  sessionHash: string,
  rejectedToken: string,
) {
  const grant = await grantFor(request, env, sessionHash);
  if (!grant || grant.token !== rejectedToken) return;
  await env.DB.prepare(
    "UPDATE crm_erp_grants SET ciphertext = '', expires = 0 WHERE session_hash = ? AND ciphertext = ?",
  )
    .bind(sessionHash, grant.ciphertext)
    .run();
}

export async function erpOAuthStatus(
  request: Request,
  env: ErpOAuthEnv,
  sessionHash: string,
) {
  if (request.method !== "GET") return json(405, { error: "GET required" });
  const grant = await grantFor(request, env, sessionHash);
  return json(200, {
    configured: Boolean(settings(env)),
    connected: Boolean(grant),
    expiresAt: grant ? asIso(grant.expires) : null,
  });
}

export async function startErpOAuth(
  request: Request,
  env: ErpOAuthEnv,
  sessionHash: string,
) {
  const rejected = checkPost(request);
  if (rejected) return rejected;
  const config = settings(env);
  if (!config) return json(503, { error: "ERP connection is not configured" });
  const url = new URL(request.url);
  const flow: Flow = {
    state: randomValue(),
    verifier: randomValue(),
    expires: epoch() + FLOW_SECONDS,
  };
  const [challenge, marker] = await Promise.all([
    digest(flow.verifier),
    digest(flow.state),
  ]);
  const authorize = new URL(`${config.authority}/authorize`);
  authorize.search = new URLSearchParams({
    client_id: config.clientId,
    response_type: "code",
    response_mode: "fragment",
    redirect_uri: `${url.origin}/`,
    state: flow.state,
    scope: ERP_SCOPE,
    prompt: "select_account",
    code_challenge_method: "S256",
    code_challenge: challenge,
  }).toString();
  const key = await encryptionKey(config, sessionHash);
  const sealedFlow = await seal(key, flowPurpose(url), JSON.stringify(flow));
  await env.DB.prepare(
    `INSERT INTO crm_erp_grants (session_hash, ciphertext, expires, pending_state) VALUES (?, '', 0, ?)
     ON CONFLICT(session_hash) DO UPDATE SET pending_state = excluded.pending_state`,
  )
    .bind(sessionHash, marker)
    .run();
  return json(
    200,
    { authorizationUrl: authorize.href, state: flow.state },
    cookie(sealedFlow, FLOW_SECONDS),
  );
}

async function readCallback(
  request: Request,
): Promise<{ code: string; state: string } | null> {
  if (
    request.headers.get("Content-Type")?.split(";")[0].trim().toLowerCase() !==
    "application/json"
  )
    return null;
  const reader = request.body?.getReader();
  if (!reader) return null;
  const bytes = new Uint8Array(MAX_CODE_BYTES);
  let length = 0;
  try {
    for (;;) {
      const chunk = await reader.read();
      if (chunk.done) break;
      if (length + chunk.value.byteLength > bytes.length) {
        await reader.cancel();
        return null;
      }
      bytes.set(chunk.value, length);
      length += chunk.value.byteLength;
    }
    const body = JSON.parse(decoder.decode(bytes.subarray(0, length)));
    return typeof body?.code === "string" &&
      body.code.length > 0 &&
      typeof body.state === "string" &&
      /^[A-Za-z0-9_-]{43}$/.test(body.state)
      ? body
      : null;
  } catch {
    return null;
  } finally {
    reader.releaseLock();
  }
}

async function readFlow(
  request: Request,
  key: CryptoKey,
): Promise<Flow | null> {
  const entry = request.headers
    .get("Cookie")
    ?.split(/;\s*/)
    .find((p) => p.startsWith(FLOW_COOKIE + "="));
  if (!entry || entry.length > 1500) return null;
  const raw = await unseal(
    key,
    flowPurpose(new URL(request.url)),
    entry.slice(FLOW_COOKIE.length + 1),
  );
  if (!raw) return null;
  try {
    const flow: Flow = JSON.parse(raw);
    return flow.expires > epoch() ? flow : null;
  } catch {
    return null;
  }
}

async function exchangeCode(
  config: Settings,
  url: URL,
  code: string,
  verifier: string,
): Promise<
  | { ok: true; token: string; expires: number }
  | { ok: false; status: number; error: string }
> {
  try {
    const response = await fetch(`${config.authority}/token`, {
      method: "POST",
      // workerd supports manual redirects. Only the original token endpoint may receive credentials.
      redirect: "manual",
      signal: AbortSignal.timeout(15000),
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: config.clientId,
        client_secret: config.clientSecret,
        grant_type: "authorization_code",
        redirect_uri: `${url.origin}/`,
        code,
        code_verifier: verifier,
        scope: ERP_SCOPE,
      }).toString(),
    });
    if (response.status >= 300 && response.status < 400) {
      void response.body?.cancel().catch(() => undefined);
      return {
        ok: false,
        status: 502,
        error:
          "Microsoft redirected the token request. Check the tenant token endpoint.",
      };
    }
    if (!response.ok) {
      // Only numeric Microsoft support codes may cross the Worker boundary.
      const failure = await response
        .json<{ error_codes?: unknown }>()
        .catch(() => null);
      const code = Array.isArray(failure?.error_codes)
        ? failure.error_codes.find(
            (value: unknown) =>
              typeof value === "number" &&
              Number.isSafeInteger(value) &&
              value > 0 &&
              value < 1000000000,
          )
        : undefined;
      return {
        ok: false,
        status: response.status >= 500 ? 502 : 400,
        error: code
          ? `Microsoft token exchange failed (AADSTS${code}).`
          : `Microsoft token exchange failed (HTTP ${response.status}).`,
      };
    }
    const data = await response.json<{
      access_token?: string;
      token_type?: string;
      expires_in?: number;
      scope?: string;
    }>();
    if (
      typeof data.access_token !== "string" ||
      !data.access_token ||
      data.access_token.length > 32768 ||
      data.token_type?.toLowerCase() !== "bearer" ||
      !Number.isSafeInteger(data.expires_in) ||
      typeof data.expires_in !== "number" ||
      data.expires_in <= 60
    )
      return {
        ok: false,
        status: 502,
        error: "Microsoft returned an unusable ERP token response.",
      };
    // Microsoft may express a granted scope as a short name or fully qualified URI.
    if (
      data.scope !== undefined &&
      !data.scope.split(/\s+/).some((value) => ERP_DELEGATED_SCOPES.has(value))
    )
      return {
        ok: false,
        status: 400,
        error: "Microsoft did not grant the Dynamics ERP mcp.tools permission.",
      };
    return {
      ok: true,
      token: data.access_token,
      expires: epoch() + Math.min(MAX_GRANT_SECONDS, data.expires_in - 60),
    };
  } catch {
    return {
      ok: false,
      status: 502,
      error:
        "Could not obtain the ERP token response from Microsoft. Retry the connection.",
    };
  }
}

export async function finishErpOAuth(
  request: Request,
  env: ErpOAuthEnv,
  sessionHash: string,
) {
  const rejected = checkPost(request);
  if (rejected) return rejected;
  const config = settings(env);
  if (!config) return json(503, { error: "ERP connection is not configured" });
  const body = await readCallback(request);
  if (!body) return json(400, { error: "Invalid sign-in response" });
  const key = await encryptionKey(config, sessionHash);
  const flow = await readFlow(request, key);
  const stale = () =>
    json(409, { error: "Sign-in expired or superseded. Start again." });
  if (!flow || body.state !== flow.state) return stale();

  // Claim once before contacting Entra. A newer sign-in or a disconnect invalidates this claim.
  const marker = await digest(flow.state);
  const claim = `redeeming:${marker}`;
  const result = await env.DB.prepare(
    "UPDATE crm_erp_grants SET pending_state = ? WHERE session_hash = ? AND pending_state = ?",
  )
    .bind(claim, sessionHash, marker)
    .run();
  if (result.meta.changes !== 1) return stale();
  const url = new URL(request.url);
  const grant = await exchangeCode(config, url, body.code, flow.verifier);
  if (!grant.ok) {
    console.warn(
      JSON.stringify({
        event: "erp_token_exchange",
        status: grant.status,
        reason: grant.error,
      }),
    );
    await env.DB.prepare(
      "UPDATE crm_erp_grants SET pending_state = NULL WHERE session_hash = ? AND pending_state = ?",
    )
      .bind(sessionHash, claim)
      .run();
    return json(grant.status, { error: grant.error });
  }
  const ciphertext = await seal(
    key,
    grantPurpose(url, grant.expires),
    grant.token,
  );
  const saved = await env.DB.prepare(
    `UPDATE crm_erp_grants SET ciphertext = ?, expires = ?, pending_state = NULL
     WHERE session_hash = ? AND pending_state = ?`,
  )
    .bind(ciphertext, grant.expires, sessionHash, claim)
    .run();
  if (saved.meta.changes !== 1) return stale();
  console.log(JSON.stringify({ event: "erp_token_exchange", status: 200 }));
  return json(200, {
    ok: true,
    connected: true,
    expiresAt: asIso(grant.expires),
  });
}

export async function disconnectErpOAuth(
  request: Request,
  env: ErpOAuthEnv,
  sessionHash: string,
) {
  const rejected = checkPost(request);
  if (rejected) return rejected;
  await env.DB.prepare("DELETE FROM crm_erp_grants WHERE session_hash = ?")
    .bind(sessionHash)
    .run();
  return json(200, { ok: true }, cookie("", 0));
}
