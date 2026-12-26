-- SEASON 1 begins on 25 December 2026 at 12:59 in Rome (2026-12-25T11:59:00.000Z, src/data/season-clock.js) for the Pass and for the ranking together.
-- What was played before that instant on the TEST site stays, under a name of its own: it is the history of the rehearsal and gives nothing in Season 1. No row is deleted, no prize, right, purchase, chest or object is touched.
-- Every statement is repeatable: once a row has its new name it is not found again. `@verify` is the question scripts/d1-reconcile.mjs asks the database: the migration counts as applied only when the answer is 0.
-- @verify SELECT COUNT(*) AS n FROM pass_xp_events WHERE season_id = 's1-istituzioni' AND source <> 'qa' AND at < '2026-12-25T11:59:00.000Z'
UPDATE OR IGNORE pass_xp_events SET season_id = 's1-istituzioni:prova' WHERE season_id = 's1-istituzioni' AND source <> 'qa' AND at < '2026-12-25T11:59:00.000Z';
-- @verify SELECT COUNT(*) AS n FROM pass_missions WHERE season_id = 's1-istituzioni' AND updated_at < '2026-12-25T11:59:00.000Z'
UPDATE OR IGNORE pass_missions SET season_id = 's1-istituzioni:prova' WHERE season_id = 's1-istituzioni' AND updated_at < '2026-12-25T11:59:00.000Z';
-- @verify SELECT COUNT(*) AS n FROM pass_save_events WHERE season_id = 's1-istituzioni' AND at < '2026-12-25T11:59:00.000Z'
UPDATE OR IGNORE pass_save_events SET season_id = 's1-istituzioni:prova' WHERE season_id = 's1-istituzioni' AND at < '2026-12-25T11:59:00.000Z';
-- The ranking: the matches of the first count (from 1 December) become «S0», the rehearsal before Season 1; the world ranking keeps everything.
-- @verify SELECT COUNT(*) AS n FROM mp_ratings WHERE season = 'S1' AND updated_at < '2026-12-25T11:59:00.000Z'
UPDATE OR IGNORE mp_ratings SET season = 'S0' WHERE season = 'S1' AND updated_at < '2026-12-25T11:59:00.000Z';
-- @verify SELECT COUNT(*) AS n FROM mp_rating_log WHERE season = 'S1' AND at < '2026-12-25T11:59:00.000Z'
UPDATE OR IGNORE mp_rating_log SET season = 'S0' WHERE season = 'S1' AND at < '2026-12-25T11:59:00.000Z';
