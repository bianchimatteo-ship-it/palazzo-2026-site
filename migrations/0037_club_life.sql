-- FINAL RELEASE: the clubs. The register of the valid matches (worker-mp-plays.js), the page of a club: description, logo, rules, organisers, challenges between members (worker-mp-club-life.js), its tournaments (worker-mp-club-tours.js). New tables only: nothing existing is changed or removed, every statement can be repeated. To go back: the previous Worker ignores them.
CREATE TABLE IF NOT EXISTS mp_valid_matches (match_id TEXT PRIMARY KEY, engine TEXT NOT NULL, season TEXT NOT NULL, at TEXT NOT NULL, valid INTEGER NOT NULL, why TEXT, pair TEXT, run TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS mp_valid_matches_pair ON mp_valid_matches (pair, at);
CREATE TABLE IF NOT EXISTS mp_valid_plays (match_id TEXT NOT NULL, user_id TEXT NOT NULL, side INTEGER NOT NULL, season TEXT NOT NULL, at TEXT NOT NULL, club_id TEXT, outcome INTEGER NOT NULL, inside INTEGER NOT NULL DEFAULT 0, points INTEGER NOT NULL, PRIMARY KEY (match_id, user_id));
CREATE INDEX IF NOT EXISTS mp_valid_plays_user ON mp_valid_plays (user_id, season, at);
CREATE INDEX IF NOT EXISTS mp_valid_plays_club ON mp_valid_plays (club_id, season, at);
CREATE TABLE IF NOT EXISTS mp_club_profiles (club_id TEXT PRIMARY KEY, about TEXT NOT NULL DEFAULT '', crest TEXT, updated_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS mp_club_images (club_id TEXT PRIMARY KEY, print TEXT NOT NULL, mime TEXT NOT NULL, data TEXT NOT NULL, bytes INTEGER NOT NULL, by_user TEXT, hidden INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS mp_club_flags (club_id TEXT NOT NULL, print TEXT NOT NULL, user_id TEXT NOT NULL, at TEXT NOT NULL, PRIMARY KEY (club_id, print, user_id));
CREATE TABLE IF NOT EXISTS mp_club_rules (club_id TEXT NOT NULL, rev INTEGER NOT NULL, text TEXT NOT NULL, by_user TEXT, at TEXT NOT NULL, PRIMARY KEY (club_id, rev));
CREATE TABLE IF NOT EXISTS mp_club_organisers (user_id TEXT PRIMARY KEY, club_id TEXT NOT NULL, by_user TEXT, at TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS mp_club_organisers_club ON mp_club_organisers (club_id);
CREATE TABLE IF NOT EXISTS mp_club_duels (match_id TEXT PRIMARY KEY, club_id TEXT NOT NULL, from_user TEXT, to_user TEXT, created_at TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS mp_club_duels_club ON mp_club_duels (club_id, created_at);
CREATE TABLE IF NOT EXISTS mp_club_tours (tour_id TEXT PRIMARY KEY, club_id TEXT NOT NULL, about TEXT NOT NULL DEFAULT '', starts_at TEXT NOT NULL, round_days INTEGER NOT NULL, closed INTEGER NOT NULL DEFAULT 0, note TEXT, by_user TEXT, created_at TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS mp_club_tours_club ON mp_club_tours (club_id, created_at);
