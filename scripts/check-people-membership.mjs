// Whose people and whose posts, when the party changes. The people of «Persone e liste» are the player's entourage: they follow the player. The posts are the PARTY's: they end with the membership (leaving,
// expulsion, secession, foundation of a new party) and stay through what does not change the party (a merger, its dissolution, a new name). Without a party no post can be given, and the page says why. Checked on the
// real store, with the page drawn after every step, and with a save written and read again.
import { STAMP } from './lib/stamp.mjs';
import assert from 'node:assert/strict';
const { startCareer, playWeek, seeded } = await import('./lib/long-run.mjs');
const { mergeCandidates } = await import('../src/core/world-engine.js');
const { isSelectableParty } = await import('../src/data/schema.js');
const ui = await import(`../src/ui/people-view.js${STAMP}`);
let checks = 0;
const ok = (value, message) => { assert.ok(value, message); checks += 1; };
const bad = text => /undefined|NaN|\[object|Infinity/.test(text.replace(/data-[a-z-]+="[^"]*"/g, ''));
const plain = html => html.replace(/<svg[^]*?<\/svg>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

async function career(seed) {
  const run = await startCareer({ seed, level: 'comunale' }), st = () => run.store.getState(), decide = seeded(`${seed}|d`);
  playWeek({ ...run, decide });
  const rich = () => { const game = st().game; game.resources.politicalCapital = 90; game.resources.funds = 60000; game.week.ap = Math.max(game.week.ap ?? 0, 6); if (game.party?.org) game.party.org.treasury.balance = 60000; };
  rich();
  const page = tab => ui.renderPeoplePage(st(), run.store.peopleView(), run.store.partyLists(), run.store.figuresView(), run.store.appointmentsView(), { tab });
  const name = index => { const row = run.store.appointmentsView().positions[index], person = row.candidates.find(item => !item.preview?.blocked && !item.holds); run.store.appoint(row.id, person.personId); return { positionId: row.id, personId: person.personId, name: person.name }; };
  const sound = (label, tabs = ['politici', 'incarichi', 'liste', 'altri']) => { for (const tab of tabs) ok(!bad(plain(page(tab))), `${label}: la scheda «${tab}» si disegna senza valori mancanti.`); };
  return { run, store: run.store, st, rich, page, name, sound, week: () => playWeek({ ...run, decide }) };
}
const ids = state => state.people.people.filter(item => item.status === 'attivo').map(item => item.id).sort().join();
const held = state => Object.keys(state.game.appointments ?? {}).length;
const party0 = state => state.world.parties.find(item => item.isPlayer);

// 1. leaving, being independent, joining another party, going back to a normal week
{
  const c = await career('rosa-uscita'); const first = c.name(0), second = c.name(2), people = ids(c.st()), left = c.st().career.partyId;
  ok(held(c.st()) === 2, 'Due incarichi assegnati nel primo partito.');
  ok(c.page('politici').includes(c.st().game.party.label), 'La pagina dice in quale partito lavori.');
  ok(c.store.leavePartyPreview().lines.some(line => /^I 2 incarichi/.test(line)), 'L’anteprima dell’uscita dice che gli incarichi si chiudono.');
  c.store.leaveParty();
  ok(c.st().game.party === null && held(c.st()) === 0, 'Uscito dal partito: nessun incarico resta assegnato.');
  ok(ids(c.st()) === people, 'Le persone attorno al giocatore restano le stesse.');
  const log = c.st().game.appointmentLog;
  ok([first, second].every(item => log.some(row => row.positionId === item.positionId && row.personId === null && row.replaced === item.name && row.reason === 'cambio-partito')), 'Il registro racconta la chiusura di ogni incarico.');
  ok(!c.st().people.people.find(item => item.id === first.personId).memory.some(item => /Sollevato/.test(item.text)), 'Chi ricopriva l’incarico non risulta rimosso.');
  const capital = c.st().game.resources.politicalCapital, funds = c.st().game.resources.funds;
  assert.throws(() => c.name(0)); const row = c.store.appointmentsView().positions[0];
  assert.throws(() => c.store.appoint(row.id, row.candidates[0].personId), /aderisci a un partito/); checks += 2;
  ok(c.st().game.resources.politicalCapital === capital && c.st().game.resources.funds === funds, 'Il rifiuto non costa nulla.');
  ok(/aderisci a un partito/.test(plain(c.page('incarichi'))) && /indipendente/.test(plain(c.page('politici'))), 'Da indipendente la pagina lo dice, con il motivo.');
  c.sound('Indipendente'); c.week(); c.rich();
  const other = c.run.db.parties.find(item => item.id !== left && isSelectableParty(item) && c.st().world.parties.some(force => force.id === item.id && force.active));
  c.store.joinParty(other.id, c.run.db.parties);
  ok(c.st().game.party && c.st().career.partyId !== left && held(c.st()) === 0, 'Il nuovo partito comincia senza gli incarichi del vecchio.');
  ok(ids(c.st()).length > 0 && c.page('politici').includes(c.st().game.party.label), 'La pagina parla del partito nuovo.');
  ok(!c.store.figuresView().some(item => item.partyId === c.st().career.partyId), 'Il tuo partito non è tra gli «Altri partiti».');
  c.rich(); const again = c.name(0); ok(c.st().game.appointments[again.positionId].personId === again.personId, 'Nel nuovo partito si nomina di nuovo.');
  c.week(); c.sound('Nuovo partito');
  const saved = JSON.parse(c.store.exportSave()); c.store.loadGame(saved);
  ok(held(c.st()) >= 1 && c.st().game.appointmentLog.some(item => item.reason === 'cambio-partito'), 'Salvataggio e ripresa conservano incarichi e registro.');
}
// 2. founding a party while inside another (a secession): the posts of the old one end, the new one names its own
{
  const c = await career('rosa-fondazione'); c.name(1); const people = ids(c.st()), before = c.st().career.partyId;
  c.store.foundParty({ label: 'Movimento della Rosa', abbreviation: 'MDR', identity: { color: '#2b6b4f', orientation: 'Civismo', position: 'centro', positions: { economia: 3, welfare: 3, ambiente: 4, europa: 3 } } });
  ok(c.st().game.party.label === 'Movimento della Rosa' && c.st().career.partyId !== before && held(c.st()) === 0, 'Fondato un nuovo partito: gli incarichi del precedente sono chiusi.');
  ok(ids(c.st()) === people && party0(c.st()).id === c.st().career.partyId, 'Le persone seguono il fondatore.');
  c.rich(); const post = c.name(1); ok(c.st().game.appointments[post.positionId], 'Il nuovo partito nomina i suoi.'); c.week(); c.sound('Partito fondato');
}
// 3. a merger and its dissolution: the same party goes on, with the same people and the same posts
{
  const c = await career('rosa-fusione'); const s = c.st(); s.game.party.affiliation = 'founder'; s.game.party.rank = 5;
  const own = party0(s), near = s.world.parties.find(item => !item.isPlayer && item.active && item.baseline >= Math.max(0.5, own.baseline * 0.3) && item.baseline <= own.baseline * 1.8 + 1 && (s.world.polls.at(-1)?.results ?? []).some(row => row.partyId === item.id));
  s.world.ties[[own.id, near.id].sort().join('|')] = 70; near.axis = own.axis;
  const target = mergeCandidates(s.world).find(item => item.id === near.id) ?? mergeCandidates(s.world)[0];
  ok(target, 'C’è una forza con cui fondersi.');
  const post = c.name(0), people = ids(c.st()); c.store.mergeParty(target.id, {});
  ok(c.st().game.appointments[post.positionId]?.personId === post.personId && ids(c.st()) === people, 'La fusione conserva incarichi e persone.');
  ok(!c.store.figuresView().some(item => item.partyId === target.id), 'Il partito assorbito non è più tra gli «Altri partiti».');
  c.sound('Partito fuso'); c.rich();
  const merger = c.st().game.party.mergers.at(-1);
  for (let i = 0; i < 12 && !(await c.store.dissolveMerger(merger.id, true)).ok; i += 1) c.week();
  const kept = ids(c.st()), post2 = c.st().game.appointments[post.positionId]?.personId; await c.store.dissolveMerger(merger.id);
  ok(c.st().game.appointments[post.positionId]?.personId === post2 && ids(c.st()) === kept, 'Lo scioglimento della fusione conserva incarichi e persone.');
  c.week(); ok(c.store.figuresView().some(item => item.partyId === target.id), 'Il partito tornato autonomo ha di nuovo le sue figure.'); c.sound('Fusione sciolta');
}
// 4. what the preview promises is what happens: naming, replacing, revoking; cost and effects
{
  const c = await career('rosa-effetti'); const party = c.st().game.party; party.affiliation = 'founder'; party.rank = 5; c.rich();
  const row = c.store.appointmentsView().positions[0], person = row.candidates[0], shown = c.store.appointmentPreview(row.id, person.personId), cash = party.org.treasury.balance, capital = c.st().game.resources.politicalCapital;
  c.store.appoint(row.id, person.personId);
  const log = c.st().game.appointmentLog[0];
  ok(c.st().game.party.org.treasury.balance === cash - shown.cost.money && c.st().game.resources.politicalCapital === capital - shown.cost.capital, 'Il costo pagato è quello dell’anteprima.');
  ok(log.effects.length === shown.effects.length && shown.effects.every(effect => log.effects.some(line => line.startsWith(effect.label))), 'Gli effetti applicati sono quelli annunciati.');
  const other = c.store.appointmentsView().positions[0].candidates.find(item => item.personId !== person.personId), replace = c.store.appointmentPreview(row.id, other.personId);
  ok(replace.cost.capital === shown.cost.capital + 1, 'Sostituire costa un punto di capitale politico in più, e l’anteprima lo dice.');
  const bond = c.st().people.people.find(item => item.id === person.personId).bond; c.store.appoint(row.id, other.personId);
  ok(c.st().people.people.find(item => item.id === person.personId).bond < bond, 'Chi viene sostituito se ne ricorda.');
  c.store.appoint(row.id, null); ok(!c.st().game.appointments[row.id] && c.st().game.appointmentLog[0].personId === null, 'La revoca lascia il posto vacante.');
}
// 5. the list: the button says what the move does, and the move does it
{
  const c = await career('rosa-lista'); const party = c.st().game.party; party.affiliation = 'founder'; party.rank = 5; c.rich(); c.store.composeList();
  const [type, list] = Object.entries(c.st().game.party.lists)[0], row = list.entries.find(item => !item.player && item.position > 1), above = list.entries[row.position - 2];
  const says = c.page('liste').match(new RegExp(`data-list-move="${type}\\|${row.personId.replace(/[|]/g, '\\|')}\\|su"[^>]*title="([^"]+)"`))?.[1] ?? '';
  ok(/^Costa 1 di capitale politico\. /.test(says) && (above.player ? says.includes('Scendi tu') : says.includes(above.name)), 'Il pulsante dice costo e chi scende.');
  const capital = c.st().game.resources.politicalCapital, bondOf = id => c.st().people.people.find(item => item.id === id)?.bond, up = bondOf(row.personId), down = bondOf(above.personId);
  const moved = c.store.moveOnList(type, row.personId, 'su');
  ok(moved.entries.find(item => item.personId === row.personId).position === row.position - 1 && c.st().game.resources.politicalCapital === capital - 1, 'Il nome sale di un posto e il costo è quello detto.');
  ok(bondOf(row.personId) === Math.min(100, up + 5) && (above.player || bondOf(above.personId) === Math.max(0, down - 5)), 'Chi sale è grato, chi scende se lo ricorda.');
  const force = says.match(/ a ([^ ]+)\.$/)[1]; ok(plain(c.page('liste')).includes(`Forza dei primi quattro ${force}`), 'La forza della lista è quella annunciata.');
}
console.log(`check-people-membership: PASS (${checks} verifiche)`);
