// The pages of the game, loaded when they are needed. The first screen (the menu) does not need the code of Home, of the elections, of the Parliament, of the party, of the observatory, of the scenes…:
// each page renderer is here a small function with the same name and the same arguments as the real one; the first time it is called the module is imported in the background and the page shows a
// short «loading» block, then the page is drawn again with the real renderer. When a career is opened the modules are fetched in the background (`prefetchViews`), so that the first visit to a page
// is almost always instant, and the pages seen are in the cache for when the network is missing. Nothing here decides anything: it only delays the code, never the data.
import { HEMICYCLE_DEFAULTS } from './hemicycle-defaults.js?v=20261227-1';
import { ARCHIVE_COLLECTIONS } from './archive-collections.js?v=20261227-1';

export { HEMICYCLE_DEFAULTS, ARCHIVE_COLLECTIONS };

const LOADERS = {
  'action-first': () => import('./action-first.js?v=20261227-1'),
  'chart-kit': () => import('./chart-kit.js?v=20261227-1'),
  'profile-page': () => import('./profile-page.js?v=20261227-1'),
  'admin-panel': () => import('./admin-panel.js?v=20261227-1'),
  'agenda-page': () => import('./agenda-page.js?v=20261227-1'),
  'archive-hub': () => import('./archive-hub.js?v=20261227-1'),
  'diplomacy-view': () => import('./diplomacy-view.js?v=20261227-1'),
  'initiative-mode': () => import('./initiative-mode.js?v=20261227-1'),
  'referendum-mode': () => import('./referendum-mode.js?v=20261227-1'),
  'territory-page': () => import('./territory-page.js?v=20261227-1'),
  'election-night': () => import('./election-night.js?v=20261227-1'),
  'elections-hub': () => import('./elections-hub.js?v=20261227-1'),
  'hemicycle-view': () => import('./hemicycle-view.js?v=20261227-1'),
  'members-view': () => import('./members-view.js?v=20261227-1'),
  'parliament-mode': () => import('./parliament-mode.js?v=20261227-1'),
  'party-page': () => import('./party-page.js?v=20261227-1'),
  'scene-view': () => import('./scene-view.js?v=20261227-1'),
  'career-page': () => import('./career-page.js?v=20261227-1'),
  'observatory-view': () => import('./observatory-view.js?v=20261227-1'),
  'presidency-view': () => import('./presidency-view.js?v=20261227-1'),
  'real-laws': () => import('./real-laws.js?v=20261227-1'),
  'game-mode': () => import('./game-mode.js?v=20261227-1'),
  'finance-mode': () => import('./finance-mode.js?v=20261227-1'),
  'society-mode': () => import('./society-mode.js?v=20261227-1'),
  'organization-mode': () => import('./organization-mode.js?v=20261227-1'),
  'outcome-scene': () => import('./outcome-scene.js?v=20261227-1'),
  'local-mode': () => import('./local-mode.js?v=20261227-1'),
  'local-life-view': () => import('./local-life-view.js?v=20261227-1'),
  'party-archive': () => import('./party-archive.js?v=20261227-1'),
  'politician-archive': () => import('./politician-archive.js?v=20261227-1'),
  'polls-mode': () => import('./polls-mode.js?v=20261227-1'),
  'career-wizard': () => import('./career-wizard.js?v=20261227-1'),
  'rewards-page': () => import('./rewards-page.js?v=20261227-1'),
  'civic-view': () => import('./civic-view.js?v=20261227-1'),
  'country-scene-view': () => import('./country-scene-view.js?v=20261227-1'),
  'floor-view': () => import('./floor-view.js?v=20261227-1'),
  'lab-view': () => import('./lab-view.js?v=20261227-1'),
  'logo-editor-view': () => import('./logo-editor-view.js?v=20261227-1'),
  'news-view': () => import('./news-view.js?v=20261227-1'),
  'social-page': () => import('./social-page.js?v=20261227-1'),
  'talks-view': () => import('./talks-view.js?v=20261227-1'),
  'people-view': () => import('./people-view.js?v=20261227-1'),
  'plan-view': () => import('./plan-view.js?v=20261227-1'),
  'policy-mode': () => import('./policy-mode.js?v=20261227-1'),
  'regime-view': () => import('./regime-view.js?v=20261227-1'),
  'regime-people-view': () => import('./regime-people-view.js?v=20261227-1'),
  'weekly-paper': () => import('./weekly-paper.js?v=20261227-1'),
  // the manual of «Come giocare» (data/guide-manual.js): text only, needed when the guide is opened
  'tutorial': () => import('./tutorial.js?v=20261227-1'),
  'hall-view': () => import('./hall-view.js?v=20261227-1'),
  'logo-catalog': () => import('./logo-catalog.js?v=20261227-1'),
  'illustrations': () => import('./illustrations.js?v=20261227-1'),
  'guide-manual': () => import('../data/guide-manual.js?v=20261227-1'),
  // «Come giocare» (rules, paths, manual in chapters, «Chiedi al gioco»): drawn when the guide is opened
  'guide-view': () => import('./guide-view.js?v=20261227-1')
};
const modules = new Map();
const pending = new Map();
let onLoaded = () => {};
let loadedSinceDraw = false;
// The function the page redraws itself with when a module has arrived (set once by the page code).
export const setLazyRender = fn => { onLoaded = fn; };
export const lazyLoaded = name => modules.has(name);

function load(name) {
  if (modules.has(name)) return Promise.resolve(modules.get(name));
  if (!pending.has(name)) {
    pending.set(name, LOADERS[name]().then(module => { modules.set(name, module); pending.delete(name); loadedSinceDraw = true; return module; }).catch(error => { pending.delete(name); throw error; }));
  }
  return pending.get(name);
}
// A load that ends is followed by one redraw (several modules arriving together draw once).
let scheduled = false;
const settle = () => { if (scheduled) return; scheduled = true; Promise.resolve().then(() => new Promise(resolve => setTimeout(resolve, 0))).then(() => { scheduled = false; if (loadedSinceDraw) { loadedSinceDraw = false; try { onLoaded(); } catch (error) { console.error(error); } } }); };

// A module that did not arrive (a network hiccup) is asked for again, a few times, one second and a half apart: the page never stays «loading» for ever on a failure that passes.
const attempts = new Map();
function retry(name, error) {
  const count = (attempts.get(name) ?? 0) + 1;
  attempts.set(name, count);
  if (count <= 6) setTimeout(() => { try { onLoaded(); } catch { /* the next draw asks again */ } }, 1500);
  else console.error(error);
}
// The manual of the guide: the module when it is here, else null (it is fetched and the page is drawn again when it arrives).
export const guideManual = () => { const module = modules.get('guide-manual'); if (module) return module; load('guide-manual').then(settle, error => retry('guide-manual', error)); return null; };
export const LOADING_HTML = '<section class="lazy-loading" role="status" aria-busy="true" data-lazy-loading><p>Carico la pagina…</p><i></i><i></i><i></i></section>';
// A renderer that returns HTML: the real one when its module is here, otherwise the loading block (and the module is fetched).
const html = (name, fn, fallback = LOADING_HTML) => (...args) => {
  const module = modules.get(name);
  if (module) return module[fn](...args);
  load(name).then(settle, error => retry(name, error));
  return fallback;
};
// A helper that is not HTML (it can only be called once the page that uses it has been drawn): the real one when the module is here, otherwise nothing.
export const renderGuideView = html('guide-view', 'renderGuideView');
const sync = (name, fn, fallback = null) => (...args) => { const module = modules.get(name); return module ? module[fn](...args) : fallback; };

// the command bar under the hero of the eight main pages: drawn as soon as its module is here (nothing is shown in its place until then)
export const moveOnMap = sync('career-wizard', 'moveOnMap', null);
export const renderProfilePage = html('profile-page', 'renderProfilePage');
export const seatOf = sync('game-mode', 'seatOf', null);
export const renderActionFirst = html('action-first', 'renderActionFirst', '');
// the radar of the profile of a politician (ui/chart-kit.js): drawn when its module is here
export const radar = html('chart-kit', 'radar', '');
export const renderAdminPanel = html('admin-panel', 'renderAdminPanel');
export const renderAgendaPage = html('agenda-page', 'renderAgendaPage');
export const renderArchiveBody = html('archive-hub', 'renderArchiveBody');
export const renderArchiveHub = html('archive-hub', 'renderArchiveHub');
export const renderDiplomacy = html('diplomacy-view', 'renderDiplomacy');
export const renderInitiatives = html('initiative-mode', 'renderInitiatives');
export const renderReferendums = html('referendum-mode', 'renderReferendums');
export const renderTerritoryPage = html('territory-page', 'renderTerritoryPage');
export const renderElectionNight = html('election-night', 'renderElectionNight');
export const renderElectionsHub = html('elections-hub', 'renderElectionsHub');
export const renderHemicycle = html('hemicycle-view', 'renderHemicycle');
export const renderFeaturedMembers = html('members-view', 'renderFeaturedMembers', '');
export const renderParliamentPage = html('parliament-mode', 'renderParliamentPage');
export const renderRevolutionPage = html('parliament-mode', 'renderRevolutionPage');
export const renderPartyPage = html('party-page', 'renderPartyPage');
export const renderScene = html('scene-view', 'renderScene');
export const moveBeat = sync('scene-view', 'moveBeat', false);
export const syncBeats = sync('scene-view', 'syncBeats', null);
export const renderCareerPage = html('career-page', 'renderCareerPage');
export const renderObservatory = html('observatory-view', 'renderObservatory');
export const renderQuirinale = html('presidency-view', 'renderQuirinale');
// The wizard of a new career (a heavy module, only needed when one is started): the page and its helpers; the helpers are called only once the wizard is drawn, so the module is already here.
export const renderCareerWizard = html('career-wizard', 'renderCareerWizard');
export const wizardLogoPreview = sync('career-wizard', 'wizardLogoPreview', null);
export const paintWizardLogo = sync('career-wizard', 'paintWizardLogo', null);
export const paintPartyLogo = sync('career-wizard', 'paintPartyLogo', null);
export const pollScenarioOf = sync('career-wizard', 'pollScenarioOf', null);
export const removePartyCriterion = sync('career-wizard', 'removePartyCriterion', null);
// the path of the steps of a career (core/wizard-path.js, imported by the wizard module): only asked while the wizard is on screen, so its module is here
export const wizardStepsOf = (...args) => modules.get('career-wizard')?.wizardStepsOf?.(...args) ?? [];
export const altCareerDefaults = sync('career-wizard', 'altCareerDefaults', null);
export const togglePartyOrientation = sync('career-wizard', 'togglePartyOrientation', null);
export const chosenPlace = sync('career-wizard', 'chosenPlace', null);
export const PROFESSIONS = () => modules.get('career-wizard')?.PROFESSIONS ?? [];
export const renderRealLaws = html('real-laws', 'renderRealLaws', '');
export const renderPartyArchive = html('party-archive', 'renderPartyArchive');
export const renderPartyProfile = html('party-archive', 'renderPartyProfile', '');
export const renderPoliticianArchive = html('politician-archive', 'renderPoliticianArchive');
export const renderPoliticianProfile = html('politician-archive', 'renderPoliticianProfile', '');
export const renderRewardsPage = html('rewards-page', 'renderRewardsPage');
export const renderRewardNotice = html('rewards-page', 'renderRewardNotice', '');
export const renderDailyPopup = html('rewards-page', 'renderDailyPopup', '');
export const patchRewardsPage = sync('rewards-page', 'patchRewardsPage', false);
// The pages and helpers of the shell that the first screen (the menu) does not need: civic, consequences, people, regime, laboratory, plan tray, news pop-up, country scenes, policy forms, logo editor, weekly paper.
// Same arguments as the real functions; a helper that works on a form or a drawing is only called once the page that carries it has been drawn (so its module is here).
const syncOr = (name, fn, fallback) => (...args) => { const module = modules.get(name); return module ? module[fn](...args) : fallback(...args); };
export const renderCivicPage = html('civic-view', 'renderCivicPage');
export const renderConsequencesPage = html('civic-view', 'renderConsequencesPage');
export const renderCinematic = html('country-scene-view', 'renderCinematic', '');
export const renderCountryScene = html('country-scene-view', 'renderCountryScene', '');
export const renderCountrySceneLauncher = html('country-scene-view', 'renderCountrySceneLauncher', '');
export const renderOutcome = html('outcome-scene', 'renderOutcome', '');
export const isFloorOpen = sync('floor-view', 'isFloorOpen', false);
export const renderLabPage = html('lab-view', 'renderLabPage');
export const applyLabFilter = sync('lab-view', 'applyLabFilter', null);
export const labFilter = () => modules.get('lab-view')?.labFilter ?? {};
export const renderLogoEditor = html('logo-editor-view', 'renderLogoEditor', '');
export const drawLogoEditor = sync('logo-editor-view', 'drawLogoEditor', null);
export const measureBackground = syncOr('logo-editor-view', 'measureBackground', () => null);
export const panFromDrag = syncOr('logo-editor-view', 'panFromDrag', editor => editor);
export const exportLogo = async (...args) => (await load('logo-editor-view')).exportLogo(...args);
export const newsMedia = syncOr('news-view', 'newsMedia', () => null);
export const newsPopupHtml = html('news-view', 'newsPopupHtml', '');
export const popupItem = syncOr('news-view', 'popupItem', item => item);
export const renderSocialPage = html('social-page', 'renderSocialPage');
export const renderTalksPage = html('talks-view', 'renderTalksPage');
export const renderPeoplePage = html('people-view', 'renderPeoplePage');
export const renderLawCyclePage = html('people-view', 'renderLawCyclePage');
export const renderLifePage = html('people-view', 'renderLifePage');
export const PLAN_MAX = 12;   // the same number as in plan-view.js (checked by check-load-lazy)
export const planKey = syncOr('plan-view', 'planKey', op => [op.kind, op.id ?? '', op.action ?? '', op.cadreId ?? '', op.committeeId ?? ''].join('|'));
export const planConfirmLines = syncOr('plan-view', 'planConfirmLines', () => []);
export const renderPlanTray = html('plan-view', 'renderPlanTray', '');
export const renderRegimePage = html('regime-view', 'renderRegimePage');
export const renderRegimePeople = html('regime-people-view', 'renderRegimePeople');
export const renderRegimeInstitution = html('regime-people-view', 'renderRegimeInstitution');
// The tutorial (its card, its steps and its invitation), the hall of fame, the catalogue of the logos and the illustrations of the menu: needed only once the page that shows them is open.
// The helpers that work on a tutorial already on screen answer nothing until the module is here (it is, once its card has been drawn).
export const renderTutorialCard = html('tutorial', 'renderTutorialCard', '');
export const renderTutorialInvite = html('tutorial', 'renderTutorialInvite', '');
export const tutorialAction = sync('tutorial', 'tutorialAction', null);
export const tutorialState = sync('tutorial', 'tutorialState', { status: 'off', step: 0 });
export const tutorialStepsOf = (...args) => modules.get('tutorial')?.tutorialStepsOf?.(...args) ?? [];
export const tutorialContext = sync('tutorial', 'tutorialContext', null);
export const hallView = html('hall-view', 'hallView', '');
export const renderLogoCatalog = html('logo-catalog', 'renderLogoCatalog');
export const illustration = html('illustrations', 'illustration', '');
export const renderWeeklyPaper = html('weekly-paper', 'renderWeeklyPaper', '');
export const accordWarning = syncOr('policy-mode', 'accordWarning', () => '');
export const budgetPreview = syncOr('policy-mode', 'budgetPreview', () => '');
export const designFromForm = syncOr('policy-mode', 'designFromForm', () => ({}));
export const planFromForm = syncOr('policy-mode', 'planFromForm', () => ({}));
export const policyFields = syncOr('policy-mode', 'policyFields', () => '');
export const policyPreview = syncOr('policy-mode', 'policyPreview', () => '');
export const projectPreview = syncOr('policy-mode', 'projectPreview', () => '');
export const rangeText = syncOr('policy-mode', 'rangeText', () => '');
export const requestFromForm = syncOr('policy-mode', 'requestFromForm', () => ({}));
// Home is the page a career opens on: it waits for every page to be here (a short block, once), so that the pages reached from it never wait: no page is half there when the player moves around.
let prefetchDone = false;
const everyViewHere = () => prefetchDone || Object.keys(LOADERS).every(name => modules.has(name));
export const renderHeadquarters = (...args) => {
  const module = modules.get('game-mode');
  if (module && everyViewHere()) return module.renderHeadquarters(...args);
  prefetchViews().then(() => { loadedSinceDraw = true; settle(); }, error => retry('game-mode', error));
  return LOADING_HTML;
};
export const renderNewsroom = html('game-mode', 'renderNewsroom', '');
export const renderFinancePage = html('finance-mode', 'renderFinancePage');
export const renderMediaPanel = html('society-mode', 'renderMediaPanel', '');
export const renderTerritoriesPage = html('society-mode', 'renderTerritoriesPage');
export const renderAdministrationsPage = html('society-mode', 'renderAdministrationsPage');
export const renderContactsPanel = html('organization-mode', 'renderContactsPanel', '');
export const resolveInstitution = sync('local-mode', 'resolveInstitution', null);
// The pop-up of a territorial protest (after the week is closed): drawn only when a protest waits (the module is fetched then), found again by the click that answers it.
export const renderProtestOverlay = html('local-life-view', 'renderProtestOverlay', '');
export const pendingProtest = sync('local-life-view', 'pendingProtest', null);

// Fetches every page in the background (when a career is opened), all together, the pages most likely to be asked first leading: the first visit to a page is then almost always instant, and the
// modules are in the cache of the browser and of the service worker for when the network is missing.
const ORDER = ['action-first', 'game-mode', 'tutorial', 'elections-hub', 'parliament-mode', 'party-page', 'career-page', 'agenda-page', 'observatory-view', 'hemicycle-view', 'scene-view', 'election-night', 'finance-mode', 'society-mode', 'organization-mode', 'local-mode', 'local-life-view', 'diplomacy-view', 'initiative-mode', 'referendum-mode', 'presidency-view', 'archive-hub', 'members-view', 'real-laws', 'admin-panel', 'polls-mode', 'rewards-page', 'party-archive', 'politician-archive', 'career-wizard', 'civic-view', 'people-view', 'regime-view', 'regime-people-view', 'plan-view', 'news-view', 'policy-mode', 'lab-view', 'country-scene-view', 'logo-editor-view', 'floor-view', 'weekly-paper', 'chart-kit', 'guide-manual', 'guide-view', 'hall-view', 'illustrations', 'logo-catalog', 'outcome-scene', 'profile-page', 'social-page', 'talks-view', 'territory-page'];
let prefetching = null;
export function prefetchViews() {
  if (prefetching) return prefetching;
  prefetching = Promise.allSettled(ORDER.filter(name => LOADERS[name]).map(name => load(name))).then(() => { prefetchDone = true; });
  return prefetching;
}
// For tests and for a page that must be ready before it is drawn.
export const loadView = load;
