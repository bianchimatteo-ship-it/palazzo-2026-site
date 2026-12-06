// Same account on two independent browsers (two Chrome profiles, one local Worker standing in for the real one): the career created and put online on A is found on B right after the
// sign-in (listed, never skipped), loaded with «Carica» without losing B's own game, advanced on B and synced, and A receives it. Skipped without Chrome.
import assert from 'node:assert/strict';
import { chromeAvailable, createCareerInPage, withBrowser } from './lib/browser.mjs';

if (!chromeAvailable) { console.log('Due dispositivi saltato: Chrome non trovato (imposta CHROME_PATH per eseguirlo).'); process.exit(0); }
globalThis.location = new URL('http://127.0.0.1:8792/');
const client = await import('../src/data/repositories/account-sync.js');
const { startLocalWorker } = await import('./lib/local-worker.mjs');
const local = await startLocalWorker({ port: 8792 });
const proof = await client.passwordProof('due.dispositivi', 'password-due-dispositivi');
const reg = await local.worker.fetch(new Request(`${local.origin}/api/account/register`, { method: 'POST', headers: { 'content-type': 'application/json', 'cf-connecting-ip': '203.0.113.77' }, body: JSON.stringify({ username: 'due.dispositivi', proof }) }), local.env);
assert.equal(reg.status, 201);
const rows = () => local.sqlite.prepare('SELECT s.slot AS slot, s.revision AS revision FROM saves s JOIN users u ON u.id = s.user_id WHERE u.username = ?').all('due.dispositivi');

const tools = ({ evaluate, waitFor, pause, version }) => {
  const wait = (check, timeout = 90000) => waitFor(check, timeout);
  const click = selector => evaluate(`(() => { const el = document.querySelector(${JSON.stringify(selector)}); if (!el) throw new Error('manca ${selector.replace(/'/g, '')}'); el.click(); return true; })()`);
  const has = selector => evaluate(`Boolean(document.querySelector(${JSON.stringify(selector)}))`);
  const text = selector => evaluate(`document.querySelector(${JSON.stringify(selector)})?.textContent ?? ''`);
  const login = () => evaluate(`(() => { const form = document.querySelector('[data-account-form="login"]'); form.username.value = 'due.dispositivi'; form.password.value = 'password-due-dispositivi'; form.requestSubmit(); return true; })()`);
  const openAccount = async () => { if (await has('[data-account-form="login"], [data-account-action="refresh"]')) return; await wait(() => has('[data-menu="account"]')); await click('[data-menu="account"]'); await pause(150); };
  const week = () => evaluate(`(async () => { const { store } = await import('/src/core/store.js?v=${version}'); return store.getState().game.week.index; })()`);
  return { wait, click, has, text, login, openAccount, week };
};

await withBrowser(async deviceA => {
  const a = tools(deviceA);
  await createCareerInPage({ evaluate: deviceA.evaluate, version: deviceA.version }, { weeks: 2, name: ['Alba', 'Dispositivo'] });
  await deviceA.goto('');
  await a.openAccount();
  await a.login();
  await a.wait(() => a.has('[data-account-action="link"]'));
  await a.click('[data-account-action="link"]');
  await a.wait(() => a.has('[data-sync-status="synced"]'));
  assert.equal(rows().length, 1, 'A: la carriera è online.');
  const weekA = await a.week();
  const revisionA = rows()[0].revision;

  await withBrowser(async deviceB => {
    const b = tools(deviceB);
    await b.openAccount();
    await b.login();
    // B has no career: the account screen opens on its own with the online one listed
    await b.wait(() => b.has('[data-cloud-load]'));
    assert.match(await b.text('.account-message'), /carriera online/, 'B: il gioco dice che c’è una carriera online da caricare.');
    await b.click('[data-cloud-load]');
    await b.wait(() => b.has('.page-wrap'));
    assert.equal(await b.week(), weekA, 'B: la carriera caricata ha la stessa settimana di A.');
    // B plays two more weeks and saves: the change goes online
    await deviceB.evaluate(`(async () => { const { store } = await import('/src/core/store.js?v=${deviceB.version}'); store.advance(14); await store.saveToSlot('Dopo B', null, { manual: true }); return true; })()`);
    const weekB = await b.week();
    assert.ok(weekB > weekA, 'B: ha avanzato.');
    await b.click('[data-action="menu"]'); await b.wait(() => b.has('[data-menu="account"]')); await b.click('[data-menu="account"]');
    await b.wait(() => b.has('[data-account-action="sync"]')).catch(async error => { console.log('DEBUG', (await deviceB.evaluate('document.body.innerText.slice(0,600)')).replace(/\n+/g,' | '), JSON.stringify(deviceB.errors)); throw error; });
    await b.click('[data-account-action="sync"]');
    await b.wait(async () => rows()[0]?.revision > revisionA);
    console.log(`B ha avanzato da ${weekA} a ${weekB}; revisione online ${revisionA} → ${rows()[0].revision}`);

    // A sees it: the list is refreshed and the newer online copy is offered, the local game of A is not overwritten on its own
    await a.openAccount();
    await a.click('[data-account-action="refresh"]');
    await a.wait(async () => /revisione\s+[2-9]/.test(await a.text('.slot-list')));
    assert.equal(await a.week(), weekA, 'A: la partita in corso non viene sovrascritta da sola.');
    await a.click('[data-cloud-load]');
    await a.wait(async () => (await a.week()) === weekB);
    console.log('A ha ricevuto la settimana', weekB);
  }, { serverPort: 8792, language: 'it' });
  assert.deepEqual(deviceA.errors, [], 'Nessun errore di pagina su A.');
}, { serverPort: 8792 });
console.log('Due dispositivi verificati: A crea e porta online, B accede e trova la carriera, la carica senza perdere nulla, avanza e sincronizza, A riceve la versione più recente solo su scelta.');
process.exit(0);
