// THE ALTERNATIVE MODES, FROM THE FIRST WEEK TO THE END, on the real engine: for every scenario of the catalogue a career is created, played, saved, read again and concluded. The institutions shown are those of the form
// of State (under a Crown nobody elects a President of the Republic), the money moves, the rivals and the Country move, and none of these scenarios can be asked in the Multiplayer.
//   node scripts/check-alternative-modes.mjs [--part=1/5]
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { startCareer, playWeek, seeded } from './lib/long-run.mjs';
import { matchConfig } from '../src/data/match-rules.js';
const stamp = readFileSync(new URL('../index.html', import.meta.url), 'utf8').match(/main\.js\?v=([^"']+)/)[1], load = path => import(new URL(`../${path}?v=${stamp}`, import.meta.url).href);
const G = await load('src/core/game-modes.js'), O = await load('src/core/career-overview.js'), A = await load('src/core/agenda-engine.js'), R = await load('src/core/roles.js'), L = await load('src/core/legislature-engine.js');
const [part, parts] = (process.argv.find(a => a.startsWith('--part='))?.split('=')[1] ?? '1/1').split('/').map(Number), WEEKS = 12;
let ok = 0; const check = (text, value, more = '') => { assert.ok(value, `${text}${more ? ` — ${more}` : ''}`); ok++; };

if (part === 1) {
  for (const scenario of Object.keys(G.SCENARIOS)) check(`${scenario}: rifiutato nel Multiplayer`, ['partito', 'corsa'].every(game => !matchConfig({ game, scenario }).ok));
  // every sentence of the formation of a Government has a version for the Crown, and nothing changes elsewhere
  const f = L.crisisFormation({ id: 'x', date: '2027-01-01' }, { date: '2027-01-01', number: 20 }).steps[0].text;
  check('sotto la Corona le consultazioni le apre il Sovrano', /il Sovrano apre le consultazioni/.test(G.crownText(f, 'monarchia-costituzionale')) && G.crownText(f, null) === f && G.crownText(f, 'repubblica-in-crisi') === f);
  check('nessun Quirinale tra le parole della Corona', Object.values(L.FORMATION_PHASES).every(text => !/Quirinale|Repubblica/.test(G.crownText(text, 'monarchia-costituzionale'))));
}
const jobs = Object.keys(G.SCENARIOS).filter((_, i) => i % parts === part - 1);
for (const scenario of jobs) {
  const role = G.SCENARIO_ROLES[scenario][0], pick = seeded(`modi|${scenario}`), form = G.SCENARIOS[scenario].form;
  const run = await startCareer({ seed: `modi-${scenario}`, level: 'deputato', fast: true, draft: { gameMode: 'sandbox', modeFamily: 'alternativa', scenario, regimeRole: role, partyMode: 'independent' } }), { store } = run;
  const first = store.getState(), T = text => `${scenario}: ${text}`;
  check(T('forma di Stato e ruolo dello scenario'), first.regime.form === form && first.regime.playerRole === role && first.career.modeFamily === 'alternativa');
  check(T('persone e istituzioni proprie'), store.regimeView().institutions.length >= 4 && store.regimeView().head?.name);
  const start = { funds: first.game.resources.funds, polls: JSON.stringify(first.world?.parties?.map(p => p.support ?? p.baseline)), meters: JSON.stringify(first.regime.meters) };
  let decisions = 0, actions = 0;
  for (let week = 0; week < WEEKS; week++) {
    const view = store.getState().regime?.ended ? null : store.regimeView();
    if (view?.decision?.canDecide) { const options = view.decision.options.filter(o => o.affordable); if (options.length) { store.regimeDecide(options[Math.floor(pick() * options.length)].id); decisions++; } }
    const act = (store.regimeView()?.actions ?? []).find(a => a.available); if (act) { const capital = store.getState().game.resources.politicalCapital, before = JSON.stringify(store.getState().regime); store.regimeAct(act.id); actions++; check(T('l’azione cambia il regime e costa quello che dice'), JSON.stringify(store.getState().regime) !== before && store.getState().game.resources.politicalCapital <= capital); }
    playWeek({ ...run, decide: pick }, week);
  }
  const s = store.getState(), formNow = G.formOf(s);
  check(T('le settimane passano'), s.game.week.index >= WEEKS); check(T('il potere si muove'), JSON.stringify(s.regime.meters) !== start.meters); check(T('i conti si muovono'), s.game.resources.funds !== start.funds, `${start.funds} → ${s.game.resources.funds}`);
  check(T('gli altri partiti si muovono'), JSON.stringify(s.world?.parties?.map(p => p.support ?? p.baseline)) !== start.polls);
  // what the pages say
  const president = G.formHasPresident(formNow), tracks = O.careerOverview(s).tracks ?? [];
  check(T(president ? 'il Quirinale c’è nel percorso' : 'nessun Quirinale nel percorso'), tracks.some(t => t.id === 'quirinale') === Boolean(president && s.presidency), tracks.map(t => t.id).join());
  check(T('nessun Quirinale nei poteri, se non c’è'), president || !(R.playerRoles(s).powers ?? []).some(p => /Quirinale|Presidente della Repubblica/.test(`${p.label} ${p.reason ?? ''}`)));
  const agenda = A.agendaCalendar(s, { horizonDays: 3000 }); check(T('agenda coerente con l’ordinamento'), president || !JSON.stringify(agenda).includes('quirinale'));
  // save, read again, go on, conclude
  const text = store.exportSave(), mark = JSON.stringify([s.regime, s.game.resources, s.career.scenario, s.clock.currentDate]); store.loadGame(text); const back = store.getState();
  check(T('salvata e riaperta uguale'), JSON.stringify([back.regime, back.game.resources, back.career.scenario, back.clock.currentDate]) === mark);
  playWeek({ ...run, decide: pick }, WEEKS); check(T('riaperta, prosegue'), store.getState().game.week.index > s.game.week.index);
  const problem = store.retirementProblem('ritiro'); if (!problem) store.retireCareer('ritiro'); check(T('si può concludere'), !problem && store.getState().game.status === 'ended' && Boolean(store.getState().game.endReason), problem ?? '');
  console.log(`${scenario} (${role}): ${WEEKS} settimane, ${decisions} decisioni, ${actions} azioni, forma ${formNow ?? 'repubblica'}, conclusa.`);
}
console.log(`check-alternative-modes: PASS (${ok} verifiche)`); process.exit(0);
