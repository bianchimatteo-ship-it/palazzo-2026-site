// Multiplayer, partiti e movimenti dal catalogo reale (P3-MP-4): l'ID scelto arriva al server, che lo valida e ricostruisce l'identità dalla sua copia; nessun vantaggio dal partito scelto;
// la scelta sopravvive al salvataggio della partita (setup in JSON) e al recupero; due partiti della stessa partita si distinguono senza confonderli con il campo dei partiti affermati.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { DUEL_PARTY_CATALOG, DUEL_PARTY_SOURCE } from '../duel/party-catalog.generated.js';
import { DUEL_BASELINE } from '../duel/baseline.generated.js';
import { createDuel, normalizeConfig, normalizePlayer, partiesClash, partyClash } from '../duel/duel-engine.js';
import { ESTABLISHED, catalogIdentity, isCatalogParty } from '../src/data/mp-party-identity.js';
let checks = 0; const ok = (cond, msg) => { assert.ok(cond, msg); checks++; };
execFileSync(process.execPath, [new URL('./build-duel-party-catalog.mjs', import.meta.url).pathname, '--check'], { stdio: 'pipe' }); checks++;
// the archive and the frozen copy: every chosen record, the same identity in the page and in the server
const read = async name => JSON.parse(await readFile(new URL(`../src/data/real/${name}`, import.meta.url), 'utf8'));
const archive = [...await read('parties.json'), ...await read('political-movements.json')].filter(isCatalogParty);
ok(DUEL_PARTY_CATALOG.length === archive.length && archive.length >= 79, `Catalogo completo: ${DUEL_PARTY_CATALOG.length} voci (76 partiti e movimenti attesi almeno, 79 nell’archivio).`);
ok(DUEL_PARTY_CATALOG.filter(item => item.kind === 'movimento').length === 6, 'Sei movimenti politici nel catalogo.');
for (const item of archive) ok(JSON.stringify(catalogIdentity(item)) === JSON.stringify(DUEL_PARTY_CATALOG.find(entry => entry.id === item.id)), `${item.id}: stessa identità nella pagina e nel server.`);
ok(JSON.stringify(ESTABLISHED.map(([id, abbr, name, color]) => ({ id, abbr, name, color }))) === JSON.stringify(DUEL_BASELINE.parties.map(({ id, abbr, name, color }) => ({ id, abbr, name, color }))), 'I partiti affermati della pagina coincidono con il campo del server.');
// the server: every record accepted by id, identity rebuilt from its copy (a tampered name is ignored), source and snapshot kept, no clash with the field unless it IS that party
const base = { leader: { firstName: 'Ada', lastName: 'Neri', gender: 'donna' }, profile: 'organizzatore', priorities: ['sanita', 'lavoro', 'scuola'], lean: 0.9 };
for (const entry of DUEL_PARTY_CATALOG) {
  const r = normalizePlayer({ ...base, party: { catalogId: entry.id, name: 'Nome manomesso', abbr: 'ZZZ', color: '#000000' } });
  ok(r.ok, `${entry.id}: accettato (${r.errors.join(' ')})`);
  const party = r.player.party;
  ok(party.catalogId === entry.id && party.source === DUEL_PARTY_SOURCE && party.snapshot?.name === entry.name && party.snapshot.kind === entry.kind, `${entry.id}: ID stabile, fonte e istantanea conservati.`);
  const baseline = DUEL_BASELINE.parties.find(item => item.id === entry.baselineId);
  ok(party.name === (baseline?.name ?? entry.name) && party.abbr === (baseline?.abbr ?? entry.abbr) && party.color === (baseline?.color ?? entry.color), `${entry.id}: nome, sigla e colore dalla copia del server, non dal client.`);
  ok(r.player.lean === (baseline?.lean ?? entry.lean), `${entry.id}: orientamento dal registro, non dal client.`);
  ok(baseline ? party.baselineId === baseline.id : !partyClash(party.name, party.abbr), `${entry.id}: ${baseline ? 'è il partito affermato e gioca come tale' : 'non si confonde con i partiti affermati'}.`);
}
ok(!normalizePlayer({ ...base, party: { catalogId: 'party-inventato', name: 'Partito Inventato', abbr: 'PI', color: '#123456' } }).ok, 'Un ID che non è nel registro è rifiutato.');
ok(normalizePlayer({ ...base, party: { catalogId: 42, name: 'Partito Mio', abbr: 'PM', color: '#123456' } }).player.party.catalogId === undefined, 'Un ID non testuale è ignorato: resta un partito personale.');
ok(!normalizePlayer({ ...base, party: { name: 'Partito Democratico', abbr: 'PDX', color: '#123456' } }).ok, 'Un nome scritto a mano non passa per un partito del registro.');
// parity: the same numbers for a real party and a party of one's own
const cfg = normalizeConfig({ scenario: 'regionale', objective: 'primo-partito', mode: 'deadline', weeks: 12, turnHours: 24 }).config;
const custom = normalizePlayer({ ...base, party: { name: 'Lista Civica Prova', abbr: 'LCP', color: '#336699' } }).player;
const sample = DUEL_PARTY_CATALOG.filter((item, index) => index % 7 === 0 || item.baselineId);
for (const entry of sample) {
  const real = normalizePlayer({ ...base, party: { catalogId: entry.id } }).player;
  const world = createDuel({ seed: `cat-${entry.id}`, config: cfg, players: { A: real, B: custom } });
  const [a, b] = [world.parties.A, world.parties.B];
  ok(JSON.stringify(a.stats) === JSON.stringify(b.stats) && JSON.stringify(a.res) === JSON.stringify(b.res) && JSON.stringify(a.org) === JSON.stringify(b.org), `${entry.id}: stessi valori di partenza di un partito personale.`);
  ok(a.catalogId === entry.id && b.catalogId === null, `${entry.id}: l’ID resta nel partito della partita.`);
  if (entry.baselineId) ok(!world.ai.some(item => item.id === entry.baselineId), `${entry.id}: il partito affermato lascia il campo degli altri.`);
  // recovery: the setup is stored as JSON and the match rebuilt from it
  const stored = JSON.parse(JSON.stringify(real));
  const again = normalizePlayer(stored).player;
  ok(JSON.stringify(again) === JSON.stringify(real), `${entry.id}: il setup salvato si rilegge identico.`);
  ok(JSON.stringify(createDuel({ seed: `cat-${entry.id}`, config: cfg, players: { A: again, B: custom } })) === JSON.stringify(world), `${entry.id}: la partita ricostruita dal salvataggio è la stessa.`);
}
// two parties of the same match
const pd = normalizePlayer({ ...base, party: { catalogId: DUEL_PARTY_CATALOG.find(item => item.baselineId === 'ai-pd').id } }).player.party;
const fn = normalizePlayer({ ...base, party: { catalogId: 'movement-forza-nuova' } }).player.party;
ok(!partiesClash(pd, custom.party), 'Un partito affermato scelto da un giocatore non è in conflitto con un avversario diverso (prima il controllo lo confrontava con il campo e rifiutava sempre).');
ok(partiesClash(pd, { ...pd }), 'Due giocatori con lo stesso partito del registro si distinguono: rifiutato.');
ok(partiesClash(custom.party, { name: 'lista civica prova', abbr: 'XX' }) && partiesClash(custom.party, { name: 'Altro', abbr: 'lcp' }), 'Stesso nome o stessa sigla dell’avversario: rifiutato.');
ok(!partiesClash(fn, normalizePlayer({ ...base, party: { catalogId: 'party-futuro-nazionale' } }).player.party), 'Forza Nuova e Futuro Nazionale restano distinguibili (sigle diverse).');
// the logo of a party of one's own (the career's shapes and symbols): kept when valid, dropped when unknown, never on a party of the register, no effect on the numbers
const logo = { shape: 'scudo', symbol: 'onda', secondary: '#ffffff' };
const withLogo = normalizePlayer({ ...base, party: { name: 'Patto Nuovo', abbr: 'PN', color: '#223344', logo } }).player;
ok(JSON.stringify(withLogo.party.logo) === JSON.stringify(logo), 'Il logo costruito con forme e simboli della carriera arriva al server.');
ok(!normalizePlayer({ ...base, party: { name: 'Patto Nuovo', abbr: 'PN', color: '#223344', logo: { shape: 'stella-finta', symbol: 'onda' } } }).player.party.logo, 'Una forma che la carriera non conosce è scartata.');
ok(normalizePlayer({ ...base, party: { name: 'Patto Nuovo', abbr: 'PN', color: '#223344', logo: { ...logo, secondary: '#123123' } } }).player.party.logo.secondary === '#f2c14e', 'Un secondo colore fuori tavolozza torna al colore di base.');
ok(!normalizePlayer({ ...base, party: { catalogId: 'movement-forza-nuova', logo } }).player.party.logo, 'Un partito del registro non riceve un logo inventato.');
{
  const plain = normalizePlayer({ ...base, party: { name: 'Patto Nuovo', abbr: 'PN', color: '#223344' } }).player;
  const [a, b] = [createDuel({ seed: 'logo', config: cfg, players: { A: withLogo, B: custom } }), createDuel({ seed: 'logo', config: cfg, players: { A: plain, B: custom } })];
  ok(a.parties.A.logo?.shape === 'scudo' && JSON.stringify({ ...a.parties.A, logo: null }) === JSON.stringify(b.parties.A), 'Il logo resta nella partita e non cambia nessun numero.');
}
// the page sends the stable id; editing the name by hand turns the choice into a party of one's own
const [parties, wizard] = await Promise.all(['mp-parties.js', 'mp-wizard.js'].map(name => readFile(new URL(`../src/ui/${name}`, import.meta.url), 'utf8')));
ok(/catalogIdentity/.test(parties) && /catalogId: chosen\.record\.id/.test(wizard), 'Il percorso guidato usa la stessa identità e invia l’ID del registro.');
ok(!/scenario:|place:|territory|municipality/i.test(wizard.slice(wizard.indexOf('export function configOf'))), 'Il percorso guidato non invia né scenario né Comune.');
for (const file of ['../worker-multiplayer.js', '../worker-mp-social.js']) ok(!/partyClash\(/.test(await readFile(new URL(file, import.meta.url), 'utf8')), `${file.slice(3)}: gli ingressi confrontano solo i due partiti (partiesClash).`);
console.log(`check-mp-party-catalog: PASS (${DUEL_PARTY_CATALOG.length} voci, ${checks} verifiche)`);
