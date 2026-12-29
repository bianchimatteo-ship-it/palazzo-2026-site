// Balance report of the consensus (a development tool, not a check): the same careers played two ways — «passivo» (only the decisions of the inbox and the campaigns, as the long runs) and
// «attivo» (also the ordinary weekly activities a player does with his days: territory, relations, media, party) — WITHOUT any rewarded video. It prints, at 1, 5, 10 and 20 years, the player's
// party in the national poll, popularity, reputation, the trust of the citizens and the offices held, so that a change of the rules can be judged before and after on the same seeds.
//   node scripts/report-consensus-balance.mjs [--years 20] [--levels deputato,comunale,regionale] [--modes passivo,attivo] [--out file.json]
// A level may also be an alternative scenario, «alt:<scenario>:<role>» (e.g. alt:monarchia-assoluta:sovrano, alt:dittatura:oppositore): there the consensus is the regime's (legitimacy, approval
// of the head, dissent), the party share stays empty. Every mark also lists the offices held (core/roles.js), the elections run so far (won, lost, best result) and the activities done.
import { writeFileSync } from 'node:fs';
import { startCareer, playWeek, seeded } from './lib/long-run.mjs';
const stamp = (await import('node:fs')).readFileSync(new URL('../index.html', import.meta.url), 'utf8').match(/main\.js\?v=([^"']+)/)[1];
const { playerRoles } = await import(`../src/core/roles.js?v=${stamp}`);
const args = process.argv.slice(2);
const opt = (name, fallback) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : fallback; };
const YEARS = Number(opt('--years', 20)), LEVELS = opt('--levels', 'deputato,comunale,regionale').split(','), MODES = opt('--modes', 'passivo,attivo').split(','), OUT = opt('--out', null);
let activities = 0;
const MARKS = [1, 5, 10, 20, 30].filter(year => year <= YEARS);
const PREFER = ['ascolto', 'cittadini', 'associazioni', 'sopralluogo', 'volontariato', 'visita-azienda', 'intervista', 'social', 'riunione', 'tesseramento', 'sezione', 'incontro', 'aula', 'interrogazione', 'comizio-piazza', 'tour-regione', 'diretta-domande', 'talk', 'conferenza'];
const statsOf = s => Object.fromEntries(s.dataset.statistics.filter(item => item.subjectId === s.career.playerId).map(item => [item.metric, item.value]));
function snapshot(store) {
  const s = store.getState(), st = statsOf(s);
  const poll = s.world?.polls?.at(-1);
  const share = poll?.results?.find(row => row.partyId === s.world.playerPartyId)?.share ?? null;
  const shift = s.world?.adShifts?.[poll?.id]?.[s.world.playerPartyId] ?? 0;
  return { week: s.game.week.index, share: share === null ? null : Math.round((share - shift) * 10) / 10, popularity: Math.round(st.popularity ?? 0), reputation: Math.round(st.reputation ?? 0), notoriety: Math.round(st.notoriety ?? 0), trust: Math.round(s.society?.trust ?? 0), mood: Math.round(s.society?.satisfaction ?? 0), offices: (() => { try { return playerRoles(s).roles.map(item => item[1]).filter(Boolean); } catch { return []; } })(), ads: (s.world?.adTransfers ?? []).length,
    elections: (() => { const list = s.career.electionHistory ?? []; return { run: list.length, won: list.filter(item => item.personalMandate || item.objectiveMet).length, best: list.reduce((max, item) => Math.max(max, Number(item.percent) || 0), 0) }; })(),
    activities, ...(s.regime && !s.regime.ended ? { regime: { form: s.regime.form, role: s.regime.playerRole, legitimacy: Math.round(s.regime.meters?.legitimacy ?? 0), approval: Math.round(s.regime.head?.approval ?? 0), dissent: Math.round(s.regime.meters?.dissent ?? 0) } } : {}) };
}
function activeWeek(store, decide) {
  // the days of the week spent on ordinary activities, the cheapest useful first, in a varied order (a real player does not repeat the same thing)
  for (let guard = 0; guard < 8; guard++) {
    const s = store.getState();
    if ((s.game.week?.ap ?? 0) <= 0 || s.campaign?.status === 'active') break;
    const start = Math.floor(decide() * PREFER.length);
    let done = false;
    for (let i = 0; i < PREFER.length && !done; i++) { try { store.performWeeklyActivity(PREFER[(start + i) % PREFER.length]); done = true; activities++; } catch { /* not for this role or not affordable */ } }
    if (!done) break;
  }
}
const results = {};
for (const level of LEVELS) for (const mode of MODES) {
  const seed = `bilancio-${level}`;
  activities = 0;
  const [, scenario, regimeRole] = level.startsWith('alt:') ? level.split(':') : [];
  const { store, db, decide } = await startCareer({ seed, level: scenario ? 'deputato' : level, fast: true, draft: scenario ? { gameMode: 'sandbox', modeFamily: 'alternativa', scenario, regimeRole } : {} });
  const own = seeded(`attivita|${seed}`);
  const rows = [{ year: 0, ...snapshot(store) }];
  const started = Date.now();
  for (let week = 1; week <= YEARS * 52; week++) {
    if (store.getState().game?.status === 'ended') break;
    if (mode === 'attivo') activeWeek(store, own);
    playWeek({ store, db, decide });
    if (week % 52 === 0 && MARKS.includes(week / 52)) { rows.push({ year: week / 52, ...snapshot(store) }); console.log(`[${level}/${mode}] anno ${week / 52}: ${JSON.stringify(rows.at(-1))} (${Math.round((Date.now() - started) / 1000)} s)`); }
  }
  results[`${level}/${mode}`] = rows;
}
console.log('\nlivello/modo        anno  quota  popol.  reput.  fiducia');
for (const [key, rows] of Object.entries(results)) for (const row of rows) console.log(`${key.padEnd(20)}${String(row.year).padStart(4)}  ${String(row.share ?? '—').padStart(5)}  ${String(row.popularity).padStart(6)}  ${String(row.reputation).padStart(6)}  ${String(row.trust).padStart(7)}`);
if (OUT) writeFileSync(OUT, JSON.stringify(results, null, 1));
