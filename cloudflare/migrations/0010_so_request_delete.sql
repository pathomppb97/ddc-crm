CREATE TABLE IF NOT EXISTS crm_so_deleted (
  forecast_id TEXT PRIMARY KEY REFERENCES crm_forecasts(id),
  deleted_at TEXT NOT NULL, deleted_by TEXT NOT NULL
);
