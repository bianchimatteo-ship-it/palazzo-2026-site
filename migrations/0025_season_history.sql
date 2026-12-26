-- THE HISTORY OF THE RANKINGS (worker-mp-archive.js): the final ranking of every season, written once when it ends and kept for good. New tables only: nothing that exists is changed.
-- The triggers refuse to delete a row or to change a figure; a deleted account only loses its name.
CREATE TABLE IF NOT EXISTS mp_season_archive (season TEXT PRIMARY KEY, number INTEGER NOT NULL, starts_at TEXT NOT NULL, ends_at TEXT NOT NULL, closed_at TEXT NOT NULL, run TEXT NOT NULL, participants INTEGER NOT NULL, ranked INTEGER NOT NULL, hidden INTEGER NOT NULL DEFAULT 0, digest TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS mp_season_standings (season TEXT NOT NULL, position INTEGER NOT NULL, user_id TEXT, name TEXT, look TEXT, score INTEGER NOT NULL, rating INTEGER NOT NULL, activity INTEGER NOT NULL, adjustment INTEGER NOT NULL, played INTEGER NOT NULL, won INTEGER NOT NULL, lost INTEGER NOT NULL, matches INTEGER NOT NULL, reliability INTEGER, outside TEXT, PRIMARY KEY (season, position));
CREATE INDEX IF NOT EXISTS mp_season_standings_user ON mp_season_standings (user_id, season);
CREATE TRIGGER IF NOT EXISTS mp_season_standings_keep BEFORE DELETE ON mp_season_standings BEGIN SELECT RAISE(ABORT, 'archivio-definitivo'); END;
CREATE TRIGGER IF NOT EXISTS mp_season_standings_fixed BEFORE UPDATE OF season, position, score, rating, activity, adjustment, played, won, lost, matches, reliability, outside ON mp_season_standings BEGIN SELECT RAISE(ABORT, 'archivio-definitivo'); END;
CREATE TRIGGER IF NOT EXISTS mp_season_archive_keep BEFORE DELETE ON mp_season_archive BEGIN SELECT RAISE(ABORT, 'archivio-definitivo'); END;
CREATE TRIGGER IF NOT EXISTS mp_season_archive_fixed BEFORE UPDATE ON mp_season_archive BEGIN SELECT RAISE(ABORT, 'archivio-definitivo'); END;
