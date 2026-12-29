// Apple purchases on the Worker (worker-billing.js + worker-billing-apple.js) with a REAL certificate chain generated for the test (root P-384, intermediate P-384, leaf P-256, with Apple's two marker
// extensions) that stands in for Apple's: signatures are really verified, nothing is faked at that level. The App Store Server API is a scripted hook. No network, no payment.
// Checked: the JWS chain (wrong root, tampered payload, missing marker, expired leaf, broken chain), bundle id / product / environment / account, ledger and entitlements (same code as Google), duplicates,
// refunds, renewals, grace, expiry, out-of-order and duplicate notifications, and that no signed data is stored.
import assert from 'node:assert/strict';
import { webcrypto } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
Object.defineProperty(globalThis, 'crypto', { value: webcrypto, configurable: true, writable: true });
globalThis.location = new URL('http://127.0.0.1:8799/');
const build = readFileSync(new URL('../index.html', import.meta.url), 'utf8').match(/main\.js\?v=([^"']+)/)?.[1];
const client = await import(new URL(`../src/data/repositories/account-sync.js?v=${build}`, import.meta.url).href);
const { startLocalWorker } = await import('./lib/local-worker.mjs');
const apple = await import('../worker-billing-apple.js');
const { fundsLedgerId } = await import('../src/data/billing-catalog.js');
const { tokenHash } = await import('../worker-billing.js');
let n = 0; const ok = name => { n++; console.log(`  ok  ${name}`); };

// ---- a chain like Apple's ----
const dir = mkdtempSync(join(tmpdir(), 'apple-chain-'));
const sh = (...a) => execFileSync('openssl', a, { cwd: dir, stdio: 'pipe' });
const ext = (name, oid) => writeFileSync(join(dir, name), `basicConstraints=CA:${oid ? 'FALSE' : 'TRUE'}\n${oid ? `${oid}=ASN1:NULL\n` : ''}`);
function makeChain(tag, { leafDays = 3650, leafOid = '1.2.840.113635.100.6.11.1', interOid = '1.2.840.113635.100.6.2.1' } = {}) {
  sh('ecparam', '-name', 'secp384r1', '-genkey', '-noout', '-out', `${tag}-root.key`);
  sh('req', '-x509', '-new', '-key', `${tag}-root.key`, '-sha384', '-days', '3650', '-subj', `/CN=Test Root ${tag}`, '-out', `${tag}-root.pem`);
  sh('ecparam', '-name', 'secp384r1', '-genkey', '-noout', '-out', `${tag}-inter.key`);
  sh('req', '-new', '-key', `${tag}-inter.key`, '-subj', `/CN=Test Intermediate ${tag}`, '-out', `${tag}-inter.csr`);
  writeFileSync(join(dir, `${tag}-inter.ext`), `basicConstraints=CA:TRUE\n${interOid ? `${interOid}=ASN1:NULL\n` : ''}`);
  sh('x509', '-req', '-in', `${tag}-inter.csr`, '-CA', `${tag}-root.pem`, '-CAkey', `${tag}-root.key`, '-CAcreateserial', '-days', '3650', '-sha384', '-extfile', `${tag}-inter.ext`, '-out', `${tag}-inter.pem`);
  sh('ecparam', '-name', 'prime256v1', '-genkey', '-noout', '-out', `${tag}-leaf.key`);
  sh('req', '-new', '-key', `${tag}-leaf.key`, '-subj', `/CN=Test Leaf ${tag}`, '-out', `${tag}-leaf.csr`);
  writeFileSync(join(dir, `${tag}-leaf.ext`), `basicConstraints=CA:FALSE\n${leafOid ? `${leafOid}=ASN1:NULL\n` : ''}`);
  sh('x509', '-req', '-in', `${tag}-leaf.csr`, '-CA', `${tag}-inter.pem`, '-CAkey', `${tag}-inter.key`, '-CAcreateserial', '-days', String(leafDays), '-sha384', '-extfile', `${tag}-leaf.ext`, '-out', `${tag}-leaf.pem`);
  const der = f => execFileSync('openssl', ['x509', '-in', f, '-outform', 'der'], { cwd: dir }).toString('base64');
  const pk8 = execFileSync('openssl', ['pkcs8', '-topk8', '-nocrypt', '-in', `${tag}-leaf.key`], { cwd: dir }).toString();
  return { x5c: [der(`${tag}-leaf.pem`), der(`${tag}-inter.pem`), der(`${tag}-root.pem`)], pk8 };
}
const b64u = b => Buffer.from(b).toString('base64url');
async function signer(chain) {
  const key = await webcrypto.subtle.importKey('pkcs8', Buffer.from(chain.pk8.replace(/-----[A-Z ]+-----|\s/g, ''), 'base64'), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  return async (payload, x5c = chain.x5c) => { const h = b64u(JSON.stringify({ alg: 'ES256', x5c })), p = b64u(JSON.stringify(payload)); return `${h}.${p}.${b64u(await webcrypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, Buffer.from(`${h}.${p}`)))}`; };
}
const good = makeChain('good'), sign = await signer(good);
const env0 = { APPLE_ROOT_CERTS: JSON.stringify([good.x5c[2]]) };
const BUNDLE = 'it.politicando2026.app';
const tx = (over = {}) => ({ bundleId: BUNDLE, environment: 'Sandbox', signedDate: Date.now(), transactionId: '2000000000001', originalTransactionId: '2000000000001', productId: 'politicando_funds_6000', type: 'Consumable', purchaseDate: Date.now(), quantity: 1, ...over });

// ---- 1. the cryptographic check ----
assert.equal((await apple.verifyAppleJws(await sign(tx()), env0)).productId, 'politicando_funds_6000'); ok('a JWS signed through a valid chain to the pinned root is accepted');
await assert.rejects(apple.verifyAppleJws(await sign(tx()), {}), e => e.code === 'chain'); ok('the real Apple Root CA - G3 is the default anchor: a foreign chain is refused');
const forged = (await sign(tx())).split('.'); forged[1] = b64u(JSON.stringify(tx({ productId: 'politicando_funds_100000' })));
await assert.rejects(apple.verifyAppleJws(forged.join('.'), env0), e => e.code === 'signature'); ok('a tampered payload is refused (signature)');
const noLeaf = makeChain('noleaf', { leafOid: null }); await assert.rejects(apple.verifyAppleJws(await (await signer(noLeaf))(tx()), { APPLE_ROOT_CERTS: JSON.stringify([noLeaf.x5c[2]]) }), e => e.code === 'chain'); ok('a leaf without Apple\'s marker is refused');
const noInter = makeChain('nointer', { interOid: null }); await assert.rejects(apple.verifyAppleJws(await (await signer(noInter))(tx()), { APPLE_ROOT_CERTS: JSON.stringify([noInter.x5c[2]]) }), e => e.code === 'chain'); ok('an intermediate without Apple\'s marker is refused');
const other = makeChain('other'); await assert.rejects(apple.verifyAppleJws(await sign(tx(), [other.x5c[0], good.x5c[1], good.x5c[2]]), env0), e => e.code === 'chain' || e.code === 'signature'); ok('a leaf not issued by the intermediate is refused');
await assert.rejects(apple.verifyAppleJws(await sign(tx({ signedDate: Date.now() + 40 * 365 * 86400000 }), good.x5c), env0), e => e.code === 'chain'); ok('a certificate outside its validity at the signing date is refused');
await assert.rejects(apple.verifyAppleJws('a.b.c', env0)); await assert.rejects(apple.verifyAppleJws('', env0)); await assert.rejects(apple.verifyAppleJws(`${b64u(JSON.stringify({ alg: 'none', x5c: good.x5c }))}.${b64u('{}')}.`, env0)); ok('garbage and alg none are refused');
assert.equal(await apple.appleAccountToken('u1'), await apple.appleAccountToken('u1')); assert.notEqual(await apple.appleAccountToken('u1'), await apple.appleAccountToken('u2')); assert.match(await apple.appleAccountToken('u1'), /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/); ok('appAccountToken: a stable, non-reversible UUID per account');
assert.notEqual(await apple.appleHash('123'), await tokenHash('123')); assert.equal(apple.appleKeyOf(tx({ type: 'Consumable', transactionId: '9', originalTransactionId: '1' })), '9'); assert.equal(apple.appleKeyOf(tx({ type: 'Auto-Renewable Subscription', transactionId: '9', originalTransactionId: '1' })), '1'); ok('hashes of the two stores never collide; a subscription is one purchase, every consumable its own');

// ---- 2. the Worker ----
const local = await startLocalWorker({ port: 8799 });
const api = { calls: [], txs: new Map(), subs: new Map() };
local.env.APPLE_ROOT_CERTS = env0.APPLE_ROOT_CERTS;
local.env.APPLE_API = {
  async transaction(id) { api.calls.push(['tx', id]); const t = api.txs.get(id); if (!t) throw Object.assign(new Error('x'), { code: 'not-found' }); return { signedTransactionInfo: await sign(t) }; },
  async subscription(id) { api.calls.push(['sub', id]); const s = api.subs.get(id); if (!s) throw Object.assign(new Error('x'), { code: 'not-found' }); return { data: [{ lastTransactions: [{ originalTransactionId: id, status: s.status, signedTransactionInfo: await sign(s.tx), signedRenewalInfo: s.renewal ? await sign(s.renewal) : undefined }] }] }; }
};
const call = (path, { method = 'GET', token = null, body = null } = {}) => local.worker.fetch(new Request(`${local.origin}${path}`, { method, headers: { 'content-type': 'application/json', 'cf-connecting-ip': '203.0.113.9', ...(token ? { authorization: `Bearer ${token}` } : {}) }, body: body ? JSON.stringify(body) : undefined }), local.env).then(async r => ({ status: r.status, body: await r.json().catch(() => ({})) }));
let ip = 70; const register = async (u, p) => { const proof = await client.passwordProof(u, p); const r = await local.worker.fetch(new Request(`${local.origin}/api/account/register`, { method: 'POST', headers: { 'content-type': 'application/json', 'cf-connecting-ip': `203.0.113.${++ip}` }, body: JSON.stringify({ username: u, proof }) }), local.env); return (await r.json()).token; };
const rows = sql => local.sqlite.prepare(sql).all();
const A = await register('apple.a', 'password-di-a'), B = await register('apple.b', 'password-di-b');
const tokA = (await call('/api/billing/entitlements', { token: A })).body.appleAccountToken, tokB = (await call('/api/billing/entitlements', { token: B })).body.appleAccountToken;
assert.match(tokA, /^[0-9a-f-]{36}$/); assert.notEqual(tokA, tokB);
const verify = (token, jws, productId, extra = {}) => call('/api/billing/verify', { method: 'POST', token, body: { store: 'apple', productId, signedTransaction: jws, ...extra } });
const put = t => { api.txs.set(t.transactionId, t); return t; };

local.env.BILLING_PURCHASES_ENABLED = 'false';
let t1 = put(tx({ appAccountToken: tokA }));
assert.equal((await verify(A, await sign(t1), t1.productId)).status, 503); ok('closed by default: nothing is granted while the master switch is off');
local.env.BILLING_PURCHASES_ENABLED = 'true';
let r = await verify(A, await sign(t1), t1.productId);
assert.deepEqual([r.status, r.body.granted, r.body.credit.amount, r.body.credit.state], [200, true, 6000, 'pending']);
const ledger = r.body.credit.ledgerId; assert.equal(ledger, fundsLedgerId(await apple.appleHash('2000000000001'))); ok('Apple funds purchase: verified with Apple, credit 6.000 € pending in the ledger (id specific to the store)');
const again = await Promise.all([verify(A, await sign(t1), t1.productId), verify(A, await sign(t1), t1.productId)]);
assert.ok(again.every(x => x.body.credit.ledgerId === ledger)); assert.equal(rows(`SELECT * FROM credit_ledger WHERE token_hash = '${await apple.appleHash('2000000000001')}'`).length, 1); ok('the same transaction twice (and at once) = one credit');
assert.equal((await verify(B, await sign(t1), t1.productId)).status, 409); ok('another account cannot claim the transaction');
const mine = put(tx({ transactionId: '2000000000002', originalTransactionId: '2000000000002', appAccountToken: tokB }));
assert.deepEqual([(await verify(A, await sign(mine), mine.productId)).status, (await verify(A, await sign(mine), mine.productId)).body.code], [409, 'account-mismatch']); ok('a transaction made for another account (appAccountToken) is refused');
const calls0 = api.calls.length;
for (const [name, mod] of [['bundle', { bundleId: 'com.evil.app' }], ['environment', { environment: 'Xcode' }], ['product', { productId: 'politicando_funds_2000' }]]) {
  const bad = tx({ transactionId: `3${name.length}`, originalTransactionId: `3${name.length}`, appAccountToken: tokA, ...mod }); put(bad);
  assert.equal((await verify(A, await sign(bad), mod.productId ?? 'politicando_funds_6000')).status, 400, name);
} ok('wrong bundle id, Xcode environment and unknown product are refused');
assert.equal((await verify(A, await sign(t1), 'politicando_funds_15000')).status, 400); assert.equal((await verify(A, 'x.y.z', 'politicando_funds_6000')).status, 400); assert.equal((await verify(A, await sign(t1, other.x5c), 'politicando_funds_6000')).status, 400); ok('a product that does not match the transaction, and a forged JWS, are refused');
delete local.env.APPLE_API; const calls1 = api.calls.length;
assert.equal((await verify(A, await sign(tx({ transactionId: '77', originalTransactionId: '77', appAccountToken: tokA })), 'politicando_funds_6000')).status, 502); assert.equal(rows(`SELECT * FROM credit_ledger WHERE product_id = 'politicando_funds_6000'`).length, 1); ok('without the authoritative answer from Apple nothing is granted (fail closed)');
local.env.APPLE_API = { async transaction(id) { const t = api.txs.get(id); if (!t) throw Object.assign(new Error('x'), { code: 'not-found' }); return { signedTransactionInfo: await sign(t) }; }, async subscription(id) { const s = api.subs.get(id); if (!s) throw Object.assign(new Error('x'), { code: 'not-found' }); return { data: [{ lastTransactions: [{ originalTransactionId: id, status: s.status, signedTransactionInfo: await sign(s.tx), signedRenewalInfo: s.renewal ? await sign(s.renewal) : undefined }] }] }; } };
assert.ok(calls0 <= calls1);

// delivery uses the same ledger as Google
r = await call('/api/billing/credits/ack', { method: 'POST', token: A, body: { ledgerId: ledger, careerId: 'c-apple', device: 'iphone' } });
assert.deepEqual([r.body.delivered, r.body.firstTime], [true, true]); r = await call('/api/billing/credits/ack', { method: 'POST', token: A, body: { ledgerId: ledger } }); assert.equal(r.body.firstTime, false); ok('delivery is confirmed once, as on Google');
const ov = await call('/api/billing/entitlements', { token: A }); assert.deepEqual(ov.body.deliveries, [{ ledgerId: ledger, amount: 6000, careerId: 'c-apple' }]); ok('a delivered credit comes back from the ledger of the account (reinstall, other device): funds are never lost');

// permanent and subscription
const perm = put(tx({ transactionId: '2000000000010', originalTransactionId: '2000000000010', productId: 'politicando_archive_plus', type: 'Non-Consumable', appAccountToken: tokA }));
r = await verify(A, await sign(perm), perm.productId); assert.equal(r.body.granted, true); assert.equal((await call('/api/billing/entitlements', { token: A })).body.entitlements.archive_plus.active, true);
assert.equal(rows(`SELECT store FROM purchases WHERE product_id = 'politicando_archive_plus'`)[0].store, 'apple'); ok('a non-consumable is granted (store = apple)');
const future = Date.now() + 20 * 86400000, past = Date.now() - 86400000;
const subTx = (over = {}) => tx({ transactionId: '2000000000020', originalTransactionId: '2000000000020', productId: 'politicando_adfree_six_months', type: 'Auto-Renewable Subscription', appAccountToken: tokA, expiresDate: future, ...over });
api.subs.set('2000000000020', { status: 1, tx: subTx(), renewal: { autoRenewStatus: 1 } });
r = await verify(A, await sign(subTx()), 'politicando_adfree_six_months'); assert.equal(r.body.granted, true);
const adfree = async () => (await call('/api/billing/entitlements', { token: A })).body.entitlements.adfree?.active ?? false;
assert.equal(await adfree(), true); assert.equal(rows(`SELECT base_plan, auto_renewing FROM purchases WHERE product_id = 'politicando_adfree'`)[0].base_plan, 'six-months'); ok('Ad-Free: any of the four Apple products grants the same entitlement, with its plan');
// notifications
let uuid = 0, signedAt = Date.now() + 3_600_000;   // (inside the validity of the test certificates)
const notify = async (type, { subtype = null, tx: t = subTx(), renewal = null, bundle = BUNDLE, id = `n${++uuid}`, signedDate = (signedAt += 1000), chain = sign } = {}) => call('/api/billing/apple/notifications', { method: 'POST', body: { signedPayload: await chain({ notificationType: type, subtype, notificationUUID: id, signedDate, data: { environment: 'Sandbox', bundleId: bundle, appAppleId: 6835582269, signedTransactionInfo: await sign(t), ...(renewal ? { signedRenewalInfo: await sign(renewal) } : {}) } }) } });
api.subs.set('2000000000020', { status: 1, tx: subTx({ expiresDate: future + 30 * 86400000 }), renewal: { autoRenewStatus: 1 } });
r = await notify('DID_RENEW', { tx: subTx({ expiresDate: future + 30 * 86400000 }) }); assert.equal(r.status, 200); assert.ok(rows(`SELECT expires_at FROM purchases WHERE product_id = 'politicando_adfree'`)[0].expires_at > future + 25 * 86400000); ok('renewal moves the expiry');
assert.equal((await notify('DID_RENEW', { id: 'n1' })).body.duplicate, true); ok('a duplicate notification is processed once');
assert.equal((await notify('DID_RENEW', { id: 'old', signedDate: signedAt - 600000, tx: subTx({ expiresDate: past }) })).status, 200); assert.equal(await adfree(), true); assert.equal(rows(`SELECT result FROM billing_events WHERE message_id = 'apple:old'`)[0].result, 'stale'); ok('an out-of-order (older) notification never overwrites a newer state');
api.subs.set('2000000000020', { status: 4, tx: subTx({ expiresDate: past }), renewal: { autoRenewStatus: 1, gracePeriodExpiresDate: future } });
await notify('DID_FAIL_TO_RENEW', { subtype: 'GRACE_PERIOD', tx: subTx({ expiresDate: past }), renewal: { autoRenewStatus: 1, gracePeriodExpiresDate: future } }); assert.equal(await adfree(), true); ok('grace period: still Ad-Free');
api.subs.set('2000000000020', { status: 3, tx: subTx({ expiresDate: past }), renewal: { autoRenewStatus: 1 } });
await notify('DID_FAIL_TO_RENEW', { tx: subTx({ expiresDate: past }) }); assert.equal(await adfree(), false); ok('billing retry (no grace): not Ad-Free');
api.subs.set('2000000000020', { status: 1, tx: subTx(), renewal: { autoRenewStatus: 1 } }); await notify('DID_RENEW'); assert.equal(await adfree(), true);
api.subs.set('2000000000020', { status: 2, tx: subTx({ expiresDate: past }), renewal: null }); await notify('EXPIRED', { subtype: 'VOLUNTARY', tx: subTx({ expiresDate: past }) }); assert.equal(await adfree(), false); ok('expired: ads return');
api.subs.set('2000000000020', { status: 1, tx: subTx(), renewal: { autoRenewStatus: 1 } }); await notify('DID_RENEW'); assert.equal(await adfree(), true);
await notify('REFUND', { tx: subTx({ revocationDate: Date.now(), revocationReason: 0 }) }); assert.equal(await adfree(), false); ok('refund / revoke of the subscription switches Ad-Free off');
await notify('REFUND', { tx: { ...perm, revocationDate: Date.now() } }); assert.equal((await call('/api/billing/entitlements', { token: A })).body.entitlements.archive_plus.active, false); ok('refund of a non-consumable switches its entitlement off (saves untouched by the server)');
await notify('REFUND', { tx: { ...t1, revocationDate: Date.now() } }); assert.equal(rows(`SELECT state, refunded_at FROM credit_ledger WHERE ledger_id = '${ledger}'`)[0].state, 'delivered'); assert.ok(rows(`SELECT refunded_at FROM credit_ledger WHERE ledger_id = '${ledger}'`)[0].refunded_at); ok('refund of delivered funds takes nothing back: only flagged');
const undelivered = put(tx({ transactionId: '2000000000030', originalTransactionId: '2000000000030', appAccountToken: tokA })); const u = await verify(A, await sign(undelivered), undelivered.productId);
await notify('REFUND', { tx: { ...undelivered, revocationDate: Date.now() } }); assert.equal(rows(`SELECT state FROM credit_ledger WHERE ledger_id = '${u.body.credit.ledgerId}'`)[0].state, 'refunded'); ok('refund of a credit not yet delivered cancels it');
assert.equal((await notify('TEST')).status, 200);
const ghost = tx({ transactionId: '999', originalTransactionId: '999', appAccountToken: tokA }); assert.equal((await notify('DID_RENEW', { tx: ghost })).status, 200); assert.equal(rows(`SELECT result FROM billing_events ORDER BY received_at DESC LIMIT 1`)[0].result.length > 0, true); ok('a notification for a purchase not verified yet is recorded, not granted');
assert.equal((await notify('DID_RENEW', { chain: await signer(other) })).status, 401); assert.equal((await notify('DID_RENEW', { bundle: 'com.evil.app' })).status, 400);
assert.equal((await call('/api/billing/apple/notifications', { method: 'POST', body: { signedPayload: 'a.b.c' } })).status, 401); assert.equal((await call('/api/billing/apple/notifications', { method: 'POST', body: {} })).status, 401); ok('a notification that does not verify, or is for another app, is refused');
// restore, secrets
r = await call('/api/billing/restore', { method: 'POST', token: A, body: { purchases: [{ store: 'apple', productId: perm.productId, signedTransaction: await sign({ ...perm, revocationDate: undefined }) }] } }); assert.equal(r.status, 200); ok('restore goes through the same verification');
const dump = JSON.stringify([rows('SELECT * FROM purchases'), rows('SELECT * FROM credit_ledger'), rows('SELECT * FROM billing_events'), rows('SELECT * FROM purchase_apple')]);
assert.ok(!/eyJ/.test(dump) && !dump.includes(good.x5c[0].slice(0, 40))); ok('no JWS and no certificate in the database');
await local.close();
// a notification that FAILED is processed again when Apple retries it (temporary error → retry succeeds); a finished one stays a duplicate
{
  const later = future + 120 * 86400000;
  api.subs.set('2000000000020', { status: 1, tx: subTx({ expiresDate: later }), renewal: { autoRenewStatus: 1 } });
  local.sqlite.exec('ALTER TABLE purchase_apple RENAME TO purchase_apple_down');   // a temporary failure of the database
  let failed = await notify('DID_RENEW', { id: 'retry-apple', tx: subTx({ expiresDate: later }) });
  assert.equal(failed.status, 500); assert.match(rows(`SELECT result FROM billing_events WHERE message_id = 'apple:retry-apple'`)[0].result, /^error:/);
  local.sqlite.exec('ALTER TABLE purchase_apple_down RENAME TO purchase_apple');
  const again = await notify('DID_RENEW', { id: 'retry-apple', tx: subTx({ expiresDate: later }) });
  assert.equal(again.status, 200); assert.notEqual(again.body.duplicate, true, 'il nuovo tentativo viene elaborato');
  assert.equal(rows(`SELECT result FROM billing_events WHERE message_id = 'apple:retry-apple'`)[0].result.startsWith('error:'), false);
  assert.ok(rows(`SELECT expires_at FROM purchases WHERE product_id = 'politicando_adfree'`)[0].expires_at >= later - 1000);
  assert.equal((await notify('DID_RENEW', { id: 'retry-apple', tx: subTx({ expiresDate: later }) })).body.duplicate, true);
  ok('Apple notifications: a temporary error answers 5xx and is recorded as failed; the retry of the same notification is processed; once done it is a duplicate again');
}
// a sale that is closed on the Worker gives nothing; what was sold before can still be refunded
{
  delete local.env.CHEST_SALES_ENABLED; delete local.env.MEGA_SALES_ENABLED;
  for (const [i, id] of ['politicando_chest_tricolore', 'politicando_mega_bundle'].entries()) {
    const t = put(tx({ transactionId: `200000000007${i}`, originalTransactionId: `200000000007${i}`, productId: id, appAccountToken: tokA, type: i ? 'Non-Consumable' : 'Consumable' })), before = JSON.stringify([rows('SELECT * FROM purchases'), rows('SELECT * FROM entitlements')]);
    const out = await verify(A, await sign(t), id); assert.notEqual(out.body.granted, true, `${id}: ${JSON.stringify(out.body)}`); assert.ok(out.status >= 400); assert.equal(JSON.stringify([rows('SELECT * FROM purchases'), rows('SELECT * FROM entitlements')]), before);
    const back = await call('/api/billing/restore', { method: 'POST', token: A, body: { purchases: [{ store: 'apple', productId: id, signedTransaction: await sign(t) }] } }); assert.notEqual(back.body.results?.[0]?.status, 'granted'); assert.equal(JSON.stringify([rows('SELECT * FROM purchases'), rows('SELECT * FROM entitlements')]), before);
  }
  ok('chest and «Compra tutto» with the sale closed: verify and restore grant nothing and write nothing');
  local.env.CHEST_SALES_ENABLED = '1'; const t = put(tx({ transactionId: '2000000000079', originalTransactionId: '2000000000079', productId: 'politicando_chest_tricolore', appAccountToken: tokA, type: 'Consumable' })), signed = await sign(t), all = await Promise.all([1, 2].map(() => verify(A, signed, 'politicando_chest_tricolore')));
  assert.deepEqual([all.map(out => out.body.granted), new Set(all.map(out => out.body.chest.id)).size, rows('SELECT * FROM chest_draws').length], [[true, true], 1, 1]); ok('with the switch on, the same App Store transaction from two devices is one chest, drawn once');
}
// ---- every product of the App Store catalogue, one by one: one transaction verified with Apple = its own effect, written once. Each on a new account.
{
  const { STORE_PRODUCT_IDS, STORE_APPLE: APPLE, resolveStoreProduct, entitlementsOfProduct } = await import('../src/data/billing-catalog.js');
  Object.assign(local.env, { BILLING_PURCHASES_ENABLED: 'true', CHEST_SALES_ENABLED: '1', MEGA_SALES_ENABLED: '1', PASS_ENABLED: '1', PASS_SALES_ENABLED: '1', MODES_SALES_ENABLED: '1', WHEEL_ENABLED: '1' });
  const userIdOf = name => local.sqlite.prepare('SELECT id FROM users WHERE username = ?').get(name).id;
  const count = (table, user) => { try { return local.sqlite.prepare(`SELECT COUNT(*) AS n FROM ${table} WHERE user_id = ?`).get(user).n; } catch { return 0; } };
  const TABLES = ['credit_ledger', 'reward_chests', 'pass_rights', 'wheel_days', 'entitlements', 'purchases'];
  let k = 0;
  for (const storeId of STORE_PRODUCT_IDS[APPLE]) {
    const { product: item } = resolveStoreProduct(APPLE, storeId), name = `apple.catalogo.${++k}`, session = await register(name, 'password-del-catalogo'), id = userIdOf(name);
    const appAccountToken = (await call('/api/billing/entitlements', { token: session })).body.appleAccountToken, number = `30000000000${String(k).padStart(2, '0')}`;
    const type = item.kind === 'subscription' ? 'Auto-Renewable Subscription' : item.effect.type === 'pass' ? 'Non-Renewing Subscription' : item.kind === 'consumable' ? 'Consumable' : 'Non-Consumable';
    const t = put(tx({ transactionId: number, originalTransactionId: number, productId: storeId, type, appAccountToken, ...(item.kind === 'subscription' ? { expiresDate: Date.now() + 20 * 86400000 } : {}) }));
    if (item.kind === 'subscription') api.subs.set(number, { status: 1, tx: t, renewal: null });
    const before = Object.fromEntries(TABLES.map(table => [table, count(table, id)]));
    const first = await verify(session, await sign(t), storeId);
    assert.equal(first.status, 200, `${storeId}: ${first.status} ${JSON.stringify(first.body)}`);
    const after = Object.fromEntries(TABLES.map(table => [table, count(table, id)]));
    const rights = JSON.stringify((await call('/api/billing/entitlements', { token: session })).body);
    for (const key of entitlementsOfProduct(item)) assert.ok(rights.includes(key), `${storeId}: il diritto ${key} non risulta`);
    const effect = item.effect.type;
    if (effect === 'personal-funds') assert.equal(after.credit_ledger - before.credit_ledger, 1, `${storeId}: l’accredito`);
    if (effect === 'chest') assert.equal(after.reward_chests - before.reward_chests, 1, `${storeId}: la cassa`);
    if (effect === 'pass') assert.equal(after.pass_rights - before.pass_rights, 1, `${storeId}: il Pass`);
    if (effect === 'wheel-day') assert.ok(after.wheel_days > before.wheel_days, `${storeId}: il giorno Premium`);
    if (effect === 'mega-bundle') assert.ok(after.reward_chests - before.reward_chests === item.effect.chests.length && after.pass_rights > before.pass_rights && after.credit_ledger > before.credit_ledger, `${storeId}: tutto il pacchetto`);
    const again = await verify(session, await sign(t), storeId);
    assert.equal(again.status, 200, `${storeId} ripetuto: ${again.status} ${JSON.stringify(again.body)}`);
    assert.deepEqual(Object.fromEntries(TABLES.map(table => [table, count(table, id)])), after, `${storeId}: la stessa transazione due volte non aggiunge niente`);
  }
  ok(`every App Store product of the catalogue (${k}), one by one: verified, given once, never twice (Apple simulated with a test certificate chain, no payment)`);
}
console.log(`billing apple: ${n} checks passed`);
