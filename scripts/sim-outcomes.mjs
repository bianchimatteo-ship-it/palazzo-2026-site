// The cards of the decisive results as they come out of long careers: each result told once, never again after a dismissal or a save, with real figures (nothing missing, shares and votes that add up), and not so many that they become noise.
//   node scripts/sim-outcomes.mjs [--years=5] [--only=comunale]
import assert from 'node:assert/strict';
import { playWeek, startCareer } from './lib/long-run.mjs';
const arg = (name, fallback) => process.argv.find(item => item.startsWith(`--${name}=`))?.split('=')[1] ?? fallback, years = Number(arg('years', 5)), only = arg('only', null), full = process.argv.includes('--full');
for (const one of [{ id: 'comunale', level: 'comunale' }, { id: 'regionale', level: 'regionale' }, { id: 'deputato', level: 'deputato' }]) {
  if (only && only !== one.id) continue;
  const run = await startCareer({ seed: `esiti-${one.id}`, level: one.level, fast: true, territorial: one.id !== 'deputato' }), { store } = run, told = new Map(), tally = {}; let weeks = 0;
  for (; weeks < years * 52; weeks++) {
    playWeek(run, weeks); if (store.getState().game.status === 'ended') break;
    for (let guard = 0; store.getState().game.celebrations?.outcome && guard < 9; guard++) {
      const card = store.getState().game.celebrations.outcome; assert.ok(!told.has(card.id), `${one.id}: ${card.id} raccontato due volte.`); told.set(card.id, card); const key = `${card.kind}/${card.verdict}`; tally[key] = (tally[key] ?? 0) + 1;
      assert.ok(card.title && card.headline && !/undefined|NaN|null|\[object/.test(JSON.stringify([card.title, card.headline, card.lines])), `${one.id}: testo completo (${JSON.stringify(card)}).`);
      if (card.data?.rows) { assert.ok(card.data.rows.every(row => row.label && Number.isFinite(row.value)), 'Righe complete.'); assert.ok(card.data.rows.reduce((a, row) => a + row.value, 0) <= 100.6, `Quote entro 100 (${JSON.stringify(card.data.rows)}).`); }
      if (card.data?.yes != null) assert.ok(Number.isInteger(card.data.yes) && (!card.data.total || card.data.yes <= card.data.total), 'Voti interi.');
      if (full) console.log(JSON.stringify(card)); store.dismissOutcome();
    }
  }
  store.loadGame(store.exportSave()); assert.ok(!store.getState().game.celebrations?.outcome, 'Il salvataggio non riporta indietro schede chiuse.');
  const per = told.size / Math.max(1, weeks / 52); assert.ok(per < 14, `${one.id}: ${per.toFixed(1)} schede l’anno sono troppe.`);
  console.log(`${one.id}: ${weeks} settimane, ${told.size} esiti (${per.toFixed(1)} l’anno): ${Object.entries(tally).map(([k, n]) => `${k} ${n}`).join(', ')}`);
}
process.exit(0);
