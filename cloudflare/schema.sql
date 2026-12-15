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

CREATE TABLE IF NOT EXISTS crm_workspace_media (
  media_key TEXT PRIMARY KEY NOT NULL,
  folder TEXT NOT NULL CHECK (folder IN ('parts', 'field-visits', 'attachments', 'avatars')),
  owner_id INTEGER NOT NULL REFERENCES crm_accounts(id),
  content_type TEXT NOT NULL CHECK (content_type IN ('image/jpeg', 'image/png', 'image/webp', 'image/gif', 'application/pdf')),
  byte_size INTEGER NOT NULL CHECK (byte_size BETWEEN 1 AND 5242880),
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS crm_workspace_media_chunks (
  media_key TEXT NOT NULL REFERENCES crm_workspace_media(media_key),
  chunk_index INTEGER NOT NULL CHECK (chunk_index BETWEEN 0 AND 19),
  content_base64 TEXT NOT NULL CHECK (length(content_base64) BETWEEN 4 AND 349528),
  PRIMARY KEY (media_key, chunk_index)
) WITHOUT ROWID;

CREATE TABLE IF NOT EXISTS crm_fulfillment_orders (
  id TEXT PRIMARY KEY NOT NULL,
  order_no_key TEXT NOT NULL UNIQUE,
  owner_id INTEGER NOT NULL REFERENCES crm_accounts(id),
  revision INTEGER NOT NULL CHECK (revision >= 1),
  body TEXT NOT NULL CHECK (json_valid(body)),
  submitted_by INTEGER REFERENCES crm_accounts(id),
  updated_at TEXT NOT NULL,
  updated_by TEXT NOT NULL,
  mutation_id TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS crm_fulfillment_history (
  order_id TEXT NOT NULL REFERENCES crm_fulfillment_orders(id),
  revision INTEGER NOT NULL CHECK (revision >= 1),
  action TEXT NOT NULL,
  actor_id INTEGER NOT NULL REFERENCES crm_accounts(id),
  actor_username TEXT NOT NULL,
  reason TEXT,
  body TEXT NOT NULL CHECK (json_valid(body)),
  created_at TEXT NOT NULL,
  PRIMARY KEY (order_id, revision)
);

CREATE INDEX IF NOT EXISTS idx_crm_fulfillment_owner ON crm_fulfillment_orders(owner_id, id);
