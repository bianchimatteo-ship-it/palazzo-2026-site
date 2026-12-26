-- THE PROMOTION OF THE DAY (worker-promo.js): one row for each account and day, so that at most one promotion a day is shown whatever the device. A new table only: nothing that exists is changed.
CREATE TABLE IF NOT EXISTS promo_daily (user_id TEXT NOT NULL, day TEXT NOT NULL, kind TEXT NOT NULL, shown_at TEXT NOT NULL, answer TEXT, PRIMARY KEY (user_id, day));
