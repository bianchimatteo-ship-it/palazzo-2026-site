// The thirty-one days of the Politicando Pass, played by six kinds of player against the REAL rules (worker-pass.js on a local database, with its own clock): how much XP comes from where, on which day each level is reached, whether a steady
// player gets to level 30 without videos and without a daily login. Then what all the prizes together (week, achievements, Pass) are worth next to the salary of a municipal, a regional and a national career, measured on the real engine.
//   node scripts/sim-pass.mjs [--seeds=12] [--write]      --write: docs/qa/pass-simulazione.json
// The assumptions about people (sessions, minutes, weeks of the game in a session) are assumptions: they are printed with the result.
import { writeFileSync } from 'node:fs';
import { performance } from 'node:perf_hooks';
import * as P from '../worker-pass.js';
import * as D from '../src/data/pass-season.js';
import { METRICS } from '../src/data/achievements.js';
import { payloadOfDay } from '../src/data/rewards-center.js';
import { startCareer, playWeek } from './lib/long-run.mjs';
import { createStandIns } from './lib/local-worker.mjs';
import { REWARDS_SCHEMA, LEDGER_COLUMNS } from '../worker-rewards.js';
import { BILLING_SCHEMA } from '../worker-billing.js';
import { CHESTS_SCHEMA } from '../worker-chests.js';
import { CHEST_FUNDS, SEASON_PRIZES, TRICOLORE, seasonFunds } from '../src/data/chests.js';
import { CHEST_AVERAGE, POOL } from '../worker-chest-odds.js';
const arg = (name, fallback) => Number(process.argv.find(a => a.startsWith(`--${name}=`))?.split('=')[1] ?? fallback), SEEDS = arg('seeds', 12), DAY = 86_400_000;
const MINUTES_PER_WEEK = 4;   // one week of a career in the foreground, decisions included
export const PLAYERS = {
  // `days`: how many of the 31 days are played (the three profiles asked for by the owner); `minutes`: the length of a day of play, an assumption
  occasionale: { label: 'Occasionale', days: [8, 10], minutes: [20, 30], roles: 0.5, target: [10, 15] },
  regolare: { label: 'Regolare', days: [16, 20], minutes: [20, 35], roles: 0.8, target: [24, 30] },
  attivo: { label: 'Attivo', days: [20, 24], minutes: [35, 50], roles: 0.9, target: [30, 30] },
  moltoattivo: { label: 'Molto attivo', days: [26, 31], minutes: [50, 90], roles: 0.95, target: [30, 30] },
  // every day of the season for a normal session: with the videos, who watches all three of them every day
  ognigiorno: { label: 'Ogni giorno', days: [31, 31], minutes: [20, 35], roles: 0.8, target: [30, 30] },
  // who opens the game for the first time in the middle of the season and plays as a regular from then on: what can still be recovered
  tardivo: { label: 'Regolare che comincia il giorno 16', days: [10, 12], minutes: [20, 35], roles: 0.8, from: 15 }
};
const seeded = text => { let h = 2166136261; for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return () => { h = (h + 0x6d2b79f5) >>> 0; let t = Math.imul(h ^ (h >>> 15), 1 | h); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const between = (rand, [a, b]) => a + Math.floor(rand() * (b - a + 1));
const romeDay = at => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Rome' }).format(at);
async function season({ player, seed, videos }) {
  const { sqlite, d1: db } = createStandIns({ publicNames: false });
  for (const sql of [...BILLING_SCHEMA, ...REWARDS_SCHEMA, ...P.PASS_SCHEMA, ...CHESTS_SCHEMA, 'CREATE TABLE IF NOT EXISTS reward_time (user_id TEXT NOT NULL, scope TEXT NOT NULL, spans TEXT NOT NULL DEFAULT \'[]\', total_ms INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (user_id, scope))', 'CREATE TABLE IF NOT EXISTS save_state (user_id TEXT)']) sqlite.exec(sql);
  for (const [table, columns] of Object.entries(LEDGER_COLUMNS)) for (const [name, ddl] of columns) try { sqlite.exec(`ALTER TABLE ${table} ADD COLUMN ${name} ${ddl}`); } catch { /* already there */ }
  const env = { PASS_ENABLED: '1' }, start = Date.parse(D.SEASON.startsAt), rand = seeded(`${player}|${seed}`), who = PLAYERS[player], user = 'u1', reached = {}, metric = Object.fromEntries(METRICS.map(key => [key, 0]));
  const role = rand() < who.roles ? ['sindaco', 'consigliere', 'parlamentare', 'ministro', 'segretario', 'amministratore'][Math.floor(rand() * 6)] : null, office = { sindaco: 'Sindaco', consigliere: 'Consigliere comunale', parlamentare: 'Deputato', ministro: 'Ministro', amministratore: 'Assessore' }[role] ?? null;
  let weeks = 0, sessions = 0; const from = who.from ?? 0, mixed = Array.from({ length: D.SEASON.days - from }, (_, k) => [rand(), from + k]).sort((a, b) => a[0] - b[0]).map(item => item[1]), played = new Set(mixed.slice(0, between(rand, who.days)));
  for (let day = 0; day < D.SEASON.days; day++) {
    const now = start + day * DAY + 20 * 3_600_000; if (!played.has(day)) continue;
    const minutes = between(rand, who.minutes), turns = Math.max(1, Math.round(minutes / MINUTES_PER_WEEK)); sessions++;
    sqlite.prepare("INSERT INTO reward_time (user_id, scope, total_ms) VALUES (?, ?, ?)").run(user, `d:${romeDay(now)}`, minutes * 60_000);
    const count = (chance, times = turns) => { let n = 0; for (let k = 0; k < times; k++) if (rand() < chance) n++; return n; }, before = weeks; weeks += turns;
    const campaigns = Math.floor(weeks / 45) - Math.floor(before / 45), wins = count(0.55, campaigns), level = ['winsLocal', 'winsLocal', 'winsMid', 'winsNational'][Math.floor(rand() * 4)];
    const d = { weeks: turns, decisions: count(0.8), assemblyVotes: office && role !== 'ministro' ? count(0.45) : 0, executiveWeeks: ['sindaco', 'ministro', 'amministratore'].includes(role) ? turns : 0, proposals: count(0.12), approved: count(0.05), works: role === 'sindaco' ? count(0.05) : 0, sections: count(0.08), campaigns, winsLocal: 0, winsMid: 0, winsNational: 0, majorities: count(0.01), terms: count(0.01) };
    d[level] = wins;
    await P.passAfterSave(env, db, user, { facts: { careerId: 'c1', office, role: role === 'segretario' ? 'partito' : 'altro' }, lineageKey: 'l1', known: { ...metric }, deltas: d }, now); for (const key of Object.keys(metric)) metric[key] += d[key] ?? 0;
    if (videos) for (let v = 0; v < D.XP.videoMaxDay; v++) await P.videoXp(env, db, user, `video-${day}-${v}-000000`, now);
    if (day % 9 === 4) sqlite.prepare("INSERT OR IGNORE INTO achievements (user_id, achievement_id, tier, version, scope, retro, unlocked_at) VALUES (?, ?, 0, 1, 'account', 0, ?)").run(user, `t${day}`, new Date(now).toISOString());
    const state = await P.passState(env, db, user, { facts: { office }, now }); for (let l = 1; l <= state.level; l++) reached[l] ??= day + 1; season.last = state;
  }
  const xp = season.last.xp; sqlite.close();
  return { xp, level: D.levelOf(xp), sources: season.last.sources, reached, sessions, weeks, bonus: D.bonusOf(xp).reached };
}
const mean = list => list.reduce((a, b) => a + b, 0) / (list.length || 1), pct = (list, p) => [...list].sort((a, b) => a - b)[Math.min(list.length - 1, Math.floor(p * list.length))], round = (n, d = 0) => Math.round(n * 10 ** d) / 10 ** d;
const report = { generated: 'scripts/sim-pass.mjs', seeds: SEEDS, assumptions: { minutesPerGameWeek: MINUTES_PER_WEEK, players: PLAYERS, note: 'ipotesi sul comportamento, non dati reali di gioco' }, rules: { ...D.XP }, seasons: {}, economy: {} }, t0 = performance.now();
for (const videos of [false, true]) for (const player of Object.keys(PLAYERS)) {
  const runs = []; for (let seed = 0; seed < SEEDS; seed++) runs.push(await season({ player, seed, videos }));
  const keys = [...new Set(runs.flatMap(r => Object.keys(r.sources)))], at30 = runs.map(r => r.reached[30]).filter(Boolean);
  report.seasons[`${player}${videos ? '-con-video' : ''}`] = { xpMedio: round(mean(runs.map(r => r.xp))), xpMin: Math.min(...runs.map(r => r.xp)), xpMax: Math.max(...runs.map(r => r.xp)), livelloMedio: round(mean(runs.map(r => r.level)), 1), livelloMinimo: Math.min(...runs.map(r => r.level)), arrivaAl30: `${at30.length}/${SEEDS}`, giornoDel30: at30.length ? round(mean(at30)) : null, giornoDel15: round(mean(runs.map(r => r.reached[15] ?? D.SEASON.days + 1))), sessioni: round(mean(runs.map(r => r.sessions))), settimaneDiGioco: round(mean(runs.map(r => r.weeks))), premiBonus: round(mean(runs.map(r => r.bonus)), 1), xpPerFonte: Object.fromEntries(keys.map(k => [k, round(mean(runs.map(r => r.sources[k] ?? 0)))])), p10: pct(runs.map(r => r.xp), 0.1) };
}
// ---------- the prizes next to a career ----------
const sumOf = list => list.reduce((out, item) => ({ ...out, [item.type]: (out[item.type] ?? 0) + item.amount }), {});
const week = Array.from({ length: 7 }, (_, k) => payloadOfDay(`2027-01-${String(11 + k).padStart(2, '0')}`).options[0]);
const upTo = (track, level) => sumOf(D.TRACKS[track].filter(r => r.level <= level && r.voucher).map(r => r.voucher));
report.economy.prizes = { settimanaDiAccessi: sumOf(week), passGratuito: upTo('free', 30), passPremium: upTo('premium', 30) };
// The chests in funds (data/chests.js, seasonFunds): the lowest that can come out, the average with objects still to win and with all of them owned, the ceiling.
const inFunds = f => ({ minimo: f.least, atteso: f.likely, conTuttiGliOggetti: f.full, massimo: f.most }), [silver, tricolore] = ['argento', 'tricolore'].map(kind => inFunds({ ...CHEST_FUNDS[kind], ...CHEST_AVERAGE[kind] })), averages = row => Object.fromEntries(['likely', 'full'].map(key => [key, row.funds + row.count * CHEST_AVERAGE[row.chest][key]]));
report.economy.casse = { argento: silver, tricolore, estrazione: POOL, intervalliTricolore: TRICOLORE };
const topTen = SEASON_PRIZES.map(row => ({ posti: row.from === row.to ? `${row.from}` : `${row.from}-${row.to}`, buono: row.funds, casse: `${row.count} ${row.chest}`, ...inFunds({ ...seasonFunds(row), ...averages(row) }) }));
for (const level of ['comunale', 'regionale', 'deputato']) {
  const run = await startCareer({ seed: 'economia', level, fast: true, territorial: level !== 'deputato' }), read = () => { const s = run.store.getState(); return { funds: s.game.resources.funds, capital: s.game.resources.politicalCapital, prep: s.game.prep ?? 0, treasury: Math.round(s.game.party?.org?.treasury?.balance ?? 0) }; };
  const first = read(); let income = 0, weeks = 26, last = first.funds; for (let k = 0; k < weeks; k++) { playWeek(run); const now = read(); if (now.funds > last) income += now.funds - last; last = now.funds; } const end = read();
  const per = income / weeks, row = { fondiIniziali: round(first.funds), fondiDopo26Settimane: round(end.funds), entrateLordePerSettimana: round(per), capitale: [first.capital, end.capital].map(n => round(n)), preparazione: [first.prep, end.prep].map(n => round(n)), tesoreria: [first.treasury, end.treasury] };
  // a season of each player next to the income of the weeks of the game it plays
  for (const player of Object.keys(PLAYERS)) { const p = report.seasons[player], lv = Math.floor(p.livelloMedio), days = p.sessioni, rot = round((report.economy.prizes.settimanaDiAccessi.funds ?? 0) / 7 * days), free = upTo('free', lv).funds ?? 0, prem = upTo('premium', lv).funds ?? 0, earned = Math.max(1, per * p.settimaneDiGioco); row[player] = { entrateDellaCarriera: round(earned), premiDellaSettimana: rot, passGratuito: free, passPremium: prem, quotaGratis: `${round((rot + free) / earned * 100)}%`, quotaConPremium: `${round((rot + free + prem) / earned * 100)}%` };
    // what the repeatable prize after level 30 adds, without and with the videos, next to the same income
    for (const [key, name] of [[player, 'oltreIl30'], [`${player}-con-video`, 'oltreIl30ConVideo']]) { const cycles = report.seasons[key].premiBonus, funds = round(cycles * D.XP.bonus.amount); row[player][name] = { cicli: cycles, fondi: funds, quota: `${round(funds / earned * 100, 1)}%` }; } }
  // the prize of a season (one for each season) on ONE career: how many weeks of income it is worth, and next to the funds of the start
  row.premiStagione = topTen.map(t => ({ ...t, settimaneDiEntrate: round(t.atteso / per, 1), settimaneDiEntrateMassimo: round(t.massimo / per, 1), suiFondiIniziali: `${round(t.atteso / first.funds * 100)}%` }));
  row.cassaSettimanale = { settimaneDiEntrate: round(silver.atteso / per, 1), massimo: round(silver.massimo / per, 1) };
  report.economy[level] = row;
}
report.seconds = round((performance.now() - t0) / 1000);
console.log(JSON.stringify({ seasons: report.seasons, economy: report.economy }, null, 1));
if (process.argv.includes('--write')) writeFileSync(new URL('../docs/qa/pass-simulazione.json', import.meta.url), `${JSON.stringify(report, null, 1)}\n`);
