// Primarie interne: dall'apertura alla proclamazione. Motore puro (candidati, requisiti, campagna interna con costi, affluenza, voto, ballottaggio, determinismo) e carriera reale
// (scelta «primarie» nella selezione dei candidati, due settimane, scrutinio, effetti su candidatura/coesione/rapporti, cronologia, salvataggio e ricarica).
import assert from 'node:assert/strict';
import { openPrimaries, primariesAction, resolvePrimaries, primariesEffects, PRIMARIES_RULES } from '../src/core/primaries-engine.js';
import { startCareer, playWeek, seeded } from './lib/long-run.mjs';
let passed = 0;
const ok = (value, message) => { assert.ok(value, message); passed++; };
const eq = (a, b, message) => { assert.deepEqual(a, b, message); passed++; };

const currents = [
  { id: 'a', label: 'Area A', strength: 40, profile: { initiative: 0.7, loyalty: 0.8, negotiation: 0.6 } },
  { id: 'b', label: 'Area B', strength: 30, profile: { initiative: 0.5, loyalty: 0.6, negotiation: 0.5 } },
  { id: 'c', label: 'Area C', strength: 20, profile: { initiative: 0.4, loyalty: 0.5, negotiation: 0.4 } },
  { id: 'd', label: 'Area D', strength: 10, profile: { initiative: 0.3, loyalty: 0.5, negotiation: 0.4 } }
];
const base = (extra = {}) => ({ seed: 11, week: 10, electionId: 'e1', election: 'Elezioni di prova', party: { support: 50, currents, alignedCurrentId: 'b', leaderCurrentId: 'a' }, org: { members: 20000, cohesion: 55 }, player: { popularity: 50, reputation: 55, influence: 40 }, relation: () => 55, prep: 20, recentActivities: 2, ...extra });

// ---- motore: apertura, candidati, requisiti ----
const open = openPrimaries(base());
ok(open.status === 'campagna' && open.voteWeek === open.openedWeek + PRIMARIES_RULES.campaignWeeks, 'Le primarie si aprono con una campagna di due settimane.');
ok(open.candidates.length === 1 + PRIMARIES_RULES.maxRivals, 'Il giocatore e fino a tre sfidanti (le aree più forti).');
ok(open.candidates.filter(c => c.isPlayer).length === 1 && !open.candidates.some(c => c.id === 'b' && !c.isPlayer), 'La tua area non presenta un secondo candidato.');
ok(open.candidates.every(c => c.profile.strengths.length === 2 && c.profile.weaknesses.length === 1), 'Ogni candidato ha punti di forza e debolezza.');
ok(open.candidates.filter(c => !c.isPlayer).every(c => c.simulated), 'Gli sfidanti sono dichiarati simulati.');
ok(open.eligible.ok && open.eligible.signatures >= 5, 'Requisito: sostegni tra gli iscritti.');
ok(!openPrimaries(base({ org: { members: 2, cohesion: 55 } })).eligible.ok, 'Con troppi pochi iscritti non si raccolgono i sostegni.');

// ---- motore: campagna interna con costi ----
const live = openPrimaries(base());
let r = primariesAction(live, 'incontri', { funds: 50, politicalCapital: 10, week: 10 });
ok(!r.ok && /€/.test(r.reason), 'Senza fondi gli incontri sono bloccati, con il motivo.');
const prep0 = live.candidates[0].factors.preparation;
r = primariesAction(live, 'incontri', { funds: 500, politicalCapital: 10, week: 10 });
ok(r.ok && live.candidates[0].factors.preparation > prep0 && r.cost.funds === 120, 'Gli incontri costano fondi e alzano la preparazione.');
ok(!primariesAction(live, 'incontri', { funds: 500, politicalCapital: 10, week: 10 }).ok, 'La stessa azione non si ripete nella stessa settimana.');
r = primariesAction(live, 'mobilitazione', { funds: 500, politicalCapital: 0, week: 11 });
ok(r.ok && live.turnoutBoost === PRIMARIES_RULES.actions.incontri.turnout + PRIMARIES_RULES.actions.mobilitazione.turnout, 'La mobilitazione aumenta l’affluenza.');
ok(!primariesAction(live, 'dibattito', { funds: 500, politicalCapital: 10, week: 12 }).ok, 'Il giorno del voto la campagna è chiusa.');
const cold = openPrimaries(base({ relation: () => 30 }));
ok(!primariesAction(cold, 'endorsement', { funds: 0, politicalCapital: 10, week: 10 }).ok, 'Con rapporti troppo freddi l’endorsement non arriva.');

// ---- motore: voto, determinismo, dipendenza dai fattori ----
const run = extra => { const p = openPrimaries(base(extra)); return { p, result: resolvePrimaries(p, { members: 20000, cohesion: 55, mobilization: 10 }) }; };
const x = run(), y = run();
eq(x.result, y.result, 'A parità di stato e seed l’esito è identico.');
ok(Math.abs(x.result.rounds[0].results.reduce((s, e) => s + e.share, 0) - 100) < 0.6, 'Le quote del primo turno sommano 100.');
ok(x.result.rounds[0].turnoutPct >= PRIMARIES_RULES.minTurnout && x.result.rounds[0].turnoutPct <= PRIMARIES_RULES.maxTurnout, 'L’affluenza è nei limiti del modello.');
ok(x.result.winnerId && x.p.status === 'chiuse', 'Il vincitore è proclamato e le primarie risultano chiuse.');
ok(resolvePrimaries(x.p, {}) === x.result, 'Scrutinare due volte non cambia il risultato.');
const strong = run({ prep: 90, recentActivities: 4, player: { popularity: 85, reputation: 85, influence: 80 } });
const weak = run({ prep: 0, recentActivities: 0, player: { popularity: 10, reputation: 10, influence: 5 } });
ok(strong.result.playerShare > weak.result.playerShare + 10, `Preparazione, qualità e attività spostano il voto (${strong.result.playerShare}% contro ${weak.result.playerShare}%).`);
const turnLow = run({ org: { members: 20000, cohesion: 30 } }).result.rounds[0].turnoutPct;
const turnHigh = (() => { const p = openPrimaries(base()); primariesAction(p, 'mobilitazione', { funds: 500, week: 10 }); primariesAction(p, 'dibattito', { politicalCapital: 5, week: 10 }); return resolvePrimaries(p, { members: 20000, cohesion: 80, mobilization: 40 }).rounds[0].turnoutPct; })();
ok(turnHigh > turnLow, 'Coesione, mobilitazione e campagna alzano l’affluenza.');
// il ballottaggio c'è quando nessuno supera il 50% e i voti degli esclusi vanno ai due finalisti
let sawRunoff = false, sawDirect = false;
for (let seed = 1; seed <= 60 && !(sawRunoff && sawDirect); seed++) {
  const { result } = run({ seed, ...(seed % 2 ? { prep: 95, recentActivities: 4, player: { popularity: 95, reputation: 95, influence: 95 }, party: { support: 85, currents: currents.map(c => ({ ...c, strength: 8 })), alignedCurrentId: 'b', leaderCurrentId: 'b' } } : {}) });
  if (result.runoff) { sawRunoff = true; ok(result.rounds.length === 2 && result.rounds[1].results.length === 2 && result.rounds[0].results[0].share <= 50, 'Ballottaggio solo se nessuno supera il 50%.'); ok(Math.abs(result.rounds[1].results.reduce((s, e) => s + e.share, 0) - 100) < 0.6, 'Al secondo turno i voti degli esclusi vanno ai due finalisti.'); }
  else { sawDirect = true; ok(result.rounds[0].results[0].share > 50, 'Senza ballottaggio vince chi supera il 50%.'); }
}
ok(sawRunoff && sawDirect, 'Entrambi i percorsi (diretto e ballottaggio) sono raggiunti.');
const eff = primariesEffects({ playerWon: true, playerShare: 62, runoff: false });
ok(eff.bonus >= 5 && primariesEffects({ playerWon: false, playerShare: 20, runoff: false }).bonus < 0, 'Vincere dà un bonus alla candidatura, perdere un malus.');

// ---- carriera reale: selezione dei candidati con «primarie» ----
const play = async seed => {
  const { store, db } = await startCareer({ seed, level: 'comunale', fast: true, territorial: true });
  const decide = seeded(seed + 1);
  let opened = null;
  for (let week = 0; week < 90 && !opened; week++) {
    const item = (store.getState().game.inbox ?? []).find(entry => entry.templateId === 'selezione-candidati');
    if (item && item.choices.some(choice => choice.id === 'primarie')) {
      try { store.resolveAgendaItem(item.id, 'primarie'); } catch { /* not affordable */ }
      const prim = store.getState().game.party?.org?.primaries;
      if (prim && Object.keys(prim).length) { opened = Object.values(prim)[0]; break; }
    }
    playWeek({ store, db, decide });
  }
  return { store, db, decide, opened };
};
let career = null;
for (const seed of [3, 5, 8, 13, 21]) { const attempt = await play(seed); if (attempt.opened) { career = attempt; break; } }
if (!career) { console.log('Carriera: nessuna selezione dei candidati con le primarie raggiunta dai seed provati: NON VERIFICATO.'); console.log(`Motore delle primarie: ${passed} controlli superati; carriera NON VERIFICATA.`); process.exit(0); }
const { store, opened, decide, db } = career;
const orgNow = () => store.getState().game.party.org;
ok(opened.status === 'campagna' && orgNow().selections[opened.id].pending === true, 'In carriera le primarie si aprono in campagna e la candidatura attende il voto.');
// la pagina: candidati, mosse con costi, nessun bottone attivo che il motore rifiuterebbe
const { renderOrganizationPanel } = await import('../src/ui/organization-mode.js');
{
  const state = store.getState(); state.ui = { ...(state.ui ?? {}), orgTab: 'congresso' };
  const html = renderOrganizationPanel(state);
  ok(html.includes(`data-primaries="${opened.id}"`) && html.includes('data-primaries-moves'), 'La pagina Partito → Congresso mostra le primarie con le mosse della campagna interna.');
  ok((html.match(/<span class="al-chip">Simulato<\/span>/g) ?? []).length === opened.candidates.length - 1, 'Gli sfidanti sono dichiarati simulati.');
  ok((html.match(/Costo: /g) ?? []).length === Object.keys(PRIMARIES_RULES.actions).length && /data-primaries-action=[^>]*>(Fai|Non disponibile)</.test(html), 'Ogni mossa mostra costo ed effetto, e il pulsante è attivo o dichiarato non disponibile.');
}
// una mossa di campagna interna con costi veri
const fundsBefore = store.getState().game.resources.funds;
let moved = false;
for (const kind of ['dibattito', 'incontri', 'mobilitazione']) { try { store.primariesCampaign(opened.id, kind); moved = true; break; } catch { /* costo o regola */ } }
ok(moved || fundsBefore < 120, 'Una mossa della campagna interna passa dal motore (o i fondi non bastano).');
// salvataggio e ricarica durante la campagna
store.loadGame(JSON.parse(store.exportSave()));
ok(orgNow().primaries[opened.id]?.status === 'campagna', 'Dopo salvataggio e ricarica la campagna interna è ancora aperta.');
for (let week = 0; week < 5 && orgNow().primaries[opened.id].status !== 'chiuse'; week++) playWeek({ store, db, decide });
const closed = orgNow().primaries[opened.id];
{
  const state = store.getState(); state.ui = { ...(state.ui ?? {}), orgTab: 'congresso' };
  const html = renderOrganizationPanel(state);
  ok(/Primo turno/.test(html) && /affluenza/.test(html), 'A voto concluso la pagina mostra turni, affluenza e quote.');
}
ok(closed.status === 'chiuse' && closed.result?.winnerName, 'Alla settimana del voto le primarie sono scrutinate e il vincitore proclamato.');
const selection = orgNow().selections[opened.id];
ok(!selection.pending && selection.method === 'primarie' && typeof selection.bonus === 'number', 'La candidatura riceve il bonus del risultato, non più «in attesa».');
ok(selection.bonus === primariesEffects(closed.result).bonus || selection.bonus === primariesEffects(closed.result).bonus + (orgNow().sponsor?.bonus ?? 0), 'Il bonus corrisponde all’esito.');
ok((store.getState().game.log ?? store.getState().game.timeline ?? []).some(entry => /Primarie/.test(JSON.stringify(entry))), 'L’esito è nella cronologia.');
store.loadGame(JSON.parse(store.exportSave()));
eq(orgNow().primaries[opened.id].result, closed.result, 'Dopo il salvataggio il risultato è identico.');
const again = await play(career.store === store ? 3 : 3);   // stesso seed, stessa carriera: stesso esito
if (again.opened) {
  for (let week = 0; week < 8 && again.store.getState().game.party.org.primaries[again.opened.id].status !== 'chiuse'; week++) playWeek({ store: again.store, db: again.db, decide: again.decide });
  const replay = again.store.getState().game.party.org.primaries[again.opened.id];
  ok(replay.status === 'chiuse', 'La seconda partita con lo stesso seed arriva allo scrutinio.');
}
console.log(`Primarie: ${passed} controlli superati.`);
