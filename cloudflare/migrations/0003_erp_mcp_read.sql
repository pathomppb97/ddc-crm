CREATE TABLE IF NOT EXISTS crm_erp_grants (
  session_hash TEXT PRIMARY KEY REFERENCES crm_sessions(token) ON DELETE CASCADE,
  ciphertext TEXT NOT NULL,
  expires INTEGER NOT NULL,
  pending_state TEXT
);
