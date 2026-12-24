import { handleWorkspaceMedia } from "./workspaceMedia.ts";
import { canAccessResource } from "../src/ddc/domain/permissions.ts";
import {
  employeeDirectory,
  evaluatePatch,
  mayRead,
  projectAudit,
  subjectFor,
  visibleRows,
  type Change,
} from "./workspacePolicy.ts";
import { DEFAULT_ROLE_KEYS } from "../src/ddc/domain/defaultPermissions.ts";
import { ErpMcpError, type ErpDataset } from "./erpMcp.ts";
import {
  readChain,
  readDomain,
  sources,
  validRef,
  type Domain,
} from "./erpBridge.ts";
import { odataGet, readErpOData } from "./erpOData.ts";
import {
  readCatalogDemand,
  readInventory,
  validDemandItems,
} from "./erpDemand.ts";
import {
  erpServiceConfigured,
  ErpServiceAuthError,
  getErpServiceToken,
  invalidateErpServiceToken,
} from "./erpServiceAuth.ts";
import { serveLoginPage } from "./loginPage.ts";
import { handleFulfillmentApi } from "./fulfillment.ts";
import { handleDashboardEvidence } from "./dashboardEvidence.ts";
import { handleDashboardHistory } from "./dashboardHistory.ts";
import { jsonResponse, readJsonObject, SECURITY_HEADERS } from "./http.ts";

const SESSION_SECONDS = 8 * 60 * 60;
const PBKDF2_ITERATIONS = 100_000;
const USERNAME_PATTERN = /^[a-z0-9][a-z0-9._-]{2,31}$/;
const COLLECTION_PATTERN = /^[a-z0-9_]{1,64}$/;
const MAX_COLLECTION_BYTES = 900 * 1024;
const MAX_MEDIA_BYTES = 5 * 1024 * 1024;
const ALLOWED_MEDIA_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
  "application/pdf": "pdf",
};
const ALLOWED_MEDIA_FOLDERS = new Set([
  "parts",
  "field-visits",
  "attachments",
  "avatars",
]);
const EMPLOYEE_ROLES = new Set(
  DEFAULT_ROLE_KEYS.filter((role) => role !== "super_admin"),
);

interface WorkerEnv extends Env {
  /** Off until the user has reviewed a preview of the customer addresses. */
  CUSTOMER_ADDRESS_SYNC?: boolean;
  SO_SANDBOX_TOKEN?: string;
  SO_PRODUCTION_WRITE_ENABLED?: boolean;
  SO_WRITE_CLIENT_ID?: string;
  SO_WRITE_CLIENT_SECRET?: string;
  SO_TEST_CLIENT_ID?: string;
  SO_TEST_CLIENT_SECRET?: string;
  ERP_CLIENT_ID?: string;
  ERP_TENANT_ID?: string;
  ERP_CLIENT_SECRET?: string;
  MEDIA?: R2Bucket;
}

const encoder = new TextEncoder();
const DUMMY_SALT = "00112233445566778899aabbccddeeff";
const DUMMY_HASH = "00".repeat(32);

interface AccountIdentity {
  id: number;
  username: string;
  role_key: string;
  disabled: number;
}

interface AccountRow extends AccountIdentity {
  salt: string;
  hash: string;
}

function toHex(bytes: ArrayBuffer | Uint8Array): string {
  const view = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  return Array.from(view, (b) => b.toString(16).padStart(2, "0")).join("");
}

function randomHex(byteLength: number): string {
  const bytes = new Uint8Array(byteLength);
  crypto.getRandomValues(bytes);
  return toHex(bytes);
}

async function sha256Hex(value: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", encoder.encode(value));
  return toHex(digest);
}

async function derivePasswordHash(
  password: string,
  saltHex: string,
): Promise<string> {
  const keyMaterial = await crypto.subtle.importKey(
    "raw",
    encoder.encode(password),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  const bits = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      hash: "SHA-256",
      iterations: PBKDF2_ITERATIONS,
      salt: encoder.encode(saltHex),
    },
    keyMaterial,
    256,
  );
  return toHex(bits);
}

async function verifyPassword(
  password: string,
  saltHex: string,
  expectedHashHex: string,
): Promise<boolean> {
  const derivedHex = await derivePasswordHash(password, saltHex);
  const [a, b] = await Promise.all([
    crypto.subtle.digest("SHA-256", encoder.encode(derivedHex)),
    crypto.subtle.digest("SHA-256", encoder.encode(expectedHashHex)),
  ]);
  return crypto.subtle.timingSafeEqual(a, b);
}

const normalizeUsername = (value: unknown): string =>
  typeof value === "string" ? value.trim().toLowerCase() : "";

const isValidPassword = (value: unknown, minLength = 1): value is string =>
  typeof value === "string" && value.length >= minLength && value.length <= 128;

const nowSeconds = (): number => Math.floor(Date.now() / 1000);

function cookieNameFor(url: URL): string {
  return url.protocol === "https:"
    ? "__Host-ddc_crm_session"
    : "ddc_crm_session";
}

function buildCookieHeader(
  name: string,
  token: string,
  maxAge: number,
  isHttps: boolean,
): string {
  return `${name}=${token}; Path=/; Max-Age=${maxAge}; HttpOnly; SameSite=Strict${isHttps ? "; Secure" : ""}`;
}

function extractCookie(request: Request, name: string): string | null {
  const header = request.headers.get("Cookie");
  if (!header) return null;
  for (const part of header.split(/;\s*/)) {
    if (part.startsWith(name + "=")) {
      const value = part.slice(name.length + 1);
      return /^[0-9a-f]{64}$/.test(value) ? value : null;
    }
  }
  return null;
}

function publicAccount(
  row: Pick<AccountRow, "id" | "username" | "role_key" | "disabled">,
) {
  return {
    id: 1_000_000 + row.id,
    username: row.username,
    roleKey: row.role_key,
    disabled: Boolean(row.disabled),
  };
}

async function findAuthenticatedAccount(
  env: Env,
  tokenHash: string | null,
): Promise<AccountRow | null> {
  if (!tokenHash) return null;
  const row = await env.DB.prepare(
    `SELECT a.id, a.username, a.role_key, a.salt, a.hash, a.disabled
     FROM crm_sessions s
     JOIN crm_accounts a ON a.id = s.account_id
     WHERE s.token = ? AND s.expires > ? AND a.disabled = 0`,
  )
    .bind(tokenHash, nowSeconds())
    .first<AccountRow>();
  return row ?? null;
}

// Never accept a caller-supplied role for an employee. Recheck both accounts
// on every read so that a disabled account cannot remain in preview.
async function previewAccount(
  db: D1Database,
  target: string,
): Promise<AccountIdentity | null> {
  if (target.startsWith("role:")) {
    const role = target.slice(5);
    if (!EMPLOYEE_ROLES.has(role)) return null;
    // Neither the raw ID nor its CRM offset represents an employee or an empty owner.
    return {
      id: -2_000_000,
      username: "Preview · " + role,
      role_key: role,
      disabled: 0,
    };
  }
  if (!/^user:[1-9]\d*$/.test(target)) return null;
  const publicId = Number(target.slice(5));
  if (!Number.isSafeInteger(publicId) || publicId <= 1_000_000) return null;
  const row = await db
    .prepare(
      "SELECT id, username, role_key, disabled FROM crm_accounts WHERE id=? AND disabled=0",
    )
    .bind(publicId - 1_000_000)
    .first<AccountIdentity>();
  return row && EMPLOYEE_ROLES.has(row.role_key) ? row : null;
}

async function handleAccountApi(
  request: Request,
  env: Env,
  ctx: ExecutionContext,
  url: URL,
  action: string,
  account: AccountIdentity | AccountRow | null,
  tokenHash: string | null,
  cookieName: string,
): Promise<Response> {
  const isHttps = url.protocol === "https:";

  if (action === "login" && request.method === "POST") {
    const body = await readJsonObject(request, 8192);
    if (body instanceof Response) return body;

    const username = normalizeUsername(body.username);
    const password = body.password;
    const clientIp =
      "cf:" + (request.headers.get("CF-Connecting-IP") || "unknown");
    const now = nowSeconds();

    const limit = await env.DB.prepare(
      "SELECT attempts, expires FROM crm_login_limits WHERE client = ?",
    )
      .bind(clientIp)
      .first<{ attempts: number; expires: number }>();

    if (limit && limit.expires > now && limit.attempts >= 15) {
      console.log(
        JSON.stringify({
          event: "auth_rate_limited",
          username,
          client: clientIp,
        }),
      );
      return jsonResponse(429, {
        error:
          "ลองเข้าสู่ระบบใหม่ในอีกสักครู่ / Too many attempts, try again shortly",
      });
    }

    const candidate = username
      ? await env.DB.prepare(
          "SELECT id, username, role_key, salt, hash, disabled FROM crm_accounts WHERE username = ?",
        )
          .bind(username)
          .first<AccountRow>()
      : null;

    const passwordMatches = isValidPassword(password, 1)
      ? await verifyPassword(
          password,
          candidate?.salt ?? DUMMY_SALT,
          candidate?.hash ?? DUMMY_HASH,
        )
      : false;

    if (!candidate || candidate.disabled || !passwordMatches) {
      const stillActive = Boolean(limit && limit.expires > now);
      await env.DB.prepare(
        "INSERT OR REPLACE INTO crm_login_limits (client, attempts, expires) VALUES (?, ?, ?)",
      )
        .bind(
          clientIp,
          stillActive && limit ? limit.attempts + 1 : 1,
          stillActive && limit ? limit.expires : now + 300,
        )
        .run();
      console.log(
        JSON.stringify({
          event: "auth_login_failed",
          username,
          disabled: Boolean(candidate?.disabled),
        }),
      );
      return jsonResponse(401, {
        error:
          "ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง / Invalid username or password",
      });
    }

    const sessionToken = randomHex(32);
    const sessionTokenHash = await sha256Hex(sessionToken);

    await env.DB.batch([
      env.DB.prepare("DELETE FROM crm_login_limits WHERE client = ?").bind(
        clientIp,
      ),
      ...(tokenHash
        ? [
            env.DB.prepare("DELETE FROM crm_sessions WHERE token = ?").bind(
              tokenHash,
            ),
          ]
        : []),
      env.DB.prepare(
        "INSERT INTO crm_sessions (token, account_id, expires) VALUES (?, ?, ?)",
      ).bind(sessionTokenHash, candidate.id, now + SESSION_SECONDS),
    ]);

    ctx.waitUntil(
      env.DB.prepare("DELETE FROM crm_sessions WHERE expires <= ?")
        .bind(now)
        .run()
        .catch((err) =>
          console.error(
            JSON.stringify({
              event: "session_cleanup_failed",
              error: err instanceof Error ? err.message : String(err),
            }),
          ),
        ),
    );

    console.log(
      JSON.stringify({
        event: "auth_login_success",
        username: candidate.username,
        roleKey: candidate.role_key,
      }),
    );

    return jsonResponse(200, publicAccount(candidate), {
      "Set-Cookie": buildCookieHeader(
        cookieName,
        sessionToken,
        SESSION_SECONDS,
        isHttps,
      ),
    });
  }

  if (action === "logout" && request.method === "POST") {
    if (tokenHash) {
      await env.DB.prepare("DELETE FROM crm_sessions WHERE token = ?")
        .bind(tokenHash)
        .run();
    }
    return jsonResponse(
      200,
      {},
      {
        "Set-Cookie": buildCookieHeader(cookieName, "", 0, isHttps),
      },
    );
  }

  if (!account) {
    return jsonResponse(401, {
      error: "กรุณาเข้าสู่ระบบ / Sign in required",
    });
  }

  if (action === "session" && request.method === "GET") {
    return jsonResponse(200, publicAccount(account));
  }

  if (action === "password" && request.method === "POST" && "salt" in account) {
    const body = await readJsonObject(request, 8192);
    if (body instanceof Response) return body;

    const { currentPassword, newPassword } = body;
    if (
      !isValidPassword(currentPassword, 1) ||
      !isValidPassword(newPassword, 1)
    ) {
      return jsonResponse(400, {
        error: "กรุณากรอกรหัสผ่านให้ครบถ้วน / Password cannot be empty",
      });
    }
    const matchesCurrent = await verifyPassword(
      currentPassword,
      account.salt,
      account.hash,
    );
    if (!matchesCurrent) {
      return jsonResponse(400, {
        error: "รหัสผ่านปัจจุบันไม่ถูกต้อง / Current password is incorrect",
      });
    }

    const nextSalt = randomHex(16);
    const nextHash = await derivePasswordHash(newPassword, nextSalt);
    const now = nowSeconds();
    await env.DB.batch([
      env.DB.prepare(
        "UPDATE crm_accounts SET salt = ?, hash = ?, updated_at = ? WHERE id = ?",
      ).bind(nextSalt, nextHash, now, account.id),
      env.DB.prepare(
        "DELETE FROM crm_sessions WHERE account_id = ? AND token != ?",
      ).bind(account.id, tokenHash ?? ""),
    ]);

    console.log(
      JSON.stringify({
        event: "password_changed",
        username: account.username,
      }),
    );
    return jsonResponse(200, {});
  }

  if (action === "profile" && request.method === "GET") {
    const salesId = 1_000_000 + account.id;
    const row = await env.DB.prepare(
      "SELECT body FROM crm_collections WHERE name = 'sales'",
    ).first<{ body: string }>();
    const list = row
      ? (JSON.parse(row.body) as Array<Record<string, unknown>>)
      : [];
    const found = list.find((item) => item.id === salesId);
    return jsonResponse(200, {
      id: salesId,
      username: account.username,
      role_key: account.role_key,
      first_name: typeof found?.first_name === "string" ? found.first_name : "",
      last_name: typeof found?.last_name === "string" ? found.last_name : "",
      email: typeof found?.email === "string" ? found.email : "",
      phone: typeof found?.phone === "string" ? found.phone : "",
      department: typeof found?.department === "string" ? found.department : "",
      position: typeof found?.position === "string" ? found.position : "",
    });
  }

  if (action === "profile" && request.method === "POST") {
    const body = await readJsonObject(request, 8192);
    if (body instanceof Response) return body;

    const cleanField = (value: unknown, maxLen: number) =>
      typeof value === "string" ? value.trim().slice(0, maxLen) : "";

    const firstName = cleanField(body.first_name, 100);
    const lastName = cleanField(body.last_name, 100);
    const email = cleanField(body.email, 160);
    const phone = cleanField(body.phone, 40);
    const department = cleanField(body.department, 100);
    const position = cleanField(body.position, 100);

    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return jsonResponse(400, {
        error: "รูปแบบอีเมลไม่ถูกต้อง / Invalid email format",
      });
    }

    const updated = await upsertSalesProfile(env, {
      accountId: account.id,
      username: account.username,
      roleKey: account.role_key,
      disabled: Boolean(account.disabled),
      profile: {
        first_name: firstName,
        last_name: lastName,
        email,
        phone,
        department,
        position,
      },
    });
    return jsonResponse(200, updated);
  }

  if (account.role_key !== "super_admin") {
    return jsonResponse(403, { error: "Super Admin access required" });
  }

  if (action === "users" && request.method === "GET") {
    const { results } = await env.DB.prepare(
      "SELECT id, username, role_key, disabled FROM crm_accounts ORDER BY username",
    ).all<Pick<AccountRow, "id" | "username" | "role_key" | "disabled">>();
    return jsonResponse(200, results.map(publicAccount));
  }

  if (action === "users" && request.method === "POST") {
    const body = await readJsonObject(request, 8192);
    if (body instanceof Response) return body;

    const username = normalizeUsername(body.username);
    const roleKey = typeof body.roleKey === "string" ? body.roleKey : "";
    const password = body.password;
    if (!USERNAME_PATTERN.test(username) || !EMPLOYEE_ROLES.has(roleKey)) {
      return jsonResponse(400, {
        error:
          "ชื่อผู้ใช้ (a-z, 0-9, ., _, - อย่างน้อย 3 ตัว) หรือสิทธิ์ไม่ถูกต้อง / Invalid username or role",
      });
    }
    if (!isValidPassword(password, 1)) {
      return jsonResponse(400, {
        error: "กรุณากำหนดรหัสผ่านเริ่มต้น / Initial password cannot be empty",
      });
    }

    const existing = await env.DB.prepare(
      "SELECT id FROM crm_accounts WHERE username = ?",
    )
      .bind(username)
      .first<{ id: number }>();
    if (existing) {
      return jsonResponse(409, {
        error: "ชื่อผู้ใช้นี้มีอยู่แล้ว / Username already exists",
      });
    }

    const salt = randomHex(16);
    const hash = await derivePasswordHash(password, salt);
    const now = nowSeconds();
    const insertResult = await env.DB.prepare(
      "INSERT INTO crm_accounts (username, role_key, salt, hash, disabled, created_at, updated_at) VALUES (?, ?, ?, ?, 0, ?, ?)",
    )
      .bind(username, roleKey, salt, hash, now, now)
      .run();

    const newAccountId = Number(insertResult.meta.last_row_id);
    if (Number.isSafeInteger(newAccountId) && newAccountId > 0) {
      await upsertSalesProfile(env, {
        accountId: newAccountId,
        username,
        roleKey,
        disabled: false,
      });
    }

    console.log(
      JSON.stringify({
        event: "admin_created_user",
        actor: account.username,
        target: username,
        roleKey,
      }),
    );
    return jsonResponse(201, {});
  }

  if (action === "manage" && request.method === "POST") {
    const body = await readJsonObject(request, 8192);
    if (body instanceof Response) return body;

    const id = body.id;
    const operation = body.operation;
    const roleKey = typeof body.roleKey === "string" ? body.roleKey : "";

    const target =
      typeof id === "number" && Number.isSafeInteger(id)
        ? await env.DB.prepare(
            "SELECT id, username, role_key FROM crm_accounts WHERE id = ?",
          )
            .bind(id - 1_000_000)
            .first<{ id: number; username: string; role_key: string }>()
        : null;

    if (!target || target.role_key === "super_admin") {
      return jsonResponse(404, { error: "Account unavailable" });
    }

    const now = nowSeconds();
    if (operation === "reset") {
      if (!isValidPassword(body.newPassword, 1)) {
        return jsonResponse(400, {
          error: "กรุณากรอกรหัสผ่านใหม่ / New password cannot be empty",
        });
      }
      const salt = randomHex(16);
      const hash = await derivePasswordHash(body.newPassword, salt);
      await env.DB.batch([
        env.DB.prepare(
          "UPDATE crm_accounts SET salt = ?, hash = ?, updated_at = ? WHERE id = ?",
        ).bind(salt, hash, now, target.id),
        env.DB.prepare("DELETE FROM crm_sessions WHERE account_id = ?").bind(
          target.id,
        ),
      ]);
    } else if (operation === "disable" || operation === "enable") {
      const nextDisabled = operation === "disable";
      await env.DB.batch([
        env.DB.prepare(
          "UPDATE crm_accounts SET disabled = ?, updated_at = ? WHERE id = ?",
        ).bind(nextDisabled ? 1 : 0, now, target.id),
        env.DB.prepare("DELETE FROM crm_sessions WHERE account_id = ?").bind(
          target.id,
        ),
      ]);
      await upsertSalesProfile(env, {
        accountId: target.id,
        username: target.username,
        roleKey: target.role_key,
        disabled: nextDisabled,
      });
    } else if (operation === "role" && EMPLOYEE_ROLES.has(roleKey)) {
      await env.DB.batch([
        env.DB.prepare(
          "UPDATE crm_accounts SET role_key = ?, updated_at = ? WHERE id = ?",
        ).bind(roleKey, now, target.id),
        env.DB.prepare("DELETE FROM crm_sessions WHERE account_id = ?").bind(
          target.id,
        ),
      ]);
      await upsertSalesProfile(env, {
        accountId: target.id,
        username: target.username,
        roleKey,
      });
    } else {
      return jsonResponse(400, { error: "Invalid account operation" });
    }

    console.log(
      JSON.stringify({
        event: "admin_managed_user",
        actor: account.username,
        target: target.username,
        operation,
      }),
    );
    return jsonResponse(200, {});
  }

  return jsonResponse(404, { error: "Account endpoint unavailable" });
}

async function upsertSalesProfile(
  env: Env,
  params: {
    accountId: number;
    username: string;
    roleKey: string;
    disabled?: boolean;
    profile?: {
      first_name: string;
      last_name: string;
      email: string;
      phone: string;
      department: string;
      position: string;
    };
  },
  attempt = 0,
): Promise<Record<string, unknown>> {
  const salesId = 1_000_000 + params.accountId;
  const colRow = await env.DB.prepare(
    "SELECT body, revision FROM crm_collections WHERE name = 'sales'",
  ).first<{ body: string; revision: number }>();
  const list = colRow
    ? (JSON.parse(colRow.body) as Array<Record<string, unknown>>)
    : [];
  const idx = list.findIndex((item) => item.id === salesId);
  const existing = idx >= 0 ? list[idx] : {};

  const isAdminRole = params.roleKey === "super_admin";

  const nextRecord: Record<string, unknown> = {
    ...existing,
    id: salesId,
    user_id: String(salesId),
    username: params.username,
    role_key: params.roleKey,
    administrator: isAdminRole,
    disabled:
      typeof params.disabled === "boolean"
        ? params.disabled
        : Boolean(existing.disabled ?? false),
    first_name:
      params.profile?.first_name ??
      (typeof existing.first_name === "string" ? existing.first_name : ""),
    last_name:
      params.profile?.last_name ??
      (typeof existing.last_name === "string" ? existing.last_name : ""),
    email:
      params.profile?.email ??
      (typeof existing.email === "string" ? existing.email : ""),
    phone:
      params.profile?.phone ??
      (typeof existing.phone === "string" ? existing.phone : ""),
    department:
      params.profile?.department ??
      (typeof existing.department === "string" ? existing.department : ""),
    position:
      params.profile?.position ??
      (typeof existing.position === "string" ? existing.position : ""),
  };

  if (idx >= 0) {
    list[idx] = nextRecord;
  } else {
    list.push(nextRecord);
  }

  const nextColRev = (colRow?.revision ?? 1) + 1;
  const nowIso = new Date().toISOString();
  try {
    await env.DB.batch([
      env.DB.prepare(
        "INSERT INTO crm_collections (name, body, updated_at, revision) VALUES ('sales', ?, ?, ?) ON CONFLICT(name) DO UPDATE SET body = CASE WHEN crm_collections.revision = ? THEN excluded.body ELSE NULL END, updated_at = excluded.updated_at, revision = excluded.revision",
      ).bind(JSON.stringify(list), nowIso, nextColRev, colRow?.revision ?? 0),
      env.DB.prepare(
        "INSERT INTO crm_meta (key, value) VALUES ('revision', '1') ON CONFLICT(key) DO UPDATE SET value = CAST(value AS INTEGER)+1",
      ),
      env.DB.prepare(
        "INSERT INTO crm_meta (key, value) VALUES ('updated_at', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
      ).bind(nowIso),
    ]);
  } catch (error) {
    if (
      attempt < 2 &&
      String(error).includes("NOT NULL constraint failed: crm_collections.body")
    )
      return upsertSalesProfile(env, params, attempt + 1);
    throw error;
  }
  return nextRecord;
}

function prepareAuditLog(
  env: WorkerEnv,
  account: AccountIdentity,
  action: string,
  target: string | null,
  revision: number | null,
  detail?: Record<string, unknown>,
): D1PreparedStatement {
  return env.DB.prepare(
    "INSERT INTO crm_audit_logs (actor_id, actor_username, actor_role, action, target, revision, detail_json, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
  ).bind(
    String(1_000_000 + account.id),
    account.username,
    account.role_key,
    action,
    target,
    revision,
    detail ? JSON.stringify(detail) : null,
    new Date().toISOString(),
  );
}

async function writeAuditLog(
  env: WorkerEnv,
  account: AccountIdentity,
  action: string,
  target: string | null,
  revision: number | null,
  detail?: Record<string, unknown>,
): Promise<void> {
  try {
    await prepareAuditLog(env, account, action, target, revision, detail).run();
  } catch (err) {
    console.error(
      JSON.stringify({
        event: "audit_log_write_failed",
        action,
        target,
        error: err instanceof Error ? err.message : String(err),
      }),
    );
  }
}

async function readMetaMap(env: WorkerEnv): Promise<Map<string, string>> {
  const { results } = await env.DB.prepare(
    "SELECT key, value FROM crm_meta",
  ).all<{ key: string; value: string }>();
  return new Map(results.map((r) => [r.key, r.value]));
}

function isValidMediaKey(key: string): boolean {
  return (
    key.startsWith("media/") &&
    key.length > "media/".length &&
    key.length <= 256 &&
    !key.includes("..") &&
    !key.includes("\\")
  );
}

async function handleMediaApi(
  request: Request,
  env: WorkerEnv,
  url: URL,
  account: AccountIdentity | null,
): Promise<Response> {
  if (!account) {
    return jsonResponse(401, {
      error: "กรุณาเข้าสู่ระบบ / Sign in required",
    });
  }

  if (!env.MEDIA || url.pathname.startsWith("/api/media/media/d1-"))
    return handleWorkspaceMedia(request, env.DB, url, account);
  if (url.pathname === "/api/media/upload" && request.method === "POST") {
    if (!env.MEDIA) {
      return jsonResponse(503, {
        error: "Media storage (R2) is not configured",
      });
    }

    let formData: FormData;
    try {
      formData = await request.formData();
    } catch {
      return jsonResponse(400, { error: "Invalid multipart form data" });
    }

    const fileEntry = formData.get("file");
    if (!fileEntry || typeof fileEntry === "string") {
      return jsonResponse(400, { error: "Missing file field" });
    }
    const file = fileEntry as File;

    const rawFolder = formData.get("folder");
    const sanitizedFolder =
      typeof rawFolder === "string"
        ? rawFolder.toLowerCase().replace(/[^a-z0-9-]/g, "")
        : "";
    const folder = sanitizedFolder || "attachments";
    if (!ALLOWED_MEDIA_FOLDERS.has(folder)) {
      return jsonResponse(400, { error: "Invalid media folder" });
    }

    const contentType = file.type;
    const ext = ALLOWED_MEDIA_TYPES[contentType];
    if (!ext) {
      return jsonResponse(400, {
        error:
          "รองรับเฉพาะไฟล์รูปภาพ (JPEG, PNG, WebP, GIF) และ PDF เท่านั้น / Unsupported file type",
      });
    }

    if (file.size > MAX_MEDIA_BYTES) {
      return jsonResponse(413, {
        error: "ขนาดไฟล์เกิน 5 MB / File exceeds 5 MB limit",
      });
    }

    const bytes = await file.arrayBuffer();
    if (bytes.byteLength > MAX_MEDIA_BYTES) {
      return jsonResponse(413, {
        error: "ขนาดไฟล์เกิน 5 MB / File exceeds 5 MB limit",
      });
    }

    const key = `media/${folder}/${crypto.randomUUID()}.${ext}`;
    await env.MEDIA.put(key, bytes, {
      httpMetadata: { contentType },
    });

    await writeAuditLog(env, account, "media_upload", key, null, {
      contentType,
      size: bytes.byteLength,
    });

    return jsonResponse(201, {
      key,
      url: `/api/media/${key}`,
      contentType,
      size: bytes.byteLength,
    });
  }

  const rawKey = url.pathname.slice("/api/media/".length);
  let key: string;
  try {
    key = decodeURIComponent(rawKey);
  } catch {
    return jsonResponse(400, { error: "Invalid media key" });
  }

  if (!isValidMediaKey(key)) {
    return jsonResponse(400, { error: "Invalid media key" });
  }

  if (request.method === "GET") {
    if (!env.MEDIA) {
      return jsonResponse(503, {
        error: "Media storage (R2) is not configured",
      });
    }
    const object = await env.MEDIA.get(key);
    if (!object) {
      return jsonResponse(404, { error: "Media not found" });
    }
    return new Response(object.body, {
      status: 200,
      headers: {
        "Content-Type":
          object.httpMetadata?.contentType || "application/octet-stream",
        "Cache-Control": request.url.includes("/api/view-as/")
          ? "private, no-store"
          : "private, max-age=3600",
        "X-Content-Type-Options": "nosniff",
        "X-Frame-Options": "DENY",
        "Referrer-Policy": "strict-origin-when-cross-origin",
      },
    });
  }

  if (request.method === "DELETE") {
    if (!env.MEDIA) {
      return jsonResponse(503, {
        error: "Media storage (R2) is not configured",
      });
    }
    await env.MEDIA.delete(key);
    await writeAuditLog(env, account, "media_delete", key, null);
    return jsonResponse(200, { ok: true });
  }

  return jsonResponse(405, { error: "Method not allowed" });
}

async function handleWorkspaceApi(
  request: Request,
  env: WorkerEnv,
  url: URL,
  account: AccountIdentity | null,
): Promise<Response> {
  if (!account) {
    return jsonResponse(401, {
      error: "กรุณาเข้าสู่ระบบ / Sign in required",
    });
  }

  const subject = subjectFor(account);
  const actor = { actorId: subject.salesId, roleKey: account.role_key };
  if (url.pathname.startsWith("/api/crm/v1/")) {
    const { readCrmDirectory } = await import("./crmDirectory.ts");
    return readCrmDirectory(request, url, env.DB, subject);
  }
  if (url.pathname === "/api/crm/quality-export" && request.method === "POST") {
    const body = await readJsonObject(request, 65536);
    if (body instanceof Response) return body;
    const { scope, ids } = body;
    if (
      typeof scope !== "string" ||
      !["owners", "contacts", "tasks", "dates"].includes(scope) ||
      !Array.isArray(ids) ||
      ids.length < 1 ||
      ids.length > 1000 ||
      ids.some((id) => typeof id !== "string" || id.length > 128)
    )
      return jsonResponse(400, { error: "Invalid selection" });
    const resource = ["tasks", "dates"].includes(scope)
      ? "action_items"
      : "companies";
    if (
      !mayRead(subject, resource) ||
      !canAccessResource(subject, { resource: "reports", action: "export" }) ||
      !canAccessResource(subject, { resource, action: "update", record: {} }) ||
      (scope === "contacts" && !mayRead(subject, "contacts"))
    )
      return jsonResponse(403, { error: "Export denied" });
    const table = await env.DB.prepare(
      "SELECT body,revision FROM crm_collections WHERE name=?",
    )
      .bind(resource)
      .first<{ body: string; revision: number }>();
    if (!table) return jsonResponse(409, { error: "Reload data" });
    const selected = new Set(ids);
    const records = (
      JSON.parse(table.body) as Record<string, unknown>[]
    ).filter((r) => selected.has(String(r.id)));
    if (records.length !== ids.length)
      return jsonResponse(409, { error: "Reload selection" });
    await prepareAuditLog(
      env,
      account,
      "quality_export",
      resource,
      table.revision,
      {
        channel: "web",
        request_id: crypto.randomUUID(),
        scope,
        count: records.length,
        ids,
      },
    ).run();
    return jsonResponse(200, {
      records: records.map((r) => [
        scope,
        resource,
        r.id,
        r.customer_code ?? r.company_id ?? "",
        r.sales_id ?? "",
        r.due_date ?? "",
      ]),
    });
  }
  if (url.pathname === "/api/crm/owner-history" && request.method === "GET") {
    if (
      !canAccessResource(subject, {
        resource: "companies",
        action: "update",
        record: {},
      }) ||
      !canAccessResource(subject, {
        resource: "action_items",
        action: "update",
        record: {},
      })
    )
      return jsonResponse(403, { error: "History denied" });
    const { results } = await env.DB.prepare(
      "SELECT actor_id,created_at,json_extract(detail_json,'$.ownership') AS changes FROM crm_audit_logs WHERE action='workspace_patch' AND json_array_length(detail_json,'$.ownership')>0 ORDER BY id DESC LIMIT 50",
    ).all();
    return jsonResponse(200, { results });
  }
  if (
    url.pathname === "/api/crm/workspace/revision" &&
    request.method === "GET"
  ) {
    const revision = await env.DB.prepare(
      "SELECT value FROM crm_meta WHERE key='revision'",
    ).first<string>("value");
    return jsonResponse(200, { ...actor, revision: Number(revision) });
  }
  if (url.pathname === "/api/crm/workspace" && request.method === "GET") {
    const [metadata, collections, employees, history] = await env.DB.batch<
      Record<string, unknown>
    >([
      env.DB.prepare("SELECT key,value FROM crm_meta"),
      env.DB.prepare(
        "SELECT name, body, revision FROM crm_collections ORDER BY name",
      ),
      env.DB.prepare(
        "SELECT id, username, role_key, disabled FROM crm_accounts ORDER BY id",
      ),
      env.DB.prepare(
        "SELECT id,actor_id,created_at,detail_json FROM crm_audit_logs WHERE action='workspace_patch' ORDER BY id DESC LIMIT ?",
      ).bind(mayRead(subject, "audit_log") ? 150 : 0),
    ]);
    const meta = new Map(
      metadata.results.map((r) => [String(r.key), String(r.value)]),
    );
    if (meta.get("seeded") !== "true")
      return jsonResponse(200, {
        ...actor,
        seeded: false,
        revision: 0,
        sourceVersion: null,
        db: {},
        collectionRevisions: {},
      });
    const db: Record<string, Record<string, unknown>[]> = {};
    const collectionRevisions: Record<string, number> = {};
    for (const row of collections.results) {
      const name = String(row.name);
      db[name] = mayRead(subject, name)
        ? visibleRows(subject, name, JSON.parse(String(row.body)))
        : [];
      collectionRevisions[name] = Number(row.revision) || 1;
    }
    db.sales = employeeDirectory(
      employees.results as unknown as Parameters<typeof employeeDirectory>[0],
      db.sales ?? [],
      subject,
    );
    if (history.results.length)
      db.audit_log = [
        ...(db.audit_log ?? []),
        ...projectAudit(
          history.results as unknown as Parameters<typeof projectAudit>[0],
        ),
      ];
    return jsonResponse(200, {
      ...actor,
      seeded: true,
      revision: Number(meta.get("revision") ?? "1"),
      sourceVersion: meta.get("source_version") ?? null,
      db,
      collectionRevisions,
    });
  }

  if (url.pathname === "/api/crm/workspace/seed" && request.method === "POST") {
    if (account.role_key !== "super_admin") {
      return jsonResponse(403, { error: "Super Admin access required" });
    }
    const meta = await readMetaMap(env);
    if (meta.get("seeded") === "true") {
      return jsonResponse(409, { error: "Workspace already seeded" });
    }
    const body = await readJsonObject(request, 8 * 1024 * 1024);
    if (body instanceof Response) return body;

    const sourceVersion =
      typeof body.sourceVersion === "string" ? body.sourceVersion : "";
    const collections = body.collections;
    const isFinal = Boolean(body.final);
    if (
      !sourceVersion ||
      !collections ||
      typeof collections !== "object" ||
      Array.isArray(collections)
    ) {
      return jsonResponse(400, { error: "Invalid seed payload" });
    }

    const now = nowSeconds();
    const statements: D1PreparedStatement[] = [];
    const collectionNames: string[] = [];
    for (const [name, rows] of Object.entries(
      collections as Record<string, unknown>,
    )) {
      if (!COLLECTION_PATTERN.test(name) || !Array.isArray(rows)) {
        return jsonResponse(400, {
          error: `Invalid collection in seed: ${name}`,
        });
      }
      const serialized = JSON.stringify(rows);
      if (encoder.encode(serialized).length > MAX_COLLECTION_BYTES) {
        return jsonResponse(413, {
          error: `ข้อมูลตาราง ${name} มีขนาดเกิน 900 KB / Collection '${name}' exceeds 900 KB limit`,
          collection: name,
        });
      }
      collectionNames.push(name);
      statements.push(
        env.DB.prepare(
          "INSERT OR REPLACE INTO crm_collections (name, body, revision, updated_at, updated_by) VALUES (?, ?, 1, ?, ?)",
        ).bind(name, serialized, now, account.username),
      );
    }

    if (isFinal) {
      statements.push(
        env.DB.prepare(
          "INSERT OR REPLACE INTO crm_meta (key, value) VALUES ('source_version', ?)",
        ).bind(sourceVersion),
        env.DB.prepare(
          "INSERT OR REPLACE INTO crm_meta (key, value) VALUES ('revision', '1')",
        ),
        env.DB.prepare(
          "INSERT OR REPLACE INTO crm_meta (key, value) VALUES ('seeded', 'true')",
        ),
      );
    }

    statements.push(
      prepareAuditLog(
        env,
        account,
        "workspace_seed",
        collectionNames.join(","),
        isFinal ? 1 : null,
        { collections: collectionNames, final: isFinal },
      ),
    );

    if (statements.length > 0) {
      await env.DB.batch(statements);
    }

    console.log(
      JSON.stringify({
        event: "workspace_seed_batch",
        actor: account.username,
        collections: collectionNames.length,
        final: isFinal,
      }),
    );
    return jsonResponse(200, { ok: true });
  }

  if (url.pathname === "/api/crm/workspace" && request.method === "PATCH") {
    const body = await readJsonObject(request, 8 * 1024 * 1024);
    if (body instanceof Response) return body;

    const expectedRevision = body.expectedRevision;
    const changes = body.changes;
    const rawClientCollectionRevs = body.collectionRevisions;
    if (
      typeof expectedRevision !== "number" ||
      !Number.isSafeInteger(expectedRevision) ||
      expectedRevision < 1 ||
      !changes ||
      typeof changes !== "object" ||
      Array.isArray(changes)
    ) {
      return jsonResponse(400, { error: "Invalid workspace patch payload" });
    }

    const entries = Object.entries(changes as Record<string, unknown>);
    if (entries.length === 0) {
      return jsonResponse(200, {
        ok: true,
        revision: expectedRevision,
        collectionRevisions: {},
      });
    }

    if (body.actorId !== actor.actorId || body.roleKey !== actor.roleKey) {
      return jsonResponse(409, {
        error: "บัญชีหรือสิทธิ์เปลี่ยนแล้ว กรุณาโหลดใหม่",
      });
    }
    if (
      !rawClientCollectionRevs ||
      typeof rawClientCollectionRevs !== "object" ||
      Array.isArray(rawClientCollectionRevs) ||
      entries.length > 90 ||
      entries.some(
        ([name, rows]) =>
          !COLLECTION_PATTERN.test(name) || !Array.isArray(rows),
      )
    ) {
      return jsonResponse(400, {
        error: "Invalid workspace collections or revision information",
      });
    }
    const clientRevs = rawClientCollectionRevs as Record<string, unknown>;
    const names = entries.map(([name]) => name);
    const required = new Set(names);
    if (names.some((n) => ["deals", "rfqs", "quotations"].includes(n)))
      required.add("activities");
    if (required.has("activities")) {
      required.add("action_items");
      required.add("customer_samples");
      required.add("companies");
    }
    if (
      names.some((name) =>
        [
          "activity_photos",
          "activity_participants",
          "activity_products",
        ].includes(name),
      )
    )
      required.add("activities");
    if (required.has("rfq_items")) required.add("rfqs");
    if (required.has("quotation_items") || required.has("quotation_approvals"))
      required.add("quotations");
    if (required.has("quotations")) {
      required.add("quotation_approvals");
      required.add("quotation_items");
      required.add("approval_rules");
    }
    if (required.has("deal_products") || required.has("deal_competitors"))
      required.add("deals");
    const [metadata, existing] = await env.DB.batch<Record<string, unknown>>([
      env.DB.prepare(
        "SELECT key,value FROM crm_meta WHERE key IN ('revision','seeded')",
      ),
      env.DB.prepare(
        "SELECT name,body,revision FROM crm_collections WHERE name IN (" +
          Array.from(required, () => "?").join(",") +
          ")",
      ).bind(...required),
    ]);
    const meta = new Map(
      metadata.results.map((r) => [String(r.key), String(r.value)]),
    );
    if (meta.get("seeded") !== "true")
      return jsonResponse(409, { error: "Workspace not ready" });
    const currentGlobalRevision = Number(meta.get("revision"));
    const currentRevisions = new Map(
      existing.results.map((r) => [String(r.name), Number(r.revision)]),
    );
    const conflict = () =>
      jsonResponse(409, {
        error:
          "ข้อมูลถูกแก้ไขโดยผู้ใช้อื่น กรุณาโหลดข้อมูลล่าสุดและตรวจสอบอีกครั้ง",
        conflictingCollections: names,
      });
    if (
      names.some(
        (name) =>
          !currentRevisions.has(name) ||
          !Number.isSafeInteger(clientRevs[name]) ||
          clientRevs[name] !== currentRevisions.get(name),
      )
    )
      return conflict();
    type Rows = Record<string, unknown>[];
    const stored = new Map<string, Rows>(
      existing.results.map((r) => [String(r.name), JSON.parse(String(r.body))]),
    );
    const proposed = new Map(stored);
    for (const [name, rows] of entries) proposed.set(name, rows as Rows);
    const serializedEntries: Array<[string, string]> = [];
    const changesForAudit: Change[] = [];
    for (const [name, rows] of entries) {
      if (name === "companies" && isFieldSales(account.role_key)) {
        const before = new Map(
          (stored.get(name) ?? []).map((r) => [String(r.id), r]),
        );
        const master = (r?: Record<string, unknown>) =>
          JSON.stringify(
            (r?.custom_fields as Record<string, unknown> | undefined)
              ?.d365_master ?? null,
          );
        for (const row of rows as Rows) {
          const old = before.get(String(row.id));
          if (
            master(old) !== master(row) ||
            (old && String(old.sales_id ?? "") !== String(row.sales_id ?? ""))
          )
            return jsonResponse(403, {
              error: "Customer assignment and ERP mapping require a manager",
            });
        }
        const ids = new Set((rows as Rows).map((r) => String(r.id)));
        if (
          [...before].some(
            ([id, row]) => master(row) !== "null" && !ids.has(id),
          )
        )
          return jsonResponse(403, {
            error: "Mapped customer removal requires a manager",
          });
      }
      const evaluated = evaluatePatch(
        subject,
        name,
        stored.get(name) ?? [],
        rows as Rows,
        proposed,
        stored,
      );
      if (!evaluated)
        return jsonResponse(403, {
          error: "ไม่มีสิทธิ์แก้ไขรายการนี้ หรือข้อมูลไม่ถูกต้อง",
          collection: name,
        });
      if (!evaluated.changes.length) continue;
      const serialized = JSON.stringify(evaluated.rows);
      if (encoder.encode(serialized).length > MAX_COLLECTION_BYTES)
        return jsonResponse(413, {
          error: "Collection exceeds 900 KB",
          collection: name,
        });
      serializedEntries.push([name, serialized]);
      changesForAudit.push(...evaluated.changes);
    }
    if (!serializedEntries.length)
      return jsonResponse(400, { error: "No record changes" });
    const assignments = changesForAudit.filter(
      (c) =>
        (c.table_name === "action_items" && c.action === "INSERT") ||
        (["companies", "deals", "quotations", "action_items"].includes(
          c.table_name,
        ) &&
          c.action === "UPDATE" &&
          c.changed_fields.includes("sales_id")),
    );
    if (assignments.length) {
      const { results } = await env.DB.prepare(
        "SELECT id FROM crm_accounts WHERE disabled=0",
      ).all<{ id: number }>();
      const eligible = new Set(results.map((a) => String(a.id + 1_000_000)));
      if (
        assignments.some((change) => {
          const id = proposed
            .get(change.table_name)
            ?.find((r) => String(r.id) === change.record_id)?.sales_id;
          return (
            (change.table_name === "action_items" || id != null) &&
            !eligible.has(String(id))
          );
        })
      )
        return jsonResponse(422, {
          error: "กรุณาเลือกบัญชีพนักงานที่ยังใช้งานอยู่",
        });
    }
    const nextRevision = currentGlobalRevision + 1;
    const updatedCollectionRevisions: Record<string, number> = {};
    // A failed compare-and-set violates the NOT NULL constraint and D1 rolls
    // back the whole batch, including child rows and the audit entry.
    const statements = [
      env.DB.prepare(
        "UPDATE crm_meta SET value=CASE WHEN value=? AND EXISTS (SELECT 1 FROM crm_accounts WHERE id=? AND role_key=? AND disabled=0) THEN ? ELSE NULL END WHERE key='revision'",
      ).bind(
        String(currentGlobalRevision),
        account.id,
        account.role_key,
        String(nextRevision),
      ),
    ];
    for (const [name, serialized] of serializedEntries) {
      const nextColRev = Number(currentRevisions.get(name)) + 1;
      updatedCollectionRevisions[name] = nextColRev;
      statements.push(
        env.DB.prepare(
          "UPDATE crm_collections SET body=CASE WHEN revision=? THEN ? ELSE NULL END, revision=?,updated_at=?,updated_by=? WHERE name=?",
        ).bind(
          nextColRev - 1,
          serialized,
          nextColRev,
          nowSeconds(),
          account.username,
          name,
        ),
      );
    }
    statements.push(
      prepareAuditLog(
        env,
        account,
        "workspace_patch",
        names.join(","),
        nextRevision,
        {
          collections: names,
          changes: changesForAudit,
          ownership: assignments
            .filter(
              (c) =>
                c.action === "UPDATE" &&
                ["companies", "action_items"].includes(c.table_name),
            )
            .map((c) => ({
              resource: c.table_name,
              id: c.record_id,
              from:
                stored
                  .get(c.table_name)
                  ?.find((r) => String(r.id) === c.record_id)?.sales_id ?? null,
              to:
                proposed
                  .get(c.table_name)
                  ?.find((r) => String(r.id) === c.record_id)?.sales_id ?? null,
            })),
        },
      ),
    );
    try {
      await env.DB.batch(statements);
    } catch (error) {
      if (
        /NOT NULL constraint failed: crm_(meta\.value|collections\.body)/.test(
          String(error),
        )
      )
        return conflict();
      throw error;
    }
    console.log(
      JSON.stringify({
        event: "workspace_updated",
        actor: account.username,
        collections: serializedEntries.map(([name]) => name),
        revision: nextRevision,
      }),
    );
    return jsonResponse(200, {
      ok: true,
      revision: nextRevision,
      collectionRevisions: updatedCollectionRevisions,
    });
  }

  if (url.pathname === "/api/crm/export" && request.method === "GET") {
    if (account.role_key !== "super_admin") {
      return jsonResponse(403, { error: "Super Admin access required" });
    }
    const [
      metadata,
      workspace,
      erpSalesOrders,
      soOrigins,
      testSoTrace,
      soRequests,
      forecasts,
      fulfillmentOrders,
      fulfillmentHistory,
      mediaManifest,
      soDeleted,
      erpDelivery,
    ] = await env.DB.batch<Record<string, unknown>>([
      env.DB.prepare("SELECT key, value FROM crm_meta"),
      env.DB.prepare(
        "SELECT name, body, revision FROM crm_collections ORDER BY name",
      ),
      env.DB.prepare("SELECT * FROM crm_erp_sales_orders ORDER BY so"),
      env.DB.prepare("SELECT * FROM crm_so_origins ORDER BY forecast_id"),
      env.DB.prepare("SELECT * FROM crm_test_so_trace ORDER BY so"),
      env.DB.prepare("SELECT * FROM crm_so_requests ORDER BY id"),
      env.DB.prepare("SELECT * FROM crm_forecasts ORDER BY id"),
      env.DB.prepare("SELECT * FROM crm_fulfillment_orders ORDER BY id"),
      env.DB.prepare(
        "SELECT * FROM crm_fulfillment_history ORDER BY order_id, revision",
      ),
      env.DB.prepare(
        "SELECT media_key,content_type,byte_size,created_at FROM crm_workspace_media ORDER BY media_key",
      ),
      env.DB.prepare("SELECT * FROM crm_so_deleted ORDER BY forecast_id"),
      env.DB.prepare("SELECT * FROM crm_erp_delivery ORDER BY so"),
    ]);
    const meta = new Map(
      metadata.results.map((row) => [String(row.key), String(row.value)]),
    );
    const collections: Record<string, unknown[]> = {};
    const collectionRevisions: Record<string, number> = {};
    for (const row of workspace.results) {
      const name = String(row.name);
      collections[name] = JSON.parse(String(row.body)) as unknown[];
      collectionRevisions[name] =
        typeof row.revision === "number" && row.revision >= 1
          ? row.revision
          : 1;
    }

    const exportedAt = new Date().toISOString();
    const dateStamp = exportedAt.slice(0, 10);
    return jsonResponse(
      200,
      {
        exportedAt,
        revision: Number(meta.get("revision") ?? "0"),
        sourceVersion: meta.get("source_version") ?? null,
        collections,
        collectionRevisions,
        erpSalesOrders: erpSalesOrders.results,
        soOrigins: soOrigins.results,
        testSoTrace: testSoTrace.results,
        soRequests: soRequests.results,
        forecasts: forecasts.results,
        fulfillmentOrders: fulfillmentOrders.results,
        fulfillmentHistory: fulfillmentHistory.results,
        mediaManifest: mediaManifest.results,
        soDeleted: soDeleted.results,
        erpDelivery: erpDelivery.results,
      },
      {
        "Content-Disposition": `attachment; filename="ddc-crm-snapshot-${dateStamp}.json"`,
      },
    );
  }

  if (url.pathname === "/api/crm/audit-logs" && request.method === "GET") {
    if (account.role_key !== "super_admin") {
      return jsonResponse(403, { error: "Super Admin access required" });
    }
    const rawLimit = Number(url.searchParams.get("limit") ?? "50");
    const limit = Number.isFinite(rawLimit)
      ? Math.min(Math.max(Math.trunc(rawLimit), 1), 200)
      : 50;

    const { results } = await env.DB.prepare(
      "SELECT id, actor_id, actor_username, actor_role, action, target, revision, detail_json, created_at FROM crm_audit_logs ORDER BY id DESC LIMIT ?",
    )
      .bind(limit)
      .all();

    return jsonResponse(200, { logs: results });
  }

  return jsonResponse(404, { error: "Workspace endpoint unavailable" });
}

const ERP_DATASETS = {
  products: {
    permission: "products",
    columns: [
      { key: "productNumber", label: "รหัสสินค้า" },
      { key: "productName", label: "ชื่อสินค้า" },
    ],
  },
  customers: {
    permission: "customers",
    columns: [
      { key: "customerAccount", label: "รหัสลูกค้า" },
      { key: "customerName", label: "ชื่อลูกค้า" },
    ],
  },
  stock: {
    permission: "erp_documents",
    columns: [
      { key: "itemNumber", label: "รหัสสินค้า" },
      { key: "onHandQuantity", label: "จำนวนคงเหลือทางกายภาพ" },
    ],
  },
} satisfies Record<
  ErpDataset,
  { permission: string; columns: { key: string; label: string }[] }
>;

async function erpReadGrants(
  env: WorkerEnv,
  role: string,
): Promise<Set<string>> {
  const { results } = await env.DB.prepare(
    `SELECT DISTINCT json_extract(p.value, '$.resource') AS resource
     FROM crm_collections c, json_each(c.body) p
     WHERE c.name = 'role_permissions'
       AND json_extract(p.value, '$.role_key') = ?
       AND json_extract(p.value, '$.action') = 'read'
       AND json_extract(p.value, '$.scope') = 'all'`,
  )
    .bind(role)
    .all<{ resource: string }>();
  return new Set(results.map((row) => row.resource));
}

import { isFieldSales, salesAccounts } from "./salesScope.ts";
async function handleErpApi(
  request: Request,
  url: URL,
  env: WorkerEnv,
  account: AccountIdentity | null,
  sessionHash: string | null,
  ctx: ExecutionContext,
): Promise<Response> {
  if (!account || !sessionHash) {
    return jsonResponse(401, {
      code: "crm_auth_required",
      error: "กรุณาเข้าสู่ระบบ CRM",
    });
  }
  if (!Object.is(env.ERP_READ_ENABLED, true)) {
    return jsonResponse(404, {
      code: "erp_disabled",
      error: "ERP integration is temporarily disabled.",
    });
  }
  const action = url.pathname.slice("/api/erp/".length);
  if (
    request.method !== "GET" ||
    (action !== "status" &&
      action !== "read" &&
      action !== "bridge" &&
      action !== "inventory" &&
      action !== "demand")
  ) {
    return jsonResponse(404, { error: "Unknown ERP operation" });
  }
  const grants =
    account.role_key === "super_admin"
      ? null
      : await erpReadGrants(env, account.role_key);
  const fieldSales = isFieldSales(account.role_key);
  const domainName = url.searchParams.get("domain");
  const historyRead =
    fieldSales &&
    action === "bridge" &&
    (domainName === "customer-orders" || domainName === "lines");
  if (fieldSales && action === "bridge" && !historyRead)
    return jsonResponse(403, { error: "Restricted ERP data" });
  if (historyRead) {
    const { loadDashboardReadGrants, restrictedDashboardResources } =
      await import("./dashboardAccess.ts");
    const permissions = await loadDashboardReadGrants(env.DB, account);
    const restricted = await restrictedDashboardResources(env.DB, account);
    if (
      ["customers", "sales_orders"].some(
        (key) =>
          restricted.has(key) ||
          (account.role_key === "sales_rep" && !permissions.has(key)),
      )
    )
      return jsonResponse(403, { error: "CRM read permission required" });
    const code =
      (domainName === "lines"
        ? url.searchParams.get("account")
        : url.searchParams.get("ref")) ?? "";
    const companyId = url.searchParams.get("companyId") ?? "";
    if (
      !validRef(code) ||
      !(await salesAccounts(env.DB, account.id)).get(code)?.has(companyId)
    )
      return jsonResponse(403, {
        code: "customer_not_assigned",
        error: "Customer is not assigned to you",
      });
  }
  if (!historyRead && grants && !grants.has("erp_integration")) {
    return jsonResponse(403, {
      code: "crm_erp_read_denied",
      error: "บทบาท CRM ของคุณยังไม่มีสิทธิ์อ่าน ERP",
    });
  }
  if (action === "bridge") {
    const domain = url.searchParams.get("domain") ?? "";
    const ref = (url.searchParams.get("ref") ?? "").trim();
    if (domain === "health") {
      if (account.role_key !== "super_admin")
        return jsonResponse(403, { error: "Admin only" });
      const health = await env.DB.prepare(
        "SELECT value FROM crm_meta WHERE key='inventory_bridge_health'",
      ).first<string>("value");
      return jsonResponse(200, { health: health ? JSON.parse(health) : null });
    }
    if (domain === "customer-orders") {
      if (
        !historyRead &&
        grants &&
        (!grants.has("sales_orders") || !grants.has("customers"))
      )
        return jsonResponse(403, { error: "CRM read permission required" });
      const offset = Number(url.searchParams.get("offset") ?? 0);
      if (
        !validRef(ref) ||
        !Number.isSafeInteger(offset) ||
        offset < 0 ||
        offset > 1000000
      )
        return jsonResponse(400, { error: "Invalid history request" });
      const match = await env.DB.prepare(
        `SELECT 1 FROM crm_collections c, json_each(c.body) j WHERE c.name='companies'
         AND json_extract(j.value,'$.custom_fields.d365_master.environment')='production'
         AND json_extract(j.value,'$.custom_fields.d365_master.company')='ddc'
         AND json_extract(j.value,'$.custom_fields.d365_master.customer_account')=? LIMIT 1`,
      )
        .bind(ref)
        .first();
      if (!match)
        return jsonResponse(404, { error: "D365 account not linked" });
      try {
        const { readCustomerOrderPage } = await import("./salesOrderMirror.ts");
        const signal = AbortSignal.any([
          request.signal,
          AbortSignal.timeout(30000),
        ]);
        const token = await getErpServiceToken(env, ctx);
        const result = await readCustomerOrderPage(token, signal, ref, offset);
        return jsonResponse(200, {
          ...result,
          readAt: new Date().toISOString(),
          company: "ddc",
          environment: "production",
        });
      } catch (e) {
        return jsonResponse(e instanceof ErpMcpError ? e.status : 502, {
          error:
            e instanceof ErpMcpError || e instanceof ErpServiceAuthError
              ? e.code
              : "D365 unavailable",
        });
      }
    }
    if (
      (!Object.hasOwn(sources, domain) && domain !== "chain") ||
      !validRef(ref)
    )
      return jsonResponse(400, { error: "Check dataset and reference" });
    const required =
      domain === "chain"
        ? ["sales_orders", "products", "customers", "erp_documents"]
        : [sources[domain as Domain][3]];
    if (!historyRead && grants && required.some((r) => !grants.has(r)))
      return jsonResponse(403, { error: "CRM read permission required" });
    const signal = AbortSignal.any([
      request.signal,
      AbortSignal.timeout(45000),
    ]);
    try {
      const token = await getErpServiceToken(env, ctx);
      if (historyRead) {
        const header = await readDomain(token, signal, "so", ref);
        if (
          header.length !== 1 ||
          header[0].OrderingCustomerAccountNumber !==
            url.searchParams.get("account")
        )
          return jsonResponse(403, { error: "Order outside assigned account" });
      }
      const data =
        domain === "chain"
          ? await readChain(token, ref, signal)
          : {
              result: {
                [domain]: await readDomain(
                  token,
                  signal,
                  domain as Domain,
                  ref,
                ),
              },
              errors: {},
            };
      if (domain === "chain" && data.errors.so)
        return jsonResponse(502, { error: "D365: " + data.errors.so });
      return jsonResponse(200, {
        company: "ddc",
        environment: "production",
        readAt: new Date().toISOString(),
        ...data,
      });
    } catch (e) {
      return jsonResponse(e instanceof ErpMcpError ? e.status : 502, {
        error:
          e instanceof ErpMcpError || e instanceof ErpServiceAuthError
            ? e.code
            : "D365 unavailable",
      });
    }
  }
  if (action === "status") {
    return jsonResponse(200, {
      configured: erpServiceConfigured(env),
      mode: "application",
    });
  }
  if (action === "demand" || action === "inventory") {
    return handleErpDemand(request, env, grants, ctx);
  }
  const domain = url.searchParams.get("domain");
  if (domain !== "products" && domain !== "customers" && domain !== "stock") {
    return jsonResponse(400, { error: "Unknown ERP dataset" });
  }
  if (grants && !grants.has(ERP_DATASETS[domain].permission)) {
    return jsonResponse(403, {
      code: "crm_erp_read_denied",
      error: "บทบาท CRM ของคุณยังไม่มีสิทธิ์อ่านข้อมูลชุดนี้",
    });
  }
  const read = async (token: string) =>
    readErpOData(
      token,
      domain,
      25,
      url.searchParams.get("after") ?? undefined,
      request.signal,
    );
  try {
    let token = await getErpServiceToken(env, ctx);
    let result: Awaited<ReturnType<typeof read>>;
    try {
      result = await read(token);
    } catch (error) {
      if (!(error instanceof ErpMcpError) || error.status !== 401) throw error;
      invalidateErpServiceToken(env, token);
      token = await getErpServiceToken(env, ctx);
      result = await read(token);
    }
    console.log(
      JSON.stringify({
        event: "erp_service_read",
        domain,
        status: 200,
        rowCount: result.rows.length,
      }),
    );
    return jsonResponse(200, {
      ...result,
      readAt: new Date().toISOString(),
      columns: ERP_DATASETS[domain].columns,
    });
  } catch (error) {
    if (error instanceof ErpMcpError || error instanceof ErpServiceAuthError) {
      const denied = error instanceof ErpMcpError && error.status === 401;
      const status = denied ? 403 : error.status;
      const code = denied ? "erp_service_identity_rejected" : error.code;
      console.warn(
        JSON.stringify({
          event: "erp_service_read",
          domain,
          status,
          code,
          ...(denied ? { upstreamStatus: 401 } : {}),
        }),
      );
      return jsonResponse(status, {
        code,
        error: denied
          ? "ERP rejected the CRM service identity. Verify the client ID and the mapped service user in ERP."
          : error.message,
      });
    }
    return jsonResponse(502, {
      error: "ERP did not complete the read request",
    });
  }
}

async function catalogItemNumbers(env: WorkerEnv): Promise<string[]> {
  const row = await env.DB.prepare(
    "SELECT body FROM crm_collections WHERE name = 'products'",
  ).first<{ body: string }>();
  const products = row ? (JSON.parse(row.body) as unknown) : [];
  return validDemandItems(
    Array.isArray(products)
      ? products.map((p) =>
          typeof p === "object" && p !== null
            ? (p as Record<string, unknown>).part_number
            : undefined,
        )
      : [],
  );
}

// Open demand and on-hand stock from ERP for every CRM catalog item number.
async function handleErpDemand(
  request: Request,
  env: WorkerEnv,
  grants: Set<string> | null,
  ctx: ExecutionContext,
): Promise<Response> {
  if (grants && !(grants.has("products") && grants.has("erp_documents"))) {
    return jsonResponse(403, {
      code: "crm_erp_read_denied",
      error: "บทบาท CRM ของคุณยังไม่มีสิทธิ์อ่านยอดสินค้าจาก ERP",
    });
  }
  const url = new URL(request.url);
  const inventory = url.pathname.endsWith("/erp/inventory");
  const codes = [...new Set((url.searchParams.get("items") ?? "").split(","))];
  const items = inventory
    ? validDemandItems(codes)
    : await catalogItemNumbers(env);
  if (inventory && (!items.length || items.length !== codes.length))
    return jsonResponse(400, {
      error: "Expected 1–100 valid D365 item numbers.",
    });
  const signal = AbortSignal.any([request.signal, AbortSignal.timeout(30_000)]);
  const read = async (token: string) =>
    inventory
      ? readInventory(token, items, signal)
      : readCatalogDemand(token, items, signal);
  try {
    let token = await getErpServiceToken(env, ctx);
    let rows: Awaited<ReturnType<typeof read>>;
    try {
      rows = await read(token);
    } catch (error) {
      if (!(error instanceof ErpMcpError) || error.status !== 401) throw error;
      invalidateErpServiceToken(env, token);
      token = await getErpServiceToken(env, ctx);
      rows = await read(token);
    }
    console.log(
      JSON.stringify({
        event: inventory ? "erp_inventory_read" : "erp_demand_read",
        status: 200,
        items: rows.length,
      }),
    );
    const readAt = new Date().toISOString();
    if (inventory && !url.pathname.startsWith("/api/view-as/"))
      ctx.waitUntil(
        env.DB.prepare(
          "INSERT INTO crm_inventory_cache(item,read_at,payload) SELECT json_extract(value,'$.itemNumber'),?,value FROM json_each(?) WHERE 1 ON CONFLICT(item) DO UPDATE SET read_at=excluded.read_at,payload=excluded.payload WHERE excluded.read_at>crm_inventory_cache.read_at",
        )
          .bind(readAt, JSON.stringify(rows))
          .run()
          .catch(() => console.warn("inventory_cache_write_failed")),
      );
    return jsonResponse(200, { company: "ddc", readAt, rows });
  } catch (error) {
    if (inventory && !request.signal.aborted) {
      const cached = await env.DB.prepare(
        "SELECT read_at,payload FROM crm_inventory_cache WHERE item IN (SELECT value FROM json_each(?)) AND read_at>=? ORDER BY read_at",
      )
        .bind(
          JSON.stringify(items),
          new Date(Date.now() - 86400000).toISOString(),
        )
        .all<{ read_at: string; payload: string }>();
      if (cached.results.length) {
        const sourceError =
          error instanceof ErpMcpError || error instanceof ErpServiceAuthError
            ? error.code
            : "erp_unavailable";
        console.warn(
          JSON.stringify({ event: "inventory_snapshot", sourceError }),
        );
        return jsonResponse(200, {
          company: "ddc",
          snapshot: true,
          sourceError,
          readAt: cached.results[0].read_at,
          rows: cached.results.map((r) => JSON.parse(r.payload)),
        });
      }
    }
    if (error instanceof ErpMcpError || error instanceof ErpServiceAuthError) {
      console.warn(
        JSON.stringify({
          event: inventory ? "erp_inventory_read" : "erp_demand_read",
          status: error.status,
          code: error.code,
        }),
      );
      return jsonResponse(error.status === 401 ? 403 : error.status, {
        code: error.code,
        error: error.message,
      });
    }
    return jsonResponse(502, {
      error: "ERP did not complete the read request",
    });
  }
}

export default {
  async scheduled(
    _event: ScheduledController,
    env: WorkerEnv,
    ctx: ExecutionContext,
  ) {
    if (!Object.is(env.ERP_READ_ENABLED, true)) return;
    const started = new Date().toISOString();
    const status: Record<string, unknown> = { started };
    try {
      const token = await getErpServiceToken(env, ctx);
      status.auth = 200;
      try {
        const { syncSalesOrders } = await import("./salesOrderMirror.ts");
        status.salesMirror = await syncSalesOrders(
          env.DB,
          token,
          AbortSignal.timeout(65000),
        );
      } catch {
        status.salesMirror = { error: "sync_failed" };
      }

      const signal = AbortSignal.timeout(40000);
      const probe = async (domain: Domain) => {
        const [set, key] = sources[domain],
          companyField = domain === "pr" ? "BuyingLegalEntityId" : "dataAreaId";
        try {
          const data = await odataGet(token, signal, {
            set,
            companyField,
            filter: companyField + " eq 'ddc'",
            fields: [companyField, key],
            top: 1,
            skip: 0,
          });
          return [domain, data.length ? "ok" : "empty"];
        } catch (e) {
          return [domain, e instanceof ErpMcpError ? e.status : "error"];
        }
      };
      const previous = await env.DB.prepare(
        "SELECT value FROM crm_meta WHERE key='inventory_bridge_health'",
      ).first<string>("value");
      const prior = previous ? JSON.parse(previous) : null;
      if (
        !prior?.checked ||
        Date.now() - Date.parse(prior.checked) >= 3600000
      ) {
        status.datasets = Object.fromEntries(
          await Promise.all((Object.keys(sources) as Domain[]).map(probe)),
        );
        status.checked = started;
        if ((status.datasets as Record<string, unknown>).so === "ok") {
          const example = await env.DB.prepare(
            "SELECT json_extract(body,'$.customerOrder.salesOrderNo') so FROM crm_fulfillment_orders WHERE json_extract(body,'$.customerOrder.salesOrderNo') GLOB 'SSO[0-9]*' ORDER BY json_array_length(body,'$.shipments') DESC LIMIT 1",
          ).first<string>("so");
          if (example && validRef(example)) {
            const proof = await readChain(token, example, signal);
            status.proof = {
              counts: Object.fromEntries(
                Object.entries(proof.result).map(([k, v]) => [k, v.length]),
              ),
              errors: proof.errors,
            };
          }
        }
      } else {
        status.datasets = prior.datasets;
        status.checked = prior.checked;
        status.proof = prior.proof;
      }

      // Customer addresses change rarely, so one read a day is enough.
      status.addresses = prior?.addresses;
      if (
        Object.is(env.CUSTOMER_ADDRESS_SYNC, true) &&
        (!prior?.addresses?.checked ||
          Date.now() - Date.parse(prior.addresses.checked) >= 86400000)
      ) {
        try {
          const { syncCustomerAddresses } =
            await import("./customerAddresses.ts");
          status.addresses = {
            checked: started,
            ...(await syncCustomerAddresses(
              env.DB,
              token,
              AbortSignal.timeout(60000),
            )),
          };
        } catch {
          status.addresses = { checked: started, error: "sync_failed" };
        }
      }

      // Check the same posted-document reads as the CRM, separately from
      // the hourly bridge probes. Only aggregate health goes into crm_meta.
      status.billing = prior?.billing;
      if (
        status.checked !== started &&
        (!prior?.billing?.checked ||
          Date.now() - Date.parse(prior.billing.checked) >= 3600000)
      ) {
        try {
          const { readBilling } = await import("./billing.ts");
          const accounts = await salesAccounts(env.DB, "all");
          const proof = await readBilling(
            [...accounts.keys()].map((account) => ({
              id: account,
              account,
              name: "",
              owner: null,
            })),
            null,
            async () => token,
            AbortSignal.timeout(40000),
          );
          status.billing = {
            checked: started,
            status: proof.billing.status,
            accounts: accounts.size,
            ...(proof.billing.status === "live"
              ? {
                  lines: proof.rows.length,
                  documents: new Set(proof.rows.map((row) => row.documentKey))
                    .size,
                  through: proof.coverage?.to,
                }
              : {}),
          };
        } catch {
          status.billing = { checked: started, status: "unavailable" };
        }
      }
      const keys = await env.DB.prepare(
        "SELECT item FROM crm_inventory_cache ORDER BY item LIMIT 100",
      ).all<{ item: string }>();
      const codes = validDemandItems([
        ...keys.results.map((x) => x.item),
        ...(await catalogItemNumbers(env)),
      ]);
      if (!codes.length) throw Error("empty");
      const rows = await readInventory(
        token,
        codes,
        AbortSignal.timeout(45000),
      );
      status.inventory = 200;
      status.count = rows.length;
      status.withStock = rows.filter((x) => x.stock != null).length;
      await env.DB.prepare(
        "INSERT INTO crm_inventory_cache(item,read_at,payload) SELECT json_extract(value,'$.itemNumber'),?,value FROM json_each(?) WHERE 1 ON CONFLICT(item) DO UPDATE SET read_at=excluded.read_at,payload=excluded.payload WHERE excluded.read_at>crm_inventory_cache.read_at",
      )
        .bind(started, JSON.stringify(rows))
        .run();
    } catch (e) {
      status.failure =
        e instanceof ErpMcpError || e instanceof ErpServiceAuthError
          ? e.code
          : "read_failed";
      status.status =
        e instanceof ErpMcpError || e instanceof ErpServiceAuthError
          ? e.status
          : 502;
    }
    await env.DB.prepare(
      "INSERT OR REPLACE INTO crm_meta(key,value) VALUES('inventory_bridge_health',?)",
    )
      .bind(JSON.stringify({ ...status, finished: new Date().toISOString() }))
      .run();
  },
  async fetch(
    request: Request,
    env: WorkerEnv,
    ctx: ExecutionContext,
  ): Promise<Response> {
    const url = new URL(request.url);
    try {
      if (["POST", "PUT", "PATCH", "DELETE"].includes(request.method)) {
        if (request.headers.get("Origin") !== url.origin) {
          return jsonResponse(403, { error: "Request origin not allowed" });
        }
      }

      const cookieName = cookieNameFor(url);
      const token = extractCookie(request, cookieName);
      const tokenHash = token ? await sha256Hex(token) : null;
      const session = await findAuthenticatedAccount(env, tokenHash);
      let account: AccountIdentity | AccountRow | null = session;
      // Use a distinct API namespace, including for native media links.
      // No session cookie or account is replaced when a preview starts.
      if (url.pathname.startsWith("/api/view-as/")) {
        if (!session) return jsonResponse(401, { error: "Sign in required" });
        if (session.role_key !== "super_admin")
          return jsonResponse(
            403,
            { error: "Super Admin access required" },
            { "X-DDC-Preview": "unavailable" },
          );
        if (request.method !== "GET" && request.method !== "HEAD")
          return jsonResponse(403, {
            error: "Read-only preview",
            code: "preview_read_only",
          });
        const [, , , target, ...path] = url.pathname.split("/");
        url.pathname = "/api/" + path.join("/");
        account = await previewAccount(env.DB, target);
        if (!account)
          return jsonResponse(
            403,
            { error: "Preview unavailable" },
            { "X-DDC-Preview": "unavailable" },
          );
        if (url.pathname === "/api/crm/workspace")
          console.log(
            JSON.stringify({
              event: "admin_view_preview",
              actorId: session.id,
              targetId: account.id,
              role: account.role_key,
            }),
          );
      }

      if (url.pathname.startsWith("/api/lan-accounts/")) {
        const action = url.pathname.slice("/api/lan-accounts/".length);
        return await handleAccountApi(
          request,
          env,
          ctx,
          url,
          action,
          account,
          tokenHash,
          cookieName,
        );
      }

      if (url.pathname === "/api/erp" || url.pathname.startsWith("/api/erp/")) {
        return await handleErpApi(request, url, env, account, tokenHash, ctx);
      }

      if (url.pathname.startsWith("/api/media/")) {
        return await handleMediaApi(request, env, url, account);
      }

      if (url.pathname === "/api/crm/dashboard-evidence") {
        return await handleDashboardEvidence(request, env.DB, account);
      }
      if (url.pathname === "/api/crm/dashboard-history") {
        return await handleDashboardHistory(
          request,
          env.DB,
          account,
          Object.is(env.ERP_READ_ENABLED, true) && erpServiceConfigured(env)
            ? async (rejected?: string) => {
                if (rejected) invalidateErpServiceToken(env, rejected);
                return getErpServiceToken(env, ctx);
              }
            : undefined,
        );
      }

      if (
        url.pathname === "/api/crm/fulfillment" ||
        url.pathname.startsWith("/api/crm/fulfillment/")
      ) {
        return await handleFulfillmentApi(
          request,
          url,
          env.DB,
          account,
          url.origin === "https://crm.example.test"
            ? env.SO_SANDBOX_TOKEN
            : undefined,
          {
            client: env.SO_TEST_CLIENT_ID,
            secret: env.SO_TEST_CLIENT_SECRET,
            production:
              env.SO_PRODUCTION_WRITE_ENABLED === true &&
              env.SO_WRITE_CLIENT_ID &&
              env.SO_WRITE_CLIENT_SECRET
                ? {
                    client: env.SO_WRITE_CLIENT_ID,
                    secret: env.SO_WRITE_CLIENT_SECRET,
                  }
                : undefined,
          },
        );
      }

      if (url.pathname.startsWith("/api/crm/")) {
        return await handleWorkspaceApi(request, env, url, account);
      }

      if (url.pathname.startsWith("/api/")) {
        return jsonResponse(404, { error: "API route not found" });
      }

      if (!account) {
        if (
          request.method === "GET" &&
          (url.pathname === "/" || url.pathname === "/index.html")
        ) {
          return serveLoginPage();
        }
        return jsonResponse(401, {
          error: "กรุณาเข้าสู่ระบบ / Sign in required",
        });
      }

      if (request.method !== "GET" && request.method !== "HEAD") {
        return new Response(null, { status: 405, headers: SECURITY_HEADERS });
      }

      const assetResponse = await env.ASSETS.fetch(request);
      const output = new Response(assetResponse.body, assetResponse);
      for (const [key, value] of Object.entries(SECURITY_HEADERS)) {
        output.headers.set(key, value);
      }
      return output;
    } catch (error) {
      console.error(
        JSON.stringify({
          event: "worker_unhandled_error",
          path: url.pathname,
          error: error instanceof Error ? error.message : String(error),
        }),
      );
      return jsonResponse(500, { error: "Internal server error" });
    }
  },
} satisfies ExportedHandler<Env>;
