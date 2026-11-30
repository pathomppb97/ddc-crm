import { randomBytes } from "node:crypto";
import { writeFileSync, unlinkSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { resolve } from "node:path";

const PBKDF2_ITERATIONS = 100_000;
const username = (process.argv[2] ?? "admin").trim().toLowerCase();
const password = process.env.DDC_ADMIN_PASSWORD;

if (!/^[a-z0-9][a-z0-9._-]{2,31}$/.test(username)) {
  throw new Error("Invalid admin username");
}
if (!password || password.length < 12 || password.length > 128) {
  throw new Error("Set DDC_ADMIN_PASSWORD (12-128 characters) before running");
}

const salt = randomBytes(16).toString("hex");
const encoder = new TextEncoder();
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
    salt: encoder.encode(salt),
  },
  keyMaterial,
  256,
);
const hash = Buffer.from(bits).toString("hex");
const now = Math.floor(Date.now() / 1000);

const sql = `INSERT INTO crm_accounts (username, role_key, salt, hash, disabled, created_at, updated_at)
SELECT '${username}', 'super_admin', '${salt}', '${hash}', 0, ${now}, ${now}
WHERE NOT EXISTS (SELECT 1 FROM crm_accounts WHERE role_key = 'super_admin');\n`;

const tmpSql = resolve(".wrangler", "bootstrap-admin.tmp.sql");
writeFileSync(tmpSql, sql, { encoding: "utf8", mode: 0o600 });

try {
  const wranglerBin = resolve(
    "node_modules",
    ".bin",
    process.platform === "win32" ? "wrangler.cmd" : "wrangler",
  );
  execFileSync(
    wranglerBin,
    ["d1", "execute", "ddc-crm-main", "--remote", "--file", tmpSql],
    {
      stdio: "inherit",
      shell: process.platform === "win32",
    },
  );
} finally {
  try {
    unlinkSync(tmpSql);
  } catch {
    // ignore cleanup error
  }
}
