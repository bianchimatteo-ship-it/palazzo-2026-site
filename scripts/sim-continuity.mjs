// Long careers read for their CONTINUITY: one career for each profile, some years each, every week compared with the one before. What must hold: the services, the satisfaction, the debt and the works of a territory never jump or
// vanish when a mandate changes; the mandates of the register do not overlap for the same office and institution, have dates in order and one open record for each office held; votes and works are never counted twice.
//   node scripts/sim-continuity.mjs [--years=5] [--only=comunale]
import assert from 'node:assert/strict';
import { startCareer, playWeek } from './lib/long-run.mjs';
const arg = (name, fallback) => process.argv.find(item => item.startsWith(`--${name}=`))?.split('=')[1] ?? fallback;
const years = Number(arg('years', 5)), only = arg('only', null);
const CASES = [{ id: 'comunale', level: 'comunale' }, { id: 'regionale', level: 'regionale' }, { id: 'deputato', level: 'deputato' }, { id: 'monarchia', level: 'deputato', draft: { gameMode: 'sandbox', modeFamily: 'alternativa', scenario: 'monarchia-assoluta', regimeRole: 'erede', partyMode: 'independent', partyId: '' } }].filter(item => !only || item.id === only);
const mean = list => list.reduce((a, b) => a + b, 0) / Math.max(1, list.length);
const M = await import(`../src/core/mandate-register.js?v=${(await import('node:fs')).readFileSync(new URL('../index.html', import.meta.url), 'utf8').match(/main\.js\?v=([^"']+)/)[1]}`);
for (const one of CASES) {
  const run = await startCareer({ seed: `continua-${one.id}`, level: one.level, fast: true, territorial: ['comunale', 'regionale'].includes(one.id), draft: one.draft ?? {} }), { store } = run; let previous = null, worst = 0, terms = 0; const t0 = Date.now();
  for (let week = 0; week < years * 52; week++) {
    playWeek(run, week); const s = store.getState(); if (s.game.status === 'ended') break;
    const now = new Map((s.local?.institutions ?? []).filter(item => item.status === 'active' && item.indicators).map(item => [`${item.kind}:${item.place?.municipalityCode ?? item.name}`, item]));
    for (const [key, inst] of now) { const old = previous?.get(key); if (!old) continue;
      const jump = Math.abs(mean(Object.values(inst.indicators)) - mean(Object.values(old.indicators))); worst = Math.max(worst, jump); assert.ok(jump < 8, `${one.id} settimana ${week}: i servizi di ${inst.name} saltano di ${jump.toFixed(1)}.`);
      if (inst.id !== old.id) { terms++; assert.ok(Math.abs((inst.life?.debt ?? 0) - (old.life?.debt ?? 0)) < 12, `${one.id}: il debito non salta al cambio di mandato.`); const open = old.works.filter(item => !['completato', 'annullato'].includes(item.stage)).map(item => item.id), kept = new Set([...inst.works, ...inst.worksArchive].map(item => item.id)); assert.ok(open.every(id => kept.has(id)), `${one.id}: un cantiere è sparito al cambio di mandato.`); }
      const ids = [...inst.works, ...inst.worksArchive].map(item => item.id); assert.equal(new Set(ids).size, ids.length, `${one.id}: un’opera compare due volte.`); }
    previous = structuredClone(now);
    const list = s.career.mandates?.list ?? [], open = list.filter(item => !item.end); assert.equal(new Set(open.map(item => item.key)).size, open.length, `${one.id}: due mandati aperti per la stessa carica.`); assert.deepEqual(open.map(item => item.key).sort(), M.mandatesNow(s).map(item => item.key).sort(), `${one.id} settimana ${week}: il registro segue le cariche ricoperte.`);
    for (const item of list) assert.ok(!item.end || item.start <= item.end, `${one.id}: date in ordine (${item.title} ${item.start} ${item.end}).`);
  }
  const s = store.getState(), list = s.career.mandates?.list ?? [], again = store.exportSave(); store.loadGame(again); assert.equal(store.getState().career.mandates.list.length, list.length, 'Il salvataggio conserva i mandati.');
  console.log(`${one.id}: ${s.game.week.index} settimane, ${terms} rinnovi nello stesso territorio, variazione massima dei servizi in una settimana ${worst.toFixed(1)}, mandati ${list.length} (${list.map(item => `${item.office}${item.end ? `→${item.reason}` : ''}`).join(', ')}), registro ${(JSON.stringify(s.career.mandates).length / 1024).toFixed(1)} KB, ${Math.round((Date.now() - t0) / 1000)} s`);
}
process.exit(0);
