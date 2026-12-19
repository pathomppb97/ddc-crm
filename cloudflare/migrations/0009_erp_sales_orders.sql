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
