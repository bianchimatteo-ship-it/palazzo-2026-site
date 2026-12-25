// The wheel on the real Worker code (local stand-in of Cloudflare): the declared tables against the real draw, one free spin a day, four Premium spins, midnight in Rome in winter, in summer and on the two days the clock changes, retries, two
// devices together, a client that tries to choose, the voucher in the ledger, the doubling with a video (only the free spin, once, one completion), the purchase, the token, the refund, production closed, the deletion of the account.
import './lib/strict-sqlite.mjs';
import assert from 'node:assert/strict';
import { webcrypto } from 'node:crypto';
Object.defineProperty(globalThis, 'crypto', { value: webcrypto, configurable: true, writable: true });
const { startLocalWorker } = await import('./lib/local-worker.mjs'), Q = await import('../src/data/wheel.js'), W = await import('../worker-wheel.js'), R = await import('../worker-rewards.js'), { secureRandom } = await import('../worker-chests.js'), B = await import('../src/data/billing-catalog.js');
let checks = 0; const eq = (a, b, label) => { assert.deepEqual(a, b, label); checks++; }, ok = (v, label) => { assert.ok(v, label); checks++; };
const local = await startLocalWorker({ port: 8893 }), env = local.env, db = env.ACCOUNTS; Object.assign(env, { WHEEL_ENABLED: '1' });
const call = async (token, path, body) => { const r = await local.worker.fetch(new Request(`${local.origin}${path}`, { method: body ? 'POST' : 'GET', headers: { ...(token ? { authorization: `Bearer ${token}` } : {}), 'content-type': 'application/json', 'cf-connecting-ip': '203.0.113.9' }, ...(body ? { body: JSON.stringify(body) } : {}) }), env, {}); return { status: r.status, ...(await r.json().catch(() => ({}))) }; };
let n = 0; const register = async () => { const name = `ruota.prova${++n}`; if (n > 1) local.sqlite.exec('DELETE FROM attempts'); const { token } = await call(null, '/api/account/register', { username: name, proof: 'c'.repeat(64) }); return { token, name, id: local.sqlite.prepare('SELECT id FROM users WHERE username = ?').get(name).id }; };
const one = (sql, ...p) => ({ ...local.sqlite.prepare(sql).get(...p) }), count = (table, u) => one(`SELECT COUNT(*) AS n FROM ${table} WHERE user_id = ?`, u.id).n;
let r = 0; const req = () => `richiesta-${String(++r).padStart(6, '0')}`, tools = { issueStatements: R.issueStatements };
const spinAt = (u, now, kind = 'free', requestId = req(), random) => W.spinWheel(env, db, u.id, { kind, requestId }, tools, { now, ...(random ? { random } : {}) });
try {
  // ---- 1. the tables
  for (const kind of ['free', 'premium']) {
    const table = Q.WHEEL[kind]; eq(table.reduce((sum, item) => sum + item.weight, 0), 1000, `${kind}: 100 % esatto.`); eq(table.length, 14, `${kind}: quattordici spicchi.`);
    ok(table.every(item => ['funds', 'treasury', 'capital', 'prep'].includes(item.type) && item.amount > 0 && item.weight > 0) && new Set(table.map(item => item.id)).size === 14, `${kind}: solo risorse del gioco, nessun premio a probabilità zero.`);
    const seen = new Map(), draws = 60_000; for (let k = 0; k < draws; k++) { const item = Q.drawPrize(kind, secureRandom); seen.set(item.id, (seen.get(item.id) ?? 0) + 1); }
    for (const item of table) ok(Math.abs((seen.get(item.id) ?? 0) / draws * 100 - Q.percentOf(item)) < 0.9, `${item.id}: estratto ${((seen.get(item.id) ?? 0) / draws * 100).toFixed(2)} %, dichiarato ${Q.percentOf(item)} %.`);
    let at = 0; for (const [index, item] of table.entries()) { eq([Q.drawPrize(kind, () => at).id, Q.drawPrize(kind, () => at + item.weight - 1).index], [item.id, index], `${item.id}: i suoi numeri e solo quelli.`); at += item.weight; }
  }
  const best = kind => Math.max(...Q.WHEEL[kind].filter(item => item.type === 'funds').map(item => item.amount)), f = Q.expectedOf('free'), p = Q.expectedOf('premium');
  ok(best('premium') > best('free') && Object.keys(f).every(key => p[key] > f[key]), 'Premium: premi e valore atteso più alti.');
  ok(Q.WHEEL.premium.find(i => i.amount === best('premium')).weight > Q.WHEEL.free.find(i => i.amount === best('free')).weight, 'Premium: il premio massimo è più probabile.');
  ok(Q.WHEEL.free.find(i => i.amount === best('free')).weight <= 5, 'Gratis: il premio massimo ha una probabilità bassissima.');
  { const before = { funds: 785, treasury: 397.5, capital: 1.212, prep: 1.212 }; for (const key of Object.keys(before)) ok(p[key] / before[key] >= 1.095 && p[key] / before[key] <= 1.105, `Premium, ${key}: circa il dieci per cento in più della tabella di prima (${(p[key] / before[key]).toFixed(3)}).`); }
  ok((p.funds + p.treasury) * 4 < B.fundsAmount('politicando_funds_6000'), 'La giornata Premium vale in media meno del pacchetto di fondi più piccolo.');
  eq([Q.PREMIUM_SPINS, B.getProduct(Q.WHEEL_PRODUCT).effect.spins, B.getProduct(Q.WHEEL_PRODUCT).toCreate], [4, 4, true], 'Quattro giri, un solo prodotto, non ancora creato negli store.');
  console.log(`Valori attesi · gratuito: ${JSON.stringify(f)} · Premium, un giro: ${JSON.stringify(p)}`);
  // ---- 2. midnight in Rome
  const day = iso => Q.wheelDay(Date.parse(iso)), next = iso => new Date(Q.nextMidnight(Date.parse(iso))).toISOString();
  eq([day('2027-01-10T22:59:59Z'), day('2027-01-10T23:00:00Z'), next('2027-01-10T12:00:00Z')], ['2027-01-10', '2027-01-11', '2027-01-10T23:00:00.000Z'], 'Ora solare: il giorno cambia alle 23:00 UTC.');
  eq([day('2027-07-10T21:59:59Z'), day('2027-07-10T22:00:00Z'), next('2027-07-10T12:00:00Z')], ['2027-07-10', '2027-07-11', '2027-07-10T22:00:00.000Z'], 'Ora legale: alle 22:00 UTC.');
  eq([next('2027-03-27T23:00:00Z'), next('2027-10-30T22:00:00Z')], ['2027-03-28T22:00:00.000Z', '2027-10-31T23:00:00.000Z'], 'I giorni di 23 e di 25 ore finiscono all’ora giusta.');
  eq([next('2027-01-10T23:00:00Z'), next('2027-01-10T22:59:59.999Z')], ['2027-01-11T23:00:00.000Z', '2027-01-10T23:00:00.000Z'], 'Esattamente a mezzanotte comincia il giorno nuovo.');
  // ---- 3. one free spin a day
  const u = await register(), noon = Date.parse('2027-01-10T11:00:00Z'); let [status, a] = await spinAt(u, noon); eq([status, a.wheel.free.left, count('wheel_spins', u), count('credit_ledger', u)], [200, 0, 1, 1], 'Il giro gratuito: una riga e un premio.');
  const row = one('SELECT source, state, type, amount, payload FROM credit_ledger WHERE user_id = ?', u.id); eq([row.source, row.state, row.type, row.amount], ['ruota', 'pending', a.spin.prize.type, a.spin.prize.amount], 'Il premio è un buono del registro esistente.');
  eq((await spinAt(u, noon + 1000))[0], 409, 'Il secondo giro dello stesso giorno è rifiutato.'); eq((await spinAt(u, Date.parse('2027-01-10T22:59:59Z')))[1].code, 'used', 'Fino alle 23:59 di Roma.');
  eq((await spinAt(u, Date.parse('2027-01-10T23:00:00Z')))[0], 200, 'A mezzanotte c’è un giro nuovo.'); eq((await spinAt(u, Date.parse('2027-01-14T11:00:00Z')))[0], 200, 'Dopo tre giorni di assenza…'); eq((await spinAt(u, Date.parse('2027-01-14T11:00:05Z')))[0], 409, '…uno solo: i giri non si accumulano.');
  // ---- 4. retries, two devices, manipulation
  const v = await register(), id = req(), first = await spinAt(v, noon, 'free', id), again = await spinAt(v, noon, 'free', id), late = await spinAt(v, noon + 86_400_000 * 2, 'free', id);
  eq([again[1].repeated, again[1].spin.prize, late[1].spin.id, count('wheel_spins', v)], [true, first[1].spin.prize, first[1].spin.id, 1], 'La stessa richiesta, anche il giorno dopo, dà lo stesso esito.');
  const w = await register(), many = await Promise.all(Array.from({ length: 8 }, () => spinAt(w, noon))); eq([many.filter(([s]) => s === 200).length, count('wheel_spins', w), count('credit_ledger', w)], [1, 1, 1], 'Otto dispositivi insieme: un solo giro e un solo premio.');
  const same = req(), x = await register(), twice = await Promise.all([1, 2, 3].map(() => spinAt(x, noon, 'free', same))); eq([twice.every(([s]) => s === 200), new Set(twice.map(([, b]) => b.spin.prize.id)).size, count('wheel_spins', x)], [true, 1, 1], 'Tre volte lo stesso tocco: lo stesso premio.');
  const y = await register(), forced = await call(y.token, '/api/account/wheel/spin', { kind: 'free', requestId: req(), prize: 'f-funds-5000', index: 5, amount: 999999, day: '2030-01-01' });
  ok(forced.status === 200 && Q.WHEEL.free.some(item => item.id === forced.spin.prize.id && item.amount === forced.spin.prize.amount) && forced.spin.day === Q.wheelDay(), 'Premio, importo e giorno indicati dal client non contano.');
  eq([(await call(y.token, '/api/account/wheel/spin', { kind: 'oro', requestId: req() })).status, (await call(y.token, '/api/account/wheel/spin', { kind: 'free', requestId: 'x' })).status, (await call(null, '/api/account/wheel')).status], [400, 400, 401], 'Richieste non valide o senza accesso rifiutate.');
  // ---- 5. the Premium day
  eq((await spinAt(y, noon, 'premium'))[1].code, 'no-premium', 'Senza la giornata Premium nessun giro Premium.');
  const hash = 'a'.repeat(64); eq((await W.buyWheelDay(db, y.id, hash, { now: noon })).state, 'attivo', 'Acquisto verificato: la giornata è attiva.'); await W.buyWheelDay(db, y.id, hash, { now: noon }); eq(count('wheel_days', y), 1, 'La stessa verifica due volte: una giornata.');
  const four = []; for (let k = 0; k < 4; k++) four.push((await spinAt(y, noon + k, 'premium'))[0]); eq([four, (await spinAt(y, noon + 9, 'premium'))[1].code], [[200, 200, 200, 200], 'used'], 'Quattro giri, il quinto è rifiutato.');
  const z = await register(); await W.buyWheelDay(db, z.id, 'b'.repeat(64), { now: noon }); const rush = await Promise.all(Array.from({ length: 12 }, () => spinAt(z, noon, 'premium'))); eq([rush.filter(([s]) => s === 200).length, count('wheel_spins', z), count('credit_ledger', z)], [4, 4, 4], 'Dodici richieste insieme: quattro giri e quattro premi.');
  eq((await spinAt(z, noon))[0], 200, 'Il giro gratuito resta: cinque in tutto.'); eq((await W.wheelState(env, db, z.id, noon)).premium, { active: true, spins: 4, used: 4, left: 0, tokens: 0, canBuy: false, bought: true, test: false }, 'Lo stato lo dice.');
  await W.buyWheelDay(db, z.id, 'c'.repeat(64), { now: noon }); eq([(await W.wheelState(env, db, z.id, noon)).premium.tokens, (await spinAt(z, noon, 'premium'))[1].code], [1, 'used'], 'Una sola attivazione al giorno: il secondo acquisto resta un gettone.');
  const tomorrow = noon + 86_400_000; eq([await W.activateWheelDay(db, z.id, { now: tomorrow }), await W.activateWheelDay(db, z.id, { now: tomorrow }), (await spinAt(z, tomorrow, 'premium'))[0]], [true, false, 200], 'Il gettone si usa il giorno scelto, una volta.');
  eq((await spinAt(z, tomorrow + 86_400_000, 'premium'))[1].code, 'no-premium', 'I giri Premium non usati scadono a mezzanotte.');
  const q = await register(); eq([(await W.buyWheelDay(db, q.id, 'd'.repeat(64), { live: false, now: noon })).state], ['gettone'], 'Un pagamento confermato più tardi non si perde: resta un gettone.'); await W.refundWheelDay(db, q.id, 'negozio', 'd'.repeat(64), ''); eq([await W.activateWheelDay(db, q.id, { now: noon }), count('wheel_days', q)], [false, 1], 'Rimborsato: non si attiva, la riga resta.');
  // ---- 5b. a token is used once for each request, whatever happens to the answer; one purchase a day, and nothing paid is lost
  { const tokens = async (who, n) => { for (let i = 0; i < n; i++) await W.wheelTokenStatement(db, who.id, { source: 'pacchetto', ref: `${who.id}-${i}` }, { at: new Date(noon).toISOString() }).run(); }, left = who => one("SELECT COUNT(*) AS n FROM wheel_days WHERE user_id = ? AND state = 'gettone'", who.id).n, all = (sql, ...p) => local.sqlite.prepare(sql).all(...p), late = Date.parse('2027-01-10T22:59:30Z'), after = Date.parse('2027-01-10T23:00:30Z');
    const t = await register(); await tokens(t, 3); const id = req(), first = await W.activateForRequest(db, t.id, id, { now: late }), again = await W.activateForRequest(db, t.id, id, { now: late }), tomorrowAgain = await W.activateForRequest(db, t.id, id, { now: after });
    eq([first.repeated, again.repeated, tomorrowAgain.repeated, tomorrowAgain.day, left(t)], [false, true, true, '2027-01-10', 2], 'Risposta persa a mezzanotte: la stessa richiesta non usa un secondo gettone.');
    eq([(await W.activateForRequest(db, t.id, req(), { now: late })).repeated, left(t)], [true, 2], 'Un’altra richiesta nello stesso giorno non ne usa un altro.'); eq([(await W.activateForRequest(db, t.id, req(), { now: after })).repeated, left(t)], [false, 1], 'Una richiesta nuova, il giorno dopo, usa il suo.');
    const r = await register(); await tokens(r, 4); await Promise.all(Array.from({ length: 10 }, () => W.activateForRequest(db, r.id, req(), { now: noon }))); eq(left(r), 3, 'Dieci richieste diverse insieme: un gettone.'); const same = req(); await Promise.all(Array.from({ length: 10 }, () => W.activateForRequest(db, r.id, same, { now: noon + 86_400_000 }))); eq(left(r), 2, 'Dieci volte la stessa richiesta: un gettone.');
    eq(await W.activateForRequest(db, (await register()).id, req(), { now: noon }), null, 'Senza gettoni niente.');
    const s = await register(), h = c => c.repeat(64), days = () => all('SELECT day FROM wheel_purchase_days WHERE user_id = ? ORDER BY day', s.id).map(x => x.day); eq((await W.wheelState(env, db, s.id, noon)).premium.canBuy, true, 'Prima dell’acquisto si può comprare.');
    const pair = await Promise.all([W.buyWheelDay(db, s.id, h('1'), { now: noon }), W.buyWheelDay(db, s.id, h('2'), { now: noon })]); eq([pair.map(p => p.state).sort(), days()], [['attivo', 'gettone'], [Q.wheelDay(noon), Q.wheelDay(noon + 86_400_000)]], 'Due acquisti veri insieme: una giornata parte, l’altra aspetta domani. Nessuno si perde.');
    eq((await W.wheelState(env, db, s.id, noon)).premium.canBuy, false, 'Oggi non se ne compra un’altra.'); await W.refundWheelDay(db, s.id, 'negozio', h('2'), ''); eq([days().length, left(s)], [1, 0], 'Il rimborso libera il giorno e toglie il gettone.'); await W.buyWheelDay(db, s.id, h('2'), { now: noon }); eq([days().length, left(s)], [1, 0], 'La stessa ricevuta rimborsata non torna valida.');
    const v = await register(); await tokens(v, 1); eq((await W.wheelState(env, db, v.id, noon)).premium.canBuy, false, 'Con un gettone in tasca non se ne compra un altro.'); await W.buyWheelDay(db, v.id, h('3'), { live: false, now: noon }); eq([left(v), one('SELECT COUNT(*) AS n FROM wheel_purchase_days WHERE user_id = ?', v.id).n], [2, 1], 'Pagamento confermato tardi: resta un gettone, e il giorno d’acquisto è preso.'); }
  // ---- 6. the doubling with a video
  Object.assign(env, { APPODEAL_CONFIG: undefined });
  const video = (who, ad, ledgerId) => call(who.token, '/api/account/rewards/ad', { id: ad, platform: 'android', deposit: true, reward: 'raddoppio', ledgerId }), k = await register(); await call(k.token, '/api/account/wheel/spin', { kind: 'free', requestId: req() }); await W.buyWheelDay(db, k.id, 'e'.repeat(64)); await call(k.token, '/api/account/wheel/spin', { kind: 'premium', requestId: req() });
  const mine = await call(k.token, '/api/account/wheel'), free = mine.free.spin, paid = mine.today.find(s => s.kind === 'premium'), ad = i => `appodeal-prova-${String(i).padStart(12, '0')}`;
  const refused = await video(k, ad(1), paid.ledgerId); eq([refused.status, refused.code], [409, 'not-doublable'], 'Un giro Premium non si raddoppia mai.');
  const done = await video(k, ad(2), free.ledgerId); eq([done.status, done.credited], [200, true], 'Il giro gratuito si raddoppia con un video confermato.'); const repeat = await video(k, ad(2), free.ledgerId); eq([repeat.repeated ?? false, count('credit_ledger', k)], [true, 3], 'Lo stesso video non dà un altro premio.');
  eq([(await video(k, ad(3), free.ledgerId)).code, (await call(k.token, '/api/account/wheel')).free.spin.doubled], ['already-doubled', true], 'Un raddoppio solo.');
  const twin = one("SELECT type, amount FROM credit_ledger WHERE user_id = ? AND source = 'raddoppio'", k.id); eq([twin.type, twin.amount], [free.prize.type, free.prize.amount], 'Il raddoppio vale quanto il premio.');
  eq((await video(x, ad(9), free.ledgerId)).status, 409, 'Il premio di un altro account non si raddoppia.');
  // ---- 7. closed in production, open to a trial only on the TEST site
  eq([(await call(k.token, '/api/account/wheel/test-buy', { requestId: req() })).status], [404], 'Senza il sito di TEST nessun acquisto di prova.');
  delete env.WHEEL_ENABLED; eq([(await call(k.token, '/api/account/wheel')).code, (await call(null, '/api/account/status')).features.includes('wheel')], ['disabled', false], 'Senza la variabile la ruota non esiste.'); env.WHEEL_ENABLED = '1';
  Object.assign(env, { WHEEL_TEST_PURCHASES: '1', TEST_ACCESS_ENABLED: '1', PUBLIC_BASE_URL: 'https://politicando.example' }); eq(W.testSite(env, 'WHEEL_TEST_PURCHASES'), false, 'Un indirizzo che non è «test» resta chiuso.'); env.PUBLIC_BASE_URL = 'https://politicando-test.example'; eq(W.testSite(env, 'WHEEL_TEST_PURCHASES'), true, 'Sul sito di TEST è aperto.'); delete env.TEST_ACCESS_ENABLED;
  // ---- 8. the account deleted
  eq((await (await local.worker.fetch(new Request(`${local.origin}/api/account`, { method: 'DELETE', headers: { authorization: `Bearer ${k.token}`, 'content-type': 'application/json', 'cf-connecting-ip': '203.0.113.9' }, body: JSON.stringify({ username: k.name, proof: 'c'.repeat(64), confirm: 'ELIMINA' }) }), env, {})).status), 200, 'Account cancellato.'); eq([count('wheel_spins', k), count('wheel_days', k)], [0, 0], 'Con l’account se ne vanno i giri e i gettoni.');
  console.log(`check-wheel: ${checks} controlli superati.`);
} finally { await local.close?.(); }
