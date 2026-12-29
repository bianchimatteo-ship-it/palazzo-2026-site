-- THE WHEEL (worker-wheel.js) and the bundle «Compra tutto» (worker-bundle.js): new tables and indexes only, repeatable. No existing row or table is touched.
-- wheel_spins: one row for each spin, unique for (account, day, kind, number) and for (account, request). wheel_days: a Premium day, first a token without a day, then active on one day. bundle_deliveries: the receipt of a delivery.
CREATE TABLE IF NOT EXISTS wheel_spins (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id TEXT NOT NULL, day TEXT NOT NULL, kind TEXT NOT NULL, n INTEGER NOT NULL, request_id TEXT NOT NULL, prize_id TEXT NOT NULL, prize_index INTEGER NOT NULL, type TEXT NOT NULL, amount INTEGER NOT NULL, table_version INTEGER NOT NULL, ledger_id TEXT NOT NULL, created_at TEXT NOT NULL);
CREATE UNIQUE INDEX IF NOT EXISTS wheel_spins_once ON wheel_spins (user_id, day, kind, n);
CREATE UNIQUE INDEX IF NOT EXISTS wheel_spins_request ON wheel_spins (user_id, request_id);
CREATE TABLE IF NOT EXISTS wheel_days (id TEXT PRIMARY KEY, user_id TEXT NOT NULL, source TEXT NOT NULL, state TEXT NOT NULL DEFAULT 'gettone', day TEXT, created_at TEXT NOT NULL, updated_at TEXT NOT NULL);
CREATE UNIQUE INDEX IF NOT EXISTS wheel_days_once ON wheel_days (user_id, day) WHERE state = 'attivo';
CREATE INDEX IF NOT EXISTS wheel_days_user ON wheel_days (user_id, state, created_at);
CREATE TABLE IF NOT EXISTS bundle_deliveries (id TEXT PRIMARY KEY, user_id TEXT NOT NULL, product_id TEXT NOT NULL, source TEXT NOT NULL, state TEXT NOT NULL DEFAULT 'consegnato', season_id TEXT, contents TEXT NOT NULL, created_at TEXT NOT NULL, updated_at TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS bundle_deliveries_user ON bundle_deliveries (user_id, state);
