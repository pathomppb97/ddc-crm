CREATE TABLE IF NOT EXISTS crm_inventory_cache (item TEXT PRIMARY KEY, read_at TEXT NOT NULL, payload TEXT NOT NULL CHECK(json_valid(payload)));
