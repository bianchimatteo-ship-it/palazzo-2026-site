// The real first opening on a phone (375 px), in headless Chrome over the DevTools protocol, with real taps
// (mouse events at the centre of each button, so whatever covers a button would receive the tap instead):
// - boot with real collections that fail (coalitions and the ISTAT comuni): the game opens anyway, says what is
//   missing and loads it again with “Riprova”;
// - account service unreachable (the page is served as on workers.dev, where the API is expected, by a static server
//   without the Worker): the welcome offers “Inizia senza account” at once;
// - the local start is remembered after a reload (no second account welcome);
// - the Career Wizard stays above the mobile navigation: its footer, “Continua” and “Inizia carriera” are visible and
//   receive the taps, from the first career and from a new career started inside the game (menu “Altro”);
// - the ISTAT list that fails keeps the wizard usable (reason and “Riprova”) and no comune can be accepted without it;
// - the service worker never caches POST/PUT/DELETE nor the API.
// When Chrome is not installed the check is skipped with a message.
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const CHROME = [process.env.CHROME_PATH, '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find(path => path && existsSync(path));
if (!CHROME) { console.log('Controllo del primo avvio su telefono saltato: Chrome non trovato (imposta CHROME_PATH per eseguirlo).'); process.exit(0); }
const PORT = 4600 + Math.floor(Math.random() * 400);
const DEBUG = 9700 + Math.floor(Math.random() * 400);
const HOST = '127.0.0.1';
const ORIGIN = `http://${HOST}:${PORT}`;
const root = fileURLToPath(new URL('..', import.meta.url));
const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
const waitFor = async (check, timeout = 20000, what = 'condizione') => { const start = Date.now(); for (;;) { try { const value = await check(); if (value) return value; } catch { /* not yet */ } if (Date.now() - start > timeout) throw new Error(`Tempo scaduto: ${what}`); await pause(120); } };

const server = spawn(process.execPath, ['server.mjs'], { cwd: root, env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' });
const profile = await mkdtemp(join(tmpdir(), 'politicando-mobile-'));
// Use the loopback origin directly: resolving a workers.dev alias in headless Chrome is environment-dependent
// (and can be upgraded to HTTPS by browser HSTS), so it can fail before the app receives its first request.
const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${DEBUG}`, `--user-data-dir=${profile}`, '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--hide-scrollbars', '--mute-audio', '--no-proxy-server', '--unsafely-treat-insecure-origin-as-secure=${ORIGIN}', ...(process.getuid?.() === 0 ? ['--no-sandbox'] : []), 'about:blank'], { stdio: 'ignore' });
const cleanup = async () => { chrome.kill('SIGKILL'); server.kill('SIGKILL'); await pause(200); await rm(profile, { recursive: true, force: true }).catch(() => {}); };

const checks = [];
const ok = (condition, message) => { if (!condition) throw new Error(message); checks.push(message); };
let exitCode = 0;
try {
  await waitFor(() => fetch(`http://127.0.0.1:${PORT}/index.html`).then(response => response.ok), 20000, 'server locale');
  const target = await waitFor(async () => (await (await fetch(`http://127.0.0.1:${DEBUG}/json/list`)).json()).find(item => item.type === 'page'), 20000, 'Chrome');
  const socket = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject; });
  let id = 0;
  const pending = new Map();
  // Requests of the files that must fail (a collection and the ISTAT comuni) while `failing` is on.
  let failing = true;
  const failed = new Set();
  const send = (method, params = {}) => new Promise((resolve, reject) => { const key = ++id; pending.set(key, { resolve, reject }); socket.send(JSON.stringify({ id: key, method, params })); });
  socket.onmessage = message => {
    const data = JSON.parse(message.data);
    if (data.id && pending.has(data.id)) { const { resolve, reject } = pending.get(data.id); pending.delete(data.id); data.error ? reject(new Error(data.error.message)) : resolve(data.result); return; }
    if (data.method === 'Fetch.requestPaused') {
      const { requestId, request } = data.params;
      const file = new URL(request.url).pathname.split('/').pop();
      if (failing) { failed.add(file); send('Fetch.failRequest', { requestId, errorReason: 'ConnectionFailed' }).catch(() => {}); }
      else send('Fetch.continueRequest', { requestId }).catch(() => {});
    }
  };
  const evaluate = async expression => { const result = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }); if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description ?? result.exceptionDetails.text); return result.result.value; };
  const text = () => evaluate('document.querySelector("#app").innerText');
  const has = selector => evaluate(`Boolean(document.querySelector(${JSON.stringify(selector)}))`);
  // A real tap: the element must be on screen and be the one found at its centre (nothing covering it).
  const tap = async (selector, { scroll = false } = {}) => {
    await waitFor(() => evaluate(`!document.querySelector('.boot-out, .boot-flag')`), 4000);   // the opening (2.3 s at most) goes away by itself: a first touch would only end it
    const box = await evaluate(`(() => {
      const el = document.querySelector(${JSON.stringify(selector)});
      if (!el) return { missing: true };
      ${scroll ? 'el.scrollIntoView({ block: "center" });' : ''}
      const r = el.getBoundingClientRect();
      const x = r.left + r.width / 2, y = r.top + r.height / 2;
      const hit = document.elementFromPoint(x, y);
      const cover = hit && !el.contains(hit) ? (hit.closest('nav, .mobile-sheet, .mobile-tabbar, [class]')?.className || hit.tagName) : null;
      return { x, y, top: r.top, bottom: r.bottom, left: r.left, right: r.right, vw: innerWidth, vh: innerHeight, cover: cover ? String(cover) : null };
    })()`);
    if (box.missing) throw new Error(`Elemento non trovato: ${selector}`);
    if (box.top < 0 || box.left < 0 || box.bottom > box.vh + 0.5 || box.right > box.vw + 0.5) throw new Error(`${selector} non è tutto sullo schermo (${Math.round(box.top)}–${Math.round(box.bottom)} su ${box.vh} px).`);
    if (box.cover) throw new Error(`${selector} è coperto da «${box.cover}»: il tocco non gli arriva.`);
    for (const type of ['mouseMoved', 'mousePressed', 'mouseReleased']) await send('Input.dispatchMouseEvent', { type, x: box.x, y: box.y, button: 'left', clickCount: type === 'mouseMoved' ? 0 : 1 });
    await pause(250);
  };
  const setField = (selector, value, event = 'input') => evaluate(`(() => { const el = document.querySelector(${JSON.stringify(selector)}); el.value = ${JSON.stringify(value)}; el.dispatchEvent(new Event(${JSON.stringify(event)}, { bubbles: true })); return true; })()`).then(() => pause(250));
  const tabbarShown = () => evaluate('(() => { const bar = document.querySelector(".mobile-tabbar"); return Boolean(bar) && getComputedStyle(bar).display !== "none"; })()');

  await send('Page.enable');
  await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 375, height: 740, deviceScaleFactor: 2, mobile: true });
  // The page asks the network directly while files are made to fail (the service worker would otherwise answer from
  // its own copy, as it does for a player offline); it is back in play for the last part.
  await send('Network.enable');
  await send('Network.setBypassServiceWorker', { bypass: true });
  await send('Fetch.enable', { patterns: [{ urlPattern: '*coalitions.json*' }, { urlPattern: '*municipalities.json*' }] });

  // ---------- 1. first opening: a real collection fails, the account service does not answer ----------
  const started = Date.now();
  await send('Page.navigate', { url: `${ORIGIN}/` });
  // a first installation opens on the choice of the language: Italian is picked, then the main menu follows
  await waitFor(() => has('.language-gate [data-language-choice="it"]'), 20000, 'scelta della lingua');
  await evaluate(`document.querySelector('.language-gate [data-language-choice="it"]').click(), true`);
  await waitFor(() => has('.main-menu'), 20000, 'menu principale');
  await waitFor(() => has('.menu-new:not([disabled])'), 20000, 'Nuova partita utilizzabile (dati di partenza arrivati)');
  ok(failed.has('coalitions.json'), 'La collezione delle coalizioni è stata fatta fallire.');
  ok(/Alcuni dati reali non sono disponibili:[\s\S]*coalizioni/.test(await text()), 'Boot con una collezione reale fallita: il gioco si apre e dice cosa manca.');
  ok((await text()).includes('Prima di iniziare: il tuo account'), 'Primo avvio reale: parte il benvenuto.');
  await waitFor(async () => (await text()).includes('Il servizio account non risponde'), 8000, 'servizio account non raggiungibile');
  ok(Date.now() - started < 12000, 'Il servizio account non raggiungibile è riconosciuto in pochi secondi.');
  ok(await has('.welcome-points ~ .setting-actions [data-menu-action="start-local"], [data-menu-action="start-local"]'), 'API account non raggiungibile: “Inizia senza account” subito disponibile.');
  await tap('[data-menu-action="start-local"]', { scroll: true });
  try { await waitFor(() => has('.career-wizard'), 10000, 'Career Wizard'); }
  catch (error) {
    const state = await evaluate('JSON.stringify({ url: location.href, wizard: Boolean(document.querySelector(".career-wizard")), menu: Boolean(document.querySelector(".main-menu")), welcome: document.querySelector("#app")?.innerText.slice(0, 500) })');
    throw new Error(`${error.message} · stato dopo il tocco: ${state}`);
  }
  for (let i = 0; i < 40 && !(await has('.career-wizard [name="firstName"]')); i++) { await evaluate(`document.querySelector('[data-wizard-mode="realistica"]')?.click(); document.querySelector('[data-wizard-begin]')?.click(); true`); await pause(250); }
  ok(!(await tabbarShown()), 'Con il wizard aperto la barra di navigazione mobile non è visibile.');
  // The wizard opens on who you are (step 1); the territory is the second step.
  const fillIdentity = async () => {
    await setField('.career-wizard [name="firstName"]', 'Prova');
    await setField('.career-wizard [name="lastName"]', 'Telefono');
    await setField('.career-wizard [name="birthDate"]', '1985-04-12', 'change');
    await setField('.career-wizard [name="previousProfession"]', 'Insegnante');
  };
  ok(await has('.career-wizard [name="firstName"]') && !(await has('[data-wizard-region]')), 'Il wizard si apre su “Chi sei” e non sulla regione.');
  await tap('.wizard-footer [data-wizard-action="next"]');
  ok((await text()).includes('Inserisci il nome'), 'Senza nome il primo passaggio non va avanti (le validazioni restano).');
  await fillIdentity();
  await tap('.wizard-footer [data-wizard-action="next"]');
  await waitFor(() => has('[data-wizard-region]'), 10000, 'secondo passaggio: punto di partenza');

  // ---------- 2. the ISTAT comuni do not arrive: the wizard stays usable, no comune is accepted without them ----------
  await waitFor(async () => (await text()).includes('L’elenco ISTAT dei comuni non è stato caricato'), 10000, 'errore ISTAT nel wizard');
  ok(await has('.career-wizard [data-wizard-retry-data]'), 'Elenco ISTAT non caricato: il wizard offre “Riprova”.');
  await setField('[data-wizard-region]', 'Toscana', 'change');
  await tap('.wizard-footer [data-wizard-action="next"]');
  ok((await text()).includes('L’elenco ISTAT dei comuni non è ancora disponibile') && await has('.career-wizard'), 'Senza elenco ISTAT nessun comune viene accettato (nessun comune inventato).');
  failing = false;
  await tap('.career-wizard [data-wizard-retry-data]', { scroll: true });
  await waitFor(() => has('[data-municipality-code]'), 15000, 'comuni ISTAT dopo “Riprova”');
  ok(true, '“Riprova” carica l’elenco ISTAT e il wizard prosegue.');

  // ---------- 3. the local start lasts after a reload ----------
  await send('Page.reload');
  await waitFor(() => has('.main-menu'), 20000, 'menu dopo il ricaricamento');
  await pause(600);
  ok(!(await text()).includes('Prima di iniziare: il tuo account'), 'Avvio locale persistente: dopo il ricaricamento non torna il benvenuto account.');
  ok(!(await has('.data-alert')), 'Ricaricando, le collezioni tornate disponibili non sono più segnalate.');
  await tap('[data-menu="nuova"]:not([disabled])', { scroll: true }); await evaluate(`document.querySelector('[data-wizard-mode="realistica"]')?.click(); document.querySelector('[data-wizard-begin]')?.click(); true`); await new Promise(resolve => setTimeout(resolve, 500)); for (let i = 0; i < 40 && !(await has('.career-wizard [name="firstName"]')); i++) { await evaluate(`document.querySelector('[data-wizard-mode="realistica"]')?.click(); document.querySelector('[data-wizard-begin]')?.click(); true`); await new Promise(r => setTimeout(r, 250)); }
  await waitFor(() => has('.career-wizard'), 10000, 'wizard da “Nuova carriera”');
  ok(!(await text()).includes('Prima di iniziare'), 'Nuova carriera senza passare di nuovo dall’account.');

  // ---------- 4. the whole first career on the phone, with real taps on the wizard footer ----------
  await fillIdentity();
  await tap('.wizard-footer [data-wizard-action="next"]');
  await waitFor(() => has('[data-wizard-region]'), 10000, 'passaggio Partenza');
  await setField('[data-wizard-region]', 'Toscana', 'change');
  await waitFor(() => has('[data-wizard-municipality-search]'), 10000, 'ricerca comune');
  await setField('[data-wizard-municipality-search]', 'Siena');
  await waitFor(() => has('[data-municipality-code="052032"]'), 10000, 'Siena nell’elenco');
  await tap('[data-municipality-code="052032"]', { scroll: true });
  ok(await evaluate('document.querySelector(".wizard-more[data-wizard-more=comuni]") && !document.querySelector(".wizard-more[data-wizard-more=comuni]").open'), 'Scelto il comune, l’elenco dei comuni si chiude.');
  // Screens 2 to 5 with real taps: the territory, the career path (PdC and PdR included), the party, the advanced settings; screen 6 is the summary.
  for (let step = 2; step <= 5; step++) {
    if (step === 3) {
      ok(await has('[data-starting-office="presidenteConsiglio"]') && await has('[data-starting-office="presidenteRepubblica"]'), 'Su telefono le partenze PdC e PdR sono visibili nella pagina della carriera.');
      ok(await evaluate('(() => { const body = document.querySelector(".wizard-body"); return body.scrollWidth <= body.clientWidth + 1 && [...document.querySelectorAll(".level-cards .level-card")].length === 9 && [...document.querySelectorAll(".level-cards .level-card")].every(card => getComputedStyle(card).display !== "none" && card.getBoundingClientRect().width > 0); })()'), 'Le nove card del percorso restano visibili e senza overflow orizzontale su 375 px.');
    }
    // Screen 5 (difficulty and starting conditions): the conditions are shut under their current choice; opened, the cards and the custom scenario work with taps.
    if (step === 5) {
      ok(await evaluate('(() => { const more = document.querySelector(".wizard-more[data-wizard-more=start]"); return Boolean(more) && !more.open && Boolean(document.querySelector(".difficulty-grid")); })()'), 'Wizard su telefono: difficoltà in vista, condizioni di partenza chiuse.');
      await tap('.wizard-more[data-wizard-more="start"] > summary', { scroll: true });
      ok(await has('[data-start-profile="outsider"]') && await has('[data-start-profile="personalizzato"]'), 'Wizard su telefono: aperto l’accordion, le condizioni di partenza sono nel passaggio 4.');
      await tap('[data-start-profile="personalizzato"]', { scroll: true });
      ok(await has('.start-editor [data-start-lever="rete"]'), 'Lo scenario personalizzato apre l’editor dei punti.');
      await tap('.start-editor [data-start-lever="rete"][data-start-delta="1"]', { scroll: true });
      ok(await evaluate('document.querySelector(".start-lever.active [data-start-lever=rete]") !== null && /da spendere/.test(document.querySelector(".start-points")?.textContent ?? "")'), 'Un tocco su “+” alza il livello e aggiorna i punti.');
      ok(await evaluate('(() => { const body = document.querySelector(".wizard-body"); return body.scrollWidth <= body.clientWidth + 1; })()'), 'Il passaggio 4 non scorre in orizzontale su 375 px.');
      await tap('[data-start-profile="outsider"]', { scroll: true });
      ok(await evaluate('document.querySelector("[data-start-profile=outsider]").getAttribute("aria-pressed") === "true" && !document.querySelector(".start-editor")'), 'Scegliere “Outsider” chiude l’editor e seleziona la scheda.');
    }
    await tap('.wizard-footer [data-wizard-action="next"]');
    ok(await evaluate(`document.querySelector('.wizard-kicker')?.textContent.includes('0${step + 1}')`), `Wizard su telefono: “Continua” del passaggio ${step} ricevuto.`);
    if (step === 3) {
      await tap('[data-party-mode="existing"]', { scroll: true });
      ok(await evaluate('(() => { const body = document.querySelector(".wizard-body"), cards = [...document.querySelectorAll(".wizard-party-role-cards [data-starting-role]")]; return cards.length === 5 && cards.every(card => getComputedStyle(card).display !== "none" && card.getBoundingClientRect().width > 0) && body.scrollWidth <= body.clientWidth + 1; })()'), 'Le cinque card di posizione nel partito sono visibili e senza overflow su 375 px.');
      await tap('[data-party-mode="independent"]', { scroll: true });
    }
    if (step === 5) {
      ok(await evaluate('(() => { const body = document.querySelector(".wizard-body"), summary = document.querySelector(".summary-sheet"); return Boolean(summary) && body.scrollWidth <= body.clientWidth + 1 && summary.scrollWidth <= summary.clientWidth + 1 && summary.innerText.includes("PERCORSO ISTITUZIONALE") && summary.innerText.includes("IDENTITÀ"); })()'), 'Il riepilogo del percorso resta coerente e senza overflow orizzontale su 375 px.');
    }
  }
  await tap('.wizard-footer [data-wizard-action="finish"]');
  await waitFor(async () => !(await has('.career-wizard')) && await has('.page-wrap'), 15000, 'carriera avviata');
  ok(await tabbarShown(), '“Inizia carriera” toccato su 375 px: la carriera parte e torna la navigazione mobile.');

  // ---------- 5. a new career from inside the game, through the mobile menu ----------
  await tap('[data-mobile-more]');
  ok(await evaluate('!document.querySelector("[data-mobile-sheet]").hidden'), 'Il foglio “Altro” si apre.');
  await tap('.mobile-sheet [data-nav="impostazioni"]', { scroll: true });
  await waitFor(() => has('[data-action="new-career"]'), 10000, 'Impostazioni');
  await tap('[data-action="new-career"]', { scroll: true });
  await waitFor(() => has('.career-wizard'), 10000, 'wizard dalla partita');
  ok(!(await tabbarShown()) && await evaluate('!document.querySelector(".mobile-sheet") || getComputedStyle(document.querySelector(".mobile-sheet")).display === "none"'), 'Nuova carriera da telefono: barra e foglio mobile non coprono il wizard.');
  const layering = await evaluate('(() => { const z = selector => { const el = document.querySelector(selector); return el ? Number(getComputedStyle(el).zIndex) || 0 : 0; }; return Number(getComputedStyle(document.querySelector(".wizard-backdrop")).zIndex) > Math.max(z(".mobile-tabbar"), z(".mobile-sheet")); })()');
  ok(layering, 'Il wizard sta sopra barra e foglio mobile anche come livelli (z-index).');
  for (let i = 0; i < 40 && !(await has('.career-wizard [name="firstName"]')); i++) { await evaluate(`document.querySelector('[data-wizard-mode="realistica"]')?.click(); document.querySelector('[data-wizard-begin]')?.click(); true`); await pause(250); }
  await tap('.wizard-footer [data-wizard-action="next"]');
  ok((await text()).includes('Inserisci il nome'), 'Il footer del wizard riceve il tocco anche dentro la partita.');
  await tap('.wizard-footer [data-wizard-action="cancel"]');
  await waitFor(async () => !(await has('.career-wizard')), 5000, 'chiusura wizard');

  // ---------- 5b. what the main menu opens is a dialog over the homepage, also on a phone ----------
  for (const [id, title] of [['carica', 'Carica partita'], ['account', 'Account e salvataggi online'], ['impostazioni', 'Impostazioni'], ['guida', 'Come giocare'], ['hall', 'Hall of Fame']]) {
    await tap(`[data-menu="${id}"]`, { scroll: true });
    await waitFor(() => has('.menu-popup'), 5000, `popup ${title}`);
    // the popup comes in with a short scale: it is measured when that is over, however slow the machine
    await waitFor(() => evaluate(`(() => { const p = document.querySelector('.menu-popup'); return Boolean(p) && [p, p.parentElement].every(e => e.getAnimations().every(a => a.playState === 'finished' || a.effect?.getTiming().iterations === Infinity)); })()`));
    const box = await evaluate(`(() => { const r = document.querySelector('.menu-popup').getBoundingClientRect(); const body = document.querySelector('.menu-popup-body'); const under = document.querySelector('.menu-column [data-menu="nuova"]:not([disabled])'); const c = under.getBoundingClientRect(); const hit = document.elementFromPoint(c.left + c.width / 2, Math.max(2, Math.min(c.top + c.height / 2, innerHeight - 2))); return { w: Math.round(r.width), h: Math.round(r.height), vw: innerWidth, vh: innerHeight, sideways: document.documentElement.scrollWidth > innerWidth + 1, scroll: getComputedStyle(body).overflowY, label: document.querySelector('.menu-popup').getAttribute('aria-label'), covered: Boolean(hit?.closest('.menu-popup-backdrop')), hit: hit?.outerHTML.slice(0, 80) ?? null, c: [Math.round(c.left), Math.round(c.top)] }; })()`);
    ok(box.label === title && box.w === box.vw && box.h <= box.vh && !box.sideways && ['auto', 'scroll'].includes(box.scroll), `Su telefono «${title}» è un popup che sta nello schermo, scorre da sé e non allarga la pagina (${JSON.stringify(box)}).`);
    ok(box.covered, `Su telefono sotto il popup di «${title}» la homepage non riceve i tocchi (${JSON.stringify(box)}).`);
    await tap('.menu-popup-foot [data-menu-close]');
    await waitFor(async () => !(await has('.menu-popup')), 5000, `chiusura ${title}`);
  }
  await tap('[data-menu="account"]', { scroll: true });
  await waitFor(() => has('.menu-popup'), 5000, 'popup account');
  await evaluate(`window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })), true`);
  await waitFor(async () => !(await has('.menu-popup')), 5000, 'Escape chiude il popup');
  ok(true, 'Escape chiude il popup anche su telefono e riporta alla homepage.');

  // ---------- 6. service worker: only GET files of the site, never the API nor other methods ----------
  await send('Network.setBypassServiceWorker', { bypass: false });
  const sw = await waitFor(() => evaluate('navigator.serviceWorker?.controller ? true : navigator.serviceWorker?.ready.then(() => Boolean(navigator.serviceWorker.controller))'), 15000, 'service worker attivo').catch(() => false);
  if (!sw) { await send('Page.reload'); await waitFor(() => has('.main-menu, .app-shell'), 20000, 'pagina dopo il ricaricamento'); }
  const cache = await evaluate(`(async () => {
    await navigator.serviceWorker.ready;
    for (let i = 0; i < 50 && !navigator.serviceWorker.controller; i++) await new Promise(resolve => setTimeout(resolve, 100));
    if (!navigator.serviceWorker.controller) return { controlled: false };
    for (const method of ['POST', 'PUT', 'DELETE']) await fetch('/api/saves/c-prova', { method, headers: { 'content-type': 'application/json' }, body: method === 'DELETE' ? undefined : '{}' }).catch(() => null);
    await fetch('/api/account/status').catch(() => null);
    await fetch('/api/saves', { headers: { authorization: 'Bearer prova' } }).catch(() => null);
    await fetch('/src/core/time.js?cache-check=1').catch(() => null);
    await new Promise(resolve => setTimeout(resolve, 800));
    const names = await caches.keys();
    const urls = [];
    for (const name of names) for (const request of await (await caches.open(name)).keys()) urls.push(request.method + ' ' + new URL(request.url).pathname);
    return { controlled: true, names, urls };
  })()`);
  ok(cache.controlled, 'Il service worker controlla la pagina.');
  ok(cache.urls.some(url => url.startsWith('GET /src/')), 'Il service worker conserva i file del gioco (GET).');
  ok(!cache.urls.some(url => url.includes('/api/')), 'Service worker: nessuna richiesta API (POST, PUT, DELETE o GET) in cache.');
  ok(cache.urls.every(url => url.startsWith('GET ')), 'Service worker: in cache solo richieste GET.');
  ok(cache.names.every(name => name === 'politicando-offline-v5'), 'Le cache della versione precedente sono eliminate.');
} catch (error) {
  exitCode = 1;
  console.error(`Primo avvio su telefono: ${error.message}\nVerificati prima dell’errore:\n- ${checks.join('\n- ')}`);
} finally {
  await cleanup();
}
if (!exitCode) console.log(`Primo avvio su telefono verificato in Chrome (375 px, tocchi reali): ${checks.length} controlli — boot con collezioni reali fallite e “Riprova”, servizio account non raggiungibile con “Inizia senza account” immediato, avvio locale persistente dopo il ricaricamento, popup del menu a tutto schermo con chiusura, «Annulla» ed Escape, wizard sopra la navigazione mobile con footer, “Continua” e “Inizia carriera” cliccabili (prima carriera e nuova carriera dal menu “Altro”), elenco ISTAT non caricato senza comuni inventati, service worker senza cache di POST/PUT/DELETE né dell’API.`);
process.exit(exitCode);
