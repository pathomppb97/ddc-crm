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
