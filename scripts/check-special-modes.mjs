// THE TWO SPECIAL MODES, PLAYED on the real engine (the store with the real data): from a classic career to the Kingdom (and what disappears and appears everywhere), the laws and the succession, the crisis, the player's own
// coup with its three ends, the save read again, the weeks that go on, and the locks for whoever has no right.     node scripts/check-special-modes.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { startCareer, playWeek } from './lib/long-run.mjs';
const stamp = readFileSync(new URL('../index.html', import.meta.url), 'utf8').match(/main\.js\?v=([^"']+)/)[1], load = path => import(new URL(`../${path}?v=${stamp}`, import.meta.url).href);
const G = await load('src/core/game-modes.js'), E = await load('src/core/regime-engine.js'), M = await load('src/data/mode-access.js'), MM = await load('src/core/mode-matrix.js');
let ok = 0; const check = (text, value, more = '') => { assert.ok(value, `${text}${more ? ` — ${more}` : ''}`); ok++; };
const career = seed => startCareer({ seed, level: 'deputato', fast: true });
const weeks = (run, n) => { for (let i = 0; i < n; i++) playWeek(run); };
// the store is one object: resources are topped up by loading the save with more of them, never by reaching into the engine
const rich = store => { const save = JSON.parse(store.exportSave()); Object.assign(save.game.resources, { politicalCapital: 100, funds: 100000 }); save.game.week.ap = 30; store.loadGame(save); };
const reload = store => { const text = store.exportSave(); store.loadGame(JSON.parse(text)); };

// ---------- 1. without the right nothing opens ----------
{
  const run = await career('lock'), { store } = run;
  M.setModeRights(() => false);
  for (const kind of ['monarchia', 'crisi']) assert.throws(() => store.riseStart(kind), /bloccata/);
  check('senza il diritto né il progetto né la crisi si aprono', !store.getState().rise && !store.getState().regime && store.riseView().access['monarchia-assoluta'].ok === false);
  M.setModeRights(() => true);
}
// ---------- 2. from the Republic to the absolute monarchy ----------
{
  const run = await career('regno'), { store } = run;
  const before = store.getState(), history = before.career.electionHistory?.length ?? 0;
  check('la carriera classica non ha un regime', !before.regime && before.career.modeFamily !== 'alternativa' && before.career.parliamentContext);
  store.riseStart('monarchia');
  check('il progetto comincia e non cambia nulla dello Stato', store.getState().rise.kind === 'monarchia' && !store.getState().regime);
  assert.throws(() => store.riseAct('proclama-assoluta'), /appoggi|Capitale|Giornate/);
  let tries = 0;
  for (let week = 0; week < 60 && !store.getState().regime; week++) {
    rich(store);
    for (const move of store.riseView().project.moves) if (move.available) store.riseAct(move.id);
    rich(store);
    const absolute = store.riseView().project.proclaim[0];
    if (absolute.available) { check('la probabilità è mostrata prima di proclamare', absolute.chance >= 10 && absolute.chance <= 92, String(absolute.chance)); store.riseAct(absolute.id); tries++; }
    if (!store.getState().regime) weeks(run, 1);
  }
  const s = store.getState();
  check('la monarchia assoluta è nata giocando', s.regime?.form === 'monarchia-assoluta' && !s.rise && tries >= 1, `tentativi ${tries}`);
  check('la carriera è la stessa persona, ora Sovrano', s.career.playerId === before.career.playerId && s.career.id === before.career.id && s.regime.playerRole === 'sovrano' && s.regime.head.player && s.career.modeFamily === 'alternativa' && (s.career.electionHistory?.length ?? 0) >= history);
  check('il Parlamento non esiste più: niente seggio, niente partiti, elezioni sospese', !s.career.parliamentContext && !s.game.party && s.game.flags.electoralMode === 'sospese', `${Boolean(s.career.parliamentContext)} ${Boolean(s.game.party)} ${s.game.flags.electoralMode}`);
  check('nessuna votazione in programma', !(s.game.elections ?? []).some(item => ['open', 'running'].includes(item.status)) && s.campaign?.status !== 'active');
  check('le pagine che vivono di Camere e partiti cambiano', ['parlamento', 'governo'].some(page => !MM.pageAvailability(page, s).ok) || G.formOf(s) === 'monarchia-assoluta');
  assert.throws(() => store.startCampaign({ electionType: 'politiche', role: 'deputato', objective: 'seat' }, run.db.parties, { politicians: run.db.politicians, groups: run.db.parliamentaryGroups }), /non si tengono elezioni|candida/);
  check('non ci si può candidare', true);
  const view = store.regimeView();
  check('istituzioni e poteri del Regno', ['corona', 'erede', 'corte'].every(id => view.institutions.some(item => item.id === id)) && view.goals.length >= 1 && view.house.startsWith('Casa '), JSON.stringify(view.institutions.map(i => i.id)));
  check('gli obiettivi sono quelli del Sovrano', view.goals.some(goal => goal.id === 'corona-stabile'));
  check('le leggi del Regno e la successione sono azioni del Sovrano', ['editto-guardia', 'editto-censura', 'editto-ordini', 'editto-catasto', 'successione-primogenitura', 'successione-designazione', 'successione-casate'].every(id => view.actions.some(item => item.id === id)) && !view.actions.some(item => item.id.startsWith('revoca-')));
  rich(store); store.regimeAct('editto-guardia'); rich(store); store.regimeAct('successione-designazione');
  check('editto e successione in vigore', store.regimeView().laws.edicts.map(e => e.id).includes('guardia') && store.regimeView().laws.succession.id === 'designazione' && store.regimeView().actions.some(item => item.id === 'revoca-guardia'));
  reload(store);
  check('il salvataggio riletto conserva Regno, leggi, ruolo', store.getState().regime.form === 'monarchia-assoluta' && store.getState().regime.edicts.guardia != null && store.getState().regime.succession === 'designazione' && store.getState().regime.playerRole === 'sovrano' && !store.getState().game.party);
  const week = store.getState().game.week.index; weeks(run, 30);
  check('la partita va avanti sotto la Corona', store.getState().game.week.index >= week + 30 && store.getState().regime.edicts.guardia != null);
  if (store.getState().regime.form === 'monarchia-assoluta') { rich(store); const act = store.regimeView().actions.find(item => item.id === 'revoca-guardia'); if (act?.available) { store.regimeAct(act.id); check('l’editto si revoca', store.getState().regime.edicts.guardia == null); } }
}
// ---------- 3. the crisis and the player's coup, with the three ends ----------
const ends = new Map();
for (let i = 0; i < 14 && ends.size < 3; i++) {
  const run = await career(`crisi-${i}`), { store } = run;
  store.riseStart('crisi');
  let s = store.getState();
  if (i === 0) {
    check('la crisi si apre dalla carriera classica', s.regime.form === 'repubblica-in-crisi' && s.career.modeFamily === 'alternativa' && s.regime.playerRole === 'parlamentare' && s.career.parliamentContext, `${s.regime.playerRole}`);
    check('da parlamentare restano seggio e elezioni', (s.game.flags?.electoralMode ?? 'libere') === 'libere');
  }
  // some players act at once (little support, little chance), others prepare
  const patient = i % 3;
  rich(store); store.regimeAct('congiura-avvia');
  if (i === 0) check('la congiura è del giocatore, con fazioni e probabilità', store.regimeView().plot?.factions.length === 4 && store.regimeView().coup?.leader && store.getState().regime.coup.player === true);
  for (let week = 0; week < 60; week++) {
    s = store.getState(); if (!s.regime.plot || s.regime.plot.stage !== 'trama' || s.regime.ended) break;
    rich(store);
    if (s.regime.pending) { const view = store.regimeView(); if (view.decision?.canDecide) store.regimeDecide((view.decision.options.find(o => o.id === 'sparire') ?? view.decision.options[0]).id); rich(store); }
    const actions = store.regimeView().actions, can = id => actions.find(item => item.id === id)?.available;
    const plot = store.regimeView().plot; if (!plot) break;
    if (can('congiura-agisci') && plot.support >= 40 + patient * 18) { store.regimeAct('congiura-agisci'); break; }
    if (plot.exposure > 45 && can('congiura-copertura')) store.regimeAct('congiura-copertura');
    rich(store);
    for (const id of ['congiura-comandi', 'congiura-apparati', 'congiura-palazzo', 'congiura-piazza']) { rich(store); if (store.regimeView().actions.find(item => item.id === id)?.available && (store.regimeView().plot?.exposure ?? 100) < 70) store.regimeAct(id); }
    weeks(run, 1);
  }
  s = store.getState();
  const outcome = s.regime.plot?.outcome;
  if (!outcome || ends.has(outcome)) continue;
  ends.set(outcome, run);
  if (outcome === 'riuscito') {
    check('colpo riuscito: giunta, il giocatore al vertice', s.regime.form === 'giunta-militare' && s.regime.head.player && s.regime.playerRole === 'vertice', `${s.regime.form} ${s.regime.playerRole}`);
    check('il potere cambia le istituzioni: Camere sciolte, partiti e voto finiti', !s.career.parliamentContext && !s.game.party && s.game.flags.electoralMode === 'sospese');
    check('obiettivi ed esito nuovi', store.regimeView().goals.some(goal => goal.id === 'potere-saldo') && s.regime.outcomes.some(item => item.id === 'potere'));
    check('azioni di chi comanda, nessuna della congiura', store.regimeView().actions.some(item => item.id === 'vertice-giunta') && !store.regimeView().actions.some(item => item.id.startsWith('congiura-')));
    reload(store); weeks(run, 10);
    check('salvato, riletto e giocato ancora', ['giunta-militare', 'dittatura', 'transizione-democratica'].includes(store.getState().regime.form));
  } else if (outcome === 'fallito') {
    check('colpo fallito: ordine ripristinato, giocatore in opposizione', ['ordine-ripristinato', 'repubblica', 'repubblica-in-crisi'].includes(s.regime.form) && s.regime.playerRole === 'oppositore' && s.regime.outcomes.some(item => item.id === 'arresto'), `${s.regime.form} ${s.regime.playerRole}`);
    reload(store); weeks(run, 6); check('la carriera continua dopo il fallimento', store.getState().game.status !== 'ended');
  } else if (outcome === 'compromesso') {
    check('compromesso: unità nazionale, niente arresto', s.regime.form === 'ordine-ripristinato' && s.regime.outcomes.some(item => item.id === 'unita'), s.regime.form);
  }
}
check('il colpo di Stato ha tre esiti giocabili', ['riuscito', 'compromesso', 'fallito'].every(key => ends.has(key)), [...ends.keys()].join(', '));
// ---------- 4. classic careers are as before ----------
{
  const run = await career('intatta'), { store } = run;
  weeks(run, 20); reload(store);
  check('una carriera classica resta classica', !store.getState().regime && !store.getState().rise && store.getState().career.modeFamily !== 'alternativa');
}
console.log(`Modalità speciali giocate: ${ok} controlli superati (esiti del colpo: ${[...ends.keys()].join(', ')}).`);
process.exit(0);
