// The alternative careers, office by office (the 19 of the 5 scenarios) on the real engine: the place chosen in the creator, the regions of the State, the indicator that only that form has, its own moves, the road of a
// coup, and a face with a name, a title in the right gender and no repetition for everybody who holds the power.   node scripts/check-regime-lands.mjs [scenario]
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { startCareer } from './lib/long-run.mjs';
const stamp = readFileSync(new URL('../index.html', import.meta.url), 'utf8').match(/main\.js\?v=([^"']+)/)[1], load = path => import(new URL(`../${path}?v=${stamp}`, import.meta.url).href);
const G = await load('src/core/game-modes.js'), F = await load('src/core/regime-forms.js'), L = await load('src/core/regime-lands.js'), E = await load('src/core/regime-engine.js'), W = await load('src/core/wizard-path.js'), faces = await load('src/ui/regime-faces.js');
const only = process.argv.slice(2).find(arg => !arg.startsWith('--'));
if (!only) {
  let bad = 0; const queue = Object.keys(G.SCENARIOS);
  const run = name => new Promise(done => { const child = spawn(process.execPath, ['--no-warnings', fileURLToPath(import.meta.url), name]); let out = ''; child.stdout.on('data', d => { out += d; }); child.stderr.on('data', d => { out += d; }); child.on('close', code => { if (code) { bad++; console.log(`✗ ${name}\n${out}`); } else console.log(out.trim()); done(); }); });
  await Promise.all(Array.from({ length: 3 }, async () => { while (queue.length) await run(queue.shift()); }));
  // the creator: the place is a step of its own, Rome is proposed and a choice is respected
  const draft = { modeFamily: 'alternativa', scenario: 'dittatura', regimeRole: 'vertice' };
  assert.deepEqual(W.wizardStepsOf(draft).map(step => step[3]), [1, 'scenario', 2, 5, 6]); W.altCareerDefaults(draft); assert.equal(draft.municipality, 'Roma'); assert.equal(draft.region, 'Lazio');
  Object.assign(draft, { region: 'Puglia', municipality: '', municipalityCode: '' }); W.altCareerDefaults(draft); assert.equal(draft.region, 'Puglia'); assert.equal(draft.municipality, '', 'Una regione senza comune aspetta il comune, non diventa Roma.');
  // two absolute rules: no two forms share the same indicator or the same exclusive moves
  assert.equal(new Set(Object.values(F.FORM_METERS).map(item => item.label)).size, Object.keys(F.FORM_METERS).length);
  console.log(bad ? `Regioni e forme: ${bad} scenari non superati.` : 'Regioni, forme e volti dei regimi verificati.'); process.exit(bad ? 1 : 0);
}
const movesByForm = new Set(); let people = 0;
for (const role of G.SCENARIO_ROLES[only]) {
  const { store } = await startCareer({ seed: `terre-${only}-${role}`, level: 'deputato', fast: true, draft: { gameMode: 'sandbox', modeFamily: 'alternativa', scenario: only, regimeRole: role, partyMode: 'independent', partyId: '', region: 'Puglia', municipality: 'Bari', municipalityCode: '072006' } });
  const s = store.getState(), name = `${only}/${role}`;
  assert.deepEqual(s.career.alternativeStart.home, { region: 'Puglia', municipality: 'Bari' }, name); assert.equal(G.homePlaceOf(s.career), 'Bari, Puglia');
  const lands = store.regimeLandsView(); assert.equal(lands.rows.length, 20); assert.equal(new Set(lands.rows.map(row => row.governor.name)).size, 20, `${name}: chi governa le regioni ha venti nomi diversi.`); assert.ok(lands.rows.find(row => row.name === 'Puglia').home);
  const own = store.regimeView().own; assert.equal(own.label, F.FORM_METERS[s.regime.form].label, name);
  // a move on the region of origin: it costs, it changes the region and it can only be repeated after its pause
  const home = lands.rows.find(row => row.home), move = home.moves.find(item => item.available); assert.ok(move, `${name}: nessuna mossa nella propria regione.`);
  const before = { ap: s.game.week.ap, cap: s.game.resources.politicalCapital }; store.regimeLand('Puglia', move.id); const now = store.getState(), after = now.regime.lands.list.find(row => row.name === 'Puglia');
  assert.ok(Math.sign(after.hold - home.hold) === Math.sign(move.gain), `${name}: ${move.id} non cambia la regione (${home.hold} → ${after.hold}, atteso ${move.gain}).`); assert.equal(before.ap - now.game.week.ap, move.ap); assert.equal(before.cap - now.game.resources.politicalCapital, move.cost);
  assert.throws(() => store.regimeLand('Puglia', move.id), /tra \d|settiman|giorni/, `${name}: la stessa mossa due volte.`);
  for (const action of store.regimeView().actions) movesByForm.add(action.id);
  // every person of the organisations has a face, dressed for the place held, with the title in the right gender
  for (const org of store.regimeOrgsView()?.orgs ?? []) for (const member of org.members) { people++; const sex = faces.sexOf(member), title = faces.titleFor(member); assert.ok(faces.face(member).includes('<svg'), `${name}: ${member.name} senza volto.`); if (sex === 'maschile') assert.ok(!/^(Principessa|Contessa|Duchessa|Segretaria|Direttrice)/.test(title), `${member.name}: ${title}`); else assert.ok(!/^(Principe |Conte |Duca |Segretario|Direttore|Marchese|Barone |Ministro|Avvocato)/.test(title), `${member.name}: ${title}`); }
}
// the exclusive moves of the form are really there for somebody, and nobody else has them
const mine = F.formActions({ act: (id, area, forms) => ({ id, forms }), withMeters: r => r }).filter(item => item.forms.includes(G.SCENARIOS[only].form)).map(item => item.id);
assert.ok(mine.length >= 2); for (const id of mine) assert.ok(movesByForm.has(id), `${only}: nessuna carica può fare «${id}».`);
// ten years of weeks with nobody playing: the indicator and the regions stay in range and move, and the road of the coup always explains five steps
let seed = 7; const rand = () => { seed = (seed * 48271) % 2147483647; return seed / 2147483647; };
let r = E.createRegime({ scenario: only, date: '2026-10-26', week: 1, rand }); const values = new Set(), holds = new Set();
for (let week = 2; week < 520 && !r.ended; week++) { r = E.advanceRegime(r, { week, date: '2026-11-02', society: { satisfaction: 50, trust: 48 }, rand }).regime; const own = F.formMeter(r); if (own) { assert.ok(own.value >= 0 && own.value <= 100); values.add(own.value); } for (const land of r.lands?.list ?? []) { assert.ok(land.hold >= 0 && land.hold <= 100); holds.add(Math.round(land.hold)); } if (r.coup) assert.equal(F.coupRoad(r).steps.length, 5); }
assert.ok(values.size > 3 && holds.size > 8, `${only}: gli indicatori sono fermi (${values.size}, ${holds.size}).`);
console.log(`✓ ${only}: ${G.SCENARIO_ROLES[only].length} cariche, ${people} persone con volto e titolo, mosse proprie ${mine.join(', ')}`);
