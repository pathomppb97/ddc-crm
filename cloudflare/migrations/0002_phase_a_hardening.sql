-- Phase A Hardening: per-collection revision + immutable audit log table
ALTER TABLE crm_collections ADD COLUMN revision INTEGER NOT NULL DEFAULT 1;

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

CREATE INDEX IF NOT EXISTS idx_crm_audit_logs_created_at ON crm_audit_logs(created_at);
CREATE INDEX IF NOT EXISTS idx_crm_audit_logs_target ON crm_audit_logs(target);
