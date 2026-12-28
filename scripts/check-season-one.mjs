// SEASON 1 opens on 28 December 2026 at 23:59 in Rome for everything that belongs to it, and closes on 27 January 2027 at 23:59 in Rome (src/data/season-clock.js): one millisecond before, at the instant, one after, at both ends.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { SEASON_ONE, clockSkew, phaseOf, romeInstant, seasonNumberAt, seasonStart, seasonWindow } from '../src/data/season-clock.js';
import { FREE, LEVELS, PREMIUM, SEASON, seasonNow, xpAt } from '../src/data/pass-season.js';
import { claimPass, currentSeason, grantPass, passAfterSave, passState, syncPlay, videoXp } from '../worker-pass.js';
import { configOf } from '../src/data/pass-season.js';
import { awardSeasons, rankingBoard, seasonOf, seasonRange, SOCIAL } from '../worker-mp-social.js';
import { startLocalWorker } from './lib/local-worker.mjs';

let checks = 0; const ok = (condition, text) => { assert.ok(condition, text); checks++; }, eq = (a, b, text) => { assert.deepEqual(a, b, text); checks++; };
const START = Date.parse('2026-12-28T22:59:00.000Z'), { startsAt, endsAt } = seasonWindow(1), iso = ms => new Date(ms).toISOString();
const rome = ms => new Intl.DateTimeFormat('it-IT', { timeZone: 'Europe/Rome', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(ms);
// ---- the calendar
eq([startsAt, rome(startsAt)], [START, '28/12/2026, 23:59'], 'inizio'); eq([iso(endsAt), rome(endsAt)], ['2027-01-28T22:59:00.000Z', '28/01/2027, 23:59'], 'fine'); eq([(endsAt - startsAt) / 86_400_000, SEASON_ONE.days, SEASON_ONE.endsAt], [31, 31, iso(endsAt)], 'trentuno giorni esatti');
for (let n = 1; n <= 14; n++) { ok(rome(seasonStart(n)).endsWith('23:59'), `stagione ${n}: 23:59 a Roma anche con l’ora legale`); eq([seasonNumberAt(seasonStart(n) - 1), seasonNumberAt(seasonStart(n)), seasonNumberAt(seasonStart(n) + 1)], [n - 1, n, n], `stagione ${n}`); ok(seasonWindow(n).endsAt === seasonStart(n + 1), 'nessun buco fra due stagioni'); }
ok(rome(romeInstant(2027, 3, 28)).endsWith('23:59') && rome(romeInstant(2027, 10, 31)).endsWith('23:59'), 'i giorni del cambio d’ora');
eq([START - 1, START, START + 1, endsAt - 1, endsAt, endsAt + 1].map(now => phaseOf(now, { startsAt, endsAt })), ['futura', 'in-corso', 'in-corso', 'in-corso', 'finita', 'finita'], '[inizio, fine)');
// ---- Pass and ranking read the same calendar
eq([SEASON.startsAt, seasonNow(START).startsAt, seasonNow(START).endsAt], [SEASON_ONE.startsAt, iso(startsAt), iso(endsAt)], 'il Pass'); eq(seasonRange('S1'), { start: iso(startsAt), end: iso(endsAt) }, 'la classifica');
eq([START - 1, START, endsAt - 1, endsAt].map(now => seasonOf(iso(now))), ['2026-Q4', 'S1', 'S1', 'S2'], 'una partita finita prima dell’inizio non conta per la Stagione 1');
eq([FREE.length, PREMIUM.length, LEVELS], [15, 30, 30], 'i premi restano 15 e 30');
eq(clockSkew('2026-12-25T12:00:00.000Z', Date.parse('2026-12-25T11:00:00.000Z')), 3_600_000, 'il conto alla rovescia segue il server');
// ---- the Worker
const local = await startLocalWorker({ port: 8797 }), env = Object.assign(local.env, { PASS_ENABLED: '1', PASS_TEST_PURCHASES: '1' }), db = env.ACCOUNTS, q = (sql, ...params) => local.sqlite.prepare(sql).all(...params);
await local.worker.fetch(new Request(`${local.origin}/api/account/status`), env);
const cfg = configOf(env.PASS_CONFIG), user = 'u-stagione', spanDay = (day, spans) => local.sqlite.prepare('INSERT INTO reward_time (user_id, scope, spans, total_ms, updated_at) VALUES (?, ?, ?, ?, ?)').run(user, `d:${day}`, JSON.stringify(spans), spans.reduce((s, [a, b]) => s + b - a, 0), 'x');
const MIN = 60_000; spanDay('2026-12-27', [[START - 1440 * MIN, START - 1380 * MIN]]); spanDay('2026-12-28', [[START - 120 * MIN, START - 60 * MIN], [START - 10 * MIN, START + MIN]]); spanDay('2026-12-29', [[START + MIN, START + 21 * MIN]]); spanDay('2027-01-28', [[endsAt - 15 * MIN, endsAt + MIN]]); spanDay('2027-01-29', [[endsAt + MIN, endsAt + 200 * MIN]]);
const save = n => ({ lineageKey: 'l1', saveRef: `s:${n}`, known: {}, deltas: { weeks: 1, winsLocal: 1 }, facts: { careerId: 'c1' } });
ok(currentSeason(env, START - 1).state === 'futura', 'nessuna variabile di ambiente serve per aprirla');
ok(currentSeason({ PASS_STARTS_AT: '2026-01-01T00:00:00Z', PUBLIC_BASE_URL: 'https://palazzo-2026-site.example.workers.dev' }, START - 1).startsAt === SEASON_ONE.startsAt, 'fuori dalle prove una variabile non può spostare la stagione');
await syncPlay(db, user, currentSeason(env, START - 1), cfg, null, START - 1); await passAfterSave(env, db, user, save(1), START - 1);
eq([(await videoXp(env, db, user, 'v1', START - 1)).ok, (await grantPass(env, db, user, { kind: 'stagione', ref: 'prova-1' }, START - 1)).code, (await claimPass(env, db, user, { all: true }, START - 1))[1].code], [false, 'season-soon', 'season-soon'], 'un millisecondo prima: niente XP, acquisti o riscatti');
eq(q('SELECT COUNT(*) AS n FROM pass_xp_events')[0].n + q('SELECT COUNT(*) AS n FROM pass_missions')[0].n, 0, 'e nessuna riga scritta');
const first = await passState(env, db, user, { now: START }); eq([first.season.state, first.claimable.length], ['in-corso', 0], 'all’istante esatto è aperta');
ok((await videoXp(env, db, user, 'v1', START)).ok && (await grantPass(env, db, user, { kind: 'stagione', ref: 'prova-1' }, START)).ok, 'XP e Premium dall’istante esatto');
await passAfterSave(env, db, user, save(2), START + 1); ok(q("SELECT COUNT(*) AS n FROM pass_xp_events WHERE source = 'risultati'")[0].n === 1, 'un millisecondo dopo conta un risultato');
await syncPlay(db, user, currentSeason(env, START + 60 * MIN), cfg, null, START + 60 * MIN);
eq(q("SELECT event_id AS id, xp FROM pass_xp_events WHERE source = 'gioco'").map(row => ({ ...row })), [{ id: 'play:2026-12-28', xp: 1 }, { id: 'play:2026-12-29', xp: Math.min(cfg.playCapDay, Math.floor(20 / cfg.minutesPerXp)) }], 'del 28 dicembre conta solo il minuto dopo le 23:59');
local.sqlite.prepare("INSERT INTO pass_xp_events (user_id, season_id, event_id, source, xp, day, at) VALUES (?, ?, 'x', 'risultati', ?, 'x', ?)").run(user, SEASON.id, xpAt(6, cfg), iso(endsAt - 5));
const last = await passState(env, db, user, { now: endsAt - 1 }); eq([last.season.state, last.claimable.length > 0], ['in-corso', true], 'un millisecondo prima della fine si riscatta ancora');
const by = (await claimPass(env, db, user, { track: 'free', level: 2 }, endsAt - 1))[1]; ok(by.claimed.length === 1, 'il premio si prende');
const waiting = last.claimable.length - 1, late = await claimPass(env, db, user, { track: 'free', level: 4 }, endsAt); eq([late[0], late[1].code], [409, 'season-undefined'], 'all’istante della fine si apre la Stagione 2, che non ha ancora premi: ciò che era della prima si chiede alla prima');
eq(q('SELECT COUNT(*) AS n FROM pass_claims WHERE auto = 1')[0].n, 0, 'niente si riscatta da solo'); eq((await claimPass(env, db, user, { season: 1, all: true }, endsAt))[1].claimed.length, waiting, 'tutto ciò che era maturato si riscatta dopo la fine, a mano');
const rows = () => JSON.stringify(q("SELECT * FROM pass_claims WHERE season_id = 's1-istituzioni'")), before = rows(), xpBefore = q("SELECT SUM(xp) AS n FROM pass_xp_events WHERE season_id = 's1-istituzioni' AND event_id NOT LIKE 'play:%'")[0].n;
await passState(env, db, user, { now: endsAt + 1 }); await passAfterSave(env, db, user, save(3), endsAt + 1); await claimPass(env, db, user, { season: 'all', all: true }, endsAt + 1);
const two = await passState(env, db, user, { now: endsAt + 1 }); eq([two.season.number, two.season.id, two.season.state, two.premium.active], [2, 's2-istituzioni', 'in-corso', false], 'la stagione successiva si apre da sola, con i propri XP e senza il Pass della prima');
eq([(await grantPass(env, db, 'altro', { kind: 'stagione', ref: 'prova-2' }, endsAt)).code, q("SELECT COUNT(*) AS n FROM pass_rights WHERE user_id = 'altro'")[0].n], ['season-undefined', 0], 'il Pass di una stagione senza premi non si dà a nessuno'); ok(rows() === before && q("SELECT SUM(xp) AS n FROM pass_xp_events WHERE season_id = 's1-istituzioni' AND event_id NOT LIKE 'play:%'")[0].n === xpBefore, 'nessun premio due volte, storico intatto');
eq(q("SELECT xp FROM pass_xp_events WHERE event_id = 'play:2027-01-28'")[0]?.xp ?? 0, Math.min(cfg.playCapDay, Math.floor(15 / cfg.minutesPerXp)), 'dell’ultimo giorno contano solo i minuti prima delle 23:59'); eq(q("SELECT COUNT(*) AS n FROM pass_xp_events WHERE event_id = 'play:2027-01-29'")[0].n, 0, 'il giorno dopo la fine non conta');
// ---- the ranking: nothing is awarded for what came before, and the page says when it opens
const { MULTIPLAYER_SCHEMA } = await import('../worker-multiplayer.js'), { SOCIAL_SCHEMA } = await import('../worker-mp-social.js'); for (const sql of [...MULTIPLAYER_SCHEMA, ...SOCIAL_SCHEMA]) local.sqlite.exec(sql);
const board = await rankingBoard(db, user, 'S1', iso(START - 1)); eq([board.state, board.board.length, board.range.start], ['futura', 0, SEASON_ONE.startsAt], 'prima dell’apertura la classifica è vuota e dice la data');
eq([(await rankingBoard(db, user, 'S1', iso(START))).state, (await rankingBoard(db, user, 'S1', iso(endsAt))).state], ['in-corso', 'finita'], 'e poi cambia stato all’istante'); eq([await awardSeasons(db, iso(START)), await awardSeasons(db, iso(endsAt - 1))], [0, 0], 'nessun premio prima della fine'); ok(SOCIAL.season.awards === 10, 'dieci premiati');
// ---- no other file has a date of its own
for (const file of ['worker-pass.js', 'worker-mp-social.js', 'worker-mp-season.js', 'src/data/pass-season.js', 'src/ui/hub-pass.js', 'src/ui/pass-promo.js', 'src/ui/mp-social.js']) ok(!/20\d\d-\d\d-\d\dT/.test(await readFile(new URL(`../${file}`, import.meta.url), 'utf8')), `${file}: nessuna data di stagione scritta a parte`);
await local.close?.();
console.log(`Stagione 1: ${checks} controlli — dalle 23:59 del 28/12/2026 alle 23:59 del 28/01/2027 (Roma) per Pass, missioni, premi e classifica; al millisecondo, alle due estremità.`);
process.exit(0);
