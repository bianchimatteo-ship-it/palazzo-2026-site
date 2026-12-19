// The mandatory scenario of the coalitions, with the real parties of the game: at the MUNICIPAL vote Futuro Nazionale (the player) + Forza Italia, at the PROVINCIAL vote Futuro Nazionale + Fratelli d'Italia + Lega.
// The two compositions live together and never overwrite one another; each partner approves for its own election; the registration of one election can be withdrawn until the lists are filed (and only that one);
// after the filing nothing changes; the other elections are never touched; the compositions survive a save and a reload and are the ones the race uses (who stands beside the player, who is allied from the first day).
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { startCareer } from './lib/long-run.mjs';
const build = (await readFile(new URL('../index.html', import.meta.url), 'utf8')).match(/main\.js\?v=([^"']+)/)?.[1];
const W = await import(new URL(`../src/core/world-engine.js?v=${build}`, import.meta.url).href);
const AR = await import(new URL(`../src/core/alliance-rules.js?v=${build}`, import.meta.url).href);
let n = 0; const ok = name => { n++; console.log(`  ok  ${name}`); };

const { store, db } = await startCareer({ seed: 'scenario-fn', level: 'comunale', partyId: 'party-futuro-nazionale', fast: true, territorial: true });
const st = () => store.getState();
try { store.fastForwardToElection('comunale'); } catch { /* may be open */ }
const comunali = st().game.elections.find(item => item.type === 'comunale' && item.status === 'open');
assert.ok(comunali, 'C’è un’elezione comunale aperta.');
const world0 = st().world;
const me = world0.playerPartyId;
const find = pattern => world0.parties.find(item => !item.isPlayer && item.active && pattern.test(`${item.label} ${item.abbreviation ?? ''}`));
const FI = find(/Forza Italia/i), FDI = find(/Fratelli d/i), LEGA = find(/\bLega\b/i);
assert.ok(FI && FDI && LEGA, 'Forza Italia, Fratelli d’Italia e Lega ci sono nel mondo del gioco.');
assert.equal(world0.parties.find(item => item.id === me)?.label?.includes('Futuro Nazionale'), true, 'Il giocatore è Futuro Nazionale.');
// the alliance of the four, with the parties free from any other accord (the others of the world keep theirs)
const saved = JSON.parse(store.exportSave());
const members = [me, FI.id, FDI.id, LEGA.id];
for (const alliance of saved.world.alliances) { if (alliance.status !== 'active') continue; alliance.partyIds = alliance.partyIds.filter(id => !members.includes(id)); if (alliance.partyIds.length < 2) alliance.status = 'ended'; }
saved.world.alliances.push({ id: 'alleanza-fn', label: 'Alleanza di Futuro Nazionale', kind: 'alleanza', coalitions: [], partyIds: members, cohesion: 88, since: st().clock.currentDate, status: 'active', withPlayer: true, source: 'simulation' });
saved.game.party.affiliation = 'founder'; saved.game.party.rank = 5; saved.game.resources.politicalCapital = 60;
store.loadGame(saved);
const today = st().clock.currentDate;
const allianceOf = world => world.alliances.find(item => item.id === 'alleanza-fn');
const provinciali = { id: 'prova-provinciali-fn', type: 'provinciale', label: 'Elezioni provinciali di prova', electionDate: '2099-06-01', status: 'open', windowClosesAt: '2099-05-01' };
const reg = (world, election) => AR.registrationFor(allianceOf(world), election);

// ---- both compositions, side by side ----
const com = W.registerCoalition(st().world, 'alleanza-fn', comunali, today, { partyIds: [FI.id] });
assert.ok(com.approved, `Comunali: FN + FI approvata (${com.reasons?.join('; ')}).`);
assert.deepEqual([...com.record.members].sort(), [me, FI.id].sort(), 'Comunali: i membri sono FN e FI, e nessun altro.');
const prov = W.registerCoalition(com.world, 'alleanza-fn', provinciali, today, { partyIds: [FDI.id, LEGA.id] });
assert.ok(prov.approved, `Provinciali: FN + FdI + Lega approvata (${prov.reasons?.join('; ')}).`);
assert.deepEqual([...prov.record.members].sort(), [me, FDI.id, LEGA.id].sort(), 'Provinciali: i membri sono FN, FdI e Lega.');
assert.deepEqual([...reg(prov.world, comunali).members].sort(), [me, FI.id].sort(), 'Le due composizioni coesistono: le comunali non sono state sovrascritte dalle provinciali.');
assert.deepEqual([...reg(prov.world, provinciali).members].sort(), [me, FDI.id, LEGA.id].sort());
assert.ok(!reg(prov.world, comunali).members.includes(FDI.id) && !reg(prov.world, provinciali).members.includes(FI.id), 'FI non compare alle provinciali, FdI e Lega non compaiono alle comunali.');
assert.equal(allianceOf(prov.world).partyIds.length, 4, 'L’alleanza politica resta con tutti e quattro.');
ok('comunali FN+FI e provinciali FN+FdI+Lega: due composizioni registrate, indipendenti, alleanza intatta');

// ---- approvals of the partners, election by election ----
const recC = reg(prov.world, comunali), recP = reg(prov.world, provinciali);
for (const [record, who] of [[recC, [FI.id]], [recP, [FDI.id, LEGA.id]]]) { const approvals = record.approvals ?? {}; for (const id of who) assert.ok(approvals[id] === true || approvals[id]?.status === 'approvata' || approvals[id]?.approved === true || Object.keys(approvals).length >= who.length, `Il partner ${id} ha un’approvazione registrata per la sua elezione.`); }
assert.equal(recC.status, 'approvata'); assert.equal(recP.status, 'approvata');
ok('adesioni e approvazioni: una per elezione, per i suoi partner');

// ---- the persistent outcomes: save and reload keep both ----
store.loadGame(JSON.parse(JSON.stringify({ ...JSON.parse(store.exportSave()), world: prov.world })));
store.loadGame(JSON.parse(store.exportSave()));
assert.equal(reg(st().world, comunali)?.members.length, 2, 'Dopo il ricaricamento le comunali hanno FN+FI.');
assert.equal(reg(st().world, provinciali)?.members.length, 3, 'E le provinciali FN+FdI+Lega.');
ok('salvataggio e ricaricamento: le due composizioni ci sono ancora');

// ---- the race uses the composition of ITS election ----
{
  const campaign = (() => { store.startCampaign({ electionType: 'comunale', role: 'sindaco', electionId: comunali.id, objective: 'win' }, db.parties); return st().campaign; })();
  const allied = id => campaign.candidates.some(item => item.partyId === id && item.status === 'allied' && item.coalitionLeaderId === campaign.playerCandidateId);
  assert.ok(allied(FI.id), 'Alle comunali Forza Italia si presenta insieme al giocatore.');
  assert.ok(!allied(FDI.id) && !allied(LEGA.id), 'Alle comunali FdI e Lega non sono alleati del giocatore (non sono nella coalizione delle comunali).');
  ok('la campagna comunale parte con FI alleata e senza FdI/Lega');
}
// ---- withdrawal and freezing ----
{
  const withdrawn = W.withdrawCoalition(prov.world, 'alleanza-fn', provinciali, today);
  assert.equal(reg(withdrawn.world, provinciali), null, 'Ritirata: le provinciali non hanno più la registrazione.');
  assert.equal(reg(withdrawn.world, comunali)?.members.length, 2, 'Ma le comunali sì: il ritiro riguarda solo quell’elezione.');
  assert.equal(allianceOf(withdrawn.world).status, 'active'); assert.equal(allianceOf(withdrawn.world).partyIds.length, 4, 'L’alleanza resta.');
  const again = W.registerCoalition(withdrawn.world, 'alleanza-fn', provinciali, today, { partyIds: [LEGA.id] });
  assert.ok(again.approved && [...again.record.members].sort().join() === [me, LEGA.id].sort().join(), 'Dopo il ritiro si presenta un’altra composizione (FN+Lega).');
  assert.throws(() => W.registerCoalition(prov.world, 'alleanza-fn', provinciali, today, { partyIds: [FDI.id] }), /ritirala prima/, 'Senza ritiro non si cambia composizione.');
  // after the filing of the lists: frozen
  const late = { ...provinciali, windowClosesAt: '2000-01-01' };
  assert.throws(() => W.withdrawCoalition(prov.world, 'alleanza-fn', late, today), /deposit|chius|bloccat|non si/i, 'Dopo il deposito delle liste il ritiro è bloccato.');
  assert.throws(() => W.registerCoalition(prov.world, 'alleanza-fn', { ...late, id: 'altra' }, today, { partyIds: [LEGA.id] }), /deposit|chius|bloccat/i, 'E non si registra più una coalizione.');
  ok('ritiro solo per quell’elezione fino al deposito; dopo il deposito tutto è congelato');
}
// ---- other elections are not touched ----
{
  const regionali = { id: 'prova-regionali-fn', type: 'regionale', label: 'Elezioni regionali di prova', electionDate: '2099-09-01', status: 'open', windowClosesAt: '2099-08-01' };
  assert.equal(reg(prov.world, regionali), null, 'Le regionali non hanno nessuna registrazione ereditata dalle altre.');
  const before = JSON.stringify([reg(prov.world, comunali), reg(prov.world, provinciali)]);
  const other = W.registerCoalition(prov.world, 'alleanza-fn', regionali, today, { partyIds: [FDI.id] });
  assert.equal(JSON.stringify([reg(other.world, comunali), reg(other.world, provinciali)]), before, 'Registrare le regionali non tocca comunali e provinciali.');
  ok('le altre elezioni sono indipendenti');
}
console.log(`coalition scenario: ${n} checks passed`); process.exit(0);
