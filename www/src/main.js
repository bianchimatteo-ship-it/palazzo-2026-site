import { mountApp } from './ui/app.js?v=20261228-2';
import { watchTree } from './core/i18n.js?v=20261228-2';
import { hydrateSession, vaultIssue, retryRestore, continueWithoutSession, rememberedUsername } from './data/repositories/session-vault.js?v=20261228-2';
import { refreshSharedArchive } from './data/repositories/admin-sync.js?v=20261228-2';
import { isNativeApp } from './data/repositories/account-sync.js?v=20261228-2';
import { store } from './core/store.js?v=20261228-2';
import { MATCH, leaveMatch } from './core/match-guest.js?v=20261228-2';
import { ensureEngines } from './core/late-engines.js?v=20261228-2';
import { isRealCollectionLoaded, loadRealCollectionsSettled, loadRealDatabase, loadOptionalRealDocument, loadRealDocument, realDatabase, realDataUrls, refreshAdminOverrides } from './data/repositories/real-data.js?v=20261228-2';
import { PARTY_LINK_COLLECTIONS, governingEntityIds } from './data/repositories/party-links.js?v=20261228-2';
import { referenceGovernmentSpec } from './data/repositories/government-reference.js?v=20261228-2';

const BUILD = new URL(import.meta.url).searchParams.get('v');
// iPhone and iPad (WKWebView, viewport-fit=cover): the content may run under the notch, the Dynamic Island and the home indicator, so the iOS-only rules of theme.css (class platform-ios) keep it inside the safe area.
// Android and the web keep their layout untouched. iPadOS reports itself as a Mac with a touch screen.
try { if (/iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) document.documentElement.classList.add('platform-ios'); } catch { /* no navigator: nothing to mark */ }
// The installed app (Capacitor) carries its own copy of the game: the site cannot update it, so it never asks the site for a newer build and keeps no browser cache of its own.
// Android (WebView of the app, Chrome): the touch targets are 48 dp, on iOS 44 pt (--touch-min in theme.css).
try { if (/Android/i.test(navigator.userAgent)) document.documentElement.classList.add('platform-android'); } catch { /* no navigator: nothing to mark */ }
const NATIVE = isNativeApp();

// GitHub Pages lets browsers reuse index.html for a few minutes after a deploy. The check runs AFTER the screen is up (it never holds the first screen back, and has a time limit): if the
// page online references a newer build and nothing was touched yet, the page reloads on a URL that bypasses that cache; otherwise the next visit picks it up.
const BUILD_CHECK_TIMEOUT_MS = 4000;
async function newerBuildUrl() {
  if (NATIVE || !/^https?:$/.test(location.protocol) || navigator.onLine === false) return null;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), BUILD_CHECK_TIMEOUT_MS);
  try {
    const response = await fetch(new URL(`../index.html?build-check=${Date.now()}`, import.meta.url), { cache: 'no-store', signal: controller.signal });
    const online = (await response.text()).match(/main\.js\?v=([^"'&]+)/)?.[1];
    const url = new URL(location.href);
    if (!online || !BUILD || online === BUILD || url.searchParams.get('v') === online) return null;
    url.searchParams.set('v', online);
    return url.href;
  } catch {
    return null;
  } finally { clearTimeout(timer); }
}

// Runs `task` when the browser is idle (or after `within` ms at the latest): what the first screen does not need must not compete with it for the network and the CPU.
const whenIdle = (task, within = 3000) => (typeof requestIdleCallback === 'function' ? requestIdleCallback(task, { timeout: within }) : setTimeout(task, Math.min(within, 800)));

// Offline play (web only): a service worker keeps the game and the real data in the browser cache, then warms the data files the game has not opened yet, one at a time.
function registerOfflineCache() {
  if (NATIVE || !('serviceWorker' in navigator) || location.protocol === 'file:') return;
  navigator.serviceWorker.register(new URL('../sw.js', import.meta.url)).then(() => navigator.serviceWorker.ready).then(registration => {
    // On a metered or very slow connection the files are not downloaded ahead of time: they are kept as they are used.
    const link = navigator.connection;
    if (link?.saveData || /(^|-)2g$/.test(link?.effectiveType ?? '')) return;
    whenIdle(() => {
      // The page itself and every module and stylesheet already loaded, then the real data files.
      const loaded = performance.getEntriesByType('resource').map(entry => entry.name).filter(name => new URL(name).origin === location.origin);
      const page = new URL(location.href); page.hash = '';
      registration.active?.postMessage({ type: 'warm', build: BUILD, urls: [page.href, ...loaded, ...realDataUrls()] });
    }, 8000);
  }).catch(error => console.warn('Cache offline non disponibile:', error));
}

const root = document.querySelector('#app');
// The collections the simulated world starts from, and the institutional ones that follow once the game is open.
const WORLD_COLLECTIONS = ['parties','politicalMovements','coalitions','twoPerThousand','realPolls'];
const INSTITUTION_COLLECTIONS = ['government','politicians','politicalFigures','parliamentaryGroups',...PARTY_LINK_COLLECTIONS];
// The simulated world starts from the latest real poll (Supermedia), the documented collocazione of every force
// and, once the government data is loaded, the parties of the real majority in office. A collection that could not be
// loaded is simply empty here: the game starts anyway and says what is missing.
const reference = (governingIds = []) => ({ twoPerThousand: realDatabase.twoPerThousand ?? [], parties: realDatabase.parties ?? [], movements: realDatabase.politicalMovements ?? [], coalitions: realDatabase.coalitions ?? [], polls: realDatabase.realPolls ?? [], electoralLists: realDatabase.electoralLists ?? [], governingIds, startDate: realDatabase.manifest?.scenarioDate ?? realDatabase.manifest?.snapshotDate ?? null });
const loaded = names => names.every(name => isRealCollectionLoaded(name));
let app = null;
const refresh = () => { if (!boot.error) app?.refresh?.(); };

// What the screen can do depends on the data it has: while the index and the starting collections load, the menu is up but «Nuova partita» waits (a saved career can be resumed at once)
// (`phase` 'loading'); once the index has been read the game is usable ('ready') and whatever collection is missing is listed in the notice with «Riprova».
const boot = { phase: 'loading', error: null, institutions: false };

// The Government in office at the start (derived from the real Government and the groups of its members), the
// real majority and the verified groups of the Chambers reach the simulation once the institutional data are loaded.
async function loadInstitutions() {
  await loadRealCollectionsSettled(INSTITUTION_COLLECTIONS);
  if (loaded(INSTITUTION_COLLECTIONS)) { store.setRealReference(reference(governingEntityIds())); store.setReferenceGovernment(referenceGovernmentSpec()); }
  if (isRealCollectionLoaded('parliamentaryGroups')) store.setParliamentaryGroups(realDatabase.parliamentaryGroups ?? []);
}
// Real documents: the electoral map of 2022 (collegi, circoscrizioni, seats and results: until it arrives, or offline
// without cache, the vote uses a simplified count) and the real calendar of local and regional votes.
function loadDocuments() {
  return Promise.all([
    isRealCollectionLoaded('electoralGeography') ? null : loadRealDocument('electoralGeography').then(geography => store.setElectoralGeography(geography)).catch(error => console.warn('Mappa elettorale 2022 non disponibile:', error)),
    isRealCollectionLoaded('localElections') ? null : loadRealDocument('localElections').then(doc => store.setLocalCalendar(doc)).catch(error => console.warn('Calendario delle elezioni locali non disponibile:', error)),
    // (optional: until the ISTAT population is imported the size class of a comune is a declared fallback)
    loadOptionalRealDocument('municipalPopulation').then(doc => store.setMunicipalPopulation(doc)),
    // (optional: the geographic map of the national elections; without it the squares map is all there is)
    loadOptionalRealDocument('italyBoundaries').catch(() => null).finally(refresh)
  ]);
}
// The institutional data and the heavy documents are not needed by the first screen: they start when the browser is idle, or at once when the player opens the creator of a career (or enters
// a game), which needs them. One run only: asking again returns the same promise.
let background = null;
const loadBackground = () => background ??= Promise.all([
  // (the engines of a career: a menu without a career does not download them until the creator or a game asks)
  ensureEngines(),
  // (the institutions are what the Chambers, the Government and the relevance of the news depend on: until they have arrived, or failed, the weekly pop-up of the newsroom waits)
  loadInstitutions().catch(error => console.warn('Dati istituzionali non disponibili:', error)).finally(() => { boot.institutions = true; refresh(); }),
  loadDocuments()
]).finally(refresh);
// “Riprova” on the notice of missing data: only what is missing is requested again.
async function retryMissingData() {
  await ensureEngines();
  await loadRealDatabase();
  if (!loaded(WORLD_COLLECTIONS)) { await loadRealCollectionsSettled(WORLD_COLLECTIONS); store.setRealReference(reference(loaded(INSTITUTION_COLLECTIONS) ? governingEntityIds() : [])); }
  background = null; boot.institutions = false;
  await loadBackground();
  if (boot.phase === 'loading') { boot.phase = 'ready'; boot.error = null; }
}

function bootError(error) {
  console.error('Avvio di POLITICANDO 2026 non riuscito:', error);
  const message = String(error?.message || 'Errore di caricamento.').replace(/[&<>"']/g, char => `&#${char.charCodeAt(0)};`);
  root.innerHTML = `<main role="alert" style="max-width:760px;margin:10vh auto;padding:32px;font:16px/1.6 system-ui,sans-serif;color:inherit"><h1>POLITICANDO 2026</h1><p>La pagina è stata raggiunta, ma non è stato possibile leggere l’indice dei dati reali, necessario per controllarne l’integrità.</p><p>${message}</p><p><button type="button" data-boot-retry style="font:inherit;padding:8px 16px">Riprova</button></p><p>Se il problema continua, comunica questo messaggio.</p></main>`;
  root.querySelector('[data-boot-retry]')?.addEventListener('click', () => location.reload());
}

// The engines of a career (newsroom, regime, scenes, referendums) are a separate download (core/late-engines.js). A saved career starts it now, next to the data, and is mounted when it has arrived
// (its screens use them at once); the menu without a career is mounted at once and does not download them: the creator of a career, a game and every load of a save ask for them (loadBackground).
window.__bootPhase?.(store.hasCareer() ? 'career' : 'menu');
const enginesLoading = store.hasCareer() ? ensureEngines() : null;
function mountTheApp() {
try {
  window.__bootPhase?.('ui');
  const splash = root.querySelector('.boot-splash');
  app = mountApp(root, store, {
    bootPhase: () => boot.phase,
    // The weekly pop-up of the newsroom looks at the week once: it waits until the data that decides what is relevant (the institutions) has arrived or failed.
    popupsReady: () => boot.phase === 'ready' && boot.institutions,
    // An edit of the owner in the Admin reaches the next career at once (names, abbreviations, colours), without reloading the page.
    refreshReference: () => store.setRealReference(reference(loaded(INSTITUTION_COLLECTIONS) ? governingEntityIds() : [])),
    retryData: () => retryMissingData().finally(refresh),
    // The creator of a career and the first game need the institutions and the documents: they are asked for at once and waited for.
    needBackground: () => loadBackground(),
    openAccount
  });
  window.__politicandoBooted = true;   // the start-up guard (boot-guard.js) stops watching: the screen is mounted
  window.__bootLeave?.(splash);
} catch (error) { bootError(error); throw error; }
}
// The session of the account is read from the native vault (Keychain/Keystore) before the interface asks who is signed in: one call to the app, nothing on the web.
// A saved session that could not be restored is never passed over in silence (the game would open without account): the player is told, the restore is tried again, and going on
// without the account is a choice made with a button. Nothing of the account is erased here.
let openAccount = false;
const sessionLost = () => ['session-unreadable', 'session-missing'].includes(vaultIssue());
function sessionGate() {
  if (!sessionLost()) return null;
  return new Promise(resolve => {
    window.__politicandoBooted = true;   // the screen is up and waits for the player: not a start that failed
    const name = String(rememberedUsername() ?? '').replace(/[&<>"']/g, char => `&#${char.charCodeAt(0)};`);
    root.innerHTML = `<main class="session-gate" role="alertdialog" aria-labelledby="session-gate-title" aria-describedby="session-gate-text"><img src="./icons/logo-politicando-240.webp" alt="" width="120" height="120">
      <h1 id="session-gate-title">Sessione non ripristinata</h1>
      <p id="session-gate-text">Non sono riuscito a riaprire la sessione${name ? ` dell’account «${name}»` : ''} su questo telefono. L’account e le partite salvate non sono stati toccati.</p>
      <p class="session-gate-note" data-gate-note role="status"></p>
      <button type="button" class="primary-button cta-main" data-gate="retry">Riprova</button>
      <button type="button" class="secondary-button" data-gate="login">Accedi di nuovo</button>
      <button type="button" class="ghost-button" data-gate="guest">Continua senza account</button></main>`;
    watchTree(root);   // the screen comes before the app: the phrase book translates it here
    let done = false, busy = false;
    const leave = () => { done = true; removeEventListener('visibilitychange', again); resolve(); };
    const retry = async byHand => {
      if (done || busy) return;
      busy = true;
      const note = root.querySelector('[data-gate-note]');
      if (note && byHand) note.textContent = 'Riprovo…';
      const back = await retryRestore().catch(() => false);
      busy = false;
      if (done) return;
      if (back) leave();
      else if (note && byHand) note.textContent = 'Ancora niente. Puoi riprovare tra poco, o accedere di nuovo con nome utente e password.';
    };
    const again = () => { if (!document.hidden) retry(false); };
    addEventListener('visibilitychange', again);
    setTimeout(() => retry(false), 2500);
    root.querySelector('[data-gate="retry"]').addEventListener('click', () => retry(true));
    root.querySelector('[data-gate="login"]').addEventListener('click', () => { openAccount = true; leave(); });
    root.querySelector('[data-gate="guest"]').addEventListener('click', () => { continueWithoutSession(); leave(); });
  });
}
const sessionReady = hydrateSession().catch(() => 'local').then(sessionGate);
// A Multiplayer career (core/match-guest.js): everything it needs is loaded first, then the career comes from the server and the same pages open on it.
async function bootMatch() {
  document.documentElement.classList.add('in-match');
  await Promise.all([sessionReady, ensureEngines(), loadRealDatabase().then(() => loadRealCollectionsSettled(WORLD_COLLECTIONS))]);
  store.setRealReference(reference()); await loadBackground();
  const view = await import('./ui/match-page.js?v=20261228-2');
  await view.openMatch(store, MATCH);
  boot.phase = 'ready'; mountTheApp(); view.settle(() => refresh());
}
if (MATCH) bootMatch().catch(error => { console.error(error); bootError(error); root.querySelector('main')?.insertAdjacentHTML('beforeend', '<p><button type="button" class="secondary-button" data-match-leave>Torna al menu</button></p>'); root.querySelector('[data-match-leave]')?.addEventListener('click', leaveMatch); });
else if (store.hasCareer()) Promise.all([enginesLoading, sessionReady]).then(mountTheApp, error => { boot.error = error; bootError(error); }); else sessionReady.then(mountTheApp);

let touched = false;
for (const type of ['pointerdown', 'keydown']) addEventListener(type, () => { touched = true; }, { once: true, capture: true });

(async () => {
  if (MATCH) return;
  try {
    // The manifest is the index of the real data (counts, versions): without it no collection can be checked.
    await loadRealDatabase();
    // Every collection that arrives is loaded; a missing one does not stop the game (see realDataFailures).
    await loadRealCollectionsSettled(WORLD_COLLECTIONS);
    store.setRealReference(reference());
    if (enginesLoading) await enginesLoading;
    boot.phase = 'ready';
    refresh();
    // Without a career the menu does not need them: they start a moment after it is usable, so that what the player does first is not slowed down. A saved career is entered with them: at once.
    if (store.hasCareer()) loadBackground(); else setTimeout(() => whenIdle(() => loadBackground(), 3000), 1500);
    setTimeout(() => whenIdle(registerOfflineCache, 2000), 1500);
  } catch (error) {
    boot.error = error;
    bootError(error);
  }
})();

// The owner's shared corrections and logos (the copy kept in this browser is already in use): the answer of the server is applied when it comes, whenever that is.
refreshSharedArchive().then(changed => {
  if (!changed) return;
  refreshAdminOverrides();
  if (boot.phase === 'ready') store.setRealReference(reference(loaded(INSTITUTION_COLLECTIONS) ? governingEntityIds() : []));
  refresh();
}).catch(() => {});
// A newer build online: reload on it only if nothing has been touched yet (a game in progress is never interrupted).
newerBuildUrl().then(url => { if (url && !touched) location.replace(url); });
