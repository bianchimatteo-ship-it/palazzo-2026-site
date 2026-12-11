// The two sequences of the player's own vote at the polling station (core/rally-scene.js createVoteScene, variant a / b), on the real game: both exist and alternate with the seed, the choice is deterministic,
// the scene survives a save and a reload with its variant, the beats and the secrecy of the booth are the same in both, and — what matters — the variant NEVER changes the result of the election: the same
// career played twice, once with each sequence, ends with the same result of the vote.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { startCareer } from './lib/long-run.mjs';
const build = (await readFile(new URL('../index.html', import.meta.url), 'utf8')).match(/main\.js\?v=([^"']+)/)?.[1];
const scenes = await import(new URL(`../src/core/scene-engine.js?v=${build}`, import.meta.url).href);
const { VOTE_ORDER } = await import(new URL(`../src/core/stage-script.js?v=${build}`, import.meta.url).href);
let n = 0; const ok = name => { n++; console.log(`  ok  ${name}`); };

// ---- the scene itself: both variants, deterministic, same beats ----
const avatar = { face: 'maschile', skin: 'chiara', hair: 'castano', hairstyle: 'corto', beard: 'nessuna', glasses: 'nessuno', jacket: 'blu', eyes: 'marroni', expression: 'serena', moustache: 'nessuno' };
const make = seed => scenes.createVoteScene({ id: `v-${seed}`, seed, player: { name: 'Mario Rossi' }, playerAvatar: avatar, electionLabel: 'Elezioni comunali', place: { municipality: 'Roma' } });
const seeds = Array.from({ length: 60 }, (_, k) => `voto-seme-${k}`);
const variants = seeds.map(seed => make(seed).variant);
assert.ok(new Set(variants).size === 2 && variants.filter(v => v === 'a').length >= 12 && variants.filter(v => v === 'b').length >= 12, 'Il seme alterna le due sequenze.');
assert.deepEqual(seeds.map(seed => make(seed).variant), variants, 'Lo stesso seme, la stessa sequenza.');
for (const variant of ['a', 'b']) {
  let scene = make(seeds[variants.indexOf(variant)]); const beats = [];
  while (scene.status === 'active') { beats.push(scene.nodeId); scene = scenes.chooseInScene(scene, scenes.sceneNode(scene).choices[0][0]); }
  assert.deepEqual(beats, [...VOTE_ORDER], `Sequenza ${variant}: stessi momenti.`); assert.deepEqual(Object.keys(scene.outcome), ['summary', 'voted'].filter(k => k in scene.outcome), `Sequenza ${variant}: l’esito è solo «hai votato».`);
  assert.equal(scene.outcome.voted, true);
}
ok('entrambe le sequenze esistono, alternano con il seme, scelta deterministica, stessi momenti');

// ---- on the real game: persistence and the result of the vote ----
const playVote = async force => {
  const { store, db } = await startCareer({ seed: 'voto-varianti', level: 'comunale', fast: true, territorial: true });
  const st = () => store.getState();
  try { store.fastForwardToElection('comunale'); } catch { /* open already */ }
  const election = st().game.elections.find(item => item.type === 'comunale' && item.status === 'open');
  store.startCampaign({ electionType: 'comunale', role: 'sindaco', electionId: election.id, objective: 'win' }, db.parties);
  st().campaign.nomination.status = 'approved';
  store.setElectionNightLive(true);
  let guard = 0, seen = null;
  while (guard++ < 400 && (st().campaign?.status === 'active' || st().night)) {
    for (const event of [...(st().campaign?.pendingEvents ?? [])]) store.decideCampaignEvent(event.id, event.choices[0].id);
    if (st().scene?.kind === 'voto' && !seen) {
      seen = st().scene.variant;
      if (force && force !== seen) st().scene.variant = force;
      // a save and a reload with the scene open: the same scene, the same variant
      const before = { variant: st().scene.variant, id: st().scene.id, node: st().scene.nodeId };
      store.loadGame(JSON.parse(store.exportSave()));
      assert.deepEqual({ variant: st().scene.variant, id: st().scene.id, node: st().scene.nodeId }, before, 'Dopo il ricaricamento la scena del voto è la stessa, con la stessa sequenza.');
    }
    for (let g = 0; g < 8 && st().scene; g++) { try { store.sceneSkip(); } catch { try { store.sceneAbandon(); } catch { break; } } }
    if (st().night) { for (let h = 0; h < 14 && st().night.hour < 12; h++) store.advanceElectionNight(); store.concludeElectionNight(); continue; }
    store.advance(1);
  }
  const result = st().campaign?.result ?? st().career?.electionHistory?.at(-1) ?? null;
  assert.ok(seen, 'Alla notte elettorale il giocatore vota: la scena del voto compare.');
  return { seen, result: JSON.stringify(result), history: JSON.stringify(st().career?.electionHistory ?? []) };
};
const natural = await playVote(null);
const flipped = await playVote(natural.seen === 'a' ? 'b' : 'a');
assert.notEqual(natural.seen, null);
assert.equal(flipped.result, natural.result, 'Il risultato del voto è identico con l’una e con l’altra sequenza.');
assert.equal(flipped.history, natural.history, 'E anche la storia elettorale del giocatore.');
const again = await playVote(null); assert.equal(again.seen, natural.seen, 'Rigiocando la stessa carriera la sequenza è la stessa (deterministica).'); assert.equal(again.result, natural.result);
ok(`partita vera: sequenza ${natural.seen} poi forzata a ${natural.seen === 'a' ? 'b' : 'a'}: stesso risultato elettorale, scena e variante sopravvivono al salvataggio`);
console.log(`vote scene variants: ${n} checks passed`); process.exit(0);
