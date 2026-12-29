-- REV4: the thank-you campaigns of an update (worker-wheel.js). One new table, nothing existing is touched, everything is repeatable. To go back: DROP TABLE campaign_claims.
-- One row for each campaign and account: `day` is the day (Europe/Rome) the campaign was first shown to the account, the only day it can be claimed and used; `claimed_at` is written once.
CREATE TABLE IF NOT EXISTS campaign_claims (campaign_id TEXT NOT NULL, user_id TEXT NOT NULL, day TEXT NOT NULL, shown_at TEXT NOT NULL, claimed_at TEXT, request_id TEXT, PRIMARY KEY (campaign_id, user_id));
