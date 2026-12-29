// The private chat between friends, on the server: who may read and write, order and pages, one id = one message, limits, what is refused, mute, block, report with the words of the message, reactions of the
// Pass, retention, erasure of the account, generic notices with quiet hours. The real Worker modules on a D1 stand-in.
import { createHarness } from './lib/mp-harness.mjs';
import { readFileSync } from 'node:fs';
import { CHESTS_SCHEMA } from '../worker-chests.js';
import { CHAT_SCHEMA, messageProblem, reportsForStaff, sweepChat } from '../worker-mp-chat.js';
import { purgeMultiplayerUser } from '../worker-mp-social.js';
import { deliverPending, ensurePushSchema, handlePush, PUSH_QUIET_SCHEMA, quietUntil } from '../worker-push.js';

let passed = 0; const failed = [];
const ok = (cond, label, extra = '') => { if (cond) { passed++; console.log(`  ok  ${label}`); } else { failed.push(label); console.log(`FAIL  ${label} ${extra}`); } };
try {
  const h = createHarness(), { db, call } = h;
  h.addUsers('ada', 'bea', 'cleo', 'dino');
  let n = 0; const id = () => `msg-${String(++n).padStart(8, '0')}`;
  const send = (from, to, extra) => call(from, 'POST', '/api/mp/chat/messages', { with: to, id: id(), ...extra });
  const read = (who, to, q = '') => call(who, 'GET', `/api/mp/chat/messages?with=${encodeURIComponent(to)}${q}`);
  const befriend = async (a, b) => { await call(a, 'POST', '/api/mp/friends/request', { username: b }); await call(b, 'POST', '/api/mp/friends/respond', { username: a, accept: true }); };
  const unread = async who => (await call(who, 'GET', '/api/mp/hub')).data.counters.chatUnread;

  console.log('Chi può scrivere');
  ok((await call(null, 'GET', '/api/mp/chat')).status === 401, 'senza account: 401');
  const stranger = await send('ada', 'bea', { text: 'Ciao' }), nobody = await send('ada', 'Nessuno', { text: 'Ciao' });
  ok(stranger.status === 403 && stranger.data.code === 'not-friends', 'tra sconosciuti non si scrive');
  ok(nobody.status === 403 && nobody.data.error === stranger.data.error, 'un nome che non esiste ha la stessa risposta di un estraneo');
  await call('ada', 'POST', '/api/mp/friends/request', { username: 'bea' });
  ok((await send('ada', 'bea', { text: 'Ciao' })).status === 403, 'una richiesta non ancora accettata non basta');
  await befriend('ada', 'bea'); await befriend('bea', 'cleo');
  const one = await send('ada', 'bea', { text: '  Ciao   Bea,\nci sei?  ' });
  ok(one.status === 201 && one.data.message.text === 'Ciao Bea, ci sei?' && one.data.message.mine === true && one.data.message.at === h.now(), 'tra amici il messaggio parte, con l’ora del server');
  ok((await read('cleo', 'ada')).status === 403 && (await read('dino', 'bea')).status === 403, 'una terza persona non legge');
  ok(!/u-ada|u-bea/.test(JSON.stringify([one.data, (await read('bea', 'ada')).data, (await call('bea', 'GET', '/api/mp/chat')).data])), 'nessun identificativo interno nelle risposte');

  console.log('Ordine, pagine, doppio invio');
  const same = { with: 'bea', id: 'doppio-0001', text: 'Una volta sola' };
  const [x, y] = await Promise.all([call('ada', 'POST', '/api/mp/chat/messages', same), call('ada', 'POST', '/api/mp/chat/messages', same)]);
  ok(x.data.message.seq === y.data.message.seq && Number(db.sqlite.prepare("SELECT COUNT(*) AS n FROM mp_chat WHERE client_id = 'doppio-0001'").get().n) === 1, 'lo stesso messaggio inviato due volte è uno');
  ok((await call('bea', 'POST', '/api/mp/chat/messages', { with: 'cleo', id: 'doppio-0001', text: 'Mio' })).status === 201, 'l’identificativo di un altro mittente non si scontra');
  for (let i = 0; i < 70; i++) { if (i % 10 === 0) h.advanceSeconds(60); await send(i % 2 ? 'ada' : 'bea', i % 2 ? 'bea' : 'ada', { text: `Messaggio ${i}` }); }
  const last = await read('ada', 'bea'), prev = await read('ada', 'bea', `&before=${last.data.messages[0].seq}`), oldest = await read('ada', 'bea', `&before=${prev.data.messages[0].seq}`);
  const all = [...oldest.data.messages, ...prev.data.messages, ...last.data.messages].map(m => m.seq);
  ok(last.data.messages.length === 30 && last.data.more && prev.data.messages.length === 30 && oldest.data.messages.length === 12 && !oldest.data.more, 'pagine da 30 fino al primo messaggio');
  ok(new Set(all).size === 72 && all.every((v, i) => !i || v > all[i - 1]), 'nessun messaggio perso, doppio o fuori ordine');
  const after = last.data.messages.at(-1).seq; await send('bea', 'ada', { text: 'Nuovo' });
  const news = await read('ada', 'bea', `&after=${after}`);
  ok(news.data.messages.length === 1 && news.data.messages[0].text === 'Nuovo', 'con «after» arrivano solo i nuovi');

  console.log('Letto e non letto');
  ok(await unread('ada') === 1 && (await call('ada', 'GET', '/api/mp/chat')).data.conversations.find(c => c.with === 'bea').unread > 0, 'i messaggi nuovi contano');
  await call('ada', 'POST', '/api/mp/chat/read', { with: 'bea', seq: news.data.messages[0].seq });
  ok(await unread('ada') === 0, 'dopo la lettura il contatore è a zero');
  await call('ada', 'POST', '/api/mp/chat/read', { with: 'bea', seq: 1 });
  ok(await unread('ada') === 0, 'il segno di lettura non torna indietro');
  await call('ada', 'POST', '/api/mp/chat/read', { with: 'bea', seq: 999999 }); h.advanceSeconds(60); await send('bea', 'ada', { text: 'Dopo' });
  ok(await unread('ada') === 1, 'un numero inventato non nasconde i messaggi futuri');
  await call('ada', 'POST', '/api/mp/chat/mute', { with: 'bea', muted: true });
  ok(await unread('ada') === 0 && (await read('ada', 'bea')).data.muted === true, 'una chat silenziata non conta e si legge ancora');
  await call('ada', 'POST', '/api/mp/chat/mute', { with: 'bea', muted: false });

  console.log('Che cosa non passa');
  const refused = ['', '   ', 'x'.repeat(301), 'guarda https://sito.it', 'vai su www.sito', 'scrivi a me@posta.it', 'il mio sito prova.com', 'chiama 333 123 4567 8', 'sei un fr0cio', 'ti ammazzo'];
  for (const text of refused) ok((await send('ada', 'bea', { text })).status === 422, `rifiutato: ${JSON.stringify(text.slice(0, 26))}`);
  for (const text of ['Ho 10.000.000 di euro nel partito', 'x'.repeat(300), 'Votiamo il 25.05.2027 alle 10', 'La troika decide', 'Che stagione, Negroni!', 'Sei al 32,5%: bravo']) ok(messageProblem(text) === null, `ammesso: ${JSON.stringify(text.slice(0, 26))}`, String(messageProblem(text)));
  h.advanceSeconds(120); let blockedAt = 0; for (let i = 0; i < 14 && !blockedAt; i++) if ((await send('ada', 'bea', { text: `Raffica ${i}` })).status === 429) blockedAt = i;
  ok(blockedAt === 12, 'dopo dodici messaggi in un minuto si aspetta', String(blockedAt));

  console.log('Reazioni');
  h.advanceSeconds(120);
  ok((await send('ada', 'bea', { reaction: 'applauso' })).data.message.reaction === 'applauso', 'le quattro di sempre sono di tutti');
  const locked = await send('ada', 'bea', { reaction: 'react-ovazione' });
  ok(locked.status === 403 && locked.data.code === 'locked', 'una reazione del Pass non sbloccata è rifiutata dal server');
  db.sqlite.prepare("INSERT INTO cosmetic_grants VALUES ('u-ada', 'react-ovazione', 'pass:S1', 'S1', ?)").run(h.now());
  ok((await send('ada', 'bea', { reaction: 'react-ovazione' })).status === 201, 'con il diritto passa');
  h.advanceHours(24 * 90); ok((await send('ada', 'bea', { reaction: 'react-ovazione' })).status === 201, 'resta anche a stagione finita');
  ok((await send('bea', 'ada', { reaction: 'react-ovazione' })).status === 403, 'chi la riceve non la possiede');
  // the pack of the shop: one right for the fifteen, asked at every sending; a refund or a revoke switches them all off
  { const pack = await send('ada', 'bea', { reaction: 'react-trionfo' }); ok(pack.status === 403 && pack.data.code === 'locked' && /Pacchetto Reazioni/.test(pack.data.error), 'senza il pacchetto il server rifiuta', JSON.stringify(pack.data));
    const right = active => db.sqlite.prepare("INSERT INTO entitlements (user_id, entitlement, active, source_token_hash, expires_at, state, updated_at) VALUES ('u-ada', 'reactions_pack', ?, 'x', NULL, 'PURCHASED', ?) ON CONFLICT(user_id, entitlement) DO UPDATE SET active = excluded.active").run(active, h.now());
    right(1); ok((await send('ada', 'bea', { reaction: 'react-trionfo' })).status === 201, 'con il pacchetto passa'); ok((await call('ada', 'GET', '/api/mp/chat')).data.reactions.length === 20, 'e la pagina le mostra tutte e quindici, con le altre possedute'); right(0); ok((await send('ada', 'bea', { reaction: 'react-trionfo' })).status === 403, 'dopo un rimborso non più'); ok((await read('ada', 'bea')).data.messages.some(m => m.reaction === 'react-trionfo'), 'quella già mandata resta nella conversazione'); }
  ok((await send('ada', 'bea', { reaction: '../x' })).status === 422, 'una reazione inventata è rifiutata');

  console.log('Segnalare, bloccare, cancellare');
  h.advanceSeconds(120); const bad = await send('bea', 'ada', { text: 'Parole da segnalare' }), mine = await send('ada', 'bea', { text: 'Parole mie' });
  const rep = await call('ada', 'POST', '/api/mp/reports', { username: 'bea', reason: 'minacce', message: bad.data.message.seq, note: 'Nota' });
  ok(rep.status === 201 && rep.data.withMessage && rep.data.blocked === false && (await read('ada', 'bea')).status === 200, 'segnalare un messaggio non blocca nessuno');
  ok((await call('ada', 'POST', '/api/mp/reports', { username: 'bea', reason: 'spam', message: mine.data.message.seq })).data.withMessage === false, 'non si può far passare per suo un messaggio proprio');
  ok((await call('cleo', 'POST', '/api/mp/reports', { username: 'bea', reason: 'spam', message: bad.data.message.seq })).data.withMessage === false, 'chi non era nella chat non può allegarne i messaggi');
  const staff = await reportsForStaff(db), entry = staff.reports.find(r => r.message);
  ok(staff.total === 3 && entry.about === 'bea' && entry.from === 'ada' && entry.message.text === 'Parole da segnalare' && !/u-(ada|bea)/.test(JSON.stringify(staff)), 'chi gestisce il servizio legge nomi pubblici, motivo e messaggio');
  await call('bea', 'POST', '/api/mp/chat/clear', { with: 'ada' });
  ok((await read('bea', 'ada')).data.messages.length === 0 && (await read('ada', 'bea')).data.messages.length > 0, 'svuotare la chat vale solo per chi lo chiede');
  await call('ada', 'POST', '/api/mp/chat/clear', { with: 'bea' });
  ok(Number(db.sqlite.prepare("SELECT COUNT(*) AS n FROM mp_chat WHERE pair = 'u-ada|u-bea'").get().n) === 0, 'svuotata da entrambi, non resta sul server');
  await send('ada', 'bea', { text: 'Ancora' }); await call('ada', 'POST', '/api/mp/reports', { username: 'bea', reason: 'abuso', block: true });
  ok((await send('bea', 'ada', { text: 'Ehi' })).status === 403 && (await read('ada', 'bea')).status === 403 && await unread('ada') === 0, 'il blocco chiude la chat nei due versi');
  ok(!db.sqlite.prepare("SELECT 1 FROM mp_friends WHERE user_a = 'u-ada' AND user_b = 'u-bea'").get(), 'il blocco dalla segnalazione toglie anche l’amicizia');
  db.sqlite.prepare("UPDATE profiles SET display_name = 'Bea Rossi', name_norm = 'bearossi' WHERE user_id = 'u-bea'").run();
  ok((await call('ada', 'DELETE', `/api/mp/blocks/${encodeURIComponent('Bea Rossi')}`)).data?.state === 'unblocked', 'si sblocca anche un nome con uno spazio');

  console.log('Conservazione e account eliminato');
  h.advanceHours(24 * 31); await sweepChat(db, h.now());
  ok(Number(db.sqlite.prepare("SELECT COUNT(*) AS n FROM mp_chat WHERE pair = 'u-ada|u-bea'").get().n) === 0, 'finita l’amicizia, dopo 30 giorni i messaggi si cancellano');
  const kept = () => Number(db.sqlite.prepare("SELECT COUNT(*) AS n FROM mp_chat WHERE pair = 'u-bea|u-cleo'").get().n);
  ok(kept() === 1, 'quelli tra amici restano'); h.advanceHours(24 * 180); await sweepChat(db, h.now()); ok(kept() === 0, 'dopo 180 giorni si cancellano tutti');
  await send('cleo', 'Bea Rossi', { text: 'Prima di andare' }); await purgeMultiplayerUser(db, 'u-bea', h.now());
  ok(['mp_chat', 'mp_chat_state', 'mp_report_evidence', 'mp_reports'].every(t => !/u-bea/.test(JSON.stringify(db.sqlite.prepare(`SELECT * FROM ${t}`).all()))) && !db.sqlite.prepare('SELECT 1 FROM mp_report_evidence').get(), 'con l’account spariscono messaggi, segni di lettura e copie nelle segnalazioni');

  const statements = file => readFileSync(`migrations/${file}.sql`, 'utf8').split('\n').filter(l => l && !l.startsWith('--')).map(l => l.replace(/;$/, '')), sql = statements('0023_chests_chat'), later = statements('0036_chest_quotes');
  ok(JSON.stringify([...sql].sort()) === JSON.stringify([...CHESTS_SCHEMA, ...CHAT_SCHEMA, ...PUSH_QUIET_SCHEMA].filter(x => !later.includes(x)).sort()), 'migrations/0023 contiene le stesse istruzioni del codice'); for (const line of [...sql, ...sql]) db.exec(line); ok(true, 'applicata due volte non cambia nulla');

  console.log('Avvisi sul telefono');
  h.env.PUSH_ENABLED = '1'; h.addUsers('eva', 'fabio'); await befriend('eva', 'fabio'); await ensurePushSchema(db);
  const json = (r, b, status = 200) => new Response(JSON.stringify(b), { status });
  const push = async (who, method, path, body) => { const url = new URL(`https://test.local${path}`); const res = await handlePush(new Request(url, { method, headers: { authorization: `Bearer ${who}` }, body: body ? JSON.stringify(body) : undefined }), h.env, url, { json, accountOf: async (_d, r) => { const t = r.headers.get('authorization').slice(7); return { id: `u-${t}`, username: t }; }, ensureSchema: async () => {}, clock: () => new Date(h.now()) }); return { status: res.status, data: await res.json() }; };
  const queued = () => db.sqlite.prepare("SELECT payload, dedupe_key, status, next_at, last_error FROM push_outbox WHERE category = 'chat'").all();
  await push('fabio', 'POST', '/api/push/register', { platform: 'android', token: 'token-di-prova-abcdefghijklmnop-0123456789', deviceId: 'dev-prova-1', locale: 'it' });
  await push('fabio', 'PUT', '/api/push/prefs', { enabled: true });
  ok((await push('fabio', 'GET', '/api/push/prefs')).data.categories.chat === false, 'gli avvisi della chat sono spenti finché non li accendi');
  await send('eva', 'fabio', { text: 'Segreto uno' }); ok(queued().length === 0, 'spenti: nessun avviso');
  await push('fabio', 'PUT', '/api/push/prefs', { categories: { chat: true } });
  await send('eva', 'fabio', { text: 'Segreto due' }); await send('eva', 'fabio', { text: 'Segreto tre' });
  ok(queued().length === 1, 'accesi: un avviso solo, non uno per messaggio');
  ok(!/Segreto|eva/i.test(queued()[0].payload), 'l’avviso non contiene testo né nome');
  ok((await push('fabio', 'PUT', '/api/push/prefs', { quiet: { from: 22, to: 22, zone: 'Europe/Rome' } })).status === 422 && (await push('fabio', 'PUT', '/api/push/prefs', { quiet: { from: 22, to: 8, zone: 'Marte/Base' } })).status === 422, 'ore di silenzio non valide: rifiutate');
  const q = { from_hour: 22, to_hour: 8, zone: 'Europe/Rome' };
  ok(quietUntil(q, '2027-01-10T22:30:00.000Z') === '2027-01-11T07:00:00.000Z' && quietUntil(q, '2027-01-10T12:00:00.000Z') === null && quietUntil(q, '2027-07-10T05:30:00.000Z') === '2027-07-10T06:00:00.000Z', 'le ore di silenzio seguono il fuso e l’ora legale');
  const hour = Number(new Date(h.now()).getUTCHours()); await push('fabio', 'PUT', '/api/push/prefs', { quiet: { from: hour, to: (hour + 2) % 24, zone: 'UTC' } });
  await deliverPending(h.env, db, { clock: () => new Date(h.now()), fetchImpl: async () => { throw new Error('non deve partire'); } });
  ok(queued()[0].status === 'pending' && queued()[0].last_error === 'quiet-hours' && queued()[0].next_at > h.now(), 'nelle ore di silenzio l’avviso aspetta');
  await push('fabio', 'PUT', '/api/push/prefs', { quiet: null });
  const seen = (await read('fabio', 'eva')).data.messages.at(-1).seq; await call('fabio', 'POST', '/api/mp/chat/read', { with: 'eva', seq: seen }); h.advanceHours(3);
  await deliverPending(h.env, db, { clock: () => new Date(h.now()) }); ok(queued()[0].status === 'skipped' && queued()[0].last_error === 'already-read', 'se hai già letto, l’avviso non parte');
  await call('fabio', 'POST', '/api/mp/chat/mute', { with: 'eva', muted: true }); await send('eva', 'fabio', { text: 'Quattro' }); ok(queued().length === 1, 'una chat silenziata non avvisa');
} catch (error) { failed.push(error.message); console.error(error.stack); }
console.log(`\nmp chat: ${passed} checks passed, ${failed.length} failed`);
process.exit(failed.length ? 1 : 0);
