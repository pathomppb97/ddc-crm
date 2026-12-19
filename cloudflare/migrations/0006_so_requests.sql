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
