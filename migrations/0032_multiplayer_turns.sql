-- The turn of each player of an asynchronous Multiplayer career (worker-mp-career.js, CAREER_SCHEMA): since when he is on his week, and how many weeks in a row the staff closed for him.
-- Seven days for each turn, sixty for the whole match. Additive and repeatable: no existing table is touched, a match without a row here counts from its last move. To go back: DROP TABLE mp_room_turns.
CREATE TABLE IF NOT EXISTS mp_room_turns (room_id TEXT NOT NULL, seat TEXT NOT NULL, since TEXT NOT NULL, late INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (room_id, seat));
CREATE INDEX IF NOT EXISTS mp_room_turns_since ON mp_room_turns (since);
