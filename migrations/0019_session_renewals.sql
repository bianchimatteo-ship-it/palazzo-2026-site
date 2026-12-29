-- A renewed session replaces the old one only when it is used for the first time: an answer lost on the way never signs the player out. Only adds: no existing table is altered.
CREATE TABLE IF NOT EXISTS session_renewals (new_hash TEXT PRIMARY KEY, old_hash TEXT NOT NULL, user_id TEXT NOT NULL, at TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS session_renewals_old ON session_renewals (old_hash);
