-- One save counts once for the Politicando Pass (worker-pass.js): the ladder of what was already counted for each life of a career, and the revision of the save that brought each step. Only a new table: nothing existing changes.
CREATE TABLE IF NOT EXISTS pass_save_events (user_id TEXT NOT NULL, season_id TEXT NOT NULL, lineage TEXT NOT NULL, step INTEGER NOT NULL, save_ref TEXT NOT NULL, metrics TEXT NOT NULL, at TEXT NOT NULL, PRIMARY KEY (user_id, season_id, lineage, step));
CREATE UNIQUE INDEX IF NOT EXISTS pass_save_events_ref ON pass_save_events (user_id, season_id, save_ref);
