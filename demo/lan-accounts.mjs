import {
  randomBytes,
  createHash,
  scryptSync,
  timingSafeEqual,
} from "node:crypto";
import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { pathToFileURL } from "node:url";
import { DEFAULT_ROLE_KEYS } from "../src/ddc/domain/defaultPermissions.ts";
import { serveRemoteLogin } from "./remote-login.mjs";

const cookieName = "ddc_lan_session";
const sessionSeconds = 8 * 60 * 60;
const passwordHash = (password, salt) =>
  scryptSync(password, salt, 64).toString("hex");
const tokenHash = (token) => createHash("sha256").update(token).digest("hex");
const sessionKey = (token, name) =>
  tokenHash(name === cookieName ? token : `${name}:${token}`);
const usernamePattern = /^[a-z0-9][a-z0-9._-]{2,31}$/;
const roles = new Set(
  DEFAULT_ROLE_KEYS.filter((role) => role !== "super_admin"),
);
const validPassword = (value) =>
  typeof value === "string" && value.length > 0 && value.length <= 128;
const matches = (account, password) =>
  timingSafeEqual(
    Buffer.from(account.hash, "hex"),
    Buffer.from(passwordHash(password, account.salt), "hex"),
  );
const dummy = { salt: randomBytes(16).toString("hex"), hash: "00".repeat(64) };
const normalize = (value) =>
  typeof value === "string" ? value.trim().toLowerCase() : "";
const now = () => Math.floor(Date.now() / 1000);

function openAccounts() {
  const file = resolve(
    process.env.DDC_LAN_ACCOUNTS_DB || ".lan-demo/accounts.sqlite",
  );
  mkdirSync(dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  db.exec(`
    PRAGMA busy_timeout = 5000;
    PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS accounts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL, role_key TEXT NOT NULL,
      salt TEXT NOT NULL, hash TEXT NOT NULL, disabled INTEGER NOT NULL DEFAULT 0
    );
    CREATE TABLE IF NOT EXISTS sessions (
      token TEXT PRIMARY KEY, account_id INTEGER NOT NULL REFERENCES accounts(id),
      expires INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS login_limits (
      client TEXT PRIMARY KEY, attempts INTEGER NOT NULL, expires INTEGER NOT NULL
    );
  `);
  return db;
}

function credentials(password) {
  const salt = randomBytes(16).toString("hex");
  return [salt, passwordHash(password, salt)];
}

const publicAccount = (account) => ({
  id: 1_000_000 + account.id,
  username: account.username,
  roleKey: account.role_key,
  disabled: Boolean(account.disabled),
});

function setSessionCookie(res, token, seconds, secure, name) {
  res.setHeader(
    "Set-Cookie",
    `${name}=${token}; Path=/; Max-Age=${seconds}; HttpOnly; SameSite=Strict${secure ? "; Secure" : ""}`,
  );
}

function issueSession(db, res, id, secure, name) {
  const token = randomBytes(32).toString("hex");
  db.prepare("DELETE FROM sessions WHERE expires <= ?").run(now());
  db.prepare("INSERT INTO sessions VALUES (?, ?, ?)").run(
    sessionKey(token, name),
    id,
    now() + sessionSeconds,
  );
  setSessionCookie(res, token, sessionSeconds, secure, name);
}

function send(res, status, payload) {
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
  });
  res.end(JSON.stringify(payload));
}

async function readBody(req) {
  let size = 0;
  const chunks = [];
  for await (const chunk of req) {
    size += chunk.length;
    if (size > 4096)
      throw Object.assign(new Error("Request too large"), { status: 413 });
    chunks.push(chunk);
  }
  const result = JSON.parse(Buffer.concat(chunks).toString());
  if (!result || typeof result !== "object" || Array.isArray(result))
    throw new SyntaxError("Invalid data");
  return result;
}

const meetsRemotePasswordPolicy = (username, password) =>
  validPassword(password) &&
  password.length >= 12 &&
  normalize(password) !== normalize(username);

function middleware(db, tunnelOrigin) {
  const name = tunnelOrigin ? "ddc_remote_session" : cookieName;
  return async (req, res, next) => {
    const path = req.url?.split("?")[0];
    const accountApi = path?.startsWith("/api/lan-accounts/");
    if (!tunnelOrigin && !accountApi) return next();
    try {
      if (
        tunnelOrigin &&
        (req.socket.remoteAddress !== "127.0.0.1" ||
          req.headers.host !== tunnelOrigin.host)
      ) {
        return send(res, 403, { error: "Request host not allowed" });
      }
      const secure = Boolean(tunnelOrigin || req.socket.encrypted);
      const action = accountApi ? path.slice("/api/lan-accounts/".length) : "";
      const token = req.headers.cookie
        ?.split(/;\s*/)
        .find((value) => value.startsWith(name + "="))
        ?.split("=")[1];
      const key = token && sessionKey(token, name);
      const findAccount = () =>
        key &&
        db
          .prepare(
            `
          SELECT accounts.* FROM sessions JOIN accounts ON accounts.id = sessions.account_id
          WHERE sessions.token = ? AND sessions.expires > ? AND accounts.disabled = 0
        `,
          )
          .get(key, now());
      if (tunnelOrigin) {
        res.setHeader("Cache-Control", "private, no-store");
        if (!accountApi) {
          if (findAccount()) return next();
          if (
            (path === "/" || path === "/index.html") &&
            req.method === "GET"
          ) {
            return serveRemoteLogin(res);
          }
          return send(res, 401, { error: "Sign in required" });
        }
      }
      let body;
      if (req.method === "POST") {
        const origin =
          tunnelOrigin?.origin ??
          `${secure ? "https" : "http"}://${req.headers.host}`;
        if (
          req.headers.origin !== origin ||
          req.headers["content-type"]?.split(";")[0] !== "application/json"
        ) {
          return send(res, 403, { error: "Request origin not allowed" });
        }
        body = await readBody(req);
      }
      const account = findAccount();
      if (action === "login" && req.method === "POST") {
        const { username, password } = body;
        if (tunnelOrigin && !meetsRemotePasswordPolicy(username, password)) {
          return send(res, 403, {
            error:
              "สำหรับการใช้งานนอก LAN ให้ตั้งรหัสผ่านอย่างน้อย 12 ตัวอักษรที่ต่างจากชื่อผู้ใช้",
          });
        }
        const client =
          (tunnelOrigin ? "remote:" : "lan:") +
          (req.socket.remoteAddress ?? "unknown");
        const limit = db
          .prepare("SELECT * FROM login_limits WHERE client = ?")
          .get(client);
        if (limit?.expires > now() && limit.attempts >= 12) {
          return send(res, 429, {
            error: "ลองเข้าสู่ระบบใหม่ในอีกสักครู่ / Try again shortly",
          });
        }
        const candidate = db
          .prepare("SELECT * FROM accounts WHERE username = ?")
          .get(normalize(username));
        const correct =
          validPassword(password) && matches(candidate ?? dummy, password);
        if (!candidate || candidate.disabled || !correct) {
          const active = limit?.expires > now();
          db.prepare(
            "INSERT OR REPLACE INTO login_limits VALUES (?, ?, ?)",
          ).run(
            client,
            active ? limit.attempts + 1 : 1,
            active ? limit.expires : now() + 120,
          );
          return send(res, 401, {
            error:
              "ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง / Invalid username or password",
          });
        }
        db.prepare("DELETE FROM login_limits WHERE client = ?").run(client);
        if (key) db.prepare("DELETE FROM sessions WHERE token = ?").run(key);
        issueSession(db, res, candidate.id, secure, name);
        return send(res, 200, publicAccount(candidate));
      }
      if (action === "logout" && req.method === "POST") {
        if (key) db.prepare("DELETE FROM sessions WHERE token = ?").run(key);
        setSessionCookie(res, "", 0, secure, name);
        return send(res, 200, {});
      }
      if (!account)
        return send(res, 401, { error: "กรุณาเข้าสู่ระบบ / Sign in required" });
      if (action === "session" && req.method === "GET")
        return send(res, 200, publicAccount(account));
      if (action === "password" && req.method === "POST") {
        const { currentPassword, newPassword } = body;
        if (
          tunnelOrigin &&
          !meetsRemotePasswordPolicy(account.username, newPassword)
        ) {
          return send(res, 400, {
            error:
              "สำหรับการใช้งานนอก LAN ให้ตั้งรหัสผ่านอย่างน้อย 12 ตัวอักษรที่ต่างจากชื่อผู้ใช้",
          });
        }
        if (
          !validPassword(newPassword) ||
          !validPassword(currentPassword) ||
          !matches(account, currentPassword)
        ) {
          return send(res, 400, {
            error: "ตรวจสอบรหัสผ่าน / Check your passwords",
          });
        }
        db.prepare("UPDATE accounts SET salt = ?, hash = ? WHERE id = ?").run(
          ...credentials(newPassword),
          account.id,
        );
        db.prepare(
          "DELETE FROM sessions WHERE account_id = ? AND token != ?",
        ).run(account.id, key);
        return send(res, 200, {});
      }
      if (account.role_key !== "super_admin")
        return send(res, 403, { error: "Super Admin access required" });
      if (action === "users" && req.method === "GET") {
        return send(
          res,
          200,
          db
            .prepare(
              "SELECT id, username, role_key, disabled FROM accounts ORDER BY username",
            )
            .all()
            .map(publicAccount),
        );
      }
      if (action === "users" && req.method === "POST") {
        const username = normalize(body.username);
        if (!usernamePattern.test(username) || !roles.has(body.roleKey)) {
          return send(res, 400, {
            error: "ชื่อผู้ใช้หรือสิทธิ์ไม่ถูกต้อง / Invalid username or role",
          });
        }
        if (
          db.prepare("SELECT id FROM accounts WHERE username = ?").get(username)
        ) {
          return send(res, 409, {
            error: "ชื่อผู้ใช้นี้มีอยู่แล้ว / Username already exists",
          });
        }
        db.prepare(
          "INSERT INTO accounts (username, role_key, salt, hash) VALUES (?, ?, ?, ?)",
        ).run(username, body.roleKey, ...credentials(username));
        return send(res, 201, {});
      }
      if (action === "manage" && req.method === "POST") {
        const { id, operation, roleKey } = body;
        const target =
          Number.isSafeInteger(id) &&
          db
            .prepare("SELECT id, username, role_key FROM accounts WHERE id = ?")
            .get(id - 1_000_000);
        if (!target || target.role_key === "super_admin")
          return send(res, 404, { error: "Account unavailable" });
        if (operation === "reset") {
          db.prepare("UPDATE accounts SET salt = ?, hash = ? WHERE id = ?").run(
            ...credentials(target.username),
            target.id,
          );
        } else if (operation === "disable" || operation === "enable") {
          db.prepare("UPDATE accounts SET disabled = ? WHERE id = ?").run(
            Number(operation === "disable"),
            target.id,
          );
        } else if (operation === "role" && roles.has(roleKey)) {
          db.prepare("UPDATE accounts SET role_key = ? WHERE id = ?").run(
            roleKey,
            target.id,
          );
        } else {
          return send(res, 400, { error: "Invalid account operation" });
        }
        db.prepare("DELETE FROM sessions WHERE account_id = ?").run(target.id);
        return send(res, 200, {});
      }
      return send(res, 404, { error: "Account endpoint unavailable" });
    } catch (error) {
      const status = error.status ?? (error instanceof SyntaxError ? 400 : 500);
      if (status === 500)
        console.error("LAN account request failed:", error.code ?? error.name);
      if (!res.headersSent)
        send(res, status, { error: "Could not process account request" });
    }
  };
}

export function lanAccountsPlugin(tunnelOrigin) {
  const attach = (server) => {
    const db = openAccounts();
    server.middlewares.use(middleware(db, tunnelOrigin));
    server.httpServer?.once("close", () => db.close());
  };
  return {
    name: "ddc-lan-accounts",
    configureServer(server) {
      if (tunnelOrigin)
        throw new Error("Use a loopback preview for tunnel access");
      attach(server);
    },
    configurePreviewServer(server) {
      if (tunnelOrigin && server.config.preview.host !== "127.0.0.1") {
        throw new Error("Tunnel preview must bind to 127.0.0.1");
      }
      attach(server);
    },
  };
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(resolve(process.argv[1])).href
) {
  if (process.argv[2] !== "bootstrap")
    throw new Error("Use the bootstrap command");
  const username = normalize(process.argv[3] ?? "admin");
  const password = process.env.DDC_LAN_ADMIN_PASSWORD;
  if (!usernamePattern.test(username) || !validPassword(password)) {
    throw new Error("Provide a valid username and DDC_LAN_ADMIN_PASSWORD");
  }
  const db = openAccounts();
  try {
    const result = db
      .prepare(
        `
      INSERT INTO accounts (username, role_key, salt, hash)
      SELECT ?, 'super_admin', ?, ?
      WHERE NOT EXISTS (SELECT 1 FROM accounts WHERE role_key = 'super_admin')
    `,
      )
      .run(username, ...credentials(password));
    process.stdout.write(
      result.changes
        ? "Super Admin created.\n"
        : "Super Admin already exists.\n",
    );
  } finally {
    db.close();
  }
}
