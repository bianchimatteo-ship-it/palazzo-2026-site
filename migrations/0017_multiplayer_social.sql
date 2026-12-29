-- Multiplayer social layer (worker-mp-social.js): presence, quick match queue, privacy settings, blocks and reports, quick messages, seasonal ratings, private tournaments.
-- ADDITIVE ONLY: new mp_* tables and indexes, nothing of the accounts, saves, billing, push or the earlier multiplayer tables is changed.
-- The Worker creates these tables lazily (and only when MULTIPLAYER_ENABLED=1); this file documents the schema and can be applied to the TEST database after checking that its id is not the Production one.
-- Retention (sweepMultiplayer): queue and presence are short lived, requests 3 days, reports one year; account deletion removes or anonymises every row that names the user (purgeMultiplayerUser).
CREATE TABLE IF NOT EXISTS mp_settings (user_id TEXT PRIMARY KEY, presence TEXT NOT NULL DEFAULT 'friends', last_seen INTEGER NOT NULL DEFAULT 1, activity INTEGER NOT NULL DEFAULT 1, ranking INTEGER NOT NULL DEFAULT 1, updated_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS mp_presence (user_id TEXT PRIMARY KEY, state TEXT NOT NULL, match_id TEXT, seen_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS mp_queue (user_id TEXT PRIMARY KEY, key TEXT NOT NULL, config TEXT NOT NULL, setup TEXT NOT NULL, joined_at TEXT NOT NULL, refreshed_at TEXT NOT NULL, matched_match_id TEXT);
CREATE INDEX IF NOT EXISTS mp_queue_key ON mp_queue (key, refreshed_at);
CREATE TABLE IF NOT EXISTS mp_blocks (blocker TEXT NOT NULL, blocked TEXT NOT NULL, at TEXT NOT NULL, PRIMARY KEY (blocker, blocked));
CREATE TABLE IF NOT EXISTS mp_reports (id TEXT PRIMARY KEY, reporter TEXT NOT NULL, reported TEXT NOT NULL, match_id TEXT, reason TEXT NOT NULL, note TEXT, at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS mp_quick (id INTEGER PRIMARY KEY AUTOINCREMENT, match_id TEXT NOT NULL, seat TEXT NOT NULL, code TEXT NOT NULL, event_id INTEGER, at TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS mp_quick_match ON mp_quick (match_id, id);
CREATE TABLE IF NOT EXISTS mp_ratings (user_id TEXT NOT NULL, season TEXT NOT NULL, rating INTEGER NOT NULL DEFAULT 1000, played INTEGER NOT NULL DEFAULT 0, won INTEGER NOT NULL DEFAULT 0, lost INTEGER NOT NULL DEFAULT 0, completed INTEGER NOT NULL DEFAULT 0, abandoned INTEGER NOT NULL DEFAULT 0, ranked INTEGER NOT NULL DEFAULT 0, updated_at TEXT NOT NULL, PRIMARY KEY (user_id, season));
CREATE TABLE IF NOT EXISTS mp_rating_log (match_id TEXT PRIMARY KEY, season TEXT NOT NULL, a_user TEXT, b_user TEXT, delta_a INTEGER NOT NULL, delta_b INTEGER NOT NULL, counted INTEGER NOT NULL, reason TEXT, at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS mp_tournaments (id TEXT PRIMARY KEY, owner_id TEXT, name TEXT NOT NULL, size INTEGER NOT NULL, status TEXT NOT NULL, config TEXT NOT NULL, seed TEXT NOT NULL, round INTEGER NOT NULL DEFAULT 0, code_hash TEXT, created_at TEXT NOT NULL, started_at TEXT, finished_at TEXT, winner_slot INTEGER, updated_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS mp_tournament_players (tournament_id TEXT NOT NULL, slot INTEGER NOT NULL, user_id TEXT, name TEXT NOT NULL, setup TEXT NOT NULL, status TEXT NOT NULL, joined_at TEXT NOT NULL, PRIMARY KEY (tournament_id, slot));
CREATE UNIQUE INDEX IF NOT EXISTS mp_tournament_user ON mp_tournament_players (tournament_id, user_id) WHERE user_id IS NOT NULL;
CREATE TABLE IF NOT EXISTS mp_tournament_matches (tournament_id TEXT NOT NULL, round INTEGER NOT NULL, pos INTEGER NOT NULL, match_id TEXT, a_slot INTEGER, b_slot INTEGER, winner_slot INTEGER, status TEXT NOT NULL, start_by TEXT, PRIMARY KEY (tournament_id, round, pos));
CREATE TABLE IF NOT EXISTS mp_tournament_invites (tournament_id TEXT NOT NULL, user_id TEXT NOT NULL, from_user TEXT NOT NULL, status TEXT NOT NULL, created_at TEXT NOT NULL, PRIMARY KEY (tournament_id, user_id));
