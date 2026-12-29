-- THE LOGOS OF THE PARTIES OF THE MULTIPLAYER (worker-mp-logos.js): small pictures uploaded by the players for their own party, at most 24 KB each and twelve for an account. A new table only: nothing that exists is changed.
CREATE TABLE IF NOT EXISTS mp_logos (id TEXT NOT NULL, user_id TEXT NOT NULL, mime TEXT NOT NULL, data TEXT NOT NULL, bytes INTEGER NOT NULL, created_at TEXT NOT NULL, used_at TEXT NOT NULL, PRIMARY KEY (id, user_id));
CREATE INDEX IF NOT EXISTS mp_logos_user ON mp_logos (user_id, used_at);
