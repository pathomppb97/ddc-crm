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

CREATE TABLE IF NOT EXISTS crm_forecasts (id TEXT PRIMARY KEY, owner_id INTEGER NOT NULL, revision INTEGER NOT NULL, body TEXT NOT NULL, updated_by TEXT NOT NULL, updated_at TEXT NOT NULL);

CREATE TABLE IF NOT EXISTS crm_so_requests (
  id TEXT PRIMARY KEY,
  forecast_id TEXT NOT NULL REFERENCES crm_forecasts(id),
  owner_id INTEGER NOT NULL,
  requested_by TEXT NOT NULL,
  created_at TEXT NOT NULL,
  body TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',erp_header TEXT,
  reviewed_by TEXT,
  reviewed_at TEXT,
  reason TEXT,
  erp_so TEXT UNIQUE
);
CREATE INDEX IF NOT EXISTS idx_so_requests_plan ON crm_so_requests(forecast_id, status);

CREATE TABLE IF NOT EXISTS crm_test_so_trace (
  so TEXT PRIMARY KEY,
  reference TEXT NOT NULL UNIQUE,
  request_id TEXT UNIQUE REFERENCES crm_so_requests(id),
  checked_at TEXT NOT NULL,
  evidence TEXT NOT NULL CHECK(json_valid(evidence))
);

CREATE TABLE IF NOT EXISTS crm_inventory_cache (item TEXT PRIMARY KEY, read_at TEXT NOT NULL, payload TEXT NOT NULL CHECK(json_valid(payload)));

CREATE TABLE IF NOT EXISTS crm_erp_sales_orders (
  so TEXT PRIMARY KEY, account TEXT NOT NULL, reference TEXT NOT NULL,
  status TEXT NOT NULL, created_at TEXT NOT NULL, receipt TEXT,
  checked_at TEXT NOT NULL, request_id TEXT UNIQUE REFERENCES crm_so_requests(id)
);
CREATE INDEX IF NOT EXISTS idx_erp_so_account ON crm_erp_sales_orders(account,created_at);
CREATE TABLE IF NOT EXISTS crm_so_origins (
  forecast_id TEXT PRIMARY KEY REFERENCES crm_forecasts(id),
  channel TEXT NOT NULL, created_at TEXT NOT NULL, actor TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS crm_so_deleted (
  forecast_id TEXT PRIMARY KEY REFERENCES crm_forecasts(id),
  deleted_at TEXT NOT NULL, deleted_by TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS crm_erp_delivery (
  so TEXT PRIMARY KEY, name TEXT, address TEXT,
  checked_at TEXT NOT NULL
);
