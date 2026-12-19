// The ten starting situations of the creator (core/start-situations.js) are really applied to the career they are chosen for: each one, on the family it is offered to, leaves
// its fact in the career's memory (never the «non applicabile» one) and changes the engine the way its Test Lab preset says; «ordinaria» changes nothing.
import assert from 'node:assert/strict';
import { startCareer } from './lib/long-run.mjs';
const stamp = (await import('node:fs')).readFileSync(new URL('../index.html', import.meta.url), 'utf8').match(/main\.js\?v=([^"']+)/)[1];
const { START_SITUATIONS, situationsOf } = await import(`../src/core/start-situations.js?v=${stamp}`);
assert.equal(START_SITUATIONS.length, 10, 'Dieci situazioni di partenza');
assert.deepEqual(situationsOf('classica').map(item => item.id), ['ordinaria', 'elezioni-anticipate', 'governo-caduto', 'senza-maggioranza', 'crisi-economica', 'scissione', 'cambio-leadership', 'crisi-istituzionale']);
assert.deepEqual(situationsOf('alternativa').map(item => item.id), ['ordinaria', 'crisi-economica', 'crisi-istituzionale', 'crisi-regime', 'colpo-di-stato']);
const ALT = { gameMode: 'sandbox', modeFamily: 'alternativa', scenario: 'dittatura', regimeRole: 'oppositore' };
const facts = state => JSON.stringify(state).match(/Situazione di partenza[^"]*/g) ?? [];
const probe = state => ({
  stability: state.parliament?.government?.stability ?? null,
  crisis: Boolean(state.parliament?.government?.crisis ?? state.parliament?.crisis),
  partners: JSON.stringify(state.parliament?.government?.partners ?? {}),
  election: (state.game?.elections ?? []).filter(item => item.status === 'upcoming').map(item => item.electionDate ?? item.date).join(','),
  parties: JSON.stringify((state.world?.parties ?? []).map(item => [item.id, item.active, item.leaderId ?? item.leader])),
  society: JSON.stringify(state.society ?? {}),
  radical: JSON.stringify(state.radical ?? state.society?.radical ?? null),
  regime: JSON.stringify(state.regime ?? null),
  fingerprint: JSON.stringify({ p: state.parliament, e: state.game?.elections, w: state.world?.parties, s: state.society, r: state.regime })
});
const base = {};
for (const family of ['classica', 'alternativa']) {
  const draft = family === 'alternativa' ? ALT : {};
  for (const situation of situationsOf(family)) {
    const { store } = await startCareer({ seed: `situazione-${family}`, level: 'deputato', fast: true, draft: { ...draft, situation: situation.id } });
    const state = store.getState();
    assert.equal(state.career.start?.situation, situation.id, `${family}/${situation.id}: scritta nella carriera`);
    const found = facts(state);
    if (situation.id === 'ordinaria') { assert.equal(found.length, 0, 'Ordinaria: nessun fatto'); base[family] = probe(state); console.log(`ok ${family}/ordinaria`); continue; }
    assert.ok(found.some(text => text.includes(situation.label) && !text.includes('non applicabile')), `${family}/${situation.id}: applicata (${found.join(' | ') || 'nessun fatto'})`);
    const now = probe(state);
    assert.notEqual(now.fingerprint, base[family].fingerprint, `${family}/${situation.id}: il motore cambia rispetto alla situazione ordinaria`);
    const delta = Object.keys(now).filter(key => key !== 'fingerprint' && now[key] !== base[family][key]);
    console.log(`ok ${family}/${situation.id}: ${delta.join(', ') || 'stato del motore'}`);
  }
}
// «Colpo di Stato alle porte» is never a scenery: in every alternative scenario the plot comes to an outcome (the generals take power, or fail and the order is restored)
// within a few months, with its scene and, when the form changes, the player's role following the facts.
for (const [scenario, role] of [['dittatura', 'vertice'], ['regime-autoritario', 'oppositore'], ['monarchia-assoluta', 'sovrano'], ['monarchia-costituzionale', 'sovrano'], ['crisi-di-regime', 'ufficiale']]) {
  const { store } = await startCareer({ seed: `golpe-${scenario}`, level: 'deputato', fast: true, draft: { gameMode: 'sandbox', modeFamily: 'alternativa', scenario, regimeRole: role, situation: 'colpo-di-stato' } });
  assert.equal(store.getState().regime.coup?.stage, 'plotting', `${scenario}: la congiura è in corso`);
  let weeks = 0;
  while (store.getState().regime.coup?.stage === 'plotting' && weeks < 26) { store.advance(7); weeks++; }
  const regime = store.getState().regime;
  assert.equal(regime.coup?.stage, 'resolved', `${scenario}: la congiura arriva a un esito entro sei mesi`);
  assert.ok(['colpo-di-stato', 'ripristino'].includes(regime.lastScene?.kind ?? regime.lastScene?.id), `${scenario}: con la sua scena`);
  if (regime.form === 'giunta-militare' && ['sovrano', 'vertice'].includes(role)) assert.equal(regime.playerRole, 'oppositore', `${scenario}: il capo deposto passa all’opposizione`);
  console.log(`ok golpe ${scenario}: ${regime.form} in ${weeks} settimane`);
}
// no free elections under an absolute monarchy, a dictatorship or a junta: the store refuses a candidacy (with the reason); a managed vote of an authoritarian regime stays possible
for (const scenario of ['monarchia-assoluta', 'dittatura']) {
  const { store, db } = await startCareer({ seed: `voto-${scenario}`, level: 'deputato', fast: true, draft: { gameMode: 'sandbox', modeFamily: 'alternativa', scenario } });
  assert.throws(() => store.startCampaign({ electionType: 'politiche', objective: 'seat' }, db.parties, {}), /non si tengono elezioni libere/, `${scenario}: nessuna candidatura`);
}
console.log('ok nessuna candidatura dove non si vota');
console.log('Situazioni di partenza: tutte applicate.');
process.exit(0);
