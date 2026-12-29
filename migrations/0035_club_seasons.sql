-- REV4: the season of the clubs (worker-mp-club-season.js). New tables only: nothing existing is changed, every statement can be repeated. To go back: DROP the five tables; the clubs, their members and their ladders stay as they are.
CREATE TABLE IF NOT EXISTS mp_club_history (club_id TEXT NOT NULL, user_id TEXT NOT NULL, joined_at TEXT NOT NULL, left_at TEXT, why TEXT, PRIMARY KEY (user_id, club_id, joined_at));
CREATE INDEX IF NOT EXISTS mp_club_history_club ON mp_club_history (club_id, joined_at);
CREATE TABLE IF NOT EXISTS mp_club_plays (room_id TEXT NOT NULL, user_id TEXT NOT NULL, club_id TEXT NOT NULL, season TEXT NOT NULL, at TEXT NOT NULL, PRIMARY KEY (room_id, user_id));
CREATE INDEX IF NOT EXISTS mp_club_plays_season ON mp_club_plays (season, club_id, user_id);
CREATE TABLE IF NOT EXISTS mp_club_seasons (season TEXT PRIMARY KEY, ends_at TEXT NOT NULL, closed_at TEXT NOT NULL, run TEXT NOT NULL, clubs INTEGER NOT NULL, chests INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS mp_club_season_standings (season TEXT NOT NULL, position INTEGER NOT NULL, club_id TEXT NOT NULL, name TEXT NOT NULL, abbr TEXT NOT NULL, color TEXT NOT NULL, score INTEGER NOT NULL, played INTEGER NOT NULL, won INTEGER NOT NULL, lost INTEGER NOT NULL, last_at TEXT NOT NULL, members INTEGER NOT NULL, eligible INTEGER NOT NULL, chest TEXT, count INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (season, position));
CREATE INDEX IF NOT EXISTS mp_club_season_standings_club ON mp_club_season_standings (club_id, season);
CREATE TABLE IF NOT EXISTS mp_club_season_members (season TEXT NOT NULL, club_id TEXT NOT NULL, slot INTEGER NOT NULL, user_id TEXT, joined_at TEXT NOT NULL, played INTEGER NOT NULL, eligible INTEGER NOT NULL, why TEXT, chest TEXT, count INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (season, club_id, slot));
CREATE INDEX IF NOT EXISTS mp_club_season_members_user ON mp_club_season_members (user_id, season);
-- The members of today enter the history with the day they joined, so that who was already in a club is a member when the season ends.
-- @verify SELECT COUNT(*) AS n FROM mp_club_members m WHERE NOT EXISTS (SELECT 1 FROM mp_club_history h WHERE h.user_id = m.user_id AND h.club_id = m.club_id AND h.joined_at = m.joined_at)
INSERT OR IGNORE INTO mp_club_history (club_id, user_id, joined_at) SELECT club_id, user_id, joined_at FROM mp_club_members;
