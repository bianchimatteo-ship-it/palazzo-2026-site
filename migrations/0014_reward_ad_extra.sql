-- Rewarded videos of the PARTY TREASURY and of ELECTORAL PREPARATION (same Appodeal placement `default` as the poll bonus and the personal funds; worker.js bookAdReward has the same text).
-- ADDITIVE ONLY: a new table, nothing existing is touched. One row for each account (or guest device) and completion id; `day` is the Europe/Rome day, so each reward has its own daily limit.
CREATE TABLE IF NOT EXISTS reward_ad_extra (user_id TEXT NOT NULL, ad_id TEXT NOT NULL, kind TEXT NOT NULL, day TEXT NOT NULL, claimed_at TEXT NOT NULL, career_id TEXT, device_id TEXT, PRIMARY KEY (user_id, ad_id));
CREATE INDEX IF NOT EXISTS reward_ad_extra_day ON reward_ad_extra (user_id, kind, day);
