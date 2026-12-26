-- Reward Center, achievements, global profile and Politicando Pass (additive: nothing is dropped, renamed or rewritten).
-- The Worker creates the same tables and adds the same columns by itself (ensureSchema, migrateRewards): this file documents them and can be run before the deploy. Running it twice fails on the first ALTER and changes nothing else:
-- the Worker checks PRAGMA table_info, so a database that already has the columns needs no file at all.
ALTER TABLE credit_ledger ADD COLUMN source TEXT NOT NULL DEFAULT 'iap';
ALTER TABLE credit_ledger ADD COLUMN source_id TEXT;
ALTER TABLE credit_ledger ADD COLUMN type TEXT NOT NULL DEFAULT 'funds';
ALTER TABLE credit_ledger ADD COLUMN payload TEXT;
ALTER TABLE credit_ledger ADD COLUMN season_id TEXT;
ALTER TABLE credit_ledger ADD COLUMN cycle_index INTEGER;
ALTER TABLE credit_ledger ADD COLUMN expires_at TEXT;
ALTER TABLE credit_ledger ADD COLUMN request_id TEXT;
ALTER TABLE credit_ledger ADD COLUMN chosen TEXT;
ALTER TABLE credit_ledger ADD COLUMN updated_at TEXT;
ALTER TABLE save_state ADD COLUMN facts TEXT;
CREATE TABLE IF NOT EXISTS credit_ledger_events (id INTEGER PRIMARY KEY AUTOINCREMENT, ledger_id TEXT NOT NULL, user_id TEXT NOT NULL, kind TEXT NOT NULL, career_id TEXT, detail TEXT, at TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS credit_ledger_events_user ON credit_ledger_events (user_id, id);
CREATE TABLE IF NOT EXISTS achievement_progress (user_id TEXT NOT NULL, career_id TEXT NOT NULL, metrics TEXT NOT NULL, updated_at TEXT NOT NULL, PRIMARY KEY (user_id, career_id));
CREATE TABLE IF NOT EXISTS achievements (user_id TEXT NOT NULL, achievement_id TEXT NOT NULL, tier INTEGER NOT NULL, version INTEGER NOT NULL, scope TEXT NOT NULL, source_ref TEXT, retro INTEGER NOT NULL DEFAULT 0, unlocked_at TEXT NOT NULL, PRIMARY KEY (user_id, achievement_id, tier));
CREATE TABLE IF NOT EXISTS cosmetic_grants (user_id TEXT NOT NULL, item_id TEXT NOT NULL, source TEXT NOT NULL, season_id TEXT, granted_at TEXT NOT NULL, PRIMARY KEY (user_id, item_id));
CREATE TABLE IF NOT EXISTS profiles (user_id TEXT PRIMARY KEY, display_name TEXT NOT NULL, name_norm TEXT NOT NULL, named INTEGER NOT NULL DEFAULT 0, name_changed_at TEXT, bio TEXT, avatar TEXT, equipped TEXT, showcase TEXT, privacy TEXT NOT NULL DEFAULT 'amici', rev INTEGER NOT NULL DEFAULT 1, updated_at TEXT NOT NULL);
CREATE UNIQUE INDEX IF NOT EXISTS profiles_name ON profiles (name_norm);
CREATE TABLE IF NOT EXISTS pass_xp_events (user_id TEXT NOT NULL, season_id TEXT NOT NULL, event_id TEXT NOT NULL, source TEXT NOT NULL, xp INTEGER NOT NULL, day TEXT NOT NULL, career_id TEXT, at TEXT NOT NULL, PRIMARY KEY (user_id, season_id, event_id));
CREATE TABLE IF NOT EXISTS pass_missions (user_id TEXT NOT NULL, season_id TEXT NOT NULL, mission_key TEXT NOT NULL, base TEXT, progress INTEGER NOT NULL DEFAULT 0, completed_at TEXT, xp INTEGER NOT NULL DEFAULT 0, updated_at TEXT NOT NULL, PRIMARY KEY (user_id, season_id, mission_key));
CREATE TABLE IF NOT EXISTS pass_claims (user_id TEXT NOT NULL, season_id TEXT NOT NULL, track TEXT NOT NULL, level INTEGER NOT NULL, claimed_at TEXT NOT NULL, auto INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (user_id, season_id, track, level));
CREATE TABLE IF NOT EXISTS pass_rights (id TEXT PRIMARY KEY, user_id TEXT NOT NULL, kind TEXT NOT NULL, season_id TEXT, source TEXT NOT NULL, state TEXT NOT NULL, starts_at INTEGER, ends_at INTEGER, level_cap INTEGER, created_at TEXT NOT NULL, updated_at TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS pass_rights_user ON pass_rights (user_id);
CREATE TABLE IF NOT EXISTS adfree_grants (id TEXT PRIMARY KEY, user_id TEXT NOT NULL, days INTEGER NOT NULL, source TEXT NOT NULL, state TEXT NOT NULL, starts_at INTEGER, ends_at INTEGER, created_at TEXT NOT NULL, updated_at TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS adfree_grants_user ON adfree_grants (user_id);
