-- Multiplayer: friends and direct challenges (worker-multiplayer.js). ADDITIVE ONLY: new tables, nothing of the accounts, saves, billing or of the existing mp_* tables is changed.
-- Applied to the TEST database only (after checking that its id is not the Production one); the Worker also creates these tables lazily, and only when MULTIPLAYER_ENABLED=1.
-- mp_friend_requests: one row per direction (A→B), a state (pending, accepted, declined, cancelled) and the time of the last change (the cooldown after a refusal).
CREATE TABLE IF NOT EXISTS mp_friend_requests (from_user TEXT NOT NULL, to_user TEXT NOT NULL, status TEXT NOT NULL, created_at TEXT NOT NULL, updated_at TEXT NOT NULL, PRIMARY KEY (from_user, to_user), CHECK (from_user <> to_user));
CREATE INDEX IF NOT EXISTS mp_friend_requests_to ON mp_friend_requests (to_user, status);
-- mp_friends: one row per pair, stored with user_a < user_b, so a friendship can never be duplicated or reversed.
CREATE TABLE IF NOT EXISTS mp_friends (user_a TEXT NOT NULL, user_b TEXT NOT NULL, since TEXT NOT NULL, PRIMARY KEY (user_a, user_b), CHECK (user_a < user_b));
CREATE INDEX IF NOT EXISTS mp_friends_b ON mp_friends (user_b);
-- mp_challenges: a direct challenge is a private lobby of mp_matches with an addressee, an expiry (48 h) and a state (pending, accepted, declined, cancelled, expired); one pending challenge per pair of users.
CREATE TABLE IF NOT EXISTS mp_challenges (id TEXT PRIMARY KEY, match_id TEXT NOT NULL, from_user TEXT NOT NULL, to_user TEXT NOT NULL, status TEXT NOT NULL, created_at TEXT NOT NULL, expires_at TEXT NOT NULL, updated_at TEXT NOT NULL, CHECK (from_user <> to_user));
CREATE INDEX IF NOT EXISTS mp_challenges_to ON mp_challenges (to_user, status);
CREATE UNIQUE INDEX IF NOT EXISTS mp_challenges_pending ON mp_challenges (from_user, to_user) WHERE status = 'pending';
