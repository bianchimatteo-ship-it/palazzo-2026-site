// The security of the account in the game, in Chrome, against the local Worker: the recovery code is made and shown once, the password is changed from the account page, the account
// is recovered with the code from «Password dimenticata». Phone width, no sideways scroll. Skipped without Chrome.      node scripts/check-account-security-ui.mjs
import assert from 'node:assert/strict';
import { chromeAvailable, withBrowser } from './lib/browser.mjs';

if (!chromeAvailable) { console.log('Sicurezza dell’account nel browser saltata: Chrome non trovato.'); process.exit(0); }
const { startLocalWorker } = await import('./lib/local-worker.mjs');
const local = await startLocalWorker({ port: 8791 });
let checks = 0; const ok = (value, label) => { assert.ok(value, label); checks++; };
const SHOT = process.env.SHOT_DIR;

await withBrowser(async ({ evaluate, viewport, goto, waitFor: waitDefault, pause, errors, screenshot }) => {
  const wait = (check, timeout = 90000) => waitDefault(check, timeout);
  const has = selector => evaluate(`Boolean(document.querySelector(${JSON.stringify(selector)}))`);
  const click = selector => evaluate(`(() => { document.querySelector(${JSON.stringify(selector)}).click(); return true; })()`);
  const fill = (form, values) => evaluate(`(() => { const form = document.querySelector('[data-account-form="${form}"]'); form.closest('details')?.setAttribute('open', ''); for (const [name, value] of Object.entries(${JSON.stringify(values)})) form.elements[name].value = value; form.requestSubmit(); return true; })()`);
  const text = () => evaluate(`document.querySelector('.menu-popup')?.innerText ?? ''`);
  const open = async () => { await wait(() => has('[data-menu="account"]')); await click('[data-menu="account"]'); await pause(200); };
  const fits = () => evaluate(`document.documentElement.scrollWidth <= document.documentElement.clientWidth`);
  await viewport(390, 844, true); await goto(); await open();
  await wait(() => has('[data-account-form="register"]'));
  await evaluate(`(() => { const form = document.querySelector('[data-account-form="register"]'); form.elements.ageBand && (form.elements.ageBand.value = 'adult14'); return true; })()`);
  await fill('register', { username: 'prova.sicura', password: 'password-lunga-1', confirm: 'password-lunga-1' });
  await wait(() => evaluate(`Boolean(localStorage.getItem('politicando.account.v1'))`)); await pause(1500);
  await open(); await wait(() => has('[data-acct="security"]')); ok(true, 'La sezione Sicurezza è nella pagina dell’account.');
  await fill('recovery-code', { password: 'password-lunga-1' });
  await wait(() => has('.account-code strong'));
  const code = await evaluate(`document.querySelector('.account-code strong').textContent`);
  ok(/^[A-Z2-9]{4}(-[A-Z2-9]{4}){3}$/.test(code) && await fits(), 'Il codice è mostrato per intero, senza scorrimento di lato.');
  if (SHOT) { await evaluate(`document.querySelector('[data-acct="security"]').scrollIntoView({ block: 'start' })`); await screenshot(`${SHOT}/sicurezza-390.png`); }
  await click('.menu-popup [data-menu="home"], .menu-popup [data-menu-close]'); await pause(300); await open(); await wait(() => has('[data-acct="security"]'));
  ok(!await has('.account-code'), 'Uscendo dalla pagina il codice non si rivede.'); ok(/Hai già un codice/.test(await evaluate(`document.querySelector('[data-acct="security"]').textContent`)), 'La pagina sa che un codice esiste.');
  await fill('password', { current: 'password-lunga-1', password: 'password-nuova-2', confirm: 'password-nuova-2' });
  await wait(async () => /Password cambiata/.test(await text())); ok(await has('[data-account-action="logout"]'), 'Cambiata la password, questo dispositivo resta collegato.');
  await fill('recovery-code', { password: 'password-nuova-2' }); await wait(() => has('.account-code strong'));
  const fresh = await evaluate(`document.querySelector('.account-code strong').textContent`);
  await click('[data-account-action="logout"]'); await pause(400); if (await has('[data-confirm="ok"]')) await click('[data-confirm="ok"]');
  await wait(() => has('[data-account-form="login"]'));
  await click('[data-account-mode="recover"]'); await wait(() => has('[data-account-form="recover-code"]')); ok(await fits(), 'Il recupero con il codice sta nello schermo del telefono.');
  if (SHOT) { await evaluate(`document.querySelector('[data-account-form="recover-code"]').scrollIntoView({ block: 'center' })`); await screenshot(`${SHOT}/recupero-390.png`); }
  await fill('recover-code', { username: 'prova.sicura', code: fresh, password: 'password-terza-3', confirm: 'password-terza-3' });
  await wait(async () => /Password cambiata: accedi/.test(await text())); ok(await has('[data-account-form="login"]'), 'Recuperato: si torna all’accesso, mai dentro da ospite senza dirlo.');
  await fill('login', { username: 'prova.sicura', password: 'password-terza-3' });
  await wait(() => evaluate(`/prova\\.sicura/.test(localStorage.getItem('politicando.account.v1') ?? '')`)); ok(true, 'Si entra con la password nuova.');
  ok(errors.filter(e => !/favicon|manifest/i.test(String(e))).length === 0, `Nessun errore nella pagina (${errors.slice(0, 2).join(' | ')})`);
}, { serverPort: 8791, language: 'it' });
await local.close();
console.log(`Sicurezza dell’account nel browser: ${checks} controlli superati.`);
process.exit(0);
