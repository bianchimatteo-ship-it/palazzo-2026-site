-- Multiplayer "Partito contro partito" (worker-multiplayer.js). ADDITIVE ONLY: new tables, nothing of the accounts, saves or billing is touched.
-- It is applied to the TEST database only, after checking that its id is not the Production one; the Worker also creates these tables lazily, and only when MULTIPLAYER_ENABLED=1, so Production never gets them.
CREATE TABLE IF NOT EXISTS mp_matches (id TEXT PRIMARY KEY, owner_id TEXT NOT NULL, mode TEXT NOT NULL, status TEXT NOT NULL, visibility TEXT NOT NULL, config TEXT NOT NULL, seed TEXT NOT NULL, week INTEGER NOT NULL DEFAULT 1, revision INTEGER NOT NULL DEFAULT 1, state TEXT, deadline_at TEXT, extension TEXT, created_at TEXT NOT NULL, updated_at TEXT NOT NULL, started_at TEXT, finished_at TEXT, winner_seat TEXT, result TEXT);
CREATE INDEX IF NOT EXISTS mp_matches_status ON mp_matches (status, visibility);
CREATE TABLE IF NOT EXISTS mp_players (match_id TEXT NOT NULL, seat TEXT NOT NULL, user_id TEXT, kind TEXT NOT NULL, name TEXT NOT NULL, setup TEXT NOT NULL, start_confirmed INTEGER NOT NULL DEFAULT 0, joined_at TEXT NOT NULL, last_seen_at TEXT, PRIMARY KEY (match_id, seat));
CREATE INDEX IF NOT EXISTS mp_players_user ON mp_players (user_id);
CREATE TABLE IF NOT EXISTS mp_invites (code_hash TEXT PRIMARY KEY, match_id TEXT NOT NULL, created_at TEXT NOT NULL, expires_at TEXT NOT NULL, used_at TEXT);
CREATE TABLE IF NOT EXISTS mp_turns (match_id TEXT NOT NULL, week INTEGER NOT NULL, seat TEXT NOT NULL, decisions TEXT NOT NULL, status TEXT NOT NULL, auto TEXT, key TEXT, updated_at TEXT NOT NULL, PRIMARY KEY (match_id, week, seat));
CREATE TABLE IF NOT EXISTS mp_events (id INTEGER PRIMARY KEY AUTOINCREMENT, match_id TEXT NOT NULL, week INTEGER NOT NULL, seat TEXT, kind TEXT NOT NULL, text TEXT NOT NULL, payload TEXT, at TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS mp_events_match ON mp_events (match_id, id);
CREATE TABLE IF NOT EXISTS mp_snapshots (match_id TEXT NOT NULL, week INTEGER NOT NULL, revision INTEGER NOT NULL, state TEXT NOT NULL, hash TEXT NOT NULL, at TEXT NOT NULL, PRIMARY KEY (match_id, week, revision));
CREATE TABLE IF NOT EXISTS mp_negotiations (match_id TEXT NOT NULL, id TEXT NOT NULL, from_seat TEXT NOT NULL, to_seat TEXT NOT NULL, type TEXT NOT NULL, status TEXT NOT NULL, terms TEXT NOT NULL, week INTEGER NOT NULL, history TEXT NOT NULL, updated_at TEXT NOT NULL, PRIMARY KEY (match_id, id));
CREATE TABLE IF NOT EXISTS mp_requests (user_id TEXT NOT NULL, key TEXT NOT NULL, route TEXT NOT NULL, status INTEGER, body TEXT, at TEXT NOT NULL, PRIMARY KEY (user_id, key));
CREATE TABLE IF NOT EXISTS mp_limits (bucket TEXT PRIMARY KEY, count INTEGER NOT NULL, expires INTEGER NOT NULL);
