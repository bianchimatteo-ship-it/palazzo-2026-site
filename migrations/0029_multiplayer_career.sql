-- The Multiplayer career (worker-mp-career.js, CAREER_SCHEMA): rooms, seats with a whole career each, events, effects between players, agreements, debates, watchers, invitations, ladders of their own.
-- Additive and repeatable: no existing table is touched. To go back: the tables of this file can stay where they are, nothing else reads them.
CREATE TABLE IF NOT EXISTS mp_rooms (id TEXT PRIMARY KEY, owner_id TEXT, status TEXT NOT NULL, visibility TEXT NOT NULL, config TEXT NOT NULL, key TEXT NOT NULL, ladder TEXT NOT NULL, code TEXT, secret TEXT NOT NULL, clock TEXT, revision INTEGER NOT NULL DEFAULT 1, cup_id TEXT, created_at TEXT NOT NULL, updated_at TEXT NOT NULL, started_at TEXT, deadline_at TEXT, finished_at TEXT, result TEXT);
CREATE INDEX IF NOT EXISTS mp_rooms_open ON mp_rooms (status, visibility, key, created_at);
CREATE UNIQUE INDEX IF NOT EXISTS mp_rooms_code ON mp_rooms (code) WHERE code IS NOT NULL;
CREATE TABLE IF NOT EXISTS mp_room_seats (room_id TEXT NOT NULL, seat TEXT NOT NULL, team INTEGER NOT NULL, role TEXT NOT NULL, user_id TEXT, name TEXT NOT NULL, draft TEXT, state TEXT, step INTEGER NOT NULL DEFAULT 0, revision INTEGER NOT NULL DEFAULT 1, week INTEGER NOT NULL DEFAULT 1, status TEXT NOT NULL, print TEXT, card TEXT, score INTEGER NOT NULL DEFAULT 0, history TEXT NOT NULL DEFAULT '[]', pauses TEXT NOT NULL DEFAULT '[]', auto INTEGER NOT NULL DEFAULT 0, reached_at TEXT, joined_at TEXT NOT NULL, last_play_at TEXT, seen_at TEXT, updated_at TEXT NOT NULL, PRIMARY KEY (room_id, seat));
CREATE INDEX IF NOT EXISTS mp_room_seats_user ON mp_room_seats (user_id, status, updated_at);
CREATE TABLE IF NOT EXISTS mp_room_events (id INTEGER PRIMARY KEY AUTOINCREMENT, room_id TEXT NOT NULL, seat TEXT, audience TEXT NOT NULL, kind TEXT NOT NULL, text TEXT NOT NULL, payload TEXT, at TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS mp_room_events_room ON mp_room_events (room_id, id);
CREATE TABLE IF NOT EXISTS mp_room_effects (id INTEGER PRIMARY KEY AUTOINCREMENT, room_id TEXT NOT NULL, seat TEXT NOT NULL, effect TEXT NOT NULL, at TEXT NOT NULL, used_step INTEGER);
CREATE INDEX IF NOT EXISTS mp_room_effects_seat ON mp_room_effects (room_id, seat, used_step);
CREATE TABLE IF NOT EXISTS mp_room_deals (id TEXT PRIMARY KEY, room_id TEXT NOT NULL, kind TEXT NOT NULL, from_seat TEXT NOT NULL, to_seat TEXT NOT NULL, status TEXT NOT NULL, week INTEGER NOT NULL, terms TEXT NOT NULL, created_at TEXT NOT NULL, updated_at TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS mp_room_deals_room ON mp_room_deals (room_id, status);
CREATE TABLE IF NOT EXISTS mp_room_debates (id TEXT PRIMARY KEY, room_id TEXT NOT NULL, topic TEXT NOT NULL, a_seat TEXT NOT NULL, b_seat TEXT NOT NULL, status TEXT NOT NULL, phase INTEGER NOT NULL DEFAULT 0, state TEXT NOT NULL, revision INTEGER NOT NULL DEFAULT 1, due_at TEXT, created_at TEXT NOT NULL, updated_at TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS mp_room_debates_room ON mp_room_debates (room_id, status);
CREATE TABLE IF NOT EXISTS mp_room_watchers (room_id TEXT NOT NULL, user_id TEXT NOT NULL, seen_at TEXT NOT NULL, PRIMARY KEY (room_id, user_id));
CREATE TABLE IF NOT EXISTS mp_room_invites (room_id TEXT NOT NULL, user_id TEXT NOT NULL, from_user TEXT NOT NULL, seat TEXT, status TEXT NOT NULL, created_at TEXT NOT NULL, PRIMARY KEY (room_id, user_id));
CREATE INDEX IF NOT EXISTS mp_room_invites_user ON mp_room_invites (user_id, status);
CREATE TABLE IF NOT EXISTS mp_room_ratings (holder TEXT NOT NULL, season TEXT NOT NULL, ladder TEXT NOT NULL, rating INTEGER NOT NULL DEFAULT 1000, played INTEGER NOT NULL DEFAULT 0, won INTEGER NOT NULL DEFAULT 0, lost INTEGER NOT NULL DEFAULT 0, best INTEGER NOT NULL DEFAULT 0, updated_at TEXT NOT NULL, PRIMARY KEY (holder, season, ladder));
CREATE INDEX IF NOT EXISTS mp_room_ratings_board ON mp_room_ratings (season, ladder, rating);
CREATE TABLE IF NOT EXISTS mp_room_rating_log (room_id TEXT NOT NULL, holder TEXT NOT NULL, ladder TEXT NOT NULL, delta INTEGER NOT NULL, counted INTEGER NOT NULL, reason TEXT, at TEXT NOT NULL, PRIMARY KEY (room_id, holder));
