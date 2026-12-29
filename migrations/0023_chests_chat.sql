-- Only new tables and indexes: nothing existing changes, and running it twice does nothing.
-- The chests of the account (worker-chests.js)
CREATE TABLE IF NOT EXISTS reward_chests (id TEXT PRIMARY KEY, user_id TEXT NOT NULL, kind TEXT NOT NULL, edition TEXT, source TEXT NOT NULL, source_id TEXT NOT NULL, season_id TEXT, state TEXT NOT NULL DEFAULT 'disponibile', contents TEXT, created_at TEXT NOT NULL, opened_at TEXT, delivered_at TEXT, seen_at TEXT);
CREATE INDEX IF NOT EXISTS reward_chests_user ON reward_chests (user_id, state, created_at);
-- The private chat between friends and the words of a reported message (worker-mp-chat.js)
CREATE TABLE IF NOT EXISTS mp_chat (seq INTEGER PRIMARY KEY AUTOINCREMENT, pair TEXT NOT NULL, from_user TEXT NOT NULL, to_user TEXT NOT NULL, client_id TEXT NOT NULL, kind TEXT NOT NULL, body TEXT NOT NULL, at TEXT NOT NULL);
CREATE UNIQUE INDEX IF NOT EXISTS mp_chat_once ON mp_chat (from_user, client_id);
CREATE INDEX IF NOT EXISTS mp_chat_pair ON mp_chat (pair, seq);
CREATE INDEX IF NOT EXISTS mp_chat_to ON mp_chat (to_user, seq);
CREATE TABLE IF NOT EXISTS mp_chat_state (user_id TEXT NOT NULL, peer TEXT NOT NULL, last_read INTEGER NOT NULL DEFAULT 0, cleared INTEGER NOT NULL DEFAULT 0, muted INTEGER NOT NULL DEFAULT 0, updated_at TEXT NOT NULL, PRIMARY KEY (user_id, peer));
CREATE TABLE IF NOT EXISTS mp_report_evidence (report_id TEXT PRIMARY KEY, seq INTEGER NOT NULL, kind TEXT NOT NULL, body TEXT NOT NULL, sent_at TEXT NOT NULL);
-- The quiet hours of the phone notifications (worker-push.js)
CREATE TABLE IF NOT EXISTS push_quiet (user_id TEXT PRIMARY KEY, from_hour INTEGER NOT NULL, to_hour INTEGER NOT NULL, zone TEXT NOT NULL, updated_at TEXT NOT NULL);
