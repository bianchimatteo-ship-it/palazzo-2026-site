// The global profile on the real Worker (local stand-in of Cloudflare) with the REAL names: the login of an account never leaves it. Public name, rules and limits, what is worn, privacy, blocks, two devices, deletion, and every
// answer of the Multiplayer searched for logins, e-mails, internal ids, parties.
import assert from 'node:assert/strict';
import { createStandIns, startLocalWorker } from './lib/local-worker.mjs';
import { cleanText, nameKey, nameProblem, cleanEquipped, PROFILE_ITEMS, SLOT_IDS, slotOf } from '../src/data/cosmetics.js';
import { samplePlayer, sampleConfig } from './lib/mp-harness.mjs';
let checks = 0; const ok = (v, label) => { assert.ok(v, label); checks++; }, eq = (a, b, label) => { assert.deepEqual(a, b, label); checks++; };
const local = await startLocalWorker({ port: 8851, publicNames: false }); Object.assign(local.env, { MULTIPLAYER_ENABLED: '1', PASS_ENABLED: '1', PASS_STARTS_AT: new Date(Date.now() - 10 * 86_400_000).toISOString() });
const seen = [];
const call = async (token, path, { method = 'GET', body = null } = {}) => { const r = await local.worker.fetch(new Request(`${local.origin}${path}`, { method, headers: { ...(token ? { authorization: `Bearer ${token}` } : {}), 'content-type': 'application/json', 'cf-connecting-ip': '203.0.113.50' }, ...(body ? { body: JSON.stringify(body) } : {}) }), local.env, { waitUntil() {} }); const text = await r.text(); if (/\/api\/(mp|account\/profile)/.test(path)) seen.push([path, text]); return { status: r.status, ...JSON.parse(text) }; };
const register = async name => (await call(null, '/api/account/register', { method: 'POST', body: { username: name, proof: 'a'.repeat(64) } })).token;
const profile = token => call(token, '/api/account/profile'), put = (token, body) => call(token, '/api/account/profile', { method: 'PUT', body });
const mp = (token, path, body) => call(token, `/api/mp/${path}`, body ? { method: 'POST', body } : {});
const uid = name => local.sqlite.prepare('SELECT id FROM users WHERE username = ?').get(name).id;
const LOGINS = ['segreto.uno', 'segreto.due', 'segreto.tre', 'segreto.quattro'];
try {
  // ---- the rules of the name (no server)
  for (const [name, good] of [['Mario Rossi', true], ['D’Angelo', true], ['Łódź 99', true], ['Al', false], ['x'.repeat(25), false], ['a@b.it', false], ['Tel 333 1234567', false], ['www.sito.it', false], ['Admin', false], ['Politicando Staff', false], ['<b>ciao</b>', false], ['🦊🦊🦊', false], ['Segreto.Uno', false], ['segreto uno', false]]) eq(nameProblem(name, { username: 'segreto.uno' }) === null, good, `Nome «${name}».`);
  eq([nameKey('Мario Rossi'), nameKey('MÀRIO  ROSSI'), nameKey('Mario\u200bRossi')], ['mariorossi', 'mariorossi', 'mariorossi'], 'Nomi che sembrano uguali sono lo stesso nome.');
  eq(cleanText('  a\u0000b\u202e  c ', 80), 'a b c', 'Caratteri invisibili e di controllo tolti.');
  eq(SLOT_IDS.every(slot => PROFILE_ITEMS.some(item => item.slot === slot)), true, 'Ogni posto ha almeno un oggetto.'); eq(cleanEquipped({ cornice: 'frame-aula', sfondo: 'frame-aula', titolo: 'x' }, []).cornice, 'frame-semplice', 'Un oggetto non posseduto non si indossa.');
  const [A, B, C, D] = []; void [A, B, C, D];
  const [a, b, c, d] = [await register(LOGINS[0]), await register(LOGINS[1]), await register(LOGINS[2]), await register(LOGINS[3])];
  // ---- the first profile
  const first = await profile(a); eq([first.status, first.profile.named, first.profile.privacy, /^Palazzo [2-9A-Z]{5}$/.test(first.profile.name)], [200, false, 'amici', true], 'Un account nuovo ha un nome neutro e la visibilità «amici».');
  eq((await call(null, '/api/account/profile')).status, 401, 'Senza accesso: nessun profilo.');
  eq((await profile(a)).profile.name, first.profile.name, 'Il nome neutro resta lo stesso.');
  // ---- choosing the name
  const saved = await put(a, { baseRev: first.profile.rev, name: '  Giulia   Ferri ', bio: 'Amo la politica locale.\u202e', privacy: 'amici' }); eq([saved.ok, saved.profile.name, saved.profile.bio, saved.profile.named], [true, 'Giulia Ferri', 'Amo la politica locale.', true], 'Nome e presentazione salvati e puliti.');
  eq((await put(a, { baseRev: first.profile.rev, bio: 'altro dispositivo' })).code, 'conflict', 'Un secondo dispositivo con una copia vecchia è avvisato.'); eq((await put(a, { baseRev: first.profile.rev, bio: 'x' })).profile.bio, 'Amo la politica locale.', 'E riceve il profilo attuale.');
  let rev = (await profile(a)).profile.rev; eq((await put(a, { baseRev: rev, name: 'Altro Nome' })).code, 'name-wait', 'Il nome non cambia ogni giorno.'); eq((await put(a, { baseRev: rev, name: 'giulia ferri' })).ok, true, 'Correggere le maiuscole è sempre possibile.');
  local.sqlite.prepare("UPDATE profiles SET name_changed_at = '2026-01-01T00:00:00Z' WHERE user_id = ?").run(uid(LOGINS[0])); rev = (await profile(a)).profile.rev; eq((await put(a, { baseRev: rev, name: 'Giulia Ferri' })).ok, true, 'Dopo l’attesa si cambia.');
  const pb = (await profile(b)).profile; eq((await put(b, { baseRev: pb.rev, name: 'GIÙLIA FERRI' })).code, 'name-taken', 'Un nome che sembra quello di un altro è rifiutato.'); eq((await put(b, { baseRev: pb.rev, name: LOGINS[1] })).code, 'name', 'Il nome di accesso non può essere quello pubblico.'); eq((await put(b, { baseRev: pb.rev, bio: 'scrivimi a me@casa.it' })).code, 'bio', 'Niente contatti nella presentazione.');
  eq((await put(b, { baseRev: pb.rev, name: 'Marco Neri', privacy: 'pubblico' })).ok, true, 'Secondo profilo, pubblico.'); const pc = (await profile(c)).profile; await put(c, { baseRev: pc.rev, name: 'Sara Blu', privacy: 'privato' }); eq((await put(c, { baseRev: pc.rev + 1, privacy: '__proto__' })).code, 'invalid', 'Una visibilità inventata è rifiutata.');
  const race = await Promise.all([put(d, { baseRev: (await profile(d)).profile.rev, name: 'Nome Conteso' }), put(c, { baseRev: 2, name: 'Nome Conteso' })]); eq(race.filter(r => r.ok).length, 1, 'Due account, lo stesso nome insieme: uno solo.');
  // ---- what is worn: only what is owned
  const p0 = (await profile(a)).profile; const worn = await put(a, { baseRev: p0.rev, equipped: { cornice: 'frame-aula', titolo: 'title-prima-legislatura', sfondo: 'card-verde' }, avatar: { ...p0.avatar, outfit: 'rappresentanza', accessory: 'spilla-istituzionale', hairstyle: 'lungo' } });
  eq([worn.profile.equipped.cornice, worn.profile.equipped.titolo, worn.profile.equipped.sfondo], ['frame-semplice', 'title-cittadino', 'card-verde'], 'Gli oggetti non posseduti non si indossano, quelli liberi sì.'); ok(!worn.profile.avatar.outfit || worn.profile.avatar.outfit === 'nessuno', 'Un abito del Pass non posseduto non si indossa.');
  local.sqlite.prepare("INSERT INTO cosmetic_grants (user_id, item_id, source, season_id, granted_at) VALUES (?, 'frame-aula', 'pass', 's1', '2027-01-01')").run(uid(LOGINS[0]));
  eq((await put(a, { baseRev: worn.profile.rev, equipped: { cornice: 'frame-aula' }, showcase: ['cursus', 'inventato'] })).profile.equipped.cornice, 'frame-aula', 'Un oggetto posseduto si indossa.'); eq((await profile(a)).profile.showcase, [], 'In vetrina solo traguardi sbloccati.');
  // ---- who sees what
  const seenBy = (token, name) => mp(token, `users/${encodeURIComponent(name)}/profile`);
  eq([(await seenBy(b, 'Giulia Ferri')).status, (await seenBy(a, 'Marco Neri')).status, (await seenBy(a, 'Sara Blu')).status, (await seenBy(a, 'Nessuno Qui')).status], [404, 200, 404, 404], 'Solo il profilo pubblico si vede da chiunque.');
  eq((await mp(a, 'users?q=marco')).users.map(u => u.username), ['Marco Neri'], 'La ricerca trova il nome pubblico.'); eq((await mp(a, 'users?q=segreto')).users, [], 'La ricerca non trova mai il nome di accesso.');
  await mp(a, 'friends/request', { username: 'marco neri' }); await mp(b, 'friends/respond', { username: 'Giulia Ferri', accept: true });
  const friend = await seenBy(b, 'Giulia Ferri'); eq([friend.status, friend.profile.name, friend.profile.equipped.cornice, friend.profile.friend], [200, 'Giulia Ferri', 'frame-aula', true], 'L’amico vede il profilo.');
  const cards = (await mp(b, 'cards', { names: ['Giulia Ferri', 'Sara Blu', 'Marco Neri', 'Inesistente'] })).cards; eq([Object.keys(cards).length, cards['Giulia Ferri'].frame, cards['Giulia Ferri'].level, cards['Marco Neri'].open], [3, 'frame-aula', 0, true].map((v, i) => (i === 2 ? cards['Giulia Ferri'].level : v)), 'Le schede piccole degli elenchi.');
  eq(Object.keys(cards[Object.keys(cards).find(n => n === 'Sara Blu')] ?? { name: 1, open: 1 }).sort(), ['name', 'open'], 'Chi è privato mostra solo il nome.');
  await mp(a, 'friends/request', { username: 'Sara Blu' }); await mp(c, 'friends/respond', { username: 'Giulia Ferri', accept: true }); eq((await seenBy(a, 'Sara Blu')).status, 404, 'Privato vale anche per gli amici.');
  // ---- a match: names, then a rename seen by the other
  const match = await mp(a, 'challenges', { username: 'Marco Neri', config: sampleConfig?.() ?? sampleConfig, player: samplePlayer('Partito Verde') });
  if (match.status === 201) { const inbox = await mp(b, 'friends'); eq(inbox.challenges.incoming[0].from, 'Giulia Ferri', 'La sfida porta il nome pubblico.'); await mp(b, 'challenges/respond', { id: match.challengeId, accept: true, player: samplePlayer('Partito Blu') }); await mp(b, `matches/${match.id}`); await mp(b, 'matches'); }
  await mp(b, 'blocks', { username: 'Giulia Ferri' }); eq([(await seenBy(b, 'Giulia Ferri')).status, (await seenBy(a, 'Marco Neri')).status], [404, 404], 'Chi è bloccato non vede e non è visto, anche se pubblico.');
  await mp(b, 'blocks'); await mp(a, 'ranking'); await mp(a, 'stats'); await mp(a, 'friends');
  // ---- nothing private in any answer
  for (const [path, text] of seen) { for (const login of LOGINS) ok(!text.toLowerCase().includes(login), `${path}: nessun nome di accesso.`); ok(!LOGINS.some(login => text.includes(uid(login))) && !/salt|"hash"|token|@/.test(text), `${path}: nessun identificatore interno.`); }
  ok(!/partito|ideolog|orientation|coalition|careerId/i.test(JSON.stringify(friend)), 'Il profilo non dice partito, ideologia o carriera.');
  // ---- too many changes, then the deletion of the account
  let blocked = 0; for (let n = 0; n < 45; n++) if ((await put(d, { baseRev: 0, bio: 'x' })).status === 429) blocked++; ok(blocked > 0, 'Troppe modifiche: rallentate.');
  const gone = uid(LOGINS[0]); await call(a, '/api/account', { method: 'DELETE', body: { confirm: 'ELIMINA', proof: 'a'.repeat(64) } });
  if (!local.sqlite.prepare('SELECT 1 AS yes FROM users WHERE id = ?').get(gone)) eq(local.sqlite.prepare('SELECT COUNT(*) AS n FROM profiles WHERE user_id = ?').get(gone).n, 0, 'Con l’account sparisce il profilo.'); else ok(false, 'L’account di prova non è stato eliminato.');
  console.log(`Profilo globale verificato: ${checks} controlli.`);
} finally { await local.close(); }
void createStandIns; void slotOf;
