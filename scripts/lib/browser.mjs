// A real browser for the checks that need one: headless Chrome over the DevTools protocol, the game served by server.mjs on a free port, a clean profile (nothing of the
// player's is touched). `withBrowser(callback)` gives the callback { evaluate, send, viewport, goto, waitFor, pause, errors, base, version } and cleans up. When Chrome is not
// installed `chromeAvailable` is false: the checks skip themselves with a message.
import { connect } from 'node:net';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const CHROME = [process.env.CHROME_PATH, '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find(path => path && existsSync(path));
export const chromeAvailable = Boolean(CHROME);
// A picture that is already in docs/qa/screenshots is evidence of its day: no check writes over it (`--overwrite-shots` to redo them on purpose; the folder of the round in progress is free). `--no-shots` writes nothing at all.
const ROUND = 'rev6';
const mayNotWrite = file => process.argv.includes('--no-shots') || (!process.argv.includes('--overwrite-shots') && file.includes('/docs/qa/screenshots/') && !file.includes(`/${ROUND}/`) && existsSync(file));
export const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
export const waitFor = async (check, timeout = 25000) => { const start = Date.now(); for (;;) { try { const value = await check(); if (value) return value; } catch { /* not yet */ } if (Date.now() - start > timeout) throw new Error('Tempo scaduto'); await pause(150); } };

// Nothing waits for ever (a time that runs out is a FAILURE, never a pass): the start of the browser, one answer of the browser, a page that loads, the whole check. A longer check says so with its own `limit`; POLITICANDO_LIMITE_PROVA (seconds) for all.
export const LIMITS = Object.freeze({ start: 40_000, answer: Number(process.env.POLITICANDO_LIMITE_RISPOSTA ?? 600) * 1000, page: 45_000, check: Number(process.env.POLITICANDO_LIMITE_PROVA ?? 1500) * 1000 });
const inTime = (promise, ms, what) => { let timer; return Promise.race([promise, new Promise((_, reject) => { timer = setTimeout(() => reject(new Error(`TIMEOUT: ${what} (${Math.round(ms / 1000)} s)`)), ms); })]).finally(() => clearTimeout(timer)); };

// A port nobody listens on: a browser or a server left behind by an interrupted check on the same number would answer in the place of the new one, and the check would talk to it and never end.
const listening = port => new Promise(done => { const probe = connect({ port, host: '127.0.0.1' }); probe.once('connect', () => { probe.destroy(); done(true); }); probe.once('error', () => done(false)); });
const freePort = async from => { for (let i = 0; i < 60; i++) { const port = from + Math.floor(Math.random() * 300); if (!await listening(port)) return port; } throw new Error(`Nessuna porta libera da ${from}`); };

// `serverPort`: the game is already served there (a test that runs its own server, such as the local Worker of scripts/lib/local-worker.mjs); then no server.mjs is started.
// `fresh`: a new clean Chrome profile is the default; two calls of withBrowser are two browsers that share nothing (no cache, no storage).
export async function withBrowser(callback, { root = fileURLToPath(new URL('../..', import.meta.url)), serverPort = null, language = null, night = false, voter = true, opening = false, limit = LIMITS.check } = {}) {
  const port = serverPort ?? await freePort(4600);
  const server = serverPort ? { kill() {} } : spawn(process.execPath, ['server.mjs'], { cwd: root, env: { ...process.env, PORT: String(port) }, stdio: 'ignore' });
  const profile = await mkdtemp(join(tmpdir(), 'politicando-browser-'));
  // Chrome refuses to start its sandbox as root (containers, CI): there it runs without it.
  const chrome = spawn(CHROME, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', '--no-default-browser-check', '--disable-background-networking', '--disable-component-update', '--disable-sync', '--disable-features=OptimizationHints,MediaRouter', '--disable-extensions', '--hide-scrollbars', '--mute-audio', ...(process.getuid?.() === 0 ? ['--no-sandbox'] : []), 'about:blank'], { stdio: 'ignore' });
  const cleanup = async () => { chrome.kill('SIGKILL'); server.kill('SIGKILL'); await pause(200); await rm(profile, { recursive: true, force: true }).catch(() => {}); };
  const alarm = setTimeout(() => { console.error(`TIMEOUT: la prova non è finita in ${Math.round(limit / 1000)} s: è un FALLIMENTO, non un esito positivo.`); cleanup().finally(() => process.exit(124)); }, limit);
  try {
    await waitFor(() => fetch(`http://127.0.0.1:${port}/index.html`).then(response => response.ok), LIMITS.start).catch(() => { throw new Error('TIMEOUT: il server della prova non risponde'); });
    // Chrome picks a port of its own and writes it in its profile: two checks started together can never share one (a check that talks to the browser of another waits for ever when that one closes).
    const debug = await waitFor(async () => Number((await readFile(join(profile, 'DevToolsActivePort'), 'utf8')).split('\n')[0]), LIMITS.start).catch(() => { throw new Error('TIMEOUT: il browser della prova non parte'); });
    const target = await waitFor(async () => (await (await fetch(`http://127.0.0.1:${debug}/json/list`)).json()).find(item => item.type === 'page'));
    const socket = new WebSocket(target.webSocketDebuggerUrl);
    await inTime(new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject; }), LIMITS.start, 'il browser della prova non accetta il collegamento');
    let id = 0;
    const pending = new Map();
    const errors = [];
    socket.onmessage = message => {
      const data = JSON.parse(message.data);
      if (data.id && pending.has(data.id)) { const { resolve, reject } = pending.get(data.id); pending.delete(data.id); data.error ? reject(new Error(data.error.message)) : resolve(data.result); }
      else if (send.onEvent?.(data)) { /* taken by the measure that listens */ }
      else if (data.method === 'Runtime.exceptionThrown') errors.push(data.params.exceptionDetails.exception?.description ?? data.params.exceptionDetails.text);
    };
    socket.onclose = () => { for (const { reject } of pending.values()) reject(new Error('Il browser della prova si è chiuso')); pending.clear(); };
    const send = (method, params = {}) => inTime(new Promise((resolve, reject) => { if (socket.readyState !== 1) return reject(new Error('Il browser della prova si è chiuso')); const key = ++id; pending.set(key, { resolve, reject }); socket.send(JSON.stringify({ id: key, method, params })); }), LIMITS.answer, `il browser non risponde a ${method}`);
    const evaluate = async expression => { const result = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }); if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description ?? result.exceptionDetails.text); return result.result.value; };
    const viewport = (width, height, mobile = width < 800) => send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile });
    const base = `http://127.0.0.1:${port}/`;
    // The heavy engines of a career arrive lazily (core/late-engines.js): main.js waits for them before it mounts a career, but a test that talks to the store straight away (createCareer, advanceTurn…) would race the load, so the
    // page is given the same wait after every navigation (the same module instance the page uses: same version in the address).
    const goto = async (path = '') => {
      await inTime(send('Page.navigate', { url: base + path }), LIMITS.page, 'la pagina non si apre'); await pause(300);
      await inTime(evaluate(`(async () => { const tag = document.querySelector('script[type=module][src*="main.js"]'); const stamp = tag?.src.split('v=')[1]; if (!stamp) return false; const { ensureEngines } = await import('/src/core/late-engines.js?v=' + stamp); await ensureEngines(); return true; })()`), LIMITS.page, 'i moduli della pagina non arrivano').catch(error => { if (/^TIMEOUT/.test(error?.message)) throw error; });
    };
    const screenshot = async file => { if (mayNotWrite(String(file))) return; const shot = await send('Page.captureScreenshot', { format: 'png' }); await writeFile(file, Buffer.from(shot.data, 'base64')); };
    await send('Page.enable');
    // POLITICANDO_FILM=folder: the frames the page really showed during the run, kept as pictures with their instant (Chrome sends one only when something on the screen changed): scripts/film-sheet.py makes of them the sheets and the films of docs/qa
    if (process.env.POLITICANDO_FILM) {
      const folder = process.env.POLITICANDO_FILM; mkdirSync(folder, { recursive: true }); const before = socket.onmessage; let shots = 0;
      socket.onmessage = message => { const data = JSON.parse(message.data); if (data.method !== 'Page.screencastFrame') return before(message); send('Page.screencastFrameAck', { sessionId: data.params.sessionId }).catch(() => {}); writeFileSync(`${folder}/${String(Math.round(data.params.metadata.timestamp * 1000))}-${++shots}.jpg`, Buffer.from(data.params.data, 'base64')); };
      await send('Page.startScreencast', { format: 'jpeg', quality: 62, maxWidth: 800, maxHeight: 800, everyNthFrame: 1 });
    }
    await send('Runtime.enable');
    // POLITICANDO_TEXTS=file: every text shown by the overlays of the account, the shop and the saves during the run is written there (scripts/check-account-i18n.mjs reads them and asks for their English); POLITICANDO_TEXTS_WHERE=selector: of other parts of the page (body: all of it)
    const textsFile = process.env.POLITICANDO_TEXTS, seenTexts = new Set();
    if (textsFile) {
      await send('Runtime.addBinding', { name: '__seenText' });
      const before = socket.onmessage; socket.onmessage = message => { const data = JSON.parse(message.data); if (data.method === 'Runtime.bindingCalled' && data.params.name === '__seenText') for (const text of JSON.parse(data.params.payload)) seenTexts.add(text); else before(message); };
      await send('Page.addScriptToEvaluateOnNewDocument', { source: `(() => { const WHERE = ${JSON.stringify(process.env.POLITICANDO_TEXTS_WHERE ?? '.shop-overlay, .hb-overlay, .sv-overlay, .menu-popup, .menu-shop, .working-notice')}; const sent = new Set(); const look = () => { const out = []; const add = t => { t = (t ?? '').replace(/\\s+/g, ' ').trim(); if (t && !sent.has(t)) { sent.add(t); out.push(t); } }; for (const root of document.querySelectorAll(WHERE)) { const walk = document.createTreeWalker(root, 4); while (walk.nextNode()) if (!walk.currentNode.parentElement.closest('[data-no-translate], style, script, textarea')) add(walk.currentNode.nodeValue); for (const el of root.querySelectorAll('[aria-label], [title], [placeholder]')) for (const k of ['aria-label', 'title', 'placeholder']) add(el.getAttribute(k)); } if (out.length) __seenText(JSON.stringify(out)); }; new MutationObserver(look).observe(document, { subtree: true, childList: true, characterData: true }); })()` });
    }
    // `language`: not a first installation (the language is already chosen, in every page load, even after the storage is cleared); without it a fresh profile opens on the choice of the language
    if (language) await send('Page.addScriptToEvaluateOnNewDocument', { source: `try { if (!localStorage.getItem('politicando.settings.v1')) localStorage.setItem('politicando.settings.v1', JSON.stringify({ language: ${JSON.stringify(language)} })); } catch {}` });
    // The election night (core/night-engine.js) is a screen of its own that stops the time of the career: the tests that play a vote through the store do not stop at it, unless they ask for it (`night: true`).
    if (!night) await send('Page.addScriptToEvaluateOnNewDocument', { source: 'globalThis.__noElectionNight = true;' });
    // The crossing of the flag over the game that has just started (src/boot-guard.js) lies on the page for two seconds: only its own tests wait for it (`opening: true`), the others find the game at once, as when one comes back from a match.
    if (!opening) await send('Page.addScriptToEvaluateOnNewDocument', { source: 'globalThis.__noOpening = true;' });
    // A vote of an assembly where the player sits opens and waits for the player's own ballot (store.openVotes): the tests that fast-forward through the store have nobody to ask, so the page is given a test
    // voter (the global is set before the game loads, in every page load; the tests of the vote itself ask for `voter: false` and cast their own ballots).
    if (voter) await send('Page.addScriptToEvaluateOnNewDocument', { source: 'globalThis.__testVoter = true;' });
    await viewport(1280, 800, false);
    await goto();
    await waitFor(() => evaluate('Boolean(document.querySelector("[data-menu], .main-menu, .language-gate"))'));
    const version = await evaluate('document.querySelector("script[type=module]").src.split("v=")[1]');
    const outcome = await callback({ evaluate, send, viewport, goto, screenshot, waitFor, pause, errors, base, version });
    if (textsFile) { let old = []; try { old = JSON.parse(readFileSync(textsFile, 'utf8')); } catch { /* the first run */ } writeFileSync(textsFile, JSON.stringify([...new Set([...old, ...seenTexts])], null, 1)); }
    return outcome;
  } finally { clearTimeout(alarm); await cleanup(); }
}

// A career created through the game's own store, in the page: `party` and `group` of the database (Lega in the Camera by default), a level and some weeks on.
// The browser then opens on the main menu: `openCareer` presses "Continua".
export async function createCareerInPage({ evaluate, version }, { party = 'party-registro-p1-2017-41-ir', group = 'cam-xix-03', level = 'deputato', weeks = 0, name = ['Prova', 'Verifica'], region = 'Toscana', onboarding = true, extra = '', draft = {} } = {}) {
  await evaluate(`(async () => {
    ${onboarding ? `if (!localStorage.getItem('politicando.settings.v1')) localStorage.setItem('politicando.settings.v1', JSON.stringify({ language: 'it' })); localStorage.setItem('politicando.onboarding.v1', JSON.stringify({ account: true, tour: 'done', localStart: true }));` : ''}
    const { store } = await import('/src/core/store.js?v=${version}');
    await (await import('/src/core/late-engines.js?v=${version}')).ensureEngines();
    const real = await import('/src/data/repositories/real-data.js?v=${version}');
    await real.loadRealDatabase();
    await real.loadRealCollections(['parties', 'politicalMovements', 'parliamentaryGroups']);
    // The game loads the institutions and the heavy documents a moment after its first screen (src/main.js): a career made straight from the page waits for them, as the creator of a
    // career does (it asks for them and waits), so that it starts with the Government, the electoral map and the calendars of the data set.
    const waitUntil = async (check, ms = 30000) => { const t0 = Date.now(); while (!check() && Date.now() - t0 < ms) await new Promise(resolve => setTimeout(resolve, 100)); };
    await waitUntil(() => ['government', 'politicians', 'parliamentaryGroups', 'localElections', 'electoralGeography'].every(name => real.isRealCollectionLoaded(name)));
    await new Promise(resolve => setTimeout(resolve, 400));
    // the two special modes need their right (data/mode-access.js): the tests that play them bring it; scripts/check-mode-access-ui.mjs checks what happens without
    (await import('/src/data/mode-access.js?v=${version}')).setModeRights(() => true);
    const party = real.realDatabase.parties.find(item => item.id === ${JSON.stringify(party)});
    store.createCareer({ firstName: ${JSON.stringify(name[0])}, lastName: ${JSON.stringify(name[1])}, birthDate: '1980-05-05', gender: 'donna', region: ${JSON.stringify(region)}, municipality: 'Siena', municipalityCode: '052032', provinceCode: '052', provinceName: 'Siena', provinceType: 'Provincia', previousProfession: 'Insegnante', initialLevel: ${JSON.stringify(level)}, partyMode: 'existing', partyId: party.id, parliamentStartMode: 'real-context', parliamentaryGroupId: ${JSON.stringify(group)}, policyPositions: { economia: 3, welfare: 3, ambiente: 3, europa: 3 }, ...${JSON.stringify(draft)} }, real.realDatabase.parties, real.realDatabase.parliamentaryGroups);
    for (let i = 0; i < ${weeks}; i++) store.advanceTurn(1);
    ${extra}
    return true;
  })()`);
}
export async function openCareer({ evaluate, goto, waitFor }) {
  await goto();
  await waitFor(() => evaluate('Boolean(document.querySelector("[data-menu=continua]"))'));
  await evaluate('document.querySelector("[data-menu=continua]").click(), true');
  await waitFor(() => evaluate('Boolean(document.querySelector(".page-wrap"))'));
  // the page is drawn in two steps (the frame, then the lazy view): wait until its content stops changing, so a check never reads the frame alone
  let last = -1;
  for (let i = 0; i < 80; i++) {
    const size = await evaluate('(() => { const wrap = document.querySelector(".page-wrap"); return wrap && !/^\\s*Carico la pagina/.test(wrap.innerText) ? wrap.innerHTML.length : 0; })()');
    if (size === last && size > 0) break;
    last = size;
    await new Promise(resolve => setTimeout(resolve, 150));
  }
}
