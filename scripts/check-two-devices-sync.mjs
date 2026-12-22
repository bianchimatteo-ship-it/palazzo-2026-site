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
  // the online copies are listed in «Carica partita» (the account page tells their state, it is not a second list)
  const openOnline = async () => { if (await has('[data-menu-close]')) await click('[data-menu-close]'); await wait(() => has('[data-menu="carica"]')); await click('[data-menu="carica"]'); await wait(() => has('[data-cloud-load]')); };
  const week = () => evaluate(`(async () => { const { store } = await import('/src/core/store.js?v=${version}'); return store.getState().game.week.index; })()`);
  return { wait, click, has, text, login, openAccount, openOnline, week };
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
    await a.wait(() => a.has('.ac-facts')); await a.openOnline(); await a.wait(async () => /Settimana/.test(await a.text('[data-cloud-row]')) && (await a.text('[data-cloud-row]')).includes(`Settimana ${weekB}`));
    assert.equal(await a.week(), weekA, 'A: la partita in corso non viene sovrascritta da sola.');
    await a.click('[data-cloud-load]');
    await a.wait(async () => (await a.week()) === weekB);
    console.log('A ha ricevuto la settimana', weekB);
  }, { serverPort: 8792, language: 'it' });
  assert.deepEqual(deviceA.errors, [], 'Nessun errore di pagina su A.');
}, { serverPort: 8792 });

// ---------- second scenario: the career is created with the real creator AFTER the sign-in (no click on «Salva ora online»), found on a second device, changed there and read back on the first ----------
{
  const proof2 = await client.passwordProof('due.wizard', 'password-due-wizard');
  const reg2 = await local.worker.fetch(new Request(`${local.origin}/api/account/register`, { method: 'POST', headers: { 'content-type': 'application/json', 'cf-connecting-ip': '203.0.113.78' }, body: JSON.stringify({ username: 'due.wizard', proof: proof2 }) }), local.env);
  assert.equal(reg2.status, 201);
  const rows2 = () => local.sqlite.prepare('SELECT s.slot AS slot, s.revision AS revision FROM saves s JOIN users u ON u.id = s.user_id WHERE u.username = ?').all('due.wizard');
  const login2 = ({ evaluate }) => evaluate(`(() => { const form = document.querySelector('[data-account-form="login"]'); form.username.value = 'due.wizard'; form.password.value = 'password-due-wizard'; form.requestSubmit(); return true; })()`);
  await withBrowser(async deviceA => {
    const a = tools(deviceA);
    const setField = (selector, value, event = 'input') => deviceA.evaluate(`(() => { const el = document.querySelector(${JSON.stringify(selector)}); el.value = ${JSON.stringify(value)}; el.dispatchEvent(new Event(${JSON.stringify(event)}, { bubbles: true })); return true; })()`);
    const next = async () => { await a.click('.wizard-footer [data-wizard-action="next"]'); await deviceA.pause(300); };
    await a.openAccount();
    await login2(deviceA);
    await a.wait(() => a.has('[data-account-action="logout"]'));
    await a.click('[data-menu-close]').catch(() => {}); await deviceA.pause(300);
    await a.wait(() => a.has('[data-menu="nuova"]:not([disabled])'));
    await a.click('[data-menu="nuova"]:not([disabled])'); await a.wait(() => a.has('.career-wizard'));
    await deviceA.evaluate(`document.querySelector('[data-wizard-mode="realistica"]')?.click(); document.querySelector('[data-wizard-begin]')?.click(); true`); await deviceA.pause(500);
    if (await a.has('[data-confirm="ok"]')) { await a.click('[data-confirm="ok"]'); await a.wait(() => a.has('.career-wizard')); }
    await setField('.career-wizard [name="firstName"]', 'Wanda'); await setField('.career-wizard [name="lastName"]', 'Creatrice');
    await setField('.career-wizard [name="birthDate"]', '1985-04-12', 'change'); await setField('.career-wizard [name="previousProfession"]', 'Insegnante');
    await next(); await a.wait(() => a.has('[data-wizard-region]'));
    await setField('[data-wizard-region]', 'Toscana', 'change');
    await a.wait(() => a.has('[data-wizard-municipality-search]'));
    await setField('[data-wizard-municipality-search]', 'Siena');
    await a.wait(() => a.has('[data-municipality-code="052032"]'));
    await a.click('[data-municipality-code="052032"]'); await deviceA.pause(250);
    await next(); await a.wait(() => a.has('.level-cards')); await next();
    await a.wait(() => a.has('[data-party-mode="new"]'));
    await a.click('[data-party-mode="new"]'); await deviceA.pause(250);
    await setField('.career-wizard [name="partyName"]', 'Lista Due Dispositivi'); await setField('.career-wizard [name="partyAbbreviation"]', 'LDD');
    await setField('.career-wizard [name="partyDescription"]', 'Lista civica di prova per la sincronizzazione');
    for (let n = 0; n < 4 && !(await a.has('.wizard-footer [data-wizard-action="finish"]')); n++) await next();
    await a.click('.wizard-footer [data-wizard-action="finish"]'); await deviceA.pause(400);
    if (await a.has('[data-confirm="ok"]')) await a.click('[data-confirm="ok"]');
    await a.wait(async () => !(await a.has('.career-wizard')));
    // no click on «Salva ora online»: the first saved copy of a career created while signed in goes online by itself
    await a.wait(async () => rows2().length === 1, 60000);
    const weekA = await a.week(), revA = rows2()[0].revision;
    console.log('Wizard su A: la carriera è andata online da sola (revisione', revA + ')');

    await withBrowser(async deviceB => {
      const b = tools(deviceB);
      await b.openAccount(); await login2(deviceB);
      await b.wait(() => b.has('[data-cloud-load]'));
      assert.match(await b.text('.account-message'), /carriera online/, 'B: la carriera creata col wizard su A è proposta subito.');
      await b.click('[data-cloud-load]'); await b.wait(() => b.has('.page-wrap'));
      assert.equal(await b.week(), weekA, 'B: stessa settimana di A.');
      await deviceB.evaluate(`(async () => { const { store } = await import('/src/core/store.js?v=${deviceB.version}'); for (let i = 0; i < 6 && store.getState().game.week.index <= ${weekA}; i++) { store.advance(14); } await store.saveToSlot('Dopo B', null, { manual: true }); return true; })()`);
      assert.ok((await b.week()) > weekA, 'B: ha avanzato davvero di settimane.');
      await b.click('[data-action="menu"]'); await b.wait(() => b.has('[data-menu="account"]')); await b.click('[data-menu="account"]');
      await b.wait(() => b.has('[data-account-action="sync"]')); await b.click('[data-account-action="sync"]');
      await b.wait(async () => rows2()[0]?.revision > revA);
      // back on A: the newer copy is listed, A's game is not replaced on its own, and loading it brings B's weeks
      const weekB = await b.week();
      await a.click('[data-action="menu"]'); await a.wait(() => a.has('[data-menu="account"]')); await a.click('[data-menu="account"]');
      await a.wait(() => a.has('[data-account-action="refresh"]')); await a.click('[data-account-action="refresh"]');
      await a.wait(() => a.has('.ac-facts')); await a.openOnline(); await a.wait(async () => /Settimana/.test(await a.text('[data-cloud-row]')) && (await a.text('[data-cloud-row]')).includes(`Settimana ${weekB}`));
      assert.equal(await a.week(), weekA, 'A: la partita in corso non viene sostituita da sola.');
      // A also plays on (the stale side): the two copies diverge, nothing is overwritten without a choice
      await a.click('[data-cloud-load]'); await a.wait(async () => (await a.week()) === weekB);
      console.log('Bidirezionale: B ha avanzato a', weekB, 'e A lo ha caricato su scelta.');
    }, { serverPort: 8792, language: 'it' });
  }, { serverPort: 8792, language: 'it' });
}

// ---------- third scenario: a local career of device B is never overwritten (nor uploaded) by the sync of the account ----------
{
  const proof3 = await client.passwordProof('due.locale', 'password-due-locale');
  const reg3 = await local.worker.fetch(new Request(`${local.origin}/api/account/register`, { method: 'POST', headers: { 'content-type': 'application/json', 'cf-connecting-ip': '203.0.113.79' }, body: JSON.stringify({ username: 'due.locale', proof: proof3 }) }), local.env);
  assert.equal(reg3.status, 201);
  const rows3 = () => local.sqlite.prepare('SELECT s.slot AS slot, s.revision AS revision FROM saves s JOIN users u ON u.id = s.user_id WHERE u.username = ?').all('due.locale');
  const login3 = ({ evaluate }) => evaluate(`(() => { const form = document.querySelector('[data-account-form="login"]'); form.username.value = 'due.locale'; form.password.value = 'password-due-locale'; form.requestSubmit(); return true; })()`);
  await withBrowser(async deviceA => {
    const a = tools(deviceA);
    await createCareerInPage({ evaluate: deviceA.evaluate, version: deviceA.version }, { weeks: 6, name: ['Online', 'Avanzata'] });
    await deviceA.goto(''); await a.openAccount(); await login3(deviceA);
    await a.wait(() => a.has('[data-account-action="link"]')); await a.click('[data-account-action="link"]');
    await a.wait(() => a.has('[data-sync-status="synced"]'));
    const cloudBefore = JSON.stringify(rows3());
    await withBrowser(async deviceB => {
      const b = tools(deviceB);
      // B has its OWN career (another one, less advanced), played before any account
      await createCareerInPage({ evaluate: deviceB.evaluate, version: deviceB.version }, { weeks: 2, name: ['Mia', 'Locale'] });
      await deviceB.goto('');
      const mine = await deviceB.evaluate(`(() => { const raw = JSON.parse(localStorage.getItem('palazzo-2026.career.v1')); return { id: raw.career.id, week: raw.game.week.index }; })()`);
      await b.openAccount(); await login3(deviceB);
      await b.wait(() => b.has('[data-cloud-load]'));
      await deviceB.pause(3000);
      assert.equal(JSON.stringify(rows3()), cloudBefore, 'B: la carriera locale non è stata caricata nell’account dal solo accesso.');
      const still = await deviceB.evaluate(`JSON.parse(localStorage.getItem('palazzo-2026.career.v1'))?.career?.id`);
      assert.equal(still, mine.id, 'B: la carriera locale è ancora quella in corso finché non scegli.');
      await b.click('[data-cloud-load]'); await b.wait(() => b.has('.page-wrap')); await deviceB.pause(2000);
      // after loading the online career, B's own career is still on the device, intact, and the cloud does not hold it
      const kept = await deviceB.evaluate(`(() => { const found = []; for (const key of Object.keys(localStorage)) { if (!/career|slot|backup|version/.test(key)) continue; try { const raw = JSON.parse(localStorage.getItem(key)); const c = raw?.career ?? raw?.state?.career; if (c?.id) found.push({ id: c.id, week: (raw.game ?? raw.state?.game)?.week?.index }); } catch {} } return found; })()`);
      assert.ok(kept.some(item => item.id === mine.id && item.week === mine.week), `B: la carriera locale (${mine.id}, settimana ${mine.week}) è rimasta sul dispositivo dopo aver caricato quella online (${JSON.stringify(kept)}).`);
      await deviceB.pause(2500);
      assert.ok(rows3().every(row => row.slot !== mine.id), 'B: la carriera locale non è finita online da sola.');
      assert.equal(rows3().length, 1, 'Online resta solo la carriera dell’account.');
      console.log('Carriera locale di B intatta dopo accesso e caricamento della carriera online.');
    }, { serverPort: 8792, language: 'it' });
  }, { serverPort: 8792, language: 'it' });
}
console.log('Due dispositivi verificati: A crea e porta online, B accede e trova la carriera, la carica senza perdere nulla, avanza e sincronizza, A riceve la versione più recente solo su scelta.');
process.exit(0);
