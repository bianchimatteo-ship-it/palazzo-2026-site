// The Reward Center («Deposito premi») on the real Worker (local stand-in of Cloudflare: the same worker.js, an SQLite for D1) and on the real service of the page: every prize becomes a voucher once, a voucher goes once to one
// career the Worker knows, and nothing is lost or doubled by a retry, a lost answer, two devices, an old save, a deleted career, a refund. Also the achievements proved by the saves and the migration of a database of before.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { webcrypto } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { startCareer } from './lib/long-run.mjs';
const stamp = readFileSync(new URL('../index.html', import.meta.url), 'utf8').match(/main\.js\?v=([^"']+)/)[1];
const mod = path => import(new URL(`../${path}?v=${stamp}`, import.meta.url).href);
const run = await startCareer({ seed: 'deposito', level: 'deputato', fast: true }), { store } = run;
Object.defineProperty(globalThis, 'crypto', { value: webcrypto, configurable: true, writable: true });
const { createDepositService } = await mod('src/ui/deposit-service.js'), RC = await mod('src/data/rewards-center.js'), AC = await mod('src/data/achievements.js');
const { startLocalWorker } = await import('./lib/local-worker.mjs');
const local = await startLocalWorker({ port: 8811 }); local.env.AD_PER_MINUTE = '1000';
let checks = 0; const ok = (v, label) => { assert.ok(v, label); checks++; }, eq = (a, b, label) => { assert.deepEqual(a, b, label); checks++; };
const raw = (token, path, { method = 'GET', body = null } = {}) => local.worker.fetch(new Request(`${local.origin}${path}`, { method, headers: { ...(token ? { authorization: `Bearer ${token}` } : {}), 'content-type': 'application/json', 'cf-connecting-ip': '203.0.113.40' }, ...(body ? { body: JSON.stringify(body) } : {}) }), local.env);
const call = async (token, path, options) => { const r = await raw(token, path, options); return { status: r.status, ...(await r.json()) }; };
const api = token => async (path, options) => { const r = await raw(token, path, options), data = await r.json(); if (!r.ok) throw Object.assign(new Error(data.error), { status: r.status, data }); return data; };
const register = async name => (await call(null, '/api/account/register', { method: 'POST', body: { username: name, proof: 'a'.repeat(64) } })).token;
const slotOf = id => `c-${id.toLowerCase().replace(/[^a-z0-9]/g, '')}`.slice(0, 40);
const upload = (token, save, base = 0) => call(token, `/api/saves/${slotOf(save.career.id)}`, { method: 'PUT', body: { data: JSON.stringify(save), encoding: 'json', baseRevision: base, name: 'prova', meta: {} } });
const save = () => JSON.parse(store.exportSave());
const ledger = (sql, ...params) => local.sqlite.prepare(sql).all(...params);
const video = (token, id, reward, extra = {}) => call(token, '/api/account/rewards/ad', { method: 'POST', body: { id, platform: 'android', reward, deposit: true, ...extra } });
const claim = (token, body) => call(token, '/api/account/deposit/claim', { method: 'POST', body });
const ack = (token, body) => call(token, '/api/account/deposit/ack', { method: 'POST', body });
try {
  const A = await register('deposito.uno'), B = await register('deposito.due'), career = store.getState().career.id;
  // ---- 1. every source becomes ONE voucher, whatever is repeated
  eq((await call(A, '/api/account/deposit')).vouchers, [], 'Un account nuovo ha il deposito vuoto.');
  const v1 = await video(A, 'apd-dep-000000000001', 'fondi'); ok(v1.credited && v1.deposit && /^rc-/.test(v1.ledgerId), 'Un video con premio crea un premio nel deposito.');
  const v2 = await video(A, 'apd-dep-000000000001', 'fondi'); ok(v2.repeated && v2.deposit, 'La stessa richiesta (risposta persa) ritrova il premio.');
  const v3 = await video(A, 'apd-dep-000000000001', 'tesoreria'); eq(ledger('SELECT COUNT(*) AS n FROM credit_ledger')[0].n, 1, 'Lo stesso completamento non vale per un altro premio.');
  const burst = await Promise.all(Array.from({ length: 6 }, () => video(A, 'apd-dep-000000000002', 'preparazione'))); eq(burst.filter(r => r.credited && !r.repeated).length, 1, 'Sei richieste insieme: un solo premio.');
  await video(A, 'apd-dep-000000000003', 'tesoreria');
  ok((await video(A, 'apd-dep-000000000001', 'fondi')).repeated && v3.status === 200, 'Ripetere non crea premi nuovi.');
  const com = await call(A, '/api/account/rewards/community/instagram', { method: 'POST', body: { deposit: true } }), com2 = await call(A, '/api/account/rewards/community/instagram', { method: 'POST', body: { deposit: true } });
  ok(com.claimed && !com2.claimed, 'Community: una volta sola per account.');
  eq(ledger("SELECT COUNT(*) AS n FROM credit_ledger WHERE source = 'community'")[0].n, 2, 'Community: fondi e capitale, due premi.');
  // the prize of the day: five real minutes, the rotation, once; the double with one video
  const day = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Rome' }).format(new Date());
  ok((await call(A, '/api/account/rewards/daily', { method: 'POST', body: { deposit: true } })).short, 'Senza cinque minuti di gioco il premio del giorno non c’è.');
  const uid = ledger("SELECT id FROM users WHERE username = 'deposito.uno'")[0].id;
  local.sqlite.prepare("INSERT INTO reward_time (user_id, scope, spans, total_ms, rev, updated_at) VALUES (?, ?, '[]', 400000, 1, '') ON CONFLICT(user_id, scope) DO UPDATE SET total_ms = 400000, base_ms = 400000").run(uid, `d:${day}`);
  const daily = await Promise.all([1, 2, 3].map(() => call(A, '/api/account/rewards/daily', { method: 'POST', body: { deposit: true } })));
  eq([daily.filter(r => r.claimed).length, new Set(daily.map(r => r.ledgerId)).size], [1, 1], 'Il premio del giorno è uno, anche chiesto tre volte insieme.');
  const dailyId = daily[0].ledgerId;
  eq((await call(A, '/api/account/deposit')).vouchers.find(v => v.ledgerId === dailyId).payload.options, RC.payloadOfDay(day).options, 'Il premio del giorno è quello annunciato dalla settimana.');
  eq((await video(A, 'apd-dep-doppio-00000001', 'raddoppio', { ledgerId: v1.ledgerId })).code, 'not-doublable', 'Si raddoppia solo il premio del giorno.');
  ok((await video(A, 'apd-dep-doppio-00000002', 'raddoppio', { ledgerId: dailyId })).credited, 'Un video raddoppia il premio del giorno.');
  eq((await video(A, 'apd-dep-doppio-00000003', 'raddoppio', { ledgerId: dailyId })).code, 'already-doubled', 'Una volta sola.');
  eq(ledger("SELECT COUNT(*) AS n FROM reward_ad_extra WHERE ad_id = 'apd-dep-doppio-00000003'")[0].n, 0, 'Il video rifiutato non è consumato.');
  // ---- 1b. nothing is taken by itself, «Più tardi» keeps the prize, «Scegli tu», the video still there, two videos at once
  {
    const C = await register('deposito.tre'), cid = ledger("SELECT id FROM users WHERE username = 'deposito.tre'")[0].id;
    const past = back => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Rome' }).format(new Date(Date.now() - back * 86400000));
    const played = d => local.sqlite.prepare("INSERT OR REPLACE INTO reward_time (user_id, scope, base_ms, spans, total_ms, rev, updated_at) VALUES (?, ?, 400000, '[]', 400000, 1, '')").run(cid, `d:${d}`);
    const week = [0, 1, 2, 3, 4, 5, 6].map(past), sunday = week.find(d => RC.weekdayOf(d) === 6);
    played(sunday); played(past(0));
    let dep = await call(C, '/api/account/deposit');
    eq([dep.ready.map(x => x.day).sort(), dep.vouchers.length, dep.today.claimed], [[...new Set([sunday, past(0)])].sort(), 0, false], 'Cinque minuti giocati: il premio è pronto, niente nel deposito finché non si riscatta.');
    ok(dep.ready.find(x => x.day === sunday).choose, 'La domenica è «Scegli tu».');
    const got = await call(C, '/api/account/rewards/daily', { method: 'POST', body: { deposit: true, day: sunday, option: 1 } });
    ok(got.claimed && got.ledgerId, 'Un premio lasciato per dopo si riscatta nei giorni successivi.');
    const again = await call(C, '/api/account/rewards/daily', { method: 'POST', body: { deposit: true, day: sunday, option: 0 } });
    eq([again.claimed, again.ledgerId], [false, got.ledgerId], 'Riscatto ripetuto: nessun secondo premio, la scelta resta quella fatta.');
    dep = await call(C, '/api/account/deposit');
    eq(dep.vouchers.find(v => v.ledgerId === got.ledgerId).payload.options, [RC.payloadOfDay(sunday).options[1]], '«Scegli tu»: nel deposito c’è la risorsa scelta.');
    eq(dep.doublable.map(x => x.ledgerId), [got.ledgerId], 'Il premio riscattato si può ancora raddoppiare.');
    eq((await call(C, '/api/account/rewards/daily', { method: 'POST', body: { deposit: true, day: past(9) } })).code, 'day-gone', 'Oltre una settimana il premio non c’è più.');
    ok((await call(C, '/api/account/rewards/daily', { method: 'POST', body: { deposit: true, day: week.find(d => d !== sunday && d !== past(0)) } })).short, 'Un giorno senza cinque minuti non dà nulla.');
    const twice = await Promise.all(['00000001', '00000002', '00000003'].map(n => video(C, `apd-dep-insieme-${n}`, 'raddoppio', { ledgerId: got.ledgerId })));
    eq([twice.filter(r => r.credited && !r.repeated).length, ledger("SELECT COUNT(*) AS n FROM credit_ledger WHERE user_id = ? AND source = 'raddoppio'", cid)[0].n], [1, 1], 'Tre video insieme: un solo raddoppio.');
    eq((await call(C, '/api/account/deposit')).doublable.length, 0, 'Raddoppiato: il pulsante sparisce.');
  }
  // ---- 2. a voucher needs a career the Worker holds
  eq((await claim(A, { ledgerId: v1.ledgerId, careerId: career })).code, 'career-not-online', 'Una carriera che il server non ha non riceve premi.');
  const up = await upload(A, save()); eq(up.status, 200, 'Carriera online.');
  let dep = await call(A, '/api/account/deposit'); eq([dep.careers.length, dep.careers[0].careerId], [1, career], 'Il deposito elenca le carriere dell’account.');
  eq((await claim(B, { ledgerId: v1.ledgerId, careerId: career })).code, 'not-found', 'Un altro account non vede il premio.');
  const treasury = dep.vouchers.find(v => v.source === 'video' && v.payload.options[0].type === 'treasury');
  const hasOrg = dep.careers[0].org;
  if (!hasOrg) { const refused = await claim(A, { ledgerId: treasury.ledgerId, careerId: career }); eq([refused.code, refused.reason], ['not-applicable', 'senza-partito'], 'Senza partito la tesoreria resta nel deposito.'); ok((await call(A, '/api/account/deposit')).vouchers.some(v => v.ledgerId === treasury.ledgerId && v.state === 'pending'), 'Il premio rifiutato è ancora lì.'); }
  // ---- 3. the claim on the page, and what happens when it stops half way
  const service = createDepositService({ api: api(A), store, username: () => 'deposito.uno' }); await service.refresh();
  const f0 = store.getState().game.resources.funds, out = await service.claim({ ledgerId: v1.ledgerId, careerId: career });
  ok(out.ok && out.confirmed && store.getState().game.resources.funds === f0 + 1000, 'Il premio arriva alla carriera: +1.000 €.');
  await service.claim({ ledgerId: v1.ledgerId, careerId: career }); eq(store.getState().game.resources.funds, f0 + 1000, 'Chiederlo di nuovo non aggiunge nulla.');
  // the answer of the claim is lost: the voucher is fixed to the career and applied at the next reading; the confirmation is lost: confirmed later, applied once
  const v4 = await video(A, 'apd-dep-000000000004', 'fondi'), v5 = await video(A, 'apd-dep-000000000005', 'fondi'); await claim(A, { ledgerId: v4.ledgerId, careerId: career, requestId: 'persa' });
  const noAck = createDepositService({ api: async (path, options) => { if (path.endsWith('/ack')) throw new Error('rete'); return api(A)(path, options); }, store, username: () => 'deposito.uno' });
  await noAck.refresh(); await noAck.claim({ ledgerId: v5.ledgerId, careerId: career }); eq(store.getState().game.resources.funds, f0 + 2000, 'Conferma persa: accreditato una volta.');
  await service.refresh(); await service.reconcile(); eq(store.getState().game.resources.funds, f0 + 3000, 'Risposta persa: il premio assegnato arriva alla riapertura.');
  eq(ledger("SELECT COUNT(*) AS n FROM credit_ledger WHERE state = 'assigned'")[0].n, 0, 'Tutto è confermato.');
  await service.refresh(); await service.reconcile(); eq(store.getState().game.resources.funds, f0 + 3000, 'Rileggere non accredita di nuovo.');
  // an older save of the same career (it does not hold the ids): the Worker says what was delivered to it, and it comes back once
  const latest = save(), old = structuredClone(latest); old.game.rewards.vouchers = []; old.game.resources.funds = f0; store.loadGame(old);
  await service.reconcile(); eq(store.getState().game.resources.funds, f0 + 3000, 'Una copia vecchia della carriera ritrova i suoi premi, una volta.');
  // two devices, two careers: only one gets the voucher
  const second = structuredClone(latest); second.career.id = 'carriera-seconda-prova'; await upload(A, second);
  const v6 = await video(A, 'apd-dep-000000000006', 'fondi');
  const race = await Promise.all([claim(A, { ledgerId: v6.ledgerId, careerId: career }), claim(A, { ledgerId: v6.ledgerId, careerId: 'carriera-seconda-prova' })]);
  eq(race.filter(r => r.ok).length, 1, 'Due dispositivi, due carriere: una sola assegnazione.'); eq(race.find(r => !r.ok).code, 'assigned-elsewhere', 'L’altra riceve una risposta chiara.');
  // a voucher fixed to a career that is deleted goes back to the deposit; while the career exists it does not
  const v7 = await video(A, 'apd-dep-000000000007', 'fondi'); await claim(A, { ledgerId: v7.ledgerId, careerId: 'carriera-seconda-prova' });
  eq((await call(A, '/api/account/deposit/release', { method: 'POST', body: { ledgerId: v7.ledgerId } })).code, 'career-exists', 'Finché la carriera esiste il premio è suo.');
  await raw(A, `/api/saves/${slotOf('carriera-seconda-prova')}`, { method: 'DELETE' });
  eq((await call(A, '/api/account/deposit/release', { method: 'POST', body: { ledgerId: v7.ledgerId } })).state, 'pending', 'Carriera eliminata: il premio torna nel deposito.');
  eq((await claim(A, { ledgerId: v7.ledgerId, careerId: career })).ok, true, 'E si assegna a un’altra carriera.');
  // limits of the resources: at 100 the voucher stays, at 98 the preview says 2
  const facts = { careerId: career, role: 'nazionale', org: false, capital: 98, prep: 100 };
  eq(RC.optionFor({ type: 'capital', amount: 4 }, facts), { ok: true, gain: 2, partial: true }, 'A 98 si ricevono 2 punti, detti prima.'); eq(RC.optionFor({ type: 'prep', amount: 4 }, facts).reason, 'al-massimo', 'A 100 il premio resta nel deposito.');
  eq(RC.voucherFor(RC.ROTATION[3], facts).best.type, 'funds', 'Giovedì senza partito: fondi, l’alternativa annunciata.');
  // ---- 4. the time played: the blocks of the career, never the ones it already had
  local.sqlite.prepare("INSERT INTO reward_time (user_id, scope, spans, base_ms, total_ms, rev, updated_at) VALUES (?, ?, '[]', ?, ?, 1, '')").run(uid, `c:${career}`, 125 * 60000, 125 * 60000);
  const blocks = await call(A, '/api/account/rewards/blocks', { method: 'POST', body: { careerId: career, deposit: true, paid: { capitale: 1, preparazione: 0 } } });
  eq([blocks.blocks, blocks.issued.length], [{ capitale: 4, preparazione: 2 }, 5], '125 minuti: 4 blocchi di capitale (uno già avuto) e 2 di preparazione.');
  eq((await call(A, '/api/account/rewards/blocks', { method: 'POST', body: { careerId: career, deposit: true, paid: {} } })).issued.length, 0, 'Richiesti di nuovo: nulla.');
  // ---- 5. bought funds: same ledger, same claim, the old routes still work; a refund closes only what was never assigned
  const iap = n => `iap-funds-${String(n).padStart(40, 'a')}`;
  for (const n of [1, 2, 3]) local.sqlite.prepare("INSERT INTO credit_ledger (ledger_id, user_id, token_hash, product_id, amount, state, created_at) VALUES (?, ?, ?, 'politicando_funds_6000', 6000, 'pending', '2026-12-01T10:00:00Z')").run(iap(n), uid, `t${n}`);
  const over = await call(A, '/api/billing/entitlements'); eq(over.credits.map(c => c.ledgerId).sort(), [iap(1), iap(2), iap(3)], 'Le app di prima vedono solo gli acquisti, mai i premi.');
  { const reserve = (id, n = 2) => call(A, '/api/billing/credits/reserve', { method: 'POST', body: { ledgerId: iap(n), careerId: id } }); const pair = await Promise.all([reserve('carriera-uno'), reserve('carriera-due')]); eq(pair.map(r => r.status).sort(), [200, 409], 'Due dispositivi insieme: solo una carriera ottiene i fondi.'); const won = pair[0].status === 200 ? 'carriera-uno' : 'carriera-due'; eq((await reserve(won)).status, 200, 'Riprovare con la stessa carriera non è un errore.'); eq((await call(A, '/api/billing/credits/ack', { method: 'POST', body: { ledgerId: iap(2), careerId: won } })).firstTime, true, 'E si conferma una volta.'); eq((await reserve(won)).status, 409, 'Già consegnati: niente secondo accredito.');
    local.sqlite.prepare("UPDATE credit_ledger SET state = 'pending', career_id = NULL, delivered_at = NULL WHERE ledger_id = ?").run(iap(2)); }
  ok((await call(A, '/api/billing/credits/ack', { method: 'POST', body: { ledgerId: iap(1), careerId: career } })).firstTime, 'La consegna delle app di prima funziona.');
  await service.refresh(); const f1 = store.getState().game.resources.funds; await service.claim({ ledgerId: iap(2), careerId: career }); eq(store.getState().game.resources.funds - f1, 6000, 'Un acquisto si assegna dal deposito.');
  local.sqlite.prepare("UPDATE credit_ledger SET state = 'refunded', refunded_at = '2026-12-20T10:00:00Z' WHERE ledger_id = ?").run(iap(3)); eq((await claim(A, { ledgerId: iap(3), careerId: career })).code, 'refunded', 'Un acquisto rimborsato non si assegna più.');
  // ---- 6. expiry and history
  const v8 = await video(A, 'apd-dep-000000000008', 'fondi'); local.sqlite.prepare("UPDATE credit_ledger SET expires_at = '2026-01-01T00:00:00Z' WHERE ledger_id = ?").run(v8.ledgerId); eq((await claim(A, { ledgerId: v8.ledgerId, careerId: career })).code, 'expired', 'Un premio scaduto non si assegna.');
  const kinds = new Set((await call(A, '/api/account/deposit/history')).history.map(row => row.kind)); for (const kind of ['emissione', 'assegnazione', 'consegna', 'trasferimento', 'scadenza', 'rimborso', ...(hasOrg ? [] : ['rifiuto'])]) ok(kinds.has(kind), `Storico: ${kind}.`);
  // ---- 7. achievements: only what the save proves, once; a career already under way is retroactive; a reload or an import changes nothing
  const played = structuredClone(latest); played.career.id = 'carriera-gia-avviata'; played.game.week.index = 90; played.career.electionHistory = [1, 2, 3].map(n => ({ electionId: `e${n}`, personalMandate: true, outcome: 'vittoria' }));
  const first = await upload(B, played); ok(first.unlocked.some(item => item.id === 'eletto' && item.tier === 1 && item.retro), 'Tre mandati nel salvataggio: Bronzo e Argento, retroattivi.');
  const count = () => ledger('SELECT COUNT(*) AS n FROM achievements')[0].n + ledger("SELECT COUNT(*) AS n FROM credit_ledger WHERE source = 'traguardo'")[0].n, n0 = count();
  eq((await upload(B, played, first.revision)).unlocked, undefined, 'Lo stesso salvataggio non sblocca di nuovo.'); const less = structuredClone(played); less.career.electionHistory = []; less.game.week.index = 91; await upload(B, less, first.revision + 1); eq(count(), n0, 'Un salvataggio con meno prove non toglie nulla.');
  const wins = (await call(B, '/api/account/achievements')).values.eletto, copy = structuredClone(played); copy.career.id = 'carriera-copia-ripristinata'; await upload(B, copy); eq((await call(B, '/api/account/achievements')).values.eletto, wins, 'Una copia della stessa carriera (altro id, stessa nascita) non conta due volte.');
  const other = structuredClone(played); other.career.id = 'carriera-davvero-altra'; other.career.createdAt = '2026-12-01T10:00:00.000Z'; other.career.electionHistory = other.career.electionHistory.slice(0, 1); const sum = achv => achv.values.eletto; await upload(B, other); eq(sum(await call(B, '/api/account/achievements')), wins + 1, 'Una carriera diversa si somma.');
  const ach = await call(B, '/api/account/achievements'); ok(ach.items.some(item => item.id === 'title-eletto') && ach.items.some(item => item.id === 'badge-eletto-1'), 'Il titolo e il distintivo sono dell’account.'); { const n1 = count(); await call(B, '/api/account/achievements'); eq(count(), n1, 'Aprire la pagina non raddoppia i premi.'); }
  eq([new Set(AC.ACHIEVEMENTS.map(a => a.id)).size, AC.CATEGORIES.length, AC.ACHIEVEMENTS.every(a => a.steps.length === 4 && a.steps.every((s, i) => !i || s > a.steps[i - 1])), AC.CATEGORIES.every(([id]) => AC.ACHIEVEMENTS.some(a => a.category === id))], [AC.ACHIEVEMENTS.length, 10, true, true], 'Dieci categorie, quattro livelli, soglie crescenti.');
  // ---- 8. the account deleted: nothing stays
  await raw(B, '/api/account', { method: 'DELETE', body: { proof: 'a'.repeat(64), confirm: 'ELIMINA' } });
  const gone = ledger("SELECT id FROM users WHERE username = 'deposito.due'").length; if (!gone) for (const table of ['credit_ledger_events', 'achievements', 'achievement_progress', 'cosmetic_grants']) eq(ledger(`SELECT COUNT(*) AS n FROM ${table} WHERE user_id NOT IN (SELECT id FROM users)`)[0].n, 0, `Account eliminato: ${table} vuota.`); else ok(false, 'L’account di prova si elimina.');
  // ---- 9. the migration of a database of before: the file runs on it, the rows stay, a purchase of before is a voucher of funds
  const db = new DatabaseSync(':memory:'); const files = ['0009', '0010', '0011', '0012', '0013', '0014'];
  db.exec("CREATE TABLE credit_ledger (ledger_id TEXT PRIMARY KEY, user_id TEXT NOT NULL, token_hash TEXT NOT NULL UNIQUE, product_id TEXT NOT NULL, amount INTEGER NOT NULL, state TEXT NOT NULL, career_id TEXT, device_id TEXT, created_at TEXT NOT NULL, delivered_at TEXT, refunded_at TEXT); CREATE TABLE save_state (user_id TEXT NOT NULL, slot TEXT NOT NULL, career_id TEXT, progress TEXT, last_revision INTEGER NOT NULL, origin TEXT, updated_at TEXT NOT NULL, PRIMARY KEY (user_id, slot)); INSERT INTO credit_ledger VALUES ('iap-funds-x', 'u', 't', 'politicando_funds_6000', 6000, 'pending', NULL, NULL, '2026-01-01', NULL, NULL);");
  db.exec(readFileSync(new URL('../migrations/0020_reward_center_pass.sql', import.meta.url), 'utf8')); const row = db.prepare('SELECT * FROM credit_ledger').get(); eq([row.source, row.type, row.amount, row.state, files.length], ['iap', 'funds', 6000, 'pending', 6], 'Migrazione: l’acquisto di prima è rimasto com’era.');
} finally { await local.close?.(); }
console.log(`Deposito premi e traguardi verificati: ${checks} controlli.`);
