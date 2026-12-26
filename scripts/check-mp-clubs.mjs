// CLUBS AND TEAM CUPS on the real handler: birth, invitations, roles, secrecy, line-ups, a whole cup of four clubs with a tie played, one won for absence and the final, the ladder of the clubs, an account that is closed.
import { matchConfig } from '../src/data/match-rules.js';
import { createHarness } from './lib/mp-harness.mjs';
import { purgeClubs } from '../worker-mp-clubs.js';
import { sweepRunningMatches } from '../worker-multiplayer.js';
const h = createHarness({ start: '2027-01-10T08:00:00.000Z' }), people = ['a1', 'a2', 'b1', 'b2', 'c1', 'c2', 'd1', 'd2', 'fuori'].map(x => `socio-${x}`); h.addUsers(...people);
let passed = 0; const failures = [], check = (label, ok, extra = '') => { if (ok) passed++; else { failures.push(label); console.log(`FAIL ${label} ${extra}`); } };
const K = '/api/mp/clubs', U = '/api/mp/cups', P = '/api/mp/careers', p = x => `socio-${x}`, club = (x, name, abbr, more = {}) => h.call(p(x), 'POST', K, { name, abbr, color: '#335577', ...more });
const draft = first => ({ firstName: first.replace(/[^a-z]/g, ''), lastName: 'Prova', birthDate: '1980-05-05', gender: 'donna', region: 'Toscana', municipality: 'Siena', municipalityCode: '052032', provinceCode: '052', provinceName: 'Siena', provinceType: 'Provincia', previousProfession: 'Insegnante', partyMode: 'existing', partyId: 'party-registro-p1-2017-41-ir', policyPositions: { economia: 3, welfare: 3, ambiente: 3, europa: 3 }, initialLevel: 'comunale' });
check('senza club la pagina è vuota', (await h.call(p('a1'), 'GET', K)).data.club === null);
const a = await club('a1', 'Club della Torre', 'TOR', { motto: 'Prima la piazza' }); check('il club nasce', a.status === 201 && a.data.club.role === 'capitano' && /-/.test(a.data.club.code), a.text.slice(0, 200));
check('un nome uguale è rifiutato', (await club('b1', 'club  della TORRE', 'CLT')).status === 409); check('un nome vuoto è rifiutato', (await club('b1', '!!', 'CLT')).status === 422);
check('due club per una persona no', (await club('a1', 'Un altro', 'ALT')).status === 409);
check('un club chiuso accetta solo inviti', (await h.call(p('fuori'), 'POST', `${K}/join`, { club: a.data.club.id })).status === 403);
check('si entra con il codice', (await h.call(p('a2'), 'POST', `${K}/join`, { code: a.data.club.code })).data.club.members.length === 2);
await club('b1', 'Circolo del Porto', 'POR'); const inv = await h.call(p('b1'), 'POST', `${K}/invite`, { name: p('b2') }); check('l’invito parte', inv.data?.sent === true, inv.text.slice(0, 200));
const got = await h.call(p('b2'), 'GET', K); check('l’invito arriva', got.data.invites.length === 1); check('l’invito si accetta', (await h.call(p('b2'), 'POST', `${K}/join`, { club: got.data.invites[0].id })).data.club.name === 'Circolo del Porto');
await club('c1', 'Lista Aperta', 'LAP', { open: true }); check('un club aperto è nell’elenco', (await h.call(p('c2'), 'GET', K)).data.open.length === 1); await h.call(p('c2'), 'POST', `${K}/join`, { club: (await h.call(p('c1'), 'GET', K)).data.club.id });
const d = await club('d1', 'Quarto Stato', 'QST'); await h.call(p('d2'), 'POST', `${K}/join`, { code: d.data.club.code });
check('un membro non invita', (await h.call(p('a2'), 'POST', `${K}/invite`, { name: p('fuori') })).status === 403); check('un membro non cambia i ruoli', (await h.call(p('a2'), 'POST', `${K}/member`, { name: p('a1'), act: 'togli' })).status === 403);
await h.call(p('a2'), 'POST', `${K}/say`, { text: 'Ci vediamo in piazza' }); const see = await h.call(p('fuori'), 'GET', `${K}/${a.data.club.id}`); check('chi è fuori non legge messaggi né codice', see.status === 200 && !see.data.club.messages.length && see.data.club.code === null); check('chi è dentro li legge', (await h.call(p('a1'), 'GET', K)).data.club.messages[0]?.text === 'Ci vediamo in piazza');
check('nessun identificativo interno esce', !see.text.includes('u-socio')); check('la nomina a vice', (await h.call(p('a1'), 'POST', `${K}/member`, { name: p('a2'), act: 'vice' })).data.club.members[1].role === 'vice');
// ---- the cup
const cfg = { game: 'partito', weeks: 26, teamSize: 2, start: 'comunale' }; check('una coppa con un’altra modalità o un altro scenario non nasce', (await h.call(p('a1'), 'POST', U, { name: 'Coppa', size: 4, config: { ...cfg, game: 'carriera' }, lineup: [p('a1'), p('a2')] })).status === 422 && (await h.call(p('a1'), 'POST', U, { name: 'Coppa', size: 4, config: { ...cfg, scenario: 'dittatura' }, lineup: [p('a1'), p('a2')] })).status === 422);
check('la formazione deve essere del club', (await h.call(p('a1'), 'POST', U, { name: 'Coppa', size: 4, config: cfg, lineup: [p('a1'), p('b1')] })).status === 422);
const cup = await h.call(p('a1'), 'POST', U, { name: 'Coppa di prova', size: 4, config: cfg, lineup: [p('a1'), p('a2')] }); check('la coppa nasce', cup.status === 201 && cup.data.cup.clubs.length === 1, cup.text.slice(0, 200)); const id = cup.data.cup.id;
// --past: the same cup with the rules of version 1 (a cup already open when the rules changed): its ties are still played to the end
if (process.argv.includes('--past')) h.db.sqlite.prepare('UPDATE mp_club_cups SET config = ? WHERE id = ?').run(JSON.stringify(matchConfig({ ...cfg, game: 'carriera', format: 'async', ranked: true, watch: true }, { past: true }).config), id);
check('un membro semplice non iscrive il club', (await h.call(p('b2'), 'POST', `${U}/${id}/enter`, { lineup: [p('b1'), p('b2')] })).status === 403);
let last; for (const x of ['b', 'c', 'd']) last = await h.call(p(`${x}1`), 'POST', `${U}/${id}/enter`, { lineup: [p(`${x}1`), p(`${x}2`)] });
check('con quattro club la coppa comincia', last.data?.cup?.status === 'in-corso' && last.data.cup.ties.length === 2, last.text.slice(0, 300)); check('nessuno entra due volte', (await h.call(p('b1'), 'POST', `${U}/${id}/enter`, { lineup: [p('b1'), p('b2')] })).status === 409);
const club2 = Object.fromEntries((await Promise.all(['a', 'b', 'c', 'd'].map(async x => [(await h.call(p(`${x}1`), 'GET', K)).data.club.id, x])))), [t1, t2] = last.data.cup.ties;
check('chi non gioca la sfida non entra', (await h.call(p('fuori'), 'POST', `${P}/join`, { room: t1.room, draft: draft('fuori') })).status === 404);
const join = async (x, tie) => h.call(p(x), 'POST', `${P}/join`, { room: tie.room, draft: draft('socio') });
let started; for (const x of [club2[t1.a.id], club2[t1.b.id]]) for (const n of [1, 2]) started = await join(`${x}${n}`, t1);
check('la sfida di coppa comincia', started.data?.room?.status === 'running', started.text.slice(0, 300)); const teamOf = x => started.data.room.seats.find(item => item.name === p(x))?.team;
check('ogni club ha la sua squadra', teamOf(`${club2[t1.a.id]}1`) === 1 && teamOf(`${club2[t1.a.id]}2`) === 1 && teamOf(`${club2[t1.b.id]}1`) === 2);
await join(`${club2[t2.b.id]}1`, t2);   // one player only shows up: the other team loses for absence
const quit = `${club2[t1.b.id]}`; for (const n of [1, 2]) await h.call(p(`${quit}${n}`), 'POST', `${P}/${t1.room}/leave`, {});
await h.advanceHours(73); await sweepRunningMatches(h.env, h.db, h.now().toISOString?.() ?? h.now());
let view = (await h.call(p('a1'), 'GET', `${U}/${id}`)).data.cup; check('chi si ritira perde la sfida', view.ties[0].winner === t1.a.id, JSON.stringify(view.ties[0])); check('chi non si presenta perde a tavolino', view.ties[1].winner === t2.b.id && view.ties[1].why === 'assenza', JSON.stringify(view.ties[1])); check('la finale è pronta', view.round === 2 && view.ties.length === 3 && view.ties[2].label === 'Finale');
await h.advanceHours(73); view = (await h.call(p('a1'), 'GET', `${U}/${id}`)).data.cup; check('una finale che nessuno gioca si decide', view.status === 'conclusa' && Boolean(view.winner) && view.ties[2].why === 'sorteggio', JSON.stringify(view.ties[2]));
// ---- account closed
await purgeClubs(h.db, 'u-socio-a1', '2027-02-01T00:00:00.000Z'); const after = (await h.call(p('a2'), 'GET', K)).data.club; check('se il capitano chiude l’account il club passa al vice', after.role === 'capitano' && after.members.length === 1);
await h.call(p('a2'), 'POST', `${K}/leave`, {}); check('l’ultimo che esce scioglie il club', (await h.call(p('fuori'), 'GET', `${K}/${a.data.club.id}`)).status === 404);
console.log(`check-mp-clubs: ${passed} superati, ${failures.length} falliti`); process.exit(failures.length ? 1 : 0);
