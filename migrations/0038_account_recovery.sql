-- The one-time recovery code of an account (only its hash): for who has no verified e-mail. The Worker also creates the table on first use, so nothing depends on applying this by hand. To go back: DROP TABLE account_recovery.
CREATE TABLE IF NOT EXISTS account_recovery (user_id TEXT PRIMARY KEY, code_hash TEXT NOT NULL, created_at TEXT NOT NULL);
