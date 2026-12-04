CREATE TABLE IF NOT EXISTS crm_accounts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT UNIQUE NOT NULL,
  role_key TEXT NOT NULL,
  salt TEXT NOT NULL,
  hash TEXT NOT NULL,
  disabled INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS crm_sessions (
  token TEXT PRIMARY KEY,
  account_id INTEGER NOT NULL REFERENCES crm_accounts(id) ON DELETE CASCADE,
  expires INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS crm_erp_grants (
  session_hash TEXT PRIMARY KEY REFERENCES crm_sessions(token) ON DELETE CASCADE,
  ciphertext TEXT NOT NULL,
  expires INTEGER NOT NULL,
  pending_state TEXT
);

CREATE TABLE IF NOT EXISTS crm_login_limits (
  client TEXT PRIMARY KEY,
  attempts INTEGER NOT NULL,
  expires INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS crm_collections (
  name TEXT PRIMARY KEY,
  body TEXT NOT NULL,
  revision INTEGER NOT NULL DEFAULT 1,
  updated_at INTEGER NOT NULL,
  updated_by TEXT
);

CREATE TABLE IF NOT EXISTS crm_meta (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS crm_audit_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  actor_id TEXT,
  actor_username TEXT,
  actor_role TEXT,
  action TEXT NOT NULL,
  target TEXT,
  revision INTEGER,
  detail_json TEXT,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_crm_sessions_expires ON crm_sessions(expires);
CREATE INDEX IF NOT EXISTS idx_crm_sessions_account ON crm_sessions(account_id);
CREATE INDEX IF NOT EXISTS idx_crm_audit_logs_created_at ON crm_audit_logs(created_at);
CREATE INDEX IF NOT EXISTS idx_crm_audit_logs_target ON crm_audit_logs(target);
