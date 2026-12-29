-- The search for an opponent goes on with the game closed (worker-mp-search.js): one stored request per player, with its settings, its end and what happened to it. Only a new table: nothing existing changes
-- (the old mp_queue, which lived while a page was open, is no longer written).
CREATE TABLE IF NOT EXISTS mp_searches (id TEXT PRIMARY KEY, user_id TEXT NOT NULL, key TEXT NOT NULL, config TEXT NOT NULL, setup TEXT NOT NULL, prefs TEXT NOT NULL, live INTEGER NOT NULL DEFAULT 0, status TEXT NOT NULL, reason TEXT, match_id TEXT, created_at TEXT NOT NULL, expires_at TEXT NOT NULL, refreshed_at TEXT NOT NULL, updated_at TEXT NOT NULL, seen_at TEXT);
CREATE UNIQUE INDEX IF NOT EXISTS mp_searches_open ON mp_searches (user_id) WHERE status = 'searching';
CREATE INDEX IF NOT EXISTS mp_searches_key ON mp_searches (key, status, created_at);
CREATE INDEX IF NOT EXISTS mp_searches_user ON mp_searches (user_id, status, updated_at);
