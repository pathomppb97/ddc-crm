CREATE TABLE IF NOT EXISTS crm_test_so_trace (
  so TEXT PRIMARY KEY,
  reference TEXT NOT NULL UNIQUE,
  request_id TEXT UNIQUE REFERENCES crm_so_requests(id),
  checked_at TEXT NOT NULL,
  evidence TEXT NOT NULL CHECK(json_valid(evidence))
);
