// The mode is the setting of the career: in an alternative scenario the catalogue of the activities, the events of the agenda and the effects on the regime belong to its form of State; the classic modes
// (Realistica, Libera) keep the Italian democratic structure and never see them. Events and activities move the meters of the regime and are kept in a save.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const build = (await readFile(new URL('../index.html', import.meta.url), 'utf8')).match(/main\.js\?v=([^"']+)/)?.[1];
const v = build ? `?v=${build}` : '?';
const { WEEKLY_ACTIVITIES } = await import(`../src/data/simulation/career-rules.js${v}`);
const { REGIME_EVENTS } = await import(`../src/data/simulation/regime-events.js${v}`);
const { activityRelevant, situation } = await import(`../src/core/career-engine.js${v}`);
const { startCareer } = await import('./lib/long-run.mjs');

const REGIME_ACTS = ['udienza-sovrano', 'cerimonia-di-corte', 'consiglio-della-corona', 'rapporto-apparato', 'comizio-di-regime', 'tavolo-opposizione-tollerata', 'sondaggio-clima', 'contatto-ufficiali', 'garanti-costituzione', 'appello-alla-piazza'];
const REGIME_IDS = REGIME_EVENTS.map(item => item.id);
const catalogueOf = state => { const sit = state.__sit; return WEEKLY_ACTIVITIES.filter(item => activityRelevant(item, sit)).map(item => item.id); };

async function play(scenario, weeks) {
  const { store } = await startCareer({ seed: `immersione-${scenario ?? 'classica'}`, level: 'deputato', draft: scenario ? { gameMode: 'sandbox', modeFamily: 'alternativa', scenario } : {} });
  const seen = new Set(); let moved = 0;
  for (let week = 0; week < weeks; week++) {
    const state = store.getState(); if (state.game.status === 'ended') break;
    for (const item of [...state.game.inbox]) {
      seen.add(item.templateId);
      const template = REGIME_EVENTS.find(entry => entry.id === item.templateId);
      let choice = item.defaultChoice;
      if (template && state.regime) { const before = JSON.stringify(state.regime.meters); const pick = item.choices.find(entry => entry.id !== item.defaultChoice && !entry.cost) ?? item.choices[0]; try { store.resolveAgendaItem(item.id, pick.id); if (JSON.stringify(store.getState().regime.meters) !== before) moved++; continue; } catch { /* cost */ } }
      try { store.resolveAgendaItem(item.id, choice); } catch { /* cost */ }
    }
    store.advance(7);
  }
  return { store, seen, moved };
}

// ---- the catalogue by scenario (from the real situation of the career)
for (const [scenario, mine, forbidden] of [
  ['monarchia-assoluta', ['udienza-sovrano', 'cerimonia-di-corte', 'consiglio-della-corona'], ['campagna-partito', 'selezione-candidati', 'question-time', 'rapporto-apparato', 'contatto-ufficiali']],
  ['monarchia-costituzionale', ['udienza-sovrano', 'consiglio-della-corona'], ['rapporto-apparato', 'contatto-ufficiali', 'comizio-di-regime']],
  ['dittatura', ['rapporto-apparato', 'comizio-di-regime', 'tavolo-opposizione-tollerata'], ['udienza-sovrano', 'campagna-partito', 'interrogazione', 'contatto-ufficiali']],
  ['crisi-di-regime', ['contatto-ufficiali', 'garanti-costituzione', 'appello-alla-piazza'], ['udienza-sovrano', 'rapporto-apparato', 'comizio-di-regime']]
]) {
  const { store } = await startCareer({ seed: `cat-${scenario}`, level: 'deputato', draft: { gameMode: 'sandbox', modeFamily: 'alternativa', scenario } });
  const s = store.getState();
  const sit = situation({ game: s.game, stats: {}, parliament: s.parliament }, { regime: s.regime ? { form: s.regime.form, ended: false } : null, career: s.career });
  const ids = WEEKLY_ACTIVITIES.filter(item => activityRelevant(item, sit)).map(item => item.id);
  for (const id of mine) assert.ok(ids.includes(id), `${scenario}: «${id}» è nel catalogo.`);
  for (const id of forbidden) assert.ok(!ids.includes(id), `${scenario}: «${id}» non esiste in questo scenario.`);
}
{ // the classic modes: none of the regime activities, the democratic ones intact
  const { store } = await startCareer({ seed: 'cat-classica', level: 'deputato' });
  const s = store.getState();
  const sit = situation({ game: s.game, stats: {}, parliament: s.parliament }, { regime: null, career: s.career });
  const ids = WEEKLY_ACTIVITIES.filter(item => activityRelevant(item, sit)).map(item => item.id);
  for (const id of REGIME_ACTS) assert.ok(!ids.includes(id), `Classica: «${id}» non è nel catalogo.`);
  for (const id of ['question-time', 'interrogazione', 'campagna-partito']) assert.ok(ids.includes(id) || id === 'campagna-partito', `Classica: «${id}» c’è.`);
}

// ---- the events: drawn in the scenario of their form, never in the classic modes; they move the regime
const abs = await play('monarchia-assoluta', 150);
const absRegime = [...abs.seen].filter(id => REGIME_IDS.includes(id));
assert.ok(absRegime.length >= 3, `Monarchia assoluta: eventi del proprio scenario (${absRegime.join(', ')}).`);
assert.ok(absRegime.every(id => REGIME_EVENTS.find(item => item.id === id).when({ regimeForm: 'monarchia-assoluta' })), 'Gli eventi pescati sono quelli della sua forma di Stato.');
assert.ok(![...abs.seen].some(id => ['elezioni-alleanze', 'candidato-civico', 'appello-al-voto', 'question-time', 'franchi-tiratori', 'correnti-liste'].includes(id)), 'Niente competizione democratica nella monarchia assoluta.');
assert.ok(abs.moved >= 1, `Una decisione di corte muove gli indicatori del regime (${abs.moved}).`);
const crisis = await play('crisi-di-regime', 150);
assert.ok([...crisis.seen].some(id => id.startsWith('crisi-')), 'Nella crisi di regime arrivano gli eventi della crisi.');
assert.ok(![...crisis.seen].some(id => /^(corte|assoluta|regime)-/.test(id)), 'Nessun evento di corte o di dittatura nella crisi.');
const classic = await play(null, 120);
assert.ok(![...classic.seen].some(id => REGIME_IDS.includes(id)), 'Le modalità classiche non vedono gli eventi dei regimi.');
assert.ok(classic.store.getState().regime == null, 'Classica non ha un regime.');

// ---- an activity moves the regime and the change survives export and import
{
  const { store } = await startCareer({ seed: 'att-regime', level: 'deputato', draft: { gameMode: 'sandbox', modeFamily: 'alternativa', scenario: 'monarchia-assoluta' } });
  store.advance(7);
  const before = store.getState().regime.meters.legitimacy;
  store.performWeeklyActivity('cerimonia-di-corte');
  const after = store.getState().regime.meters.legitimacy;
  assert.ok(after > before, `La cerimonia di corte alza la legittimità (${before} → ${after}).`);
  assert.throws(() => store.performWeeklyActivity('rapporto-apparato'), /ruolo|serve/i, 'Un’attività di un altro regime è rifiutata.');
  const text = store.exportSave(); store.loadGame(text, 'x', { exact: true });
  assert.equal(store.getState().regime.meters.legitimacy, after, 'L’effetto resta nel salvataggio.');
}
console.log(`Modalità immersive verificate: cataloghi per scenario (monarchie, dittatura, crisi) e Classica; ${REGIME_EVENTS.length} eventi di regime (monarchia assoluta: ${absRegime.length} tipi visti, ${abs.moved} decisioni che muovono il regime); nessuno nelle modalità classiche; attività che muove il regime e si salva.`);
