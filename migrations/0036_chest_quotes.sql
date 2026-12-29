-- FINAL RELEASE: the quote shown before the payment of a chest and the draw of a purchased chest (worker-chest-quotes.js). New tables only: nothing existing is changed, every statement can be repeated. To go back: DROP the two tables; a chest without its draw is drawn when it is opened, as before.
CREATE TABLE IF NOT EXISTS chest_quotes (id TEXT PRIMARY KEY, user_id TEXT NOT NULL, product_id TEXT NOT NULL, fingerprint TEXT NOT NULL, odds TEXT NOT NULL, state TEXT NOT NULL DEFAULT 'aperto', created_at TEXT NOT NULL, expires_at TEXT NOT NULL, confirmed_at TEXT, used_by TEXT);
CREATE INDEX IF NOT EXISTS chest_quotes_user ON chest_quotes (user_id, product_id, state, created_at);
CREATE TABLE IF NOT EXISTS chest_draws (chest_id TEXT PRIMARY KEY, user_id TEXT NOT NULL, kind TEXT NOT NULL, contents TEXT NOT NULL, quote_id TEXT, aligned INTEGER, created_at TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS chest_draws_user ON chest_draws (user_id, kind);
