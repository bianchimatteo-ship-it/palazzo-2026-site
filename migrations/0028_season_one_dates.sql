-- SEASON 1 now begins on 26 December 2026 at 23:59 in Rome (2026-12-26T22:59:00.000Z) and ends on 26 January 2027 at 23:59 (src/data/season-clock.js): decision of the owner of 24 December 2026, after 0024 had used an earlier date.
-- What the TEST site has recorded for the season before the new instant is set apart under the name of the rehearsal, exactly as in 0024. No row is deleted, no prize, right, purchase, chest or object is touched; every statement is repeatable.
-- @verify SELECT COUNT(*) AS n FROM pass_xp_events WHERE season_id = 's1-istituzioni' AND source <> 'qa' AND at < '2026-12-26T22:59:00.000Z'
UPDATE OR IGNORE pass_xp_events SET season_id = 's1-istituzioni:prova' WHERE season_id = 's1-istituzioni' AND source <> 'qa' AND at < '2026-12-26T22:59:00.000Z';
-- @verify SELECT COUNT(*) AS n FROM pass_missions WHERE season_id = 's1-istituzioni' AND updated_at < '2026-12-26T22:59:00.000Z'
UPDATE OR IGNORE pass_missions SET season_id = 's1-istituzioni:prova' WHERE season_id = 's1-istituzioni' AND updated_at < '2026-12-26T22:59:00.000Z';
-- @verify SELECT COUNT(*) AS n FROM pass_save_events WHERE season_id = 's1-istituzioni' AND at < '2026-12-26T22:59:00.000Z'
UPDATE OR IGNORE pass_save_events SET season_id = 's1-istituzioni:prova' WHERE season_id = 's1-istituzioni' AND at < '2026-12-26T22:59:00.000Z';
-- The ranking: the matches of the first count (from 1 December) become «S0», the rehearsal before Season 1; the world ranking keeps everything.
-- @verify SELECT COUNT(*) AS n FROM mp_ratings WHERE season = 'S1' AND updated_at < '2026-12-26T22:59:00.000Z'
UPDATE OR IGNORE mp_ratings SET season = 'S0' WHERE season = 'S1' AND updated_at < '2026-12-26T22:59:00.000Z';
-- @verify SELECT COUNT(*) AS n FROM mp_rating_log WHERE season = 'S1' AND at < '2026-12-26T22:59:00.000Z'
UPDATE OR IGNORE mp_rating_log SET season = 'S0' WHERE season = 'S1' AND at < '2026-12-26T22:59:00.000Z';
