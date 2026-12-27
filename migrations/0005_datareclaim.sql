-- DataReclaim secure submission backend (preview MVP).
-- DO NOT APPLY TO PRODUCTION D1 until: legal/security review, preview D1
-- rehearsal with fake data, env secrets set, and Nicole's explicit go-ahead.
-- Personal data exists ONLY inside pii_ciphertext (AES-256-GCM, key in env).
-- email_hash / bucket_hash are keyed HMACs; raw email and raw IP never stored.

CREATE TABLE IF NOT EXISTS reclaim_authorizations (
  id TEXT PRIMARY KEY,
  email_hash TEXT,                       -- HMAC lookup; nulled on erasure
  pii_ciphertext TEXT,                   -- base64(iv || AES-GCM(JSON PII)); nulled on erasure
  status TEXT NOT NULL DEFAULT 'received'
    CHECK (status IN ('received','verified','queued','sent','awaiting_reply','completed','revoked','expired')),
  company_count INTEGER NOT NULL DEFAULT 0,
  request_types_json TEXT NOT NULL DEFAULT '[]',
  auth_text_version TEXT NOT NULL,       -- exact authorization text the user signed
  receipt_token_hash TEXT,               -- SHA-256 of one-time user receipt token
  idempotency_hash TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  completed_at TEXT,
  erased_at TEXT,
  retain_until TEXT NOT NULL             -- hard retention cap; purge after this
);
CREATE INDEX IF NOT EXISTS idx_reclaim_status_created
  ON reclaim_authorizations (status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_reclaim_email_hash
  ON reclaim_authorizations (email_hash);
CREATE UNIQUE INDEX IF NOT EXISTS idx_reclaim_idempotency
  ON reclaim_authorizations (idempotency_hash) WHERE idempotency_hash IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_reclaim_retain
  ON reclaim_authorizations (retain_until) WHERE pii_ciphertext IS NOT NULL;

-- Append-only audit. NO personal data in any column (meta = counts/status only).
CREATE TABLE IF NOT EXISTS reclaim_audit (
  id TEXT PRIMARY KEY,
  actor TEXT NOT NULL CHECK (actor IN ('user','admin','admin-purge','system')),
  action TEXT NOT NULL,
  target_id TEXT,
  meta_json TEXT NOT NULL DEFAULT '{}',
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS idx_reclaim_audit_created ON reclaim_audit (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_reclaim_audit_target ON reclaim_audit (target_id);

-- Fixed-window rate limits, keyed by HMAC hash (never raw IP/email).
CREATE TABLE IF NOT EXISTS reclaim_rate_limits (
  bucket_hash TEXT NOT NULL,
  window_start INTEGER NOT NULL,
  count INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (bucket_hash, window_start)
);
