CREATE TABLE IF NOT EXISTS battle_votes (
  id TEXT PRIMARY KEY, battle_id TEXT NOT NULL, choice TEXT NOT NULL,
  voter_id TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  UNIQUE(battle_id, voter_id));
