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
