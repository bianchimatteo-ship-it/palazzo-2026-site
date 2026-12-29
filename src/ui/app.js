import { enginesReady, ensureEngines as loadEngines } from '../core/late-engines.js?v=20261228-2';
import { watchSeason } from '../core/season.js?v=20261228-2';
import { afterTranslation, autoStatus, onMissing, missingTexts, getLanguage, isEnglish, keepNames, onLanguageChange, retranslate, setAutoTranslator, setLanguage, translateTree, watchTree } from '../core/i18n.js?v=20261228-2';
import { pendingCelebration, pendingOutcome } from '../core/celebration.js?v=20261228-2';
import { isAulaOpen } from './aula-state.js?v=20261228-2';
import { fullDate, formatDate } from '../core/time.js?v=20261228-2';
import { referenceGovernmentSpec } from '../data/repositories/government-reference.js?v=20261228-2';
import * as accountApi from '../data/repositories/account-sync.js?v=20261228-2';
import { hideCareers } from '../data/repositories/career-visibility.js?v=20261228-2';
import { accountApiBase, commitRevision, isNativeApp, currentAccount, deleteAccount, probeAccountService, deleteCloudSave, downloadSave, listCloudSaves, login, logout, register, slotForCareer } from '../data/repositories/account-sync.js?v=20261228-2';
import { createSyncEngine } from '../data/repositories/sync-queue.js?v=20261228-2';
import { DATA_SOURCES, isSelectableParty } from '../data/schema.js?v=20261228-2';
import { isRealCollectionLoaded, loadRealCollections, optionalDocumentStatus, loadRealCollectionsSettled, pristineRecord, realDataFailures, realDatabase, refreshAdminOverrides } from '../data/repositories/real-data.js?v=20261228-2';
import { addAdminParty, addRoleOverride, clearAdminArchive, exportAdminArchive, importAdminArchive, loadSharedArchive, removeRoleOverride, resetRecordOverride, saveRecordOverride, setRecordField, setRecordHidden } from '../data/repositories/admin-store.js?v=20261228-2';
import { moveOnMap, renderProfilePage, PLAN_MAX, accordWarning, applyLabFilter, budgetPreview, designFromForm, drawLogoEditor, exportLogo, isFloorOpen, labFilter, measureBackground, newsMedia, newsPopupHtml, panFromDrag, planConfirmLines, planFromForm, planKey, policyFields, policyPreview, popupItem, projectPreview, rangeText, renderCinematic, renderCivicPage, renderConsequencesPage, renderCountryScene, renderCountrySceneLauncher, renderOutcome, moveBeat, syncBeats, renderLabPage, renderLawCyclePage, renderTalksPage, renderSocialPage, renderLifePage, renderLogoEditor, renderPeoplePage, renderPlanTray, renderRegimeInstitution, renderRegimePage, renderRegimePeople, requestFromForm } from './lazy-views.js?v=20261228-2';
import { renderAdminPanel } from './lazy-views.js?v=20261228-2';
import { fetchAdminReports, fetchAdminStats, saveStoreInstalls, leaveSharedSession, hasSharedSession, isAdminVerified, openSharedSession, rotateSharedCredential, publishSharedArchive, publishCatalogLogo, refreshSharedArchive, removeCatalogLogo, sharedApiUrl, sharedLogoUrl, sharedSyncStatus, verifySharedSession } from '../data/repositories/admin-sync.js?v=20261228-2';
// TEST build for Internal Testing (declared only by build-www with POLITICANDO_API_ORIGIN): a permanent label, so that nobody takes it for the store app. A store build never has the tag.
if (globalThis.document?.querySelector?.('meta[name="politicando-build"][content="test-internal"]')) document.documentElement.dataset.build = 'test';
const logoSyncApi = () => import('../data/repositories/logo-sync.js?v=20261228-2');
// the logo archive (zip import/export) is loaded the first time it is used
const logoArchiveApi = () => import('../data/repositories/logo-archive.js?v=20261228-2');
import { claimLegacyLogo, deleteLogo, discardLegacyLogo, importGuestLogo, importLogoFromUrl, listGuestLogos, listLegacyLogos, listLogoInfos, loadLogos, logoInfo, logosArePersistent, migrateLegacyLogos, onLogosChange, prepareLogo, releaseLegacyPreviews, resolveLogo, saveLogo } from '../data/repositories/personal-logos.js?v=20261228-2';
import { deputiesByRegion } from '../data/repositories/deputies.js?v=20261228-2';
import { PARTY_LINK_COLLECTIONS, forceKind, isCoalitionList, politicalForces } from '../data/repositories/party-links.js?v=20261228-2';
import { patchDom } from './dom-patch.js?v=20261228-2';
import { LOADING_HTML, altCareerDefaults, prefetchViews, radar, renderTutorialCard, tutorialAction, tutorialContext, tutorialState, tutorialStepsOf, renderActionFirst, renderScene, setLazyRender, wizardStepsOf } from './lazy-views.js?v=20261228-2';
import { createRewardsService } from './rewards-service.js?v=20261228-2';
let nightMotionLoaded = null;
const nightMotionApi = () => import('./night-motion.js?v=20261228-2').then(module => (nightMotionLoaded = module));
import { renderDiplomacy, renderInitiatives, renderReferendums, renderTerritoryPage, renderProtestOverlay, pendingProtest } from './lazy-views.js?v=20261228-2';
import { renderElectionNight } from './lazy-views.js?v=20261228-2';
import { userPartyLogo, partyLogoDataUrl } from './party-logo.js?v=20261228-2';
import { resolveMergerIdentity } from '../core/merger-identity.js?v=20261228-2';
import { validateWizardStep } from '../core/career-rules.js?v=20261228-2';
import { startDateProblem } from '../core/start-situations.js?v=20261228-2';
import { parseBirth, parseTyped } from '../core/birth-date.js?v=20261228-2';
const askApi = () => import('../core/ask-game.js?v=20261228-2');
import { avatarForGender, avatarOf, normalizeAvatar, randomAvatar } from '../core/avatar.js?v=20261228-2';
import { MATCH, leaveMatch, matchBack, waiting } from '../core/match-guest.js?v=20261228-2';
import { WELCOME_PROMO, buildInfoFromUserAgent, markCredited as markWelcomeCredited, welcomeEntry } from '../core/welcome-reward.js?v=20261228-2';
import { avatarSvg, playerPortrait } from './avatar-svg.js?v=20261228-2';
import { renderElectionsHub } from './lazy-views.js?v=20261228-2';
import { renderQuirinale } from './lazy-views.js?v=20261228-2';
import { renderCareerPage } from './lazy-views.js?v=20261228-2';
import { renderPartyPage } from './lazy-views.js?v=20261228-2';
import { renderAgendaPage } from './lazy-views.js?v=20261228-2';
import { HEMICYCLE_DEFAULTS, renderHemicycle } from './lazy-views.js?v=20261228-2';
import { renderFeaturedMembers } from './lazy-views.js?v=20261228-2';
import { renderParliamentPage } from './lazy-views.js?v=20261228-2';
import { ELECTION_MODELS } from '../data/simulation/campaign-rules.js?v=20261228-2';
import { CAREER_LEVELS } from '../data/regions.js?v=20261228-2';
import { chooseStart } from '../core/start-engine.js?v=20261228-2';
import { renderHeadquarters, renderNewsroom } from './lazy-views.js?v=20261228-2';
import { ARCHIVE_COLLECTIONS, renderArchiveBody, renderArchiveHub } from './lazy-views.js?v=20261228-2';
import { playerRoles } from '../core/roles.js?v=20261228-2';
import { areaOf } from '../data/simulation/policy-rules.js?v=20261228-2';
import { renderObservatory } from './lazy-views.js?v=20261228-2';
import { glyph } from './visuals.js?v=20261228-2';
import { identityVars, partyChip, partyIdentity, topbarParty } from './party-identity.js?v=20261228-2';
import { renderMediaPanel, renderTerritoriesPage, renderAdministrationsPage, renderRevolutionPage } from './lazy-views.js?v=20261228-2';
import { renderFinancePage } from './lazy-views.js?v=20261228-2';
import { STAFF_TASK_BY_ID } from '../data/simulation/staff-rules.js?v=20261228-2';
import { renderContactsPanel } from './lazy-views.js?v=20261228-2';
import { renderRealLaws } from './lazy-views.js?v=20261228-2';
import { realLawArea } from '../core/society-engine.js?v=20261228-2';
import { canManageParliament } from '../core/parliament-engine.js?v=20261228-2';
import { renderConfirmDialog, renderMainMenu, renderWeeklyReport, setPushSnapshot, setTranslationState, settingsView, supportContact, TOUR_STEPS } from './menu.js?v=20261228-2';
import { setForceColorOverrides } from './political-colors.js?v=20261228-2';
import { storage as localStorageApi } from '../core/storage.js?v=20261228-2';
import { loadSettings, resetSettings, saveSetting } from '../core/settings.js?v=20261228-2';
import { playSound } from './sound.js?v=20261228-2';
import { resolveInstitution } from './lazy-views.js?v=20261228-2';
import { createAppodealAdapter } from '../data/repositories/appodeal-adapter.js?v=20261228-2';
import { resolveAppodeal, APPODEAL_MODE, APPODEAL_BANNER_PAGES, APPODEAL_BANNER, APPODEAL_MREC, APPODEAL_MREC_PAGES, MREC_CLEAR, IOS_APPODEAL_ENABLED } from '../data/ads-config.js?v=20261228-2';
import { AD_REWARD, setAdRewardPoints } from '../data/simulation/reward-rules.js?v=20261228-2';
import { createAdsManager, interruptible } from '../data/repositories/ads-manager.js?v=20261228-2';
import { entitlements } from '../core/entitlements.js?v=20261228-2';
import { MODE_PRODUCTS, canStartMode, modeOfScenario, setModeRights } from '../data/mode-access.js?v=20261228-2';
import { rewardsJournal } from '../data/repositories/rewards-journal.js?v=20261228-2';
import { createBillingService } from '../data/repositories/billing-service.js?v=20261228-2';
import { createNotices } from './notices.js?v=20261228-2';
import { createMpNews } from './mp-notice.js?v=20261228-2';
import { carryScene, playUiMotion, readScene, settleRedraw, waitUnseen } from './motion-kit.js?v=20261228-2';
let enteredPage = null, enteredAt = 0, navPress = 0;
import { FINANCE_TEXT, modeGuideOf, pageAvailability, partySectionLabel, peoplePageText, peopleMode } from '../core/mode-matrix.js?v=20261228-2';
import { FORMS as STATE_FORMS, REGIME_ROLES, electoralModeOf, isScenarioStart, modeProfile, positionOf, careerFieldsOf, defaultRegimeRole, formAllows as stateFormAllows, crownText, formHasPresident, formOf as stateFormOf, regimeRoleOf, rolesOfScenario } from '../core/game-modes.js?v=20261228-2';
// the office an alternative career really holds (the Sovereign, the head of the regime, a court councillor...), shown where the classic career shows its party rank
// The video of the polls is offered only when its advantage can really apply to this career (store.adRewardBlock): otherwise the button is off and says why. The provider stays the same.
const withAdBlock = (store, snapshot) => { if (!snapshot?.ads || snapshot.ads.code === 'not-configured') return snapshot; const block = store.adRewardBlock?.(); return block ? { ...snapshot, ads: { ...snapshot.ads, available: false, code: 'not-applicable', reason: block } } : snapshot; };
const regimeRoleTitle = state => { const role = state.regime && !state.regime.ended ? state.regime.playerRole : null; const spec = REGIME_ROLES[role]; return !spec || role === 'dirigente' ? null : spec.head ? state.regime.head?.title ?? spec.label : spec.label; };
import { labAccess, refreshLabAccess, onLabAccess } from '../core/lab-access.js?v=20261228-2';
import { labItems, labPutItem, labGetItem, labDeleteItem } from '../data/repositories/account-sync.js?v=20261228-2';
import { setGrantGate, setPremiumGate } from '../core/avatar.js?v=20261228-2';
import { setSlotBonus, setArchiveScheduler, flushArchives, slotLimit } from '../core/storage.js?v=20261228-2';
import { sectionHero, chronicleLabel, chronicleText } from './sections-kit.js?v=20261228-2';
import { PROFESSIONS, chosenPlace, loadView, pollScenarioOf, removePartyCriterion, renderCareerWizard, togglePartyOrientation, paintPartyLogo, paintWizardLogo } from './lazy-views.js?v=20261228-2';
const chartTipsApi = () => import('./chart-tips.js?v=20261228-2');
let chartTips = null;
import { patchRewardsPage, renderPartyArchive, renderPartyProfile, renderPoliticianArchive, renderPoliticianProfile, renderDailyPopup, renderRewardNotice, renderRewardsPage } from './lazy-views.js?v=20261228-2';

// Modules that the first screen does not need are imported the first time they are used (the same calls, answered a moment later): the menu loads without them (check-load keeps the count).
const lazyModule = loader => { let module = null, pending = null; const load = () => (pending ??= loader().then(loaded => (module = loaded), error => { pending = null; throw error; })); load.now = () => module; return load; };
const stagePlayerApi = lazyModule(() => import('./stage-player.js?v=20261228-2'));
const stageArtApi = lazyModule(() => import('./stage-art.js?v=20261228-2'));
const radioVoiceApi = lazyModule(() => import('./radio-voice.js?v=20261228-2'));
const logoEditorCoreApi = lazyModule(() => import('../core/logo-editor.js?v=20261228-2'));
const photoStoreApi = lazyModule(() => import('../core/photo-avatar-store.js?v=20261228-2'));
const careerArchiveApi = lazyModule(() => import('../data/repositories/career-archive.js?v=20261228-2'));
const diagnosticsApi = lazyModule(() => import('../core/diagnostics.js?v=20261228-2'));
// The helpers that only a played screen needs (chart tooltips, the party logos on people, the error log) are fetched once the first screen has settled: at once with a saved career (its screens use them),
// a few seconds after the menu otherwise (check-load keeps what is downloaded at start equal to the announced graph).
let settledOnce = null, careerNow = () => true;
const settled = () => (careerNow() ? Promise.resolve() : (settledOnce ??= new Promise(resolve => setTimeout(resolve, 3000))));

// The destinations of the game, by theme. On computers the sidebar lists the eight and opens the pages of the current one; on phones the
// bar below keeps Home · Elezioni · Sondaggi · Istituzioni one tap away and “Altro” gathers everything else (the same pages, nothing twice).
// A page may carry a third element: the condition under which its entry is listed (game: a career is open; regime: an alternative scenario; lab: the server allows the Test Lab). The page belongs to its destination whatever the condition,
// so reaching it by address keeps the destination open. A page that belongs to no destination (amministrazione) is reached by its address only.
const SECTIONS = Object.freeze([
  { id: 'panoramica', label: 'Panoramica', short: 'Home', glyph: 'home', pages: [['panoramica', 'Panoramica']] },
  { id: 'carriera', label: 'Carriera', glyph: 'route', pages: [['carriera', 'Percorso'], ['calendario', 'Agenda'], ['eventi', 'Eventi'], ['vita', 'Vita personale', 'game'], ['ricompense', 'Ricompense'], ['multiplayer', 'Multiplayer']] },
  { id: 'partito', label: 'Partito', glyph: 'party', pages: [['partito', 'Il tuo partito'], ['persone', 'Persone e liste', 'game'], ['trattative', 'Trattative', 'game'], ['finanze', 'Finanze'], ['partiti-lista', 'Tutti i partiti']] },
  { id: 'elezioni', label: 'Elezioni', glyph: 'ballot', pages: [['elezioni', 'Centrale elettorale'], ['risultati', 'Risultati per territorio']] },
  { id: 'sondaggi', label: 'Sondaggi', glyph: 'chart', pages: [['sondaggi', 'Osservatorio']] },
  // the institutions of the State: assemblies, the Government, the head of State, the laws and their procedures
  { id: 'istituzioni', label: 'Istituzioni', glyph: 'building', pages: [['parlamento', 'Camere'], ['governo', 'Governo'], ['quirinale', 'Quirinale'], ['leggi', 'Leggi'], ['attuazione', 'Attuazione', 'game'], ['iniziative', 'Iniziative'], ['referendum', 'Referendum']] },
  // the country: the society, the territories and their administrations, the order in force and its transitions
  { id: 'paese', label: 'Paese', glyph: 'map', pages: [['societa', 'Società e istituzioni', 'game'], ['territori', 'Territori e amministrazioni'], ['paese', 'Cittadini e territori'], ['regime', 'Ordinamento', 'regime'], ['rivoluzione', 'Rivoluzione e transizione']], locals: true },
  { id: 'diplomazia', label: 'Diplomazia', glyph: 'globe', pages: [['diplomazia', 'Diplomazia']] },
  { id: 'informazione', label: 'Informazione', glyph: 'news', pages: [['notizie', 'Notizie'], ['social', 'Social', 'game'], ['archivio', 'Archivio'], ['politici', 'Politici']] },
  // the tools of the test site: apart from the pages of the career, listed only where the Lab is allowed
  { id: 'lab', label: 'Test Lab', glyph: 'flask', pages: [['lab', 'Test Lab', 'lab']] }
]);
// The four destinations always at hand on phones (the fifth is “Altro”).
const MOBILE_BAR = Object.freeze(['panoramica', 'elezioni', 'sondaggi', 'istituzioni']);
// The four always at hand: the ones a form of State does not have (no elections, no polls) give their place to the destinations that it does have.
const mobileBarOf = state => { const kept = MOBILE_BAR.filter(id => sectionEntries(SECTIONS.find(item => item.id === id), state).length); for (const id of ['partito', 'paese', 'carriera']) if (kept.length < MOBILE_BAR.length && !kept.includes(id) && sectionEntries(SECTIONS.find(item => item.id === id), state).length) kept.splice(1, 0, id); return kept; };
const sectionOf = page => SECTIONS.find(section => section.pages.some(([id]) => id === page)) ?? null;
const mainSectionActive = (id, page) => sectionOf(page)?.id === id;
const sectionTarget = section => section.pages[0][0];
// Comune, Provincia and Regione stay three distinct experiences: one entry for each mandate the player holds, opening that institution in Territori.
const LOCAL_KIND_LABELS = Object.freeze({ comune: 'Comune', provincia: 'Provincia', regione: 'Regione' });
// One entry for each institution (its own id), so two councils of one kind are two entries; the place is added to the label when a kind appears more than once.
const localEntries = state => { const active = (state.local?.institutions ?? []).filter(item => LOCAL_KIND_LABELS[item.kind] && item.status === 'active'); return active.map(inst => ({ page: 'territori', label: active.filter(item => item.kind === inst.kind).length > 1 ? `${LOCAL_KIND_LABELS[inst.kind]} · ${String(inst.name).replace(/^(Comune di|Provincia di|Città metropolitana di|Libero consorzio comunale di|Regione)\s*/, '')}` : LOCAL_KIND_LABELS[inst.kind], scroll: `istituzione-${inst.id}`, kind: inst.kind, inst: inst.id })); };
// The pages of a destination, as entries {page, label, scroll?}: Territori adds the institutions of the player.
const PAGE_CONDITIONS = Object.freeze({ game: state => Boolean(state.game), regime: state => Boolean(state.regime || state.rise || (state.game && !MATCH && (canStartMode('monarchia-assoluta').ok || canStartMode('crisi-di-regime').ok))), lab: () => labAccess().allowed });
// The institutions speak the language of the regime in the ALTERNATIVA family: a crown has a Crown (not a Quirinale), a regime has its summit and its apparatus, a republic in crisis has a Government in crisis. The pages and their
// functions are the same (they stay usable); what changes is how the world calls them and what the page says about them. The Classic family never changes: the names of the Italian institutions stay.
const REGIME_SKINS = Object.freeze({
  'monarchia-costituzionale': { quirinale: { label: 'La Corona', title: 'La Corona', eyebrow: 'ISTITUZIONI · IL SOVRANO', intro: 'Il Sovrano, la dinastia e il Consiglio della Corona: poteri di garanzia, nomine e successione.' }, governo: { label: 'Governo del Sovrano', title: 'Governo del Sovrano', eyebrow: 'IL GOVERNO · FIDUCIA DEL PARLAMENTO', intro: 'Il Governo risponde al Parlamento e regge sotto la Corona.' } },
  'monarchia-assoluta': { quirinale: { label: 'Corona e Corte', title: 'Corona e Corte', eyebrow: 'ISTITUZIONI · IL SOVRANO', intro: 'Il Sovrano governa: la Corte, il Consiglio reale, i decreti e la successione.' }, governo: { label: 'Ministri del Sovrano', title: 'Ministri del Sovrano', eyebrow: 'IL GOVERNO · NOMINA REALE', intro: 'I ministri sono nominati dal Sovrano e rispondono alla Corona.' }, parlamento: { label: 'Assemblee consultive', title: 'Assemblee consultive', eyebrow: 'ISTITUZIONI · LE ASSEMBLEE', intro: 'Assemblee con poteri limitati: il Sovrano ascolta e decide.' } },
  dittatura: { quirinale: { label: 'Vertice del regime', title: 'Vertice del regime', eyebrow: 'ISTITUZIONI · IL CAPO DEL REGIME', intro: 'Chi comanda, gli apparati che lo sostengono e i limiti del suo potere.' }, governo: { label: 'Governo e apparati', title: 'Governo e apparati', eyebrow: 'IL GOVERNO · AGLI ORDINI DEL CAPO', intro: 'Ministeri e apparati eseguono la linea del regime.' }, parlamento: { label: 'Assemblea del regime', title: 'Assemblea del regime', eyebrow: 'ISTITUZIONI · L’ASSEMBLEA', intro: 'Un’assemblea che registra le decisioni del regime.' } },
  'regime-autoritario': { quirinale: { label: 'Vertice del regime', title: 'Vertice del regime', eyebrow: 'ISTITUZIONI · LA PRESIDENZA DEL REGIME', intro: 'Chi guida il regime, gli apparati e il consenso controllato.' }, governo: { label: 'Governo e apparati', title: 'Governo e apparati', eyebrow: 'IL GOVERNO · LINEA DEL REGIME', intro: 'Il Governo gestisce il Paese dentro i confini decisi dal regime.' } , parlamento: { label: 'Assemblea controllata', title: 'Assemblea controllata', eyebrow: 'ISTITUZIONI · L’ASSEMBLEA', intro: 'Quattrocento seggi riempiti dalle consultazioni del regime: chi c’è, e quanto conta.' } },
  'repubblica-in-crisi': { quirinale: { label: 'Quirinale in crisi', title: 'Quirinale in crisi', eyebrow: 'ISTITUZIONI · UN COLLE SOTTO PRESSIONE', intro: 'Il Colle, le istituzioni e i vertici militari mentre una svolta si avvicina.' }, governo: { label: 'Governo in crisi', title: 'Governo in crisi', eyebrow: 'IL GOVERNO · TENUTA DELLE ISTITUZIONI', intro: 'Un Governo che deve reggere mentre la crisi si aggrava.' } }
});
const regimeSkin = (state, page) => {
  if (!state?.regime || state.regime.ended) return null;
  const form = state.regime.form;
  const own = REGIME_SKINS[form]?.[page] ?? null;
  if (page === 'persone') return peoplePageText(form) ? { ...(own ?? {}), ...peoplePageText(form) } : own;
  if (page === 'finanze' && peopleMode(form) === 'regime') return { ...(own ?? {}), ...FINANCE_TEXT };
  return own;
};
const sectionEntries = (section, state) => [...section.pages.filter(([, , when]) => !when || PAGE_CONDITIONS[when]?.(state)).filter(([page]) => !state.game || pageAvailability(stateFormOf(state), page).ok).map(([page, label]) => ({ page, label, ...(page === 'paese' ? { scroll: 'il-paese' } : {}) })), ...(section.locals ? localEntries(state) : [])].map(entry => ({ ...entry, label: regimeSkin(state, entry.page)?.label ?? entry.label }));
// “Altro” on phones is the sidebar of the computer, entry by entry: the same sections in the same order with the same names and the same pages (SECTIONS and sectionEntries are the one source of both),
// then Profilo and Impostazioni, which the sidebar keeps at the bottom. A section with more than one page is an accordion (one open at a time, the section of the current page first), one with a single
// page is a direct button, exactly as on the computer. Nothing is added, left out or repeated; every section has its own colour and icon.
const SHEET_BOTTOM = Object.freeze([{ id: 'profilo', label: 'Profilo', glyph: 'person', pages: [['profilo', 'Profilo']] }, { id: 'impostazioni', label: 'Impostazioni', glyph: 'settings', pages: [['impostazioni', 'Impostazioni']] }]);
const SHEET_GROUPS = Object.freeze([...SECTIONS, ...SHEET_BOTTOM]);
// The destination «Partito» is the one of the organisations of the regime where there are no free parties (one source for the sidebar, the phone bar and the sheet).
const sectionLabelled = (section, state) => section.id === 'partito' && state.game && partySectionLabel(stateFormOf(state)) ? { ...section, label: partySectionLabel(stateFormOf(state)) } : section;
const sheetItems = (group, state) => group.locals !== undefined || SECTIONS.includes(group) ? sectionEntries(group, state) : group.pages.map(([page, label]) => ({ page, label }));
// What the tutorial's examples quote from the game being played (nothing is saved or changed by showing them).
const tutorialFacts = state => {
  const funds = state.game?.finance?.funds ?? state.game?.finance?.balance;
  const party = (state.dataset?.parties ?? []).find(item => item.id === (state.career?.partyId ?? state.game?.partyId));
  const next = (state.game?.electionCalendar ?? state.game?.calendar ?? []).find?.(item => item?.date >= state.clock?.currentDate);
  return tutorialContext(state, { role: state.game?.party?.rankTitle ?? '', party: party?.name ?? '', funds: Number.isFinite(funds) ? `${Math.round(funds).toLocaleString('it-IT')} €` : '—', nextElection: next?.label ? `${next.label} (${next.date})` : '' });
};
const mobileSheet = (state, lastSaved, territory) => {
  const page = state.ui.activePage;
  const groups = SHEET_GROUPS.map(group => ({ group: sectionLabelled(group, state), items: sheetItems(group, state) })).filter(({ items }) => items.length);
  const current = groups.find(({ items }) => items.some(item => entryOn(item, items, page, territory)))?.group.id ?? null;
  const itemHtml = (entry, items) => `<button type="button" class="sheet-item ${entryOn(entry, items, page, territory) ? 'active' : ''}" data-sheet-label="${entry.label}" ${entryAttrs(entry)}>${entry.label}</button>`;
  const body = groups.map(({ group, items }) => items.length > 1
    ? `<details class="sheet-group" data-sec="${group.id}" data-sheet-group="${group.id}"${group.id === current ? ' open' : ''}><summary><span class="sheet-group-icon">${icon(group.glyph, 18)}</span><span class="sheet-group-text"><strong>${group.label}</strong><small>${items.map(item => item.label).join(' · ')}</small></span><span class="sheet-group-count">${items.length}</span></summary><div class="mobile-sheet-grid">${items.map(entry => itemHtml(entry, items)).join('')}</div></details>`
    : `<div class="sheet-group is-direct" data-sec="${group.id}" data-sheet-group="${group.id}"><button type="button" class="sheet-item sheet-direct ${entryOn(items[0], items, page, territory) ? 'active' : ''}" data-sheet-label="${group.label}" ${entryAttrs(items[0])}><span class="sheet-group-icon">${icon(group.glyph, 18)}</span><strong>${group.label}</strong></button></div>`).join('');
  return `<div class="mobile-sheet" id="mobile-sheet" data-mobile-sheet hidden><div class="mobile-sheet-panel" role="dialog" aria-modal="true" aria-label="Altro: tutte le sezioni"><div class="mobile-sheet-head"><strong>Altro</strong><button type="button" class="icon-button" data-mobile-close aria-label="Chiudi">×</button></div><label class="sheet-search"><span class="visually-hidden">Cerca una pagina</span><input type="search" data-sheet-search placeholder="Cerca una pagina…" autocomplete="off" enterkeyhint="search" /></label><p class="sheet-empty" data-sheet-empty hidden>Nessuna pagina corrisponde.</p>${body}<div class="mobile-sheet-status"><span class="save-dot"></span>${lastSaved}</div>${supportContact('sheet-support')}</div></div>`;
};
const entryActive = (entry, page, territory = {}) => page === entry.page && (!entry.kind || (territory.localInst ? territory.localInst === entry.inst || territory.localInst === entry.kind : false));
// An entry is current when it is its page, or, in Territori, the institution that is open ("Il Paese" is current while none is chosen).
const entryOn = (entry, entries, page, territory = {}) => entry.kind ? entryActive(entry, page, territory) : entry.page === page && !entries.some(other => other.kind && entryActive(other, page, territory));
const entryAttrs = entry => `data-nav="${entry.page}"${entry.scroll ? ` data-scroll="${entry.scroll}"` : ''}`;
// Addresses that point to a destination or to an institution rather than to a page.
const PAGE_ALIASES = Object.freeze({ istituzioni: 'parlamento', informazione: 'notizie', comune: 'territori', provincia: 'territori', regione: 'territori' });
const pages = {
  panoramica: { title: 'Home', eyebrow: 'LA TUA PARTITA', intro: 'Una carriera nella politica italiana' },
  profilo: { title: 'Profilo', eyebrow: 'IL TUO POLITICO', intro: 'La persona e i numeri della tua carriera.' },
  carriera: { title: 'Carriera', eyebrow: 'IL TUO PERCORSO', intro: 'Costruisci la tua presenza, un incarico alla volta.' },
  partito: { title: 'Il tuo partito', eyebrow: 'APPARTENENZA', intro: 'Relazioni, linea politica e peso nel partito.' },
  calendario: { title: 'Agenda', eyebrow: 'IL TUO TEMPO', intro: 'Appuntamenti e momenti da tenere d’occhio.' },
  elezioni: { title: 'Elezioni', eyebrow: 'CENTRALE ELETTORALE', intro: 'Calendario, candidatura, campagna, avversari e risultati: la competizione elettorale in un solo posto.' },
  sondaggi: { title: 'Sondaggi', eyebrow: 'OPINIONE PUBBLICA', intro: 'Quadro elettorale, istituti, territori, partiti e opinione pubblica della simulazione.' },
  territori: { title: 'Le mie amministrazioni', eyebrow: 'GLI ENTI IN CUI HAI UN MANDATO', intro: 'Incarichi, consiglio e bilancio.' },
  paese: { title: 'Cittadini e paese', eyebrow: 'IL PAESE, I SERVIZI E L’UMORE', intro: 'Fiducia, economia e servizi.' },
  finanze: { title: 'Finanze', eyebrow: 'BILANCI E RISORSE', intro: 'Entrate, spese, budget e tesoreria del partito.' },
  parlamento: { title: 'Parlamento', eyebrow: 'ISTITUZIONI · LE CAMERE', intro: 'Seggi, gruppi e lavori parlamentari.' },
  governo: { title: 'Governo', eyebrow: 'PALAZZO CHIGI', intro: 'Composizione, agenda e approvazione dell’esecutivo.' },
  diplomazia: { title: 'Diplomazia', eyebrow: 'ESTERI · UNIONE EUROPEA', intro: 'Rapporti con gli altri Paesi, vertici, negoziati, trattati e crisi internazionali: cosa decidi e che cosa lascia.' },
  quirinale: { title: 'Quirinale', eyebrow: 'ISTITUZIONI · PRESIDENTE DELLA REPUBBLICA', intro: 'Il Colle: chi lo occupa, quanto credito ha, che cosa può fare e come si elegge il successore.' },
  leggi: { title: 'Leggi', eyebrow: 'ITER LEGISLATIVO', intro: 'Proposte, commissioni e provvedimenti.' },
  iniziative: { title: 'Iniziative', eyebrow: 'CITTADINI · FIRME', intro: 'Iniziative legislative popolari (50.000 firme) e raccolte firme referendarie: testo, organizzazione, deposito e fase parlamentare.' },
  risultati: { title: 'Risultati per territorio', eyebrow: 'ELEZIONI · REGIONI, PROVINCE, COMUNI', intro: 'Il voto simulato della partita letto per regione, provincia e comune: ricerca, filtri, confronto tra consultazioni.' },
  lab: { title: 'Test Lab', eyebrow: 'SOLO SITO DI PROVA', intro: 'Strumenti di prova: tempo, risorse, indicatori, regime, scenari salvati e Director Mode. Visibile solo sul sito di prova e agli account autorizzati dal server.' },
  societa: { title: 'Società e istituzioni', eyebrow: 'ISTITUZIONI · SOCIETÀ CIVILE', intro: 'Gruppi di pressione, pubblica amministrazione, media, giustizia e benessere del territorio: le parti della società che rispondono alle tue scelte.' },
  cruscotto: { title: 'Cruscotto delle conseguenze', eyebrow: 'ISTITUZIONI · CONSEGUENZE', intro: 'Fiducia, soddisfazione, benessere, capitale politico e stabilità: come si sono mossi e che cosa li ha mossi.' },
  persone: { title: 'Persone e liste', eyebrow: 'PARTITO · POLITICI E LISTE', intro: 'I politici del partito con le loro ambizioni, i loro rapporti con te e la memoria di ciò che hai fatto; le liste per le elezioni.' },
  social: { title: 'Social', eyebrow: 'INFORMAZIONE · I TRE SOCIAL', intro: 'I tre social del gioco, il tuo profilo e le immagini da condividere.' },
  trattative: { title: 'Trattative', eyebrow: 'PARTITO · ACCORDI E CONCESSIONI', intro: 'Tratta con partiti, gruppi parlamentari e politici: proposte, richieste, controproposte e accordi da rispettare.' },
  attuazione: { title: 'Attuazione delle leggi', eyebrow: 'ISTITUZIONI · DALL’APPROVAZIONE AI RISULTATI', intro: 'Promulgazione, decreti attuativi, attuazione e risultati: che cosa succede a una legge dopo il voto.' },
  vita: { title: 'Vita personale', eyebrow: 'CARRIERA · FACOLTATIVA', intro: 'Famiglia, salute, stress e amici: una parte facoltativa della carriera, che puoi accendere e spegnere.' },
  regime: { title: 'Regime', eyebrow: 'ISTITUZIONI · SCENARIO ALTERNATIVO', intro: 'La forma di Stato, chi detiene il potere, legittimità, dissenso e opposizione: le decisioni del regime e le loro conseguenze.' },
  rivoluzione: { title: 'Rivoluzione', eyebrow: 'ISTITUZIONI · CAMBIO RADICALE', intro: 'La tensione del Paese, i requisiti per promuovere un cambio radicale istituzionale, probabilità, rischi e cronologia.' },
  referendum: { title: 'Referendum', eyebrow: 'ISTITUZIONI · ART. 75 E 138', intro: 'Il referendum abrogativo e quello costituzionale: richiesta, controlli, campagna, quorum, voto e conseguenze.' },
  eventi: { title: 'Eventi', eyebrow: 'CRONACA POLITICA', intro: 'Gli eventi che scandiscono la vita pubblica.' },
  ricompense: { title: 'Ricompense', eyebrow: 'IL TUO TEMPO DI GIOCO', intro: 'La ricompensa giornaliera, il tempo di gioco e i video premiati.' },
  multiplayer: { title: 'Multiplayer', eyebrow: 'MULTIPLAYER', intro: 'Sfide fra due giocatori, separate dalla carriera.' },
  notizie: { title: 'Notizie', eyebrow: 'REDAZIONE · SIMULATA', intro: 'Cronaca politica, articoli, storie e testate, con il tuo diario.' },
  politici: { title: 'Politici', eyebrow: 'PERSONE', intro: 'Profili e incarichi nel panorama politico.' },
  'partiti-lista': { title: 'Partiti', eyebrow: 'ORGANIZZAZIONI', intro: 'Partiti e movimenti reali del registro.' },
  archivio: { title: 'Archivio', eyebrow: 'DATI REALI VERIFICATI', intro: 'Partiti, parlamentari, gruppi, governo, leggi e territori reali, consultabili senza uscire dal gioco.' },
  impostazioni: { title: 'Impostazioni', eyebrow: 'PREFERENZE', intro: 'Audio, interfaccia, salvataggi, loghi e dati di gioco.' },
  amministrazione: { title: 'Amministrazione', eyebrow: 'RISERVATO AL PROPRIETARIO', intro: 'Correzioni ai dati di partiti e politici.' }
};
const icon = (name, size = 20) => {
  const paths = { globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.2 3 14.8 0 18M12 3c-3 3.2-3 14.8 0 18"/>', flask: '<path d="M9 3h6M10 3v6L4.5 19a1.5 1.5 0 0 0 1.3 2h12.4a1.5 1.5 0 0 0 1.3-2L14 9V3"/><path d="M7 15h10"/>', bag: '<path d="M5 8h14l-1 12H6z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>', crown: '<path d="m3 8 4.5 4L12 5l4.5 7L21 8l-2 11H5z"/><path d="M5 19h14"/>', map: '<path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2z"/><path d="M9 4v14M15 6v14"/>', wallet: '<path d="M4 7h15a1 1 0 0 1 1 1v11H5a1 1 0 0 1-1-1z"/><path d="m4 7 11-4 1 4M16 13h4"/>', arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>', plus: '<path d="M12 5v14M5 12h14"/>', chevron: '<path d="m9 18 6-6-6-6"/>', save: '<path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2Z"/><path d="M17 21v-8H7v8M7 3v5h8"/>', calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 11h18"/>', home: '<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-6v-7h-4v7H4a1 1 0 0 1-1-1z"/>', route: '<circle cx="6" cy="18" r="2"/><circle cx="18" cy="6" r="2"/><path d="M8 18h4a3 3 0 0 0 3-3V9a3 3 0 0 1 3-3"/>', party: '<path d="M4 5h16v14H4zM8 9h8M8 13h5"/>', ballot: '<path d="M5 4h14v17H5zM8 8l1.5 1.5L12 7M8 14l1.5 1.5L12 13M14 9h2M14 15h2"/>', building: '<path d="M3 21h18M5 21V7l7-4 7 4v14M9 21v-5h6v5M9 9h.01M15 9h.01M9 12h.01M15 12h.01"/>', chart: '<path d="M4 19V5M4 19h17M8 15l4-4 3 2 5-6"/>', person: '<circle cx="12" cy="8" r="4"/><path d="M5 21a7 7 0 0 1 14 0"/>', settings: '<circle cx="12" cy="12" r="3"/><path d="M10.27 4.80L10.72 2.49L13.28 2.49L13.73 4.80A7.4 7.4 0 0 1 15.87 5.69L17.82 4.37L19.63 6.18L18.31 8.13A7.4 7.4 0 0 1 19.20 10.27L21.51 10.72L21.51 13.28L19.20 13.73A7.4 7.4 0 0 1 18.31 15.87L19.63 17.82L17.82 19.63L15.87 18.31A7.4 7.4 0 0 1 13.73 19.20L13.28 21.51L10.72 21.51L10.27 19.20A7.4 7.4 0 0 1 8.13 18.31L6.18 19.63L4.37 17.82L5.69 15.87A7.4 7.4 0 0 1 4.80 13.73L2.49 13.28L2.49 10.72L4.80 10.27A7.4 7.4 0 0 1 5.69 8.13L4.37 6.18L6.18 4.37L8.13 5.69A7.4 7.4 0 0 1 10.27 4.80 Z"/>', close: '<path d="m18 6-12 12M6 6l12 12"/>', spark: '<path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z"/>', archive: '<path d="M3 4h18v4H3zM5 8v12h14V8M10 12h4"/>', menu: '<path d="M4 6h16M4 12h16M4 18h16"/>', news: '<path d="M5 4h11v16H6a1 1 0 0 1-1-1zM16 8h3v11a1 1 0 0 1-1 1h-2M8 8h5M8 12h5M8 16h3"/>' };
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name] ?? ''}</svg>`;
};
const esc = (s = '') => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

// The editorial band above the top bar: it carries the safe area (status bar / notch) on every platform and uses it for a discreet line of context from the game (role and place on the left, the next vote on the right): no navigation, no duplicated controls.
function topBand(state, party, career) {
  const game = state.game;
  // under a form of State without free elections the band says the role in the regime and the form, never a «next vote» that cannot happen
  const form = game ? stateFormOf(state) : null;
  const noVote = form && electoralModeOf(form) !== 'libere';
  const role = (game && regimeRoleTitle(state)) || game?.party?.rankTitle || '';
  const next = noVote ? null : (game?.elections ?? []).filter(item => item.status !== 'held' && item.electionDate).sort((a, b) => a.electionDate.localeCompare(b.electionDate))[0];
  const left = career && game ? [role, noVote && !stateFormAllows(form, 'parties') ? null : party?.name].filter(Boolean).join(' · ') || 'Carriera politica' : 'Politicando 2026';
  const right = next ? `Prossimo voto · ${formatDate(next.electionDate, { day: 'numeric', month: 'short', year: 'numeric' })}` : noVote ? `${STATE_FORMS[form]?.label ?? form} · ${electoralModeOf(form) === 'controllate' ? 'consultazioni controllate' : 'nessuna elezione libera'}` : 'Simulazione in corso';
  return `<div class="top-band" aria-hidden="true"><span class="top-band-left">${esc(left)}</span><span class="top-band-right"><i class="top-band-dot"></i>${esc(right)}</span></div>`;
}
const sourceLabel = source => source === DATA_SOURCES.REAL ? 'Dato reale' : source === DATA_SOURCES.USER ? 'Creato da te' : 'Simulazione';
const partyName = party => party?.officialName ?? party?.name ?? '';
const partyDescription = party => party?.source === DATA_SOURCES.REAL ? (party.factualDescription || 'Descrizione non disponibile nelle fonti consultate.') : (party?.description || 'Partito di simulazione.');

const pageFromHash = () => {
  const id = decodeURIComponent(globalThis.location?.hash?.replace(/^#\/?/, '') ?? '');
  return pages[id] ? id : PAGE_ALIASES[id] ?? null;
};
function setHash(page, replace = false) {
  if (!globalThis.location || !globalThis.history || pageFromHash() === page) return;
  if (replace) history.replaceState(null, '', `#${page}`);
  else history.pushState(null, '', `#${page}`);
}

// Real data that could not be loaded, in words the player understands (the notice of missing data).
const DATA_LABELS = { manifest: 'indice dei dati reali', parties: 'partiti', politicalMovements: 'movimenti politici', coalitions: 'coalizioni', twoPerThousand: '2×1000', realPolls: 'sondaggio reale', government: 'governo', politicians: 'parlamentari', politicalFigures: 'figure politiche', parliamentaryGroups: 'gruppi parlamentari', groupMemberships: 'appartenenze ai gruppi', chambers: 'Camere', partyLeaderships: 'incarichi di partito', territorialUnits: 'province e città metropolitane (ISTAT)', municipalities: 'comuni (ISTAT)', electoralGeography: 'mappa elettorale 2022', localElections: 'calendario delle elezioni locali' };
const dataLabel = name => DATA_LABELS[name] ?? name;
// What the Career Wizard needs: the ISTAT list first (the comune is compulsory), then parties, groups and people.
const WIZARD_TERRITORY = ['territorialUnits', 'municipalities'];
const WIZARD_COLLECTIONS = [...WIZARD_TERRITORY, 'parties', 'politicalMovements', 'coalitions', 'parliamentaryGroups', 'groupMemberships', 'chambers', 'partyLeaderships', 'politicalFigures', 'politicians'];

// A horizontal strip of tabs that does not fit (phone widths) says so: a soft fade on the edge where there is more to scroll to (the classes has-more-left / has-more-right, drawn in src/sections.css). It is
// updated after every draw, on scroll and on resize; the selected tab is kept in view by the redraw itself (check-hscroll-menus).
const TAB_STRIPS = '.sx-tabs, .gov-nav, .section-tabs';
export function fadeScrollableTabs(scope) {
  const strips = [...(scope?.querySelectorAll?.(TAB_STRIPS) ?? [])].map(strip => ({ strip, room: strip.scrollWidth - strip.clientWidth, left: strip.scrollLeft }));
  for (const { strip, room, left } of strips) { strip.classList.toggle('has-more-right', room > 2 && left < room - 2); strip.classList.toggle('has-more-left', room > 2 && left > 2); }
}
export function mountApp(root, store, { retryData = null, refreshReference = null, bootPhase = () => 'ready', needBackground = null, popupsReady = () => true, openAccount = false } = {}) {
  careerNow = () => Boolean(store.hasCareer?.());
  // The data the first screen does not need (institutions, heavy documents) starts when the browser is idle; a career being created or entered asks for it at once.
  const askBackground = () => { try { return Promise.resolve(needBackground?.()).catch(() => null); } catch { return Promise.resolve(); } };
  const dataLoading = () => bootPhase() === 'loading';
  let wizard = null;
  const homeWheel = { user: null, at: 0, data: null };   // the last answer on the wheel (readHomeWheel): here because the opening page is drawn before the services below exist
  // Reassigned once the ad manager exists (below); a plain no-op until then so `render()` can call it unconditionally
  // from its very first invocation (createCareer and other early store mutations render before that point).
  let syncBanner = () => {};
  // The election night (election-night.js): the tab and the territory chosen are only of the screen; the night itself lives in the career (state.night).
  let nightTab = 'diretta', nightArea = null;
  store.setElectionNightLive?.(true);
  // Loading of the wizard's real data: 'loading', 'ready' or 'error' (with the collections that failed).
  const wizardData = { status: 'idle', failed: [] };
  // The ISTAT list the new career starts from (regions, supra-municipal units, comuni).
  const wizardTerritory = () => realDatabase.municipalities?.length && realDatabase.territorialUnits?.length ? { units: realDatabase.territorialUnits ?? [], municipalities: realDatabase.municipalities, boundaries: realDatabase.italyBoundaries ?? null, sourceUrl: realDatabase.manifest?.territorialSource?.url ?? null, sourceName: realDatabase.manifest?.territorialSource?.name ?? null } : null;
  // What the wizard shows while the ISTAT list is missing: still loading, or failed (with “Riprova”).
  const wizardTerritoryView = () => wizardTerritory() ?? { status: wizardData.failed.some(item => WIZARD_TERRITORY.includes(item.name)) ? 'error' : 'loading', error: wizardData.failed.find(item => WIZARD_TERRITORY.includes(item.name))?.message ?? '' };
  // Another region means another list of comuni: the choice starts again there.
  const wizardRegion = region => ({ region, territorialUnit: '', municipality: '', municipalityCode: '', municipalityQuery: '', municipalityLimit: 40, provinceCode: '', provinceName: '', provinceType: '', errors: [] });
  const wizardDataStatus = () => ({ loading: wizardData.status === 'loading', failed: wizardData.failed.filter(item => !WIZARD_TERRITORY.includes(item.name)).map(item => dataLabel(item.name)) });
  let toastTimer;
  // The short notices (notices.js): one at a time, the important ones never covered by the ordinary ones; each stays for its own time, counted from when it appeared (a redraw neither starts it again nor
  // keeps it over the text), and all of them can be read again in Informazione › Avvisi. A notice of the last visit does not come back with a reload.
  const notices = createNotices();
  if (store.getState().ui?.toast) store.getState().ui.toast = null;
  const noticeScope = () => store.getState().career?.id ?? 'nessuna';
  const toastHtml = state => {
    const notice = notices.take(state.ui.toast, { week: state.game?.week?.index ?? 0, date: state.clock?.currentDate ?? null, page: state.ui.activePage, career: noticeScope(), length: settings.toastLength });
    return notice && (settings.toasts === 'on' || notice.critical) ? `<div class="toast ${notice.critical ? 'is-critical' : ''}" role="${notice.critical ? 'alert' : 'status'}">${notice.critical ? glyph('alert', 17) : icon('spark', 17)}<span>${esc(notice.text)}</span><button type="button" data-toast-close aria-label="Chiudi l’avviso"><span aria-hidden="true">×</span></button></div>` : '';
  };
  const settleToast = () => {
    const state = store.getState(), next = notices.current();
    if (!next && state.ui.toast) state.ui.toast = null;
    const shown = root.querySelector?.('.toast'), html = toastHtml(state);
    if (shown) { if (html) shown.outerHTML = html; else shown.remove?.(); }
    if (next) armToast();
  };
  const armToast = () => { clearTimeout(toastTimer); const left = notices.left(); if (left === null) return; toastTimer = setTimeout(settleToast, left + 10); };
  // The logo editor (crop, ratio, zoom, transparency, dominant colour) for the party made in the wizard.
  let logoEditor = null;
  let logoEditorImage = null;
  let logoEditorUrl = null;
  let logoDrag = null;
  // The personal catalog of logos (Menu → Loghi dei partiti): what the player is looking at and the image waiting to be saved.
  const logoCatalog = { query: '', page: 1, selectedId: null, pending: null, error: '', notice: '', busy: '', urlDraft: '', loading: false, legacy: [], persistent: true, guest: [], conflicts: [], sync: null, syncing: false, archive: { plan: null, busy: '', progress: null, error: '', notice: '', replacedCount: 0, outcome: null } };
  const catalog = {
    partyQuery:'', partyPresence:'all', partyType:'all', partyLevel:'all', partyRegion:'all', partyStatus:'all', partyElection:'all', partySort:'name', partyPage:1,
    politicianQuery:'', politicianChamber:'all', politicianParty:'all', politicianGroup:'all', politicianPage:1,
    selectedPoliticianId:null, selectedPartyId:null, profileLoading:false, loadingPage:null, errors:{}, loadTicket:0
  };
  const admin = { tab: 'partiti', query: '', linkQuery: '', chamber: 'all', partyId: null, politicianId: null, message: '', listPage: 1, partyFilter: 'tutti', creating: false, checking: false };
  const territory = { measure: 'satisfaction', region: null, localSeat: null, localQuery: '', localInst: null, localSection: null, level: null, dashView: 'sintesi', dashPeriod: '26', dashRegion: '', dashGroup: '', dashSort: 'critici', dashWeak: 'no', dashArea: '', dashDemo: 'anziani', dashInd: 'economia' };
  const archive = { tab: 'partiti' };
  // Tabs and filters of the sections survive redraws and navigation; they are kept in this browser (per viewer).
  const VIEWS_KEY = 'politicando.views.v1';
  const views = { newsFilter: 'giornale', timelineFilter: 'tutto', tabs: {}, ...(() => { try { const saved = JSON.parse(localStorage.getItem(VIEWS_KEY) ?? '{}'); return saved && typeof saved === 'object' ? saved : {}; } catch { return {}; } })() };
  views.tabs = views.tabs && typeof views.tabs === 'object' ? views.tabs : {};
  views.filters = views.filters && typeof views.filters === 'object' ? views.filters : {};
  views.hemicycle = { ...HEMICYCLE_DEFAULTS, ...(views.hemicycle && typeof views.hemicycle === 'object' ? views.hemicycle : {}) };
  const saveViews = () => { try { localStorage.setItem(VIEWS_KEY, JSON.stringify(views)); } catch { /* a convenience: the page works without it */ } };
  // A section tab is remembered together with its context (for Elezioni: the campaign and its status), so that a new
  // campaign or a vote brings the player back to the right place instead of a stale tab.
  const sectionContext = (name, state) => name === 'elezioni' ? `${state.campaign?.id ?? 'nessuna'}|${state.campaign?.status ?? 'nessuna'}` : 'sempre';
  const tabFor = (name, state) => { const saved = views.tabs[name]; return saved && saved.context === sectionContext(name, state) ? saved.value : null; };
  // The game opens on its main menu, never straight on the dashboard.
  const menu = { open: !MATCH, view: matchBack() ? 'multiplayer' : 'home', error: '', localStart: false };
  let rewardsApi = null;
  // Player account: the running career is kept online after each save and can be recovered on any device.
  // status: 'none' (no service for this copy of the game), 'checking', 'available' or 'unreachable'. An address alone
  // is not enough: the service is asked (probeAccount) before it is offered as available.
  const account = { user: currentAccount(), saves: [], message: '', error: '', busy: false, lastSync: null, conflict: null, conflicts: [], status: accountApiBase() ? (currentAccount() ? 'available' : 'checking') : 'none', currentSlot: null, history: null, info: null, service: { email: false, emailRequired: false }, reset: null };
  Object.defineProperty(account, 'available', { enumerable: true, get: () => account.status === 'available' });
  // A session that this phone could not take up (restore of a backup on another device, data of the app copied): said once, the player signs in again.
  if (!account.user && ['session-missing', 'session-unreadable'].includes(accountApi.vaultIssue())) account.message = `La sessione dell’account ${accountApi.rememberedUsername() ? `«${accountApi.rememberedUsername()}» ` : ''}non è stata ripristinata su questo dispositivo: accedi di nuovo. Le carriere salvate qui restano.`;
  // «Accedi di nuovo» on the screen of the restore that failed: the game opens on the account
  if (openAccount && !MATCH) menu.view = 'account';
  const setAccountStatus = status => { account.status = status; account.unreachable = status === 'unreachable'; };
  // The session of who is signed in is renewed while the game is used (at the start and at every return to the page; a session younger than a week asks nothing): without it, it ended thirty days after the
  // sign-in even for who plays every day, and the career in progress left the screen in the middle of a week.
  const keepSession = () => { if (account.user) accountApi.renewSession().then(result => { if (result?.renewed) account.user = currentAccount(); }).catch(() => {}); };
  const probeAccount = async () => {
    if (account.status === 'none') return;
    setAccountStatus('checking');
    const details = {};
    setAccountStatus(await probeAccountService({ details }));
    if (account.status === 'available') { account.service = { email: details.email === true, emailRequired: details.emailRequired === true, security: (details.features ?? []).includes('recovery-code') }; accountApi.flushRevocations().catch(() => {}); keepSession(); }
    // Unreachable at the first opening: the player is not kept on the account screen, the local start is offered.
    softRender();
  };
  const careerMeta = () => { const meta = store.currentMeta(); return { player: meta.player, role: meta.role, party: meta.party, partyId: meta.partyId, territory: meta.territory, avatar: meta.avatar, title: meta.title, note: meta.note, week: meta.week, gameDate: meta.gameDate, status: meta.status, difficulty: store.getState().career?.difficulty ?? 'normale', gameMode: store.getState().career?.gameMode ?? 'realistica' }; };
  // The meta of a saved copy that is not the one being played (the queue works on what is saved in this browser, whichever career it is).
  const metaOfSnapshot = snapshot => {
    if (snapshot?.career?.id && snapshot.career.id === store.getState().career?.id) return careerMeta();
    const player = snapshot?.dataset?.politicians?.find?.(item => item.id === snapshot?.career?.playerId);
    return { player: player?.displayName ?? 'Carriera', role: null, party: snapshot?.game?.party?.label ?? null, partyId: snapshot?.game?.party?.partyId ?? null, territory: player?.municipality ?? player?.region ?? null, avatar: player?.avatar ?? null, title: snapshot?.saveMeta?.label?.name ?? null, note: snapshot?.saveMeta?.label?.note ?? null, week: snapshot?.game?.week?.index ?? null, gameDate: snapshot?.clock?.currentDate ?? null, status: snapshot?.game?.status ?? null, difficulty: snapshot?.career?.difficulty ?? 'normale', gameMode: snapshot?.career?.gameMode ?? 'realistica' };
  };
  const cloudName = (snapshot, meta = metaOfSnapshot(snapshot)) => snapshot?.saveMeta?.label?.name ?? `${meta.player} · ${snapshot?.career?.name?.split(' — ')[1] ?? 'carriera'}`;
  // The sync of the online saves: a queue written down in the browser (see sync-queue.js), not a timer. A change of its state redraws the account screen.
  const syncEngine = createSyncEngine({
    store: globalThis.localStorage ?? { getItem: () => null, setItem() {}, removeItem() {} }, account: accountApi,
    getSnapshot: careerId => localStorageApi.bestForCareer(careerId),
    metaOf: metaOfSnapshot, nameOf: snapshot => cloudName(snapshot),
    onChange: () => { refreshSyncView(); if (menu.open && ['account', 'carica'].includes(menu.view)) render(store.getState(), store.getLastSaved()); }
  });
  // Careers the player chose to keep on this device only (asked once, not again).
  const DECLINED_KEY = 'politicando.sync.declined.v1';
  const declinedList = () => { try { return JSON.parse(globalThis.localStorage?.getItem(DECLINED_KEY) ?? '[]'); } catch { return []; } };
  const isDeclined = careerId => declinedList().includes(`${account.user?.username}|${careerId}`);
  const setDeclined = (careerId, value) => { try { const next = declinedList().filter(item => item !== `${account.user?.username}|${careerId}`); if (value) next.push(`${account.user?.username}|${careerId}`); globalThis.localStorage?.setItem(DECLINED_KEY, JSON.stringify(next)); } catch { /* the choice is asked again */ } };
  const careerIdNow = () => store.hasCareer() ? store.getState().career?.id ?? null : null;
  // A career linked to an account that is not signed in (after a logout, or another account) is not continued as if nothing had happened: the player chooses (sign in, or use it locally).
  // A career linked to an account that is not the one signed in is not an ordinary game of this browser: it is not listed, and no action loads, exports or restores it. One rule for every
  // path (the lists, the buttons and the handlers), keyed by the career's id (a slot is read for it: manual slots and automatic copies alike).
  const careerBlocked = careerId => Boolean(careerId) && Boolean(accountApi.careerGate(careerId, account.user?.username ?? null));
  const assertAvailable = careerId => { if (careerBlocked(careerId)) throw new Error(`Questa partita è collegata all’account «${accountApi.ownerOf(careerId)}»: accedi con quell’account, o usa la partita in corso con «Usa localmente».`); };
  const cancelWizard = () => { const inMp = wizard?.match; wizard = null; wizardData.status = 'idle'; wizardData.failed = []; if (inMp) { inMp.cancel?.(); return; } menu.open = true; menu.view = 'home'; menu.error = ''; };
  const closeMenuPopup = () => { if (menu.view === 'home') return false; menu.view = 'home'; menu.error = ''; account.error = ''; account.message = ''; return true; };
  const gateOf = () => { if (MATCH) return null; const id = careerIdNow(); return id ? accountApi.careerGate(id, account.user?.username ?? null) : null; };
  // The states the player sees: saved in the browser, waiting to be synced, synced, conflict, error (and the isolation of a career that is not this account's).
  const syncViewOf = () => {
    const careerId = careerIdNow();
    if (!careerId) return null;
    const saving = store.saveStatus();
    if (saving.ok && saving.pending) return { kind: 'unsaved', label: 'Salvataggio nel database del browser in corso', detail: 'La copia non è ancora confermata: non chiudere la pagina. Poi potrà andare online.' };
    if (!saving.ok || saving.dirty) return { kind: 'unsaved', label: 'Modifiche non salvate in questo browser', detail: saving.error ? `Il salvataggio locale non è riuscito: ${saving.error}` : 'Salva la partita per poterla portare online.' };
    const gate = accountApi.careerGate(careerId, account.user?.username ?? null);
    if (gate) return { kind: 'foreign', label: `Collegata all’account «${gate.owner}»`, detail: 'Resta salvata in questo browser: non viene sincronizzata con nessun altro account.', owner: gate.owner };
    if (!account.user) return { kind: 'local', label: 'Salvata in questo browser', detail: accountApi.ownerOf(careerId) ? 'Usata solo in questo browser: non viene sincronizzata.' : 'Accedi per tenerne una copia online.' };
    const owner = accountApi.ownerOf(careerId);
    if (owner && owner !== account.user.username) return { kind: 'foreign', label: `Collegata all’account «${owner}»`, detail: 'Non viene mai caricata nell’account con cui hai effettuato l’accesso senza una tua scelta.', owner };
    const current = syncEngine.status(careerId);
    const when = current.at ? ` (${fullDate(current.at.slice(0, 10))})` : '';
    if (current.state === 'conflict') return { kind: 'conflict', label: 'Conflitto con la versione online', detail: 'Scegli quale versione tenere: nulla è stato sovrascritto.', op: current.op };
    if (current.state === 'error') return { kind: 'error', label: 'Errore di sincronizzazione', detail: current.op?.error ?? 'Riprova da «Salva ora online».', op: current.op };
    if (current.state === 'session') return { kind: 'error', label: 'Sessione scaduta', detail: 'Accedi di nuovo: la carriera resta salvata in questo browser.', op: current.op };
    if (current.state === 'retry') return { kind: 'pending', label: 'Salvata qui · sincronizzazione in attesa', detail: current.op?.error ?? 'Nuovo tentativo a breve.', op: current.op };
    if (current.state === 'pending' || current.state === 'paused') return { kind: 'pending', label: 'Salvata qui · sincronizzazione in attesa', detail: 'Parte appena possibile.', op: current.op };
    if (current.state === 'synced') return { kind: 'synced', label: `Salvata qui e online${when}`, detail: `Revisione online ${current.revision}.` };
    return { kind: 'unlinked', label: 'Solo su questo dispositivo', detail: isDeclined(careerId) ? 'Hai scelto di tenerla soltanto qui.' : 'Non è collegata al tuo account: portala online quando vuoi.' };
  };
  const progressHere = careerId => { try { const state = careerId === careerIdNow() ? store.getState() : localStorageApi.bestForCareer(careerId); return state ? accountApi.progressOf(state) : null; } catch { return null; } };
  // How a copy of this device stands against the online one of the same career (the cards of «Carica partita»): only what is known, never a synchronisation that the server has not confirmed.
  const cloudStateOf = slot => {
    if (!slot.careerId || !accountApi.ownerOf(slot.careerId)) return 'local';
    if (!account.user || account.cloudDown || !account.cloudAt) return 'offline';
    const save = account.saves.find(item => item.slot === slotForCareer(slot.careerId)); if (!save) return 'local';
    const turn = accountApi.compareProgress([slot.gameDate, slot.week], [save.progress?.[0] ?? save.meta?.gameDate, save.progress?.[1] ?? save.meta?.week]);
    return turn > 0 ? 'ahead' : turn < 0 ? 'behind' : 'same';
  };
  const cloudRows = () => account.user ? [...account.saves].sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt))).map(save => {
    const id = save.careerId ?? null, link = accountApi.linkBySlot(save.slot), conflict = account.conflicts.find(item => item.slot === save.slot), op = link ? syncEngine.status(link.careerId).state : id ? syncEngine.status(id).state : null;
    return { ...save, newer: conflict?.newer ?? null, state: conflict ? 'conflict' : ['pending', 'retry', 'paused'].includes(op) ? 'pending' : op === 'error' ? 'error' : !link ? 'online-only' : link.revision < save.revision ? 'newer' : 'synced' };
  }) : [];
  const refreshSyncView = () => {
    const mine = account.user ? syncEngine.operations().filter(op => op.status === 'conflict') : [];
    const label = op => { const save = account.saves.find(item => item.slot === op.slot); return save?.name ?? null; };
    // which of the two is ahead in the game, when both say it (never a guess): the copy of this device was measured when the save was written
    const ahead = op => { const local = progressHere(op.careerId), far = op.remote?.progress; if (!local || !Array.isArray(far)) return null; const turn = accountApi.compareProgress(local, far); return turn > 0 ? 'local' : turn < 0 ? 'remote' : null; };
    account.conflicts = mine.map(op => ({ careerId: op.careerId, slot: op.slot, kind: op.kind, remote: op.remote ? { ...op.remote, week: op.remote.progress?.[1] ?? null } : null, name: label(op), newer: ahead(op) }));
    account.queue = account.user ? syncEngine.operations() : [];
    account.conflict = account.conflicts.find(item => item.careerId === careerIdNow()) ?? account.conflicts[0] ?? null;
  };
  Object.defineProperty(account, 'sync', { enumerable: true, get: () => syncViewOf() });
  // The error of a link in a message (invalid or expired) is shown by the account screen; the read of the online data that finishes after it must not wipe it before the player has seen it.
  let linkError = '';
  const refreshCloud = async ({ info = false } = {}) => {
    if (!enginesReady()) await loadEngines().catch(() => {});
    if (!account.user) return;
    try { account.saves = await listCloudSaves(); account.cloudAt = new Date().toISOString(); account.cloudDown = null; if (!linkError || account.error !== linkError) account.error = ''; if (info) account.info = await accountApi.accountInfo().catch(() => account.info); }
    catch (error) { if (error.status !== 401) { account.error = error.message; account.cloudDown = error.message; } account.user = currentAccount(); }
    refreshSyncView();
  };
  // The player asks to put the running career online: an explicit association with this account (never done on its own for a career that is not linked to it). A career linked to
  // another account is not touched: the isolation panel asks what to do.
  const syncCareer = async ({ silent = true, explicit = false } = {}) => {
    if (MATCH || !account.user || !store.hasCareer()) return false;
    // Only a game that is saved here goes online: changes not saved (manual or end-of-week autosave, a write that failed) stay in this browser.
    const state = store.cloudSnapshot();
    if (!state) {
      const { error } = store.saveStatus();
      if (!silent) account.error = error ? `Il salvataggio in questo browser non è riuscito (${error}): la partita non va online.` : 'Ci sono modifiche non salvate in questo browser: salva la partita prima di portarla online.';
      return false;
    }
    const careerId = state.career.id, owner = accountApi.ownerOf(careerId);
    if (owner && owner !== account.user.username) { if (!silent) account.error = `Questa carriera è collegata all’account «${owner}»: scegli prima se associarla a «${account.user.username}».`; return false; }
    if (explicit) { try { accountApi.stopUsingLocally(careerId); } catch (error) { if (!silent) account.error = error.message; return false; } }
    else if (accountApi.usedLocally(careerId)) return false;
    account.currentSlot = slotForCareer(careerId);
    if (explicit) setDeclined(careerId, false);
    syncEngine.enqueue(state, { explicit });
    const summary = await syncEngine.flush({ manual: !silent });
    account.error = '';
    refreshSyncView();
    const now = syncEngine.status(careerId);
    if (now.state === 'synced') { account.lastSync = new Date().toISOString(); if (!silent) account.message = 'Carriera salvata online.'; await refreshCloud(); }
    else if (!silent && now.state === 'retry') account.message = 'Non è stato possibile ora: la sincronizzazione riprova da sola.';
    return now.state === 'synced' && summary !== null;
  };
  // After every local save that went through: if this career belongs to the signed-in account (or the player asked for it) its save is written down in the queue.
  let newCareerForAccount = null;
  const queueAfterSave = () => {
    if (MATCH || !account.user || !store.hasCareer()) return;
    const state = store.cloudSnapshot();
    if (!state) return;
    const careerId = state.career.id, pendingOp = syncEngine.read().ops[careerId];
    if (accountApi.usedLocally(careerId)) return;
    if (newCareerForAccount === careerId && !accountApi.ownerOf(careerId) && !isDeclined(careerId)) { newCareerForAccount = null; syncEngine.enqueue(state, { explicit: true }); syncEngine.arm(1500); return; }
    const mine = accountApi.linkOf(careerId) || (pendingOp && pendingOp.username === account.user.username && pendingOp.explicit);
    if (!mine) return;
    syncEngine.enqueue(state);
    syncEngine.arm(1500);
  };
  const scheduleSync = queueAfterSave;
  // The session ended (expired, ended in another tab, logout): nothing of the account is used until a new sign-in; what is saved in this browser stays.
  accountApi.onAccountEnd(reason => {
    entitlements.clear(); try { localStorage.removeItem('politicando.profile.v1'); } catch { /* nothing kept */ } try { billing.refresh(); } catch { /* the shop is not built yet */ }
    const wasSignedIn = account.user?.username ?? null;
    syncEngine.stop();
    refreshLogoScope();
    account.user = currentAccount(); account.recoveryCode = null; if (!account.service) void probeAccount(); account.saves = []; account.cloudAt = null; account.cloudDown = null; account.queue = []; account.conflict = null; account.conflicts = []; account.info = null; account.history = null; account.currentSlot = null;
    if (gateOf()) { menu.open = true; if (menu.view !== 'account') menu.view = 'home'; }
    if (reason === 'session-expired') {
      account.error = 'La sessione è scaduta: accedi di nuovo. Le carriere restano salvate e compaiono di nuovo dopo l’accesso con lo stesso account.'; menu.open = true; menu.view = 'account';
      // same as leaving the account: the careers are reserved to it and the one in progress is saved and put away (if it cannot be, it stays, and the lock keeps it from every other account)
      if (wasSignedIn && hideCareers(store.careerIdsOnDevice(), wasSignedIn)) store.detachCareer().catch(error => { account.error = `${account.error} ${error.message}`; }).finally(() => render(store.getState(), store.getLastSaved()));
    }
    render(store.getState(), store.getLastSaved());
  });
  // ESCI: the career in progress is saved and put away (a slot copy the browser has confirmed), every career of this device is reserved to the account that leaves, the session
  // ends and the screens show no career at all. Nothing is deleted: slots, versions, backups and the online copies stay, and come back when that account signs in again.
  // If the career cannot be kept safely, the player stays signed in and is told why.
  const leaveAccount = async () => {
    const username = account.user?.username;
    if (!username) return;
    account.error = ''; account.message = ''; account.busy = 'logout'; render(store.getState(), store.getLastSaved());
    try {
      if (!hideCareers(store.careerIdsOnDevice(), username)) throw new Error('Il browser non ha registrato la protezione delle carriere (spazio esaurito?).');
      await store.detachCareer();
    } catch (error) {
      account.busy = false; account.error = `Non sono uscito, per non perdere la partita: ${error.message}`;
      render(store.getState(), store.getLastSaved()); return;
    }
    // the sign-in screen is set up before the session ends: the end of the session redraws the page (and the player may act on it) while the server is still being told
    newsPopup = null; reportOpen = false; menu.open = true; menu.view = 'account'; account.mode = 'login';
    const outcome = await logout();
    syncEngine.stop();
    account.user = null; account.saves = []; account.cloudAt = null; account.cloudDown = null; account.queue = []; account.conflict = null; account.conflicts = []; account.info = null; account.history = null; account.currentSlot = null; account.busy = false;
    refreshLogoScope();
    account.message = outcome.server === false ? 'Sei uscito. La sessione sul server verrà chiusa appena possibile. Le carriere non compaiono più finché non accedi di nuovo: restano salvate e non vengono toccate.' : 'Sei uscito. Le carriere non compaiono più finché non accedi di nuovo: restano salvate nel browser e online e non vengono toccate.';
    render(store.getState(), store.getLastSaved());
  };
  // Another tab changed the account: a career this account may not see leaves this tab too (saved and put away first); the one it may see comes back.
  const reconcileCareers = async () => {
    try {
      if (!enginesReady()) await loadEngines();
      if (store.hasCareer() && careerBlocked(careerIdNow())) await store.detachCareer();
      else if (!store.hasCareer() && account.user) store.resumeLastCareer(id => !careerBlocked(id));
    } catch (error) { account.error = error.message; }
    render(store.getState(), store.getLastSaved());
  };
  // A game downloaded from the account takes the place of the running one: the link to the online version follows only now, from the game that really is running.
  const adoptCloud = (slot, remote, toast) => {
    const loaded = store.loadGame(remote.state, toast);
    // the game is running, but if the browser could not record the link the screen must say so (no «sincronizzato» that is not true)
    try { commitRevision(slot, remote.revision, loaded); } catch (error) { account.error = error.message; }
    setDeclined(loaded.career.id, false);
    return loaded;
  };
  // The player's explicit choice: the copy saved in this browser replaces the online one (the server keeps the one it replaces).
  const replaceOnline = async item => {
    const snapshot = localStorageApi.bestForCareer(item.careerId);
    if (!snapshot) { account.error = 'Non c’è una copia salvata di questa carriera in questo browser.'; return; }
    try {
      const meta = metaOfSnapshot(snapshot);
      await accountApi.restoreSave(item.slot, snapshot, { expectedRevision: item.remote?.revision ?? 0, name: cloudName(snapshot, meta), meta });
      syncEngine.resolve(item.careerId); setDeclined(item.careerId, false);
      account.message = 'Versione online sostituita con quella di questo browser. La precedente è tra le versioni precedenti.'; account.error = '';
      await refreshCloud();
    } catch (error) { account.error = error.status === 409 ? 'La versione online è cambiata mentre decidevi: aggiorna e riprova, nulla è stato sostituito.' : error.message; await syncEngine.flush({ manual: true }).catch(() => {}); }
  };
  let reportOpen = false;
  // The weekly report put on screen by «Chiudi settimana» is a layer that is a direct child of the root and is already animating. The full redraw that follows must not build it again (a new node would restart the CSS
  // animation and flash): the page is replaced around it and the same node stays in the document, so the report exists once and animates once.
  // A redraw nobody asked for (a module, the data of the page, the logos, the news of the Multiplayer have arrived) that would write exactly what is already there is not done: the page on screen, its entrance, what the player
  // opened or is reading stay as they are. A redraw that answers the player is always done.
  let sceneChosenAt = 0;   // (a double tap answers one question, not the next one too)
  let softDraw = false, drawnHtml = '', drawnShell = null, replaced = true;
  const setRootHtml = html => {
    const shell = root.querySelector?.(':scope > .app-shell') ?? null;
    replaced = !(softDraw && shell && shell === drawnShell && html === drawnHtml);
    if (!replaced) return;
    // (a report put on screen before the code of the newspaper arrived is not kept: the redraw that follows brings the whole one)
    const open = reportOpen ? root.querySelector(':scope > .report-backdrop[data-report-close]') : null, kept = open?.querySelector('[data-report-plain]') ? null : open;
    if (!kept) root.innerHTML = html;
    else {
      const template = document.createElement('template');
      template.innerHTML = html;
      template.content.querySelector('.report-backdrop[data-report-close]')?.remove();
      for (const child of [...root.children]) if (child !== kept) child.remove();
      root.insertBefore(template.content, kept);
    }
    drawnHtml = html; drawnShell = root.querySelector?.(':scope > .app-shell') ?? null;
  };
  // The arrival of a page (ui/page-arrival.js), loaded with the first page: the first screen drawn first, the finishing touches in one reading, the answer to a press.
  let arrival = null;
  const onlyLoading = wrap => Boolean(wrap?.querySelector?.('[data-lazy-loading]')) && wrap.getElementsByTagName('*').length < 90;
  const dressPage = state => {
    if (!root.querySelector?.('.page-wrap')) return;
    const options = { outline: !wizard && !menu.open };
    if (arrival) { arrival.dress(root, state.ui.activePage, options); return; }
    import('./page-arrival.js?v=20261228-2').then(module => { if (!arrival) { arrival = module; module.wirePress(root, page => { const names = collectionsForPage(page).filter(name => !isRealCollectionLoaded(name)); if (names.length) loadRealCollections(names).catch(() => {}); }); } module.dress(root, store.getState().ui.activePage, options); }).catch(() => {});
  };
  // «Elezioni»: the projection of «Nazionali» is worked out in a quiet moment while the player reads the first tab, not at the press (the store keeps it until the week, the polls or the coalitions change).
  let projectionWarm = '';
  const warmProjection = state => {
    if (state.ui.activePage !== 'elezioni' || menu.open || wizard || !state.world || !globalThis.requestIdleCallback || !store.electoralGeography?.()) return;
    const key = `${state.career?.id}|${state.clock?.currentDate}`; if (projectionWarm === key) return; projectionWarm = key;
    requestIdleCallback(() => { const now = store.getState(); if (now.ui.activePage === 'elezioni' && now.world) store.nationalOverview(); });
  };
  // The places behind the headings and the opening screen (ui/ambience.js), fetched after the first picture.
  let ambience = null;
  const paintPlace = state => {
    if (wizard || typeof document === 'undefined') return;
    const go = () => ambience.paintAmbience(root, { page: state.ui.activePage, seat: territory.localInst ? (state.local?.institutions ?? []).find(item => item.id === territory.localInst)?.kind ?? null : null, date: state.clock?.currentDate, chamber: state.parliament?.player?.chamber ?? null }), cheer = () => { if (menu.open || wizard) return; ambience.cheer(root); const offices = now => ambience.cheerOffices(now, Boolean(pendingOutcome(now.game)) || onStage(now)); if (waiting.server) waiting.then = () => offices(store.getState()); else offices(state); };
    if (ambience) { go(); cheer(); } else import('./ambience.js?v=20261228-2').then(module => { ambience = module; go(); cheer(); }).catch(() => {});
  };
  let renderHold = 0, renderSkipped = false;   // see the subscription of render (store.subscribe) and runNow
  // The weekly pop-up of the newsroom (at most one a week, at most three news; closed with a button or Escape; it is not saved, the save only remembers the week).
  let newsPopup = null;
  // Switching the pop-up on again does not open the week in progress under the player's hands: the next week brings the next one (nothing is written to the save for this).
  let newsPopupHoldWeek = null;
  // An article the pop-up pointed at: opened (and brought into view) once the newsroom is drawn.
  let pendingArticle = null;
  // Confirmation of irreversible or far-reaching actions: a dialog in the game's style (never the browser's confirm).
  let pendingConfirm = null;
  let skipMultiWeekConfirm = false;
  // The plan of the week (operations collected from the pages and done together after the confirmation): only in this window, never saved; the preview is recomputed when the game changes.
  let plan = [];
  let planCache = { key: '', value: null };
  const planPreviewOf = state => {
    if (!plan.length || !store.hasCareer() || !state.game) return null;
    const game = state.game;
    // The preview runs the real operations on a copy of the whole state, so it is valid only while the state has not changed (treasury, committees, staff, objectives, calendar...): the
    // store's revision moves with every change, never with the preview itself.
    const key = `${JSON.stringify(plan)}|${store.revision()}`;
    if (planCache.key === key) return planCache.value;
    let value;
    try { value = store.planPreview(plan); } catch (error) { value = { ok: false, lines: [], error: error.message }; }
    planCache = { key, value };
    return value;
  };
  const markPlanned = () => { const planned = new Set(plan.map(planKey)); for (const button of root.querySelectorAll?.('[data-plan-add]') ?? []) { let on = false; try { on = planned.has(planKey(JSON.parse(button.dataset.planAdd))); } catch { /* not an operation */ } button.classList.toggle('is-planned', on); button.setAttribute('aria-pressed', String(on)); if (!button.dataset.planLabel) button.dataset.planLabel = button.textContent; button.textContent = on ? '✓ Nel piano' : button.dataset.planLabel; } };
  const askConfirm = options => new Promise(resolve => { pendingConfirm = { ...options, resolve }; render(store.getState(), store.getLastSaved()); });
  globalThis.__politicandoShop = (tab, options) => shop.open(tab, options);   // the locked pieces of the avatar editor lead to the same shop from every page
  globalThis.__politicandoConfirm = askConfirm;   // the same dialog for the pages that live in their own module (Multiplayer): no native browser dialog anywhere
  const settleConfirm = ok => {
    if (!pendingConfirm) return;
    const { resolve } = pendingConfirm;
    const option = Boolean(root.querySelector?.('[data-confirm-option]')?.checked ?? pendingConfirm.optionChecked);
    pendingConfirm = null;
    resolve({ ok, option });
    render(store.getState(), store.getLastSaved());
  };
  // Runs the action only after the confirmation; the click handler returns at once (the dialog stays open).
  const confirmThen = (options, action) => { askConfirm(options).then(async answer => { if (!answer.ok) return; try { await action(answer); } catch (error) { menu.error = error.message; admin.message = error.message; if (store.hasCareer()) store.getState().ui.toast = notices.important(error.message); } render(store.getState(), store.getLastSaved()); }); };
  // A choice that costs relations carries its own question (data-office-confirm): the same dialog, then the same button (or its twin in the page drawn again) runs.
  const askBefore = button => {
    let options; try { options = JSON.parse(button.dataset.officeConfirm); } catch { options = { title: 'Confermi?', body: '' }; }
    const twin = `[data-office-confirm]${['office', 'officeValue', 'diplomacyKind', 'diplomacyArgs'].filter(key => button.dataset[key]).map(key => `[data-${key.replace(/[A-Z]/g, letter => `-${letter.toLowerCase()}`)}="${CSS.escape(button.dataset[key])}"]`).join('')}`;
    askConfirm(options).then(answer => { if (!answer.ok) return; const again = root.querySelector(twin); if (!again || again.disabled) return; again.dataset.confirmed = '1'; again.click(); delete again.dataset.confirmed; });
  };
  // Advancing to a date goes on in pieces of 26 weeks, so the page stays alive; at every piece the store reads the state as it is (and stops before what needs the player unless it is delegated).
  let advancingToDate = false;
  // In a match the server closes the weeks (core/mp-career-client.js): the page waits for the career that comes back.
  const matchAdvance = async (name, args) => {
    const notice = showWorking('Elaborazione della settimana…');
    try { const { remote } = await import('../core/mp-career-client.js?v=20261228-2'); return await remote(name, args); }
    catch (error) { if (!error.told) store.getState().ui.toast = notices.important(error.message); render(store.getState(), store.getLastSaved()); return null; }
    finally { notice.remove(); }
  };
  const advanceToDate = async (target, delegate) => {
    if (advancingToDate) return;
    advancingToDate = true;
    try {
      if (MATCH) { await matchAdvance('advanceToDate', [target, { delegate }]); return; }
      for (let piece = 0; piece < 200; piece++) {
        if (store.advanceToDate(target, { delegate, maxWeeks: 26 }).reason !== 'continua') break;
        await new Promise(resolve => setTimeout(resolve));
      }
      playSound('week');
    } catch (error) { store.getState().ui.toast = notices.important(error.message); }
    finally { advancingToDate = false; }
    render(store.getState(), store.getLastSaved());
  };
  // The window of the thank-you reward: the exact title and words of the promotion, the amount, the design of «Nuova partita» (theme.css .welcome-reward).
  const showWelcomeReward = () => {
    document.querySelector('.welcome-reward')?.remove();
    const box = document.createElement('div');
    box.className = 'welcome-reward';
    box.innerHTML = `<div class="wr-panel" role="dialog" aria-modal="true" aria-labelledby="wr-title"><span class="wr-badge" aria-hidden="true">${WELCOME_PROMO.badge}</span><h2 id="wr-title">${WELCOME_PROMO.title}</h2><p>${WELCOME_PROMO.subtitle}</p><p class="wr-amount"><span>Fondi della carriera</span><strong>${WELCOME_PROMO.badge}</strong></p><button type="button" class="cta-hero" data-welcome-close>Continua a giocare</button></div>`;
    document.body.appendChild(box);
    playSound('confirm');
    const close = () => { box.remove(); render(store.getState(), store.getLastSaved()); };
    box.addEventListener('click', event => { if (event.target === box || event.target.closest('[data-welcome-close]')) close(); });
    box.querySelector('[data-welcome-close]')?.focus({ preventScroll: true });
  };
  // The confirmation of an advance to a date (from the agenda or from the calendar of the top bar): weeks that will pass, where it stops, the delegation to the staff.
  const confirmAdvanceTo = target => {
    const today = store.getState().clock.currentDate;
    if (!target || target <= today) { store.getState().ui.toast = 'Scegli una data futura.'; render(store.getState(), store.getLastSaved()); return; }
    const days = Math.round((Date.parse(`${target}T12:00:00Z`) - Date.parse(`${today}T12:00:00Z`)) / 86400000);
    const weeks = Math.floor(days / 7), rest = days % 7;
    const span = [weeks ? `${weeks} ${weeks === 1 ? 'settimana' : 'settimane'}` : '', rest ? `${rest} ${rest === 1 ? 'giorno' : 'giorni'}` : ''].filter(Boolean).join(' e ');
    askConfirm({ kicker: 'AVANZAMENTO', title: `Avanzare fino al ${formatDate(target)}?`, body: `Passeranno ${span}: il tempo scorrerà settimana dopo settimana ed eventi, sondaggi, economia, partito, Parlamento, elezioni e società vanno avanti come sempre, senza saltare nulla.`, details: ['Si ferma prima di una decisione urgente, di una votazione in Aula, di una situazione da gestire o di una campagna in corso, a meno che tu non la deleghi allo staff: il motivo dell’arresto viene indicato.', 'Con la delega le decisioni si chiudono con la scelta predefinita e una campagna in corso prosegue senza di te.', 'Il salto non si può annullare: se vuoi un punto a cui tornare, salva prima in uno slot dal menu.'], option: 'Delega allo staff le decisioni che compaiono', confirmLabel: 'Avanza fino alla data' })
      .then(answer => { if (answer.ok) advanceToDate(target, answer.option); });
  };
  // First opening: the account comes before the first career; after the registration a short tour, shown once.
  const ONBOARDING_KEY = 'politicando.onboarding.v1';
  const onboarding = () => { try { return JSON.parse(localStorage.getItem(ONBOARDING_KEY) ?? '{}') ?? {}; } catch { return {}; } };
  const markOnboarding = patch => { try { localStorage.setItem(ONBOARDING_KEY, JSON.stringify({ ...onboarding(), ...patch })); } catch { /* the flag is a convenience */ } };
  // “Inizia senza account” is a choice that lasts: after a reload the player is not sent back to the account welcome.
  menu.localStart = onboarding().localStart === true;
  // The preferences are the browser's; the ones marked `scoped` (the weekly news pop-up) belong to the account that is signed in, so that no account changes another's (core/settings.js).
  const settingsScope = () => account.user?.username ? `account:${account.user.username}` : null;
  let settings = loadSettings(settingsScope());
  const applySettings = () => {
    const html = document.documentElement;
    html.dataset.uiMotion = settings.interfaceMotion;
    html.dataset.sceneMotion = settings.sceneMotion;
    html.dataset.xmasSnow = settings.xmasSnow;
    delete html.dataset.motion;
    html.dataset.contrast = settings.contrast;
    html.dataset.density = settings.density;
    html.style.setProperty('--ui-scale', String(Number(settings.textSize) / 100));
  };
  applySettings();
  watchSeason();   // seasonal theme from the real date (core/season.js), off by itself after 6 January 2027
  // The interface is written in Italian; in English it is translated as it is drawn (core/i18n.js). A change of language redraws the same screen with the same data.
  // The parties the player has founded or named keep their name, whole, in every sentence.
  let namedParties = null;
  store.subscribe(state => { const list = state.dataset?.parties; if (!list || list === namedParties) return; namedParties = list; keepNames('career', list.filter(party => party.source === DATA_SOURCES.USER).map(party => party.officialName ?? party.name)); });
  // What the phrase book does not know is translated by the server (provider and key are there, never here), kept on the device and reused; the names of parties, people and places are protected.
  // one translator per target language (French, Spanish and Russian have no reviewed phrase book: only this service, on request; each has its own cache on the device)
  // The automatic translator (core/i18n-auto.js) is only needed outside Italian: its module is fetched when the language is not Italian, at start or when it changes.
  let translatorsLoading = null;
  const installTranslators = () => translatorsLoading ??= import('../core/i18n-auto.js?v=20261228-2').then(({ createAutoTranslator }) => {
    for (const target of ['en', 'fr', 'es', 'ru']) setAutoTranslator(createAutoTranslator({
      target, base: accountApiBase(), onTranslated: () => retranslate(),
      names: () => [...store.getState().dataset.parties, ...realParties()].flatMap(item => [item.officialName, item.displayName, item.name, item.abbreviation]).concat(store.getState().dataset.politicians.flatMap(item => [item.displayName, item.fullName]))
        // the places of the career and of the territory (a lone place name is a name, never a title to translate)
        .concat((() => { const st = store.getState(); const me = st.dataset.politicians.find(item => item.id === st.career?.playerId); return [me?.municipality, me?.province, me?.region, st.game?.place?.region, st.game?.place?.municipality, ...(st.local?.institutions ?? []).map(item => item.name), ...Object.keys(st.society?.regions ?? {}), ...(st.dataset.territories ?? []).map(item => item.name)]; })())
    }), target);
    retranslate();
  }, error => { translatorsLoading = null; console.warn('Traduzione automatica non disponibile:', error); });
  if (getLanguage() !== 'it') installTranslators();
  // What is still in Italian, and why, when the translator cannot answer (no network, limit of the day, service off): one notice, and the same sentence in Settings.
  let gapUi = null; const readGap = () => gapUi?.gapNotice(getLanguage(), missingTexts(), autoStatus()?.code) ?? null;
  const tellGap = () => import('../ui/lang-notice.js?v=20261228-2').then(module => { gapUi = module; module.showGapNotice(getLanguage(), readGap()); }, () => {});
  setTranslationState(readGap);
  let gapTimer = null; onMissing(() => { clearTimeout(gapTimer); gapTimer = setTimeout(tellGap, 4500); });
  globalThis.addEventListener?.('online', () => { if (getLanguage() !== 'it') retranslate(); });
  watchTree(root);
  onLanguageChange(() => { gapUi?.showGapNotice(getLanguage(), null); if (getLanguage() !== 'it') installTranslators(); watchTree(root); render(store.getState(), store.getLastSaved()); });
  // JSON export. A browser downloads the file; the Android WebView (and Google Play Games on PC) cannot save a blob link, so there the file is offered to the system share sheet when it
  // can, and otherwise the text itself is shown to copy (it can be pasted into a file and imported back). The player is always told what happened: nothing fails silently.
  const showExportText = (text, name, reason) => {
    document.querySelector('.export-fallback')?.remove();
    const box = document.createElement('div');
    box.className = 'export-fallback report-backdrop';
    box.innerHTML = `<div class="report-modal confirm-modal" role="dialog" aria-modal="true" aria-label="Esporta partita"><h2>Esporta la partita</h2><p>${reason} Copia il testo e salvalo in un file «${name}»: potrai importarlo con «Importa partita».</p><textarea readonly rows="8" style="width:100%;font:12px monospace"></textarea><div class="setting-actions"><button type="button" class="primary-button" data-export-copy>Copia il testo</button><button type="button" class="secondary-button" data-export-close>Chiudi</button></div><small data-export-status></small></div>`;
    box.querySelector('textarea').value = text;
    document.body.append(box);
    box.addEventListener('click', async event => {
      if (event.target.closest('[data-export-close]') || event.target === box) { box.remove(); return; }
      if (event.target.closest('[data-export-copy]')) {
        const status = box.querySelector('[data-export-status]'), area = box.querySelector('textarea');
        try { await navigator.clipboard.writeText(text); status.textContent = 'Testo copiato negli appunti.'; }
        catch { area.focus(); area.select(); status.textContent = 'Il testo è selezionato: copialo con il comando Copia del dispositivo.'; }
      }
    });
  };
  const download = (text, name) => {
    const native = Boolean(globalThis.Capacitor?.isNativePlatform?.());
    const viaLink = () => { const url = URL.createObjectURL(new Blob([text], { type: 'application/json' })); const link = document.createElement('a'); link.href = url; link.download = name; link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000); };
    try {
      const file = typeof File === 'function' ? new File([text], name, { type: 'application/json' }) : null;
      if (file && navigator.canShare?.({ files: [file] }) && (native || /Android/i.test(navigator.userAgent))) {
        navigator.share({ files: [file], title: name }).catch(error => { if (error?.name !== 'AbortError') showExportText(text, name, 'Il dispositivo non ha potuto condividere il file.'); });
        return;
      }
      if (native) { showExportText(text, name, 'Questo dispositivo non salva i file direttamente dal gioco.'); return; }
      viaLink();
    } catch { showExportText(text, name, 'Il salvataggio del file non è riuscito.'); }
  };
  // The stage of a scene is drawn in its final pose; the passage from the beat before is played here, once (the scene remembers the beats already seen), with the motion the player chose.
  const afterSceneRender = state => {
    const scene = state.scene;
    if (!scene) return;
    syncBeats(root);
    const autoplay = scene.kind === 'voto' && settings.sceneMotion === 'full' && scene.nodeId !== 'uscita';
    stagePlayerApi().then(stage => stage.playStage(root, { motion: settings.sceneMotion, seen: scene.stageSeen === scene.nodeId, autoplay, onSeen: id => store.sceneMarkSeen(id), onEnd: () => { try { if (store.getState().scene?.nodeId === scene.nodeId) store.sceneChoose('continua'); } catch { /* the buttons lead */ } } })).catch(() => {});
  };
  // The identity of the party the career is in (see party-identity.js). It is the party of the game, not the one still written in the career record: after leaving a party the
  // player is independent until joining or founding another.
  // Under a form of State without free parties (absolute monarchy, dictatorship, junta) the card of the sidebar shows the form and the player's role in it, not a party label that
  // has no place there (the top band does the same); it opens the page of the regime.
  const regimeChip = state => { const form = stateFormOf(state); const label = STATE_FORMS[form]?.label ?? form; const role = regimeRoleTitle(state) ?? 'Nel regime'; return `<button class="party-identity" data-kind="regime" data-nav="regime" title="${esc(`${label} · ${role}`)}"><span class="emblem emblem-sm emblem-ghost" aria-hidden="true">${esc(String(label).slice(0, 1).toUpperCase())}</span><span><strong>${esc(label)}</strong><small>${esc(role)}</small></span></button>`; };
  const careerIdentity = state => {
    // (the demo state shown behind the new-game steps is not a career: it has no party identity)
    const gameParty = store.hasCareer() ? state.game?.party ?? null : null;
    const record = gameParty ? (findParty(gameParty.partyId) ?? { id: gameParty.partyId, label: gameParty.label }) : null;
    const force = record ? state.world?.parties?.find(item => item.isPlayer) : null;
    return partyIdentity({ party: record, force, logo: record ? logoFor(record) : null, office: !record && store.hasCareer() && isScenarioStart(state.career) ? { title: positionOf(state) ?? modeProfile(state.career).label, place: STATE_FORMS[state.regime?.form]?.label ?? modeProfile(state.career).label } : null });
  };
  // The same for a saved career known only by its meta (slots, online saves): the party it was saved in.
  const metaIdentity = meta => {
    if (!meta?.party || meta.party === 'Indipendente' || (!meta.partyId && meta.scenario)) return partyIdentity({ office: meta?.scenario ? { title: meta.role, place: meta.scenario } : null });
    const record = meta.partyId ? findParty(meta.partyId) : null;
    return partyIdentity({ party: record ?? { id: meta.partyId ?? null, label: meta.party }, logo: record ? logoFor(record) : null });
  };
  // The mark of the party a concluded career belonged to: by its id when the entry has one, else by its name among the known parties (an old entry keeps only the name); never an invented logo.
  const hallIdentity = ({ party, partyId }) => {
    const known = (partyId && findParty(partyId)) || null;
    return partyIdentity({ party: known ?? { id: partyId ?? null, label: party }, logo: known ? logoFor(known) : null });
  };
  const menuContext = () => {
    const collections = realDatabase.manifest?.collections ?? {};
    return {
      passCard: menu.open ? passPromo?.card() ?? '' : '', rewards: menu.open ? { daily: rewardsApi?.snapshot?.()?.daily ?? null, wheel: homeWheel.user && homeWheel.user === account.user?.username ? homeWheel.data : null } : null, mpNews: mpNews.current, hallIdentity, loading: dataLoading(), logos: logoCatalogView(),
      ...(store.hasCareer() && store.getState().regime && !store.getState().regime.ended ? { guideForm: stateFormOf(store.getState()), modeGuide: modeGuideOf(stateFormOf(store.getState()), regimeRoleOf(store.getState().career)) } : {}),
      hasCareer: store.hasCareer(), meta: store.currentMeta(), slotCloud: cloudStateOf, cloudSaves: menu.view === 'carica' ? cloudRows() : [], identity: store.hasCareer() ? careerIdentity(store.getState()) : null, identityOf: metaIdentity, hall: store.hallOfFame(id => !careerBlocked(id)), slots: store.listSlots().filter(slot => !careerBlocked(slot.careerId)).map(slot => menu.view === 'carica' ? { ...slot, info: store.slotInfo(slot.id) } : slot), versions: ['carica', 'account'].includes(menu.view) ? store.localVersions().filter(item => !careerBlocked(item.careerId)) : [], protectedCount: store.listSlots().filter(slot => careerBlocked(slot.careerId)).length + (menu.view === 'carica' ? store.localVersions().filter(item => careerBlocked(item.careerId)).length : 0), saving: store.saveStatus(), lastSaved: store.getLastSaved(), unsaved: store.hasUnsavedChanges(), settings, error: menu.error, account, gate: gateOf(),
      stats: [[realDatabase.manifest?.politiciansInOffice ?? collections.politicians ?? 0, 'parlamentari in carica'], [collections.laws ?? 0, 'atti della XIX legislatura'], [collections.twoPerThousand ?? 0, 'partiti reali nel 2×1000'], [collections.parliamentaryGroups ?? 0, 'gruppi parlamentari']]
    };
  };
  const realLaws = { query: '', outcome: 'all', area: 'all', page: 1 };
  // Filters, sorting and selections of the other pages (catalogues, archive, real laws, territories, the owner's area)
  // are kept in this browser like the tabs: they survive redraws, navigation and a reload.
  const VIEW_FIELDS = Object.freeze({
    catalog: ['partyQuery', 'partyPresence', 'partyType', 'partyLevel', 'partyRegion', 'partyStatus', 'partyElection', 'partySort', 'partyPage', 'politicianQuery', 'politicianChamber', 'politicianParty', 'politicianGroup', 'politicianPage'],
    admin: ['tab', 'chamber', 'partyFilter'], territory: ['measure', 'region', 'localSeat', 'localQuery', 'localInst', 'localSection', 'level', 'dashView', 'dashPeriod', 'dashRegion', 'dashGroup', 'dashSort', 'dashWeak', 'dashArea', 'dashDemo', 'dashInd'], archive: ['tab'], realLaws: ['query', 'outcome', 'area', 'page']
  });
  const viewTargets = { catalog, admin, territory, archive, realLaws };
  for (const [name, fields] of Object.entries(VIEW_FIELDS)) for (const field of fields) {
    const value = views.pages?.[name]?.[field];
    if (value === null || (typeof value === 'string' && value.length <= 200) || (Number.isInteger(value) && value > 0)) viewTargets[name][field] = value;
  }
  let lastPages = '';
  const persistViewState = () => {
    const pages = Object.fromEntries(Object.entries(VIEW_FIELDS).map(([name, fields]) => [name, Object.fromEntries(fields.map(field => [field, viewTargets[name][field] ?? null]))]));
    const text = JSON.stringify(pages);
    if (text !== lastPages) { lastPages = text; views.pages = pages; saveViews(); }
  };
  // Real parliamentarians pertinent to the career: loaded in the background, then kept in step.
  const refreshContacts = async () => {
    try {
      await loadRealCollections(['politicians', 'parliamentaryGroups', 'offices', ...PARTY_LINK_COLLECTIONS]);
      store.syncRealContacts({ politicians: realDatabase.politicians ?? [], groups: realDatabase.parliamentaryGroups ?? [], offices: realDatabase.offices ?? [] });
      store.calibrateSociety(deputiesByRegion(realDatabase.politicians ?? []));
    } catch { /* contacts stay as saved when the archive cannot be loaded */ }
  };
  // The political forces of the game: registered parties and movements, and the coalitions that stand as one list (AVS), which are not parties but can be joined, campaign, poll and win.
  const realParties = () => politicalForces(realDatabase);
  const findParty = id => [...store.getState().dataset.parties, ...realParties()].find(item => item.id === id) ?? null;
  // The one resolver of a party's logo: the personal catalog of the account in use, by the party's stable identifier. A party the player made keeps its own original drawn mark when there is
  // none; no logo is ever matched by name, and no third-party logo comes with the game.
  // the logo of a party: the player's own, else the one the owner published for everyone (catalogue), else the one of a party the player founded
  const logoFor = party => (party?.id ? resolveLogo(party.id) : null) ?? (party?.id ? sharedLogoUrl(party.id) : null) ?? (party?.source === DATA_SOURCES.USER && party.logo?.kind === 'ref' && party.logo.partyId ? (resolveLogo(party.logo.partyId) ?? sharedLogoUrl(party.logo.partyId)) : null) ?? (party?.source === DATA_SOURCES.USER && party.logo ? userPartyLogo(party) : null);
  settled().then(() => import('./person-marks.js?v=20261228-2')).then(({ setPartyLogoResolver }) => setPartyLogoResolver(logoFor)).catch(() => {});
  // Verified party offices only: when the dataset has none, the field stays empty.
  const realLeader = partyId => {
    const roles = (realDatabase.partyLeaderships ?? []).filter(item => item.partyId === partyId && item.source === DATA_SOURCES.REAL && item.verified === true);
    const names = roles.map(item => { const figure = (realDatabase.politicalFigures ?? []).find(person => person.id === item.politicalFigureId && person.source === DATA_SOURCES.REAL && person.verified === true); return figure ? `${item.role}: ${figure.fullName}` : null; }).filter(Boolean);
    return names.length ? names.slice(0, 2).join(' · ') : null;
  };
  const selectableParties = () => [...store.getState().dataset.parties.filter(isSelectableParty), ...realParties().filter(isSelectableParty)];
  // MEF aliases (sameEntityAs) are names of a registered party, not parties: they never appear as separate rows,
  // but they still count when the owner adds a party (no duplicates under another name).
  const adminPartyRecords = () => [...(realDatabase.parties ?? []).map(party => ({ ...party, collection: 'parties' })), ...(realDatabase.politicalMovements ?? []).map(party => ({ ...party, collection: 'politicalMovements' })), ...(realDatabase.coalitions ?? []).filter(isCoalitionList).map(party => ({ ...party, collection: 'coalitions' }))].sort((a, b) => a.officialName.localeCompare(b.officialName, 'it'));
  const adminContext = () => ({
    parties: adminPartyRecords().filter(party => !party.sameEntityAs),
    knownParties: adminPartyRecords(),
    aliasesOf: id => adminPartyRecords().filter(party => party.sameEntityAs === id),
    politicians: [...(realDatabase.politicians ?? [])].sort((a, b) => a.fullName.localeCompare(b.fullName, 'it')),
    groups: realDatabase.parliamentaryGroups ?? [], offices: realDatabase.offices ?? [], pristine: pristineRecord, logoFor,
    // The admin area opens only for a session the server has confirmed; a player cannot create a PIN.
    unlocked: isAdminVerified(), available: Boolean(sharedApiUrl()), configured: loadSharedArchive()?.configured !== false, checking: admin.checking, loading: catalog.loadingPage === 'amministrazione'
  });
  // Every owner edit re-layers the archive over the real snapshot and redraws.
  // The owner's statistics: loaded when the tab opens or on «Aggiorna»; a figure that fails says why, nothing is made up.
  const loadAdminStats = async () => {
    admin.stats = { status: 'loading' }; render(store.getState(), store.getLastSaved());
    try { admin.stats = { status: 'ready', data: await fetchAdminStats(90) }; }
    catch (error) { admin.stats = { status: 'error', error: error.status === 401 ? 'Sessione del proprietario scaduta: inserisci di nuovo il PIN.' : (error.message || 'Statistiche non raggiungibili.') }; }
    render(store.getState(), store.getLastSaved());
  };
  const loadAdminReports = async () => {
    admin.reports = { status: 'loading' }; render(store.getState(), store.getLastSaved());
    try { admin.reports = { status: 'ready', data: await fetchAdminReports() }; }
    catch (error) { admin.reports = { status: 'error', error: error.status === 401 ? 'Sessione del proprietario scaduta: inserisci di nuovo il PIN.' : (error.message || 'Segnalazioni non raggiungibili.') }; }
    render(store.getState(), store.getLastSaved());
  };
  const adminDone = message => {
    refreshAdminOverrides(); refreshReference?.(); admin.message = message; render(store.getState(), store.getLastSaved());
    // Connected to the shared archive: the change is published for every player, and the page says "published" only when the server has confirmed it.
    if (isAdminVerified()) {
      admin.message = `${message} Salvato in questo browser; pubblicazione in corso…`; render(store.getState(), store.getLastSaved());
      publishSharedArchive().then(result => { admin.message = `${message} Pubblicato per tutti i giocatori (confermato dal server).${result.copyStored === false ? ' Questo browser non ha spazio per tenerne una copia: al prossimo avvio si rilegge dal server.' : ''}`; render(store.getState(), store.getLastSaved()); }).catch(error => { admin.message = `${message} NON pubblicato per i giocatori: ${error.message}`; render(store.getState(), store.getLastSaved()); });
    } else { admin.message = `${message} Salvato solo in questo browser: non è pubblicato per i giocatori finché non si collega l’archivio condiviso.`; render(store.getState(), store.getLastSaved()); }
  };
  const adminSelected = () => admin.tab === 'politici'
    ? { collection: 'politicians', id: admin.politicianId }
    : { collection: realDatabase.politicalMovements?.some(item => item.id === admin.partyId) ? 'politicalMovements' : realDatabase.coalitions?.some(item => item.id === admin.partyId) ? 'coalitions' : 'parties', id: admin.partyId };
  // Collapsible categories (weekly activities, campaign actions) reopen as the player left them.
  // A <details> without a key of its own gets one from where it sits (the page, the tab, the nearest card and its summary): every panel keeps open or closed what the player left,
  // across the redraws of a week, of a save and of a reload, instead of going back to its default each time the page is drawn again.
  const keyDetails = () => {
    const seen = new Map();
    for (const element of root.querySelectorAll?.('details:not([data-remember])') ?? []) {
      if (element.closest('[data-mobile-sheet], dialog, [data-wizard-backdrop]')) continue;
      const card = element.closest('[data-committee-id], [data-cadre], [data-remember], article[id], section[id]');
      const owner = card?.dataset?.committeeId ?? card?.dataset?.cadre ?? card?.id ?? card?.dataset?.remember ?? element.closest('.cm-card')?.querySelector?.('[data-committee-id]')?.dataset?.committeeId ?? '';
      const base = `auto|${root.querySelector('.page-wrap')?.dataset?.page ?? location.hash ?? ''}|${owner}|${(element.querySelector(':scope > summary')?.textContent ?? '').trim().replace(/\s+/g, ' ').replace(/\d+/g, '#').slice(0, 60)}`; // the numbers of a title (a count) are not part of its identity: a block the player closed stays closed when the count changes
      const nth = seen.get(base) ?? 0;
      seen.set(base, nth + 1);
      element.dataset.remember = `${base}|${nth}`;
    }
  };
  // A block with `data-fold-default="desktop"` is open on a computer and folded on a phone until the player decides (what the player decides is remembered); the automatic change is not taken for a choice.
  const restoreDetails = () => {
    keyDetails();
    const phone = typeof matchMedia === 'function' && matchMedia('(max-width: 600px)').matches;
    for (const element of root.querySelectorAll?.('details[data-remember]') ?? []) {
      const saved = views.open?.[element.dataset.remember];
      // A responsive accordion (data-fold-responsive) is always open on a computer, whatever was remembered on a phone, unless it is an accordion of the page (data-fold-wide), that opens and closes everywhere; on a phone it follows the player's choice, else its starting state.
      const wanted = element.hasAttribute('data-fold-responsive') ? (phone ? (typeof saved === 'boolean' ? saved : element.dataset.foldStart === 'open') : element.dataset.foldWide ? (typeof saved === 'boolean' ? saved : element.dataset.foldWide === 'open') : true)
        : typeof saved === 'boolean' ? saved : element.dataset.foldDefault === 'desktop' ? !phone : null;
      if (typeof wanted === 'boolean' && element.open !== wanted) { if (typeof saved !== 'boolean' || element.hasAttribute('data-fold-responsive')) element.dataset.autoToggle = '1'; element.open = wanted; }
      element.querySelector(':scope > summary')?.setAttribute('aria-expanded', String(element.open)); element.shownAs = element.open;
    }
  };
  // The choices in the campaign's selects (setup, theme, territory, rival, strategy) are saved with the game
  // (state.ui.campaignPicks): every redraw, reload or saved game draws them as the player left them, until another
  // campaign starts; the theme picked in the setup goes with the player into it.
  const campaignKey = state => state.campaign && state.campaign.status !== 'finished' ? state.campaign.id : 'setup';
  const campaignChoices = state => { const saved = state.ui?.campaignPicks; return saved?.key === campaignKey(state) && saved.values && typeof saved.values === 'object' ? saved.values : {}; };
  const CAMPAIGN_PICKS = [['[data-campaign-topic]', 'topic'], ['[data-campaign-territory]', 'territory'], ['[data-campaign-ally]', 'ally'], ['[data-campaign-strategy-topic]', 'strategyTopic'], ['[data-campaign-strategy-target]', 'strategyTarget'], ['input[name="campaign-strategy-live"]', 'strategy'], ['input[name="campaign-strategy"]', 'setup.strategy']];
  // Real data that could not be loaded at the start: the game runs with the rest and says what is missing.
  let retryingData = false;
  // A save that did not go through (or is not confirmed yet) is never hidden: the page says so on every screen, with the way to keep the career in a file.
  const saveAlert = () => {
    const status = store.saveStatus();
    if (!store.hasCareer() || (status.ok && !status.pending)) return '';
    const text = status.ok ? 'Il browser sta ancora scrivendo la carriera nel suo database: non chiudere la pagina finché non compare «Salvato».' : `Salvataggio non riuscito: ${esc(status.error)}`;
    return `<div class="save-alert ${status.ok ? 'is-pending' : 'is-failed'}" role="alert" data-save-alert="${status.ok ? 'pending' : 'failed'}"><span>${text}</span><button type="button" class="secondary-button" data-action="export-save">Esporta la carriera su file</button></div>`;
  };
  const dataNotice = () => {
    const missing = realDataFailures();
    if (!missing.length) return '';
    return `<div class="data-alert" role="alert">${glyph('alert', 16)}<span>Alcuni dati reali non sono disponibili: <strong>${esc(missing.map(item => dataLabel(item.name)).join(', '))}</strong>. Il gioco funziona con il resto; le parti che ne dipendono restano vuote.</span>${retryData ? `<button type="button" class="secondary-button" data-action="retry-data" ${retryingData ? 'disabled' : ''}>${retryingData ? 'Nuovo tentativo…' : 'Riprova'}</button>` : ''}</div>`;
  };
  // What waits in the Multiplayer, said on the opening screen and on the Home (ui/mp-notice.js): the counters are asked only when somebody is signed in, at most every few minutes.
  const mpNews = createMpNews({ call: async path => { const { mpCall } = await import('../core/mp-client.js?v=20261228-2'); return mpCall('GET', path); }, signedIn: () => (accountApiBase() && currentAccount()?.username) || '', changed: () => softRender() });
  // the wheel on the opening page: read once a minute at most, again when the page of the prizes is closed and at midnight in Italy; without an answer the card speaks of the prize of the day only
  const readHomeWheel = (force = false) => { const user = account.user?.username; if (MATCH || !menu.open || !user) return; const due = homeWheel.user !== user || Date.now() - homeWheel.at > 60_000 || (homeWheel.data && Date.now() > homeWheel.data.resetAt); if (!force && !due) return; if (homeWheel.user !== user) { homeWheel.data = null; homeWheel.read = false; } homeWheel.user = user; homeWheel.at = Date.now(); const mark = () => JSON.stringify([homeWheel.data?.free, homeWheel.data?.premium, homeWheel.data?.waiting, homeWheel.data?.bonus, homeWheel.data?.campaign]), before = mark();
    accountApi.accountCall('/api/account/wheel').then(data => { homeWheel.data = data?.free && data?.premium ? data : null; homeWheel.skew = (Number(data?.now) || Date.now()) - Date.now(); }, error => { if (error?.status === 404) homeWheel.data = null; }).then(() => { homeWheel.read = true; if (menu.open && account.user?.username === user && mark() !== before) render(store.getState(), store.getLastSaved()); offerThanks(); }); };
  let offerThanks = () => {};   // the thank-you of the update (ui/update-thanks.js), on the opening page
  let passPromo = null, startPassPromo = () => {};   // the invitation to the Pass (ui/pass-promo.js), loaded when the game is at rest
  const askMpNews = () => (globalThis.requestIdleCallback ?? (fn => setTimeout(fn, 1200)))(() => mpNews.refresh(), { timeout: 2500 });
  // What the tutorial's practice needs to know that the interface does not keep (the explicit save): a memory of this session only, cleared at every step; nothing of it is saved.
  const tutorialProof = {};
  // A block of another page that a link pointed to (data-nav + data-scroll): reached once that page is drawn.
  let pendingScroll = null;
  let campaignGotoBusy = false;
  const scrollPending = () => {
    // (a plain id, or a CSS selector when it starts with «.» or «[»: the button itself is then centred, not the top of a block)
    const bySelector = /^[.[]/.test(pendingScroll ?? '');
    const target = pendingScroll ? (bySelector ? globalThis.document?.querySelector?.(pendingScroll) : globalThis.document?.getElementById?.(pendingScroll)) : null;
    if (!target) return;
    pendingScroll = null;
    const wrapper = target.closest?.('details.hqc-fold-band');
    if (wrapper && !wrapper.open) wrapper.open = true;
    target.scrollIntoView?.({ block: bySelector ? 'center' : 'start' });
  };
  // The mark of a real win (an election won, a congress won): shown once, discreetly, at the bottom of the page. The motion plays only the first time that mark is drawn (a redraw shows it still),
  // never with reduced motion, and the mark leaves the game for good when it ends (a few seconds, or the player closes it): a reload or a saved game does not bring it back.
  // The official result of a vote or of a congress: a card at the centre, closed by the player (button or Escape), never twice. It does not block the page: no backdrop takes the clicks.
  let outcomeDrawn = null, outcomeDrawnAt = 0;
  const outcomeCard = state => {
    const pending = pendingOutcome(state.game);
    if (!pending) { outcomeDrawn = null; return ''; }
    // «new» lasts the few seconds of the effect, not just the first render: a redraw of the page in those seconds (data arriving, the clock) must not take the confetti away.
    if (outcomeDrawn !== pending.id) { outcomeDrawn = pending.id; outcomeDrawnAt = Date.now(); }
    const fresh = Date.now() - outcomeDrawnAt < 6000;
    return renderOutcome(pending, { fresh, career: state.career?.id ?? '' });
  };
  // The popup of the rewards: one notice at a time, the next after the player dismisses it; it waits while a wizard, the main menu, a confirmation or an outcome card is on screen.
  let shownNotices = '';
  // An animation of the country, a short film or the night of the count: no window opens over them.
  const onStage = state => Boolean(state.scene || state.night || store.countrySceneView?.() || store.cinematicView?.());
  // The window of the prize of the day (once for each prize: ui/daily-prize.js) and what the last video for doubling answered.
  let dailyPopup = null, dailyMessage = '';
  const noticeKey = () => `${(rewardsApi?.notices?.() ?? []).map(item => item.id).join('|')}#${rewardsApi?.popupDue?.() ?? ''}#${rewardsApi?.doublable?.().map(item => item.ledgerId).join('|') ?? ''}`;
  const rewardNoticeOverlay = state => {
    const list = rewardsApi?.notices?.() ?? [];
    const blocked = !state.game || wizard || menu.open || pendingConfirm || pendingCelebration(state.game) || newsPopup || reportOpen || onStage(state) || hasUnseenProtest(state);
    if (!blocked && !list.length && !dailyPopup) { const day = rewardsApi?.popupDue?.(); if (day) { dailyPopup = { day, phase: 'ready' }; rewardsApi.popupShown(day); } }
    shownNotices = noticeKey();
    if (blocked) return '';
    if (dailyPopup) {
      const snapshot = rewardsApi.snapshot();
      if (dailyPopup.phase === 'ready' && !dailyPopup.busy && !snapshot.ready.some(item => item.day === dailyPopup.day)) dailyPopup = null;   // taken elsewhere
      else return renderDailyPopup(dailyPopup, snapshot);
    }
    return list.length ? renderRewardNotice(list[0], list.length) : '';
  };
  const redrawRewards = () => render(store.getState(), store.getLastSaved());
  const dailyClick = event => {
    const later = event.target.closest('[data-daily-later]');
    if (later) { dailyPopup = null; redrawRewards(); return true; }
    const claim = event.target.closest('[data-daily-claim]');
    if (claim) {
      const day = claim.dataset.dailyClaim, option = claim.dataset.dailyOption == null ? null : Number(claim.dataset.dailyOption);
      const prize = rewardsApi?.snapshot?.().ready.find(item => item.day === day);
      if (!prize) return true;
      claim.disabled = true; if (dailyPopup) dailyPopup.busy = true;
      rewardsApi.claimDailyPrize({ day, option }).then(out => {
        const why = out.ok ? '' : out.reason === 'rete' ? 'Il servizio non risponde: il premio resta tuo e la richiesta parte da sola appena torna la rete.' : out.reason === 'altrove' ? 'Questo premio è già stato riscattato su un altro dispositivo.' : out.reason === 'senza-carriera' ? 'Apri una carriera per ricevere il premio: resta disponibile.' : 'Il premio non è disponibile in questo momento.';
        if (out.ok) dailyPopup = { day, phase: 'done', taken: prize.options[option ?? 0], ledgerId: out.ledgerId ?? null, deposit: Boolean(out.deposit) };
        else { dailyPopup = null; if (why) store.getState().ui.toast = why; }
        redrawRewards();
      }).catch(() => { dailyPopup = null; redrawRewards(); });
      return true;
    }
    const twice = event.target.closest('[data-daily-double]');
    if (twice) {
      twice.disabled = true;
      rewardsApi?.double(twice.dataset.dailyDouble).then(async out => { const text = (await import('./daily-prize.js?v=20261228-2')).doubleMessage(out); if (dailyPopup) dailyPopup.message = text; else dailyMessage = text; redrawRewards(); }).catch(() => {});
      return true;
    }
    return false;
  };
  let celebrationDrawn = null;
  let celebrationTimer = null;
  const celebrationBanner = state => {
    const pending = pendingCelebration(state.game);
    if (!pending) { celebrationDrawn = null; return ''; }
    if (pendingOutcome(state.game)?.celebrationId === pending.id) return '';
    const fresh = celebrationDrawn !== pending.id;
    celebrationDrawn = pending.id;
    if (fresh) { clearTimeout(celebrationTimer); celebrationTimer = setTimeout(() => store.dismissCelebration(pending.id), 9000); }
    return `<aside class="celebration ${fresh ? 'is-new' : ''}" role="status" aria-live="polite" data-celebration="${esc(pending.id)}"><span class="celebration-mark" aria-hidden="true">${icon('spark', 18)}</span><div><strong>${esc(pending.title)}</strong>${pending.body ? `<small>${esc(pending.body)}</small>` : ''}</div><button type="button" class="celebration-close" data-celebration-dismiss="${esc(pending.id)}" aria-label="Chiudi">×</button></aside>`;
  };
  // Crossing the phone breakpoint (rotation, window) re-applies the open/closed state of the responsive blocks.
  if (typeof matchMedia === 'function') { try { matchMedia('(max-width: 600px)').addEventListener('change', () => restoreDetails()); } catch { /* old browsers: the next redraw does it */ } }
  // The horizontal menus (section tabs, sub-navigation, archive tabs, wizard chips) are redrawn with the page: their scroll position is kept, and the selected tab is brought into view only when it is not already visible.
  const H_SCROLLERS = '.sx-tabs,.section-subnav,.archive-tabs,.main-nav,.mobile-tabbar,.wizard-chips,[role="tablist"]';
  const hKey = el => `${el.className}|${el.getAttribute?.('aria-label') ?? ''}`;
  const snapshotHScroll = () => { try { const seen = {}; return [...root.querySelectorAll(H_SCROLLERS)].map(el => { const key = hKey(el); const n = seen[key] = (seen[key] ?? -1) + 1; return { key, n, left: el.scrollLeft }; }); } catch { return []; } };
  const showChosenTab = el => {
    const active = el.querySelector('.active,[aria-selected="true"],[aria-current="page"],[aria-pressed="true"]');
    if (!active || el.scrollWidth <= el.clientWidth + 2) return;
    const left = active.offsetLeft - (el.offsetLeft && el.contains(active.offsetParent) ? 0 : el.offsetLeft), right = left + active.offsetWidth;
    if (left < el.scrollLeft || right > el.scrollLeft + el.clientWidth) el.scrollLeft = Math.max(0, left - Math.round((el.clientWidth - active.offsetWidth) / 2));
  };
  // The translation arrives just after the drawing and makes the labels longer: the strips just drawn bring the chosen tab back into view (the others stay where the player left them).
  afterTranslation(nodes => { try { for (const node of nodes) { if (node.matches(H_SCROLLERS)) showChosenTab(node); node.querySelectorAll(H_SCROLLERS).forEach(showChosenTab); fadeScrollableTabs(node); } } catch { /* a scroll position is a convenience */ } });
  const restoreHScroll = saved => { try {
    const seen = {};
    for (const el of root.querySelectorAll(H_SCROLLERS)) {
      const key = hKey(el); const n = seen[key] = (seen[key] ?? -1) + 1;
      const before = saved.find(item => item.key === key && item.n === n);
      if (before) el.scrollLeft = before.left;
      showChosenTab(el);
    }
    // the sidebar scrolls inside itself: the page open is always in view, whatever the height of the window (a phone has no sidebar: nothing is measured)
    if (typeof matchMedia !== 'function' || !matchMedia('(max-width: 700px)').matches) root.querySelector?.('.main-nav .nav-sub-item.active')?.scrollIntoView?.({ block: 'nearest' });
  } catch { /* a scroll position is a convenience */ } };
  // the thank-you reward of the update looks at every redraw for a quiet moment (set below, where the platform is known)
  let welcomeHook = () => {};
  // Everything that writes comes first, everything that measures after, once: the browser lays the page out one time for each redraw.
  const softRender = () => { softDraw = true; try { render(store.getState(), store.getLastSaved()); } finally { softDraw = false; } };
  const render = (state, lastSaved) => { if (getLanguage() !== 'it') keepNames('account', [account.user?.username, account.user?.email, account.user?.name, account.user?.displayName]); const hSaved = snapshotHScroll(); settings = loadSettings(settingsScope()); setForceColorOverrides(new Map((state.world?.parties ?? []).filter(item => item.brandColor && /^#[\da-f]{6}$/i.test(item.color ?? '')).map(item => [item.id, item.color]))); syncBanner(); replaced = true; renderFrame(state, lastSaved); if (!replaced) { armToast(state); return; } restoreDetails(); restoreFoundForm(); paintMergePreview(); markPlanned(); paintLogoEditor(); restoreHScroll(hSaved); fadeScrollableTabs(root); dressPage(state); paintPlace(state); warmProjection(state); pointTutorialTarget(); persistViewState(); scrollPending(); settleRadioVoice(); openPendingArticle(); welcomeHook(); };
  // The six optional scenes of the weekly activities (core/activity-scenes.js, loaded on demand): «Partecipa» opens the animated scene, «Simula» plays it by the best choices with no stage; there is no third button (an activity not chosen is simply left alone).
  // Nothing starts by itself.
  const startActivityScene = async (activityId, quick) => {
    try {
      const target = root.querySelector(`[data-activity-target="${activityId}"]`)?.value ?? null;
      const result = await store.startActivityScene(activityId, { quick, target });
      playSound(quick && result?.report?.tone === 'bad' ? 'failure' : 'confirm');
      if (!quick) window.scrollTo?.({ top: 0 });
    } catch (error) { playSound('failure'); store.getState().ui.toast = notices.important(error.message); render(store.getState(), store.getLastSaved()); }
  };
  // The radio reads only while its page is on screen: leaving it (or drawing a page without the bulletin) stops the voice; the buttons and the highlighted sentence follow the reading.
  // (armed for a moment, not consumed by the first redraw: the page change draws the newsroom more than once)
  // The archive of the articles with no filter: an article pointed at from elsewhere is always in it.
  const wholeNewsArchive = () => { views.newsFilter = 'articoli'; views.newsCategory = 'tutte'; views.newsOutlet = 'tutte'; delete views.filters.newsScope; delete views.filters.newsWords; delete views.filters.newsOrder; views.filters.newsSize = 60; };
  const openPendingArticle = () => {
    if (!pendingArticle) return;
    if (Date.now() > pendingArticle.until) { pendingArticle = null; return; }
    const card = [...(root.querySelectorAll?.('[data-article]') ?? [])].find(item => item.dataset.article === pendingArticle.id);
    if (!card) return;
    card.querySelector('details')?.setAttribute('open', '');
    if (!pendingArticle.shown) { pendingArticle.shown = true; card.scrollIntoView?.({ block: 'center' }); }
  };
  // The reading voice is a module of its own, fetched when a page that offers it is drawn (or at the first speech): until then there is nothing to settle.
  let radioVoiceWired = false;
  const wireRadioVoice = voice => {
    if (radioVoiceWired) return voice; radioVoiceWired = true;
    voice.onVoiceChange(() => { voice.syncVoiceDom(root); if (voice.voiceStatus() === 'error') render(store.getState(), store.getLastSaved()); });
    // The list of voices of some browsers arrives after the page: the reading control appears once there is an Italian voice.
    voice.onVoicesChange(() => { if (voice.voiceStatus() === 'idle') render(store.getState(), store.getLastSaved()); });
    return voice;
  };
  const settleRadioVoice = () => {
    const voice = radioVoiceApi.now();
    if (!voice) { if (root.querySelector?.('[data-voice-target]')) radioVoiceApi().then(wireRadioVoice).then(loaded => loaded.syncVoiceDom(root)).catch(() => {}); return; }
    const what = voice.voiceTarget(); if (what && ![...(root.querySelectorAll?.('[data-voice-target]') ?? [])].some(button => button.dataset.voiceTarget === what)) voice.stopVoice(); voice.syncVoiceDom(root);
  };
  const tutorialCard = state => renderTutorialCard(state, state.ui.activePage, { ...tutorialFacts(state), ui: { filters: views.filters, tabs: views.tabs, newsFilter: views.newsFilter, proof: tutorialProof } });
  // A window of the menu drawn again (a setting changed, the account or the translator answered late) stays where the reader was: same place, same control in focus, same details open, and a jump to a group still under
  // way ends where it was going. Another window, or another section of it, starts from its top.
  const popupKey = body => `${menu.view}|${body.querySelector('h2')?.textContent ?? ''}|${[...body.querySelectorAll('[role="tab"][aria-selected="true"], [aria-current="page"]')].map(item => item.textContent.trim()).join('|')}`;
  const holdPopup = () => {
    const body = root.querySelector?.('.menu-popup-body'); if (!body) return null;
    const focused = body.contains(globalThis.document?.activeElement) && globalThis.document.activeElement !== body ? globalThis.document.activeElement : null;
    const data = focused ? Object.entries(focused.dataset).filter(([, value]) => value.length < 80).map(([name, value]) => `[data-${name.replace(/[A-Z]/g, letter => `-${letter.toLowerCase()}`)}="${globalThis.CSS?.escape ? CSS.escape(value) : value}"]`).join('') : '';
    return { key: popupShown, top: body.scrollTop, focus: data ? focused.tagName.toLowerCase() + data : null, open: [...body.querySelectorAll('details')].map(item => item.open) };
  };
  const settlePopup = held => {
    const body = root.querySelector?.('.menu-popup-body'); popupShown = body ? popupKey(body) : '';   // (read before the page is put in another language)
    if (!body || !held || popupShown !== held.key) return;
    const details = [...body.querySelectorAll('details')]; if (details.length === held.open.length) details.forEach((item, at) => { item.open = held.open[at]; });
    body.scrollTop = held.top;
    const group = settingsJumping && settingsJumping.until > Date.now() ? [...body.querySelectorAll('[data-settings-group]')].find(item => item.dataset.settingsGroup === settingsJumping.id) : null;
    if (group) { const fold = group.querySelector('.settings-fold'); if (fold) fold.open = true; group.tabIndex = -1; group.scrollIntoView({ block: 'start' }); group.focus({ preventScroll: true }); return; }
    if (pendingConfirm) return;
    let target = null; try { target = held.focus ? body.querySelector(held.focus) : null; } catch { /* a value the selector cannot say */ }
    target?.focus?.({ preventScroll: true });
  };
  let settingsJumping = null, popupShown = '';
  // The menu and the creator of a career are written whole: the same screen drawn again (data that arrive, the account that answers, a choice made in it) is patched in place (ui/dom-patch.js), so it is never
  // emptied and shown again and its entrances do not play twice. Another screen is written from nothing.
  let wholeShown = '';
  const drawWhole = (view, html) => {
    const shell = root.querySelector?.(':scope > .app-shell');
    if (wholeShown === view && shell?.classList.contains('menu-shell') && root.ownerDocument?.createElement) patchDom(root, html); else root.innerHTML = html;
    wholeShown = view; drawnShell = null;
    if (settings.interfaceMotion !== 'off') queueMicrotask(() => settleRedraw(root, view));
  };
  // A page whose code is still arriving does not take the screen: what is on view stays for a moment and the finished page replaces it in one go. Only a slow arrival shows «Carico la pagina…».
  const LAZY_HOLD_MS = 900;
  let holdSince = 0, holdTimer = null, mpCodeHere = false;
  const holdScreen = () => {
    const shell = root.querySelector?.(':scope > .app-shell, :scope > politicando-multiplayer');
    if (!shell || shell.querySelector('[data-lazy-loading]')) return false;
    const now = globalThis.performance?.now?.() ?? 0; holdSince ||= now;
    if (now - holdSince >= LAZY_HOLD_MS) return false;
    holdTimer ??= globalThis.setTimeout?.(() => { holdTimer = null; softRender(); }, LAZY_HOLD_MS);
    replaced = false; return true;
  };
  const renderFrame = (state, lastSaved) => {
    chartTips?.hideChartTip();
    // The Multiplayer draws the whole frame of the game by itself (ui/mp-shell.js: the same sidebar, bars and containers, with its own destinations), from the menu as well as from the career: here there are only its
    // element, never replaced while it stays on screen, and what every page shares (the confirmation, the short notes).
    const mpFrom = wizard ? null : menu.open ? (menu.view === 'multiplayer' ? 'menu' : null) : state.ui.activePage === 'multiplayer' && !state.scene && !state.night ? 'career' : null;
    // inside a match the page of the Multiplayer is the dashboard of the challenge (ui/match-page.js)
    if (mpFrom && !MATCH) {
      let host = root.querySelector?.(':scope > politicando-multiplayer');
      if (!host && !mpCodeHere && holdScreen()) { import('./multiplayer-page.js?v=20261228-2').then(() => { mpCodeHere = true; softRender(); }).catch(() => { holdSince = -Infinity; }); return; }
      if (!host || host.dataset.from !== mpFrom) { root.innerHTML = `<politicando-multiplayer data-from="${mpFrom}"><div class="app-shell"><main class="main-area"><div class="page-wrap">${LOADING_HTML}</div></main></div></politicando-multiplayer><div class="app-shell mp-app-extras"></div>`; import('./multiplayer-page.js?v=20261228-2').catch(() => {}); }
      root.lastElementChild.innerHTML = `${mpFrom === 'career' && state.game ? tutorialCard(state) : ''}${renderConfirmDialog(pendingConfirm)}${toastHtml(state)}`;
      armToast(state);
      if (pendingConfirm) root.querySelector?.('[data-confirm="cancel"]')?.focus?.();
      return;
    }
    // A career or a night that is not on screen leaves nothing of the motion of the election night behind (memory of rows, bars, counters, frames).
    if (!state.night && nightMotionLoaded) nightMotionLoaded.resetNightMotion();
    if (menu.open && !wizard) {
      if (menu.view === 'home') { askMpNews(); startPassPromo(); }
      const held = holdPopup();
      drawWhole(`menu|${menu.view}`, `<div class="app-shell menu-shell">${saveAlert()}${dataNotice()}${renderMainMenu(menu, menuContext())}${renderConfirmDialog(pendingConfirm)}${toastHtml(state)}</div>`);
      if (pendingConfirm) root.querySelector?.('[data-confirm="cancel"]')?.focus?.();
    else root.querySelector?.('[data-reward-notice-dismiss]')?.focus?.({ preventScroll: true });
      // First-run steps: on a phone the panel sits below the menu list, so it is brought into view.
      // The steps and views open as a dialog over the homepage: nothing to scroll to; the dialog takes the focus.
      if (menu.reveal) menu.reveal = false;
      root.querySelector?.('.menu-popup-body')?.focus?.({ preventScroll: true });
      settlePopup(held);
      return;
    }
    // The creator of a new career is a screen of its own: the career in progress (menu, topbar, pages) is not drawn behind it, so it can never be taken for the career being opened.
    if (wizard) {
      drawWhole(`wizard|${wizard.step ?? ''}`, `<div class="app-shell menu-shell wizard-only"><div class="wizard-under" inert aria-hidden="true">${renderMainMenu({ ...menu, view: 'home' }, menuContext())}</div>${renderCareerWizard(state, wizard, realParties(), logoFor, realDatabase.parliamentaryGroups ?? [], realDatabase.partyLeaderships ?? [], realDatabase.politicalFigures ?? [], realDatabase.politicians ?? [], wizardTerritoryView(), wizardDataStatus(), store.pollScenarioView(pollScenarioOf(wizard)))}${renderConfirmDialog(pendingConfirm)}${toastHtml(state)}</div>`);
      if (pendingConfirm) root.querySelector?.('[data-confirm="cancel"]')?.focus?.();
      return;
    }
    // A scene (the television debate) is a screen of its own while it lasts, like the election night: the career is not drawn, its time does not move.
    if (state.scene) {
      root.innerHTML = `<div class="app-shell scene-shell"><div class="night-menu-row"><button type="button" class="ghost-button" data-action="menu">Menu</button></div>${renderScene(state, { identity: careerIdentity(state), motion: settings.sceneMotion })}${renderConfirmDialog(pendingConfirm)}${toastHtml(state)}</div>`;
      armToast(state);
      afterSceneRender(state);
      return;
    }
    // The election night is a screen of its own while it lasts: the career (menu, topbar, pages) is not drawn, the time of the career does not move, the menu stays reachable.
    if (state.night) {
      root.innerHTML = `<div class="app-shell night-shell"><div class="night-menu-row"><button type="button" class="ghost-button" data-action="menu">Menu</button></div>${renderElectionNight(state, { tab: nightTab, area: nightArea, boundaries: realDatabase.italyBoundaries ?? null })}${renderConfirmDialog(pendingConfirm)}${toastHtml(state)}</div>`;
      nightMotionApi().then(module => module.playNightMotion(root, { motion: settings.sceneMotion, key: state.night.key })).catch(() => {});
      armToast(state);
      return;
    }
    // The weekly pop-up of the newsroom: the week is looked at once (the save remembers it), never while something else asks for the player's attention and never if the player turned it off.
    // (one window at a time: the outcome of a vote and a protest that asks for an answer come first)
    const outcomeOpen = Boolean(pendingOutcome(state.game));
    if (!newsPopup && !wizard && !reportOpen && !pendingConfirm && !outcomeOpen && !menu.open && state.game && state.ui.activePage !== 'notizie' && !onStage(state) && state.campaign?.status !== 'finished' && popupsReady() && !hasUnseenProtest(state)) {
      const items = store.weeklyNewsPopup({ enabled: settings.newsPopup === 'on' && newsPopupHoldWeek !== state.game.week.index });
      if (items.length) newsPopup = { items: items.map(popupItem) };
    }
    const player = state.dataset.politicians.find(p => p.id === state.career.playerId);
    const partyId = player ? player.partyId : state.career.partyId;
    const party = findParty(partyId);
    const current = { ...(pages[state.ui.activePage] ?? pages.panoramica), ...(regimeSkin(state, state.ui.activePage) ?? {}) };
    const eventList = [...state.dataset.events].filter(e => e.date >= state.clock.currentDate).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 4);
    const playerForce = state.world?.parties?.find(item => item.isPlayer);
    // The party's identity (colour, mark, logo, name) is computed once, in party-identity.js, and every screen of the career reads it: the colour of the party the player is in leads
    // the interface; an independent has a neutral one. It follows the party the player belongs to now, so changing party or founding one changes it everywhere.
    const identity = careerIdentity(state);
    // (read before the page is written: asked after, it would make the browser lay the whole new page out)
    const sceneBefore = readScene(root), atTop = (globalThis.scrollY ?? 0) < 60, oldWrap = root.querySelector?.('.page-wrap'), wasLoading = onlyLoading(oldWrap), midEntry = enteredPage === state.ui.activePage && !wasLoading && oldWrap?.classList?.contains('is-entering') ? performance.now() - enteredAt : null;
    const markup = `
      <div class="app-shell${wizard ? ' wizard-open' : ''}" data-identity="${identity.kind}" data-identity-source="${identity.source}" style="${identityVars(identity)}">
        <aside class="sidebar">
          <a class="brand" href="#panoramica" aria-label="Politicando 2026, Home"><img class="brand-logo side-logo" src="icons/logo-politicando-640.webp" srcset="icons/logo-politicando-240.webp 240w, icons/logo-politicando-640.webp 640w" sizes="112px" width="112" height="112" alt="POLITICANDO 2026" decoding="async" /></a><div class="brand-subtitle">Una carriera nella<br/>politica italiana</div>${store.hasCareer() && state.game ? (stateFormOf(state) && !stateFormAllows(stateFormOf(state), 'parties') ? regimeChip(state) : partyChip(identity, regimeRoleTitle(state) ?? state.game.party?.rankTitle)) : ''}
          <nav class="main-nav" aria-label="Navigazione principale">${SECTIONS.map(base => { const section = sectionLabelled(base, state); const open = mainSectionActive(section.id, state.ui.activePage); const entries = sectionEntries(base, state); if (!entries.length) return ''; return `<div class="nav-section ${open ? 'is-open' : ''}"><button class="nav-item ${open ? 'active' : ''}" data-nav="${entries[0].page}" aria-label="${section.label}" title="${section.label}" aria-current="${open ? 'page' : 'false'}"${entries.length > 1 ? ` aria-expanded="${open}"` : ''}>${icon(section.glyph, 19)}<span>${section.label}</span>${entries.length > 1 ? `<i class="nav-caret" aria-hidden="true">${icon('chevron', 14)}</i>` : ''}</button>${open && entries.length > 1 ? `<div class="nav-sub" role="group" aria-label="${section.label}">${entries.map(entry => `<button type="button" class="nav-sub-item ${entryOn(entry, entries, state.ui.activePage, territory) ? 'active' : ''}" ${entryAttrs(entry)}>${entry.label}</button>`).join('')}</div>` : ''}</div>`; }).join('')}</nav>
          <div class="sidebar-bottom"><button class="nav-item sidebar-account ${state.ui.activePage === 'profilo' || state.ui.activePage === 'politici' ? 'active' : ''}" data-nav="profilo" aria-label="Profilo" title="Profilo">${icon('person', 19)}<span>Profilo</span></button><button class="nav-item sidebar-account ${state.ui.activePage === 'impostazioni' ? 'active' : ''}" data-nav="impostazioni" aria-label="Impostazioni" title="Impostazioni">${icon('settings', 19)}<span>Impostazioni</span></button><div class="save-status"><span class="save-dot"></span><span>${lastSaved}</span></div></div>
        </aside>
        <nav class="mobile-tabbar" aria-label="Navigazione rapida">${mobileBarOf(state).map(id => { const section = sectionLabelled(SECTIONS.find(item => item.id === id), state); const on = mainSectionActive(id, state.ui.activePage); return `<button type="button" class="mobile-tab ${on ? 'active' : ''}" data-nav="${sectionTarget(section)}" aria-current="${on ? 'page' : 'false'}">${icon(section.glyph, 21)}<span>${section.short ?? section.label}</span></button>`; }).join('')}<button type="button" class="mobile-tab ${mobileBarOf(state).some(id => mainSectionActive(id, state.ui.activePage)) ? '' : 'active'}" data-mobile-more aria-expanded="false" aria-controls="mobile-sheet">${icon('menu', 21)}<span>Altro</span></button></nav>
        ${mobileSheet(state, lastSaved, territory)}
        ${store.hasCareer() && state.game && !wizard && !menu.open ? tutorialCard(state) : ''}
        <main class="main-area">
          ${topBand(state, party, store.hasCareer())}
          <header class="topbar"><div class="topbar-title"><span class="topbar-brands"><img class="topbar-brand" src="icons/logo-politicando-240.webp" srcset="icons/logo-politicando-240.webp 240w, icons/logo-politicando-640.webp 640w" sizes="96px" width="96" height="96" alt="POLITICANDO 2026" decoding="async" />${store.hasCareer() && state.game ? topbarParty(identity) : ''}</span><strong>${current.title}</strong><span>${current.intro}</span></div><div class="top-actions"><div class="top-tools"><button class="icon-button menu-button" data-action="menu" aria-label="Torna alla schermata iniziale (menu principale)" title="Schermata iniziale: Nuova partita, Continua, Carica partita">${icon('home', 17)}</button><button class="icon-button" aria-label="Salva carriera" title="Salva carriera" data-action="save">${icon('save', 17)}</button><button type="button" class="shop-chip" data-action="shop" aria-label="Apri il negozio" title="Negozio">${icon('bag', 17)}<span>Negozio</span></button></div><div class="top-time"><button type="button" class="date-chip" data-action="date-picker" aria-haspopup="dialog" title="Scegli un giorno e avanza fino a quella data" aria-label="Scegli un giorno e avanza fino a quella data" ${state.game.status === 'ended' ? 'disabled' : ''}>${icon('calendar', 16)}<span>${fullDate(state.clock.currentDate)}</span></button><span class="week-chip">Settimana ${state.game.week.index} · ${state.game.week.ap}/${state.game.week.maxAp} giorni</span><button class="advance-button" data-action="advance" ${state.game.status === 'ended' ? 'disabled' : ''}>${state.campaign?.status === 'active' ? 'Avanza campagna' : 'Chiudi settimana'} ${icon('arrow', 17)}</button></div></div></header>
          ${wizard ? '' : saveAlert()}${wizard ? '' : dataNotice()}${wizard || state.ui.activePage !== 'panoramica' ? '' : mpNews.strip()}<div class="page-wrap">${wizard ? '' : (state.ui.activePage === 'panoramica' ? renderHeadquarters(state, { identity, partyName: identity.kind === 'partito' ? identity.name : null, partyLogo: identity.logo, newsFilter: views.newsFilter, newsCategory: views.newsCategory, newsOutlet: views.newsOutlet, filters: views.filters, notices: notices.history(noticeScope()), expanded: views.homeExpand ?? {} }) : subpage(state, current, player, party, eventList, catalog, { adsPrivacy: () => adMob.consent().privacyOptions === true, logoFor, identity, homePlace: () => store.homePlace(), nationalOverview: () => store.nationalOverview(), leavePreview: () => (store.getState().game?.party ? store.leavePartyPreview() : null), programView: () => store.programView(), challengeView: () => store.challengeView(), initiativeContext: area => store.initiativeContext(area), allyKinds: () => store.allyActivityKinds(), allyActivities: () => store.allyActivities(), allyOdds: (kind, partner) => { try { return store.allyActivityOdds(kind, partner); } catch { return null; } }, funds: state.game?.resources?.funds ?? 0, capital: state.game?.resources?.politicalCapital ?? 0, referendumTargets: () => store.referendumTargets(), referendumCheck: draft => store.referendumCheck(draft), constitutionalReforms: () => store.constitutionalReforms(), ministryView: () => { try { return store.ministryView(); } catch { return null; } }, requestActions: id => { try { return store.requestActions(id); } catch { return []; } }, presidencyView: () => store.presidencyView(), regimeView: () => store.regimeView(), riseView: () => (MATCH ? null : store.riseView()), civicView: () => store.civicView(),
          notices: () => notices.history(noticeScope()), peopleView: () => store.peopleView(), socialView: () => store.socialView(), socialForecast: request => store.socialForecast(request), socialDraft: request => store.socialDraftView(request), localRace: type => store.localRaceView(type, realParties()), talksView: () => store.talksView(), talkProblem: request => store.talkProblem(request), secretariatView: () => store.secretariatView(), regimeOrgsView: () => store.regimeOrgsView(), regimeLandsView: () => store.regimeLandsView(), italyBoundaries: () => realDatabase.italyBoundaries ?? null, countryScenes: () => store.countryScenes(), countrySceneCast: (kind, extra) => store.countrySceneCast(kind, extra), figuresView: () => store.figuresView(), appointmentsView: () => store.appointmentsView(), partyLists: () => store.partyLists(), lawCycleView: () => store.lawCycleView(), personalView: () => store.personalView(), labScenarios: () => labScenarioList, labCommands: () => store.labDescribe(), labUndo: () => store.labUndoDepth(), electoralGeography: () => store.electoralGeography?.() ?? null, campaignPicks: campaignChoices(state), parties:realParties(), selectable:selectableParties(), findParty, realLeader, admin, adminContext, territory, realLaws, archive, views, tabFor, settings, lastSaved, account, rewards: () => withAdBlock(store, rewardsApi?.snapshot() ?? null), dailyMessage: () => dailyMessage, allianceOdds: id => { try { return store.allianceOdds(id); } catch { return null; } }, inviteOdds: id => { try { return store.inviteOdds(id); } catch { return null; } }, programAnalysis: (id, other) => { try { return store.programAnalysis(id, other); } catch { return null; } }, allianceTalkOptions: electionId => { try { return store.allianceTalkOptions(electionId); } catch { return null; } }, previewTerm: (proposal, electionId) => { try { return store.previewAllianceTerm(proposal, electionId); } catch { return null; } }, allianceNegotiations: () => { try { return store.allianceNegotiations(); } catch { return []; } }, allianceRequests: () => { try { return store.allianceRequests(); } catch { return null; } }, coalitionElections: () => { try { return store.coalitionElections(); } catch { return []; } }, coalitionCandidates: id => { try { return store.coalitionCandidates(id); } catch { return []; } }, refusedUntil: id => { try { return store.refusedUntil(id); } catch { return null; } }, inviteBlock: id => { try { return store.inviteBlock(id); } catch { return null; } },
    inviteImpact: id => { try { return store.inviteImpact(id); } catch { return null; } }, allianceBlock: id => { try { return store.allianceBlock(id); } catch { return null; } }, allianceWindow: () => store.allianceWindow(), raceOptions: id => { try { return store.raceCandidates(id, racePeople()); } catch { return null; } } }))}</div>${wizard ? '' : `<footer class="app-foot">${supportContact('app-support')}</footer>`}
        </main>
        ${wizard ? '' : renderCountryScene(store.countrySceneView?.() ?? null)}${wizard ? '' : renderCinematic(store.cinematicView?.() ?? null)}
        ${wizard ? renderCareerWizard(state, wizard, realParties(), logoFor, realDatabase.parliamentaryGroups ?? [], realDatabase.partyLeaderships ?? [], realDatabase.politicalFigures ?? [], realDatabase.politicians ?? [], wizardTerritoryView(), wizardDataStatus(), store.pollScenarioView(pollScenarioOf(wizard))) : ''}
        ${catalog.selectedPoliticianId ? renderPoliticianProfile(catalog.selectedPoliticianId,{loading:catalog.profileLoading,logoFor}) : ''}
        ${catalog.selectedPartyId ? renderPartyProfile(catalog.selectedPartyId,logoFor) : ''}
        ${reportOpen ? renderWeeklyReport(state) : ''}
        ${newsPopup && !reportOpen && !pendingConfirm && !outcomeOpen ? newsPopupHtml(newsPopup, { optOut: settings.newsPopup === 'off' }) : ''}
        ${!newsPopup && !reportOpen && !pendingConfirm && !outcomeOpen && !wizard && !menu.open && state.game && popupsReady() && hasUnseenProtest(state) ? renderProtestOverlay(state) : ''}
        ${wizard || !store.hasCareer() || !state.game ? '' : renderPlanTray(state, plan, planPreviewOf(state))}
        ${renderConfirmDialog(pendingConfirm)}
        ${outcomeCard(state)}
        ${newsPopup || reportOpen || pendingConfirm ? '' : celebrationBanner(state)}
        ${rewardNoticeOverlay(state)}
        ${toastHtml(state)}
      </div>`;
    if (markup.includes('data-lazy-loading') && holdScreen()) return;
    holdSince = 0;
    setRootHtml(markup);
    if (!replaced) return;
    carryScene(root, sceneBefore);
    if (pendingConfirm) root.querySelector?.('[data-confirm="cancel"]')?.focus?.();
    // Rings, figures and bars of the page fill once when the page (or the week) changes; never again on a redraw, and only with the interface motion on «Complete».
    // page transition: only when the page changes (never on a redraw of the same page), only with «Complete» motion; CSS skips it under prefers-reduced-motion
    // ONE entry per real navigation: the class is put on the wrapper only when the active page changed, it leaves when the wrapper's OWN animation ends or is cancelled (an `animationend` of a child, a card or a
    // seat does not count), and a redraw of the same page (a lazy module, a toast, new data, an inner tab) builds a wrapper without it: nothing plays twice. «Ridotte»: a short fade; «Disattivate»: none.
    // (a page drawn again while it is coming in goes on from the same instant; the note «Carico la pagina…» is not the page: the real one has its own entrance)
    const freshPage = enteredPage !== state.ui.activePage || (wasLoading && !onlyLoading(root.querySelector?.('.page-wrap')));
    if (freshPage) enteredAt = globalThis.performance?.now?.() ?? 0;
    if (!wizard && !menu.open && !pendingScroll && !pendingArticle && (freshPage || performance.now() - enteredAt < 1500) && atTop) arrival?.deferFar(root.querySelector?.('.page-wrap')); else arrival?.showAll();
    if (settings.interfaceMotion !== 'off' && (freshPage || midEntry !== null)) {
      const wrap = root.querySelector('.page-wrap');
      if (wrap) {
        wrap.classList.add('is-entering');
        const finish = event => { if (event && (event.target !== wrap || !/^(mu-page|mu-page-soft)$/.test(event.animationName ?? ''))) return; wrap.classList.remove('is-entering'); wrap.removeEventListener('animationend', finish); wrap.removeEventListener('animationcancel', finish); };
        wrap.addEventListener('animationend', finish); wrap.addEventListener('animationcancel', finish);
        if (midEntry !== null) arrival?.carryOn(wrap, midEntry);
        // no animation actually runs (system preference, a style that skips it): the class must not stay on the wrapper
        globalThis.setTimeout?.(() => { if (wrap.isConnected && !wrap.getAnimations?.().length) finish(); }, 120);
      }
    }
    enteredPage = state.ui.activePage;
    if (settings.interfaceMotion === 'full' && (freshPage || midEntry !== null)) { const watch = tries => { if (!waitUnseen(root) && tries && root.querySelector?.('.page-wrap details[open] :is(.cv-fill, .cv-pans)')) requestAnimationFrame(() => watch(tries - 1)); }; watch(6); }   // what is inside an open panel starts to move a few frames later
    // a cinematic waiting (coronation, succession, oath, inauguration): played by the Director player (skip and close are there); with the scene motion off the static card stays
    { const shot = store.cinematicView?.(); const dir = globalThis.__politicandoDirector; if (shot && dir && !dir.isOpen() && settings.sceneMotion !== 'off' && !wizard) {
      const name = shot.frames.at(-1)?.split(/ (è|giura|assume)/)[0] ?? '';
      const template = { incoronazione: 'incoronazione', successione: 'successione', giuramento: 'cerimonia', 'giuramento-corona': 'cerimonia', insediamento: 'insediamento' }[shot.kind];
      try { dir.openWith(builders => builders.sequenceFromTemplate(template, { head: name, heir: name }, { id: `cine-${shot.id}`, seed: shot.id }), { studio: false }).catch(() => { /* the static card stays */ }); setTimeout(() => store.cinematicDone(), 0); } catch { /* the static card stays */ }
    } }
    // (once the drawing is really over: the panels the player had open are opened again after the page is built)
    if (settings.interfaceMotion !== 'off') { const view = `${state.ui.activePage}|${state.game?.week?.index ?? ''}|${state.career?.id ?? ''}`; queueMicrotask(() => settleRedraw(root, view)); }
    if (!onlyLoading(root.querySelector?.('.page-wrap'))) playUiMotion(root, { motion: settings.interfaceMotion, key: `${state.ui.activePage}|${state.game?.week?.index ?? ''}|${state.career?.id ?? ''}` });
    // Impostazioni shows the state of the push notifications: it is read again when the section appears (at most every 15 seconds), never while a request is running.
    if (!wizard && state.ui.activePage === 'panoramica') { askMpNews(); startPassPromo(); }
    if (pushApi && !pushUi.busy && Date.now() - pushUi.at > 15000 && root.querySelector?.('[data-settings-group="Notifiche push"]')) refreshPush();
    { const overlay = root.querySelector?.('[data-protest-overlay]'); const id = overlay?.querySelector?.('[data-protest-card]')?.dataset?.protestCard ?? null; if (id && id !== protestFocus) { protestFocus = id; overlay.querySelector('.protest-act:not(:disabled), .protest-later')?.focus?.({ preventScroll: true }); } else if (!id) protestFocus = null; }
    // When a notice ends only the notice goes: drawing the page again would rebuild its selects under the player.
    armToast(state);
  };
  // A protest of the territory whose scene has not been seen yet (the pop-up comes after the week report and the newsroom pop-up; it can be left for later, the protest stays on the page of the institution).
  const hasUnseenProtest = s => (s.local?.institutions ?? []).some(inst => inst.status === 'active' && (inst.life?.protests?.active ?? []).some(item => !item.seen));
  let protestFocus = null;
  // (the only place where the scenario meets chance: the engine itself only ever works from the seed it is given)
  const newPollSeed = () => Math.random().toString(36).slice(2, 8).toUpperCase();
  // The previous job is chosen from a list: «Altro» opens a text field; the draft always keeps the text itself.
  const chooseProfession = field => {
    if (!wizard) return;
    syncWizardDraft();
    if (field.value !== 'altro') wizard.previousProfession = field.value; else if ((PROFESSIONS() ?? []).includes(wizard.previousProfession)) wizard.previousProfession = '';
    render(store.getState(), store.getLastSaved());
  };
  const syncWizardDraft = () => {
    if (!wizard) return;
    const fields = [...root.querySelectorAll('.career-wizard [name]')];
    if (fields.some(field => field.name === 'partyProgram')) wizard.partyProgram = fields.filter(field => field.name === 'partyProgram' && field.checked).map(field => field.value);
    for (const field of fields) {
      if (field.name === 'partyProgram' || field.type === 'file') continue;
      if (field.type === 'radio' && !field.checked) continue;
      if (field.name.startsWith('policy_')) wizard.policyPositions[field.name.slice(7)] = Number(field.value);
      else if (field.name.startsWith('poll_')) (wizard.pollCustom ??= {})[field.name.slice(5)] = field.value;
      else wizard[field.name] = field.value;
    }
    // the start date is the one canonical date of the game (career-wizard.js startDateField): never read from the form, whatever an older draft holds
    wizard.startDate = wizard.currentDate;
    // the gender chosen gives the avatar its base (face; no beard or moustache on a woman): every other choice of the editor stays
    if (wizard.avatar && wizard.gender) wizard.avatar = avatarForGender(wizard.avatar, wizard.gender);
  };
  // The priorities of the Government (from two to five): the counter follows the ticks; with six or more the page says so, blocks the save and asks which one to remove (it removes nothing by itself).
  const syncProgramForm = form => {
    if (!form) return;
    const boxes = [...form.querySelectorAll('input[name="priorities"]')], chosen = boxes.filter(box => box.checked), n = chosen.length;
    const counter = form.querySelector('[data-priority-counter]'), error = form.querySelector('[data-priority-error]'), submit = form.querySelector('[data-program-submit]');
    const ok = n >= 2 && n <= 5;
    if (counter) { counter.classList.toggle('is-ok', ok); counter.classList.toggle('is-over', n > 5); counter.classList.toggle('is-low', n < 2); const count = counter.querySelector('[data-priority-count]'); if (count) count.textContent = String(n); const note = counter.querySelector('small'); if (note) note.textContent = `da 2 a 5${n < 2 ? ` · ne servono ancora ${2 - n}` : ''}`; }
    if (error) {
      if (n > 5) {
        const label = box => box.closest('label')?.textContent.trim() ?? box.value;
        error.hidden = false;
        error.innerHTML = `<strong>Hai scelto ${n} priorità: il massimo è cinque.</strong><span>Scegli quale rimuovere (ne devi togliere ${n - 5}). Il programma non si salva finché sono più di cinque.</span><span class="priority-pick">${chosen.map(box => `<button type="button" class="secondary-button" data-priority-remove="${esc(box.value)}">Togli «${esc(label(box))}»</button>`).join('')}</span>`;
      } else { error.hidden = true; error.innerHTML = ''; }
    }
    if (submit) { submit.disabled = !ok; submit.title = ok ? '' : n > 5 ? 'Più di cinque priorità: togline qualcuna.' : 'Servono almeno due priorità.'; }
  };
  const updateWizardLogo = () => {
    if (wizard) paintWizardLogo(root, wizard);
  };
  const preserveFocusRender = (selector) => {
    const field = selector ? root.querySelector(selector) : null;
    const start = field?.selectionStart;
    const end = field?.selectionEnd;
    render(store.getState(), store.getLastSaved());
    const next = selector ? root.querySelector(selector) : null;
    next?.focus();
    if (typeof start === 'number' && next?.setSelectionRange) next.setSelectionRange(start,end);
  };
  // The checks of a wizard screen, and (screen 5, advanced settings) a written opening poll that does not add up.
  // `step` is the position in the path of this career (wizardStepsOf): the screen it draws decides the checks. An alternative career has no territory, path or party screens:
  // what those checks need is filled from the scenario (altCareerDefaults) before its checks run.
  const wizardStepErrors = step => {
    const view = wizardStepsOf(wizard)[step - 1]?.[3];
    if (wizard.modeFamily === 'alternativa') altCareerDefaults(wizard, realDatabase.parliamentaryGroups ?? []);
    if (view === 'match') return [];
    // a match has no position in the party to choose: the server makes everybody the leader of theirs; the draft only carries the value the shared checks expect
    if (wizard.match && view === 4) wizard.startingRole = wizard.partyMode === 'existing' ? wizard.startingRole ?? 'militante' : null;
    if (wizard.match && view === 4 && wizard.partyMode === 'independent') return ['Scegli un partito o fondane uno: in Multiplayer ognuno ne guida uno.'];
    if (view === 'scenario') return [...(rolesOfScenario(wizard.scenario).some(item => item.id === wizard.regimeRole) ? [] : ['Scegli la carica che ricopri nello scenario.']), ...(wizard.regimeRole === 'dirigente' && !wizard.altParty ? ['Scegli il partito che dirigi nel Regno.'] : []), ...[startDateProblem(wizard.startDate, wizard.currentDate)].filter(Boolean)];
    if (wizard.modeFamily === 'alternativa' && view === 6) return [];
    return [...(view === 5 ? [startDateProblem(wizard.startDate, wizard.currentDate)].filter(Boolean) : []), ...validateWizardStep(wizard, view, selectableParties(), realDatabase.parliamentaryGroups ?? [], wizardTerritory(), { requireTerritory: true }), ...(view === 5 && wizard.modeFamily !== 'alternativa' ? [...store.pollScenarioView(pollScenarioOf(wizard)).problems, ...[startDateProblem(wizard.startDate, wizard.currentDate)].filter(Boolean)] : [])];
  };
  // Which field a message of the wizard is about (the name of the field), to mark it and to bring it into view.
  const WIZARD_ERROR_FIELDS = [[/nome del partito/i, 'partyName'], [/abbreviazione/i, 'partyAbbreviation'], [/descrizione/i, 'partyDescription'], [/orientamento/i, 'partyOrientation'], [/colore valido per il secondo/i, 'partyLogoSecondaryColor'], [/colore valido/i, 'partyColor'], [/indirizzo del logo/i, 'partyLogoUrl'], [/posizione su economia/i, 'policy_economia'], [/posizione su welfare/i, 'policy_welfare'], [/posizione su ambiente/i, 'policy_ambiente'], [/posizione su integrazione/i, 'policy_europa']];
  const revealWizardErrors = errors => {
    const body = root.querySelector?.('.career-wizard .wizard-body');
    root.querySelectorAll?.('.career-wizard [aria-invalid]').forEach(field => field.removeAttribute('aria-invalid'));
    let target = null;
    for (const error of errors) {
      const name = WIZARD_ERROR_FIELDS.find(([pattern]) => pattern.test(error))?.[1];
      const field = name ? root.querySelector(`.career-wizard [name="${name}"]`) : null;
      if (field) { field.setAttribute('aria-invalid', 'true'); target ??= field; }
    }
    const box = root.querySelector?.('.career-wizard .wizard-errors');
    if (box && body) body.scrollTop = Math.max(0, box.offsetTop - 8);
    box?.scrollIntoView?.({ block: 'nearest' });
    if (target) { try { target.focus({ preventScroll: true }); } catch { target.focus(); } }
  };
  const failStep = () => {
    wizard.errors = wizardStepErrors(wizard.step);
    return wizard.errors.length > 0;
  };
  const collectionsForPage = page => page === 'partiti-lista'
    ? ['parties','politicalMovements','coalitions','electoralLists','territories','electionParticipations','partyMemberships','politicians']
    : page === 'politici' ? ['politicians','parliamentaryGroups',...PARTY_LINK_COLLECTIONS]
    : page === 'leggi' ? ['parliamentaryGroups','groupMemberships','chambers','politicians','laws','government','committees']
    : page === 'territori' || page === 'paese' ? ['politicians']
    : page === 'parlamento' ? ['parliamentaryGroups','groupMemberships','chambers','politicians','government','offices','committees','committeeMemberships','partyLeaderships','politicalFigures',...PARTY_LINK_COLLECTIONS]
    : page === 'governo' ? ['parliamentaryGroups','groupMemberships','chambers','politicians','government']
    : page === 'quirinale' ? ['politicians','parliamentaryGroups']
    : page === 'archivio' ? ARCHIVE_COLLECTIONS[archive.tab] ?? ARCHIVE_COLLECTIONS.partiti
    : page === 'risultati' ? ['municipalities','territorialUnits']
    : page === 'elezioni' ? ['politicians','parliamentaryGroups','territorialUnits','municipalities',...PARTY_LINK_COLLECTIONS]
    : page === 'sondaggi' ? ['partyLeaderships','politicalFigures',...PARTY_LINK_COLLECTIONS]
    : page === 'partito' ? ['territorialUnits']
    : page === 'amministrazione' ? ['parties','politicalMovements','politicians','parliamentaryGroups','offices',...PARTY_LINK_COLLECTIONS] : [];
  // The territorial races of the round (Elezioni → Candidatura): the provinces and the comuni of ISTAT and the parties the rivals come from, given to the game once loaded.
  const racePeople = () => ({ politicians: realDatabase.politicians ?? [], groups: realDatabase.parliamentaryGroups ?? [] });
  const provideRaceData = () => {
    store.initializeCommittees(realDatabase.territorialUnits ?? []);
    store.setTerritorialData({ units: realDatabase.territorialUnits ?? [], municipalities: realDatabase.municipalities ?? [], parties: realParties() });
  };
  const ensurePageData = async (page, force = false) => {
    // A session token in this browser is not enough: the server confirms it before the admin area opens.
    if (page === 'amministrazione' && hasSharedSession() && !isAdminVerified() && !admin.checking) {
      admin.checking = true;
      verifySharedSession().finally(() => { admin.checking = false; render(store.getState(), store.getLastSaved()); });
    }
    const required = collectionsForPage(page);
    if (!required.length) { if (page !== store.getState().ui.activePage) globalThis.scrollTo?.(0, 0); store.navigate(page); return; }
    if (page !== store.getState().ui.activePage) globalThis.scrollTo?.(0, 0);
    const parliamentaryPage = ['parlamento','governo','leggi'].includes(page);
    const missing = required.filter(name => !isRealCollectionLoaded(name));
    const ticket = ++catalog.loadTicket;
    catalog.loadingPage = missing.length ? page : null;
    catalog.errors[page] = '';
    if (!missing.length && !force) {
      // Everything the page needs is here: the page change and the data it asks for are ONE screen drawn once (each of these calls emits and used to redraw the whole page: up to four times for «Elezioni»).
      catalog.loadingPage = null;
      renderHold++; renderSkipped = false;
      try {
        store.navigate(page);
        if (parliamentaryPage) { store.setReferenceGovernment(referenceGovernmentSpec()); store.initializeParliament(realDatabase.parliamentaryGroups ?? []); refreshContacts(); }
        if (page === 'partito') store.initializeCommittees(realDatabase.territorialUnits ?? []);
        if (page === 'elezioni') provideRaceData();
      } finally { renderHold--; }
      if (renderSkipped) { renderSkipped = false; render(store.getState(), store.getLastSaved()); }
      return;
    }
    store.navigate(page);
    try {
      await loadRealCollections(required);
      if (ticket === catalog.loadTicket) {
        catalog.loadingPage = null;
        // (the same rule as above: what the data bring is one screen, drawn once, and only if it is really different)
        renderHold++; renderSkipped = false;
        try {
          if (parliamentaryPage) { store.setReferenceGovernment(referenceGovernmentSpec()); store.initializeParliament(realDatabase.parliamentaryGroups ?? []); refreshContacts(); }
          if (page === 'partito') store.initializeCommittees(realDatabase.territorialUnits ?? []);
          if (page === 'elezioni') provideRaceData();
        } finally { renderHold--; renderSkipped = false; }
        softRender();
      }
    } catch (error) {
      if (ticket === catalog.loadTicket) { catalog.loadingPage = null; catalog.errors[page] = error.message || 'Caricamento non riuscito.'; render(store.getState(),store.getLastSaved()); }
    }
  };
  const updateCatalog = () => {
    const body = root.querySelector('[data-catalog-body]');
    if (!body) return;
    const active = document.activeElement?.matches('[data-catalog-filter]') ? document.activeElement : null;
    const key = active?.dataset.catalogFilter;
    const start = active?.selectionStart;
    const end = active?.selectionEnd;
    body.innerHTML = stateCatalogContent(store.getState(),catalog,{logoFor,archive,realLaws});
    if (key) {
      const next = body.querySelector(`[data-catalog-filter="${key}"]`);
      next?.focus();
      if (typeof start === 'number' && next?.setSelectionRange) next.setSelectionRange(start,end);
    }
  };
  const closeLogoEditor = () => { if (logoEditorUrl) URL.revokeObjectURL(logoEditorUrl); logoEditor = null; logoEditorImage = null; logoEditorUrl = null; logoDrag = null; };
  const openLogoEditor = async (blob, context, name = 'logo') => {
    closeLogoEditor();
    const url = URL.createObjectURL(blob);
    const image = new Image();
    image.src = url;
    try { await image.decode(); } catch { URL.revokeObjectURL(url); return; }
    // An SVG without a declared size is drawn at 512 px.
    const width = image.naturalWidth || 512, height = image.naturalHeight || 512;
    const { createEditorState } = await logoEditorCoreApi();
    logoEditor = { ...createEditorState({ width, height, name, type: blob.type || 'image/png' }), context };
    logoEditor.background = measureBackground(logoEditor, image);
    logoEditorImage = image; logoEditorUrl = url;
  };
  // After each render: the editor's canvases are drawn (in the wizard the editor sits in its own slot).
  const paintLogoEditor = () => {
    if (!logoEditor) return;
    if (logoEditor.context === 'wizard') { const slot = root.querySelector?.('[data-logo-editor-slot]'); if (slot && !slot.querySelector('[data-logo-editor]')) slot.innerHTML = renderLogoEditor(logoEditor, { context: 'wizard' }); }
    drawLogoEditor(root, logoEditor, logoEditorImage);
  };
  // The wizard shows the edited logo in its summary and in the party identity.
  const refreshWizardLogoPreview = () => {
    if (!wizard || logoEditor?.context !== 'wizard') return;
    const canvas = root.querySelector?.('[data-logo-result]');
    if (canvas?.toDataURL) { wizard.partyLogoPreview = canvas.toDataURL('image/png'); updateWizardLogo(); }
  };

  // ---- the personal catalog of logos ----
  const logoEntities = () => {
    const seen = new Map();
    for (const party of [...realParties(), ...store.getState().dataset.parties]) {
      if (!party?.id || seen.has(party.id)) continue;
      const kind = party.source === DATA_SOURCES.USER ? 'Creato da te' : (forceKind(party)?.label ?? 'Partito');
      seen.set(party.id, { id: party.id, name: party.officialName ?? party.name ?? party.label ?? party.id, abbreviation: party.abbreviation ?? '', color: party.color ?? null, kind });
    }
    const known = [...seen.values()].sort((a, b) => a.name.localeCompare(b.name, 'it'));
    // a logo of the catalog whose party is in none of those lists (imported from a zip, kept from another career, a party of a data set not loaded) is listed all the same, under its original id
    const orphans = listLogoInfos().filter(info => info.partyId && !seen.has(info.partyId)).map(info => ({ id: info.partyId, name: info.partyId, abbreviation: '', color: null, kind: 'Partito non presente in questa partita (identificativo originale)' })).sort((a, b) => a.id.localeCompare(b.id));
    return [...known, ...orphans];
  };
  const logoCatalogView = () => ({
    entities: menu.view === 'loghi' ? logoEntities() : [], infos: listLogoInfos(), logoSrc: resolveLogo, query: logoCatalog.query, page: logoCatalog.page, selectedId: logoCatalog.selectedId,
    pending: logoCatalog.pending, error: logoCatalog.error, notice: logoCatalog.notice, busy: logoCatalog.busy, urlDraft: logoCatalog.urlDraft, loading: logoCatalog.loading, signedIn: account.user?.username ?? null,
    editorHtml: logoEditor?.context === 'catalog' ? renderLogoEditor(logoEditor, { context: 'catalog' }) : '', legacy: logoCatalog.legacy.map(item => ({ ...item, name: logoEntities().find(entity => entity.id === item.partyId)?.name ?? item.partyId })), persistent: logoCatalog.persistent,
    guest: logoCatalog.guest.map(item => ({ ...item, name: logoEntities().find(entity => entity.id === item.partyId)?.name ?? item.partyId })), conflicts: logoCatalog.conflicts.map(item => ({ ...item, name: logoEntities().find(entity => entity.id === item.partyId)?.name ?? item.partyId, localSrc: resolveLogo(item.partyId) })), sync: logoCatalog.sync, syncing: logoCatalog.syncing, archive: logoCatalog.archive
  });
  const clearPendingLogo = () => { if (logoCatalog.pending?.src) URL.revokeObjectURL(logoCatalog.pending.src); logoCatalog.pending = null; if (logoEditor?.context === 'catalog') closeLogoEditor(); };
  const redrawLogos = () => render(store.getState(), store.getLastSaved());
  // The account changed (sign-in, sign-out, expired session, another tab): the logos of the previous scope leave the screen, those of the new one are read.
  const refreshLogoScope = () => { clearPendingLogo(); logoCatalog.selectedId = null; logoCatalog.sync = null; logoCatalog.guest = []; logoCatalog.conflicts = []; Object.assign(logoCatalog.archive, { plan: null, busy: '', progress: null, error: '', notice: '', replacedCount: 0, outcome: null }); return loadLogos().then(() => { redrawLogos(); if (account.user) runLogoSync(); }).catch(() => {}); };
  // The cloud copy of the account's logos: one run at a time (logo-sync.js), at sign-in, when the catalog opens, when the network comes back, after a change and on demand. Offline or not configured
  // it only says so: the logos stay on the device and are tried again later.
  const refreshLogoExtras = async () => { logoCatalog.guest = await listGuestLogos().catch(() => []); logoCatalog.conflicts = await (await logoSyncApi()).listLogoConflicts().catch(() => []); };
  let logoSyncTimer = null;
  const runLogoSync = async () => {
    if (!account.user) { logoCatalog.sync = null; return; }
    logoCatalog.syncing = true; if (menu.view === 'loghi') redrawLogos();
    try { logoCatalog.sync = await (await logoSyncApi()).syncLogos(); await loadLogos(); await refreshLogoExtras(); } catch (error) { logoCatalog.sync = { errors: [{ message: error?.message || 'Sincronizzazione non riuscita.' }], pending: logoCatalog.sync?.pending ?? 0, uploaded: [], downloaded: [], removed: [], conflicts: [] }; }
    logoCatalog.syncing = false; redrawLogos();
  };
  const scheduleLogoSync = () => { clearTimeout(logoSyncTimer); logoSyncTimer = setTimeout(() => runLogoSync(), 1200); };
  addEventListener('online', () => { if (account.user) runLogoSync(); });
  // Export and import of the whole catalog (logo-archive.js): one zip out, one zip in with a review first; what is imported is uploaded by the usual synchronisation.
  const logoArchive = logoCatalog.archive;
  // A binary file (the complete archive of a career): shared by the system sheet in the app and on Android, downloaded by the browser elsewhere.
  const shareOrDownload = (blob, fileName) => {
    const native = Boolean(globalThis.Capacitor?.isNativePlatform?.());
    try {
      const file = typeof File === 'function' ? new File([blob], fileName, { type: blob.type || 'application/zip' }) : null;
      if (file && navigator.canShare?.({ files: [file] }) && (native || /Android/i.test(navigator.userAgent))) { navigator.share({ files: [file], title: fileName }).catch(error => { if (error?.name !== 'AbortError') store.getState().ui.toast = 'Il dispositivo non ha potuto condividere l’archivio.'; }); return; }
    } catch { /* falls back to the download */ }
    if (native) throw new Error('questo dispositivo non permette di salvare file dal gioco: usa «Esporta su file» (testo copiabile).');
    downloadFile(blob, fileName);
  };
  const downloadFile = (blob, fileName) => { const href = URL.createObjectURL(blob); const link = document.createElement('a'); link.href = href; link.download = fileName; document.body.append(link); link.click(); link.remove(); setTimeout(() => URL.revokeObjectURL(href), 4000); };
  const exportAllLogos = async () => {
    Object.assign(logoArchive, { busy: 'export', error: '', notice: '' }); redrawLogos();
    try { const made = await (await logoArchiveApi()).exportLogosZip(); downloadFile(made.blob, made.fileName); logoArchive.notice = made.skipped.length ? `Esportati ${made.count} loghi in ${made.fileName} (${made.skipped.length} non esportati: file non valido).` : `Esportati ${made.count} loghi in ${made.fileName}.`; }
    catch (error) { logoArchive.error = error.message || 'Esportazione non riuscita.'; }
    logoArchive.busy = ''; redrawLogos();
  };
  const reviewLogoArchive = async file => {
    Object.assign(logoArchive, { busy: 'review', error: '', notice: '', plan: null }); redrawLogos();
    try { const analysis = await (await logoArchiveApi()).analyzeLogoArchive(file); logoArchive.plan = { analysis, fileName: file.name || 'archivio.zip', policy: 'keep', decisions: {}, report: null }; }
    catch (error) { logoArchive.error = error.message || 'Il file non è un archivio di loghi valido.'; }
    logoArchive.busy = ''; redrawLogos();
  };
  const runLogoImport = async only => {
    const plan = logoArchive.plan; if (!plan) return;
    Object.assign(logoArchive, { busy: 'import', error: '', notice: '', progress: { done: 0, total: only ? only.size : plan.analysis.items.length } }); redrawLogos();
    try {
      const report = await (await logoArchiveApi()).applyLogoImport(plan.analysis, { policy: plan.policy, decisions: plan.decisions, only, onProgress: progress => { logoArchive.progress = progress; } });
      // a retry adds to what the first run already did
      plan.report = only && plan.report ? { ...report, imported: [...plan.report.imported, ...report.imported], replaced: [...plan.report.replaced, ...report.replaced], kept: [...plan.report.kept, ...report.kept], skipped: [...plan.report.skipped, ...report.skipped], same: [...plan.report.same, ...report.same], invalid: plan.report.invalid } : report;
      logoArchive.replacedCount = (await (await logoArchiveApi()).listReplacedLogos().catch(() => [])).length;
      logoArchive.outcome = { report: plan.report, account: account.user?.username ?? null };
      await loadLogos(); await refreshLogoExtras();
      // the logos are on the device now; the copy in the account follows at once and its result is shown, not assumed
      clearTimeout(logoSyncTimer); logoArchive.progress = null;
      if (account.user && (plan.report.imported.length || plan.report.replaced.length)) { await runLogoSync(); if (logoCatalog.sync?.pending && !logoCatalog.sync.offline && !logoCatalog.sync.errors?.length && !logoCatalog.sync.unavailable) await runLogoSync(); }
    } catch (error) { logoArchive.error = error.message || 'Importazione non riuscita.'; }
    Object.assign(logoArchive, { busy: '', progress: null }); redrawLogos();
  };
  const restoreReplaced = async () => {
    Object.assign(logoArchive, { busy: 'restore', error: '', notice: '' }); redrawLogos();
    try { const back = await (await logoArchiveApi()).restoreReplacedLogos(); logoArchive.notice = `${back.length} loghi ripristinati (quelli importati restano recuperabili).`; logoArchive.replacedCount = (await (await logoArchiveApi()).listReplacedLogos().catch(() => [])).length; await loadLogos(); scheduleLogoSync(); }
    catch (error) { logoArchive.error = error.message || 'Ripristino non riuscito.'; }
    logoArchive.busy = ''; redrawLogos();
  };
  const openLogoCatalog = async () => {
    Object.assign(logoCatalog, { error: '', notice: '', busy: '', urlDraft: '', page: 1, loading: true });
    clearPendingLogo();
    redrawLogos();
    try { await loadRealCollections(['parties', 'politicalMovements', 'coalitions']); } catch { /* the list shows what is loaded */ }
    await loadLogos();
    logoCatalog.persistent = await logosArePersistent();
    logoCatalog.legacy = await listLegacyLogos().catch(() => []);
    logoCatalog.archive.replacedCount = (await (await logoArchiveApi()).listReplacedLogos().catch(() => [])).length;
    await refreshLogoExtras();
    logoCatalog.loading = false;
    logoCatalog.selectedId ||= logoEntities()[0]?.id ?? null;
    redrawLogos();
    if (account.user) runLogoSync();
  };
  const stageLogo = async (prepared, fileName, origin) => {
    clearPendingLogo();
    logoCatalog.pending = { prepared, fileName, origin, src: URL.createObjectURL(prepared.blob) };
    Object.assign(logoCatalog, { error: '', notice: '' });
    // the editor opens on the image: crop, zoom, position, uniform background, previews; only the confirmed result is kept
    await openLogoEditor(prepared.blob, 'catalog', fileName);
  };
  const stageLogoFile = async file => {
    if (!file || !logoCatalog.selectedId) return;
    Object.assign(logoCatalog, { busy: 'file', error: '', notice: '' }); redrawLogos();
    try { await stageLogo(await prepareLogo(file), file.name || 'logo', 'file'); } catch (error) { clearPendingLogo(); logoCatalog.error = error.message || 'Il file non è valido.'; }
    logoCatalog.busy = ''; redrawLogos();
  };
  const stageLogoUrl = async address => {
    if (!logoCatalog.selectedId) return;
    logoCatalog.urlDraft = String(address ?? '').trim();
    if (!logoCatalog.urlDraft) { logoCatalog.error = 'Incolla l’indirizzo di un’immagine.'; redrawLogos(); return; }
    Object.assign(logoCatalog, { busy: 'url', error: '', notice: '' }); redrawLogos();
    try { await stageLogo(await importLogoFromUrl(logoCatalog.urlDraft), new URL(logoCatalog.urlDraft).pathname.split('/').pop() || 'logo', 'url'); logoCatalog.urlDraft = ''; }
    catch (error) { clearPendingLogo(); logoCatalog.error = error.message || 'Importazione non riuscita.'; }
    logoCatalog.busy = ''; redrawLogos();
  };
  const saveStagedLogo = async () => {
    const { pending, selectedId } = logoCatalog;
    if (!pending || !selectedId) return;
    const name = logoEntities().find(item => item.id === selectedId)?.name ?? 'partito';
    logoCatalog.busy = 'save'; redrawLogos();
    try {
      // the final result of the editor (crop, zoom, background) is compressed and checked again like any other file, then saved
      let prepared = pending.prepared;
      if (logoEditor?.context === 'catalog') { const edited = await exportLogo(logoEditor, logoEditorImage, null); prepared = await prepareLogo(new File([edited.blob], 'logo.png', { type: 'image/png' })); }
      const saved = await saveLogo(selectedId, prepared, { fileName: pending.fileName, origin: pending.origin, alt: `Logo di ${name}` });
      logoCatalog.notice = saved.persistent ? (account.user ? 'Logo salvato su questo dispositivo e in caricamento sul tuo account: lo ritrovi su ogni dispositivo con cui accedi.' : 'Logo salvato su questo dispositivo: lo vedi in tutte le tue partite. Accedi a un account per averlo anche su altri dispositivi.') : 'Logo in uso solo finché la pagina resta aperta: questo browser non permette di conservarlo.';
      logoCatalog.persistent = saved.persistent; clearPendingLogo(); scheduleLogoSync();
    }
    catch (error) { logoCatalog.error = error.message; }
    logoCatalog.busy = ''; redrawLogos();
  };
  // The projected bill of a measure (or of the budget) follows every change in the form, without redrawing the page.
  const blobToDataUrl = blob => new Promise((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(reader.result); reader.onerror = () => reject(reader.error); reader.readAsDataURL(blob); });
  const refreshPolicyPreview = (form, field = null) => {
    if (!form) return;
    const society = store.getState().society;
    // Every slider says its value, and the people using a screen reader hear it too.
    for (const range of form.querySelectorAll('input[type="range"][data-range]')) {
      const text = rangeText(range);
      const out = range.closest('.slider-field')?.querySelector('[data-range-out]');
      if (out) out.textContent = text;
      range.setAttribute('aria-valuetext', text);
    }
    if (form.matches('[data-budget-form]')) {
      for (const label of form.querySelectorAll('.segmented label')) label.classList.toggle('active', Boolean(label.querySelector('input')?.checked));
      const target = form.querySelector('[data-budget-preview]');
      if (target) target.innerHTML = budgetPreview(society, planFromForm(form), store.getState().parliament);
      return;
    }
    if (form.matches('[data-project-form]')) {
      const target = form.querySelector('[data-project-preview]');
      if (target) target.innerHTML = projectPreview(store.getState(), requestFromForm(form));
      return;
    }
    if (form.matches('[data-project-funding-form]')) return;
    const design = designFromForm(form);
    if (field?.matches?.('[data-policy-area]')) {
      const fields = form.querySelector('[data-policy-fields]');
      if (fields) fields.outerHTML = policyFields({ ...design, area: field.value, instrument: design?.instrument, target: 'nazionale' });
    }
    for (const choice of form.querySelectorAll('.policy-choice')) choice.classList.toggle('active', Boolean(choice.querySelector('input')?.checked));
    const cut = form.querySelector('[data-policy-cut]');
    if (cut) cut.hidden = form.querySelector('[data-policy-financing]')?.value !== 'tagli';
    const target = form.querySelector('[data-policy-preview]');
    if (target) target.innerHTML = policyPreview(society, designFromForm(form)) + accordWarning(store.accordConflicts(designFromForm(form)));
  };
  // Creates the career from the wizard (the real Government in office is loaded first, so every career finds it).
  // Entering a career (Continua, a save, an import, a new career) always starts from the Home, on phones and computers.
  const enterHome = async () => { askBackground(); refreshContacts(); setHash('panoramica', true); globalThis.scrollTo?.(0, 0); await ensurePageData('panoramica'); };
  // After the logo of a new party was saved on this device: with an account it is uploaded now (not after the delay of the catalog); the outcome is said in the toast and kept in the report of the
  // catalog: online, waiting (offline, service not active, errors) or kept only here (no account). A synchronisation that was already running when the logo was saved does not include it, so one more run follows.
  // The logo chosen for a party founded during the career: validated and previewed here, kept in the personal catalog under the new party's id the moment the party is born (never in the save).
  let advancing = false;
  let foundLogo = null;
  // «Fonda un nuovo partito»: typed fields and chosen logo survive redraws
  let foundFields = null;
  const foundInputs = form => [...form.querySelectorAll('input[name], select[name], textarea[name]')].filter(el => el.type !== 'file');
  const rememberFoundForm = () => { const form = root.querySelector?.('[data-life-found-form]'); if (!form) return; foundFields = foundInputs(form).map(el => [el.name, el.type === 'checkbox' || el.type === 'radio' ? { value: el.value, checked: el.checked } : { value: el.value }]); };
  const restoreFoundForm = () => {
    const form = root.querySelector?.('[data-life-found-form]');
    if (!form) return;
    if (foundFields) for (const el of foundInputs(form)) { const saved = foundFields.find(([name, item]) => name === el.name && (!('checked' in item) || item.value === el.value))?.[1]; if (!saved) continue; if ('checked' in saved) el.checked = saved.checked; else el.value = saved.value; }
    const box = root.querySelector('[data-life-logo-preview]');
    if (box && foundLogo?.preview) { box.hidden = false; const img = box.querySelector('img'); if (img) img.src = foundLogo.preview; }
    paintFoundPreview();
  };
  const clearFoundLogo = () => { if (foundLogo?.preview) URL.revokeObjectURL(foundLogo.preview); foundLogo = null; };
  const uploadNewPartyLogo = async ({ partyName, persistent }) => {
    const say = message => { logoCatalog.notice = message; store.getState().ui.toast = message; render(store.getState(), store.getLastSaved()); };
    if (!persistent) { say(`Il logo di «${partyName}» resta solo finché la pagina è aperta: questo browser non permette di conservarlo.`); return; }
    if (!account.user) { say(`Il logo di «${partyName}» è salvato su questo dispositivo. Accedi per caricarlo sul tuo account e ritrovarlo sugli altri dispositivi.`); return; }
    try {
      await runLogoSync();
      if (logoCatalog.sync?.pending && !logoCatalog.sync.offline && !logoCatalog.sync.errors?.length && !logoCatalog.sync.unavailable) await runLogoSync();
    } catch { /* the report says what happened */ }
    const report = logoCatalog.sync;
    if (!report || report.skipped) return;
    if (report.unavailable) say(`Il logo di «${partyName}» è salvato su questo dispositivo: la copia online dei loghi non è attiva su questo sito.`);
    else if (report.offline) say(`Il logo di «${partyName}» è in attesa di essere caricato: sei offline, si riproverà da solo appena torna la rete.`);
    else if (report.errors?.length) { logoCatalog.error = `Logo di «${partyName}» non ancora online: ${report.errors[0].message}`; say(`${logoCatalog.error} (${report.pending || 1} in attesa, nulla è andato perso)`); }
    else if (report.conflicts?.length) say('Un logo del tuo account è diverso da quello di questo dispositivo: scegli quale tenere nel catalogo dei loghi.');
    else if (report.pending) say(`Il logo di «${partyName}» è in attesa di essere caricato.`);
    else say(`Il logo di «${partyName}» è salvato sul tuo account: lo ritrovi su ogni dispositivo.`);
  };
  // The same creator makes the character of a Multiplayer career: at the end it hands the draft to the page of the Multiplayer (ui/mp-career.js) and nothing is created here.
  globalThis.addEventListener?.('politicando:match-wizard', async event => {
    const { preset, place = null, done, cancel } = event.detail;
    askBackground(); wizard = { ...(await loadView('career-wizard')).makeCareerDraft(store.startDate(), store.getState().dataset.parties, []), ...preset };
    Object.defineProperty(wizard, 'match', { value: { done, cancel, place }, enumerable: false });
    render(store.getState(), store.getLastSaved()); await loadWizardData();
  });
  const finishWizard = async () => {
    try {
      if (wizard.match) {
        const { match } = wizard; await loadRealCollections(['government', 'politicians', 'parliamentaryGroups']).catch(() => {});
        if (wizard.modeFamily === 'alternativa') altCareerDefaults(wizard, realDatabase.parliamentaryGroups ?? []);
        const { photoSource, hall, errors, lastErrors, partyLogoBlob, ...draft } = wizard;
        if (draft.partyLogoMode === 'upload') draft.partyLogoMode = 'builder';   // (an uploaded picture stays on the device: in a match the party wears the mark drawn with its shape and colours)
        await match.done(JSON.parse(JSON.stringify(draft))); wizard = null; playSound('success'); return;
      }
      try { await loadRealCollections(['government','politicians','parliamentaryGroups']); store.setReferenceGovernment(referenceGovernmentSpec()); } catch { /* without the real Government the career starts without one */ }
      // The calendars, the electoral map and the population are part of the new career: they are waited for (at most 20 seconds; without them the game uses its declared fallbacks).
      await Promise.race([askBackground(), new Promise(resolve => setTimeout(resolve, 20000))]);
      if (!enginesReady()) await loadEngines();
      // A mode that asks for a right: with a network the Worker is asked again now (a right withdrawn is no longer a right); offline the last answer it gave for this account holds.
      if (wizard.scenario && !canStartMode(wizard.scenario).ok) throw new Error(canStartMode(wizard.scenario).message);
      if (MODE_PRODUCTS.some(item => modeOfScenario(wizard.scenario) === item.id) && account.user && globalThis.navigator?.onLine !== false) { await billing.refresh().catch(() => {}); const access = canStartMode(wizard.scenario); if (!access.ok) throw new Error(access.message); }
      // The career in progress is kept, and the browser's confirmation waited for, before the new one takes its place: if it cannot be kept nothing is replaced.
      await store.preserveCurrent();
      wizard.startDate = wizard.currentDate;
      if (wizard.modeFamily === 'alternativa') altCareerDefaults(wizard, realDatabase.parliamentaryGroups ?? []);
      const photoSource = wizard.photoSource ?? null; delete wizard.photoSource;
      const player = store.createCareer(wizard,realParties(),realDatabase.parliamentaryGroups ?? []);
      // A career created while signed in is the account's from the start: its first saved copy goes online (the player can still choose «solo qui» later). Created signed out, it stays local.
      if (account.user && player?.id && store.hasCareer()) newCareerForAccount = store.getState().career?.id ?? null;
      // the reduced photo of the avatar (for a later edit) goes to this device only, under the new character
      if (photoSource && player?.id) { try { (await photoStoreApi()).savePhotoAvatar(player.id, photoSource); } catch (error) { store.getState().ui.toast = notices.important(error.message); } }
      // A logo uploaded for the new party goes into the personal catalog, under the party's id (never into the save).
      let newPartyLogo = null;
      if (wizard.partyMode === 'new' && wizard.partyLogoMode === 'upload' && wizard.partyLogoBlob && player?.partyId) {
        try {
          const edited = logoEditor?.context === 'wizard' ? await exportLogo(logoEditor, logoEditorImage, wizard.partyLogoBlob).catch(() => null) : null;
          const source = edited?.blob ?? wizard.partyLogoBlob;
          const kept = await saveLogo(player.partyId, await prepareLogo(new File([source], wizard.partyLogoBlob.name || 'logo', { type: source.type })), { fileName: wizard.partyLogoBlob.name || 'logo', origin: 'file', alt: `Logo di ${wizard.partyName}` });
          newPartyLogo = { partyName: wizard.partyName, persistent: kept.persistent };
        } catch (error) {
          // The party keeps its original drawn mark, and the player is told (the career is created all the same).
          logoCatalog.error = `Il logo del partito non è stato salvato: ${error.message || 'errore sconosciuto'}`;
          store.getState().ui.toast = logoCatalog.error;
        }
        closeLogoEditor();
      }
      wizard = null; playSound('success'); refreshContacts();
      // The logo of the new party goes to the account like the logos of the catalog (the career is not waited for, and a failure is shown, not hidden).
      if (newPartyLogo) uploadNewPartyLogo(newPartyLogo);
      // A career created while an account is signed in belongs to that account from the start (the one case in which it is linked without a further question).
      if (account.user && store.hasCareer()) { const saved = store.save(); if (saved.ok) syncCareer({ explicit: true }).catch(() => {}); }
      await enterHome();
    } catch (error) { if (wizard) { wizard.errors = [error.message || 'Impossibile creare la carriera.']; wizard.lastErrors = wizard.errors; wizard.blocked = /non può essere conservata/.test(error.message ?? ''); } }
  };
  // Every collection the wizard needs is loaded on its own: one that fails does not block the others, and the
  // wizard says what is missing with a “Riprova” (the comune can never be typed freely instead of the ISTAT list).
  // An answer that arrives after “Annulla” (or after another creator was opened) belongs to a draft that is gone: it changes nothing and draws nothing.
  const loadWizardData = async () => {
    const draft = wizard;
    wizardData.status = 'loading'; wizardData.failed = [];
    if (wizard) render(store.getState(), store.getLastSaved());
    const { failed } = await loadRealCollectionsSettled(WIZARD_COLLECTIONS);
    if (!draft || wizard !== draft) return;
    wizardData.failed = failed;
    wizardData.status = failed.length ? 'error' : 'ready';
    render(store.getState(), store.getLastSaved());
  };
  const openNewGame = async (legacyId = '') => {
    if (dataLoading()) return;
    askBackground();
    menu.open = false;
    wizard = (await loadView('career-wizard')).makeCareerDraft(store.startDate(), store.getState().dataset.parties, store.hallOfFame());
    // Starting from the legacy of a concluded career (the Hall of Fame keeps it).
    if (legacyId && wizard.hall.some(entry => entry.id === legacyId)) wizard.legacyId = legacyId;
    render(store.getState(), store.getLastSaved());
    await loadWizardData();
  };
  // An error nobody caught is recorded (core/diagnostics.js) and said: the action did not complete, instead of a button that silently does nothing.
  settled().then(diagnosticsApi).then(({ watchErrors }) => watchErrors(() => { if (!store.getState().ui) return; store.getState().ui.toast = notices.important('Qualcosa non ha funzionato: l’azione non è stata completata. Puoi riprovare; il dettaglio è nel registro diagnostico (Impostazioni).'); render(store.getState(), store.getLastSaved()); })).catch(() => {});
  // A second tap on the same consequential button within a moment is the same tap twice (a nervous thumb, a double click): it is dropped, so a week is never closed twice nor a campaign started twice. Registered first (capture),
  // before the handlers below see the click. Only the actions that change the career are covered, the steppers and the tabs keep taking every tap.
  // Actions with economic or political effects (Fase 2.8): a double tap runs them once. They are drawn again after the first tap, so the second tap is recognised by what it does (its data-* attributes), not by the element.
  const EFFECT_TAP = '[data-world-term],[data-counter-answer],[data-primaries-action],[data-national-coalition],[data-world-register],[data-world-withdraw],[data-life-merge],[data-life-dissolve],[data-life-request],[data-membership-apply],[data-membership-campaign]';   // («Salva» opens a dialog, which guards its own confirmation)
  const SINGLE_TAP = `[data-action="advance"],[data-action="campaign-start"],[data-action="advance-to-date"],[data-confirm="ok"],[data-report-close],[data-review-open],${EFFECT_TAP}`;
  const tapKey = el => el.matches('[data-action="advance"]') ? 'advance' : el.matches(EFFECT_TAP) ? el.getAttributeNames().filter(name => name.startsWith('data-')).map(name => `${name}=${el.getAttribute(name)}`).join('&') : el;
  let lastTap = { el: null, at: 0 };
  // A small notice that something is being worked out (it is on <body>, so a redraw of the page does not remove it); the caller removes it.
  const showWorking = text => {
    const notice = document.createElement('div');
    notice.className = 'working-notice'; notice.setAttribute('role', 'status'); notice.setAttribute('aria-live', 'polite');
    notice.innerHTML = `<i aria-hidden="true"></i><span>${esc(text)}</span>`;
    document.body.append(notice);
    return notice;
  };

  settled().then(() => import('./chart-interact.js?v=20261228-2')).then(({ installChartInteraction }) => installChartInteraction(root)).catch(() => {});
  root.addEventListener('click', event => {
    const el = event.target.closest?.(SINGLE_TAP);
    if (!el) return;
    const now = performance.now();
    // the advance buttons are drawn again after every advance: the second tap of a double click lands on a NEW element, so they are the same tap by what they do, not by which element they are
    const key = tapKey(el);
    if (lastTap.el === key && now - lastTap.at < (typeof key === 'string' && key !== 'advance' ? 700 : 450)) { event.stopImmediatePropagation(); event.preventDefault(); return; }
    lastTap = { el: key, at: now };
  }, true);
  // the cards to take outside the game (ui/share-card.js): the same button in the career, in the main menu and in the Multiplayer
  root.addEventListener('click', event => {
    const button = event.target.closest?.('[data-share-card],[data-share-json]'); if (!button) return;
    event.stopImmediatePropagation(); event.preventDefault();
    import('./share-card.js?v=20261228-2').then(share => share.shareFrom(button, store.getState())).catch(error => doStore(() => { throw error; }));
  });
  root.addEventListener('click', async event => {
    if (pendingConfirm) {
      const choice = event.target.closest('[data-confirm]')?.dataset.confirm;
      if (choice) { settleConfirm(choice === 'ok'); return; }
      if (event.target.matches?.('[data-confirm-backdrop]')) { settleConfirm(false); return; }
      if (event.target.closest('.confirm-dialog')) return;
    }
    // A click on the backdrop of the creator of a career is «Annulla» (a click inside the dialog never is).
    if (wizard && event.target.matches?.('[data-wizard-backdrop]')) { cancelWizard(); playSound('click'); render(store.getState(), store.getLastSaved()); return; }
    const tutorialButton = event.target.closest('[data-tutorial]')?.dataset.tutorial;
    if (tutorialButton) {
      tutorialAction(tutorialButton);
      const now = tutorialState();
      // The tutorial walks through the real pages: on a step the page it is about opens (a career in progress, nothing else changes).
      const stepChange = ['start', 'restart', 'resume', 'next', 'prev'].includes(tutorialButton);
      if (stepChange) for (const key of Object.keys(tutorialProof)) delete tutorialProof[key];
      if (stepChange && now.status === 'active' && store.hasCareer()) { menu.open = false; { const stepPage = tutorialStepsOf(store.getState())[now.step].page; setHash(stepPage); await ensurePageData(stepPage); } }
      render(store.getState(), store.getLastSaved());
      // Every new step starts from the top, also when two consecutive steps are on the same page (no navigation then scrolls): the page below and the scrolling parts of the card. Only on a step change:
      // the exercises, the details that open and close and the ordinary scrolling are never touched.
      if (stepChange && now.status === 'active') resetTutorialScroll();
      return;
    }
    if (event.target.closest('[data-tutorial-also]')) tutorialAction('start');
    const tour = event.target.closest('[data-tour]')?.dataset.tour;
    if (tour) {
      if (tour === 'next') { menu.tourStep = Math.min(TOUR_STEPS.length - 1, (menu.tourStep ?? 0) + 1); menu.reveal = true; }
      else if (tour === 'prev') { menu.tourStep = Math.max(0, (menu.tourStep ?? 0) - 1); menu.reveal = true; }
      else { markOnboarding({ tour: 'done' }); menu.view = 'home'; if (tour === 'finish') { playSound('confirm'); await openNewGame(); return; } }
      playSound('click'); render(store.getState(), store.getLastSaved()); return;
    }
    // Guide index: scroll to the section without touching the URL hash (it names the game page).
    const guideJump = event.target.closest('[data-guide-jump]')?.dataset.guideJump;
    if (guideJump) {
      event.preventDefault();
      const smooth = settings.interfaceMotion === 'full' && !globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
      const target = root.querySelector?.(`#${guideJump}`);
      const fold = target?.querySelector?.('[data-guide-fold]'); if (fold) fold.open = true;
      target?.scrollIntoView?.({ behavior: smooth ? 'smooth' : 'auto', block: 'start' });
      return;
    }
    const settingsJump = event.target.closest('[data-settings-jump]');
    if (settingsJump) {
      const group = [...(settingsJump.closest('.menu-popup-body, .settings-panel') ?? root).querySelectorAll('[data-settings-group]')].find(item => item.dataset.settingsGroup === settingsJump.dataset.settingsJump);
      const still = settings.interfaceMotion !== 'full' || globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
      if (group) { const fold = group.querySelector('.settings-fold'); if (fold) fold.open = true; settingsJumping = { id: group.dataset.settingsGroup, until: Date.now() + 1200 }; group.tabIndex = -1; group.scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'start' }); group.focus({ preventScroll: true }); }
      return;
    }
    let menuTarget =event.target.closest('[data-menu],[data-menu-close],[data-menu-action],[data-slot-load],[data-slot-delete],[data-slot-export],[data-version-restore],[data-version-export],[data-setting-key],[data-report-close],[data-account-action],[data-cloud-load],[data-cloud-delete],[data-conflict],[data-history-open],[data-history-restore]');
    // A click inside a dialog on a control that is not one of the menu's (the Hall's «Nuova carriera con questa eredità» and «Elimina», for one) must reach the handlers below: only the backdrop itself is the backdrop's.
    if (menuTarget && menuTarget.matches('.report-backdrop') && event.target !== menuTarget && event.target.closest('.report-modal') && !event.target.closest('[data-menu],[data-menu-action],[data-slot-load],[data-slot-delete],[data-slot-export],[data-version-restore],[data-version-export],[data-setting-key],[data-account-action],[data-cloud-load],[data-cloud-delete],[data-conflict],[data-history-open],[data-history-restore],[data-report-close],[data-menu-close]:not(.menu-popup-backdrop)')) menuTarget = null;
    // the recovery code is shown once: it leaves memory as soon as the player goes elsewhere
    if (menuTarget && account.recoveryCode && (menuTarget.dataset.menuClose !== undefined || (menuTarget.dataset.menu && menuTarget.dataset.menu !== 'account'))) account.recoveryCode = null;
    if (menuTarget) {
      const data = menuTarget.dataset;
      if (menuTarget.matches('.report-backdrop') && event.target.closest('.report-modal')) return;
      // The popups of the main menu: the backdrop closes only when it is the backdrop itself that is hit (a click inside the dialog never reaches it).
      if (data.menuClose !== undefined) {
        if (menuTarget.matches('.menu-popup-backdrop') && event.target !== menuTarget) return;
        closeMenuPopup(); playSound('click'); render(store.getState(), store.getLastSaved()); return;
      }
      menu.error = '';
      // A new career starts from the real data (parties, polls, two per thousand): until it has arrived «Nuova partita» does nothing (the button is disabled; this covers any other way to reach it).
      // A career already saved is not held back: it carries its own world, and the pages it opens ask for the collections they need.
      if (dataLoading() && (data.menu === 'nuova' || data.menuAction === 'start-local')) return;
      try {
        if (data.menu === 'continua' && gateOf()) { menu.view = 'account'; account.mode = 'login'; menu.reveal = true; playSound('click'); }
        else if (data.menu === 'continua') { menu.open = false; playSound('confirm'); await enterHome(); }
        // A new career needs an account (when the account service is reachable): the account comes first.
        // Unreachable service: the welcome says so and offers “Inizia senza account” (and “Riprova”) at once.
        else if (data.menu === 'nuova' && account.status !== 'none' && !account.user && !menu.localStart) { menu.view = 'benvenuto'; menu.needAccount = true; menu.reveal = true; playSound('click'); }
        else if (data.menu === 'profilo') { playSound('click'); hub.open(data.hubTab || undefined); return; }
        else if (data.menu === 'ricompense') { playSound('click'); hub.open('ricompense'); return; }
        else if (data.menu === 'giri-extra') { playSound('click'); if (homeWheel.data?.campaign?.state === 'riscattata') hub.open('ricompense'); else thanks.open(); return; }
        else if (data.menu === 'deposito') { playSound('click'); hub.open('premi'); return; }
        else if (data.menu === 'negozio') { playSound('click'); shop.open('evidenza'); return; }
        else if (data.menu === 'nuova') { playSound('confirm'); await openNewGame(); return; }
        else if (data.menu === 'account' && data.accountMode) { menu.view = 'account'; account.mode = data.accountMode; account.error = ''; account.message = ''; menu.reveal = true; playSound('click'); }
        else if (data.menu) { menu.view = menu.view === data.menu ? 'home' : data.menu; playSound('click'); if (menu.view === 'multiplayer') { import('./multiplayer-page.js?v=20261228-2'); } if (menu.view === 'loghi') { await openLogoCatalog(); return; } if (menu.view === 'carica' && account.user) { refreshCloud().then(() => { if (menu.open && menu.view === 'carica') render(store.getState(), store.getLastSaved()); }); } if (menu.view === 'account' && account.user && !account.info) await refreshCloud({ info: true }); }
        else if (data.menuAction === 'start-local') { menu.localStart = true; markOnboarding({ localStart: true }); playSound('confirm'); await openNewGame(); return; }
        else if (data.menuAction === 'gate-login') { menu.view = 'account'; account.mode = 'login'; account.error = ''; account.message = ''; menu.reveal = true; playSound('click'); }
        else if (data.menuAction === 'gate-local') {
          const id = careerIdNow();
          if (id && gateOf()) confirmThen({ title: 'Continuare solo in questo browser?', body: `Questa carriera è collegata all’account «${accountApi.ownerOf(id)}». Continuando qui non verrà né caricata online né sincronizzata con nessun account; il collegamento e le copie online non vengono toccati.`, details: ['Potrai riportarla online in qualsiasi momento da «Salva ora online», con l’account a cui appartiene.', 'Nessun salvataggio viene eliminato.'], confirmLabel: 'Usa localmente' }, async () => { accountApi.useLocally(id); menu.open = false; playSound('confirm'); await enterHome(); });
        }
        else if (data.menuAction === 'save-slot') { assertAvailable(careerIdNow()); openSaveDialog('new'); return; }
        else if (data.menuAction === 'ads-privacy') { adMob.showPrivacyOptions().catch(() => {}); }
        else if (data.menuAction === 'export') { assertAvailable(careerIdNow()); download(store.exportSave(), `politicando-partita-${new Date().toISOString().slice(0, 10)}.json`); }
        else if (data.menuAction === 'export-archive') {
          assertAvailable(careerIdNow());
          const button = menuTarget; if (button) { button.disabled = true; button.setAttribute('aria-busy', 'true'); }
          try {
            const made = await (await careerArchiveApi()).exportCareerArchive({ store, photos: await photoStoreApi() });
            shareOrDownload(made.blob, made.fileName);
            const parts = made.manifest.files.map(file => file.kind === 'save' ? 'partita' : file.kind === 'logos' ? `${file.count} loghi` : 'foto dell’avatar');
            menu.error = ''; store.getState().ui.toast = `Archivio completo esportato: ${parts.join(', ')}.${made.notes.length ? ` ${made.notes.join(' ')}` : ''}`;
          } catch (error) { menu.error = `Archivio non esportato: ${error.message}`; }
          finally { if (button) { button.disabled = false; button.removeAttribute('aria-busy'); } }
        }
        else if (data.menuAction === 'diag-copy') { const text = (await diagnosticsApi()).diagnosticText(); try { await navigator.clipboard.writeText(text); menu.error = ''; store.getState().ui.toast = 'Registro diagnostico copiato negli appunti.'; } catch { store.getState().ui.toast = 'Copia non riuscita: il registro è nello spazio di archiviazione locale (politicando.diag.v1).'; } }
        else if (data.menuAction === 'diag-clear') { (await diagnosticsApi()).clearDiagnostics(); store.getState().ui.toast = 'Registro diagnostico svuotato.'; }
        else if (data.menuAction === 'reset-settings') { confirmThen({ title: 'Ripristinare le impostazioni?', body: 'Audio, animazioni, testo, contrasto, notifiche, velocità della simulazione e salvataggio automatico tornano ai valori iniziali. Le partite e i salvataggi non vengono toccati.', confirmLabel: 'Ripristina' }, () => { settings = resetSettings(settingsScope()); applySettings(); }); return; }
        else if (data.menuAction === 'clear-saves') { confirmThen({ title: 'Eliminare tutti i salvataggi?', body: 'La partita in corso e tutti i salvataggi di questo browser verranno cancellati. L’operazione non si può annullare.', details: [account.user ? 'Le copie online nel tuo account restano: potrai recuperarle dal menu Account.' : 'Senza account non resta nessuna copia: esporta prima su file ciò che vuoi tenere.', 'L’archivio dell’amministratore e i loghi non vengono toccati.', 'Le foto usate per gli avatar restano solo su questo dispositivo e non fanno parte dei salvataggi (nemmeno di quelli online): se non le cancelli qui, restano finché non le elimini dall’editor dell’avatar o non svuoti i dati del browser.'], option: 'Elimina anche le foto usate per gli avatar', optionChecked: true, confirmLabel: 'Elimina tutto', tone: 'danger' }, async answer => { store.clearAllSaves(); if (answer?.option) { try { (await photoStoreApi()).removeAllPhotoAvatars(); } catch { /* the photos stay: the page does not break */ } } menu.open = true; menu.view = 'home'; }); return; }
        else if (data.slotLoad) {
          assertAvailable(store.slotCareerId(data.slotLoad));
          const load = async () => { if (!enginesReady()) await loadEngines(); await store.preserveCurrent(); store.loadSlot(data.slotLoad); menu.open = false; playSound('success'); await enterHome(); };
          if (store.hasCareer() && store.hasUnsavedChanges()) { confirmThen({ title: 'Caricare questo salvataggio?', body: 'La partita in corso ha modifiche non salvate: verrà salvata in uno slot prima di caricare quella scelta.', confirmLabel: 'Carica' }, load); return; }
          await load();
        }
        else if (data.slotExport) { assertAvailable(store.slotCareerId(data.slotExport)); download(store.exportSlot(data.slotExport), `politicando-slot-${data.slotExport}-${new Date().toISOString().slice(0, 10)}.json`); }
        else if (data.versionExport) { assertAvailable(store.localVersions().find(item => item.id === data.versionExport)?.careerId); download(store.exportLocalVersion(data.versionExport), `politicando-copia-${new Date().toISOString().slice(0, 10)}.json`); }
        else if (data.versionRestore) {
          const version = store.localVersions().find(item => item.id === data.versionRestore);
          assertAvailable(version?.careerId);
          confirmThen({ title: 'Ripristinare questa copia?', body: version ? `Torna la copia di ${version.player}, settimana ${version.week} (${formatDate(version.gameDate)}).` : 'Torna questa copia di sicurezza.', details: [...(version?.older ? ['Esiste una versione più avanzata di questa carriera: la copia torna come carriera separata, con una nuova identità. Quella più avanzata non viene toccata.'] : []), ...(store.hasCareer() ? ['La partita in corso viene prima messa in uno slot automatico: se non si riesce a conservarla, nulla viene sostituito.'] : [])], confirmLabel: version?.older ? 'Ripristina come nuova carriera' : 'Ripristina' }, async () => { await store.preserveCurrent(); store.restoreLocalVersion(data.versionRestore); menu.open = false; playSound('success'); await enterHome(); });
          return;
        }
        else if (data.slotDelete) { const slot = store.listSlots().find(item => item.id === data.slotDelete); assertAvailable(slot?.careerId); confirmThen({ title: 'Eliminare la copia da questo dispositivo?', body: `«${slot?.name ?? 'Salvataggio'}» verrà eliminata solo da questo dispositivo: una eventuale copia online non viene toccata. L’operazione non si può annullare.`, confirmLabel: 'Elimina dal dispositivo', tone: 'danger' }, () => store.deleteSlot(data.slotDelete)); return; }
        else if (data.settingKey === 'language') { await setLanguage(data.settingValue); settings = loadSettings(settingsScope()); applySettings(); playSound('click'); }
        else if (data.settingKey) { settings = saveSetting(data.settingKey, data.settingValue, settingsScope()); if (data.settingKey === 'newsPopup') { if (data.settingValue === 'off') newsPopup = null; else newsPopupHoldWeek = store.getState().game?.week?.index ?? null; } applySettings(); playSound('click'); }
        else if ('reportClose' in data) {
          // «Continua» answers at once: the report is taken off the page in this very task (it is only a layer), the full redraw (which would also run the popups that waited behind it) follows after the frame is painted.
          reportOpen = false; root.querySelector('.report-backdrop')?.remove(); playSound('click');
          if (!MATCH) adsManager.onWeekClosed(store.getState()).catch(() => {});   // (no automatic ad while a career is played against someone)
          setTimeout(() => offerReview(), 600); setTimeout(() => offerReminder(), 1500);
          (globalThis.requestAnimationFrame ?? (fn => setTimeout(fn, 0)))(() => setTimeout(() => render(store.getState(), store.getLastSaved()), 0));
          return;
        }
        else if (data.accountAction === 'logout') { await leaveAccount(); }
        else if (data.accountAction === 'refresh') { await refreshCloud({ info: true }); }
        else if (data.accountAction === 'probe') { await probeAccount(); }
        else if (data.accountAction === 'sync') {
          account.busy = 'sync'; render(store.getState(), store.getLastSaved());
          const saved = store.save();
          if (saved.ok) await syncCareer({ silent: false, explicit: true }); else account.error = `Il salvataggio in questo browser non è riuscito (${saved.error}): la partita non va online.`;
          account.busy = false;
        }
        else if (data.cloudLoad) {
          // the player chose the online one: a conflict of that career has nothing left to decide (the copy of this device is kept among the automatic ones)
          const load = async () => { const remote = await downloadSave(data.cloudLoad, { commit: false }); await store.preserveCurrent(); const loaded = adoptCloud(data.cloudLoad, remote, 'Carriera recuperata dal tuo account'); if (accountApi.compareProgress(accountApi.progressOf(loaded), accountApi.progressOf(remote.state)) === 0) { syncEngine.resolve(loaded.career.id); refreshSyncView(); } account.currentSlot = data.cloudLoad; menu.open = false; playSound('success'); await enterHome(); };
          if (store.hasCareer() && store.hasUnsavedChanges()) { confirmThen({ title: 'Caricare la carriera online?', body: 'La partita in corso ha modifiche non salvate: verrà salvata in uno slot prima di caricare la carriera dal tuo account.', confirmLabel: 'Carica' }, load); return; }
          await load();
        }
        else if (data.cloudDelete) { confirmThen({ title: 'Eliminare la copia online?', body: 'Questa carriera verrà eliminata dall’archivio del tuo account. La copia nel browser resta e la versione eliminata si può recuperare dalle versioni precedenti.', confirmLabel: 'Elimina online', tone: 'danger' }, async () => { try { await deleteCloudSave(data.cloudDelete); account.error = ''; account.message = 'Copia online eliminata e carriera scollegata da questo dispositivo.'; } catch (error) { if (!error.deleted) throw error; account.message = ''; account.error = error.message; } await refreshCloud(); }); return; }
        // The conflicts: the online copy is the one the account holds; the copy of this browser is the one saved here. Nothing is replaced without a choice.
        else if (data.conflict === 'download') {
          const item = account.conflicts.find(entry => entry.careerId === data.conflictCareer) ?? account.conflict;
          if (item) { const remote = await downloadSave(item.slot, { commit: false }); await store.preserveCurrent(); const loaded = adoptCloud(item.slot, remote, 'Versione online caricata'); syncEngine.resolve(item.careerId); if (accountApi.compareProgress(accountApi.progressOf(loaded), accountApi.progressOf(remote.state)) !== 0) syncEngine.enqueue(loaded); account.message = 'Versione online caricata.'; refreshSyncView(); if (!menu.open) await enterHome(); }
        }
        else if (data.conflict === 'keep') {
          const item = account.conflicts.find(entry => entry.careerId === data.conflictCareer) ?? account.conflict;
          if (item) confirmThen({ title: 'Sostituire la versione online con questa?', body: 'La versione online verrà sostituita dalla copia salvata in questo browser. Quella sostituita resta recuperabile dalle versioni precedenti della carriera.', details: item.remote ? [`Online ora: revisione ${item.remote.revision}${item.remote.updatedAt ? ` del ${formatDate(String(item.remote.updatedAt).slice(0, 10))}` : ''}.`] : [], confirmLabel: 'Sostituisci online', tone: 'danger' }, async () => { await replaceOnline(item); render(store.getState(), store.getLastSaved()); });
          if (item) return;
        }
        else if (data.conflict === 'apart') { const item = account.conflicts.find(entry => entry.careerId === data.conflictCareer) ?? account.conflict; if (item) { setDeclined(item.careerId, true); syncEngine.resolve(item.careerId); account.message = 'Questa carriera resta solo su questo dispositivo: la versione online non è stata toccata.'; refreshSyncView(); } }
        else if (data.accountAction === 'keep-local') { const id = careerIdNow(); if (id) { setDeclined(id, true); syncEngine.resolve(id); account.message = 'Questa carriera resta solo su questo dispositivo.'; } }
        else if (data.accountAction === 'link') {
          const id = careerIdNow();
          const owner = id ? accountApi.ownerOf(id) : null;
          if (owner && owner !== account.user?.username) confirmThen({ title: `Collegare la carriera a «${account.user.username}»?`, body: `Questa carriera era collegata all’account «${owner}». Verrà creata una copia nel tuo account; la copia di «${owner}» non viene toccata.`, confirmLabel: 'Collega', tone: 'danger' }, async () => { accountApi.unlinkCareer(id); await syncCareer({ silent: false, explicit: true }); render(store.getState(), store.getLastSaved()); });
          else { account.busy = 'sync'; render(store.getState(), store.getLastSaved()); store.save(); await syncCareer({ silent: false, explicit: true }); account.busy = false; }
          if (owner && owner !== account.user?.username) return;
        }
        else if (data.historyOpen) {
          account.history = account.history?.slot === data.historyOpen ? null : { slot: data.historyOpen, items: null };
          if (account.history) { render(store.getState(), store.getLastSaved()); try { account.history.items = await accountApi.listSaveHistory(data.historyOpen); } catch (error) { account.history.error = error.message; } }
        }
        else if (data.historyRestore) {
          const slot = data.historySlot, id = Number(data.historyRestore);
          const remote = account.saves.find(item => item.slot === slot);
          confirmThen({ title: 'Ripristinare questa versione?', body: 'La versione online diventerà questa. Quella attuale resta tra le versioni precedenti.', confirmLabel: 'Ripristina', tone: 'danger' }, async () => {
            try {
              const done = await accountApi.restoreFromHistory(slot, id, remote?.revision ?? 0);
              const fetched = await downloadSave(slot, { commit: false });
              await store.preserveCurrent();
              const loaded = adoptCloud(slot, { ...fetched, revision: done.revision }, 'Versione ripristinata');
              account.message = accountApi.compareProgress(accountApi.progressOf(loaded), accountApi.progressOf(fetched.state)) === 0 ? 'Versione online ripristinata e caricata.' : 'Versione online ripristinata. In questo browser c’è una copia più avanzata della stessa carriera: resta quella in uso e al prossimo salvataggio la sostituirà online.';
              account.history = null; await refreshCloud();
            } catch (error) { account.error = error.status === 409 ? 'La versione online è cambiata nel frattempo: aggiorna l’elenco e riprova.' : error.message; }
            render(store.getState(), store.getLastSaved());
          });
          return;
        }
      } catch (error) { menu.error = error.message; }
      render(store.getState(), store.getLastSaved());
      return;
    }
    const archiveTab = event.target.closest('[data-archive-tab]')?.dataset.archiveTab;
    if (archiveTab) {
      archive.tab = archiveTab;
      if (archiveTab === 'deputati' || archiveTab === 'senatori') { catalog.politicianChamber = archiveTab === 'deputati' ? 'camera' : 'senato'; catalog.politicianPage = 1; }
      await ensurePageData('archivio');
      render(store.getState(), store.getLastSaved()); return;
    }
    // Home on phones: a folded list opens (or closes) and stays as the player left it.
    const expand = event.target.closest('[data-home-expand]')?.dataset.homeExpand;
    if (expand) { views.homeExpand = { ...(views.homeExpand ?? {}), [expand]: !views.homeExpand?.[expand] }; saveViews(); render(store.getState(), store.getLastSaved()); return; }
    const mpRow = event.target.closest('[data-mp-news-open], [data-mp-news-close]');
    if (mpRow) { if (mpRow.dataset.mpNewsOpen) openMpNews(mpRow.dataset.mpNewsOpen); else { mpNews.dismiss(); render(store.getState(), store.getLastSaved()); } return; }
    if (event.target.closest('[data-toast-close]')) { notices.close(); settleToast(); return; }
    if (event.target.closest('[data-news-read-all]')) { store.markNewsRead(null); render(store.getState(), store.getLastSaved()); return; }
    if (event.target.closest('[data-notices-clear]')) { notices.clear(noticeScope()); render(store.getState(), store.getLastSaved()); return; }
    const newsChip = event.target.closest('button[data-news-category],button[data-news-outlet]');
    if (newsChip) {
      if (newsChip.dataset.newsCategory) views.newsCategory = newsChip.dataset.newsCategory;
      else views.newsOutlet = newsChip.dataset.newsOutlet;
      saveViews(); render(store.getState(), store.getLastSaved()); return;
    }
    const viewFilter = event.target.closest('[data-news-filter],[data-timeline-filter]');
    if (viewFilter) {
      if (viewFilter.dataset.newsFilter) { views.newsFilter = viewFilter.dataset.newsFilter; if (views.newsFilter === 'avvisi') queueMicrotask(() => notices.markRead(noticeScope())); }
      else views.timelineFilter = viewFilter.dataset.timelineFilter;
      saveViews(); render(store.getState(), store.getLastSaved()); return;
    }
    // Logo editor: back to the original frame, or the dominant colour as the party colour.
    if (logoEditor && event.target.closest('[data-logo-edit-reset]')) {
      const keep = { context: logoEditor.context, background: logoEditor.background };
      logoEditor = { ...logoEditorCoreApi.now().createEditorState({ width: logoEditor.width, height: logoEditor.height, name: logoEditor.name, type: logoEditor.type }), ...keep };
      render(store.getState(), store.getLastSaved()); refreshWizardLogoPreview(); return;
    }
    if (logoEditor && event.target.closest('[data-logo-edit-color]')) {
      const color = logoEditor.dominant;
      try {
        if (!color) throw new Error('Nessun colore dominante: l’immagine è trasparente o in scala di grigi.');
        if (logoEditor.context === 'wizard' && wizard) { wizard.partyColor = color; render(store.getState(), store.getLastSaved()); updateWizardLogo(); return; }
        throw new Error('Il colore dominante si usa dalla creazione del partito.');
      } catch (error) { if (wizard) wizard.partyLogoError = error.message; render(store.getState(), store.getLastSaved()); }
      return;
    }
    // Territorial committees: actions on a committee, new committees on the ISTAT map, the list of comuni on demand.
    // The plan of the week, the treasury operations and the staff: real actions of the store (the plan and the mandates are shown and confirmed first).
    // The news: closing the summary of the Home, going from a radio item to its article, the jingle of the radio.
    // The pop-up of the week: any of its buttons closes it (the one that opens Informazione also navigates, below).
    if (event.target.closest('[data-news-popup-close]')) { newsPopup = null; if (!event.target.closest('[data-nav]')) { render(store.getState(), store.getLastSaved()); return; } }
    // The pop-up's «Leggi la storia»: closes it and opens that article in the newsroom.
    const popupOpen = event.target.closest('[data-news-popup-open]');
    if (popupOpen) {
      newsPopup = null; wholeNewsArchive(); pendingArticle = { id: popupOpen.dataset.newsPopupOpen, until: Date.now() + 2500 }; saveViews();
      setHash('notizie'); await ensurePageData('notizie'); render(store.getState(), store.getLastSaved()); return;
    }
    // The bulletin or an article read aloud by the device's own voice (start / stop): the text is on the page whatever happens.
    const speakButton = event.target.closest('[data-voice-target]');
    if (speakButton) {
      const what = speakButton.dataset.voiceTarget;
      const voice = wireRadioVoice(await radioVoiceApi());   // already here: the page that offers the button fetched it when it was drawn
      if (voice.voiceTarget() === what) voice.stopVoice();
      else {
        const media = newsMedia(store.getState());
        const lines = what === 'bulletin' ? voice.bulletinScript(media?.radio?.bulletins ?? []) : voice.articleScript(media?.articles?.find(item => `article:${item.id}` === what));
        if (!voice.speakLines(lines, { volume: Number(settings.volume) / 100, what })) { speakButton.disabled = true; const label = speakButton.querySelector('[data-voice-label]'); if (label) label.textContent = 'Voce non disponibile'; }
      }
      return;
    }
    const newsControl = event.target.closest('[data-home-news-dismiss],[data-news-goto],[data-radio-play]');
    if (newsControl) {
      const data = newsControl.dataset;
      if (data.homeNewsDismiss) { store.dismissHomeNews(data.homeNewsDismiss.split(',').filter(Boolean)); playSound('click'); }
      else if (data.radioPlay !== undefined) { playSound('radio'); newsControl.classList.add('is-on-air'); newsControl.textContent = 'In onda…'; setTimeout(() => { newsControl.classList.remove('is-on-air'); newsControl.textContent = 'Ascolta la sigla'; }, 1500); return; }
      else if (data.newsGoto) {
        wholeNewsArchive();
        render(store.getState(), store.getLastSaved());
        const card = root.querySelector(`[data-article="${data.newsGoto}"]`);
        if (card) { card.querySelector('details')?.setAttribute('open', ''); card.scrollIntoView?.({ block: 'center' }); }
        return;
      }
      return;
    }
    const planControl = event.target.closest('[data-plan-add],[data-plan-remove],[data-plan-clear],[data-plan-run],[data-treasury-start],[data-party-op-start],[data-transfer-request],[data-transfer-give],[data-staff-status]');
    if (planControl) {
      const data = planControl.dataset;
      try {
        if (data.planAdd !== undefined) {
          const op = JSON.parse(data.planAdd);
          if (op.kind === 'activity') op.target = root.querySelector(`[data-activity-target="${op.id}"]`)?.value ?? null;
          const key = planKey(op), at = plan.findIndex(item => planKey(item) === key);
          if (at >= 0) plan.splice(at, 1);
          else if (plan.length >= PLAN_MAX) throw new Error(`Un piano può avere al massimo ${PLAN_MAX} operazioni.`);
          else plan.push(op);
        } else if (data.planRemove !== undefined) plan.splice(Number(data.planRemove), 1);
        else if (planControl.matches('[data-plan-clear]')) plan = [];
        else if (planControl.matches('[data-plan-run]')) {
          const preview = store.planPreview(plan);
          if (!preview.ok) throw new Error(`Il piano non si può eseguire: ${preview.lines.filter(line => !line.ok).map(line => line.problem).join(' ')}`);
          const snapshot = [...plan];
          confirmThen({ kicker: 'PIANO DELLA SETTIMANA', title: `Eseguire ${snapshot.length} ${snapshot.length === 1 ? 'operazione' : 'operazioni'}?`, body: 'Le operazioni si eseguono in questo ordine, una sola volta: se una non riesce, nessuna viene fatta.', details: planConfirmLines(store.getState(), snapshot, preview), confirmLabel: 'Esegui il piano' }, () => { const result = store.executePlan(snapshot); plan = []; playSound('confirm'); return result; });
          return;
        } else if (data.treasuryStart) { store.startTreasuryOperation(data.treasuryStart); playSound('confirm'); }
        else if (data.partyOpStart) { store.partyTreasuryOperation(data.partyOpStart); playSound('confirm'); }
        else if (data.transferRequest !== undefined || data.transferGive !== undefined) {
          // funds between the politician and the party: a preset, or the figure typed in the box (an empty box is an error, never zero)
          const kind = data.transferRequest !== undefined ? 'request' : 'give';
          const raw = kind === 'request' ? data.transferRequest : data.transferGive;
          const amount = raw === 'custom' ? (root.querySelector(`[data-transfer-custom="${kind}"]`)?.value ?? '') : raw;
          if (kind === 'request') store.requestPartyFunds(amount); else store.payIntoParty(amount);
          playSound('confirm');
        }
        else if (data.staffStatus) {
          const status = data.staffStatus, id = data.mandateId;
          if (status === 'annullato') { confirmThen({ kicker: 'STAFF', title: 'Annullare l’incarico?', body: 'Lo staff smette di lavorarci: quanto già speso resta speso e non si riapre.', confirmLabel: 'Annulla l’incarico', tone: 'danger' }, () => store.setStaffMandate(id, 'annullato')); return; }
          store.setStaffMandate(id, status); playSound('confirm');
        }
        planCache = { key: '', value: null };
      } catch (error) { store.getState().ui.toast = notices.important(error.message); }
      render(store.getState(), store.getLastSaved());
      return;
    }
    const committeeControl = event.target.closest('[data-committee-action],[data-committee-found],[data-committee-load]');
    if (committeeControl) {
      const data = committeeControl.dataset;
      try {
        if (data.committeeLoad) { await loadRealCollections([data.committeeLoad]); render(store.getState(), store.getLastSaved()); return; }
        if (data.committeeFound === 'nuovo') {
          // the region, the province and the comune come from the ISTAT lists chosen in the panel (never from the player's home)
          store.committeeAction('fonda', { level: data.committeeLevel, name: data.committeeName, region: data.committeeRegion, unitCode: data.committeeUnit || null, unitType: data.committeeUnitType || null, unitName: data.committeeUnitName || null, municipalityCode: data.committeeMunicipality || null });
          delete views.filters['found-municipality'];
        } else if (data.committeeAction === 'fonda') store.committeeAction('fonda', { level: data.committeeLevel, name: data.committeeName, region: data.committeeRegion, unitCode: data.committeeUnit || null, unitType: data.committeeUnitType || null, municipalityCode: data.committeeMunicipality || null });
        else if (data.committeeAction === 'responsabile') {
          // the manager of a committee is chosen from the shortlist, like every local leader
          const roster = store.cadreRoster(data.committeeId);
          if (!roster) throw new Error('Comitato non disponibile.');
          const { openCadreRoster } = await import('./cadre-roster.js?v=20261228-2');
          const picked = await openCadreRoster(roster, { replace: Boolean(roster.holder) });
          if (!picked) return;
          store.committeeAction('responsabile', { committeeId: data.committeeId, candidateId: picked });
        }
        else store.committeeAction(data.committeeAction, { committeeId: data.committeeId });
        playSound('confirm');
      } catch (error) { store.getState().ui.toast = notices.important(error.message); render(store.getState(), store.getLastSaved()); }
      return;
    }
    // The hemicycle: seats, chamber, colours, legend filters and the vote to show; the view is kept across redraws.
    const hemi = event.target.closest('[data-hemi-seat],[data-hemi-chamber],[data-hemi-color],[data-hemi-filter-group],[data-hemi-filter-party],[data-hemi-reset],[data-hemi-close],[data-hemi-vote],[data-hemi-more],[data-hemi-locate]');
    if (hemi) {
      const data = hemi.dataset;
      const view = views.hemicycle;
      // A seat chosen in the list (scroll: card) shows its card; one chosen from the cards of the week (scroll: 1) brings the hemicycle into view.
      if (data.hemiSeat) { view.selected = view.selected === data.hemiSeat && !data.hemiScroll ? null : data.hemiSeat; if (data.hemiScroll) { saveViews(); render(store.getState(), store.getLastSaved()); root.querySelector?.(data.hemiScroll === 'card' ? '.hemi-card' : '#hemicycle')?.scrollIntoView?.({ block: data.hemiScroll === 'card' ? 'nearest' : 'start' }); return; } }
      else if (hemi.matches('[data-hemi-more]')) view.limit = (Number(view.limit) || 40) + 40;
      else if (hemi.matches('[data-hemi-locate]')) { saveViews(); render(store.getState(), store.getLastSaved()); root.querySelector?.('.hemi-roster-list .active')?.scrollIntoView?.({ block: 'center' }); return; }
      else if (data.hemiChamber) Object.assign(view, { chamber: data.hemiChamber, group: '', committee: '', vote: '', territory: '', limit: 40, selected: null });
      else if (data.hemiColor) view.colorBy = data.hemiColor;
      else if (data.hemiFilterGroup) view.group = view.group === data.hemiFilterGroup ? '' : data.hemiFilterGroup;
      else if (data.hemiFilterParty) view.party = view.party === data.hemiFilterParty ? '' : data.hemiFilterParty;
      else if (hemi.matches('[data-hemi-reset]')) Object.assign(view, { party: '', group: '', committee: '', vote: '', q: '', territory: '', limit: 40 });
      else if (hemi.matches('[data-hemi-close]')) view.selected = null;
      else if (data.hemiVote) {
        Object.assign(view, { vote: data.hemiVote, chamber: data.hemiVoteChamber || view.chamber, selected: null, group: '', committee: '' });
        saveViews();
        if (store.getState().ui.activePage !== 'parlamento') { setHash('parlamento'); await ensurePageData('parlamento'); }
        render(store.getState(), store.getLastSaved());
        root.querySelector?.('#hemicycle')?.scrollIntoView?.({ block: 'start' });
        return;
      }
      saveViews(); render(store.getState(), store.getLastSaved()); return;
    }
    // The first screen of a first installation: the language is chosen (and kept in the settings of the browser), then the account screen that already exists, in that language.
    const languageChoice = event.target.closest('[data-language-choice]');
    if (languageChoice) {
      const next = languageChoice.dataset.languageChoice;
      await setLanguage(next);
      settings = saveSetting('language', next, null);
      applySettings(); playSound('click');
      menu.firstRun = true;
      menu.view = 'home';
      if (!account.user && account.status !== 'none' && !onboarding().account && !menu.localStart) { menu.view = 'benvenuto'; menu.reveal = true; }
      render(store.getState(), store.getLastSaved()); return;
    }
    if (event.target.closest('[data-territory-reset]')) { Object.assign(views.filters, { terr: '', terrQ: '', terrSort: 'popolazione', terrPage: 1, terrParty: '', terrComune: '', terrWinPage: 1 }); render(store.getState(), store.getLastSaved()); return; }
    // «Apri tutte / Chiudi tutte»: the panels of that group, each remembered as if it had been opened or closed by hand
    const foldAll = event.target.closest('[data-fold-all]');
    if (foldAll) { const open = foldAll.dataset.foldAll === 'open'; foldAll.closest('[data-fold-group]')?.querySelectorAll('details:is(.ph-fold, .tc-group)').forEach(item => { item.open = open; }); return; }
    const viewFilterChoice = event.target.closest('[data-view-filter]');
    if (viewFilterChoice) {
      // regions and provinces are two readings of the map: a pick of one is not carried over to the other
      if (viewFilterChoice.dataset.viewFilter === 'mapScope' && (views.filters.mapScope ?? 'regioni') !== viewFilterChoice.dataset.viewFilterValue) views.filters.mapSel = '';
      views.filters[viewFilterChoice.dataset.viewFilter] = viewFilterChoice.dataset.viewFilterValue;
      // a filter can also set another one (the state pills of the committees turn on «Tutte le regioni»): data-view-filter-also="key=value"
      if (viewFilterChoice.dataset.viewFilterAlso) for (const pair of viewFilterChoice.dataset.viewFilterAlso.split(';')) { const [key, ...rest] = pair.split('='); views.filters[key] = rest.join('='); }
      if (viewFilterChoice.dataset.viewFilter === 'leggi') views.filters.leggiPage = 1;
      saveViews(); render(store.getState(), store.getLastSaved()); return;
    }
    const billMore = event.target.closest('[data-bill-more]');
    if (billMore) {
      const key = billMore.dataset.billMore === 'archive' ? 'leggiArchivio' : 'leggiPage';
      views.filters[key] = (Number(views.filters[key]) || 1) + 1;
      saveViews(); render(store.getState(), store.getLastSaved()); return;
    }
    const priorityRemove = event.target.closest('[data-priority-remove]');
    if (priorityRemove) { const form = priorityRemove.closest('form'); const box = [...(form?.querySelectorAll('input[name="priorities"]') ?? [])].find(item => item.value === priorityRemove.dataset.priorityRemove); if (box) { box.checked = false; syncProgramForm(form); } return; }
    const outcomeClose = event.target.closest('[data-outcome-dismiss]');
    if (outcomeClose) { store.dismissOutcome(outcomeClose.dataset.outcomeDismiss); return; }
    const celebrationClose = event.target.closest('[data-celebration-dismiss]');
    if (celebrationClose) { clearTimeout(celebrationTimer); store.dismissCelebration(celebrationClose.dataset.celebrationDismiss); return; }
    // «Candidati» of a vote of the calendar: its kind of election is chosen in the setup and the player lands on it, ready to start (or sees why not).
    // a chip of example questions asks it at once; a suggestion («did you mean…») opens that topic
    const askChip = event.target.closest('[data-ask-example]');
    if (askChip) { menu.ask = { result: (await askApi()).askGame(askChip.dataset.askExample, { lang: isEnglish() ? 'en' : 'it' }) }; playSound('click'); render(store.getState(), store.getLastSaved()); return; }
    const askPick = event.target.closest('[data-ask-pick]');
    if (askPick) { const lang = isEnglish() ? 'en' : 'it'; const topic = (await askApi()).askTopics(lang).find(item => item.id === askPick.dataset.askPick); menu.ask = { result: { question: menu.ask?.result?.question ?? '', lang, answers: topic ? [topic] : [], known: Boolean(topic), ambiguous: false, clarify: [] } }; playSound('click'); render(store.getState(), store.getLastSaved()); return; }
    const askOpen = event.target.closest('[data-ask-open]');
    if (askOpen) {
      // «Chiedi al gioco» → the page it names (and the tab, when it names one): only navigation, the game is never changed
      if (!store.hasCareer()) { menu.ask = { ...(menu.ask ?? {}), note: 'Per aprire la schermata serve una carriera in corso.' }; render(store.getState(), store.getLastSaved()); return; }
      const page = askOpen.dataset.askOpen, tab = askOpen.dataset.askTab;
      if (tab && ['elezioni', 'carriera', 'partito', 'persone'].includes(page)) { views.tabs[page] = { value: tab, context: sectionContext(page, store.getState()) }; saveViews(); }
      menu.open = false; playSound('click');
      setHash(page); await ensurePageData(page); render(store.getState(), store.getLastSaved());
      return;
    }
    const campaignGoto = event.target.closest('[data-campaign-goto]');
    if (campaignGoto) {
      // one navigation at a time: a second tap while the page is still being prepared is the same intention, not a new one (nothing is lost: the choice is already saved)
      if (campaignGotoBusy) return;
      campaignGotoBusy = true;
      try {
      // «Candidati ora» always opens the preparation of a NEW candidacy for the chosen vote: a campaign already concluded (its result) is closed first, otherwise the tab keeps showing the old result in its place
      if (store.getState().campaign && store.getState().campaign.status !== 'active') store.clearCampaign();
      const current = store.getState();
      // the EXACT vote (its id) travels with its type: setup, then store.startCampaign, never «the first vote of that type»
      const values = { ...campaignChoices(current), 'setup.electionType': campaignGoto.dataset.campaignGoto };
      if (campaignGoto.dataset.campaignGotoId) values['setup.electionId'] = campaignGoto.dataset.campaignGotoId; else delete values['setup.electionId'];
      delete values['setup.role'];
      store.setCampaignPicks({ key: campaignKey(current), values });
      views.tabs.elezioni = { value: 'campagna', context: sectionContext('elezioni', store.getState()) };
      saveViews();
      if (store.getState().ui.activePage !== 'elezioni') { setHash('elezioni'); await ensurePageData('elezioni'); }
      pendingScroll = '.campaign-cta [data-action="campaign-start"]';
      playSound('click'); render(store.getState(), store.getLastSaved());
      } finally { campaignGotoBusy = false; }
      return;
    }
    const sectionTab = event.target.closest('[data-section-tab]');
    if (sectionTab) {
      const name = sectionTab.dataset.sectionTab, tabPress = ++navPress;
      // (as for a page: the tab lights up in one frame, then its page is built; the last press wins)
      if (event.isTrusted && arrival) { await arrival.markTab(sectionTab); if (tabPress !== navPress) return; }
      views.tabs[name] = { value: sectionTab.dataset.sectionTabValue, context: sectionContext(name, store.getState()) };
      saveViews();
      const page = { elezioni: 'elezioni', carriera: 'carriera', partito: 'partito', agenda: 'calendario', persone: 'persone' }[name];
      if (page && store.getState().ui.activePage !== page) { setHash(page); await ensurePageData(page); }
      playSound('click'); render(store.getState(), store.getLastSaved());
      root.querySelector?.('.sx-tabs')?.scrollIntoView?.({ block: 'nearest' });
      return;
    }
    if (event.target.closest('[data-campaign-strategy-apply]')) {
      try {
        const strategy = root.querySelector('input[name="campaign-strategy-live"]:checked')?.value;
        store.setCampaignStrategy(strategy, { topicId: root.querySelector('[data-campaign-strategy-topic]')?.value, targetId: root.querySelector('[data-campaign-strategy-target]')?.value });
      } catch (error) { store.getState().ui.toast = notices.important(error.message); render(store.getState(), store.getLastSaved()); }
      return;
    }
    // The accord of the coalition: the requests of the allies while it is negotiated, and a concession once it is in force.
    const accordControl = event.target.closest('[data-accord-answer],[data-accord-concession]');
    if (accordControl) {
      try {
        if (accordControl.dataset.accordAnswer) store.answerAccord(accordControl.dataset.accordId, accordControl.dataset.accordAnswer);
        else store.offerAccordConcession(accordControl.dataset.accordConcession);
        playSound('confirm');
      } catch (error) { playSound('failure'); store.getState().ui.toast = notices.important(error.message); render(store.getState(), store.getLastSaved()); }
      return;
    }
    // The works and the European funds of the Government.
    const dossierControl = event.target.closest('[data-dossier-action]');
    if (dossierControl) {
      try { store.dossierAction(dossierControl.dataset.dossierAction, dossierControl.dataset.dossierId); playSound('confirm'); }
      catch (error) { playSound('failure'); store.getState().ui.toast = notices.important(error.message); render(store.getState(), store.getLastSaved()); }
      return;
    }
    const worksControl = event.target.closest('[data-project-stop],[data-eu-apply],[data-eu-report]');
    if (worksControl) {
      try {
        if (worksControl.dataset.projectStop) store.stopProject(worksControl.dataset.projectStop);
        else if (worksControl.dataset.euApply) store.applyEuCall(worksControl.dataset.euApply);
        else store.reportEuCall(worksControl.dataset.euReport);
        playSound('confirm');
      } catch (error) { playSound('failure'); store.getState().ui.toast = notices.important(error.message); render(store.getState(), store.getLastSaved()); }
      return;
    }
    const lawControl = event.target.closest('[data-government-action],[data-law-demand],[data-law-patch],[data-law-confidence],[data-law-withdraw],[data-communication]');
    if (lawControl) {
      const data = lawControl.dataset;
      try {
        if (data.governmentAction === 'summit') store.majoritySummit();
        else if (data.lawDemand) store.acceptLawDemand(data.lawDemand, data.groupIdDemand);
        else if (data.lawPatch) store.amendLawPolicy(data.lawPatch, { [data.patchKey]: data.patchKey === 'intensity' ? Number(data.patchValue) : data.patchValue });
        else if (data.lawConfidence) store.askConfidence(data.lawConfidence);
        else if (data.lawWithdraw) { const lawId = data.lawWithdraw; confirmThen({ kicker: 'LEGGI', title: 'Ritirare la proposta?', body: 'La proposta esce dall’iter e il lavoro fatto in commissione e con i gruppi andrà perso.', confirmLabel: 'Ritira la proposta', tone: 'danger' }, () => store.withdrawLaw(lawId)); return; }
        else if (data.communication) store.setCommunication(data.communication);
        playSound('confirm');
      } catch (error) { playSound('failure'); store.getState().ui.toast = notices.important(error.message); render(store.getState(), store.getLastSaved()); }
      return;
    }
    // The internal life of the party: requests, agreements, congress, local leaders, rebuilding, founding, merging, renaming.
    const lifeControl = event.target.closest('[data-life-request],[data-life-pact-break],[data-life-cadre],[data-life-congress],[data-life-rebuild],[data-life-found],[data-life-merge],[data-life-rename],[data-life-dissolve]');
    if (lifeControl) {
      const data = lifeControl.dataset;
      // a local leader is never hired with one click: the shortlist of candidates opens, the player compares and chooses
      if (data.lifeCadre === 'recluta' || data.lifeCadre === 'sostituisci') {
        const committeeId = data.lifeCadre === 'recluta' ? data.committeeId : (store.getState().game?.party?.life?.cadres ?? []).find(item => item.id === data.cadreId)?.committeeId;
        const roster = committeeId ? store.cadreRoster(committeeId) : null;
        if (!roster) { store.getState().ui.toast = 'Comitato non disponibile.'; render(store.getState(), store.getLastSaved()); return; }
        const { openCadreRoster } = await import('./cadre-roster.js?v=20261228-2');
        const picked = await openCadreRoster(roster, { replace: data.lifeCadre === 'sostituisci', cost: data.lifeCadre === 'recluta' ? '1 giorno · 200 €' : '1 giorno · 2 cap.' });
        if (!picked) return;
        try { store.partyCadreAction({ action: data.lifeCadre, cadreId: data.cadreId ?? null, committeeId: data.lifeCadre === 'recluta' ? committeeId : null, candidateId: picked }); playSound('confirm'); } catch (error) { playSound('failure'); store.getState().ui.toast = notices.important(error.message); }
        render(store.getState(), store.getLastSaved());
        return;
      }
      const value = name => root.querySelector(`[data-life-field="${name}"]`)?.value?.trim() ?? '';
      try {
        if (data.lifeRequest) store.respondPartyRequest(data.lifeRequest, data.lifeChoice);
        else if (data.lifeDissolve) { store.dissolveMerger(data.lifeDissolve, true).then(plan => plan.confirm ? confirmThen(plan.confirm, () => store.dissolveMerger(plan.id)) : (store.getState().ui.toast = plan.reason, render(store.getState(), store.getLastSaved()))); return; }
        else if (data.lifePactBreak) { const id = data.lifePactBreak; confirmThen({ kicker: 'ACCORDO INTERNO', title: 'Denunciare l’accordo?', body: 'L’area che lo aveva ottenuto perde fiducia in te e lo ricorderà: costa un punto di capitale politico.', confirmLabel: 'Denuncia', tone: 'danger' }, () => store.breakPartyPact(id)); return; }
        else if (data.lifeCadre) store.partyCadreAction({ action: data.lifeCadre, cadreId: data.cadreId ?? null, committeeId: data.lifeCadre === 'recluta' ? (data.committeeId ?? null) : null });
        else if (data.lifeCongress) store.partyCongressWork(data.lifeCongress, value(`congress-${data.lifeCongress}`) || null);
        else if (data.lifeRebuild) store.rebuildParty(data.lifeRebuild);
        else if ('lifeFound' in data) {
          const form = root.querySelector('[data-life-found-form]');
          const logoShown = Boolean(foundLogo) && root.querySelector('[data-life-logo-preview]')?.hidden === false;
          const field = name => form?.querySelector(`[name="${name}"]`)?.value ?? '';
          const identity = form ? { description: field('partyDescription'), orientation: field('partyOrientation'), position: field('partyPosition'), color: field('partyColor'), program: [...form.querySelectorAll('[name="partyProgram"]')].filter(item => item.checked).map(item => item.value), policyPositions: Object.fromEntries(['economia', 'welfare', 'ambiente', 'europa'].map(key => [key, field(`policy_${key}`)])), logo: { shape: field('partyLogoShape'), symbol: field('partyLogoSymbol'), secondary: field('partyLogoSecondaryColor') } } : null;
          const args = { label: field('partyName').trim(), abbreviation: field('partyAbbreviation').trim() || null, identity, followerIds: [...(root.querySelectorAll('[data-life-follower]') ?? [])].filter(item => item.checked).map(item => item.value) };
          confirmThen({ kicker: 'PARTITO', title: `Fondare «${args.label || 'un nuovo partito'}»?`, body: 'Lasci il partito attuale: porti con te le aree che hai scelto, i comitati che guidi, una parte di iscritti, volontari e cassa. Una parte del gruppo parlamentare ti segue. Il vecchio partito, i suoi dirigenti e i tuoi ex alleati se ne ricorderanno.', confirmLabel: 'Fonda il partito', tone: 'danger' }, async () => {
            const logo = logoShown ? foundLogo : null;
            store.foundParty(args);
            foundFields = null;
            const partyId = store.getState().career.partyId;
            if (logo && partyId) {
              try {
                const kept = await saveLogo(partyId, await prepareLogo(new File([logo.blob], logo.name, { type: logo.blob.type })), { fileName: logo.name, origin: 'file', alt: `Logo di ${args.label}` });
                clearFoundLogo();
                refreshContacts();
                render(store.getState(), store.getLastSaved());
                uploadNewPartyLogo({ partyName: args.label, persistent: kept.persistent });
              } catch (error) { store.getState().ui.toast = notices.important(`Il logo del partito non è stato salvato: ${error.message || 'errore sconosciuto'}`); render(store.getState(), store.getLastSaved()); }
            }
          });
          return;
        } else if (data.lifeMerge) { const id = data.lifeMerge; const form = root.querySelector('[data-merge-form]'); const unifyNames = Boolean(root.querySelector('[data-life-field="merge-unify"]')?.checked); let identity = null;
          if (form) { const partnerLabel = event.target.closest('[data-life-merge]')?.dataset.lifeMergeLabel ?? ''; identity = readMergeIdentity(form, id); const shown = mergeIdentityPreview(form, id, partnerLabel); if (identity.logoMode === 'upload' && !foundLogo) { store.getState().ui.toast = 'Scegli il file del logo oppure un’altra opzione.'; render(store.getState(), store.getLastSaved()); return; } confirmThen({ kicker: 'PARTITO', title: `Fondere con ${partnerLabel || 'l’altro partito'}?`, body: 'Iscritti, sezioni, cassa, correnti, incarichi e storia si sommano e nasce una nuova area interna; la coesione cala per qualche mese e le aree storiche temono di perdere peso. La fusione resta nello storico del partito.', details: [`Nuovo nome: ${shown.label}`, `Sigla: ${shown.abbreviation}`, `Logo: ${({ own: 'il tuo', partner: 'quello del partner', new: 'uno nuovo', upload: 'un file caricato' })[identity.logoMode]}`], confirmLabel: 'Fondi i partiti', tone: 'danger' }, async () => { const logo = identity.logoMode === 'upload' ? foundLogo : null; store.mergeParty(id, { identity }); const partyId = store.getState().career.partyId; if (logo && partyId) { try { await saveLogo(partyId, await prepareLogo(new File([logo.blob], logo.name, { type: logo.blob.type })), { fileName: logo.name, origin: 'file', alt: `Logo di ${shown.label}` }); clearFoundLogo(); refreshContacts(); } catch (error) { store.getState().ui.toast = notices.important(`Il logo non è stato salvato: ${error.message || 'errore sconosciuto'}`); } render(store.getState(), store.getLastSaved()); } }); }
          else confirmThen({ kicker: 'PARTITO', title: 'Proporre la fusione?', body: 'Iscritti, sezioni e cassa si sommano e nasce una nuova area interna; la coesione cala per qualche mese e le aree storiche temono di perdere peso.', confirmLabel: 'Fondi i partiti', tone: 'danger' }, () => store.mergeParty(id, { unifyNames })); return; }
        else if ('lifeRename' in data) {
          const args = { label: value('rename-label'), abbreviation: value('rename-abbr') || null, style: value('rename-style') || 'rilancio' };
          confirmThen({ kicker: 'IDENTITÀ', title: `Cambiare il nome in «${args.label || '…'}»?`, body: 'Costa soldi e riconoscibilità: nei sondaggi uno scossone, poi un rilancio; qualche iscritto se ne va.', confirmLabel: 'Cambia nome', tone: 'danger' }, () => store.renameParty(args));
          return;
        }
        playSound('confirm');
      } catch (error) { playSound('failure'); store.getState().ui.toast = notices.important(error.message); render(store.getState(), store.getLastSaved()); }
      return;
    }
    const secretary = event.target.closest('[data-secretary]');
    if (secretary) {
      const { secretary: decision, secretaryValue: value } = secretary.dataset;
      const chosen = name => root.querySelector(`[data-secretary-select="${name}"]`)?.value;
      try {
        if (decision === 'line') store.setPartyLine(value);
        else if (decision === 'organs') store.assignOrgans(chosen('organs'));
        else if (decision === 'candidacy') store.setCandidacyRule(chosen('candidacy'));
        else if (decision === 'discipline') store.disciplineGroup();
        else if (decision === 'expel') { confirmThen({ kicker: 'PARTITO', title: 'Espellere i dissidenti?', body: 'Il 2% degli iscritti lascerà il partito: la linea si rafforza, ma la minoranza non lo dimenticherà.', confirmLabel: 'Espelli', tone: 'danger' }, () => store.expelDissidents()); return; }
        else if (decision === 'congress') store.callEarlyCongress();
        else if (decision === 'investment') store.partyInvestment(value);
        playSound('confirm');
      } catch (error) { playSound('failure'); store.getState().ui.toast = notices.important(error.message); render(store.getState(), store.getLastSaved()); }
      return;
    }
    const politicianOpen = event.target.closest('[data-politician-profile]')?.dataset.politicianProfile;
    if (politicianOpen) {
      catalog.selectedPoliticianId = politicianOpen; catalog.profileLoading = true; render(store.getState(),store.getLastSaved());
      try { await loadRealCollections(['groupMemberships','offices','partyMembershipHistory','parliamentaryGroupHistory',...PARTY_LINK_COLLECTIONS]); }
      catch (error) { catalog.errors.politicianProfile = error.message || 'Dettagli non disponibili.'; }
      catalog.profileLoading = false; render(store.getState(),store.getLastSaved()); return;
    }
    const campaignEvent = event.target.closest('[data-campaign-event]');
    if (campaignEvent) { store.decideCampaignEvent(campaignEvent.dataset.campaignEvent,campaignEvent.dataset.campaignChoice); return; }
    const campaignBreak = event.target.closest('[data-campaign-break-alliance]')?.dataset.campaignBreakAlliance;
    if (campaignBreak) { try { store.breakCampaignAlliance(campaignBreak); } catch(error) { store.getState().ui.toast=error.message; render(store.getState(),store.getLastSaved()); } return; }
    const campaignActivity = event.target.closest('[data-campaign-activity]')?.dataset.campaignActivity;
    if (campaignActivity) {
      try {
        store.performCampaignActivity(campaignActivity,{
          territoryId:root.querySelector('[data-campaign-territory]')?.value,
          topicId:root.querySelector('[data-campaign-topic]')?.value,
          targetCandidateId:root.querySelector('[data-campaign-ally]')?.value
        });
      } catch(error) { store.getState().ui.toast=error.message; render(store.getState(),store.getLastSaved()); }
      return;
    }
    // The bills of the Government, of the other groups and of the committees: speeches and the player's vote.
    if (event.target.closest?.('[data-life-logo-clear]')) { clearFoundLogo(); const box = root.querySelector('[data-life-logo-preview]'), input = root.querySelector('[data-life-logo-upload]'); if (box) box.hidden = true; if (input) input.value = ''; return; }
    const pushAction = event.target.closest('[data-push-action]')?.dataset.pushAction;
    if (pushAction) { await runPushAction(pushAction); return; }
    const sceneControl = event.target.closest('[data-scene-choice],[data-scene-abandon],[data-scene-start],[data-scene-start-kind],[data-scene-skip],[data-stage-skip],[data-stage-pause],[data-scene-motion-set],[data-beat]');
    if (sceneControl) {
      try {
        if (sceneControl.matches('[data-beat]')) { moveBeat(root, sceneControl.dataset.beat); return; }
        if (sceneControl.matches('[data-stage-skip]')) { stagePlayerApi.now()?.stageSkip(); return; }
        if (sceneControl.matches('[data-stage-pause]')) { const stage = stagePlayerApi.now(); if (!stage) return; if (stage.stageIsPaused()) { stage.stageResume(); sceneControl.textContent = 'Pausa'; sceneControl.setAttribute('aria-pressed', 'false'); } else { stage.stagePause(); sceneControl.textContent = 'Riprendi'; sceneControl.setAttribute('aria-pressed', 'true'); } return; }
        if (sceneControl.matches('[data-scene-motion-set]')) { settings = saveSetting('sceneMotion', sceneControl.dataset.sceneMotionSet, settingsScope()); applySettings(); render(store.getState(), store.getLastSaved()); return; }
        if (sceneControl.matches('[data-scene-skip]')) store.sceneSkip();
        else if (sceneControl.matches('[data-scene-start-kind]')) { const kind = sceneControl.dataset.sceneStartKind; if (kind === 'attivita') { startActivityScene(sceneControl.dataset.sceneActivity, false); return; } if (kind === 'comizio') store.startRallyScene(); else if (kind === 'talkshow') store.startTalkShowScene({ source: 'attivita', showId: root.querySelector('[data-activity-target="talk"]')?.value ?? null }); }
        else if (sceneControl.matches('[data-scene-start]')) store.startDebateScene({});
        else if (sceneControl.matches('[data-scene-abandon]')) store.sceneAbandon();
        else store.sceneChoose(sceneControl.dataset.sceneChoice);
        playSound('confirm'); window.scrollTo?.({ top: 0 });
      } catch (error) { playSound('failure'); store.getState().ui.toast = notices.important(error.message); render(store.getState(), store.getLastSaved()); }
      return;
    }
    const runStore = fn => { try { fn(); playSound('confirm'); } catch (error) { playSound('failure'); store.getState().ui.toast = notices.important(error.message); render(store.getState(), store.getLastSaved()); } };
    const csStart = event.target.closest('[data-country-scene]');
    if (csStart) { const group = csStart.closest('.cs-launch-card')?.querySelector('[data-country-scene-group]')?.value ?? null; runStore(() => store.countrySceneStart(csStart.dataset.countryScene, group)); return; }
    if (event.target.closest('[data-country-scene-pause]')) { runStore(() => store.countryScenePause()); return; }
    const csChoice = event.target.closest('[data-country-scene-choice]');
    if (csChoice) { if (performance.now() - sceneChosenAt < 400) return; sceneChosenAt = performance.now(); runStore(() => store.countrySceneChoose(csChoice.dataset.countrySceneChoice)); return; }
    const csClose = event.target.closest('[data-country-scene-close]');
    if (csClose) { runStore(() => store.countrySceneClose(csClose.dataset.countrySceneClose === 'lascia')); return; }
    const cineDone = event.target.closest('[data-cinematic-done]');
    if (cineDone) { store.cinematicDone(cineDone.dataset.cinematicDone); return; }
    const euControl = event.target.closest('[data-eu-act]');
    if (euControl) {
      try { store.euAct(euControl.dataset.euAct, euControl.dataset.euTarget ?? ''); playSound('confirm'); }
      catch (error) { playSound('failure'); store.getState().ui.toast = notices.important(error.message); render(store.getState(), store.getLastSaved()); }
      return;
    }
    const diplomacyControl = event.target.closest('[data-diplomacy-kind]');
    if (diplomacyControl?.dataset.officeConfirm && !diplomacyControl.dataset.confirmed) { askBefore(diplomacyControl); return; }
    if (diplomacyControl) {
      try { store.diplomacyAction(diplomacyControl.dataset.diplomacyKind, ...String(diplomacyControl.dataset.diplomacyArgs ?? '').split('|')); playSound('confirm'); }
      catch (error) { playSound('failure'); store.getState().ui.toast = notices.important(error.message); render(store.getState(), store.getLastSaved()); }
      return;
    }
    const labFilterBtn = event.target.closest('[data-lab-filter]');
    if (labFilterBtn) { labFilter().cat = labFilterBtn.dataset.labFilter; applyLabFilter(root); return; }
/*<test>*/    const labBtn = event.target.closest('[data-lab-cmd],[data-lab-undo],[data-lab-advance],[data-lab-apply],[data-lab-decision],[data-lab-seed],[data-lab-save],[data-lab-load],[data-lab-clone],[data-lab-delete],[data-lab-director]');
    if (labBtn) {
      const read = name => Object.fromEntries([...root.querySelectorAll(`[data-lab-form="${name}"] input`)].filter(input => input.value !== '').map(input => [input.name, Number(input.value)]));
      const run = async () => {
        const current = store.getState();
        if (labBtn.dataset.labCmd) {
          const id = labBtn.dataset.labCmd;
          const values = Object.fromEntries([...root.querySelectorAll(`[data-lab-cmd-form="${id}"] [name]`)].map(input => [input.name, input.value]));
          const out = store.labRun(id, values);
          if (id === 'entitlement') { const owned = store.getState().lab?.entitlements ?? {}; entitlements.set('__lab__', Object.fromEntries(Object.entries(owned).filter(([, on]) => on).map(([key]) => [key, { active: true, expiresAt: null, state: 'LAB' }]))); }
          labSay(typeof out === 'string' ? out : (store.getState().ui.toast ?? 'Fatto.')); return;
        }
        if (labBtn.hasAttribute('data-lab-undo')) { store.labUndo(); labSay('Ultima modifica annullata.'); return; }
        if (labBtn.dataset.labAdvance) { const n = store.labAdvance(Number(labBtn.dataset.labAdvance)); labSay(`Avanzate ${n} settimane.`); return; }
        if (labBtn.dataset.labApply) { const kind = labBtn.dataset.labApply; store.labApply(kind, ['resources', 'society', 'regime'].includes(kind) ? read(kind) : {}); return; }
        if (labBtn.hasAttribute('data-lab-decision')) { store.labApply('decision', { kind: root.querySelector('[data-lab-form="regime"] ~ .lab-row select[name="kind"]')?.value ?? root.querySelector('select[name="kind"]')?.value }); return; }
        if (labBtn.hasAttribute('data-lab-seed')) { store.labApply('seed', { seed: root.querySelector('input[name="seed"]')?.value }); return; }
        if (labBtn.hasAttribute('data-lab-director')) { director.openWith(builders => builders.sequenceFromTemplate('incoronazione', {}, { id: `studio-${Date.now().toString(36)}`, seed: 'studio' }), { studio: true, autoplay: false }); return; }
        if (labBtn.hasAttribute('data-lab-save')) {
          const name = (root.querySelector('input[name="scenarioName"]')?.value ?? '').trim() || `scenario-${current.clock.currentDate}`;
          const id = name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'scenario';
          await labPutItem('scenario', id, name, JSON.parse(store.exportSave())); await reloadLabScenarios(); labSay(`Scenario «${name}» salvato sul server di prova.`); return;
        }
        const id = labBtn.dataset.labLoad ?? labBtn.dataset.labClone ?? labBtn.dataset.labDelete;
        if (labBtn.dataset.labDelete) { await labDeleteItem('scenario', id); await reloadLabScenarios(); labSay('Scenario eliminato.'); return; }
        const saved = await labGetItem('scenario', id);
        if (labBtn.dataset.labLoad) { if (!enginesReady()) await loadEngines(); store.loadGame(JSON.stringify(saved), 'Scenario ripristinato', { exact: true }); labSay('Scenario ripristinato.'); return; }
        await labPutItem('scenario', `${id.slice(0, 34)}-copia-${Date.now().toString(36).slice(-4)}`, `${id} (copia)`, saved); await reloadLabScenarios(); labSay('Scenario clonato.');
      };
      run().then(() => render(store.getState(), store.getLastSaved())).catch(error => { playSound('failure'); render(store.getState(), store.getLastSaved()); labSay(error.message); });
      return;
    }
/*</test>*/    const doStore = (fn) => { try { fn(); playSound('confirm'); } catch (error) { playSound('failure'); store.getState().ui.toast = notices.important(error.message); render(store.getState(), store.getLastSaved()); } };
    const figureAct = event.target.closest('[data-figure-act]');
    if (figureAct) { const [id, action] = figureAct.dataset.figureAct.split('|'); doStore(() => store.figureAct(id, action)); return; }
    const regimeOrgAct = event.target.closest('[data-regime-org-act]');
    if (regimeOrgAct) { const [id, action] = regimeOrgAct.dataset.regimeOrgAct.split('|'); doStore(() => store.regimeOrgAct(id, action)); return; }
    // The posts of the party (organization-mode.js, people-roster.js): every nomination, replacement, confirmation and removal says who, what it costs and what it does, and waits for the answer; the store decides again.
    const officialGo = event.target.closest('[data-official-go]');
    if (officialGo) { store.getState().ui.officialSection = officialGo.dataset.officialGo; const steps = officialGo.closest('details'); if (steps) steps.open = false; render(store.getState(), store.getLastSaved()); root.querySelector('.of-bar')?.scrollIntoView?.({ block: 'nearest' }); return; }
    const officialBtn = event.target.closest('[data-official-appoint],[data-official-vote],[data-official-revoke],[data-official-renew]');
    if (officialBtn) {
      const card = officialBtn.closest('[data-official-slot]'), slot = card.dataset.officialSlot, view = store.officialsView(), section = view.sections.find(item => item.posts.some(post => post.slot === slot)), post = section.posts.find(item => item.slot === slot), label = view.tiers.find(item => item.tier === post.tier).label.toLowerCase(), where = `${label}, ${section.label}`;
      const args = { tier: post.tier, sectionId: section.id, index: post.index }, price = cost => `Costo: ${[cost.treasury ? `${cost.treasury.toLocaleString('it-IT')} € dalla tesoreria` : '', cost.capital ? `${String(cost.capital).replace('.', ',')} di capitale politico` : ''].filter(Boolean).join(' e ') || 'nessuno'}`, out = post.holder ? `${post.holder.name} lascia il posto e se ne ricorderà` : null, act = fn => () => doStore(fn);
      if ('officialRevoke' in officialBtn.dataset) confirmThen({ kicker: 'INCARICO', title: `Togliere l’incarico a ${post.holder.name}?`, body: `Il posto di ${where} resta vacante e la sezione perde il suo lavoro di ogni settimana.`, details: [out, 'Non costa nulla'], confirmLabel: 'Togli l’incarico', tone: 'danger' }, act(() => store.revokeOfficial(slot)));
      else if ('officialRenew' in officialBtn.dataset) confirmThen({ kicker: 'INCARICO', title: `Confermare ${post.holder.name}?`, body: `Resta ${where} per altri due anni. Un terzo mandato di fila non è possibile.`, details: [price(store.officialRenewal(slot).cost)], confirmLabel: 'Conferma' }, act(() => store.renewOfficial(slot)));
      else {
        const vote = 'officialVote' in officialBtn.dataset, personId = card.querySelector('[data-appoint-select]')?.value ?? null, preview = store.officialPreview({ ...args, procedure: vote ? 'voto' : 'nomina', personId }), name = store.getState().people.people.find(item => item.id === personId)?.name ?? '';
        confirmThen(vote ? { kicker: 'VOTO DEGLI ISCRITTI', title: `Far votare la sezione?`, body: `Gli iscritti scelgono tra i tre più adatti chi sarà ${where}. ${name} parte con il tuo appoggio, ma può perdere.`, details: [price(preview.cost), out], confirmLabel: 'Apri il voto' }
          : { kicker: 'INCARICO', title: `Nominare ${name}?`, body: `Sarà ${where}, per due anni.`, details: [price(preview.cost), out], confirmLabel: post.holder ? 'Sostituisci' : 'Nomina' }, act(() => store.designateOfficial({ ...args, procedure: vote ? 'voto' : 'nomina', personId })));
      }
      return;
    }
    const campaignBtn = event.target.closest('[data-membership-campaign]');
    if (campaignBtn) { doStore(() => store.startMembershipCampaign(campaignBtn.dataset.membershipCampaign)); return; }
    const appointBtn = event.target.closest('[data-appoint-from],[data-appoint]');
    if (appointBtn) {
      const [positionId, given] = appointBtn.dataset.appoint ? [appointBtn.dataset.appoint.split('|')[0], appointBtn.dataset.appoint.split('|').slice(1).join('|')] : [appointBtn.dataset.appointFrom, appointBtn.closest('.pp-slot')?.querySelector('[data-appoint-select]')?.value]; if (appointBtn.dataset.appointFrom && !given) return;
      const position = store.appointmentsView().positions.find(item => item.id === positionId), holder = position.holder, preview = given ? store.appointmentPreview(positionId, given) : null, name = store.getState().people.people.find(item => item.id === given)?.name ?? '', label = position.label.toLowerCase(), act = () => doStore(() => store.appoint(positionId, given || null));
      const task = holder?.task && !preview?.renewing ? `${holder.name} sta seguendo un incarico della segreteria: senza il titolare le probabilità si dimezzano` : null, out = holder && !preview?.renewing ? `${holder.name} lascia il posto e se ne ricorderà` : null, price = preview ? `Costo: ${[preview.cost.money ? `${preview.cost.money.toLocaleString('it-IT')} € (${preview.cost.source})` : '', `${preview.cost.capital} di capitale politico`].filter(Boolean).join(' e ')}` : 'Non costa nulla';
      confirmThen(!given ? { kicker: 'INCARICO', title: `Lasciare vacante l’incarico?`, body: `Nessuno sarà ${label} e lo staff perde il suo aiuto.`, details: [out, task, price], confirmLabel: 'Lascia vacante', tone: 'danger' }
        : { kicker: 'INCARICO', title: `${preview.renewing ? 'Confermare' : 'Nominare'} ${name}?`, body: preview.renewing ? `Resta ${label} per altri due anni.` : `Sarà ${label}, per due anni.`, details: [price, preview.renewing ? null : preview.lines[0], out, task], confirmLabel: preview.renewing ? 'Conferma' : holder ? 'Sostituisci' : 'Nomina' }, act);
      return;
    }
    const primariesBtn = event.target.closest('[data-primaries-action]');
    if (primariesBtn) { if (primariesBtn.disabled || primariesBtn.getAttribute('aria-busy') === 'true') return; primariesBtn.setAttribute('aria-busy', 'true'); const [electionId, kind] = primariesBtn.dataset.primariesAction.split('|'); const target = kind === 'endorsement' ? primariesBtn.closest('[data-primaries]')?.querySelector('[data-primaries-target]')?.value || null : null; doStore(() => store.primariesCampaign(electionId, kind, target)); return; }
    // the working pages of the party and of the promises: the button carries what it asks, ui/party-office-view.js turns it into a command of the store
    const officeButton = event.target.closest('[data-office]');
    if (officeButton?.dataset.officeConfirm && !officeButton.dataset.confirmed) { askBefore(officeButton); return; }
    if (officeButton) { const { officeAct } = await ({ campagna: () => import('./campaign-room.js?v=20261228-2'), trattative: () => import('./talks-view.js?v=20261228-2'), regime: () => import('./regime-view.js?v=20261228-2'), social: () => import('./social-page.js?v=20261228-2') }[officeButton.dataset.officeFrom] ?? (() => import('./party-office-view.js?v=20261228-2')))(); const keep = window.scrollY; doStore(() => officeAct(officeButton, { store, root })); window.scrollTo(0, keep); return; }
    const orgTab = event.target.closest('[data-org-tab]');
    if (orgTab) { store.getState().ui.orgTab = orgTab.dataset.orgTab; const keep = window.scrollY; render(store.getState(), store.getLastSaved()); window.scrollTo(0, keep); return; }
    const actFilter = event.target.closest('[data-activity-filter]');
    if (actFilter) { const [kind, id] = actFilter.dataset.activityFilter.split('|'); const ui = store.getState().ui; const cur = ui.activityFilter ?? {}; ui.activityFilter = kind === 'reset' ? {} : { ...cur, [kind]: cur[kind] === id ? null : id }; render(store.getState(), store.getLastSaved()); return; }
    const filterBtn = event.target.closest('[data-people-filter]');
    if (filterBtn) { store.getState().ui.peopleFilter = filterBtn.dataset.peopleFilter; render(store.getState(), store.getLastSaved()); return; }
    const pickBtn = event.target.closest('[data-people-compare]');
    if (pickBtn) { const ui = store.getState().ui, id = pickBtn.dataset.peopleCompare, list = ui.peopleCompare ?? []; ui.peopleCompare = list.includes(id) ? list.filter(item => item !== id) : [...list, id].slice(-2); render(store.getState(), store.getLastSaved()); return; }
    if (event.target.closest('[data-people-reset]')) { const ui = store.getState().ui; for (const key of ['peopleFilter', 'peopleOffice', 'peopleList', 'peopleBond']) ui[key] = ''; render(store.getState(), store.getLastSaved()); return; }
    const sortBtn = event.target.closest('[data-people-sort]');
    if (sortBtn) { store.getState().ui.peopleSort = sortBtn.dataset.peopleSort; render(store.getState(), store.getLastSaved()); return; }
    const personAct = event.target.closest('[data-person-act]');
    if (personAct) { const [id, action] = personAct.dataset.personAct.split('|'); doStore(() => store.personAct(id, action)); return; }
    const listCompose = event.target.closest('[data-list-compose]');
    if (listCompose) { doStore(() => store.composeList()); return; }
    const listMove = event.target.closest('[data-list-move]');
    if (listMove) { const [type, id, dir] = listMove.dataset.listMove.split('|'); doStore(() => store.moveOnList(type, id, dir === 'su' ? 'su' : 'giu')); return; }
    const lawAct = event.target.closest('[data-lawcycle-act]');
    if (lawAct) { const [id, action] = lawAct.dataset.lawcycleAct.split('|'); doStore(() => store.lawCycleAct(id, action)); return; }
    const lifeToggle = event.target.closest('[data-life-toggle]');
    if (lifeToggle) { doStore(() => store.personalToggle(lifeToggle.dataset.lifeToggle === 'on')); return; }
    const lifeAct = event.target.closest('[data-life-act]');
    if (lifeAct) { doStore(() => store.personalAct(lifeAct.dataset.lifeAct)); return; }
    const lifeDecide = event.target.closest('[data-life-decide]');
    if (lifeDecide) { doStore(() => store.personalDecide(lifeDecide.dataset.lifeDecide)); return; }
    const civicAct = event.target.closest('[data-civic-act]');
    if (civicAct) {
      try { store.civicAct(civicAct.dataset.civicAct); playSound('confirm'); }
      catch (error) { playSound('failure'); store.getState().ui.toast = notices.important(error.message); render(store.getState(), store.getLastSaved()); }
      return;
    }
    const civicDecide = event.target.closest('[data-civic-decide]');
    if (civicDecide) {
      try { store.civicDecide(civicDecide.dataset.civicDecide); playSound('confirm'); }
      catch (error) { playSound('failure'); store.getState().ui.toast = notices.important(error.message); render(store.getState(), store.getLastSaved()); }
      return;
    }
    const regimeDecide = event.target.closest('[data-regime-decide]');
    if (regimeDecide) {
      try { store.regimeDecide(regimeDecide.dataset.regimeDecide); playSound('confirm'); }
      catch (error) { playSound('failure'); store.getState().ui.toast = notices.important(error.message); render(store.getState(), store.getLastSaved()); }
      return;
    }
    const regimePush = event.target.closest('[data-regime-push]');
    if (regimePush) {
      try { store.regimePush(regimePush.dataset.regimePush); playSound('confirm'); }
      catch (error) { playSound('failure'); store.getState().ui.toast = notices.important(error.message); render(store.getState(), store.getLastSaved()); }
      return;
    }
    // from a classic career to a special mode (core/regime-rise.js): the project, its moves, the crisis
    const riseButton = event.target.closest('[data-rise-start],[data-rise-act],[data-rise-abandon]');
    if (riseButton) {
      const run = async () => {
        if (!enginesReady()) await loadEngines();
        if (riseButton.dataset.riseStart) {
          if (riseButton.dataset.riseStart === 'crisi' && riseButton.dataset.confirmed !== 'yes') { riseButton.dataset.confirmed = 'yes'; riseButton.textContent = 'Confermi? La crisi non si richiude'; return; }
          store.riseStart(riseButton.dataset.riseStart);
        } else if (riseButton.dataset.riseAct) store.riseAct(riseButton.dataset.riseAct);
        else store.riseAbandon();
        playSound('confirm');
      };
      run().catch(error => { playSound('failure'); store.getState().ui.toast = notices.important(error.message); render(store.getState(), store.getLastSaved()); });
      return;
    }
    const regimeAct = event.target.closest('[data-regime-act]');
    if (regimeAct) {
      try { store.regimeAct(regimeAct.dataset.regimeAct); playSound('confirm'); }
      catch (error) { playSound('failure'); store.getState().ui.toast = notices.important(error.message); render(store.getState(), store.getLastSaved()); }
      return;
    }
    if (event.target.closest('[data-regime-scene]')) {
      const current = store.getState(), scene = current.regime?.lastScene;
      if (scene) director.openWith(builders => builders.sequenceForRegimeScene(scene, { head: current.regime.head?.name, heir: current.regime.heir?.name, leader: current.regime.coup?.leader }), { studio: false });
      return;
    }
    const radicalPromote = event.target.closest('[data-radical-promote]');
    if (radicalPromote) {
      try { store.radicalPromote(radicalPromote.closest('[data-revolution-page]')?.querySelector('[name="rev-path"]:checked')?.value ?? null); playSound('confirm'); }
      catch (error) { playSound('failure'); store.getState().ui.toast = notices.important(error.message); render(store.getState(), store.getLastSaved()); }
      return;
    }
    const movementFound = event.target.closest('[data-movement-found]');
    const movementAct = event.target.closest('[data-movement-act]');
    const movementDecide = event.target.closest('[data-movement-decide]');
    if (movementFound || movementAct || movementDecide) {
      const pressed = movementFound ?? movementAct ?? movementDecide;
      if (pressed.disabled || pressed.dataset.busy === '1') return;   // no double click, no double foundation
      pressed.dataset.busy = '1'; pressed.disabled = true; pressed.setAttribute('aria-busy', 'true');   // immediate feedback; the redraw replaces the button
      try {
        const scroll = window.scrollY;
        if (movementFound) store.radicalFound({ manifesto: root.querySelector('input[name="mv-manifesto"]:checked')?.value, name: root.querySelector('[data-movement-name]')?.value ?? '' });
        else if (movementAct) store.radicalMovementAct(movementAct.dataset.movementAct);
        else store.radicalMovementDecide(movementDecide.dataset.movementDecide);
        playSound('confirm'); window.scrollTo?.(0, scroll);
      } catch (error) { playSound('failure'); pressed.dataset.busy = ''; store.getState().ui.toast = notices.important(error.message); render(store.getState(), store.getLastSaved()); }
      return;
    }
    const radicalControl = event.target.closest('[data-radical-answer]');
    if (radicalControl) {
      try { store.radicalAction(radicalControl.dataset.radicalAnswer); playSound('confirm'); }
      catch (error) { playSound('failure'); store.getState().ui.toast = notices.important(error.message); render(store.getState(), store.getLastSaved()); }
      return;
    }
    const cabinetControl = event.target.closest('[data-cabinet-kind]');
    if (cabinetControl) {
      try { const agenda = cabinetControl.dataset.cabinetKind === 'convoca' ? root.querySelector('[data-cabinet-agenda]')?.value : null; store.cabinetAction(cabinetControl.dataset.cabinetKind, agenda ?? cabinetControl.dataset.cabinetId, cabinetControl.dataset.cabinetChoice); playSound('confirm'); }
      catch (error) { playSound('failure'); store.getState().ui.toast = notices.important(error.message); render(store.getState(), store.getLastSaved()); }
      return;
    }
    const ministryControl = event.target.closest('[data-ministry-kind]');
    if (ministryControl) {
      const kind = ministryControl.dataset.ministryKind, d = ministryControl.dataset;
      const args = { area: d.minArea, proposalId: d.minProposal, assignmentId: d.minAssignment, crisisId: d.minCrisis, ministerId: ministryControl.closest('[data-ministry-proposal]')?.querySelector('[data-min-colleague]')?.value };
      try {
        const run = () => { store.ministryAction(kind, args); playSound('confirm'); };
        if (kind === 'ritira') confirmThen({ kicker: 'MINISTERO', title: 'Ritirare la proposta?', body: 'Il lavoro dello staff va perso e il tuo peso nel governo cala un poco.', confirmLabel: 'Ritira' }, () => { store.ministryAction(kind, args); }); else run();
      } catch (error) { playSound('failure'); store.getState().ui.toast = notices.important(error.message); render(store.getState(), store.getLastSaved()); }
      return;
    }
    const requestControl = event.target.closest('[data-req-act]');
    if (requestControl) {
      const requestId = requestControl.dataset.reqAct, action = requestControl.dataset.reqAction;
      try {
        if (action === 'iniziativa') {
          // the drive of signatures opens from the form of the page: the request is closed when the drive is really opened
          const form = root.querySelector('[data-ini-form]');
          const area = requestControl.dataset.reqArea;
          if (form) { form.dataset.iniRequest = requestId; if (form.area) form.area.value = area; if (form.title && !form.title.value) form.title.value = `Per ${root.querySelector(`[data-request-card="${requestId}"] .ini-head small`)?.textContent?.split(' · ')[0] ?? 'questo tema'}`; form.scrollIntoView({ block: 'center' }); form.title?.focus(); }
        } else { store.actOnRequest(requestId, action); playSound('confirm'); }
      } catch (error) { playSound('failure'); store.getState().ui.toast = notices.important(error.message); render(store.getState(), store.getLastSaved()); }
      return;
    }
    const initiativeControl = event.target.closest('[data-ini-organize],[data-ini-deposit],[data-ini-withdraw]');
    if (initiativeControl) {
      try {
        if (initiativeControl.matches('[data-ini-organize]')) { store.organizeInitiative(initiativeControl.dataset.iniOrganize, initiativeControl.dataset.iniAction, Number(initiativeControl.dataset.iniAmount) || 1); playSound('confirm'); }
        else if (initiativeControl.matches('[data-ini-deposit]')) confirmThen({ kicker: 'INIZIATIVA', title: 'Depositare le firme?', body: 'Dopo il deposito la raccolta si chiude e le firme vengono verificate: non tutte saranno valide. Se le valide sono meno di quelle richieste il deposito è respinto.', confirmLabel: 'Deposita' }, () => { store.depositInitiative(initiativeControl.dataset.iniDeposit); });
        else confirmThen({ kicker: 'INIZIATIVA', title: 'Ritirare la raccolta?', body: 'La raccolta si chiude senza esito e costa un po’ di reputazione: i cittadini che hanno firmato lo sapranno.', confirmLabel: 'Ritira' }, () => { store.withdrawInitiative(initiativeControl.dataset.iniWithdraw); });
      } catch (error) { playSound('failure'); store.getState().ui.toast = notices.important(error.message); render(store.getState(), store.getLastSaved()); }
      return;
    }
    const referendumControl = event.target.closest('[data-ref-side],[data-ref-act],[data-ref-request],[data-ref-collect]');
    if (referendumControl) {
      try {
        if (referendumControl.matches('[data-ref-side]')) confirmThen({ kicker: 'REFERENDUM', title: `Schierarti per il ${referendumControl.dataset.refChoice === 'si' ? 'SÌ' : 'NO'}?`, body: 'Dopo l’inizio della campagna non puoi cambiare parte: i cittadini e gli alleati se ne accorgerebbero. Se la tua parte vince guadagni reputazione, se perde la paghi.', confirmLabel: 'Mi schiero' }, () => { store.supportReferendum(referendumControl.dataset.refSide, referendumControl.dataset.refChoice); });
        else if (referendumControl.matches('[data-ref-act]')) { store.referendumAction(referendumControl.dataset.refAct, referendumControl.dataset.refAction); playSound('confirm'); }
        else if (referendumControl.matches('[data-ref-collect]')) { store.startConstitutionalCollection(referendumControl.dataset.refCollect); playSound('confirm'); }
        else { store.requestConstitutionalReferendum(referendumControl.dataset.refRequest, referendumControl.dataset.refRoute); playSound('confirm'); }
      } catch (error) { playSound('failure'); store.getState().ui.toast = notices.important(error.message); render(store.getState(), store.getLastSaved()); }
      return;
    }
    const challengeControl = event.target.closest('[data-challenge-start],[data-challenge-abandon]');
    if (challengeControl) {
      try {
        if (challengeControl.matches('[data-challenge-start]')) { store.startChallenge(challengeControl.dataset.challengeStart); playSound('confirm'); }
        else confirmThen({ kicker: 'SFIDA', title: 'Abbandonare la sfida?', body: 'La sfida si chiude senza premio e costa un po’ di reputazione: era un impegno preso.', confirmLabel: 'Abbandona' }, () => { store.abandonChallenge(); });
      } catch (error) { playSound('failure'); store.getState().ui.toast = notices.important(error.message); render(store.getState(), store.getLastSaved()); }
      return;
    }
    const proposalBillControl = event.target.closest("[data-proposal-bill]");
    if (proposalBillControl) { try { store.proposalToBill(proposalBillControl.dataset.proposalBill); playSound('confirm'); } catch (error) { playSound('failure'); store.getState().ui.toast = notices.important(error.message); render(store.getState(), store.getLastSaved()); } return; }
    const promiseControl = event.target.closest('[data-promise-adopt],[data-promise-announce],[data-promise-withdraw]');
    if (promiseControl) {
      try {
        if (promiseControl.matches('[data-promise-adopt]')) store.makePromise({ area: promiseControl.dataset.promiseAdopt, scope: 'partito', instrument: 'investimento', ambition: 'media' });
        else if (promiseControl.matches('[data-promise-announce]')) store.announcePromise(promiseControl.dataset.promiseAnnounce);
        else {
          // the price of going back on one's word is said before, with the figures the engine will apply
          const id = promiseControl.dataset.promiseWithdraw, price = store.promiseWithdrawalPrice(id);
          askConfirm({ kicker: 'PROMESSA', title: 'Ritirare questa promessa?', body: 'Ritirarla in pubblico pesa meno che essere scoperti, ma conta come non mantenuta e non si può riprendere.', details: price.map(([label, value]) => `${label}: ${value}`), confirmLabel: 'Ritira la promessa', tone: 'danger' }).then(answer => { if (!answer.ok) return; try { store.withdrawPromise(id); playSound('confirm'); } catch (error) { playSound('failure'); store.getState().ui.toast = notices.important(error.message); render(store.getState(), store.getLastSaved()); } });
          return;
        }
        playSound('confirm');
      } catch (error) { playSound('failure'); store.getState().ui.toast = notices.important(error.message); render(store.getState(), store.getLastSaved()); }
      return;
    }
    // An open vote (the player's own ballot is needed): the sitting, followed live or simulated. The same count either way; loaded when a vote is open.
    const floorControl = event.target.closest('[data-floor-open]');
    if (floorControl) {
      try {
        const voteId = floorControl.dataset.floorOpen;
        const vote = store.openVotes().find(item => item.id === voteId);
        if (!vote) throw new Error('Questa votazione non è più aperta.');
        const mode = floorControl.dataset.floorMode === 'diretta' && !vote.deferred ? 'diretta' : 'simulata';
        store.setFloorMode(voteId, mode);
        const [floor, aulaModule] = await Promise.all([import('./floor-view.js?v=20261228-2'), import('./aula-view.js?v=20261228-2')]);
        // Before the floor overlay opens, never after: it cannot be tracked by adBlocked() until openFloor() below has actually set it current.
        await adMob.hideBanner?.();
        const motion = document.documentElement.dataset.sceneMotion ?? settings.sceneMotion;
        // The Aula of the vote just counted: the Chambers through the hemicycle, a council through the totals of its groups.
        const aulaOf = () => {
          const state = store.getState();
          if (vote.scope === 'nazionale') return aulaModule.parliamentAula(state, { voteId: vote.voteId, chamber: vote.assembly, politicians: realDatabase.politicians ?? [], db: realDatabase });
          const inst = (state.local?.institutions ?? []).find(item => item.id === vote.instId);
          const act = [...(inst?.acts ?? []), ...(inst?.archive ?? [])].find(item => item.id === vote.actId);
          return inst && act ? aulaModule.localAula(inst, act, { colorOf: group => ({ maggioranza: '#3f7fb5', opposizione: '#b5653f' })[group.side] ?? '#7d8b84' }) : null;
        };
        floor.openFloor(vote, {
          mode, motion,
          cast: choice => { const out = store.castOpenVote(voteId, choice, { mode }); playSound('confirm'); return out; },
          aulaOf: () => { const aula = vote.voteId ? aulaOf() : null; if (!aula && vote.voteId) store.markAulaSeen(vote.voteId); return aula; },
          play: aula => aulaModule.openAula(aula, { motion, place: vote.place, onProgress: (shown, total) => store.setAulaProgress(vote.voteId, shown, total) }),
          review: aula => aulaModule.openAula(aula, { motion: 'off', review: true, place: vote.place })
        });
        playSound('confirm');
      } catch (error) { playSound('failure'); store.getState().ui.toast = notices.important(error.message); render(store.getState(), store.getLastSaved()); }
      return;
    }
    // The Aula: a vote the game already decided, replayed seat by seat. Read only; loaded when someone enters it.
    const dismissAula = event.target.closest('[data-aula-dismiss]');
    if (dismissAula) { store.markAulaSeen(dismissAula.dataset.aulaDismiss); return; }
    const aulaControl = event.target.closest('[data-aula-open],[data-aula-local]');
    if (aulaControl) {
      try {
        const module = await import('./aula-view.js?v=20261228-2');
        // Same as the floor overlay above: hidden before openAula() opens it, since isAulaOpen() cannot see it yet.
        await adMob.hideBanner?.();
        let aula = null;
        if (aulaControl.dataset.aulaOpen) aula = module.parliamentAula(store.getState(), { voteId: aulaControl.dataset.aulaOpen, chamber: aulaControl.dataset.aulaChamber, politicians: realDatabase.politicians ?? [], db: realDatabase });
        else {
          const [instId, actId] = aulaControl.dataset.aulaLocal.split('|');
          const inst = (store.getState().local?.institutions ?? []).find(item => item.id === instId);
          const act = [...(inst?.acts ?? []), ...(inst?.archive ?? [])].find(item => item.id === actId);
          if (inst && act) aula = module.localAula(inst, act, { colorOf: group => ({ maggioranza: '#3f7fb5', opposizione: '#b5653f' })[group.side] ?? '#7d8b84' });
        }
        if (!aula) throw new Error('Questa votazione non ha i dati dei gruppi per entrare in aula.');
        // Live only while the vote is the one Home offers (decided, held in the last two weeks, not followed yet): it plays seat by seat, resumes where it was left and is marked seen at the end.
        // Any other (one already followed, an older one, the history of the votes) opens on the official result, clearly marked as concluded: no animation, nothing saved, nothing applied.
        const voteKey = aulaControl.dataset.aulaOpen ? aulaControl.dataset.aulaOpen : `local:${aulaControl.dataset.aulaLocal}`;
        const { liveVoteOffer } = await import('./game-mode.js?v=20261228-2');
        const live = liveVoteOffer(store.getState())?.id === voteKey;
        const left = store.getState().game?.flags?.aulaProgress;
        const start = live && left?.voteId === voteKey ? left.shown : 0;
        module.openAula(aula, { motion: live ? (document.documentElement.dataset.sceneMotion ?? settings.sceneMotion) : 'off', review: !live, start, onProgress: live ? (shown, total) => store.setAulaProgress(voteKey, shown, total) : null });
        playSound('confirm');
      } catch (error) { playSound('failure'); store.getState().ui.toast = notices.important(error.message); render(store.getState(), store.getLastSaved()); }
      return;
    }
    const proposalControl = event.target.closest('[data-proposal-move],[data-proposal-state],[data-proposal-delete]');
    if (proposalControl) {
      try {
        if (proposalControl.matches('[data-proposal-move]')) store.moveProposal(proposalControl.dataset.proposalMove, Number(proposalControl.dataset.dir));
        else if (proposalControl.matches('[data-proposal-state]')) store.setProposalState(proposalControl.dataset.proposalState, proposalControl.dataset.state);
        else if (proposalControl.dataset.armed !== '1') { proposalControl.dataset.armed = '1'; proposalControl.textContent = 'Conferma l’eliminazione'; proposalControl.classList.add('is-armed'); setTimeout(() => { if (proposalControl.isConnected) { proposalControl.dataset.armed = ''; proposalControl.textContent = 'Elimina'; proposalControl.classList.remove('is-armed'); } }, 4000); return; }
        else store.deleteProposal(proposalControl.dataset.proposalDelete);
        playSound('confirm');
      } catch (error) { playSound('failure'); store.getState().ui.toast = notices.important(error.message); render(store.getState(), store.getLastSaved()); }
      return;
    }
    const nightControl = event.target.closest('[data-night-next],[data-night-conclude],[data-night-say],[data-night-tab],[data-night-area]');
    if (nightControl) {
      try {
        if (nightControl.matches('[data-night-next]')) { store.advanceElectionNight(); playSound('confirm'); root.querySelector?.('.night-body')?.scrollTo?.({ top: 0 }); window.scrollTo?.({ top: 0 }); }
        else if (nightControl.matches('[data-night-conclude]')) { nightTab = 'diretta'; nightArea = null; store.concludeElectionNight(); playSound('confirm'); }
        else if (nightControl.matches('[data-night-say]')) { store.answerElectionNight(nightControl.dataset.nightSay, nightControl.dataset.nightSayChoice); playSound('confirm'); }
        else if (nightControl.matches('[data-night-tab]')) { nightTab = nightControl.dataset.nightTabValue; render(store.getState(), store.getLastSaved()); }
        else if (nightControl.matches('[data-night-area]')) { nightArea = nightControl.dataset.nightArea === nightArea ? null : nightControl.dataset.nightArea; render(store.getState(), store.getLastSaved()); }
      } catch (error) { playSound('failure'); store.getState().ui.toast = notices.important(error.message); render(store.getState(), store.getLastSaved()); }
      return;
    }
    const directiveControl = event.target.closest('[data-group-directive]');
    if (directiveControl) {
      try { store.giveGroupDirective(directiveControl.dataset.directiveKind, directiveControl.dataset.directiveTarget, directiveControl.dataset.groupDirective); playSound('confirm'); }
      catch (error) { playSound('failure'); store.getState().ui.toast = notices.important(error.message); render(store.getState(),store.getLastSaved()); }
      return;
    }
    const confidenceControl = event.target.closest('[data-confidence-vote]');
    if (confidenceControl) {
      try { store.castConfidenceVote(confidenceControl.dataset.confidenceVote, confidenceControl.dataset.governmentId || null); playSound('confirm'); }
      catch (error) { playSound('failure'); store.getState().ui.toast = notices.important(error.message); render(store.getState(),store.getLastSaved()); }
      return;
    }
    const mandateControl = event.target.closest('[data-life-decision],[data-protest-answer],[data-life-initiative],[data-protest-later]');
    if (mandateControl) {
      const { instId } = mandateControl.dataset;
      try {
        if ('protestLater' in mandateControl.dataset) { const found = pendingProtest(store.getState()); if (found) store.markLocalProtestSeen(found.inst.id, found.protest.id); }
        else if (mandateControl.dataset.lifeDecision) { store.doLocalDecision(instId, mandateControl.dataset.lifeDecision); playSound('confirm'); }
        else if (mandateControl.dataset.protestAnswer) { store.respondLocalProtest(instId, mandateControl.dataset.protestId, mandateControl.dataset.protestAnswer); playSound('confirm'); }
        else { store.answerLocalInitiative(instId, mandateControl.dataset.initiativeId, mandateControl.dataset.lifeInitiative); playSound('confirm'); }
      } catch (error) { playSound('failure'); store.getState().ui.toast = notices.important(error.message); render(store.getState(), store.getLastSaved()); }
      return;
    }
    const localControl = event.target.closest('[data-local-vote],[data-local-question],[data-local-concede],[data-local-tax],[data-local-withdraw],[data-ep-rapporteur],[data-ep-amend],[data-ep-role],[data-work-action],[data-work-motion]');
    if (localControl) {
      const { instId, actId } = localControl.dataset;
      try {
        if (localControl.dataset.localVote) store.castLocalVote(instId, actId, localControl.dataset.localVote);
        else if (localControl.dataset.localConcede) store.concedeLocal(instId, actId, localControl.dataset.localConcede);
        else if (localControl.dataset.localTax) store.setLocalTaxLevel(instId, localControl.dataset.localTax);
        else if (localControl.dataset.workAction) store.manageLocalWork(instId, localControl.dataset.workId, localControl.dataset.workAction);
        else if (localControl.dataset.workMotion) store.proposeLocalAct(instId, localControl.dataset.workMotion, 'mozione');
        else if ('localWithdraw' in localControl.dataset) store.withdrawLocalAct(instId, actId);
        else if ('epRapporteur' in localControl.dataset) store.bidEuropeanRapporteur(instId, actId);
        else if ('epAmend' in localControl.dataset) store.tableEuropeanAmendment(instId, actId);
        else if ('epRole' in localControl.dataset) store.runForEuropeanRole(instId);
        else store.questionLocalExecutive(instId, localControl.closest?.('[data-local-question-box]')?.querySelector?.('select[name="question-area"]')?.value || null);
        playSound('confirm');
      } catch (error) { playSound('failure'); store.getState().ui.toast = notices.important(error.message); render(store.getState(),store.getLastSaved()); }
      return;
    }
    const billControl = event.target.closest('[data-bill-speak],[data-bill-vote]');
    if (billControl) {
      try {
        if (billControl.dataset.billSpeak) store.speakOnLaw(billControl.dataset.lawId, billControl.dataset.billSpeak);
        else store.castLawVote(billControl.dataset.lawId, billControl.dataset.billVote);
        playSound('confirm');
      } catch (error) { playSound('failure'); store.getState().ui.toast = notices.important(error.message); render(store.getState(),store.getLastSaved()); }
      return;
    }
    const statuteChange = event.target.closest('[data-statute-change]');
    if (statuteChange) {
      const mode = statuteChange.dataset.statuteChange;
      confirmThen({ kicker: 'ORDINAMENTO', title: mode === 'abrogazione' ? 'Proporre l’abrogazione?' : 'Proporre una modifica?', body: 'È una proposta di legge a sé: deve fare il suo iter in commissione e in Aula, e può essere respinta. La legge in vigore resta tale finché non è approvata.', confirmLabel: 'Presenta la proposta' }, () => {
        const body = statuteChange.closest('.statute-body'); const part = body?.querySelector('[data-statute-part]')?.value; const text = body?.querySelector('[data-statute-text]')?.value ?? '';
        try { store.proposeStatuteChange(statuteChange.dataset.statuteId, { mode, text, patch: part === 'intensity' ? { intensity: body.querySelector('[data-statute-intensity]')?.value } : null }); store.getState().ui.toast = mode === 'abrogazione' ? 'Proposta di abrogazione depositata.' : 'Proposta di modifica depositata.'; }
        catch (error) { store.getState().ui.toast = notices.important(error.message); }
        render(store.getState(), store.getLastSaved());
      });
      return;
    }
    const lawAction = event.target.closest('[data-law-action]');
    if (lawAction) {
      try { store.advanceLaw(lawAction.dataset.lawId, lawAction.dataset.lawAction); }
      catch (error) { store.getState().ui.toast = notices.important(error.message); render(store.getState(),store.getLastSaved()); }
      return;
    }
    if (event.target.closest('[data-law-negotiate]')) {
      const button = event.target.closest('[data-law-negotiate]');
      const select = [...root.querySelectorAll('[data-law-group-select]')].find(item => item.dataset.lawId === button.dataset.lawId);
      try { if (!select?.value) throw new Error('Scegli un gruppo per la trattativa.'); store.negotiateLaw(button.dataset.lawId, select.value); }
      catch (error) { store.getState().ui.toast = notices.important(error.message); render(store.getState(),store.getLastSaved()); }
      return;
    }
    const compromise = event.target.closest('[data-law-compromise]');
    if (compromise) {
      try { store.compromiseLaw(compromise.dataset.lawId); }
      catch (error) { store.getState().ui.toast = notices.important(error.message); render(store.getState(),store.getLastSaved()); }
      return;
    }
    const parliamentAction = event.target.closest('[data-parliament-action]')?.dataset.parliamentAction;
    if (parliamentAction) {
      try {
        if (parliamentAction === 'join-group') {
          const group = root.querySelector('input[name="player-parliament-group"]:checked')?.value;
          if (!group) throw new Error('Scegli un gruppo parlamentare.');
          store.joinParliamentaryGroup(group);
        } else if (parliamentAction === 'form-government' || parliamentAction === 'revise-government') {
          const ids = [...root.querySelectorAll('[data-government-group]:checked')].map(item => item.value);
          if (parliamentAction === 'form-government') store.formGovernment(ids);
          else store.reviseGovernmentCoalition(ids);
        } else if (parliamentAction === 'government-support') {
          const group = root.querySelector('[data-government-support-select]')?.value;
          if (!group) throw new Error('Scegli un gruppo esterno da coinvolgere.');
          store.negotiateGovernmentSupport(group);
        } else if (parliamentAction === 'confidence') store.voteGovernmentConfidence();
        else if (parliamentAction === 'crisis') store.triggerGovernmentCrisis();
        else if (parliamentAction === 'support-government') store.supportGovernment();
        else if (parliamentAction === 'withdraw-support') { confirmThen({ kicker: 'GOVERNO', title: 'Ritirare il sostegno al governo?', body: 'Il tuo gruppo esce dalla maggioranza e il governo dovrà verificare la fiducia: può cadere.', confirmLabel: 'Ritira il sostegno', tone: 'danger' }, () => store.withdrawGovernmentSupport()); return; }
        else if (parliamentAction === 'contest-role') store.contestCommitteeRole();
      } catch (error) { store.getState().ui.toast = notices.important(error.message); render(store.getState(),store.getLastSaved()); }
      return;
    }
    // The end of a career (retirement), the Hall of Fame and the legacy.
    const resignButton = event.target.closest('[data-resign]');
    if (resignButton) {
      const post = store.resignationPosts().find(item => item.id === resignButton.dataset.resign);
      if (!post) { render(store.getState(), store.getLastSaved()); return; }
      confirmThen({ kicker: 'DIMISSIONI', title: `Dimetterti: ${post.label}?`, body: post.lines.join(' '), confirmLabel: 'Dimettiti', tone: 'danger' }, () => store.resign(post.id));
      return;
    }
    const retireButton = event.target.closest('[data-retire]');
    if (retireButton) {
      const kind = retireButton.dataset.retire;
      const preview = store.legacyPreview();
      confirmThen({ kicker: 'FINE DELLA CARRIERA', title: kind === 'pensionamento' ? 'Andare in pensione?' : 'Lasciare la politica?', body: 'La carriera si conclude: incarichi e mandati finiscono, la partita si ferma e non si può riprendere. La tua storia entra nella Hall of Fame con la sua eredità politica, che una nuova carriera potrà raccogliere.', details: preview ? [`Eredità oggi: ${preview.score}/100 · ${preview.tier.label}`, ...preview.tags.slice(0, 3)] : [], confirmLabel: kind === 'pensionamento' ? 'Vai in pensione' : 'Lascia la politica', tone: 'danger' }, () => { const entry = store.retireCareer(kind); menu.open = true; menu.view = 'hall'; return entry; });
      return;
    }
    const hallLegacy = event.target.closest('[data-hall-legacy]')?.dataset.hallLegacy;
    if (hallLegacy) { playSound('confirm'); await openNewGame(hallLegacy); return; }
    const hallDelete = event.target.closest('[data-hall-delete]')?.dataset.hallDelete;
    if (hallDelete) { confirmThen({ kicker: 'HALL OF FAME', title: 'Eliminare questa carriera dalla Hall of Fame?', body: 'La carriera conclusa e la sua eredità spariscono dalla Hall of Fame: non si potranno più raccogliere in una nuova carriera. L’operazione non si può annullare.', confirmLabel: 'Elimina', tone: 'danger' }, () => store.removeHallEntry(hallDelete)); return; }
    // A goal of the career declared in public: a commitment with a deadline, confirmed first.
    const ambitionButton = event.target.closest('[data-ambition-declare]');
    if (ambitionButton) {
      const goalId = ambitionButton.dataset.ambitionDeclare;
      confirmThen({ kicker: 'IMPEGNO PUBBLICO', title: 'Dichiarare questo obiettivo?', body: 'Dichiarandolo in pubblico ti impegni: se lo raggiungi entro la scadenza il premio raddoppia e cresce la tua credibilità; se lo manchi paghi in reputazione e popolarità e l’impegno non mantenuto resta nella memoria politica. Costa 2 punti di capitale politico.', confirmLabel: 'Dichiara' }, () => store.declareAmbition(goalId));
      return;
    }
    const presidencyButton = event.target.closest('[data-presidency-action]');
    if (presidencyButton) {
      const action = presidencyButton.dataset.presidencyAction;
      const read = name => (presidencyButton.closest('.qr-move, li') ?? root).querySelector(`[data-presidency-field="${name}"]`)?.value ?? null;
      try {
        if (action === 'declare') store.presidentialCandidacy();
        else if (action === 'withdraw') store.presidentialWithdraw();
        else if (action === 'sponsor') store.presidentialMove('sponsor', { candidateId: presidencyButton.dataset.candidate ?? read('candidate') });
        else if (action === 'veto') store.presidentialMove('veto', { candidateId: presidencyButton.dataset.candidate ?? read('candidate') });
        else if (action === 'deal') store.presidentialMove('deal', { blocId: read('bloc'), candidateId: read('deal-candidate') });
        else if (action === 'line-blank') store.presidentialLine('bianca');
        else if (action === 'vote') store.presidentialVote(read('vote'));
        else if (action === 'activity') store.presidentActivity(presidencyButton.dataset.activity, read('region'));
        else if (action === 'senator') store.presidentLifeSenator(read('senator'));
        else if (action === 'return-law') { const lawId = presidencyButton.dataset.law; confirmThen({ kicker: 'QUIRINALE', title: 'Rinviare la legge alle Camere?', body: 'Gli effetti della legge si fermano, il governo e la maggioranza ne risentono e le Camere la rivotano tra due settimane. Si può fare una volta sola per legge.', confirmLabel: 'Rinvia la legge', tone: 'danger' }, () => store.presidentReturnLaw(lawId)); return; }
        else if (action === 'dissolve') { confirmThen({ kicker: 'QUIRINALE', title: 'Sciogliere le Camere?', body: 'Si torna al voto in anticipo. È una scelta che pesa sul credito del Presidente e che nessuno dimentica.', confirmLabel: 'Sciogli le Camere', tone: 'danger' }, () => store.presidentDissolve()); return; }
        else if (action === 'resign') { confirmThen({ kicker: 'QUIRINALE', title: 'Dimetterti da Presidente?', body: 'Lasci il Colle: il Presidente del Senato ti sostituisce e il Parlamento elegge il successore. Diventi senatore a vita di diritto.', confirmLabel: 'Dimettiti', tone: 'danger' }, () => store.presidentResign()); return; }
      } catch (error) { store.getState().ui.toast = notices.important(error.message); render(store.getState(), store.getLastSaved()); }
      return;
    }
    const logoAction = event.target.closest('[data-admin-logo]');
    if (logoAction) {
      try {
        if (!isAdminVerified()) throw new Error('Sessione del proprietario non verificata.');
        const partyId = logoAction.dataset.adminLogoId;
        if (logoAction.dataset.adminLogo === 'publish') {
          const personal = resolveLogo(partyId);
          if (!personal) throw new Error('Carica prima il logo di questo partito dal menu della Home, «Loghi dei partiti».');
          const blob = await (await fetch(personal)).blob();
          await publishCatalogLogo(partyId, blob);
          admin.message = 'Logo pubblicato: lo vedono tutti i giocatori al prossimo aggiornamento del catalogo.';
        } else { await removeCatalogLogo(partyId); admin.message = 'Logo pubblicato rimosso.'; }
      } catch (error) { admin.message = error.message; }
      render(store.getState(), store.getLastSaved()); return;
    }
    const sharedAction = event.target.closest('[data-admin-shared]')?.dataset.adminShared;
    if (sharedAction) {
      try {
        if (sharedAction === 'publish') { const result = await publishSharedArchive(); admin.message = `Archivio pubblicato: ${result.parties} partiti, ${result.politicians} politici, ${result.logos} loghi.`; }
        else if (sharedAction === 'refresh') { await refreshSharedArchive(); refreshAdminOverrides(); refreshReference?.(); const sync = sharedSyncStatus(); admin.message = sync.ok ? 'Archivio condiviso aggiornato.' : `Archivio condiviso non raggiungibile (${sync.error}): resta la copia salvata${sync.copyUpdatedAt ? ` il ${String(sync.copyUpdatedAt).slice(0, 10)}` : ''}, che potrebbe non essere aggiornata.`; }
        else if (sharedAction === 'logout') { leaveSharedSession(); admin.message = 'Browser scollegato dall’archivio condiviso.'; }
      } catch (error) { admin.message = error.message; }
      render(store.getState(), store.getLastSaved()); return;
    }
    const adminTarget = event.target.closest('[data-admin-tab],[data-admin-stats-refresh],[data-admin-reports-refresh],[data-admin-select-party],[data-admin-select-politician],[data-admin-reset-record],[data-admin-reset-field],[data-admin-unlink],[data-admin-link],[data-admin-remove-role],[data-admin-export],[data-admin-clear],[data-admin-more],[data-admin-new-party],[data-admin-cancel-new],[data-admin-hide],[data-admin-restore],[data-admin-delete]');
    if (adminTarget && !isAdminVerified()) { admin.message = 'Sessione del proprietario non verificata.'; render(store.getState(), store.getLastSaved()); return; }
    if (adminTarget) {
      const data = adminTarget.dataset;
      try {
        if (data.adminTab) { admin.tab = data.adminTab; admin.query = ''; admin.message = ''; admin.listPage = 1; admin.creating = false; render(store.getState(), store.getLastSaved()); if (data.adminTab === 'statistiche' && admin.stats?.status !== 'ready') loadAdminStats(); if (data.adminTab === 'segnalazioni') loadAdminReports(); }
        else if (data.adminReportsRefresh !== undefined) loadAdminReports();
        else if ('adminStatsRefresh' in data) loadAdminStats();
        else if (data.adminSelectParty) { admin.partyId = data.adminSelectParty; admin.creating = false; admin.linkQuery = ''; admin.message = ''; render(store.getState(), store.getLastSaved()); }
        else if ('adminMore' in data) { admin.listPage++; render(store.getState(), store.getLastSaved()); }
        else if ('adminNewParty' in data) { admin.creating = true; admin.partyId = null; admin.message = ''; render(store.getState(), store.getLastSaved()); }
        else if ('adminCancelNew' in data) { admin.creating = false; admin.message = ''; render(store.getState(), store.getLastSaved()); }
        else if (data.adminHide) { confirmThen({ kicker: 'AREA AMMINISTRATIVA', title: 'Nascondere il partito dal gioco?', body: 'Non comparirà più nelle liste del gioco. I dati reali restano intatti e potrai ripristinarlo dall’elenco dei nascosti.', confirmLabel: 'Nascondi' }, () => { setRecordHidden(data.adminHide, true); adminDone('Partito nascosto dal gioco.'); }); return; }
        else if (data.adminDelete) { confirmThen({ kicker: 'AREA AMMINISTRATIVA', title: 'Eliminare il partito aggiunto?', body: 'Il partito aggiunto da te verrà eliminato dal gioco e dall’archivio condiviso (se collegato). Resta ripristinabile dall’elenco dei nascosti.', confirmLabel: 'Elimina partito', tone: 'danger' }, () => { setRecordHidden(data.adminDelete, true, { deleted: true }); adminDone('Partito eliminato: resta ripristinabile.'); }); return; }
        else if (data.adminRestore) { setRecordHidden(data.adminRestore, false); adminDone('Partito ripristinato nel gioco.'); }
        else if (data.adminSelectPolitician) { admin.politicianId = data.adminSelectPolitician; admin.message = ''; render(store.getState(), store.getLastSaved()); }
        else if ('adminResetRecord' in data) { const target = adminSelected(); confirmThen({ kicker: 'AREA AMMINISTRATIVA', title: 'Ripristinare i dati originali?', body: 'Tutte le tue correzioni su questo record verranno rimosse e torneranno i valori del dataset verificato (anche per tutti i giocatori, se l’archivio condiviso è collegato).', confirmLabel: 'Ripristina il record', tone: 'danger' }, () => { resetRecordOverride(target.collection, target.id); adminDone('Dati originali ripristinati.'); }); return; }
        else if (data.adminResetField) { const target = adminSelected(); const field = data.adminResetField; confirmThen({ kicker: 'AREA AMMINISTRATIVA', title: 'Ripristinare questo campo?', body: 'La tua correzione su questo campo verrà rimossa e tornerà il valore del dataset verificato.', confirmLabel: 'Ripristina il campo' }, () => { const original = pristineRecord(target.collection, target.id) ?? {}; setRecordField(target.collection, target.id, field, original[field] ?? null, original); adminDone('Campo ripristinato al valore del dataset.'); }); return; }
        else if (data.adminUnlink) { setRecordField('politicians', data.adminUnlink, 'partyId', null, pristineRecord('politicians', data.adminUnlink) ?? {}); adminDone('Parlamentare scollegato dal partito.'); }
        else if (data.adminLink) { const personId = root.querySelector('[data-admin-link-select]')?.value; if (!personId) throw new Error('Scegli un parlamentare da collegare.'); setRecordField('politicians', personId, 'partyId', data.adminLink, pristineRecord('politicians', personId) ?? {}); admin.linkQuery = ''; adminDone('Parlamentare collegato al partito.'); }
        else if (data.adminRemoveRole) { removeRoleOverride(admin.politicianId, data.adminRemoveRole); adminDone('Incarico rimosso.'); }
        else if ('adminExport' in data) { const url = URL.createObjectURL(new Blob([exportAdminArchive()], { type: 'application/json' })); const link = document.createElement('a'); link.href = url; link.download = `politicando-archivio-amministrativo-${new Date().toISOString().slice(0, 10)}.json`; link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000); admin.message = 'Archivio esportato.'; render(store.getState(), store.getLastSaved()); }
        else if ('adminClear' in data) { confirmThen({ kicker: 'AREA AMMINISTRATIVA', title: 'Cancellare tutte le modifiche amministrative?', body: 'Correzioni, collegamenti, partiti aggiunti e nascosti di questo browser verranno cancellati' + (hasSharedSession() ? ', anche nell’archivio condiviso per tutti i giocatori.' : '.') + ' L’operazione non si può annullare: esporta prima l’archivio se vuoi conservarlo.', confirmLabel: 'Cancella tutto', tone: 'danger' }, () => { clearAdminArchive(); adminDone(hasSharedSession() ? 'Archivio svuotato anche per tutti i giocatori.' : 'Archivio amministrativo svuotato: sono tornati i dati del dataset.'); }); return; }
      } catch (error) { admin.message = error.message; render(store.getState(), store.getLastSaved()); }
      return;
    }
    const scrollTarget = event.target.closest('[data-scroll]')?.dataset.scroll;
    // A link to a mandate opens that mandate (one is shown at a time).
    const scrollIsNav = Boolean(scrollTarget && event.target.closest('[data-scroll]').matches?.('[data-nav]'));
    if (scrollTarget?.startsWith('istituzione-')) {
      // the anchor names an institution by its id (a bare kind, from an old link, opens the latest of that kind)
      const ref = scrollTarget.slice('istituzione-'.length);
      const kind = resolveInstitution(store.getState(), ref)?.id ?? ref;
      if (territory.localInst !== kind) { territory.localInst = kind; territory.localSection = null; territory.localSeat = null; saveViews(); if (store.getState().ui.activePage === 'territori') render(store.getState(), store.getLastSaved()); }
    }
    if (scrollTarget && scrollIsNav && !globalThis.document?.getElementById?.(scrollTarget)) pendingScroll = scrollTarget;
    else if (scrollTarget) {
      const target = document.getElementById(scrollTarget);
      // A folded block of the Home opens when an action points to it (and stays open, as the player left it).
      if (target?.matches?.('details') && !target.open) target.open = true;
      const wrapper = target?.closest?.('details.hqc-fold-band');
      if (wrapper && !wrapper.open) wrapper.open = true;
      target?.scrollIntoView({ behavior: settings.interfaceMotion === 'full' ? 'smooth' : 'auto', block: 'start' });
      return;
    }
    // The dashboards of «Cittadini e territori»: a button sets one field of the page (view, period, group, sort…) and the page is drawn again, keeping the scroll.
    const dashSet = event.target.closest('[data-dash-set]');
    if (dashSet) {
      const [field, ...rest] = dashSet.dataset.dashSet.split('|');
      if (/^dash[A-Za-z]+$/.test(field) && field in territory) { const keep = window.scrollY; territory[field] = rest.join('|'); saveViews(); render(store.getState(), store.getLastSaved()); if (field === 'dashView') root.querySelector('.cd-root')?.scrollIntoView?.({ block: 'start' }); else window.scrollTo?.(0, keep); }
      return;
    }
    const simulationControl = event.target.closest('[data-territory-level],[data-local-seat],[data-local-inst],[data-local-section],[data-territory-measure],[data-territory-region],[data-budget-line],[data-party-priority],[data-membership-fee],[data-membership-apply],[data-real-law-more],[data-real-law-amend],[data-invest],[data-election-fund],[data-reserve],[data-reserve-release]');
    if (simulationControl) {
      const data = simulationControl.dataset;
      try {
        if (data.territoryLevel) { territory.level = data.territoryLevel; territory.localSection = null; territory.localSeat = null; saveViews(); render(store.getState(), store.getLastSaved()); }
        else if (data.localInst) { territory.localInst = data.localInst; territory.localSection = null; territory.localSeat = null; saveViews(); render(store.getState(), store.getLastSaved()); }
        else if (data.localSection) { territory.localSection = data.localSection; saveViews(); render(store.getState(), store.getLastSaved()); }
        else if (data.localSeat) { territory.localSeat = territory.localSeat === data.localSeat ? null : data.localSeat; render(store.getState(), store.getLastSaved()); }
        else if (data.territoryMeasure) { territory.measure = data.territoryMeasure; render(store.getState(), store.getLastSaved()); }
        else if (data.territoryRegion) { territory.region = data.territoryRegion; if (store.getState().ui.activePage !== 'paese') { setHash('paese'); await ensurePageData('paese'); } render(store.getState(), store.getLastSaved()); root.querySelector('.region-detail')?.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' }); }
        else if (data.budgetLine) store.setBudget(data.budgetLine, Number(data.budgetLevel));
        else if (data.partyPriority) store.setPartyPriority(data.partyPriority, Number(data.partyPriorityLevel));
        else if (data.membershipFee) store.setMembershipFee(data.membershipFee);
        else if ('membershipApply' in data) store.setMembershipFee(root.querySelector('[data-membership-custom]')?.value ?? '');
        else if (data.invest) store.invest(data.invest);
        else if (data.electionFund) store.saveForElection(Number(data.electionFund));
        else if (data.reserve) store.saveReserve(Number(data.reserve));
        else if ('reserveRelease' in data) store.takeReserve(store.getState().game.finance.reserve ?? 0);
        else if ('realLawMore' in data) { realLaws.page++; render(store.getState(), store.getLastSaved()); }
        else if (data.realLawAmend) {
          const law = (realDatabase.laws ?? []).find(item => item.id === data.realLawAmend);
          const form = root.querySelector('[data-law-proposal-form]');
          if (!law || !form) throw new Error('Atto non disponibile.');
          const label = law.lawNumber ? `legge n. ${law.lawNumber}/${String(law.lawDate ?? '').slice(0, 4)}` : 'atto in discussione al Senato';
          form.elements.title.value = `Modifiche alla ${label}`.slice(0, 90);
          const realArea = areaOf(realLawArea(law));
          if (realArea) { form.querySelector('[data-policy-fields]').outerHTML = policyFields({ area: realArea.id }); refreshPolicyPreview(form); }
          form.elements.summary.value = `Proposta simulata che interviene su: ${law.officialTitle}`.slice(0, 800);
          form.elements.realReference.value = law.id;
          const note = form.querySelector('[data-law-real-draft]');
          if (note) { note.hidden = false; note.textContent = `Collegata all’atto reale “${law.officialTitle.slice(0, 140)}${law.officialTitle.length > 140 ? '…' : ''}”. L’atto reale non viene modificato.`; }
          form.scrollIntoView?.({ block: 'start', behavior: 'smooth' });
          form.elements.title.focus?.();
        }
      } catch (error) { store.getState().ui.toast = notices.important(error.message); render(store.getState(), store.getLastSaved()); }
      return;
    }
    // The national cycle: the secretary's coalition and the line of the national campaign.
    const nationalCoalition = event.target.closest('[data-national-coalition]')?.dataset.nationalCoalition;
    const nationalLine = event.target.closest('[data-national-line]')?.dataset.nationalLine;
    if (nationalCoalition || nationalLine) {
      try {
        if (nationalLine) store.setNationalCampaignLine(nationalLine);
        else { const result = store.chooseNationalCoalition(nationalCoalition); playSound(result?.accepted === false ? 'failure' : 'confirm'); }
      } catch (error) { store.getState().ui.toast = notices.important(error.message); render(store.getState(), store.getLastSaved()); }
      return;
    }
    // a card of the roster of a race: it only MARKS the choice (the select that «Conferma» reads follows it); nothing is decided, nothing is redrawn and no card changes size
    const candCard = event.target.closest('[data-cand-value]');
    if (candCard && candCard.dataset.candRace) {
      if (candCard.getAttribute('aria-disabled') === 'true') { store.getState().ui.toast = candCard.querySelector('.eh-cand-why')?.textContent || 'Questa persona non è disponibile.'; render(store.getState(), store.getLastSaved()); return; }
      const raceId = candCard.dataset.candRace, box = candCard.closest('[data-race-roster]'), select = [...root.querySelectorAll('[data-race-pick]')].find(item => item.dataset.racePick === raceId);
      if (select) select.value = candCard.dataset.candValue;
      box?.querySelectorAll('[data-cand-value]').forEach(item => { const on = item === candCard; item.classList.toggle('is-on', on); item.setAttribute('aria-pressed', String(on)); const state = item.querySelector('.eh-cand-state'); if (state && !state.classList.contains('is-off')) { state.textContent = on ? 'Scelto' : 'Disponibile'; state.classList.toggle('is-on', on); state.classList.toggle('is-ok', !on); } });
      return;
    }
    const raceAction = event.target.closest('[data-race-action]');
    if (raceAction) {
      const raceId = raceAction.dataset.raceId;
      try {
        if (raceAction.dataset.raceAction === 'confirm') {
          const value = [...root.querySelectorAll('[data-race-pick]')].find(item => item.dataset.racePick === raceId)?.value ?? 'none';
          const [kind, ...rest] = value.split(':');
          store.chooseRaceCandidate(raceId, kind === 'none' ? { kind: 'none' } : { kind, id: rest.join(':') || null }, racePeople());
          playSound('confirm');
        } else if (raceAction.dataset.raceAction === 'stand' || raceAction.dataset.raceAction === 'withdraw') {
          const standing = raceAction.dataset.raceAction === 'stand';
          const lapses = standing ? store.raceLapses(raceId) : [];
          const choose = () => { store.chooseRaceCandidate(raceId, standing ? { kind: 'player' } : { kind: 'none' }, racePeople()); playSound('confirm'); };
          // winning would leave offices: said before the candidacy is confirmed (the office stays until the win is confirmed; a defeat or a withdrawal keeps it)
          if (lapses.length) confirmThen({ kicker: 'CANDIDATURA', title: lapses.length > 1 ? 'Se vinci, lasci queste cariche' : 'Se vinci, lasci questa carica', body: 'Le mantieni finché la vittoria non è confermata; se perdi o ti ritiri restano tue.', details: lapses.map(item => `${item.label}: ${item.rule}`), confirmLabel: 'Mi candido comunque' }, () => choose());
          else choose();
        } else if (raceAction.dataset.raceAction === 'play') {
          store.startCampaign({ electionType: raceAction.dataset.raceLevel, raceId }, realParties(), racePeople());
          playSound('confirm');
        }
      } catch (error) { store.getState().ui.toast = notices.important(error.message); render(store.getState(), store.getLastSaved()); }
      return;
    }
    if (dailyClick(event)) return;
    const noticeClose = event.target.closest('[data-reward-notice-dismiss]');
    if (noticeClose) { const id = noticeClose.closest('[data-reward-notice]')?.dataset.rewardNotice; if (id) rewardsApi?.dismissNotice(id); render(store.getState(), store.getLastSaved()); return; }
    { const follow = event.target.closest('[data-community-follow]'); if (follow) { rewardsApi?.visitCommunity(follow.dataset.communityId || 'instagram'); render(store.getState(), store.getLastSaved()); return; } }   // (the link itself opens the profile; nothing is checked there)
    { const claim = event.target.closest('[data-community-claim]'); if (claim) { rewardsApi?.claimCommunity(claim.dataset.communityId || 'instagram').then(() => render(store.getState(), store.getLastSaved())); return; } }
    if (event.target.closest('[data-funds-ad]')) { rewardsApi?.funds().then(f => f?.watch(event.target.closest('[data-reward-kind]')?.dataset.rewardKind || 'fondi')).then(out => { if (out?.message) store.getState().ui.toast = out.message; render(store.getState(), store.getLastSaved()); }).catch(() => {}); return; }
    if (event.target.closest('[data-reward-video]')) {
      { const block = store.adRewardBlock?.(); if (block) { store.getState().ui.toast = block; render(store.getState(), store.getLastSaved()); return; } }
      // The reward is given only for a video the provider confirms as completed (data/repositories/ads-rewarded.js); with no provider the button is off and this does nothing.
      rewardsApi?.ads.watch('sondaggi').then(result => {
        const text = { completed: 'Video completato: il tuo partito guadagna nei sondaggi', dismissed: 'Video interrotto: nessuna ricompensa', failed: 'Il video non è andato a buon fine: nessuna ricompensa', unavailable: result.reason ?? 'Video non disponibile', duplicate: 'Questo video è già stato conteggiato', busy: '' }[result.status];
        if (text) { store.getState().ui.toast = text; render(store.getState(), store.getLastSaved()); }
      }).catch(() => {});
      return;
    }
    const allyStart = event.target.closest('[data-ally-start]');
    if (allyStart) {
      const kind = allyStart.dataset.allyStart;
      const partner = allyStart.closest('.ally-activity')?.querySelector('[data-ally-partner]')?.value ?? null;
      try { store.startAllyActivity(kind, partner); playSound('confirm'); } catch (error) { playSound('failure'); store.getState().ui.toast = notices.important(error.message); render(store.getState(), store.getLastSaved()); }
      return;
    }
    const worldAlliance = event.target.closest('[data-world-alliance]')?.dataset.worldAlliance;
    const worldBreak = event.target.closest('[data-world-break]')?.dataset.worldBreak;
    const worldInvite = event.target.closest('[data-world-invite]')?.dataset.worldInvite ?? (event.target.closest('[data-world-invite-selected]') ? root.querySelector('[data-invite-select]')?.value : null);
    if (event.target.closest('[data-alliance-report-dismiss]')) { store.dismissAllianceReport(); return; }
    if (worldBreak && !worldAlliance && !worldInvite) {
      // Leaving an accord is told first: what it does to the relations and the polls, who stays and who leads, and what the lists already filed keep.
      const preview = store.allianceExitPreview(worldBreak);
      if (!preview) { store.getState().ui.toast = 'Alleanza non disponibile.'; render(store.getState(), store.getLastSaved()); return; }
      confirmThen({ kicker: 'ALLEANZE', title: preview.kind === 'coalizione' ? 'Uscire dalla coalizione?' : 'Rompere l’intesa?', body: `Stai per lasciare «${preview.label}». Una decisione del segretario: si può fare anche a liste depositate, ma ha delle conseguenze.`, details: preview.lines, confirmLabel: preview.kind === 'coalizione' ? 'Esci dall’accordo' : 'Rompi l’intesa' }, () => { store.breakAlliance(worldBreak); playSound('confirm'); });
      return;
    }
    // a compromise on one theme of the programme, and the registration of the alliance as a coalition for ONE election (alliance-rules.js)
    const worldCompromise = event.target.closest('[data-world-compromise]')?.dataset.worldCompromise;
    const termButton = event.target.closest('[data-world-term]');
    if (termButton) {
      const form = termButton.closest('[data-term-form]');
      const kind = termButton.dataset.worldTerm;
      const proposal = { kind, partyId: form?.querySelector('[data-term-party]')?.value ?? null, extra: Number(form?.querySelector('[data-term-extra]')?.value) || undefined, office: form?.querySelector('[data-term-office]')?.value ?? undefined, theme: termButton.dataset.termTheme ?? undefined };
      try { store.proposeAllianceTerm(proposal, termButton.dataset.termElection); playSound('confirm'); }
      catch (error) { playSound('failure'); store.getState().ui.toast = notices.important(error.message); render(store.getState(), store.getLastSaved()); }
      return;
    }
    const worldRegister = event.target.closest('[data-world-register]')?.dataset.worldRegister;
    // the answer to a counter-proposal of a partner (accept or refuse): no further cost
    const counterAnswer = event.target.closest('[data-counter-answer]')?.dataset.counterAnswer;
    if (counterAnswer) {
      const [negotiationId, answer, by] = counterAnswer.split('|');
      try { store.answerAllianceCounter(negotiationId, answer === 'si', by || null); playSound('confirm'); }
      catch (error) { playSound('failure'); store.getState().ui.toast = notices.important(error.message); render(store.getState(), store.getLastSaved()); }
      return;
    }
    const worldWithdraw = event.target.closest('[data-world-withdraw]')?.dataset.worldWithdraw;
    if (worldWithdraw) {
      // only the coalition of this election is withdrawn (before the lists are filed)
      confirmThen({ kicker: 'COALIZIONE', title: 'Ritirare la coalizione per questa elezione?', body: 'Si ritira solo la registrazione per questa elezione: l’alleanza politica e le coalizioni delle altre elezioni restano. Puoi registrarne un’altra fino al deposito delle liste.', confirmLabel: 'Ritira', cancelLabel: 'Annulla' }, () => {
        try { store.withdrawCoalition(worldWithdraw); playSound('confirm'); } catch (error) { store.getState().ui.toast = notices.important(error.message); }
        render(store.getState(), store.getLastSaved());
      });
      return;
    }
    if (worldCompromise || worldRegister) {
      // the partners of this coalition are the ones ticked for this election (none ticked: the members of the alliance)
      const picked = worldRegister ? [...root.querySelectorAll(`[data-coalition-pick="${CSS.escape(worldRegister)}"]`)].filter(box => box.checked).map(box => box.value) : [];
      try { if (worldCompromise) { const [forceId, themeId] = worldCompromise.split('|'); store.negotiateCompromise(forceId, themeId); } else store.registerCoalition(worldRegister, picked.length ? picked : null); playSound('confirm'); }
      catch (error) { store.getState().ui.toast = notices.important(error.message); render(store.getState(), store.getLastSaved()); }
      return;
    }
    if (worldAlliance || worldInvite) {
      try { if (worldInvite) store.inviteToAlliance(worldInvite, { mode: event.target.closest('[data-invite-mode]')?.dataset.inviteMode === 'merge' ? 'merge' : 'individual' }); else store.proposeAlliance(worldAlliance); }
      catch (error) { store.getState().ui.toast = notices.important(error.message); render(store.getState(),store.getLastSaved()); }
      return;
    }
    const activityButton = event.target.closest('[data-game-activity]');
    const gameActivity = activityButton?.dataset.gameActivity;
    const agendaChoice = event.target.closest('[data-agenda-choice]');
    const fastForward = event.target.closest('[data-game-fastforward]')?.dataset.gameFastforward;
    const partyAction = event.target.closest('[data-party-action]')?.dataset.partyAction;
    const partyCurrent = event.target.closest('[data-party-current]')?.dataset.partyCurrent;
    if (gameActivity || agendaChoice || fastForward || partyAction || partyCurrent) {
      try {
        if (gameActivity && activityButton.matches('[data-quick-scene]')) { if (activityButton.closest('.hq-activity')?.querySelector('[data-scene-activity]')) { startActivityScene(gameActivity, true); return; } if (gameActivity === 'comizio-piazza') store.startRallyScene({ quick: true }); else store.startTalkShowScene({ source: 'attivita', quick: true, showId: root.querySelector('[data-activity-target="talk"]')?.value ?? null }); playSound('confirm'); }
        else if (gameActivity) { const result = store.performWeeklyActivity(gameActivity, activityButton.dataset.activityTargetValue ?? root.querySelector(`[data-activity-target="${gameActivity}"]`)?.value ?? null); playSound(result.report.tone === 'bad' ? 'failure' : 'confirm'); }
        else if (agendaChoice) { const result = store.resolveAgendaItem(agendaChoice.dataset.agendaItem, agendaChoice.dataset.agendaChoice); playSound(result.report.tone === 'bad' ? 'failure' : 'confirm'); }
        else if (fastForward) {
          // Far-reaching: many weeks in one action, so it is confirmed first.
          const info = event.target.closest('[data-game-fastforward]').dataset;
          const count = Number(info.fastforwardWeeks) || 0;
          const opens = info.fastforwardDate ? new Intl.DateTimeFormat('it-IT', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(`${info.fastforwardDate}T12:00:00`)) : '';
          confirmThen({ kicker: 'AVANZAMENTO', title: 'Avanzare fino alle candidature?', body: `Il tempo scorrerà${count > 1 ? ` per circa ${count} settimane` : ''} fino all’apertura delle candidature${info.fastforwardLabel ? ` (${info.fastforwardLabel}${opens ? `, dal ${opens}` : ''})` : ''}.`, details: ['Attività, eventi e scadenze andranno avanti senza di te: le decisioni in agenda si chiuderanno con la scelta predefinita.', 'Il salto non si può annullare: se vuoi un punto a cui tornare, salva prima in uno slot dal menu.'], confirmLabel: 'Avanza fino alle candidature' }, () => MATCH ? matchAdvance('fastForwardToElection', [fastForward]) : store.fastForwardToElection(fastForward));
          return;
        }
        else if (partyCurrent) store.alignPartyCurrent(partyCurrent);
        else if (partyAction === 'contest') store.contestPartyRank();
        else if (partyAction === 'leave' || partyAction === 'change') {
          const preview = store.leavePartyPreview();
          const change = partyAction === 'change';
          confirmThen({ kicker: 'PARTITO', title: change ? `Lasciare ${preview?.label ?? 'il partito'} per cambiarlo?` : `Lasciare ${preview?.label ?? 'il partito'}?`, body: change ? 'Prima esci dal partito attuale e diventi indipendente; poi scegli il nuovo partito e chiedi l’adesione (1 giorno).' : 'Diventerai indipendente. Puoi aderire a un altro partito in seguito.', details: preview?.lines ?? [], confirmLabel: change ? 'Lascia e scegli un altro' : 'Lascia il partito', tone: 'danger' }, () => { store.leaveParty(); views.tabs.partito = { value: 'panoramica', context: sectionContext('partito', store.getState()) }; saveViews(); });
          return;
        }
        else if (partyAction === 'join') store.joinParty(root.querySelector('[data-party-join]')?.value, realParties());
      } catch (error) { store.getState().ui.toast = notices.important(error.message); render(store.getState(),store.getLastSaved()); }
      return;
    }
    const partyOpen = event.target.closest('[data-party-profile]')?.dataset.partyProfile;
    if (partyOpen) {
      catalog.selectedPartyId = partyOpen; catalog.profileLoading = true; render(store.getState(),store.getLastSaved());
      try { await loadRealCollections(['politicalFigures','partyLeaderships','politicians',...PARTY_LINK_COLLECTIONS]); }
      catch (error) { catalog.errors.partyProfile = error.message || 'Dettagli non disponibili.'; }
      catalog.profileLoading = false; render(store.getState(),store.getLastSaved()); return;
    }
    if (event.target.matches('[data-profile-close]') || event.target.matches('[data-profile-backdrop]') || event.target.matches('[data-party-backdrop]')) {
      catalog.selectedPoliticianId = null; catalog.selectedPartyId = null; render(store.getState(),store.getLastSaved()); return;
    }
    // The accordions of the wizard (second-rank choices) open and shut from the draft, so that a new draw keeps them as left.
    const wizardToggle = event.target.closest('[data-wizard-toggle]')?.dataset.wizardToggle;
    if (wizard && wizardToggle) {
      event.preventDefault();
      const open = Boolean(event.target.closest('details')?.open);
      syncWizardDraft();
      wizard.open = { ...(wizard.open ?? {}), [wizardToggle]: !open };
      render(store.getState(), store.getLastSaved()); return;
    }
    // the choice that comes before the six steps: how the career is played (saved with the career, never changed afterwards)
    const modeChoice = event.target.closest('[data-wizard-mode]')?.dataset.wizardMode;
    const familyChoice = event.target.closest('[data-wizard-family]');
    // a choice on the screen never moves it: the scroll of the wizard (and of the page) is the same after the redraw; the dossier is reached from the footer («Leggi la scheda»)
    const keepWizardScroll = () => { const body = root.querySelector?.('.wizard-body'); const top = body?.scrollTop ?? 0, y = globalThis.scrollY ?? 0; render(store.getState(), store.getLastSaved()); const after = root.querySelector?.('.wizard-body'); if (after) after.scrollTop = top; if ((globalThis.scrollY ?? 0) !== y) globalThis.scrollTo?.(0, y); };
    if (wizard && familyChoice) { const value = familyChoice.dataset.wizardFamily; wizard.family = value === 'classica' || value === 'alternativa' ? value : null; keepWizardScroll(); return; }
    if (wizard && modeChoice) { wizard.pick = modeChoice; wizard.family = careerFieldsOf(modeChoice).modeFamily; keepWizardScroll(); return; }
    if (wizard && event.target.closest('[data-wizard-dossier]')) { root.querySelector('[data-dossier]')?.scrollIntoView?.({ behavior: settings.interfaceMotion === 'full' ? 'smooth' : 'auto', block: 'start' }); return; }
    const roleChoice = event.target.closest('[data-wizard-role]')?.dataset.wizardRole;
    if (wizard && roleChoice) { syncWizardDraft(); wizard.regimeRole = roleChoice; keepWizardScroll(); return; }
    if (wizard && event.target.closest('[data-wizard-mode-shop]')) { shop.open('modalita'); return; }
    if (wizard && event.target.closest('[data-wizard-begin]') && wizard.pick) { const fields = careerFieldsOf(wizard.pick); if (!canStartMode(fields.scenario).ok) { shop.open('modalita'); return; } wizard.gameMode = fields.gameMode; wizard.modeFamily = fields.modeFamily; wizard.scenario = fields.scenario; wizard.regimeRole = fields.scenario ? (rolesOfScenario(fields.scenario).some(item => item.id === wizard.regimeRole) ? wizard.regimeRole : defaultRegimeRole(fields.scenario)) : null; wizard.family = fields.modeFamily; wizard.step = 1; render(store.getState(), store.getLastSaved()); return; }
    const wizardAction = event.target.closest('[data-wizard-action]')?.dataset.wizardAction;
    const goto = Number(event.target.closest('[data-wizard-goto]')?.dataset.wizardGoto || 0);
    if (wizard && (wizardAction || goto)) {
      syncWizardDraft(); wizard.errors = [];
      if (wizardAction === 'cancel') cancelWizard();
      else if (wizardAction === 'export-current') { wizard.errors = wizard.lastErrors ?? []; if (store.hasCareer()) { download(store.exportSave(), `politicando-partita-${new Date().toISOString().slice(0, 10)}.json`); wizard.exported = true; } }
      else if (wizardAction === 'back') wizard.step = Math.max(1,wizard.step-1);
      else if (wizardAction === 'next') { if (!failStep()) wizard.step = Math.min(wizardStepsOf(wizard).length,wizard.step+1); }
      else if (goto >= 1 && goto < wizardStepsOf(wizard).length) wizard.step = goto;
      else if (wizardAction === 'finish') {
        const failing = Array.from({ length: wizardStepsOf(wizard).length }, (_, index) => index + 1).map(step => [step, wizardStepErrors(step)]).find(([, errors]) => errors.length);
        if (failing) { wizard.step = failing[0]; wizard.errors = failing[1]; }
        else if (store.hasCareer() && !wizard.confirmedReplace && !wizard.match) {
          const kept = store.preserveCheck();
          if (!kept.ok) { wizard.errors = [kept.message]; wizard.lastErrors = wizard.errors; wizard.blocked = true; render(store.getState(), store.getLastSaved()); return; }
          const meta = store.currentMeta();
          confirmThen({ title: 'Iniziare una nuova carriera?', body: `La carriera in corso (${meta?.player ?? 'giocatore'}, settimana ${meta?.week ?? '—'}) non sarà più quella attiva.`, details: ['Verrà salvata automaticamente in uno slot: potrai ricaricarla dal menu Carica partita. Se non si riesce a conservarla, la nuova carriera non parte e questa resta intatta.', account.user ? 'Anche la copia online nel tuo account resta disponibile.' : ''], confirmLabel: 'Inizia la nuova carriera', tone: 'primary' }, async () => { if (!wizard) return; wizard.confirmedReplace = true; await finishWizard(); });
          return;
        }
        else await finishWizard();
      }
      render(store.getState(),store.getLastSaved());
      // a step that does not go on says why where the player is looking: the message comes into view (it sits above a long form) and the first field that is wrong is marked and focused
      if (wizard?.errors?.length) revealWizardErrors(wizard.errors);
      return;
    }
    if (wizard && event.target.closest('[data-poll-new-seed]')) { wizard.pollSeed = newPollSeed(); render(store.getState(), store.getLastSaved()); return; }
    if (wizard && event.target.closest('[data-poll-fit]')) { syncWizardDraft(); wizard.pollCustom = store.fitPollScenario(pollScenarioOf(wizard)); render(store.getState(), store.getLastSaved()); return; }
    if (wizard && event.target.closest('[data-poll-reset]')) { wizard.pollCustom = {}; render(store.getState(), store.getLastSaved()); return; }
    const suggestedParty = event.target.closest('[data-admin-suggest-party]');
    if (suggestedParty) {
      const select = suggestedParty.closest('form')?.querySelector('select[name="partyId"]');
      if (select) { select.value = suggestedParty.dataset.adminSuggestParty; select.dispatchEvent(new Event('change', { bubbles: true })); select.focus(); }
      admin.message = 'Partito proposto dalla lista d’elezione: premi «Salva modifiche» per confermarlo.';
      return;
    }
    // a ready colour for the second colour of the logo of a party founded during the career: written in the picker, the preview and the draft of the form follow at once
    { const swatch = event.target.closest('[data-life-found-form] [data-logo-secondary]'); if (swatch) { const input = swatch.closest('[data-life-found-form]').querySelector('[name="partyLogoSecondaryColor"]'); if (input) input.value = swatch.dataset.logoSecondary; paintFoundPreview(); rememberFoundForm(); return; } }
    if (wizard) {
      if (event.target.closest('[data-wizard-retry-data]')) { syncWizardDraft(); wizard.errors = []; await loadWizardData(); return; }
      // The avatar: every choice changes the draft and redraws the preview at once; the scroll of the screen and the focus stay where they were.
      // A ready colour for the second colour of the logo: it is written in the picker and in its value, and the preview follows.
      const logoSwatch = event.target.closest('[data-logo-secondary]');
      if (logoSwatch) { syncWizardDraft(); wizard.partyLogoSecondaryColor = logoSwatch.dataset.logoSecondary; const top = root.querySelector?.('.wizard-body')?.scrollTop ?? 0; render(store.getState(), store.getLastSaved()); const body = root.querySelector?.('.wizard-body'); if (body) body.scrollTop = top; return; }
      const photoPick = event.target.closest('[data-avatar-photo], [data-avatar-photo-remove]');
      if (photoPick) {
        syncWizardDraft();
        // the photo is read on the device and becomes the CHOICES of the avatar (ui/photo-avatar.js); the reduced photo stays in the draft (memory only) until the career is created
        const answer = photoPick.matches('[data-avatar-photo]') ? await (await import('./photo-avatar.js?v=20261228-2')).openPhotoAvatar({ avatar: wizard.avatar, gender: wizard.gender, source: wizard.photoSource ?? null }) : { removeSource: true };
        if (!wizard) return;
        if (answer?.avatar) { wizard.avatar = answer.avatar; wizard.errors = []; }
        if (answer?.removeSource) wizard.photoSource = null; else if (answer?.source) wizard.photoSource = answer.source;
        const top = root.querySelector?.('.wizard-body')?.scrollTop ?? 0;
        render(store.getState(), store.getLastSaved());
        const body = root.querySelector?.('.wizard-body'); if (body) body.scrollTop = top;
        return;
      }
      if (event.target.closest('[data-avatar-random]')) {
        syncWizardDraft();
        wizard.avatar = randomAvatar(Math.random, { gender: wizard.gender }); wizard.errors = [];
        const top = root.querySelector?.('.wizard-body')?.scrollTop ?? 0;
        render(store.getState(), store.getLastSaved());
        const body = root.querySelector?.('.wizard-body'); if (body) body.scrollTop = top;
        root.querySelector?.('[data-avatar-random]')?.focus?.({ preventScroll: true });
        return;
      }
      if (event.target.closest('[data-avatar-shape-reset]')) {
        syncWizardDraft();
        const { shape, ...rest } = wizard.avatar ?? {};
        wizard.avatar = normalizeAvatar(rest); wizard.errors = [];
        const top = root.querySelector?.('.wizard-body')?.scrollTop ?? 0;
        render(store.getState(), store.getLastSaved());
        const body = root.querySelector?.('.wizard-body'); if (body) body.scrollTop = top;
        return;
      }
      const hubOpen = event.target.closest('[data-hub-open]'); if (hubOpen) { event.preventDefault(); playSound('click'); const seen = hubOpen.closest('[data-reward-notice]')?.dataset.rewardNotice; if (seen) { rewardsApi?.dismissNotice(seen); render(store.getState(), store.getLastSaved()); } hub.open(hubOpen.dataset.hubOpen || null); return; }
      const shopOpen = event.target.closest('[data-shop-open]');
      if (shopOpen) { syncWizardDraft(); shop.open(shopOpen.dataset.shopOpen, { product: shopOpen.dataset.shopProduct ?? null }); return; }
      const avatarChoice = event.target.closest('[data-avatar-field]');
      if (avatarChoice) {
        syncWizardDraft();
        const { avatarField: field, avatarValue: value } = avatarChoice.dataset;
        wizard.avatar = avatarForGender({ ...wizard.avatar, [field]: value }, wizard.gender);
        wizard.errors = [];
        const top = root.querySelector?.('.wizard-body')?.scrollTop ?? 0;
        render(store.getState(), store.getLastSaved());
        const body = root.querySelector?.('.wizard-body'); if (body) body.scrollTop = top;
        root.querySelector?.(`[data-avatar-field="${field}"][data-avatar-value="${value}"]`)?.focus?.({ preventScroll: true });
        return;
      }
      const orientChip = event.target.closest('[data-party-orient]');
      if (orientChip) { syncWizardDraft(); togglePartyOrientation(wizard, orientChip.dataset.partyOrient); render(store.getState(),store.getLastSaved()); return; }
      const criterion = event.target.closest('[data-party-criterion]');
      if (criterion) { syncWizardDraft(); removePartyCriterion(wizard, criterion.dataset.partyCriterion, criterion.dataset.value); render(store.getState(),store.getLastSaved()); return; }
      if (event.target.closest('[data-wizard-show-parties]')) { syncWizardDraft(); wizard.partyListLimit = (Number(wizard.partyListLimit)||12)+12; render(store.getState(),store.getLastSaved()); return; }
      // The map (and the list of regions beside it) fills the same fields as the two selects.
      const mapArea = event.target.closest('[data-map-region], [data-map-unit]');
      if (mapArea) {
        syncWizardDraft(); const byKey = event.detail === 0 && mapArea.matches('.wz-area, .wz-back');
        if (mapArea.dataset.mapRegion !== undefined) Object.assign(wizard, wizardRegion(mapArea.dataset.mapRegion)); else { wizard.territorialUnit = mapArea.dataset.mapUnit; wizard.municipalityLimit = 40; wizard.open = { ...(wizard.open ?? {}), comuni: true }; }
        render(store.getState(), store.getLastSaved()); if (byKey) root.querySelector('.wz-area[tabindex="0"]')?.focus({ preventScroll: true }); return;
      }
      if (event.target.closest('[data-wizard-show-municipalities]')) { syncWizardDraft(); wizard.municipalityLimit = (Number(wizard.municipalityLimit)||40)+40; render(store.getState(),store.getLastSaved()); return; }
      // A comune picked from the ISTAT list becomes the starting territory (name, code, unit and region).
      const municipalityCode = event.target.closest('[data-municipality-code]')?.dataset.municipalityCode;
      if (municipalityCode) {
        syncWizardDraft();
        const territory = wizardTerritory();
        wizard.municipalityCode = municipalityCode;
        // The list of the comuni shuts once one is chosen (it opens again from “Cambia comune”).
        if (wizard.open) wizard.open = { ...wizard.open, comuni: false };
        const place = chosenPlace(wizard, territory);
        if (place) Object.assign(wizard, { municipality: place.municipality.name, region: place.region, territorialUnit: wizard.territorialUnit || '', provinceCode: place.unit.code, provinceName: place.unit.name, provinceType: place.unit.type });
        wizard.errors = []; render(store.getState(),store.getLastSaved()); return;
      }
      // How the career starts: a preset or the custom scenario, and the level of each condition (step 4).
      const startProfile = event.target.closest('[data-start-profile]')?.dataset.startProfile;
      const startLever = event.target.closest('[data-start-lever]');
      if (startProfile || startLever) {
        syncWizardDraft();
        wizard.start = chooseStart(wizard.start, { profile: startProfile ?? null, lever: startLever?.dataset.startLever ?? null, delta: Number(startLever?.dataset.startDelta) || 0 });
        wizard.errors = []; render(store.getState(),store.getLastSaved()); return;
      }
      const memberScope = event.target.closest('[data-member-scope]')?.dataset.memberScope;
      if (memberScope && wizard.startingOffice === 'iscritto' && ['comunale', 'provinciale', 'regionale'].includes(memberScope)) { syncWizardDraft(); wizard.initialLevel = memberScope; wizard.errors = []; render(store.getState(), store.getLastSaved()); return; }
      const level = event.target.closest('[data-level]')?.dataset.level;
      const startingOffice = event.target.closest('[data-starting-office]')?.dataset.startingOffice;
      const pdcContext = event.target.closest('[data-pdc-context]')?.dataset.pdcContext;
      const mode = event.target.closest('[data-party-mode]')?.dataset.partyMode;
      const partyId = event.target.closest('[data-party-id]')?.dataset.partyId;
      const groupId = event.target.closest('[data-group-id]')?.dataset.groupId;
      const startingRole = event.target.closest('[data-starting-role]')?.dataset.startingRole;
      if (level) {
        syncWizardDraft();
        if (CAREER_LEVELS[level]?.chamber !== CAREER_LEVELS[wizard.initialLevel]?.chamber) { wizard.parliamentaryGroupId = ''; wizard.groupQuery = ''; }
        wizard.initialLevel = level; wizard.startingOffice = null; wizard.parliamentStartMode = 'real-context'; wizard.errors = []; render(store.getState(),store.getLastSaved());
      }
      else if (startingOffice) {
        syncWizardDraft();
        if (startingOffice === 'iscritto') {
          wizard.initialLevel = ['comunale', 'provinciale', 'regionale'].includes(wizard.initialLevel) ? wizard.initialLevel : 'comunale'; wizard.parliamentStartMode = 'real-context'; wizard.parliamentaryGroupId = ''; wizard.groupQuery = '';
          wizard.startingRole = wizard.partyMode === 'existing' ? wizard.startingRole ?? 'militante' : null;
        } else if (startingOffice === 'presidenteRepubblica') {
          wizard.initialLevel = 'comunale'; wizard.parliamentStartMode = 'presidential-scenario'; wizard.parliamentaryGroupId = ''; wizard.groupQuery = '';
          wizard.partyMode = 'independent'; wizard.partyId = ''; wizard.startingRole = null;
        } else {
          if (!CAREER_LEVELS[wizard.initialLevel]?.chamber || wizard.startingOffice === 'presidenteRepubblica') wizard.initialLevel = 'deputato';
          if (wizard.parliamentStartMode === 'external' || wizard.startingOffice === 'presidenteRepubblica') { wizard.parliamentStartMode = 'real-context'; wizard.parliamentaryGroupId = ''; wizard.groupQuery = ''; }
          wizard.startingRole = wizard.partyMode === 'existing' ? wizard.startingRole ?? 'militante' : null;
        }
        wizard.startingOffice = startingOffice; wizard.errors = []; render(store.getState(),store.getLastSaved());
      }
      else if (pdcContext) {
        syncWizardDraft();
        if (pdcContext === 'external') {
          wizard.initialLevel = 'deputato'; wizard.parliamentStartMode = 'external'; wizard.parliamentaryGroupId = ''; wizard.groupQuery = '';
        } else {
          const nextLevel = pdcContext === 'senato' ? 'senatore' : 'deputato';
          if (CAREER_LEVELS[nextLevel]?.chamber !== CAREER_LEVELS[wizard.initialLevel]?.chamber) { wizard.parliamentaryGroupId = ''; wizard.groupQuery = ''; }
          wizard.initialLevel = nextLevel; wizard.parliamentStartMode = 'real-context';
        }
        wizard.startingOffice = 'presidenteConsiglio'; wizard.errors = []; render(store.getState(),store.getLastSaved());
      }
      else if (groupId) { wizard.parliamentaryGroupId = groupId; wizard.errors = []; render(store.getState(),store.getLastSaved()); }
      else if (startingRole) { wizard.startingRole = startingRole; wizard.errors = []; render(store.getState(),store.getLastSaved()); }
      else if (mode) { syncWizardDraft(); wizard.partyMode = mode; wizard.startingRole = mode === 'existing' ? wizard.startingRole ?? 'militante' : null; wizard.errors = []; render(store.getState(),store.getLastSaved()); }
      else if (partyId) { wizard.partyId = partyId; wizard.errors = []; render(store.getState(),store.getLastSaved()); }
      return;
    }
    if (menu.view === 'loghi') {
      const logoParty = event.target.closest('[data-logo-party-id]')?.dataset.logoPartyId;
      if (logoParty) { clearPendingLogo(); Object.assign(logoCatalog, { selectedId: logoParty, error: '', notice: '', urlDraft: '' }); redrawLogos(); if (globalThis.matchMedia?.('(max-width: 760px)').matches) root.querySelector?.('.logo-detail')?.scrollIntoView?.({ block: 'start' }); return; }
    }
    // The phone sheet opens and closes at once, without redrawing the page.
    const sheet = root.querySelector('[data-mobile-sheet]');
    if (event.target.closest('[data-mobile-more]')) { const open = sheet.hidden; sheet.hidden = !open; event.target.closest('[data-mobile-more]').setAttribute('aria-expanded', String(open)); if (open) sheet.querySelector('.sheet-item.active, .sheet-item')?.focus?.(); syncBanner(); return; }
    if (sheet && !sheet.hidden && (event.target.closest('[data-mobile-close]') || event.target === sheet)) { sheet.hidden = true; root.querySelector('[data-mobile-more]')?.setAttribute('aria-expanded', 'false'); syncBanner(); return; }
    if (event.target.closest('[data-sheet-guide]')) { menu.open = true; menu.view = 'guida'; render(store.getState(), store.getLastSaved()); return; }
    const nav = event.target.closest('[data-nav]');
    if (nav) {
      if (nav.dataset.archiveJump) archive.tab = nav.dataset.archiveJump;
      // a link of the guide leaves the guide: the menu closes and the page opens
      if (nav.dataset?.guideClose !== undefined && menu.open) { menu.open = false; menu.view = 'home'; }
      // A link into Sondaggi e media may point at one of its views (data-obs-view).
      if (nav.dataset.obsView) { views.tabs.osservatorio = { value: nav.dataset.obsView, context: sectionContext('osservatorio', store.getState()) }; saveViews(); }
      // «Le mie amministrazioni» (data-nav="territori" with no institution) always opens the overview of the mandates: an institution left open by a shortcut is closed, and the page is drawn again even when it is already the current one (otherwise the tap seemed to do nothing).
      if (nav.dataset.nav === 'territori' && !String(nav.dataset.scroll ?? '').startsWith('istituzione-')) {
        const wasOpen = Boolean(territory.localInst || territory.localSection || territory.localSeat);
        if (wasOpen) { territory.localInst = null; territory.localSection = null; territory.localSeat = null; saveViews(); }
        if (store.getState().ui.activePage === 'territori') { render(store.getState(), store.getLastSaved()); globalThis.scrollTo?.(0, 0); return; }
      }
      // A press of the player is answered in one frame (the destination lights up), then the page is built; the last press wins over the ones before it.
      const target = nav.dataset.nav, press = ++navPress;
      if (event.isTrusted && arrival && target !== store.getState().ui.activePage) { await arrival.markDestination(root, nav, target); if (press !== navPress) return; }
      setHash(target); await ensurePageData(target); return;
    }
    const action = event.target.closest('[data-action]')?.dataset.action;
    if (action === 'advance') {
      // one at a time. The click gives its feedback AT ONCE: the buttons are marked busy and a «working» notice is put on screen in the same task as the click; the browser draws it, and the advance (the simulation and the
      // save, which keep the main thread busy for a while) starts in the very next task, so the player sees the press and a refusal of a second tap before anything heavy runs. A hidden page does not draw frames: a short
      // timer starts it anyway. The screen is drawn again, with the result, as soon as the advance ends.
      if (advancing) return;
      const run = () => new Promise(resolve => {
        advancing = true;
        const buttons = [...(root.querySelectorAll?.('[data-action="advance"]') ?? [])];
        for (const button of buttons) { button.setAttribute('aria-busy', 'true'); button.classList.add('is-busy'); }
        const notice = showWorking('Elaborazione della settimana…');
        let started = false;
        const go = async () => {
          if (started) return; started = true;
          try { await runNow(); } finally { advancing = false; lastTap = { el: 'advance', at: performance.now() }; /* a tap that queued up while the advance ran is the same tap: it is dropped */ notice.remove(); for (const button of buttons) { button.removeAttribute('aria-busy'); button.classList.remove('is-busy'); } resolve(); }
        };
        globalThis.requestAnimationFrame ? globalThis.requestAnimationFrame(() => setTimeout(go, 0)) : setTimeout(go, 0);
        setTimeout(go, 160);
      });
      const runNow = async () => {
        // the player's own settings (account or guest) are passed in
        let out;
        renderHold++; renderSkipped = false;
        try { const how = { mode: settings.advanceMode, staffVotes: settings.staffVotes }; out = MATCH ? await (await import('../core/mp-career-client.js?v=20261228-2')).remote('advanceTurn', [1, how]) : store.advanceTurn(Number(settings.weeksPerTurn) || 1, how); } catch (error) { renderHold--; store.getState().ui.toast = notices.important(error.message); render(store.getState(), store.getLastSaved()); return; }
        renderHold--;   // the screen is drawn once, below (the voting stop, the report or the plain redraw)
        if (out?.reason === 'voto') { playSound('alert'); if (store.getState().ui.activePage !== 'panoramica') setHash('panoramica'); render(store.getState(), store.getLastSaved()); (globalThis.requestAnimationFrame ?? setTimeout)(() => root.querySelector('[data-floor-band]')?.scrollIntoView({ block: 'center', behavior: 'auto' })); return; }
        const game = store.getState().game;
        playSound(game?.inbox.some(item => ['urgente', 'situazione'].includes(item.kind)) ? 'alert' : 'week');
        if (settings.weeklyReport === 'on' && game?.lastReport) {
          // the newspaper of the week is a module of its own: the first week closed right after the start waits for it (three seconds at most), so it never opens empty
          await Promise.race([loadView('weekly-paper').catch(() => null), new Promise(resolve => setTimeout(resolve, 3000))]);
          reportOpen = true;
        }
        if (reportOpen) {
          // The report is a layer over the page: it is put on screen first (a few ms), the full redraw of the page below follows after the frame is painted (it redraws the same report, so nothing is lost).
          const layer = renderWeeklyReport(store.getState());
          if (layer && root.querySelector('.page-wrap')) { root.querySelector('.report-backdrop')?.remove(); root.insertAdjacentHTML('beforeend', layer); (globalThis.requestAnimationFrame ?? (fn => setTimeout(fn, 0)))(() => setTimeout(() => render(store.getState(), store.getLastSaved()), 0)); return; }
        }
        if (reportOpen || renderSkipped) render(store.getState(), store.getLastSaved());
      };
      // One week never asks; more than one week in a single action is confirmed (it can be turned off for the session).
      const weeks = MATCH ? 1 : Number(settings.weeksPerTurn) || 1;
      if (weeks > 1 && !skipMultiWeekConfirm) {
        askConfirm({ kicker: 'AVANZAMENTO', title: `Avanzare di ${weeks} settimane?`, body: `Il tempo scorrerà per ${weeks} settimane di fila: attività non svolte, scadenze ed eventi andranno avanti senza di te.`, details: [settings.advanceMode === 'delega' ? 'Delega tutto allo staff: lo staff decide anche fiducia, bilancio e le tue proposte, le questioni aperte prendono l’esito predefinito, la Notte Elettorale non si gioca; tutto va nel diario.' : 'Modalità «Fermati per le decisioni importanti»: la simulazione si ferma prima se arriva una votazione essenziale, una decisione urgente, una situazione da gestire o la Notte Elettorale.', 'Modalità e velocità si cambiano nelle impostazioni (Partita).'], option: 'Non chiedere più in questa sessione', confirmLabel: `Avanza di ${weeks} settimane` })
          .then(async answer => { if (!answer.ok) return; if (answer.option) skipMultiWeekConfirm = true; await run(); render(store.getState(), store.getLastSaved()); });
        return;
      }
      run();
    }
    else if (action === 'scroll-to') { const button = event.target.closest('[data-action="scroll-to"]'); root.querySelector(`#${CSS.escape(button?.dataset.target ?? '')}`)?.scrollIntoView({ behavior: settings.interfaceMotion === 'off' ? 'auto' : 'smooth', block: 'start' }); }
    else if (action === 'avatar-editor') {
      // the full editor (every trait, clothes and accessories the player may use) in a dialog; the photo is an alternative that opens from it
      const player = store.getState().dataset?.politicians?.find(item => item.id === store.getState().career?.playerId);
      if (!player) return;
      const { openAvatarEditorDialog } = await import('./avatar-editor-dialog.js?v=20261228-2');
      const answer = await openAvatarEditorDialog({ avatar: avatarOf(player), gender: player.gender ?? null });
      if (answer?.avatar) { try { store.setPlayerAvatar(answer.avatar); playSound('confirm'); } catch (error) { store.getState().ui.toast = notices.important(error.message); } render(store.getState(), store.getLastSaved()); }
      else if (answer?.shop) shop.open(answer.shop, { product: answer.product ?? null });
      else if (answer?.photo) { const { openPhotoAvatar } = await import('./photo-avatar.js?v=20261228-2'); const photo = await openPhotoAvatar({ avatar: answer.photo, gender: player.gender ?? null, source: (await photoStoreApi()).photoAvatarOf(player.id) }); if (photo) { try { store.setPlayerAvatar(photo.avatar); if (photo.removeSource) (await photoStoreApi()).removePhotoAvatar(player.id); else if (photo.source) (await photoStoreApi()).savePhotoAvatar(player.id, photo.source); playSound('confirm'); } catch (error) { store.getState().ui.toast = notices.important(error.message); } render(store.getState(), store.getLastSaved()); } }
    }
    else if (action === 'photo-avatar') {
      // edit the avatar of the character: the saved choices, and the photo this device kept (ui/photo-avatar.js, core/photo-avatar-store.js); only the choices go into the career
      const player = store.getState().dataset?.politicians?.find(item => item.id === store.getState().career?.playerId);
      if (!player) return;
      const { openPhotoAvatar } = await import('./photo-avatar.js?v=20261228-2');
      const answer = await openPhotoAvatar({ avatar: avatarOf(player), gender: player.gender ?? null, source: (await photoStoreApi()).photoAvatarOf(player.id) });
      if (!answer) return;
      try {
        store.setPlayerAvatar(answer.avatar);
        if (answer.removeSource) (await photoStoreApi()).removePhotoAvatar(player.id);
        else if (answer.source) (await photoStoreApi()).savePhotoAvatar(player.id, answer.source);
        playSound('confirm');
      } catch (error) { store.getState().ui.toast = notices.important(error.message); }
      render(store.getState(), store.getLastSaved());
    }
    else if (action === 'date-picker') {
      // the calendar of the top bar only picks the day: the advance is the one below (same confirmation, same engine)
      const { openDateJump } = await import('./date-jump.js?v=20261228-2');
      const target = await openDateJump(store.getState(), { initial: views.filters.advanceDate || null });
      if (target) { views.filters.advanceDate = target; confirmAdvanceTo(target); }
    }
    else if (action === 'advance-to-date') {
      confirmAdvanceTo(views.filters.advanceDate || root.querySelector('[data-view-filter-select="advanceDate"]')?.value || '');
    }
    else if (action === 'shop') shop.open('evidenza');
    else if (action === 'menu' && MATCH) { leaveMatch(); return; }
    else if (action === 'menu') { navPress++; menu.open = true; menu.view = 'home'; render(store.getState(), store.getLastSaved()); }
    else if (action === 'hall') { menu.open = true; menu.view = 'hall'; render(store.getState(), store.getLastSaved()); }
    else if (action === 'account') { menu.open = true; menu.view = 'account'; await refreshCloud({ info: true }); render(store.getState(), store.getLastSaved()); }
    else if (action === 'save') { openSaveDialog(); return; }   // name, note and where (ui/save-dialog.js); the automatic saves never pass from here
    else if (action === 'export-save') { if (store.hasCareer()) download(store.exportSave(), `politicando-partita-${new Date().toISOString().slice(0, 10)}.json`); }
    else if (action === 'campaign-start') {
      try {
        const value=name=>root.querySelector(`[data-campaign-setup="${name}"]`)?.value;
        const strategy=root.querySelector('input[name="campaign-strategy"]:checked')?.value??null;
        const topic=campaignChoices(store.getState())['setup.topicId'];
        const electionId=campaignChoices(store.getState())['setup.electionId']; store.startCampaign({strictRoute:true,electionType:value('electionType'),electionId:electionId&&root.querySelector('[data-campaign-cta]')?.dataset.challenge===electionId?electionId:undefined,objective:value('objective'),role:value('role'),strategy,topicId:value('topicId'),picks:topic?{topic,strategyTopic:topic}:null},realParties(),{politicians:realDatabase.politicians??[],groups:realDatabase.parliamentaryGroups??[]});
        views.tabs.elezioni={value:'campagna',context:sectionContext('elezioni',store.getState())}; saveViews();
      } catch(error) { store.getState().ui.toast=error.message || 'Impossibile avviare la campagna.'; render(store.getState(),store.getLastSaved()); }
    }
    else if (action === 'campaign-new') store.clearCampaign();
    else if (event.target.closest('[data-cand-open]')) { const b = event.target.closest('[data-cand-open]'); try { store.openCandidacyRoute(b.dataset.candOpen, b.dataset.candType); playSound('click'); } catch (error) { store.getState().ui.toast = notices.important(error.message); } render(store.getState(), store.getLastSaved()); }
    else if (event.target.closest('[data-cand-action]')) { const b = event.target.closest('[data-cand-action]'); try { store.candidacyPrepAction(b.dataset.candAction, { partnerId: root.querySelector('[data-cand-partner]')?.value ?? null }); playSound('confirm'); } catch (error) { store.getState().ui.toast = notices.important(error.message); playSound('failure'); } render(store.getState(), store.getLastSaved()); }
    else if (action === 'new-career') await openNewGame();
    else if (action === 'reset') store.reset();
    else if (action === 'retry-data' && retryData && !retryingData) { retryingData = true; render(store.getState(), store.getLastSaved()); try { await retryData(); } finally { retryingData = false; render(store.getState(), store.getLastSaved()); } }
    else if (action === 'retry-database' || action === 'retry-parliament') await ensurePageData(store.getState().ui.activePage,true);
    else if (action === 'logo-more') { logoCatalog.page++; redrawLogos(); }
    else if (action === 'logo-legacy-claim' || action === 'logo-legacy-discard') {
      const id = event.target.closest('[data-logo-legacy]')?.dataset.logoLegacy;
      try { if (action === 'logo-legacy-claim') { await claimLegacyLogo(id); logoCatalog.notice = 'Logo assegnato al tuo catalogo.'; } else { await discardLegacyLogo(id); logoCatalog.notice = 'Logo scartato.'; } logoCatalog.legacy = await listLegacyLogos(); logoCatalog.error = ''; }
      catch (error) { logoCatalog.error = error.message; }
      redrawLogos();
    }
    else if (action === 'logo-sync-now') await runLogoSync();
    else if (action === 'logo-export') await exportAllLogos();
    else if (action === 'logo-import-apply') await runLogoImport(null);
    else if (action === 'logo-import-retry') await runLogoImport(new Set((logoCatalog.archive.plan?.report?.failed ?? []).map(item => item.partyId)));
    else if (action === 'logo-import-cancel') { Object.assign(logoCatalog.archive, { plan: null, error: '', notice: '' }); redrawLogos(); }
    else if (action === 'logo-restore-replaced') await restoreReplaced();
    else if (action === 'logo-guest-import') {
      const id = event.target.closest('[data-logo-guest]')?.dataset.logoGuest;
      try { await importGuestLogo(id); logoCatalog.notice = 'Logo copiato nel tuo account: viene caricato online.'; logoCatalog.error = ''; await refreshLogoExtras(); scheduleLogoSync(); } catch (error) { logoCatalog.error = error.message; }
      redrawLogos();
    }
    else if (action === 'logo-conflict-local' || action === 'logo-conflict-remote') {
      const id = event.target.closest('[data-logo-conflict]')?.dataset.logoConflict;
      try { await (await logoSyncApi()).resolveLogoConflict(id, action === 'logo-conflict-local' ? 'local' : 'remote'); logoCatalog.notice = action === 'logo-conflict-local' ? 'Hai tenuto il logo di questo dispositivo: ora è anche online.' : 'Hai tenuto il logo del tuo account: ha sostituito quello di questo dispositivo.'; logoCatalog.error = ''; await refreshLogoExtras(); }
      catch (error) { logoCatalog.error = error.message; }
      redrawLogos();
    }
    else if (action === 'logo-save') await saveStagedLogo();
    else if (action === 'logo-cancel') { clearPendingLogo(); Object.assign(logoCatalog, { error: '', notice: '', urlDraft: '' }); redrawLogos(); }
    else if (action === 'logo-delete') {
      const id = logoCatalog.selectedId, entity = logoEntities().find(item => item.id === id);
      if (id && logoInfo(id)) confirmThen({ title: 'Eliminare il logo?', body: `Il tuo logo di «${entity?.name ?? 'questo partito'}» verrà eliminato da questo dispositivo${account.user ? ' e dal tuo account online' : ''}. Il gioco tornerà a usare il segno originale con la sigla e i colori del partito.`, confirmLabel: 'Elimina il logo', tone: 'danger' }, async () => {
        try { await deleteLogo(id); clearPendingLogo(); Object.assign(logoCatalog, { error: '', notice: account.user ? 'Logo eliminato da questo dispositivo: la copia online viene eliminata alla prossima sincronizzazione.' : 'Logo eliminato da questo dispositivo.' }); scheduleLogoSync(); } catch (error) { logoCatalog.error = error.message; }
        redrawLogos();
      });
    }
  });
  root.addEventListener('submit', async event => {
    const askForm = event.target.closest?.('[data-ask-form]');
    if (askForm) { event.preventDefault(); menu.ask = { result: (await askApi()).askGame(new FormData(askForm).get('question'), { lang: isEnglish() ? 'en' : 'it' }) }; playSound('click'); render(store.getState(), store.getLastSaved()); return; }
    const form = event.target;
    if (form.matches('[data-merge-form]')) { event.preventDefault(); return; }   // the merger is confirmed with its own button (never by Enter in a field)
    if (form.matches('[data-staff-form],[data-staff-edit-form]')) {
      event.preventDefault();
      const data = Object.fromEntries(new FormData(form));
      const editing = form.matches('[data-staff-edit-form]');
      try {
        const spec = { weeks: Number(data.weeks), weeklyBudget: Number(data.weeklyBudget), budgetMax: Number(data.budgetMax), objective: Number(data.objective), target: data.target || null };
        if (editing) { store.changeStaffMandate(form.dataset.mandateId, spec); playSound('confirm'); }
        else {
          const task = STAFF_TASK_BY_ID[form.dataset.task];
          confirmThen({ kicker: 'STAFF', title: `Affidare «${task.label}» allo staff?`, body: 'Lo staff lavorerà da solo a ogni chiusura di settimana, con il budget che indichi; potrai modificare, sospendere o annullare l’incarico in qualsiasi momento. Non include mai voti, candidature, accordi o scelte irreversibili.',
            details: [`Durata: ${spec.weeks === 1 ? 'una volta' : `${spec.weeks} settimane`}.`, `Budget: ${spec.weeklyBudget} € a settimana, fino a ${spec.budgetMax} € in totale (si paga solo quando lo staff lavora).`, `Obiettivo: ${spec.objective} ${task.unit}.`, `Competenza richiesta: ${task.skill} (almeno ${task.minSkill}/100).`, 'Il risultato non è garantito: dipende dalle competenze dello staff e dal caso.'], confirmLabel: 'Affida l’incarico' },
            () => { store.giveStaffMandate({ ...spec, task: task.id, approved: true }); playSound('confirm'); });
          return;
        }
      } catch (error) { store.getState().ui.toast = notices.important(error.message); }
      render(store.getState(), store.getLastSaved());
      return;
    }
    if (form.matches('[data-account-form]')) {
      event.preventDefault();
      const data = Object.fromEntries(new FormData(form));
      const mode = form.dataset.accountForm;
      account.error = ''; account.message = ''; account.unreachable = false; account.recoveryCode = null;
      if (mode === 'delete') {
        account.busy = 'delete'; render(store.getState(), store.getLastSaved());
        try {
          const result = await deleteAccount(data.password, data.confirm);
          syncEngine.forget(result?.username ?? account.user?.username); account.user = null; account.saves = []; account.cloudAt = null; account.cloudDown = null; account.queue = []; account.conflict = null; account.conflicts = []; account.currentSlot = null;
          account.message = `Account eliminato: online non resta nulla (${result.deleted?.saves ?? 0} salvataggi e ${result.deleted?.sessions ?? 0} sessioni rimossi). Le partite salvate in questo browser restano sul dispositivo.`;
        } catch (error) { account.error = error.message; if (['offline', 'timeout'].includes(error.code) || error.status >= 500) setAccountStatus('unreachable'); }
        account.busy = false;
        render(store.getState(), store.getLastSaved()); return;
      }
      // the online account is for people of at least 14 (art. 2-quinquies of the Italian privacy code); the answer is never stored or sent. Younger players keep playing on the device, without an account.
      if (mode === 'register' && data.ageBand !== 'adult14') { account.error = data.ageBand === 'under14' ? 'L’account online è riservato a chi ha almeno 14 anni: per i più piccoli non è ancora prevista una procedura di consenso dei genitori. Puoi giocare lo stesso: la partita resta sul tuo dispositivo, senza account e senza inviare nulla ai nostri server.' : 'Indica la tua età per creare l’account.'; render(store.getState(), store.getLastSaved()); return; }
      if ((mode === 'register' || mode === 'reset' || mode === 'recover-code' || mode === 'password') && data.password !== data.confirm) { account.error = 'Le due password non coincidono.'; render(store.getState(), store.getLastSaved()); return; }
      account.busy = mode; render(store.getState(), store.getLastSaved());
      try {
        if (mode === 'password') {
          const done = await accountApi.changePassword(data.current, data.password);
          account.message = done.ended ? 'Password cambiata. Gli altri dispositivi sono stati scollegati.' : 'Password cambiata.'; account.info = await accountApi.accountInfo().catch(() => account.info); form.reset();
        } else if (mode === 'sessions') {
          const done = await accountApi.endOtherSessions(data.password);
          account.message = done.ended ? 'Gli altri dispositivi sono stati scollegati.' : 'Non ci sono altri dispositivi collegati.'; form.reset();
        } else if (mode === 'recovery-code') {
          const done = await accountApi.createRecoveryCode(data.password);
          account.recoveryCode = done.code; account.info = await accountApi.accountInfo().catch(() => account.info); form.reset();
        } else if (mode === 'recover-code') {
          await accountApi.recoverWithCode(data.username, data.code, data.password);
          account.message = 'Password cambiata: accedi con la nuova password. Il codice usato non vale più.'; account.mode = 'login';
        } else if (mode === 'recover') {
          const answer = await accountApi.requestPasswordRecovery(data.email);
          account.message = answer.message ?? 'Se l’indirizzo è collegato a un account con email verificata, riceverai un messaggio.';
        } else if (mode === 'reset') {
          if (!account.reset) throw new Error('Il collegamento non è più valido: chiedine uno nuovo.');
          await accountApi.resetPassword(account.reset.token, account.reset.username, data.password);
          account.message = 'Password cambiata: accedi con la nuova password. Le sessioni aperte sono state chiuse.'; account.reset = null; account.mode = 'login';
        } else if (mode === 'email') {
          const answer = await accountApi.addEmail(data.email, data.password);
          account.message = answer.message ?? 'Indirizzo salvato.'; account.info = await accountApi.accountInfo().catch(() => account.info);
        } else if (mode === 'resend') {
          const answer = await accountApi.resendVerification(data.password);
          account.message = answer.message ?? 'Messaggio inviato.';
        } else {
          if (mode === 'register') await register(data.username, data.password, { email: data.email }); else await login(data.username, data.password);
          account.user = currentAccount();
          setAccountStatus('available');
          account.message = mode === 'register' ? 'Account creato: le carriere che collegherai a questo account si salvano anche online.' : `Bentornato, ${account.user.username}.`;
          markOnboarding({ account: true });
          entitlements.load(account.user.username); shop.returnAfterLogin() || billing.start().catch(() => {});
          await refreshCloud({ info: true });
          // The careers of this account come back: the last one of this device if it is the account's, the others in the lists, the online ones read again from the server.
          try { if (!enginesReady()) await loadEngines(); store.resumeLastCareer(id => !careerBlocked(id)); } catch (error) { account.error = error.message; }
          await refreshLogoScope();
          // The career being played is NOT put online here: it joins the account only if it already belongs to it, or if the player chooses (the account screen asks). What was left
          // by the previous session never goes into the account that has just signed in.
          if (store.hasCareer()) {
            const careerId = careerIdNow(), owner = accountApi.ownerOf(careerId);
            if (owner === account.user.username) { queueAfterSave(); }
            else account.message += owner ? ` La carriera in corso è collegata all’account «${owner}»: non è stata caricata qui.` : ' La carriera in corso è solo su questo dispositivo: la porti online tu, dall’account.';
            if (store.saveStatus().dirty) account.message += ' La partita in corso ha modifiche non salvate: salvala per portarla online.';
          }
          syncEngine.resume();
          const wanted = menu.needAccount;
          menu.needAccount = false;
          account.busy = false;
          // After the language and the account of a first installation the player lands on the home, with no tour or pop-up in between (the guide stays in the menu)
          // Signing in on a device that does not have the online careers: they are shown at once (never silently skipped), to load them with «Carica» or to start a new one.
          const onlineCount = mode === 'login' ? (account.saves?.length ?? 0) : 0;
          const missingHere = onlineCount && (account.saves ?? []).some(save => !save.careerId || !accountApi.linkRecord(save.careerId));
          if (missingHere) { menu.firstRun = false; menu.open = true; menu.view = 'carica'; menu.error = ''; account.message = `Hai ${onlineCount === 1 ? '1 carriera online' : `${onlineCount} carriere online`}: premi «Carica» per continuarla su questo dispositivo. La partita in corso, se c’è, viene salvata prima e non viene persa.`; }
          else           if (menu.firstRun) { menu.firstRun = false; menu.view = 'home'; menu.error = ''; account.message = ''; }
          else if (mode === 'register' && onboarding().tour !== 'done') { menu.view = 'tour'; menu.tourStep = 0; menu.reveal = true; }
          else if (wanted) { await openNewGame(); return; }
        }
      } catch (error) { account.error = error.message; if (['offline', 'timeout'].includes(error.code) || error.status >= 500) setAccountStatus('unreachable'); else if (error.status) setAccountStatus('available'); }
      account.busy = false;
      render(store.getState(), store.getLastSaved()); return;
    }
    if (form.matches('[data-admin-credential-form]')) {
      event.preventDefault();
      const data = Object.fromEntries(new FormData(form));
      try { await rotateSharedCredential({ currentPin: data.currentPin, newPin: data.newPin }); form.reset(); admin.message = 'Credenziale sostituita: le altre sessioni amministrative sono state chiuse.'; }
      catch (error) { admin.message = error.message; }
      render(store.getState(), store.getLastSaved()); return;
    }
    if (form.matches('[data-admin-shared-form]')) {
      event.preventDefault();
      const data = Object.fromEntries(new FormData(form));
      try { await openSharedSession(data.pin, data.setupCode ?? ''); await refreshSharedArchive(); refreshAdminOverrides(); refreshReference?.(); admin.message = 'Accesso del proprietario verificato: le modifiche vengono pubblicate per tutti.'; await ensurePageData('amministrazione', true); }
      catch (error) { admin.message = error.message; }
      render(store.getState(), store.getLastSaved()); return;
    }
    if (form.matches('[data-admin-installs-form]')) {
      event.preventDefault();
      const data = Object.fromEntries(new FormData(form));
      try { await saveStoreInstalls(data); await loadAdminStats(); admin.message = 'Cifra salvata con la sua fonte.'; }
      catch (error) { admin.message = error.message; }
      render(store.getState(), store.getLastSaved()); return;
    }
    if (form.matches('[data-admin-new-party-form],[data-admin-form],[data-admin-role-form]')) {
      event.preventDefault();
      const data = Object.fromEntries(new FormData(form));
      try {
        if (!isAdminVerified()) throw new Error('Sessione del proprietario non verificata.');
        if (form.matches('[data-admin-new-party-form]')) {
          const id = addAdminParty(data, adminContext().knownParties);
          admin.creating = false; admin.partyId = id; admin.partyFilter = 'tutti';
          adminDone('Partito aggiunto: è disponibile nelle sezioni del gioco.');
        } else if (form.matches('[data-admin-role-form]')) {
          addRoleOverride(form.dataset.adminId, data); adminDone('Incarico aggiunto.');
        } else {
          saveRecordOverride(form.dataset.adminCollection, form.dataset.adminId, data, pristineRecord(form.dataset.adminCollection, form.dataset.adminId) ?? {});
          adminDone('Modifiche salvate nell’archivio amministrativo.');
        }
      } catch (error) { admin.message = error.message; render(store.getState(), store.getLastSaved()); }
      return;
    }
    if (form.matches('[data-logo-url-form]')) { event.preventDefault(); await stageLogoUrl(new FormData(form).get('url')); return; }
    if (form.matches('[data-law-proposal-form]')) {
      event.preventDefault();
      const data = new FormData(form);
      const reference = (realDatabase.laws ?? []).find(item => item.id === data.get('realReference'));
      try { store.proposeLaw({ title: data.get('title'), policy: designFromForm(form), summary: data.get('summary'), realReference: reference ? { id: reference.id, label: reference.lawNumber ? `legge n. ${reference.lawNumber} del ${reference.lawDate}` : reference.officialTitle.slice(0, 120), officialTitle: reference.officialTitle, lawNumber: reference.lawNumber, lawDate: reference.lawDate, status: reference.status, sourceUrl: reference.sourceUrl, source: 'real', verified: true } : null }); }
      catch (error) { store.getState().ui.toast = notices.important(error.message); render(store.getState(),store.getLastSaved()); }
    } else if (form.matches('[data-local-propose-form],[data-local-reshuffle-form],[data-ep-committee-form],[data-local-work-form],[data-work-funding-form],[data-work-cofin-form]')) {
      event.preventDefault();
      const data = new FormData(form);
      try {
        if (form.matches('[data-local-propose-form]')) { const [category, variant] = String(data.get('category') ?? '').split('|'); store.proposeLocalAct(form.dataset.instId, data.get('area'), category || null, variant || null); }
        else if (form.matches('[data-ep-committee-form]')) store.requestEuropeanCommittee(form.dataset.instId, data.get('committee'));
        else if (form.matches('[data-local-work-form]')) store.proposeLocalWork(form.dataset.instId, data.get('type'), { funding: Number(data.get('funding')), site: data.get('site') });
        else if (form.matches('[data-work-cofin-form]')) store.requestWorkCofin(form.dataset.instId, form.dataset.workId, data.get('partner'), Number(data.get('share')));
        else if (form.matches('[data-work-funding-form]')) store.manageLocalWork(form.dataset.instId, form.dataset.workId, 'funding', Number(data.get('funding')));
        else store.reshuffleLocalGiunta(form.dataset.instId, data.get('portfolio'), data.get('group'));
        playSound('confirm');
      } catch (error) { playSound('failure'); store.getState().ui.toast = notices.important(error.message); render(store.getState(),store.getLastSaved()); }
    } else if (form.matches('[data-ministry-form]')) {
      event.preventDefault();
      const data = new FormData(form); const [area, instrument] = String(data.get('measure') ?? '').split('|');
      try { store.ministryAction('prepara', { area, instrument, financing: data.get('financing'), intensity: Number(data.get('intensity')) || 1 }); playSound('confirm'); }
      catch (error) { playSound('failure'); store.getState().ui.toast = notices.important(error.message); render(store.getState(), store.getLastSaved()); }
    } else if (form.matches('[data-ref-form]')) {
      event.preventDefault();
      const data = new FormData(form);
      try { store.startReferendum({ statuteId: data.get('statuteId'), scope: data.get('scope'), partText: data.get('partText'), question: data.get('question'), route: data.get('route') }); playSound('confirm'); }
      catch (error) { playSound('failure'); store.getState().ui.toast = notices.important(error.message); render(store.getState(), store.getLastSaved()); }
    } else if (form.matches('[data-ref-link-form]')) {
      event.preventDefault();
      try { store.linkReferendumCollection(form.dataset.initiativeId, { statuteId: new FormData(form).get('statuteId') }); playSound('confirm'); }
      catch (error) { playSound('failure'); store.getState().ui.toast = notices.important(error.message); render(store.getState(), store.getLastSaved()); }
    } else if (form.matches('[data-revision-form]')) {
      event.preventDefault();
      const data = new FormData(form);
      try { store.proposeRevision({ topic: data.get('topic'), custom: data.get('custom'), description: data.get('description') }); playSound('confirm'); }
      catch (error) { playSound('failure'); store.getState().ui.toast = notices.important(error.message); render(store.getState(), store.getLastSaved()); }
    } else if (form.matches('[data-ref-councils-form]')) {
      event.preventDefault();
      try { store.askReferendumCouncils(form.dataset.refCouncilsForm, [...form.querySelectorAll('input[name="region"]:checked')].map(item => item.value)); playSound('confirm'); }
      catch (error) { playSound('failure'); store.getState().ui.toast = notices.important(error.message); render(store.getState(), store.getLastSaved()); }
    } else if (form.matches('[data-ref-request-form]')) {
      event.preventDefault();
      try { store.requestConstitutionalReferendum(form.dataset.refRequestForm, 'consigli', [...form.querySelectorAll('input[name="region"]:checked')].map(item => item.value)); playSound('confirm'); }
      catch (error) { playSound('failure'); store.getState().ui.toast = notices.important(error.message); render(store.getState(), store.getLastSaved()); }
    } else if (form.matches('[data-territory-form]')) {
      event.preventDefault();
      const data = new FormData(form);
      const region = String(data.get('region') ?? ''), province = String(data.get('province') ?? '');
      const terrBefore = views.filters.terr ?? '';
      views.filters.terr = region ? (province ? `${region}|${province}` : region) : '';
      views.filters.terrQ = String(data.get('q') ?? '').trim();
      views.filters.terrSort = String(data.get('sort') ?? 'popolazione');
      views.filters.terrParty = String(data.get('party') ?? '');
      views.filters.terrPage = 1; views.filters.terrWinPage = 1;
      // a new place or a new search drops the comune picked before (it may not be in the new place)
      if (views.filters.terr !== terrBefore) views.filters.terrComune = '';
      saveViews(); render(store.getState(), store.getLastSaved());
    } else if (form.matches('[data-territory-race-form]')) {
      event.preventDefault();
      views.filters.terrRace = String(new FormData(form).get('race') ?? '');
      render(store.getState(), store.getLastSaved());
    } else if (form.matches('[data-territory-compare-form]')) {
      event.preventDefault();
      const data = new FormData(form);
      views.filters.terrCompare = `${data.get('a')}|${data.get('b')}`;
      render(store.getState(), store.getLastSaved());
    } else if (form.matches('[data-ini-form]')) {
      event.preventDefault();
      const data = new FormData(form);
      const draft = { kind: data.get('kind'), title: data.get('title'), area: data.get('area'), articles: String(data.get('articles') ?? '').split(/\n+/).map(line => line.trim()).filter(Boolean) };
      const requestId = form.dataset.iniRequest;
      const topicId = form.querySelector('select[name=topic]')?.value ?? '';
      // The opening is never automatic: the player reads what is about to start (kind, title, cost) and confirms.
      const cost = draft.kind === 'referendum' ? 4000 : 400;
      askConfirm({ kicker: 'NUOVA RACCOLTA', title: `Aprire la raccolta «${String(draft.title).trim().slice(0, 90)}»?`, body: `${draft.kind === 'referendum' ? 'Raccolta firme per un referendum abrogativo (500.000 firme)' : `Iniziativa legislativa popolare (50.000 firme, ${draft.articles.length} ${draft.articles.length === 1 ? 'articolo' : 'articoli'})`}. L’apertura costa ${cost.toLocaleString('it-IT')} € dai fondi e da quel momento la raccolta corre: il testo non è approvato da nessuno.`, confirmLabel: 'Apri la raccolta', cancelLabel: 'Torna alla bozza' }).then(answer => {
        // «Torna alla bozza»: the page is drawn again and the draft the player wrote is put back as it was
        if (!answer.ok) { setTimeout(() => restoreIniDraft(topicId, draft), 0); return; }
        try { store.startInitiative(draft); if (requestId) { try { store.actOnRequest(requestId, 'iniziativa'); } catch { /* the request closed meanwhile */ } } playSound('confirm'); }
        catch (error) { playSound('failure'); store.getState().ui.toast = notices.important(error.message); }
        render(store.getState(), store.getLastSaved());
      });
    } else if (form.matches('[data-diplomacy-open-form]')) {
      event.preventDefault();
      const data = new FormData(form);
      try { store.diplomacyAction('negotiate-open', data.get('type'), data.get('country')); playSound('confirm'); }
      catch (error) { playSound('failure'); store.getState().ui.toast = notices.important(error.message); render(store.getState(), store.getLastSaved()); }
    } else if (form.matches('[data-proposal-form],[data-proposal-edit-form],[data-proposal-link-form]')) {
      event.preventDefault();
      const data = new FormData(form);
      try {
        if (form.matches('[data-proposal-link-form]')) store.linkProposal(form.dataset.proposalId, data.get('promise') || null);
        else {
          const input = { area: data.get('area'), title: data.get('title'), problem: data.get('problem'), objective: data.get('objective'), cost: data.get('cost'), financing: data.get('financing'), deadlineWeeks: data.get('deadlineWeeks'), territory: data.get('territory'), region: data.get('region'), municipality: data.get('municipality'), measures: [0, 1, 2, 3].map(index => ({ instrument: data.get(`instrument${index}`), text: data.get(`measure${index}`) })).filter(item => item.text) };
          if (form.matches('[data-proposal-form]')) store.addProposal(input); else store.editProposal(form.dataset.proposalId, input);
        }
        playSound('confirm');
      } catch (error) { playSound('failure'); store.getState().ui.toast = notices.important(error.message); render(store.getState(), store.getLastSaved()); }
    } else if (form.matches('[data-promise-negotiate-form]')) {
      event.preventDefault();
      try { const result = store.negotiatePromise(form.dataset.promiseId, new FormData(form).get('ally')); playSound(result.ok ? 'confirm' : 'failure'); }
      catch (error) { playSound('failure'); store.getState().ui.toast = notices.important(error.message); render(store.getState(), store.getLastSaved()); }
    } else if (form.matches('[data-promise-form],[data-promise-modify-form]')) {
      event.preventDefault();
      const data = new FormData(form);
      try {
        if (form.matches('[data-promise-form]')) store.makePromise({ area: data.get('area'), scope: data.get('scope'), instrument: data.get('instrument'), ambition: data.get('ambition'), commitment: data.get('commitment') || null, pledge: data.get('pledge') || null });
        else store.modifyPromise(form.dataset.promiseId, { ambition: data.get('ambition'), instrument: data.get('instrument'), extraWeeks: Number(data.get('extraWeeks')), reason: data.get('reason') ?? 'nessuno' });
        playSound('confirm');
      } catch (error) { playSound('failure'); store.getState().ui.toast = notices.important(error.message); render(store.getState(), store.getLastSaved()); }
    } else if (form.matches('[data-bill-amend-form]')) {
      event.preventDefault();
      const data = new FormData(form);
      const [key, value] = String(data.get('patch') ?? '').split(':');
      try { const result = store.amendOthersLaw(form.dataset.lawId, key, value, { offerVote: data.get('deal') === '1' }); playSound(result.accepted ? 'confirm' : 'failure'); }
      catch (error) { playSound('failure'); store.getState().ui.toast = notices.important(error.message); render(store.getState(),store.getLastSaved()); }
    } else if (form.matches('[data-law-amend-form]')) {
      event.preventDefault();
      const data = new FormData(form);
      try { store.amendLaw(form.dataset.lawId, data.get('amendment')); }
      catch (error) { store.getState().ui.toast = notices.important(error.message); render(store.getState(),store.getLastSaved()); }
    } else if (form.matches('[data-government-program-form],[data-government-review-form],[data-government-table-form],[data-policy-form],[data-budget-form],[data-reshuffle-form],[data-party-program-form]')) {
      event.preventDefault();
      const data = new FormData(form);
      try {
        if (form.matches('[data-government-program-form]')) {
          const picked = data.getAll('priorities');
          if (picked.length < 2 || picked.length > 5) { syncProgramForm(form); form.querySelector('[data-priority-error]')?.scrollIntoView?.({ block: 'nearest' }); return; }   // (the page says why; nothing is saved or removed)
          store.setGovernmentProgram({ line: data.get('line'), priorities: picked });
        }
        else if (form.matches('[data-government-review-form]')) store.reviewSpending({ level: data.get('level'), protect: data.get('protect') || null });
        else if (form.matches('[data-government-table-form]')) store.holdSocialTable({ segmentId: data.get('segment'), areaId: data.get('area') || null, incentive: data.get('incentive') === 'on' });
        else if (form.matches('[data-policy-form]')) {
          const kind = event.submitter?.value ?? 'bill';
          const draft = { title: data.get('title'), policy: designFromForm(form) };
          if (kind === 'decree') store.issueDecree(draft); else store.proposeGovernmentBill(draft);
        }
        else if (form.matches('[data-budget-form]')) store.presentBudget(planFromForm(form));
        else if (form.matches('[data-reshuffle-form]')) store.reshuffleMinister(data.get('portfolio'), data.get('groupId'));
        else if (form.matches('[data-party-program-form]')) store.setPartyProgram(data.getAll('program'));
        playSound('confirm');
      } catch (error) { playSound('failure'); store.getState().ui.toast = notices.important(error.message); render(store.getState(),store.getLastSaved()); }
    } else if (form.matches('[data-project-form],[data-project-funding-form]')) {
      event.preventDefault();
      try {
        if (form.matches('[data-project-form]')) store.proposeProject(requestFromForm(form));
        else store.setProjectFunding(form.dataset.projectId, new FormData(form).get('funding'));
        playSound('confirm');
      } catch (error) { playSound('failure'); store.getState().ui.toast = notices.important(error.message); render(store.getState(), store.getLastSaved()); }
    } else if (form.matches('[data-government-post-form]')) {
      event.preventDefault();
      const portfolio = new FormData(form).get('portfolio');
      try { if (!portfolio) throw new Error('Scegli un ministero.'); store.requestGovernmentPost(String(portfolio)); }
      catch (error) { store.getState().ui.toast = notices.important(error.message); render(store.getState(), store.getLastSaved()); }
      return;
    } else if (form.matches('[data-minister-form]')) {
      event.preventDefault();
      const data = new FormData(form);
      try { store.assignMinister(data.get('portfolio'), data.get('groupId'), data.get('appointee') === 'player' ? 'player' : 'group'); }
      catch (error) { store.getState().ui.toast = notices.important(error.message); render(store.getState(),store.getLastSaved()); }
    }
  });
  root.addEventListener('toggle', event => {
    const element = event.target;
    // An article opened is an article read: said on its card at once, remembered with the career, and nothing is redrawn under the reader's eyes.
    if (element?.matches?.('.news-card .news-article') && element.open) {
      const card = element.closest('[data-article]');
      if (store.markNewsRead([card.dataset.article])) { const mark = card.querySelector('[data-news-state]'); card.classList.remove('is-nuova', 'is-da-leggere'); card.classList.add('is-letta'); if (mark) { mark.className = 'news-state is-letta'; mark.textContent = 'Letta'; } }
    }
    // In “Altro” one group is open at a time and it is always the group of the current page when the sheet is drawn: nothing of it is remembered (a remembered group would open next to the right one).
    if (element?.matches?.('[data-sheet-group]')) {
      element.querySelector(':scope > summary')?.setAttribute('aria-expanded', String(element.open));
      if (root.querySelector('[data-sheet-search]')?.value.trim()) return;
      if (element.open) for (const other of root.querySelectorAll('[data-sheet-group]')) if (other !== element && other.open) other.open = false;
      return;
    }
    if (!element?.matches?.('details[data-remember]')) return;
    element.querySelector(':scope > summary')?.setAttribute('aria-expanded', String(element.open));
    if (element.dataset.autoToggle) { delete element.dataset.autoToggle; return; }
    if (element.shownAs === element.open) return;   // the browser also announces a block that was drawn open: that is not a choice of the player
    element.shownAs = element.open;
    views.open = { ...(views.open ?? {}), [element.dataset.remember]: element.open };
    saveViews();
  }, true);
  // The proportion sliders of the avatar: the draft follows the slider and the preview is redrawn in place (the focus stays on the slider).
  // «Cerca…» above a long selector: the options are filtered by what is typed (all kept in memory, the selected one stays if it still matches)
  // The picker of a coalition lists every eligible party; typing narrows it (nothing disappears without a way to find it).
  // The builder of the hypothetical scenarios lists every force: the search box and the political area narrow it in place (nothing is re-drawn, the focus stays).
  const filterScenarios = () => { const needle = (root.querySelector('[data-scenario-filter]')?.value ?? '').trim().toLowerCase(); const camp = root.querySelector('[data-scenario-camp]')?.value ?? ''; for (const row of root.querySelectorAll('[data-scenario-pick] li')) row.hidden = (Boolean(needle) && !row.dataset.scenarioSearch.includes(needle)) || (Boolean(camp) && row.dataset.scenarioCampOf !== camp); };
  root.addEventListener('input', event => { if (event.target?.closest?.('[data-scenario-filter]')) filterScenarios(); });
  root.addEventListener('change', event => { if (event.target?.closest?.('[data-scenario-camp]')) filterScenarios(); });
  // A request at the negotiating table: changing who benefits, how many candidacies or which office redraws the partners' answer in place (the engine's own deterministic judgement, nothing sent).
  root.addEventListener('change', event => {
    const form = event.target?.closest?.('[data-term-form][data-term-kind]');
    if (!form || !event.target.matches('select')) return;
    const proposal = { kind: form.dataset.termKind, partyId: form.querySelector('[data-term-party]')?.value ?? null, extra: Number(form.querySelector('[data-term-extra]')?.value) || undefined, office: form.querySelector('[data-term-office]')?.value ?? undefined };
    let preview = null;
    try { preview = store.previewAllianceTerm(proposal, form.dataset.termElection); } catch { preview = null; }
    import('./alliance-panels.js?v=20261228-2').then(({ termPreviewHtml }) => { const host = form.querySelector('[data-term-preview]'); if (host) host.innerHTML = termPreviewHtml(preview); }).catch(() => {});
  });
  root.addEventListener('input', event => {
    const field = event.target?.closest?.('[data-coalition-filter]');
    if (!field) return;
    const needle = field.value.trim().toLowerCase();
    for (const row of root.querySelectorAll(`[data-coal-pick-list="${CSS.escape(field.dataset.coalitionFilter)}"] li`)) row.hidden = Boolean(needle) && !row.textContent.toLowerCase().includes(needle);
  });
  root.addEventListener('input', event => {
    const box = event.target.closest?.('[data-select-search]');
    if (!box) return;
    const select = box.nextElementSibling;
    if (!select || select.tagName !== 'SELECT') return;
    select.__all ??= [...select.options].map(option => ({ value: option.value, text: option.textContent, selected: option.selected }));
    const query = box.value.trim().toLowerCase();
    const keep = select.value;
    const shown = select.__all.filter(option => !query || option.text.toLowerCase().includes(query) || option.value === keep);
    select.replaceChildren(...shown.map(option => Object.assign(document.createElement('option'), { value: option.value, textContent: option.text, selected: option.value === keep })));
    select.dispatchEvent(new Event('change', { bubbles: true }));
  });
  root.addEventListener('input', event => {
    const box = event.target.closest?.('[data-people-search]');
    if (!box) return;
    const query = box.value.trim().toLowerCase();
    store.getState().ui.peopleSearch = box.value;
    for (const row of root.querySelectorAll('[data-person-row]')) row.hidden = Boolean(query) && !row.dataset.personRow.includes(query);
    const count = root.querySelector('[data-people-count]'); if (count) { const rows = [...root.querySelectorAll('tr[data-person-row]')]; count.textContent = `${rows.filter(row => !row.hidden).length} di ${count.textContent.split(' di ')[1] ?? rows.length}`; }
  });
  root.addEventListener('input', event => {
    const labSearch = event.target.closest?.('[data-lab-search]');
    if (labSearch) { labFilter().q = labSearch.value; applyLabFilter(root); return; }
    const slider = event.target.closest?.('[data-avatar-shape]');
    if (!slider || !wizard) return;
    const field = slider.dataset.avatarShape;
    wizard.avatar = normalizeAvatar({ ...wizard.avatar, shape: { ...(wizard.avatar?.shape ?? {}), [field]: Number(slider.value) } });
    const out = root.querySelector?.(`[data-avatar-shape-out="${field}"]`); if (out) out.textContent = `${Number(slider.value) > 0 ? '+' : ''}${Number(slider.value)}`;
    const preview = root.querySelector?.('[data-avatar-preview]'); if (preview) { const draw = art => { preview.innerHTML = art.avatarFullSvg(wizard.avatar, { size: 300, label: 'Anteprima dell’avatar' }); }; const art = stageArtApi.now(); if (art) draw(art); else stageArtApi().then(draw).catch(() => {}); }
    const reset = root.querySelector?.('[data-avatar-shape-reset]'); if (reset) reset.disabled = !wizard.avatar.shape;
  });
  // The search box of “Altro” filters its pages in place, without redrawing anything.
  root.addEventListener('input', event => {
    const guideBox = event.target.closest?.('[data-guide-search]');
    if (guideBox) {
      const fold = text => text.toLocaleLowerCase('it').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      const query = fold(guideBox.value.trim());
      let shown = 0;
      for (const card of root.querySelectorAll('[data-guide-card]')) {
        const match = !query || fold(`${card.textContent} ${card.dataset.guideKeywords ?? ''}`).includes(query);
        card.hidden = !match; shown += match ? 1 : 0;
        const details = card.querySelector('[data-guide-fold]'); if (details) details.open = Boolean(query) && match; // a search opens what it found; an empty box closes them again
        const link = root.querySelector(`[data-guide-index="${card.dataset.guideCard}"]`);
        if (link) link.hidden = !match;
      }
      // a chapter with nothing found is hidden with its index entry (the 14 chapters of Fase 2.9)
      for (const chapter of root.querySelectorAll('[data-guide-chapter]')) { const any = [...chapter.querySelectorAll('[data-guide-card]')].some(card => !card.hidden); chapter.hidden = !any; const link = root.querySelector(`[data-guide-chapter-link="${chapter.dataset.guideChapter}"]`); if (link) link.closest('li').hidden = !any; }
      const empty = root.querySelector('[data-guide-empty]'); if (empty) empty.hidden = Boolean(shown);
      return;
    }
    const box = event.target.closest?.('[data-sheet-search]');
    if (!box) return;
    const sheet = box.closest('[data-mobile-sheet]');
    const query = box.value.trim().toLocaleLowerCase('it');
    const fold = text => text.toLocaleLowerCase('it').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    let shown = 0;
    if (query) for (const group of sheet.querySelectorAll('[data-sheet-group]')) group.dataset.wasOpen ??= group.open ? '1' : '0';
    for (const group of sheet.querySelectorAll('[data-sheet-group]')) {
      let any = 0;
      for (const item of group.querySelectorAll('.sheet-item')) {
        const match = !query || fold(`${item.dataset.sheetLabel} ${group.querySelector('strong').textContent}`).includes(fold(query));
        item.hidden = !match; any += match ? 1 : 0;
      }
      group.hidden = !any; shown += any;
      if (query) group.open = Boolean(any);
    }
    sheet.querySelector('[data-sheet-empty]').hidden = Boolean(shown);
    if (!query) {
      for (const group of sheet.querySelectorAll('[data-sheet-group]')) { group.open = group.dataset.wasOpen === '1'; delete group.dataset.wasOpen; }
    }
  });
  // Dragging on the logo editor's stage moves the frame over the image.
  root.addEventListener('pointerdown', event => {
    const stage = event.target?.closest?.('[data-logo-stage]');
    if (!stage || !logoEditor) return;
    const box = stage.getBoundingClientRect();
    logoDrag = { x: event.clientX, y: event.clientY, panX: logoEditor.panX, panY: logoEditor.panY, ratio: stage.width / Math.max(1, box.width), scale: Number(stage.dataset.scale) || 1 };
    stage.setPointerCapture?.(event.pointerId);
    event.preventDefault?.();
  });
  root.addEventListener('pointermove', event => {
    if (!logoDrag || !logoEditor) return;
    const next = panFromDrag({ ...logoEditor, panX: logoDrag.panX, panY: logoDrag.panY }, (event.clientX - logoDrag.x) * logoDrag.ratio, (event.clientY - logoDrag.y) * logoDrag.ratio, logoDrag.scale);
    Object.assign(logoEditor, next);
    for (const key of ['panX', 'panY']) { const input = root.querySelector(`input[data-logo-edit="${key}"]`); if (input) input.value = String(logoEditor[key]); }
    drawLogoEditor(root, logoEditor, logoEditorImage);
  });
  const endLogoDrag = () => { if (logoDrag) { logoDrag = null; refreshWizardLogoPreview(); } };
  root.addEventListener('pointerup', endLogoDrag);
  root.addEventListener('pointercancel', endLogoDrag);
  // Typing in a search or seed field of the wizard redrew the whole wizard at every key (slow on a phone, with thousands of comuni): the redraw now waits for a short pause in the typing, the text itself is kept at once.
  let focusRenderTimer = null;
  const deferFocusRender = selector => { clearTimeout(focusRenderTimer); focusRenderTimer = setTimeout(() => preserveFocusRender(selector), 220); };
  root.addEventListener('input', event => {
    const field = event.target;
    if (field.matches?.('.admin-color input[type="color"]')) { const off = field.closest('.admin-color')?.querySelector('input[type="checkbox"]'); if (off) off.checked = false; return; }
    if (logoEditor && field.matches?.('input[type="range"][data-logo-edit]')) { logoEditor[field.dataset.logoEdit] = Number(field.value); drawLogoEditor(root, logoEditor, logoEditorImage); return; }
    if (field.closest?.('[data-policy-fields]') || field.closest?.('[data-budget-form]') || field.closest?.('[data-project-form]') || field.closest?.('[data-project-funding-form]')) { refreshPolicyPreview(field.closest('form'), field); return; }
    if (field.matches('[data-catalog-filter]')) {
      catalog[field.dataset.catalogFilter]=field.value;
      if (field.dataset.catalogFilter === 'partyQuery') catalog.partyPage=1;
      if (field.dataset.catalogFilter === 'politicianQuery') catalog.politicianPage=1;
      updateCatalog(); return;
    }
    if (field.matches('[data-admin-query]')) { admin.query = field.value; admin.listPage = 1; preserveFocusRender('[data-admin-query]'); return; }
    if (field.matches('[data-admin-filter]')) { admin.partyFilter = field.value; admin.listPage = 1; render(store.getState(), store.getLastSaved()); return; }
    if (field.matches('[data-real-law-filter="query"]')) { realLaws.query = field.value; realLaws.page = 1; preserveFocusRender('[data-real-law-filter="query"]'); return; }
    if (field.matches('[data-admin-link-query]')) { admin.linkQuery = field.value; preserveFocusRender('[data-admin-link-query]'); return; }
    if (field.matches('[data-logo-query]')) { logoCatalog.query = field.value; logoCatalog.page = 1; preserveFocusRender('[data-logo-query]'); return; }
    if (!wizard || !field.matches('.career-wizard [name]')) return;
    if (field.name === 'professionChoice') { chooseProfession(field); return; }
    if (field.name === 'partyProgram' || field.name === 'partyLogoMode') { syncWizardDraft(); if (field.name === 'partyLogoMode') render(store.getState(), store.getLastSaved()); return; }
    if (field.type === 'file') return;
    if (field.name.startsWith('policy_')) wizard.policyPositions[field.name.slice(7)] = Number(field.value);
    else if (field.name.startsWith('poll_')) (wizard.pollCustom ??= {})[field.name.slice(5)] = field.value;
    else wizard[field.name] = field.value;
    if (field.type === 'color') { const hexBox = field.closest('.color-input-wrap')?.querySelector('span'); if (hexBox) hexBox.textContent = field.value; }
    if (field.name === 'partyLogoSecondaryColor') root.querySelectorAll?.('[data-logo-secondary]').forEach(button => { const same = button.dataset.logoSecondary.toLowerCase() === String(field.value).toLowerCase(); button.classList.toggle('selected', same); button.setAttribute('aria-pressed', String(same)); });
    if (/^partyLogo|^partyColor|^partyAbbreviation/.test(field.name)) updateWizardLogo();
    if (field.name === 'difficulty') { render(store.getState(), store.getLastSaved()); return; }
    // The opening poll: a mode (a random mode always has a seed), a seed typed or a written share redraw the table, keeping the focus where it was.
    if (field.name === 'pollMode') { if (field.value === 'casuale' && !wizard.pollSeed) wizard.pollSeed = newPollSeed(); wizard.open = { ...(wizard.open ?? {}), poll: field.value !== 'realistico' }; render(store.getState(), store.getLastSaved()); return; }
    if (field.name === 'pollSeed' || field.name.startsWith('poll_')) { deferFocusRender(`[name="${field.name.replace(/"/g, '')}"]`); return; }
    const output = field.closest('.policy-slider')?.querySelector('output');
    if (output) output.textContent=field.value;
    if (field.name === 'partyColor') { const caption=field.parentElement?.querySelector('span'); if(caption) caption.textContent=field.value; }
    if (field.matches('[data-wizard-party-search]')) { wizard.partyListLimit=12; deferFocusRender('[data-wizard-party-search]'); }
    if (field.matches('[data-wizard-group-search]')) deferFocusRender('[data-wizard-group-search]');
    if (field.matches('[data-wizard-municipality-search]')) { wizard.municipalityLimit = 40; deferFocusRender('[data-wizard-municipality-search]'); }
  });
  // The guided fields of the programme editor (ui/program-guide.js, loaded with the page of the programme): the choices of an area fill the fields, which stay editable.
  const guided = (event, handler) => { if (event.target.closest?.('[data-proposal-form],[data-proposal-edit-form]')) import('./program-guide.js?v=20261228-2').then(guide => guide[handler](event, store)).catch(() => {}); };
  root.addEventListener('input', event => guided(event, 'onGuideEvent'));
  root.addEventListener('focusin', event => guided(event, 'onGuideFocus'));
  const restoreIniDraft = async (topicId, draft) => {
    const form = root.querySelector('[data-ini-form]'); if (!form) return;
    const v = new URL(import.meta.url).searchParams.get('v');
    const mod = await import(`./initiative-mode.js?v=${v}`);
    const radio = form.querySelector(`input[name=kind][value="${draft.kind}"]`); if (radio) radio.checked = true;
    form.querySelector('select[name=topic]').innerHTML = mod.topicOptions(draft.kind);
    form.querySelector('select[name=topic]').value = topicId;
    const holder = form.querySelector('[data-ini-draft-holder]'); if (holder) holder.innerHTML = mod.draftBox(topicId, draft.kind, store.getState().game?.resources?.funds ?? 0);
    form.title.value = draft.title ?? ''; form.area.value = draft.area ?? form.area.value; form.articles.value = (draft.articles ?? []).join('\n');
    const articles = form.querySelector('[data-ini-articles]'); if (articles) articles.hidden = draft.kind === 'referendum';
    const box = form.closest('[data-ini-new]'); if (box) box.open = true;
  };
  function resetTutorialScroll() {
    const top = () => {
      globalThis.scrollTo?.(0, 0);
      const doc = globalThis.document;
      if (doc?.scrollingElement) doc.scrollingElement.scrollTop = 0;
      for (const element of root.querySelectorAll('[data-tutorial-card], .tutorial-details')) element.scrollTop = 0;
    };
    top();
    // once more after the page has been drawn and laid out (a page that restores its own position, a slow WebView)
    globalThis.requestAnimationFrame?.(() => { top(); globalThis.requestAnimationFrame?.(top); });
  }
  // The tutorial points at the control of the practice (until it is done): a soft outline, removed as soon as the step is over. It never clicks for the player.
  function pointTutorialTarget() {
    try {
      for (const element of root.querySelectorAll('.tutorial-point')) element.classList.remove('tutorial-point');
      const task = root.querySelector('[data-tutorial-task][data-task-done="0"]');
      const target = task && root.querySelector(task.dataset.taskTarget);
      if (target) target.classList.add('tutorial-point');
      // The card must never cover the control it points at: when it does (a computer, card at the bottom right), it moves to the other side of the page. Checked again once the page is laid out.
      const place = () => {
        const card = root.querySelector('[data-tutorial-card]'); const pointed = root.querySelector('.tutorial-point');
        if (!card) return;
        card.classList.remove('is-shifted');
        if (!pointed) return;
        const a = card.getBoundingClientRect(), b = pointed.getBoundingClientRect();
        if (a.width && b.width && a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top) card.classList.add('is-shifted');
      };
      place();
      globalThis.requestAnimationFrame?.(place);
      globalThis.setTimeout?.(place, 300);
    } catch { /* a missing control: the card still says where to go */ }
  }
  // The identity of the merger: what the form says, the preview (name, initials, colours, logo) and the live updates. The same pure rules the store applies decide the preview.
  const readMergeIdentity = (form, partnerId) => {
    const val = name => form.querySelector(`[data-life-field="${name}"]`)?.value ?? '';
    const checked = name => form.querySelector(`[data-life-field="${name}"]:checked`)?.value ?? '';
    const partner = store.getState().dataset.parties.find(item => item.id === partnerId);
    return { nameMode: checked('merge-nameMode') || 'own', label: val('merge-label'), abbreviation: val('merge-abbr'), color: val('merge-color'), color2: val('merge-color2'), logoMode: checked('merge-logoMode') || 'own', logoShape: val('merge-shape'), logoSymbol: val('merge-symbol'), logoRights: Boolean(form.querySelector('[data-life-field="merge-rights"]')?.checked), partnerHasLogo: Boolean(logoFor(partner ?? { id: partnerId })) };
  };
  const mergeIdentityPreview = (form, partnerId, partnerLabel) => {
    const draft = readMergeIdentity(form, partnerId);
    const fake = { label: form.dataset.ownLabel, abbreviation: form.dataset.ownAbbr || null, color: form.dataset.ownColor, color2: form.dataset.ownColor2 };
    const partnerRecord = store.getState().dataset.parties.find(item => item.id === partnerId);
    try { return { ...resolveMergerIdentity(fake, { id: partnerId, label: partnerLabel, abbreviation: partnerRecord?.abbreviation ?? null, color: partnerRecord?.color ?? null, hasLogo: draft.partnerHasLogo }, draft), problem: null }; }
    catch (error) { return { label: draft.label || form.dataset.ownLabel, abbreviation: draft.abbreviation || '', color: draft.color, color2: draft.color2, logoMode: draft.logoMode, problem: error.message }; }
  };
  function paintMergePreview() {
    try { for (const form of root.querySelectorAll('[data-merge-form]')) {
      const select = form.querySelector('[data-merge-partner]'); const partnerId = select?.value; const partnerLabel = select?.selectedOptions?.[0]?.dataset.label ?? '';
      const mode = form.querySelector('[data-life-field="merge-nameMode"]:checked')?.value, logoMode = form.querySelector('[data-life-field="merge-logoMode"]:checked')?.value;
      const set = (selector, hidden) => { const el = form.querySelector(selector); if (el) el.hidden = hidden; };
      set('[data-merge-custom]', mode !== 'custom'); set('[data-merge-new]', logoMode !== 'new'); set('[data-merge-upload]', logoMode !== 'upload');
      const box = form.querySelector('[data-merge-preview]'); if (!box || !partnerId) continue;
      const shown = mergeIdentityPreview(form, partnerId, partnerLabel);
      const own = store.getState().dataset.parties.find(item => item.id === store.getState().career.partyId);
      let logoUrl = null;
      if (shown.logoMode === 'new') logoUrl = partyLogoDataUrl({ shape: form.querySelector('[data-life-field="merge-shape"]')?.value || 'cerchio', symbol: form.querySelector('[data-life-field="merge-symbol"]')?.value || 'freccia', primary: shown.color, secondary: shown.color2, text: shown.abbreviation });
      else if (shown.logoMode === 'partner') logoUrl = logoFor(store.getState().dataset.parties.find(item => item.id === partnerId) ?? { id: partnerId });
      else if (shown.logoMode === 'own') logoUrl = own ? logoFor(own) : null;
      else if (shown.logoMode === 'upload') logoUrl = foundLogo?.preview ?? null;
      const esc2 = value => String(value ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
      box.innerHTML = `<span class="mg-logo" style="--mg-a:${esc2(shown.color)};--mg-b:${esc2(shown.color2)}">${logoUrl ? `<img src="${esc2(logoUrl)}" alt="">` : `<b>${esc2(shown.abbreviation || '?')}</b>`}</span><span class="mg-names"><strong>${esc2(shown.label)}</strong><small>${esc2(shown.abbreviation)} · <i class="mg-sw" style="background:${esc2(shown.color)}"></i><i class="mg-sw" style="background:${esc2(shown.color2)}"></i></small>${shown.problem ? `<small class="mg-problem" role="alert">${esc2(shown.problem)}</small>` : ''}</span>`;
    } } catch { /* the page is not ready yet: the preview is drawn at the next render */ }
  }
  // The preview of the logo of a party founded during the career (the same builder as the creation of the career, drawn from the fields of the form at every change: colours, shape, symbol, initials),
  // with the hexadecimal value next to each colour and the swatch of the second colour that is selected.
  function paintFoundPreview() {
    try {
      const form = root.querySelector?.('[data-life-found-form]'); if (!form) return;
      const field = name => form.querySelector(`[name="${name}"]`);
      const secondary = field('partyLogoSecondaryColor')?.value;
      const url = partyLogoDataUrl({ shape: field('partyLogoShape')?.value || 'cerchio', symbol: field('partyLogoSymbol')?.value || 'freccia', primary: field('partyColor')?.value, secondary, text: field('partyAbbreviation')?.value?.trim() || field('partyName')?.value?.trim()?.slice(0, 3) || '' });
      if (url) paintPartyLogo(form, { src: url, shape: field('partyLogoShape')?.value, primary: field('partyColor')?.value, secondary });
      for (const input of form.querySelectorAll('input[type="color"]')) { const hex = input.closest('.color-input-wrap')?.querySelector('span'); if (hex) hex.textContent = input.value; }
      form.querySelectorAll('[data-logo-secondary]').forEach(button => { const same = button.dataset.logoSecondary.toLowerCase() === String(secondary ?? '').toLowerCase(); button.classList.toggle('selected', same); button.setAttribute('aria-pressed', String(same)); });
    } catch { /* drawn again at the next change */ }
  }
  root.addEventListener('input', event => { if (event.target.closest?.('[data-merge-form]')) paintMergePreview(); if (event.target.closest?.('[data-life-found-form]') && event.target.type !== 'file') { paintFoundPreview(); rememberFoundForm(); } });
  // ONE «change» listener on the page (check-campaign-ui keeps it so: every listener runs on every change of every field): the handlers below register here and run in the order they were written.
  const changeHandlers = [];
  const onChange = handler => changeHandlers.push(handler);
  onChange(event => { if (event.target.closest?.('[data-merge-form]')) paintMergePreview(); });
  // the choice of how to invite (only the party / the merge of the accords) is shown for the party selected in the list
  onChange(event => { const select = event.target.closest?.('[data-invite-select]'); if (!select) return; root.querySelectorAll('[data-invite-for]').forEach(box => { box.hidden = box.dataset.inviteFor !== select.value; }); });
  root.addEventListener('toggle', () => paintMergePreview(), true);
  // The place filters apply as soon as they change (the list of provinces follows the region at once): no need to press «Cerca» to see the province menu fill.
  onChange(event => {
    const form = event.target.closest?.('[data-territory-form]');
    if (!form || !event.target.matches('select')) return;
    if (event.target.matches('[data-territory-region]')) { const province = form.querySelector('[data-territory-province]'); if (province) province.value = ''; }
    form.requestSubmit();
  });
  // The guided opening of a collection of signatures: the kind rewrites the list of subjects, a subject fills the title, the theme and the articles (a draft, editable) and shows problem, objective, wording and costs.
  onChange(async event => {
    const form = event.target.closest?.('[data-ini-form]');
    if (!form || !event.target.matches('input[name=kind], select[name=topic]')) return;
    const mod = await import(`./initiative-mode.js?v=${new URL(import.meta.url).searchParams.get('v')}`);
    const drafts = await import(`../data/initiative-drafts.js?v=${new URL(import.meta.url).searchParams.get('v')}`);
    const kind = form.querySelector('input[name=kind]:checked')?.value ?? 'popolare';
    const funds = store.getState().game?.resources?.funds ?? 0;
    const topicSelect = form.querySelector('select[name=topic]');
    if (event.target.matches('input[name=kind]')) topicSelect.innerHTML = mod.topicOptions(kind);
    const topic = drafts.topicById(topicSelect.value);
    const holder = form.querySelector('[data-ini-draft-holder]');
    if (holder) holder.innerHTML = mod.draftBox(topic && topic.kind === kind ? topic.id : '', kind, funds);
    if (topic && topic.kind === kind) {
      form.title.value = topic.title; form.area.value = topic.area;
      form.articles.value = (topic.articles ?? []).join('\n');
    } else if (event.target.matches('input[name=kind]')) { form.articles.value = ''; }
    const articles = form.querySelector('[data-ini-articles]'); if (articles) articles.hidden = kind === 'referendum';
  });
  // The guided request of a referendum: choosing the law or the kind of repeal rewrites the suggested formulations and the live check of the question (the same rules the Office and the Court apply);
  // a suggestion fills the question, and the drafts of a constitutional revision fill the title and the description. Nothing is submitted: the player edits and confirms.
  const refreshReferendumForm = async form => {
    const targets = JSON.parse(form.dataset.refTargets ?? '[]');
    const data = new FormData(form);
    const target = targets.find(item => item.statuteId === data.get('statuteId'));
    const mod = await import(`./referendum-mode.js?v=${new URL(import.meta.url).searchParams.get('v')}`);
    const box = form.querySelector('[data-ref-suggest-box]');
    if (box) box.outerHTML = mod.suggestionsBox(target, data.get('scope'), data.get('partText')) || '<div data-ref-suggest-box></div>';
    const check = store.referendumCheck({ statuteId: data.get('statuteId'), scope: data.get('scope'), partText: data.get('partText'), question: data.get('question') });
    const holder = form.querySelector('[data-ref-check]');
    if (holder) holder.outerHTML = mod.checkBox(check);
  };
  onChange(event => {
    const form = event.target.closest?.('[data-ref-form]');
    if (form && event.target.matches('select[name=statuteId], input[name=scope]')) refreshReferendumForm(form);
    const revision = event.target.closest?.('[data-revision-form]');
    if (revision && event.target.matches('select[name=topic]')) { import(`./referendum-mode.js?v=${new URL(import.meta.url).searchParams.get('v')}`).then(mod => { const box = revision.querySelector('[data-revision-draft-box]'); if (box) box.outerHTML = mod.revisionDraftBox(event.target.value); }); }
  });
  root.addEventListener('input', event => {
    const form = event.target.closest?.('[data-ref-form]');
    if (form && event.target.matches('textarea[name=partText], textarea[name=question]')) { clearTimeout(form._refTimer); form._refTimer = setTimeout(() => refreshReferendumForm(form), 250); }
  });
  root.addEventListener('click', event => {
    const suggest = event.target.closest?.('[data-ref-suggest]');
    if (suggest) { const form = suggest.closest('[data-ref-form]'); const field = form?.querySelector('textarea[name=question]'); if (field) { field.value = suggest.dataset.refSuggest; refreshReferendumForm(form); field.focus(); } return; }
    const use = event.target.closest?.('[data-revision-use]');
    if (use) { const form = use.closest('[data-revision-form]'); form.querySelector('input[name=custom]').value = use.dataset.revisionTitle; form.querySelector('textarea[name=description]').value = use.dataset.revisionText; }
  });
  // The date of birth in three fields: every keystroke checks the calendar and writes the «YYYY-MM-DD» into the hidden field the game reads (nothing is redrawn, so the keyboard stays open).
  root.addEventListener('input', event => {
    const group = event.target.closest?.('[data-birth]');
    if (!group) return;
    // the hidden field written from outside (autofill, scripts): its «YYYY-MM-DD» fills the three visible fields instead of being wiped by them
    if (event.target.matches('input[name=birthDate]')) { const whole = parseTyped(event.target.value); if (whole) { group.querySelector('input[name=birthDay]').value = whole.day; group.querySelector('select[name=birthMonth]').value = whole.month; group.querySelector('input[name=birthYear]').value = whole.year; } }
    // a whole date pasted or typed in the day field («12/04/1985») fills the three fields; otherwise only digits are kept
    if (event.target.matches('input[name=birthDay]')) { const whole = parseTyped(event.target.value); if (whole) { event.target.value = whole.day; group.querySelector('select[name=birthMonth]').value = whole.month; group.querySelector('input[name=birthYear]').value = whole.year; } else event.target.value = event.target.value.replace(/\D+/g, '').slice(0, 2); }
    if (event.target.matches('input[name=birthYear]')) event.target.value = event.target.value.replace(/\D+/g, '').slice(0, 4);
    const value = name => group.querySelector(`[name=${name}]`)?.value ?? '';
    const parsed = parseBirth({ day: value('birthDay'), month: value('birthMonth'), year: value('birthYear') }, group.dataset.birthToday);
    const hidden = group.querySelector('input[name=birthDate]'); if (hidden) hidden.value = parsed.iso;
    const hint = group.querySelector('[data-birth-hint]');
    if (hint) { hint.textContent = parsed.error ?? (parsed.iso ? `Hai ${parsed.age} anni.` : 'Scrivi il giorno, scegli il mese e scrivi l’anno di quattro cifre.'); hint.classList.toggle('is-error', Boolean(parsed.error)); }
    if (event.target.matches('input[name=birthDay]') && event.target.value.length === 2 && !parsed.error) group.querySelector('select[name=birthMonth]')?.focus();
  });
  onChange(event => {
    const group = event.target.closest?.('[data-birth]');
    if (group && event.target.matches('select[name=birthMonth]')) { group.querySelector('input[name=birthYear]')?.focus(); group.dispatchEvent(new Event('input', { bubbles: true })); }
  });
  root.addEventListener('change', async event => {
    { const box = event.target.closest?.('[data-push-quiet]'); if (box) { const now = pushUi.quiet ?? { from: 22, to: 8 }, next = box.dataset.pushQuiet === 'on' ? box.checked ? now : null : { ...now, [box.dataset.pushQuiet]: Number(box.value) }; if (next && next.from === next.to) next.to = (next.to + 1) % 24; await setPushQuiet(next); return; } }
    { const box = event.target.closest?.('[data-push-category-set]'); if (box) { await setPushCategory(box.dataset.pushCategorySet, Boolean(box.checked)); return; } }
    const officialSection = event.target.closest?.('[data-official-section]');
    if (officialSection) { store.getState().ui.officialSection = officialSection.value; render(store.getState(), store.getLastSaved()); root.querySelector('[data-official-section]')?.focus?.({ preventScroll: true }); return; }
    const appointSelect = event.target.closest?.('[data-appoint-select]');
    if (appointSelect) { const slot = appointSelect.closest('.pp-slot'); const key = `${appointSelect.dataset.appointSelect}|${appointSelect.value}`; slot.querySelectorAll('.pp-cand').forEach(pick => { pick.hidden = pick.dataset.cand !== key; }); const go = slot.querySelector('[data-appoint-from],[data-official-appoint]'); if (go) { const blocked = appointSelect.selectedOptions[0]?.dataset.blocked === '1'; go.disabled = blocked; go.toggleAttribute('aria-disabled', blocked); } return; }
    const dpCountry = event.target.closest?.('[data-dp-country]');
    if (dpCountry) { for (const flagBox of dpCountry.closest('label')?.querySelectorAll('[data-dp-flag-for]') ?? []) flagBox.hidden = flagBox.dataset.dpFlagFor !== dpCountry.value; return; }
    const peopleSelect = event.target.closest?.('[data-people-select]');
    if (peopleSelect) { const ui = store.getState().ui; ui[{ filter: 'peopleFilter', office: 'peopleOffice', list: 'peopleList', bond: 'peopleBond' }[peopleSelect.dataset.peopleSelect] ?? 'peopleSort'] = peopleSelect.value; const keep = window.scrollY; render(store.getState(), store.getLastSaved()); window.scrollTo(0, keep); return; }
    const actSelect = event.target.closest?.('[data-activity-filter-select]');
    if (actSelect) { const ui = store.getState().ui; ui.activityFilter = { ...(ui.activityFilter ?? {}), [actSelect.dataset.activityFilterSelect]: actSelect.value || null }; const keep = window.scrollY; render(store.getState(), store.getLastSaved()); window.scrollTo(0, keep); return; }
    const dashSelect = event.target.closest?.('[data-dash-select]');
    if (dashSelect && /^dash[A-Za-z]+$/.test(dashSelect.dataset.dashSelect) && dashSelect.dataset.dashSelect in territory) { const keep = window.scrollY; territory[dashSelect.dataset.dashSelect] = dashSelect.value; saveViews(); render(store.getState(), store.getLastSaved()); window.scrollTo?.(0, keep); return; }
    if (event.target.closest?.('[data-life-found-form]') && event.target.type !== 'file') { paintFoundPreview(); rememberFoundForm(); }
    for (const handler of changeHandlers) handler(event);   // the handlers registered above (onChange), in the order they were written
    guided(event, 'onGuideEvent');
    // Risultati per territorio: choosing a Region, a Province or the order redraws the page at once (a new Region clears the Province).
    if (event.target.matches?.('[data-territory-region],[data-territory-province],[data-territory-sort]')) { const form = event.target.closest('form'); if (event.target.matches('[data-territory-region]') && form?.province) form.province.value = ''; form?.requestSubmit(); return; }
    // Vita interna: the description of the chosen way of changing the name sits apart from the menu (which shows only the short names)
    if (event.target.matches?.('[data-rename-style]')) { for (const item of root.querySelectorAll('[data-rename-detail]')) item.hidden = item.dataset.renameDetail !== event.target.value; return; }
    // The priority of a promise: recorded at once (at most two at the top).
    if (event.target.matches?.('[data-promise-priority]')) { try { store.setPromisePriority(event.target.dataset.promisePriority, event.target.value); playSound('confirm'); } catch (error) { playSound('failure'); store.getState().ui.toast = notices.important(error.message); render(store.getState(), store.getLastSaved()); } return; }
    // The dialog's option survives a redraw while the confirmation is open.
    if (pendingConfirm && event.target.matches?.('[data-confirm-option]')) { pendingConfirm.optionChecked = Boolean(event.target.checked); return; }
    const field=event.target;
    if (field.name === 'professionChoice') { chooseProfession(field); return; }
    // the gender of the wizard redraws the avatar at once on the base of that gender
    // the start date (day, month, year): the draft, the chips and the note follow at once; the screen does not move and the select keeps the focus
    if (wizard && ['startDay', 'startMonth', 'startYear'].includes(field.name) && field.closest?.('.career-wizard')) { syncWizardDraft(); const body = root.querySelector?.('.wizard-body'), top = body?.scrollTop ?? 0; render(store.getState(), store.getLastSaved()); const after = root.querySelector?.('.wizard-body'); if (after) after.scrollTop = top; root.querySelector?.(`.career-wizard [name="${field.name}"]`)?.focus?.({ preventScroll: true }); return; }
    if (wizard && field.name === 'gender' && field.closest?.('.career-wizard')) { syncWizardDraft(); render(store.getState(), store.getLastSaved()); root.querySelector?.('.career-wizard [name="gender"]')?.focus?.({ preventScroll: true }); return; }
    // The check box of the weekly pop-up is the «Popup notizie settimanali» setting itself (saved for the signed-in account): it switches the automatic pop-ups off or on at once; the one on screen
    // stays readable and closes as usual; the news keep being made and kept.
    if (field.matches?.('[data-news-popup-optout]')) {
      const off = Boolean(field.checked);
      settings = saveSetting('newsPopup', off ? 'off' : 'on', settingsScope());
      if (!off) newsPopupHoldWeek = store.getState().game?.week?.index ?? null;
      render(store.getState(), store.getLastSaved());
      root.querySelector?.('[data-news-popup-optout]')?.focus?.({ preventScroll: true });
      return;
    }
    if (field.matches?.('[data-government-program-form] input[name="priorities"]')) { syncProgramForm(field.form); return; }
    // The campaign's selects: the choice is kept for the next redraws (another electoral model restarts the roles).
    const campaignPick = field.matches?.('[data-campaign-setup]') ? `setup.${field.dataset.campaignSetup}` : CAMPAIGN_PICKS.find(([selector]) => field.matches?.(selector))?.[1];
    if (campaignPick) { const current = store.getState(); const values = { ...campaignChoices(current), [campaignPick]: field.value }; if (campaignPick === 'setup.electionType') { delete values['setup.role']; delete values['setup.electionId']; } store.setCampaignPicks({ key: campaignKey(current), values }); }
    if (field.matches('[data-catalog-filter]')) {
      catalog[field.dataset.catalogFilter]=field.value;
      if (field.dataset.catalogFilter.startsWith('party')) catalog.partyPage=1;
      if (field.dataset.catalogFilter.startsWith('politician')) catalog.politicianPage=1;
      updateCatalog(); return;
    }
    if (field.matches('[data-campaign-setup="electionType"]')) {
      const type=field.value;
      const options={comunale:[['sindaco','Sindaco'],['consigliere','Consigliere']],regionale:[['presidente','Presidente di Regione'],['consigliere','Consigliere regionale']],politiche:[['deputato','Deputato'],['senatore','Senatore'],['uninominale','Collegio uninominale simulato']],europee:[['eurodeputato','Eurodeputato']]};
      const role=root.querySelector('[data-campaign-setup="role"]');
      if(role) role.innerHTML=(options[type]??options.comunale).map(([id,label])=>`<option value="${id}">${label}</option>`).join('');
      const band=root.querySelector('.municipality-band-field'); if(band) band.hidden=type!=='comunale';
      const help=root.querySelector('[data-campaign-model-help]');
      if(help) help.innerHTML=`${ELECTION_MODELS[type].strategy} · <a href="${ELECTION_MODELS[type].referenceUrl}" target="_blank" rel="noopener noreferrer">${ELECTION_MODELS[type].referenceName} ↗</a>`;
      return;
    }
    if (logoEditor && field.matches('[data-logo-edit]')) {
      const key = field.dataset.logoEdit;
      if (key === 'ratio') logoEditor.ratio = field.value;
      else if (key === 'transparent') logoEditor.transparent = Boolean(field.checked);
      else logoEditor[key] = Number(field.value);
      if (['ratio', 'transparent'].includes(key)) render(store.getState(), store.getLastSaved());
      refreshWizardLogoPreview();
      return;
    }
    if (field.matches('[data-news-category-pick]')) { views.newsCategory = field.value; saveViews(); render(store.getState(), store.getLastSaved()); return; }
    if (field.matches('[data-news-outlet-pick]')) { views.newsOutlet = field.value; saveViews(); render(store.getState(), store.getLastSaved()); return; }
    if (field.matches('[data-view-filter-text]')) { views.filters[field.dataset.viewFilterText] = field.value.slice(0, 60); saveViews(); render(store.getState(), store.getLastSaved()); return; }
    if (field.matches('[data-territory-level-select]')) { territory.level = field.value; territory.localSection = null; territory.localSeat = null; saveViews(); render(store.getState(), store.getLastSaved()); root.querySelector('[data-territory-level-select]')?.focus({ preventScroll: true }); return; }
    if (field.matches('[data-territory-region-select]')) { territory.region = field.value; saveViews(); render(store.getState(), store.getLastSaved()); root.querySelector('[data-territory-region-select]')?.focus({ preventScroll: true }); return; }
    if (field.matches('[data-territory-measure-select]')) { territory.measure = field.value; render(store.getState(), store.getLastSaved()); return; }
    if (field.matches('[data-view-filter-select]')) {
      views.filters[field.dataset.viewFilterSelect] = field.value;
      // the territory chosen to found a committee is a chain: a new region clears the province and the comune, a new province the comune
      if (field.dataset.viewFilterSelect === 'found-region') { delete views.filters['found-unit']; delete views.filters['found-municipality']; }
      if (field.dataset.viewFilterSelect === 'found-unit') delete views.filters['found-municipality'];
      saveViews(); render(store.getState(), store.getLastSaved()); return;
    }
    if (field.matches('[data-local-search]')) { territory.localQuery = field.value.slice(0, 60); saveViews(); render(store.getState(), store.getLastSaved()); return; }
    if (field.matches('[data-hemi-filter]')) { views.hemicycle[field.dataset.hemiFilter] = field.dataset.hemiFilter === 'q' ? field.value.slice(0, 60) : field.value; views.hemicycle.limit = 40; if (field.dataset.hemiFilter === 'vote') views.hemicycle.selected = null; saveViews(); render(store.getState(), store.getLastSaved()); return; }
    if (field.matches('[data-admin-chamber]')) { admin.chamber = field.value; admin.listPage = 1; render(store.getState(), store.getLastSaved()); return; }
    if (field.matches('[data-real-law-filter]') && field.dataset.realLawFilter !== 'query') { realLaws[field.dataset.realLawFilter] = field.value; realLaws.page = 1; render(store.getState(), store.getLastSaved()); return; }
    if (field.matches('[data-wizard-logo-upload]') && wizard) {
      const file = field.files?.[0]; if (!file) return;
      try {
        wizard.partyLogoBlob = (await prepareLogo(file)).blob;
        wizard.partyLogoBlob.name = file.name;
        if (wizard.partyLogoPreview?.startsWith?.('blob:')) URL.revokeObjectURL(wizard.partyLogoPreview);
        wizard.partyLogoPreview = URL.createObjectURL(wizard.partyLogoBlob);
        await openLogoEditor(wizard.partyLogoBlob, 'wizard', file.name);
        wizard.partyLogoError = '';
        paintLogoEditor();
        refreshWizardLogoPreview();
        updateWizardLogo();
      } catch (error) { wizard.partyLogoError = error.message; syncWizardDraft(); render(store.getState(), store.getLastSaved()); }
      return;
    }
    if (field.matches('[data-life-logo-upload]')) {
      const file = field.files?.[0]; if (!file) return;
      const box = root.querySelector('[data-life-logo-preview]'), error = root.querySelector('[data-life-logo-error]');
      try {
        const prepared = await prepareLogo(file);
        clearFoundLogo();
        foundLogo = { blob: prepared.blob, name: file.name, preview: URL.createObjectURL(prepared.blob) };
        if (box) { box.hidden = false; box.querySelector('img').src = foundLogo.preview; }
        if (error) error.textContent = '';
      } catch (failure) { clearFoundLogo(); field.value = ''; if (box) box.hidden = true; if (error) error.textContent = failure.message; }
      return;
    }
    if (field.matches('[data-menu-import]')) {
      const file = field.files?.[0]; if (!file) return;
      field.value = '';
      // The complete archive (.zip): checked whole (manifest, checksums, save, logos, photo) and shown before anything is replaced.
      let head = null;
      try { head = new Uint8Array(await file.slice(0, 4).arrayBuffer()); } catch { head = null; }
      if (head && head[0] === 0x50 && head[1] === 0x4b) {
        let analysis;
        const archives = await careerArchiveApi(), photos = await photoStoreApi();
        try { analysis = await archives.analyzeCareerArchive(file, { validPhoto: photos.validPhoto, validSave: save => store.canImport(save) }); }
        catch (error) { menu.error = `${error.message} La partita in corso non è stata toccata.`; render(store.getState(), store.getLastSaved()); return; }
        if (!analysis.ok) { menu.error = `Archivio rifiutato: ${analysis.errors.slice(0, 3).join(' ')} La partita in corso non è stata toccata.`; render(store.getState(), store.getLastSaved()); return; }
        const c = analysis.career ?? {};
        const details = [`Carriera: ${c.name || '—'}${c.player ? ` · ${c.player}` : ''}`, `Data di gioco: ${c.gameDate ?? '—'} · settimana ${c.week ?? '—'}`, `Loghi: ${analysis.logos ? `${analysis.logos.counts.new} nuovi, ${analysis.logos.counts.same} già presenti` : 'nessuno nell’archivio'}`, `Foto dell’avatar: ${analysis.photo ? 'sì (resta solo su questo dispositivo)' : 'no'}`, ...analysis.warnings, ...(store.hasCareer() && store.hasUnsavedChanges() ? ['La partita in corso ha modifiche non salvate: verrà salvata in uno slot prima dell’importazione.'] : [])];
        confirmThen({ title: 'Importare questo archivio?', body: `«${file.name}» è stato controllato per intero (file, dimensioni e SHA-256). ${store.hasCareer() ? 'La carriera dell’archivio sostituirà quella in corso, che resta nei salvataggi.' : ''}`, details, confirmLabel: 'Importa' }, async () => {
          try {
            if (!enginesReady()) await loadEngines();
            await store.preserveCurrent();
            const report = await archives.applyCareerArchive(analysis, { store, photos });
            menu.open = false; menu.error = ''; playSound('success');
            store.getState().ui.toast = `Archivio importato${report.logos.imported ? ` con ${report.logos.imported} loghi` : ''}${report.photo ? ' e la foto dell’avatar' : ''}.${report.problems.length ? ` ${report.problems.join(' ')}` : ''}`;
            if (report.logos.imported) refreshLogoScope?.();
            await enterHome();
          } catch (error) { menu.error = `${error.message} La partita in corso non è stata toccata.`; render(store.getState(), store.getLastSaved()); }
        });
        return;
      }
      let text;
      try { text = await file.text(); } catch { menu.error = 'Il file non si può leggere: scegli di nuovo il salvataggio JSON. La partita in corso non è stata toccata.'; render(store.getState(), store.getLastSaved()); return; }
      if (!String(text).trim()) { menu.error = 'Il file è vuoto: scegli un salvataggio esportato dal gioco. La partita in corso non è stata toccata.'; render(store.getState(), store.getLastSaved()); return; }
      const run = async () => {
        try { if (!enginesReady()) await loadEngines(); await store.preserveCurrent(); store.importGame(text, 'Partita importata'); menu.open = false; menu.error = ''; playSound('success'); await enterHome(); }
        catch (error) { menu.error = (error instanceof SyntaxError ? 'Il file non è un salvataggio leggibile.' : error.message) + ' La partita in corso non è stata toccata.'; render(store.getState(), store.getLastSaved()); }
      };
      if (store.hasCareer()) { confirmThen({ title: 'Importare questa partita?', body: `La partita del file «${file.name}» sostituirà quella in corso.`, details: [store.hasUnsavedChanges() ? 'La partita in corso ha modifiche non salvate: verrà salvata in uno slot prima dell’importazione.' : 'La partita in corso resta nei tuoi salvataggi (e online, se hai un account).'], confirmLabel: 'Importa' }, run); return; }
      await run(); return;
    }
    if (field.matches('[data-admin-import]')) {
      const file = field.files?.[0]; if (!file) return;
      field.value = '';
      const text = await file.text();
      confirmThen({ kicker: 'AREA AMMINISTRATIVA', title: 'Sostituire l’archivio amministrativo?', body: `Le correzioni di questo browser verranno sostituite da quelle del file «${file.name}»${isAdminVerified() ? ' e pubblicate per tutti i giocatori' : ''}. Esporta prima l’archivio attuale se vuoi conservarlo.`, confirmLabel: 'Importa e sostituisci', tone: 'danger' }, () => { try { importAdminArchive(text); adminDone('Archivio importato e applicato.'); } catch (error) { admin.message = error.message || 'Importazione non riuscita.'; } });
      return;
    }
    if (field.matches('[data-wizard-party-facet]')) { syncWizardDraft(); wizard.partyListLimit=12; render(store.getState(),store.getLastSaved()); return; }
    if (field.matches('[data-wizard-party-filter]')) { syncWizardDraft(); wizard.partyListLimit=12; preserveFocusRender('[data-wizard-party-filter]'); return; }
    // Another region (or province) means another list of comuni: the choice starts again there.
    if (field.matches('[data-wizard-region]') && wizard) { Object.assign(wizard, wizardRegion(field.value)); render(store.getState(), store.getLastSaved()); return; }
    if (field.matches('[data-wizard-unit]') && wizard) { wizard.territorialUnit = field.value; wizard.municipalityLimit = 40; render(store.getState(), store.getLastSaved()); return; }
    if (field.matches('[data-logo-file]')) { const file = field.files?.[0]; field.value = ''; if (file) await stageLogoFile(file); return; }
    if (field.matches('[data-logo-import-file]')) { const file = field.files?.[0]; field.value = ''; if (file) await reviewLogoArchive(file); return; }
    if (field.matches('input[name="logo-import-policy"]') && logoCatalog.archive.plan) { logoCatalog.archive.plan.policy = field.value; redrawLogos(); return; }
    if (field.matches('[data-logo-import-decision]') && logoCatalog.archive.plan) { const id = field.dataset.logoImportDecision; if (field.value) logoCatalog.archive.plan.decisions[id] = field.value; else delete logoCatalog.archive.plan.decisions[id]; return; }
  });
  // In the logo catalog an image (or an address) can be pasted from the clipboard, or dropped on the page of the selected party.
  root.addEventListener('paste', event => {
    if (menu.view !== 'loghi' || !logoCatalog.selectedId) return;
    const file = [...(event.clipboardData?.files ?? [])].find(item => item.type.startsWith('image/'));
    if (file) { event.preventDefault(); stageLogoFile(file); return; }
    if (event.target.matches?.('[data-logo-url]')) { const text = event.clipboardData?.getData('text')?.trim(); if (text) { event.preventDefault(); event.target.value = text; stageLogoUrl(text); } }
  });
  // The map of the wizard with the keyboard: arrows to move, Enter or Space to choose (ui/wizard-map.js).
  root.addEventListener('keydown', event => {
    const area = event.target.closest?.('.wz-area'); if (!area || !wizard) return;
    if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); area.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 0 })); }
    else if (moveOnMap(area, event.key)) event.preventDefault();
  });
  root.addEventListener('dragover', event => { if (menu.view === 'loghi' && event.target.closest?.('[data-logo-drop]')) event.preventDefault(); });
  root.addEventListener('drop', event => {
    if (menu.view !== 'loghi' || !event.target.closest?.('[data-logo-drop]')) return;
    event.preventDefault();
    const file = event.dataTransfer?.files?.[0];
    if (file) stageLogoFile(file);
  });
  root.addEventListener('click', event => {
    const more = event.target.closest('[data-catalog-more]')?.dataset.catalogMore;
    if (more) { catalog[more]++; updateCatalog(); }
  });
  // While a week is being closed the store emits several times (the week, the toast, the save); the screen is drawn ONCE at the end of the advance (runNow), not after each emit.
  store.subscribe((state, lastSaved) => { if (renderHold) { renderSkipped = true; return; } render(state, lastSaved); });
  // The pages are separate modules loaded when needed (ui/lazy-views.js): a module that arrives redraws the page, and with a career open the rest are fetched in the background.
  setLazyRender(softRender);
  let prefetchStarted = false;
  const warmPages = () => prefetchViews().then(() => import('./warm-up.js?v=20261228-2')).then(module => module.warmUp()).catch(() => { /* asked for by their own pages */ });
  const careerOpen = state => Boolean(state.game && state.career?.status && state.career.status !== 'demo');
  store.subscribe(state => { if (!prefetchStarted && careerOpen(state)) { prefetchStarted = true; warmPages(); } });
  if (careerOpen(store.getState())) { prefetchStarted = true; warmPages(); }
  // The rewards of time played: the clock counts only with a career open, the page in the foreground and this tab holding the lease; the page «Ricompense» is patched live, not drawn again every second.
  // Advertising: Appodeal (the active provider; the InMobi code below is legacy and never resolved; the website never shows any). Everything is OFF until the remote configuration (Worker, GET /api/ads/config) turns a format on and delivers the Account ID; the safe
  // defaults of data/ads-config.js apply when it cannot be read. The banner follows the page (secondary pages only), the interstitial follows the closing of a week (data/repositories/ads-manager.js).
  // The native push notifications (core/push-client.js, Worker: worker-push.js). Only the installed app loads the module; the website has no push. The permission of the system is NEVER asked at the start:
  // only the button «Attiva le notifiche» of Impostazioni asks it. A tap on a notification opens the page of the event (also from a closed app); a message received while the game is open is shown once, in the game.
  const pushUi = { supported: false, signedIn: false, loaded: false, available: false, enabled: false, permission: 'prompt', categories: {}, quiet: null, devices: 0, list: [], busy: false, message: '', at: 0 };
  let pushApi = null;
  setPushSnapshot(() => (isNativeApp() ? pushUi : null));
  const refreshPush = async ({ redraw = true } = {}) => {
    if (!pushApi) return;
    pushUi.at = Date.now();
    try { const state = await pushApi.pushState(); Object.assign(pushUi, state, { list: pushApi.PUSH_CATEGORY_LIST, loaded: true }); } catch { pushUi.loaded = true; }
    if (redraw) render(store.getState(), store.getLastSaved());
  };
  const showMultiplayer = async inCareer => {
    await import('./multiplayer-page.js?v=20261228-2');
    if (inCareer) { menu.open = false; menu.view = 'home'; setHash('multiplayer'); await ensurePageData('multiplayer'); store.getState().ui.activePage = 'multiplayer'; }
    else { menu.open = true; menu.view = 'multiplayer'; }
  };
  // The same way in for the notice of the Home: it does not need the phone, nor the permission of its notifications.
  const openMpNews = async route => {
    const { setPendingRoute } = await import('../core/push-client.js?v=20261228-2');
    setPendingRoute(route); mpNews.forget(); await showMultiplayer(!menu.open); render(store.getState(), store.getLastSaved());
  };
  const openPushRoute = async route => {
    const target = pushApi?.parseRoute?.(route);
    if (!target) return;
    // session expired or not signed in: the sign-in comes first, the route waits (it is taken by the page once the player is signed in)
    if (!currentAccount()) { menu.open = true; menu.view = 'account'; account.error = 'Accedi per aprire la notifica: poi ti porto alla partita.'; menu.reveal = true; render(store.getState(), store.getLastSaved()); return; }
    if (target.page === 'impostazioni') pushApi.takePendingRoute();
    const inCareer = Boolean(store.getState().game) && !gateOf();
    if (target.page === 'multiplayer') await showMultiplayer(inCareer);
    else if (target.page === 'impostazioni') { if (inCareer) { menu.open = false; setHash('impostazioni'); await ensurePageData('impostazioni'); } else { menu.open = true; menu.view = 'impostazioni'; } }
    render(store.getState(), store.getLastSaved());
  };
  const runPushAction = async action => {
    if (!pushApi || pushUi.busy) return;
    const hooks = { onForeground: n => { store.getState().ui.toast = [n.title, n.body].filter(Boolean).join(' · '); render(store.getState(), store.getLastSaved()); }, openRoute: openPushRoute };
    pushUi.busy = true; pushUi.message = ''; render(store.getState(), store.getLastSaved());
    try {
      if (action === 'enable') { Object.assign(pushUi, await pushApi.enablePush(hooks), { list: pushApi.PUSH_CATEGORY_LIST, loaded: true }); pushUi.message = 'Notifiche attivate su questo telefono.'; }
      else if (action === 'disable') { Object.assign(pushUi, await pushApi.disablePush(), { list: pushApi.PUSH_CATEGORY_LIST, loaded: true }); pushUi.message = 'Notifiche disattivate su questo telefono.'; }
      else if (action === 'test') { const result = await pushApi.sendTestPush(); pushUi.message = result.delivered ? 'Notifica di prova inviata: dovrebbe arrivare tra pochi secondi.' : 'Il servizio non ha potuto consegnare la prova (invio non ancora configurato o telefono non registrato).'; }
      else if (action === 'refresh') await refreshPush({ redraw: false });
    } catch (error) { pushUi.message = error.message; await refreshPush({ redraw: false }); }
    pushUi.busy = false; render(store.getState(), store.getLastSaved());
  };
  const setPushQuiet = async quiet => {
    if (!pushApi || pushUi.busy) return;
    pushUi.quiet = quiet; pushUi.busy = true; render(store.getState(), store.getLastSaved());
    try { Object.assign(pushUi, await pushApi.setPushQuiet(quiet), { list: pushApi.PUSH_CATEGORY_LIST, loaded: true }); pushUi.message = ''; } catch (error) { pushUi.message = error.message; await refreshPush({ redraw: false }); }
    pushUi.busy = false; render(store.getState(), store.getLastSaved());
  };
  const setPushCategory = async (id, value) => {
    if (!pushApi || pushUi.busy) return;
    pushUi.categories = { ...pushUi.categories, [id]: value }; pushUi.busy = true; render(store.getState(), store.getLastSaved());
    try { Object.assign(pushUi, await pushApi.setPushCategory(id, value), { list: pushApi.PUSH_CATEGORY_LIST, loaded: true }); pushUi.message = ''; } catch (error) { pushUi.message = error.message; await refreshPush({ redraw: false }); }
    pushUi.busy = false; render(store.getState(), store.getLastSaved());
  };
  if (isNativeApp()) import('../core/push-client.js?v=20261228-2').then(async module => {
    pushApi = module;
    const hooks = { onForeground: n => { store.getState().ui.toast = [n.title, n.body].filter(Boolean).join(' · '); render(store.getState(), store.getLastSaved()); }, openRoute: openPushRoute };
    await module.initPush(hooks);
    // a notification that opened the app from a closed state: the route was kept; it is followed once the page is ready
    if (module.hasPendingRoute() && currentAccount()) { const target = module.parseRoute(globalThis.sessionStorage?.getItem('politicando.push.route.v1')); if (target) openPushRoute(globalThis.sessionStorage.getItem('politicando.push.route.v1')); }
    await refreshPush({ redraw: false });
  }).catch(() => {});
  // The invitation to review the game on Google Play (data/repositories/review-prompt.js): Android app only, once for each installation, after enough use, in a quiet moment (after the weekly report is closed).
  // Only the installed app asks for a review: the web never fetches the module.
  let reviewPrompt = null;
  if (isNativeApp()) import('../data/repositories/review-prompt.js?v=20261228-2').then(({ createReviewPrompt }) => {
    reviewPrompt = createReviewPrompt({ platform: () => { const ua = globalThis.navigator?.userAgent ?? ''; return /Android/i.test(ua) ? 'android' : /iPhone|iPad|iPod/i.test(ua) || globalThis.Capacitor?.getPlatform?.() === 'ios' ? 'ios' : null; } });
    reviewPrompt.noteLaunch();
  }).catch(() => {});
  let reviewCard = null;
  // A quiet moment: a career in the open and nothing else asking for attention (a scene, the night, a campaign running, the wizard, a menu or dialog, the weekly report, a news popup, a celebration, the guided tutorial on screen).
  // Before: the first-run tour had to be marked «done» and any campaign object (also a finished one) counted as busy: a player who never saw the tour (login on a new device, «Inizia senza account», an old save) or who had
  // played a campaign never had a quiet moment, so the invitation never came.
  const quietNow = () => { const state = store.getState(); return Boolean(state.game && !state.scene && !state.night && state.campaign?.status !== 'active' && !wizard && !menu.open && !pendingConfirm && !reportOpen && !newsPopup && !pendingCelebration(state.game) && !root.querySelector?.('[data-tutorial-card]')); };
  const offerReview = () => {
    if (reviewCard || !reviewPrompt?.due({ quiet: quietNow(), weeks: store.getState().game?.week?.index ?? 0 }) || !reviewPrompt.markShown()) return;   // recorded as shown BEFORE the card appears
    let watch = null;
    reviewCard = { setQuiet() {} };   // (a placeholder while the card module arrives: only one invitation at a time)
    import('./review-card.js?v=20261228-2').then(({ mountReviewCard }) => {
      reviewCard = mountReviewCard({ url: reviewPrompt.url, platform: reviewPrompt.platform(), onAnswer: answer => { reviewPrompt.markAnswered(answer); clearInterval(watch); reviewCard = null; } });
      // the card is only there in a quiet moment: it hides while a scene, a vote, the night, a dialog or a menu is on and comes back after (it never blocks the game)
      watch = setInterval(() => reviewCard?.setQuiet(quietNow()), 800);
    }).catch(() => { reviewCard = null; });
  };
  // The invitation is also looked for when the game changes (the week goes by without the weekly report, a career is opened that already has enough weeks), not only when the report is closed: at most once every few seconds.
  { let last = 0; store.subscribe(() => { const now = Date.now(); if (reviewCard || now - last < 4000) return; last = now; setTimeout(() => offerReview(), 1200); }); }
  // for the checks: why the invitation is or is not due right now
  globalThis.__reviewStatus = () => ({ quiet: quietNow(), weeks: store.getState().game?.week?.index ?? 0, store: reviewPrompt?.state() ?? null, due: reviewPrompt?.due({ quiet: quietNow(), weeks: store.getState().game?.week?.index ?? 0 }) ?? false, shown: Boolean(reviewCard), parts: { game: Boolean(store.getState().game), scene: Boolean(store.getState().scene), night: Boolean(store.getState().night), campaign: store.getState().campaign?.status ?? null, wizard: Boolean(wizard), menu: Boolean(menu.open), confirm: Boolean(pendingConfirm), report: Boolean(reportOpen), news: Boolean(newsPopup), celebration: Boolean(pendingCelebration(store.getState().game)), tutorial: Boolean(root.querySelector?.('[data-tutorial-card]')) } });
  // The reminder of the promises: after a week is closed, in a quiet moment, with no other card on screen; each reminder is written in the log first (never repeated).
  let reminderCard = null;
  const offerReminder = () => {
    if (reminderCard || reviewCard || !quietNow() || store.getState().game?.status === 'ended') return;
    const items = store.promiseReminders();
    if (!items.length) return;
    store.markPromisesReminded();
    let watch = null;
    reminderCard = { setQuiet() {} };
    import('./promise-reminder.js?v=20261228-2').then(({ mountReminderCard }) => {
      reminderCard = mountReminderCard({ items, onAnswer: answer => { clearInterval(watch); reminderCard = null; if (answer === 'open') { const hub = items.every(item => item.source === 'impegno') ? ['carriera', 'impegni'] : ['elezioni', 'programma']; views.tabs[hub[0]] = { value: hub[1], context: sectionContext(hub[0], store.getState()) }; saveViews(); setHash(hub[0]); ensurePageData(hub[0]).finally(() => render(store.getState(), store.getLastSaved())); } } });   // the real Programme tab of the Elections hub (it used to open the hub on whatever tab was current)
      watch = setInterval(() => reminderCard?.setQuiet(quietNow()), 800);
    }).catch(() => { reminderCard = null; });
  };
  globalThis.__offerReminder = offerReminder;
  const nativePlatform = isNativeApp() ? (/Android/i.test(globalThis.navigator?.userAgent ?? '') ? 'android' : /iPhone|iPad|iPod/i.test(globalThis.navigator?.userAgent ?? '') || globalThis.Capacitor?.getPlatform?.() === 'ios' ? 'ios' : null) : null;
  // Android app: Appodeal (Debug is always TEST: see data/ads-config.js and the native plugin); iOS app (1.0.4+): the same Appodeal bridge (Swift, plugins/appodeal-ads/ios; simulators and Debug builds are always TEST); the website: nothing (no plugin, every call answers «not available»).
  const androidApp = nativePlatform === 'android';
  if (nativePlatform === 'ios') globalThis.document?.documentElement?.classList.add('platform-ios');   // the iPad layout reserves the banner's room in theme.css (the iPhone shares the phone layout with Android)
  const adsApp = androidApp || (nativePlatform === 'ios' && IOS_APPODEAL_ENABLED);   // the app that carries Appodeal: Android since 1.0.5, iOS since 1.0.4 (ios)
  // The thank-you reward of the update (core/welcome-reward.js): only in the native releases of the promotion (Android 1.0.6 build 7 and 1.0.7 build 8, iOS 1.0.2 build 3 and 1.0.3 build 4; never on the web, the TEST site or a Debug build),
  // once per pair installation + user, credited when a career is open in a quiet moment, then told in its own window. The ledger is marked only after the credit.
  {
    const welcome = { info: undefined, busy: false };
    const buildInfo = async () => {
      if (!nativePlatform) return null;
      if (nativePlatform === 'ios') return buildInfoFromUserAgent(globalThis.navigator?.userAgent ?? '');
      try { const out = await globalThis.Capacitor?.Plugins?.AppodealAds?.buildInfo?.(); return out ? { platform: 'android', version: String(out.version ?? ''), build: String(out.build ?? ''), debug: out.debug !== false } : null; } catch { return null; }
    };
    const settle = async () => {
      if (MATCH || welcome.busy || !nativePlatform) return;
      welcome.busy = true;
      try {
        if (welcome.info === undefined) welcome.info = await buildInfo();
        const entry = welcomeEntry({ info: welcome.info, user: account.user?.username ?? null });
        if (!entry || entry.status === 'credited') return;
        const s = store.getState();
        if (!store.hasCareer() || wizard || s.night || s.scene || menu.open || pendingConfirm || document.querySelector('.welcome-reward')) return;
        const user = account.user?.username ?? null;
        if (user) {
          const { ACCOUNT_REWARD, accountStep, settleAccountAnswer } = await import('../core/welcome-account.js?v=20261228-2');
          const step = accountStep({ key: entry.key, user });
          const answer = await accountApi.claimCommunityReward(ACCOUNT_REWARD, s.career?.id ?? null, entry.key.split('|')[1]).catch(() => null);
          const verdict = settleAccountAnswer({ key: entry.key, answer, guestKey: step.action === 'bind' ? step.guestKey : null, user });
          if (verdict !== 'credit') return;
        }
        const out = store.creditWelcomeReward(entry.key);
        if (!out) return;   // this career already had it: the reward waits for a career of this pair that has not
        markWelcomeCredited({ key: entry.key, careerId: out.careerId });
        showWelcomeReward();
      } finally { welcome.busy = false; }
    };
    welcomeHook = () => { if (nativePlatform) setTimeout(() => { settle().catch(() => {}); }, 1200); };
  }
  // Rewarded, banner and interstitial are all live (1.0.5): resolveAppodeal enables every format by default once APPODEAL_MODE is
  // 'production' and APPODEAL_PRODUCTION_AUTHORIZED is true (data/ads-config.js); the Worker's /api/account/ads/config carries no
  // `appodeal` block of its own: the kill switch (Worker variable APPODEAL_CONFIG, ads-config.js appodealKillSwitch). A missing or offline answer never disables a format by accident —
  // it only ever narrows what the local defaults allow (a remote reply can switch a format OFF, never on), and the last answer received is kept for a week (lastAdsAnswer).
  // iOS and the web: the same adapter, switched OFF (no plugin, mode 'off'): nothing is requested, no format is ever available
  // The kill switch of Appodeal (Worker variable APPODEAL_CONFIG, served under `appodeal`): the LAST answer is kept in this browser for a week, so that a format switched off stays off when the app opens offline. It can only
  // switch things off; with no answer ever received, the local defaults hold (every format of the production mode).
  const ADS_KILL_KEY = 'politicando.ads-kill.v1', ADS_KILL_MAX_AGE = 7 * 86_400_000;
  const lastAdsAnswer = () => { try { const saved = JSON.parse(globalThis.localStorage?.getItem(ADS_KILL_KEY) ?? 'null'); return saved && Date.now() - saved.at >= 0 && Date.now() - saved.at < ADS_KILL_MAX_AGE && saved.appodeal && typeof saved.appodeal === 'object' ? { appodeal: saved.appodeal } : null; } catch { return null; } };
  const adMob = createAppodealAdapter({ config: adsApp ? resolveAppodeal(lastAdsAnswer(), APPODEAL_MODE, nativePlatform) : resolveAppodeal(null, 'off') });
  const adsManager = createAdsManager({ adapter: adMob, autoAdsSuppressed: () => entitlements.isAdFree(), policy: () => adMob.ids.interstitialPolicy, ...(adsApp ? { pages: APPODEAL_BANNER_PAGES, bannerDelayMs: APPODEAL_BANNER.delayMs, bannerMinGapMs: APPODEAL_BANNER.minGapMs, bannerMaxSessionMs: APPODEAL_BANNER.maxSessionMs, mrecPages: APPODEAL_MREC_PAGES, mrecPolicy: APPODEAL_MREC } : {}) });
  // In-app purchases (Android: Google Play Billing, iOS: StoreKit 2, both through plugins/politicando-billing; the Worker verifies and grants everything). Entitlements are asked in ONE place (core/entitlements.js):
  // Ad-Free switches the automatic ads off (ads-manager), Archive Plus adds 5 manual slots (core/storage.js), the wardrobe and accessories unlock the new avatar items (core/avatar.js).
  setPremiumGate(key => entitlements.has(key));
  setModeRights(key => Boolean(MATCH) || entitlements.has(key));   // the two special modes: every new career asks here (store.createCareer)
  setGrantGate((field, id) => entitlements.hasItem(`avatar-${field}-${id}`), () => entitlements.seasonOn());
  globalThis.addEventListener?.('politicando:season-art', () => render(store.getState(), store.getLastSaved()));
  setSlotBonus(() => entitlements.slotBonus());
  entitlements.load(currentAccount()?.username ?? null);
  const billing = createBillingService({
    plugin: globalThis.Capacitor?.Plugins?.PoliticandoBilling ?? { connect: async () => ({ ok: false }), queryProducts: async () => ({ products: [], unavailable: [] }), purchase: async () => ({ state: 'ERROR', purchases: [] }), queryPurchases: async () => ({ purchases: [] }), acknowledge: async () => ({ ok: false }), consume: async () => ({ ok: false }), openSubscriptions: async () => ({ ok: false }) },
    api: accountApi, entitlements, store, account: currentAccount, native: androidApp || nativePlatform === 'ios', storeName: nativePlatform === 'ios' ? 'apple' : 'google', device: () => rewardsJournal.deviceId(),
    disclose: (product, options) => import('./wheel-odds.js?v=20261228-2').then(m => m.discloseOdds(product, { ...options, api: accountApi.accountCall, translate: translateTree }))
  });
  const shopCareerLabel = () => { const st = store.getState(); if (!st.game || !st.career?.id) return null; const me = st.dataset?.politicians?.find(item => item.id === st.career.playerId); return me?.name ?? 'questa carriera'; };
  // The shop overlay is a module of its own: fetched the first time it is opened (the facade keeps the calls of the game as they were).
  const shopOptions = { avatar: () => store.getState().player?.avatar ?? null, openHub: tab => hub.open(tab), passView: () => ({ pass: entitlements.seasonOn() }), api: accountApi.accountCall, afterChest: () => { void rewardsApi?.openDeposit?.(); void accountApi.accountCall('/api/account/profile').then(out => entitlements.setItems(account.user?.username ?? null, out.profile.items.map(item => item.id).filter(id => id.startsWith('avatar-')))).catch(() => {}); }, onToggle: () => syncBanner?.(), service: billing, careerLabel: shopCareerLabel, openAccount: () => { menu.open = true; menu.view = 'account'; account.mode = 'login'; render(store.getState(), store.getLastSaved()); } };
  // «Salva»: the dialog with the name, the note and the place of the save. The save itself, the state of the online copy and the errors are the real ones of the store and of the sync queue.
  const saveNow = work => { renderHold++; try { return work(); } finally { renderHold--; } };
  const loadSaveDialog = lazyModule(() => import('./save-dialog.js?v=20261228-2'));
  let saveDialog = null;
  const openSaveDialog = (target = 'current') => loadSaveDialog().then(m => {
    saveDialog ??= m.createSaveDialog({
      snapshot: () => { const slots = store.listSlots(), id = careerIdNow(), meta = store.currentMeta(); return { meta, avatar: meta.avatar, lastSaved: store.getLastSaved(), username: account.user?.username ?? null, linked: Boolean(account.user && id && accountApi.linkOf(id)), slots: slots.filter(slot => !slot.autoPreserve), mine: slots.filter(slot => !slot.autoPreserve && slot.careerId === id), used: slots.filter(slot => !slot.autoPreserve).length, limit: slotLimit() }; },
      labelNow: label => store.labelSave(label),
      saveCurrent: async () => { const outcome = saveNow(() => store.save()); if (outcome.ok) tutorialProof.saved = true; await store.whenSaved(); const status = store.saveStatus(); return { ok: status.ok && !status.dirty && !status.pending, error: status.error ?? (status.pending ? 'Il browser non ha ancora confermato la scrittura: non chiudere la pagina e riprova tra poco.' : null) }; },
      saveCopy: async ({ name, note, id }) => { const slot = saveNow(() => store.saveToSlot(name, id, { note, named: true, autoPreserve: false })); tutorialProof.saved = true; const kept = await store.slotConfirmed(slot); return { ok: kept, error: kept ? null : 'Il browser non ha confermato la scrittura della copia.' }; },
      pushOnline: () => syncCareer({ silent: true }), online: () => syncViewOf(), onClose: () => render(store.getState(), store.getLastSaved()), sound: name => playSound(name)
    });
    saveDialog.open(target);
  }).catch(error => { menu.error = error.message; render(store.getState(), store.getLastSaved()); });
  let shopReal = null;
  const loadShop = lazyModule(() => import('./shop-controller.js?v=20261228-2'));
  // one shop only: the module arrives first, then who comes second finds the shop already made (two quick taps on a slow network used to open two, one over the other)
  const shopOf = () => loadShop().then(m => (shopReal ??= m.createShop(shopOptions)));
  const shop = { open: (...args) => args[0] === 'pass' ? hub.open('pass') : shopOf().then(async real => { await real.ready; real.open(...args); }), close: () => shopReal?.close(), isOpen: () => Boolean(shopReal?.isOpen()), returnAfterLogin: () => { if (shopReal) return shopReal.returnAfterLogin(); try { if (globalThis.sessionStorage?.getItem('politicando.shop.return')) { shopOf().then(real => real.returnAfterLogin()).catch(() => {}); return true; } } catch { /* none */ } return false; } };
  // The account hub (Reward Center, achievements, profile, Pass): an overlay of its own like the shop, fetched the first time it is opened.
  let hubReal = null;
  const loadHub = lazyModule(() => import('./hub-controller.js?v=20261228-2'));
  // the finger or the pointer is on the button: the module of the Profile and of the Shop starts to arrive before the click
  root.addEventListener('pointerover', event => { const at = event.target?.closest?.('[data-menu="profilo"],[data-menu="ricompense"],[data-hub-open],[data-menu="negozio"],[data-shop-open]'); if (at) void (at.matches('[data-shop-open],[data-menu="negozio"]') ? loadShop : loadHub)().catch(() => {}); }, { passive: true });
  const hub = { open: tab => loadHub().then(m => (hubReal ??= m.createHub({ rewards: () => rewardsApi, billing: () => billing, onItems: items => entitlements.setItems(account.user?.username ?? null, items), onRights: () => { billing.refresh().catch(() => {}); }, api: accountApi.accountCall, store, username: () => account.user?.username ?? null, onToggle: on => { syncBanner?.(); if (!on) readHomeWheel(true); }, openShop: tab => shop.open(tab ?? 'evidenza'), openAccount: shopOptions.openAccount, linkCareer: async () => { const owner = accountApi.ownerOf(careerIdNow()); if (owner && owner !== account.user?.username) { hubReal.close(); shopOptions.openAccount(); return; } store.save(); await syncCareer({ silent: false, explicit: true }); } })).open(tab)), isOpen: () => Boolean(hubReal?.isOpen()), sync: () => hubReal?.sync() };
  billing.start().catch(() => {});
  // The player of the ceremonies of the regimes (and, on the private TEST site only, the Director Mode studio).
  // The ceremonies and the studio live in their own modules, fetched the first time one is opened (a scene is never part of the first screen). The facade keeps the same calls: `open` waits for the module,
  // `openWith` also waits for the sequence builders of core/director.js, `isOpen` and `stats` are false/idle until a scene has been opened.
  let directorReal = null, directorLoading = null;
  const directorOptions = { getMotion: () => settings.sceneMotion, studioAllowed: () => Boolean(globalThis.__politicandoLab?.allowed), remote: { save: async seq => { await labPutItem('sequence', seq.id, seq.title, seq); return true; }, remove: id => labDeleteItem('sequence', id) }, onToggle: () => syncBanner?.() };
  const loadDirector = () => directorLoading ??= import('./director-controller.js?v=20261228-2').then(module => (directorReal = module.createDirector(directorOptions)), error => { directorLoading = null; throw error; });
  const director = {
    open: (...args) => loadDirector().then(real => real.open(...args)),
    openWith: async (build, options) => { const [builders, real] = await Promise.all([import('../core/director.js?v=20261228-2'), loadDirector()]); return real.open(build(builders), options); },
    close: () => directorReal?.close(), isOpen: () => Boolean(directorReal?.isOpen()),
    stats: () => directorReal?.stats() ?? { open: false, playing: false, timer: false, index: 0 }
  };
  let labScenarioList = [];
  const reloadLabScenarios = async () => { if (!labAccess().allowed) { labScenarioList = []; return; } try { labScenarioList = await labItems('scenario'); } catch { labScenarioList = []; } };
  const labSay = text => { const out = root.querySelector('[data-lab-out]'); if (out) { out.textContent = text; out.hidden = false; } };
  onLabAccess(() => { reloadLabScenarios().then(() => render(store.getState(), store.getLastSaved())).catch(() => {}); });
  refreshLabAccess().catch(() => {});
  globalThis.__politicandoRefreshLab = () => refreshLabAccess({ force: true });
  globalThis.__politicandoDirector = director;

  // The real, native-reported banner height (0 while there is none): the bridge fires this every time the banner is loaded
  // or removed (plugins/appodeal-ads .../AppodealAdsPlugin.kt, notifyBannerHeight). The app's own bottom chrome (the mobile
  // tab bar, the page's bottom padding) reserves exactly this much space in src/theme.css, so nothing is ever guessed here
  // and nothing is reserved when the banner is hidden or has nothing loaded.
  if (adsApp) globalThis.Capacitor?.Plugins?.AppodealAds?.addListener?.('bannerHeight', ({ heightDp } = {}) => { const h = Number.isFinite(heightDp) && heightDp > 0 ? heightDp : 0; document.documentElement.style.setProperty('--appodeal-banner-height', `${h}px`); document.documentElement.classList.toggle('has-ad-banner', h > 0); });
  // The remote configuration: read at start and every 30 minutes; a failure keeps what is in force (the safe defaults at first). The points of the video follow it, held to [0, 0.5].
  const loadAdsConfig = async () => {
    // Only an app that carries Appodeal (Android; iOS from 1.0.4) reads the advertising configuration: the website and an iOS build without the SDK never ask the server.
    if (!adsApp) return;
    try {
      const remote = await accountApi.fetchAdsConfig();
      if (remote?.appodeal && typeof remote.appodeal === 'object') { try { globalThis.localStorage?.setItem(ADS_KILL_KEY, JSON.stringify({ at: Date.now(), appodeal: remote.appodeal })); } catch { /* private window: it holds until the app closes */ } }
      const next = resolveAppodeal(remote, APPODEAL_MODE, nativePlatform);
      adMob.setConfig(next); setAdRewardPoints(next.rewardPoints); rewardsApi?.refreshAds?.(); syncBanner();
      adMob.warmUp({ auto: !entitlements.isAdFree() }).catch(() => {});   // a changed configuration (key, mode) re-initialises: the formats are asked again, once
    } catch { /* offline: the defaults stay (all formats off) */ }
  };
  const rewards = createRewardsService({ store, env: { playing: () => !MATCH }, ads: { config: () => adMob.ids, provider: adMob.rewardedProvider, native: adMob.native }, depositApi: accountApi.accountCall, beforeClaim: () => syncEngine.flush({ manual: true }).catch(() => null), claimAd: (id, careerId, device, reward, extra) => accountApi.claimAdRewardOnServer(id, careerId, device, nativePlatform, reward, extra), claimGuestAd: nativePlatform ? (id, careerId, device, reward) => accountApi.claimAdRewardForDevice(id, careerId, device, nativePlatform, reward) : null, onAdCompleted: () => adsManager.noteRewarded(), username: () => account.user?.username ?? null, claimDaily: (careerId, device, deposit, extra) => accountApi.claimDailyReward(careerId, device, deposit, extra), syncTime: body => accountApi.syncRewardTime(body), claimBlocks: body => accountApi.claimRewardBlocks(body), claimCommunity: (reward, careerId, device, deposit) => accountApi.claimCommunityReward(reward, careerId, device, deposit), env: { playing: () => !menu.open && !wizard } });
  rewardsApi = rewards;
  rewards.onChange(() => {
    hub.sync();
    // a new notice (or the end of one) redraws the screen; otherwise only the page of the rewards is patched while it is open
    if (noticeKey() !== shownNotices) { render(store.getState(), store.getLastSaved()); return; }
    if (store.getState().ui.activePage === 'ricompense' && !patchRewardsPage(root, rewards.snapshot())) render(store.getState(), store.getLastSaved());
  });
  rewards.start();
  // First opening without an account (and the account service reachable): the welcome screen explains the account
  // and leads to it before the first career. Players already signed in are never asked again.
  // A first installation (no language chosen, nothing done here before) starts with the language: before every account screen.
  const languageChosen = () => { try { return ['it', 'en', 'fr', 'es', 'ru'].includes(JSON.parse(localStorage.getItem('politicando.settings.v1') ?? '{}')?.language); } catch { return false; } };
  const usedBefore = () => Boolean(account.user) || onboarding().account === true || onboarding().localStart === true || onboarding().tour === 'done' || store.hasCareer() || (() => { try { return Object.keys(JSON.parse(localStorage.getItem('politicando.slots.v1') ?? '{}') ?? {}).length > 0; } catch { return false; } })();
  if (!languageChosen() && !usedBefore()) { menu.open = true; menu.view = 'lingua'; render(store.getState(), store.getLastSaved()); root.querySelector?.('[data-language-choice]')?.focus?.(); }
  else if (!account.user && account.status !== 'none' && !onboarding().account && !menu.localStart && menu.open) { menu.view = 'benvenuto'; menu.reveal = true; render(store.getState(), store.getLastSaved()); }
  // The account service is asked once at the opening (players already signed in find out at their first sync).
  if (account.status === 'checking') probeAccount(); else keepSession();
  // Escape closes the confirmation dialog (it means “Annulla”).
  // The row of sub-pages is one scrolling line: arrows/Home/End move between its tabs (the focused tab is brought into view) and the mouse wheel scrolls it sideways when it overflows; touch and trackpad scroll it natively.
  root.addEventListener?.('keydown', event => {
    const tab = event.target?.closest?.('.section-subnav .subnav-tab'); if (!tab || event.altKey || event.ctrlKey || event.metaKey) return;
    const tabs = [...tab.parentElement.querySelectorAll('.subnav-tab')], at = tabs.indexOf(tab);
    const to = event.key === 'ArrowRight' ? tabs[Math.min(tabs.length - 1, at + 1)] : event.key === 'ArrowLeft' ? tabs[Math.max(0, at - 1)] : event.key === 'Home' ? tabs[0] : event.key === 'End' ? tabs[tabs.length - 1] : null;
    if (!to) return; event.preventDefault(); to.focus({ preventScroll: true }); to.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
  });
  root.addEventListener?.('wheel', event => {
    const bar = event.target?.closest?.('.section-subnav'); if (!bar || bar.scrollWidth <= bar.clientWidth + 2 || Math.abs(event.deltaX) >= Math.abs(event.deltaY)) return;
    bar.scrollLeft += event.deltaY; event.preventDefault();
  }, { passive: false });
  globalThis.addEventListener?.('keydown', event => { if (event.key === 'Escape' && !pendingConfirm && pendingOutcome(store.getState().game)) store.dismissOutcome(); else if (event.key === 'Escape' && !pendingConfirm && views.filters.recruitOpen) { delete views.filters.recruitOpen; delete views.filters.recruitPick; saveViews(); render(store.getState(), store.getLastSaved()); } else if (event.key === 'Escape' && pendingConfirm) settleConfirm(false); else if (event.key === 'Escape' && wizard) { cancelWizard(); render(store.getState(), store.getLastSaved()); } else if (event.key === 'Escape' && menu.open && closeMenuPopup()) render(store.getState(), store.getLastSaved()); else if (event.key === 'Escape' && newsPopup) { newsPopup = null; render(store.getState(), store.getLastSaved()); } });
  // The tabs of the institutions (mandates and sections) move with the arrow keys, as tabs do.
  // The areas of the geographic map are buttons: Enter or Space picks one, as a tap does.
  root.addEventListener?.('keydown', event => {
    const area = event.target?.closest?.('[data-map-area]');
    if (area && (event.key === 'Enter' || event.key === ' ')) { event.preventDefault(); area.dispatchEvent(new MouseEvent('click', { bubbles: true })); }
  });
  root.addEventListener?.('keydown', event => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    const tab = event.target.closest?.('.local-tabs [role="tab"], .local-jump [role="tab"]');
    if (!tab) return;
    const tabs = [...tab.parentElement.querySelectorAll('[role="tab"]')];
    const at = tabs.indexOf(tab);
    const next = tabs[event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1 : (at + (event.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length];
    event.preventDefault();
    next?.click();
  });
  // Every local save that went through is followed by an online save of the same career (debounced), when the player has an account. What counts is how the
  // save really stands (a write that succeeded, nothing left unsaved), never the message on screen.
  // Closing the page while a save failed or is still being confirmed would lose the career that exists only in memory: the browser asks first.
  globalThis.addEventListener?.('beforeunload', event => { const status = store.saveStatus(); if (store.hasCareer() && (!status.ok || status.pending)) { event.preventDefault(); event.returnValue = ''; } });
  let savedSeen = store.saveStatus().seq;
  store.subscribe(() => { const status = store.saveStatus(); if (status.seq !== savedSeen) { savedSeen = status.seq; if (status.ok && !status.dirty) scheduleSync(); } });
  // The network is back, the page is shown again, another tab signed in or out: the queue takes up what is written down (always after reading the version online again).
  globalThis.addEventListener?.('online', () => { if (account.user) syncEngine.flush(); });
  // The logos of the account follow the same moments (and one more: a signed-in page that stays open asks again every few minutes, so that what another device changed arrives).
  globalThis.document?.addEventListener?.('visibilitychange', () => { if (!globalThis.document.hidden && account.user) { keepSession(); syncEngine.resume(); runLogoSync(); } });
  // A session that could not be read at the start is looked for again at every return to the app: when it is back the game goes on signed in, without asking the password.
  globalThis.document?.addEventListener?.('visibilitychange', () => {
    if (globalThis.document.hidden || account.user || accountApi.vaultIssue() !== 'session-unreadable') return;
    accountApi.retryRestore().then(back => { if (!back) return; account.user = currentAccount(); account.message = ''; account.status = 'checking'; refreshLogoScope(); syncEngine.resume(); probeAccount(); refreshCloud().then(() => render(store.getState(), store.getLastSaved())); }).catch(() => {});
  });
  const logoPoll = setInterval(() => { if (account.user && !globalThis.document?.hidden && globalThis.navigator?.onLine !== false) runLogoSync(); }, 5 * 60 * 1000);
  logoPoll?.unref?.();
  globalThis.addEventListener?.('storage', event => {
    if (event.key !== 'politicando.account.v1') return;
    const before = account.user?.username ?? null;
    account.user = currentAccount();
    if ((account.user?.username ?? null) !== before) { refreshLogoScope(); syncEngine.stop(); account.saves = []; account.cloudAt = null; account.cloudDown = null; account.queue = []; account.conflicts = []; account.conflict = null; account.info = null; account.history = null; account.currentSlot = null; account.message = account.user ? `In un’altra scheda hai effettuato l’accesso come ${account.user.username}.` : 'In un’altra scheda sei uscito dall’account.'; if (account.user) { refreshCloud().then(() => render(store.getState(), store.getLastSaved())); syncEngine.resume(); } refreshLogoScope(); reconcileCareers(); }
  });
  if (account.user) {
    refreshCloud().then(softRender);
    // (the logos of the account are read again at every start with a session, not only when the catalog is opened)
    refreshLogoScope();
    // What was written down before the page was closed: taken up now, after the version online has been read again.
    syncEngine.resume();
  }
  // The links of the messages (confirm the address, choose a new password) open the game on the account screen; the code in the address is taken out of the URL at once.
  {
    const params = new URLSearchParams(globalThis.location?.search ?? '');
    const resetToken = params.get('reimposta-password'), verifyToken = params.get('verifica-email');
    if (resetToken || verifyToken) {
      try { globalThis.history?.replaceState?.(null, '', `${globalThis.location.pathname}${globalThis.location.hash ?? ''}`); } catch { /* the code stays in the address; it works once anyway */ }
      menu.open = true; menu.view = 'account'; account.mode = resetToken ? 'reset' : 'login';
      if (resetToken) accountApi.checkResetToken(resetToken).then(answer => { account.reset = { token: resetToken, username: answer.username }; render(store.getState(), store.getLastSaved()); }).catch(error => { account.error = linkError = error.message; account.mode = 'recover'; render(store.getState(), store.getLastSaved()); });
      else accountApi.verifyEmail(verifyToken).then(answer => { account.message = answer.message ?? 'Indirizzo email verificato.'; return account.user ? accountApi.accountInfo().then(info => { account.info = info; }) : null; }).catch(error => { account.error = error.message; }).finally(() => render(store.getState(), store.getLastSaved()));
    }
  }
  (chartTips ? Promise.resolve(chartTips) : settled().then(chartTipsApi).then(module => (chartTips = module))).then(module => module.attachChartInteractions(root)).catch(() => {});
  // The URL hash mirrors the section, so links and the back button land on the same page; opening the game (behind
  // the main menu) starts from the Home, never from the last page visited.
  const initialPage = 'panoramica';
  setHash(initialPage, true);
  // SAFETY FIRST, never commercial: the banner may show only on an explicitly authorised page (APPODEAL_BANNER_PAGES — Home
  // for now; any other page is added only after checking it has no bottom action of its own), and only when NONE of the
  // moments below hold. One single list: a confirmation dialog, the weekly report, the outcome card, a celebration, the
  // news popup, the main menu, the career wizard, a floor vote or Aula replay (floor-view.js/aula-view.js: these open
  // their own overlay outside render(), so they are checked here explicitly), and everything `interruptible()` already
  // covers (night, scene — including the voting-booth scene, an open campaign). Anything new that can interrupt the
  // player is added to THIS list and nowhere else; if it cannot be proven safe, it is not added and the banner stays off.
  // The "Altro" bottom sheet (mobileSheet()) toggles its own `hidden` attribute directly (app.js, the `[data-mobile-more]`
  // handler) without ever going through render() or any tracked flag: read straight from the DOM, the only certain answer.
  const mobileSheetOpen = () => document.getElementById('mobile-sheet')?.hidden === false;
  // Why a banner must not be up right now (the names are written to logcat by the ads manager, so that a banner that does not appear is explained): a moment that must not be interrupted.
  const adBlockers = () => { const state = store.getState(); const why = []; if (MATCH || document.querySelector('politicando-multiplayer')) why.push('Multiplayer'); if (document.querySelector('.welcome-reward')) why.push('premio di benvenuto'); if (!state.game) why.push('nessuna carriera'); if (state.night) why.push('notte elettorale'); if (state.scene) why.push('scena'); if (state.campaign) why.push('campagna elettorale'); if (state.vote) why.push('voto'); if (state.floor) why.push('votazione in Aula'); if (state.wizard) why.push('creazione carriera'); if (state.ui?.outcome) why.push('esito'); if (reportOpen) why.push('rapporto'); if (menu.open) why.push('menu'); if (wizard) why.push('procedura guidata'); if (pendingConfirm) why.push('conferma'); if (newsPopup) why.push('notizie'); if (pendingOutcome(state.game)) why.push('esito in sospeso'); if (pendingCelebration(state.game)) why.push('celebrazione'); if (isFloorOpen()) why.push('Aula aperta'); if (isAulaOpen()) why.push('Aula'); if (mobileSheetOpen()) why.push('menu mobile'); if (shop.isOpen?.()) why.push('negozio'); if (director.isOpen?.()) why.push('scena regia'); if (hubReal?.isOpen?.()) why.push('profilo, Pass o casse'); if (saveDialog?.isOpen?.()) why.push('salvataggio'); return why; };
  const adBlocked = () => adBlockers().length > 0;
  // the invitation to the Pass: the same reasons that keep the ads away, and anything open on top of the page (a dialog, the tutorial, a message)
  const loadPassPromo = lazyModule(() => import('./pass-promo.js?v=20261228-2'));
  const pageNow = () => String(globalThis.location?.hash ?? '').replace(/^#/, '').split(/[/?]/)[0];
  let promoAt = 0;
  const somethingOpen = () => [...document.querySelectorAll('[aria-modal="true"], [data-tutorial-panel], .tutorial-coach, .toast.is-error')].some(el => el.getClientRects().length);
  // the opening page is on screen with nothing above it (true), or something is open (false), or it is not there (null)
  const homeFree = () => (!menu.open || menu.view !== 'home' || wizard ? null : !(pendingConfirm || dataLoading() || document.hidden || shop.isOpen?.() || hubReal?.isOpen?.() || saveDialog?.isOpen?.() || somethingOpen() || document.querySelector('.boot-splash:not([hidden])')));
  // THE THANK-YOU OF THE UPDATE: the Worker says if this account has met it; the window opens by itself once, after the Worker has written it down, and comes before any promotion of the visit
  const thanks = (() => {
    let timer = null, tries = 0, shown = false, busy = false; const loadThanks = lazyModule(() => import('./update-thanks.js?v=20261228-2'));
    const ask = async (action, requestId) => { const user = account.user?.username, out = await accountApi.accountCall('/api/account/wheel/campaign', { method: 'POST', body: { action, requestId } }); if (out.wheel && account.user?.username === user) { homeWheel.data = out.wheel; homeWheel.skew = Number(out.wheel.now) - Date.now(); } return out; };
    const redraw = () => { if (menu.open) render(store.getState(), store.getLastSaved()); }, number = `g-${globalThis.crypto?.randomUUID?.() ?? Date.now().toString(36).padStart(14, '0')}`;
    async function open() {
      const wheel = homeWheel.data; if (busy || !wheel?.campaign || !account.user) return; busy = true; shown = true;
      try {
        const { openThanks } = await loadThanks();
        const answer = await openThanks({ wheel, now: () => Date.now() + (homeWheel.skew || 0), claim: async () => { try { const out = await ask('claim', number); return { ok: true, wheel: out.wheel }; } catch (error) { if (error?.data?.wheel) homeWheel.data = error.data.wheel; return { ok: false, wheel: error?.data?.wheel, error: error?.status && error.status < 500 ? error.data?.error : '' }; } } });
        redraw(); if (answer === 'ruota') hub.open('ricompense');
      } catch { /* the window could not be loaded: the card stays */ } finally { busy = false; }
    }
    // waits for a quiet moment of the opening page; the note on the Worker comes first, and only the device that wrote it draws the window
    async function offer() {
      timer = null; if (shown || busy || MATCH || !account.user || homeWheel.user !== account.user.username || homeWheel.data?.campaign?.state !== 'nuova') return;
      if (homeFree() !== true) { if (homeFree() === false && tries++ < 200) timer ??= setTimeout(offer, 1200); return; }
      busy = true; let mine = false; try { mine = (await ask('seen', number)).show === true; } catch { /* asked again at the next visit of the page */ } finally { busy = false; }
      if (mine) await open(); else redraw();
    }
    return { open, offer: () => { if (!timer) { tries = 0; timer = setTimeout(offer, 900); } }, first: () => shown || busy || (Boolean(account.user) && homeWheel.user === account.user.username && (!homeWheel.read || homeWheel.data?.campaign?.state === 'nuova')) };
  })(); offerThanks = thanks.offer;
  startPassPromo = () => { readHomeWheel(); offerThanks(); if (MATCH || !account.user || settings.promotions === 'off' || Date.now() - promoAt < 60_000) return; promoAt = Date.now(); (globalThis.requestIdleCallback ?? (fn => setTimeout(fn, 1500)))(() => { loadPassPromo().then(async m => {
    passPromo ??= m.createPassPromo({ call: accountApi.accountCall, signedIn: () => account.user?.username ?? '', seasonOn: () => entitlements.seasonOn(), enabled: () => settings.promotions !== 'off', page: pageNow,
      blockers: () => { const why = adBlockers(); if (somethingOpen()) why.push('finestra aperta'); return why; },
      home: () => (homeFree() && thanks.first() ? false : homeFree()),
      service: billing, avatar: () => store.getState().player?.avatar ?? {}, openShop: (tab, options) => shop.open(tab, options),
      open: () => hub.open('pass'), disable: () => { settings = saveSetting('promotions', 'off', settingsScope()); applySettings(); } });
    const before = passPromo.card(); await passPromo.refresh(); passPromo.sync();   // a page already at rest draws nothing again: the first pause is scheduled here
    if (menu.open && passPromo.card() !== before) render(store.getState(), store.getLastSaved()); }).catch(() => {}); }, { timeout: 3000 }); };
  entitlements.subscribe(() => startPassPromo());   // the answer about the Pass can arrive after the page is drawn
  syncBanner = () => { passPromo?.sync(); syncMrec(); if (!adMob.ids.banner?.enabled) { adsManager.syncBanner({ page: '', blocked: true, why: 'format off' }); return; } const page = String(globalThis.location?.hash ?? '').replace(/^#/, '').split(/[/?]/)[0]; { const why = adBlockers(); adsManager.syncBanner({ page, blocked: why.length > 0, why: why.join(', ') }); } };
  // The MREC (300 x 250) of the reading pages (APPODEAL_MREC_PAGES): the page opens a space of its own at its end ONLY when the provider has an ad (the manager asks first), the native view is put exactly on it and follows it
  // while the page scrolls; it is taken away when the page changes or a moment that must not be interrupted begins (the same adBlockers() as the banner). The space is a plain empty box: no HTML imitation of an ad.
  const mrecEl = () => { const wrap = root.querySelector?.('.page-wrap'); if (!wrap) return null; let el = wrap.querySelector('[data-mrec-slot]'); if (!el) { el = document.createElement('div'); el.className = 'mrec-slot is-open'; el.dataset.mrecSlot = '1'; wrap.append(el); } return el; };
  const mrecRect = () => {
    const el = mrecEl(); if (!el) return null;
    const r = el.getBoundingClientRect();
    // the area the page really shows: below the top bar, above the bottom navigation and the banner space (never over them)
    const top = Math.max(0, root.querySelector?.('.topbar')?.getBoundingClientRect?.().bottom ?? 0), tab = root.querySelector?.('.mobile-tabbar'), bottom = tab && tab.offsetParent !== null ? tab.getBoundingClientRect().top : globalThis.innerHeight;
    const width = 300, height = 250, x = Math.round(r.left + (r.width - width) / 2), y = Math.round(r.top);
    // The native view follows the page with a small delay (the bridge answers after the frame): so it is shown only when it is well inside the free area (a margin on both sides, so a frame of delay never lets it
    // touch the top bar or the bottom navigation), and it is hidden while the page is being scrolled fast; it comes back when the scroll settles.
    const margin = 16, settled = performance.now() - mrecScroll.at > 140 || mrecScroll.speed < 28;
    return { x, y, width, height, visible: settled && y >= top + margin && y + height <= bottom - margin && x >= 0 && x + width <= globalThis.innerWidth };
  };
  const mrecScroll = { at: 0, y: 0, speed: 0 };
  globalThis.document?.addEventListener?.('scroll', () => { const y = globalThis.scrollY ?? 0, t = performance.now(); mrecScroll.speed = Math.abs(y - mrecScroll.y) / Math.max(1, (t - mrecScroll.at) / 16.7); mrecScroll.y = y; mrecScroll.at = t; if (mrecScroll.speed >= 28) setTimeout(() => { if (performance.now() - mrecScroll.at >= 140) globalThis.__mrecSettle?.(); }, 160); }, { capture: true, passive: true });
  // a page can end with something to decide (a President, a minister, a vote): then the space is not opened at all
  const mrecClear = () => { const wrap = root.querySelector?.('.page-wrap'), end = wrap?.querySelector('[data-mrec-slot]')?.getBoundingClientRect().top ?? wrap?.getBoundingClientRect().bottom ?? 0; return !wrap || ![...wrap.querySelectorAll('.primary-button, .danger, [type="submit"], [data-vote], [data-confirm]')].some(item => item.offsetParent && end - item.getBoundingClientRect().bottom < MREC_CLEAR && item.getBoundingClientRect().top < end); };
  const mrecSlot = () => ({ open: async () => { if (!mrecClear()) return null; mrecEl(); await new Promise(resolve => (globalThis.requestAnimationFrame ? globalThis.requestAnimationFrame(() => resolve()) : resolve())); return mrecRect(); }, rect: mrecRect, close: () => { root.querySelector?.('[data-mrec-slot]')?.remove(); } });
  // the one automatic ad after a match of the Multiplayer: its result was closed and the player is back on the home (ads-manager.js onMatchClosed). Never while a match or a result is on screen.
  if (adsApp) globalThis.addEventListener?.('politicando:match-closed', event => { if (document.querySelector('.mp-final') || somethingOpen()) return; adsManager.onMatchClosed(event.detail?.id).catch(() => {}); });
  let mrecFrame = 0;
  const syncMrec = () => { if (!adsApp) return; if (!adMob.ids.mrec?.enabled) { adsManager.syncMrec({ page: '', blocked: true, slot: null }); return; } const page = String(globalThis.location?.hash ?? '').replace(/^#/, '').split(/[/?]/)[0]; const why = adBlockers(); adsManager.syncMrec({ page, blocked: why.length > 0, slot: mrecSlot() }); };
  globalThis.__mrecSettle = () => syncMrecSoon();   // (the scroll came to rest: the view is placed again)
  const syncMrecSoon = () => { if (mrecFrame || !adsApp) return; mrecFrame = (globalThis.requestAnimationFrame ?? (fn => setTimeout(fn, 16)))(() => { mrecFrame = 0; syncMrec(); }); };
  if (adsApp) { globalThis.addEventListener?.('hashchange', syncMrec); globalThis.addEventListener?.('resize', syncMrecSoon); globalThis.addEventListener?.('orientationchange', syncMrecSoon); globalThis.document?.addEventListener?.('scroll', syncMrecSoon, { capture: true, passive: true }); globalThis.setInterval?.(syncMrec, 4000); globalThis.document?.addEventListener?.('visibilitychange', () => { if (!globalThis.document.hidden) syncMrec(); }); }
  // Not also store.subscribe(syncBanner): render() (store.subscribe(render), above) already calls syncBanner() first
  // thing on every state change — a second subscription here fired the same check twice per change, each one racing the
  // other before either call's showBanner() promise resolved (the duplicate-call guard only ever sees it after that).
  globalThis.addEventListener?.('hashchange', syncBanner);
  root.addEventListener('scroll', event => { if (event.target?.matches?.(TAB_STRIPS)) fadeScrollableTabs(event.target.parentNode); }, true);
  globalThis.addEventListener?.('resize', () => fadeScrollableTabs(root));
  // The only timer of the banner system: re-checks the same single rule above often enough to enforce the maximum
  // session length (APPODEAL_BANNER_MAX_SESSION_MS) even on a static page where nothing else would ever re-render.
  if (adsApp) globalThis.setInterval?.(syncBanner, 5000);
  // Back from the background (the timers of a hidden page can be late or frozen): the maximum length and the cooldown are re-checked at once, not at the next tick.
  if (adsApp) { globalThis.document?.addEventListener?.('visibilitychange', () => { if (globalThis.document.hidden) adMob.traceMetrics?.(); else syncBanner(); }); globalThis.addEventListener?.('pageshow', syncBanner); globalThis.addEventListener?.('focus', syncBanner); }
  // Early loading: as soon as the consent is done and the SDK is up, banner, MREC, interstitial and rewarded are asked — not at the first page that wants one. What is shown, where and how often does not change.
  if (adsApp) { adMob.warmUp({ auto: !entitlements.isAdFree() }).then(() => syncBanner()).catch(() => {}); adMob.onAdLoaded(() => syncBanner()); }
  // The recovery history is written after the paint, not inside the click that closes a week; whatever is still waiting is written when the page is hidden or closed.
  setArchiveScheduler(run => globalThis.setTimeout(run, 1200));
  globalThis.addEventListener?.('pagehide', () => flushArchives());
  globalThis.document?.addEventListener?.('visibilitychange', () => { if (globalThis.document.hidden) flushArchives(); });
  loadAdsConfig(); if (nativePlatform) setInterval(loadAdsConfig, 30 * 60_000);
  globalThis.addEventListener?.('hashchange', () => {
    const page = pageFromHash();
    // #comune, #provincia and #regione open that institution in Territori.
    const kind = decodeURIComponent(globalThis.location?.hash?.replace(/^#\/?/, '') ?? '');
    if (LOCAL_KIND_LABELS[kind]) { territory.localInst = resolveInstitution(store.getState(), kind)?.id ?? kind; territory.localSection = null; territory.localSeat = null; saveViews(); }
    if (page && page !== store.getState().ui.activePage) ensurePageData(page);
  });
  render(store.getState(),store.getLastSaved());
  migrateLegacyLogos().catch(() => {}).finally(() => loadLogos().then(softRender).catch(() => {}));
  ensurePageData(initialPage,true);
  // The real parliamentarians of a career already saved are loaded now, as before; without a career the menu does not need them (a career that is created or entered asks for them when it opens).
  if (store.hasCareer()) refreshContacts();
  // main.js redraws after the data loaded in the background (or the notice of what is missing).
  return { refresh: softRender };
}

// Verified deputies in office elected in each region's circoscrizioni: a real reference next to the simulated indicators.
// (memoised: the page of the territories asks it for every deputy against every region at each redraw)
// The real government in office, next to the one of the game: a reference, never edited by the simulation.
function realGovernmentCard() {
  const government = (realDatabase.government ?? [])[0];
  if (!government) return '';
  const premier = government.members.find(member => /^Presidente del Consiglio/.test(member.role));
  const ministers = government.members.filter(member => /^Ministr/.test(member.role)).length;
  return `<section class="hq-panel real-government"><div class="home-section-heading"><div><span class="section-kicker">DATO REALE · ${esc(government.sourceName)}</span><h2>${esc(government.label)}</h2></div><button class="text-link" data-nav="archivio" data-archive-jump="governo">Tutti gli incarichi ${icon('arrow', 15)}</button></div><p class="parliament-note">Il governo reale in carica dal ${esc(government.startDate)}${premier ? `, presieduto da ${esc(premier.fullName)} (nome come nella fonte)` : ''}: ${ministers} ministri su ${government.members.length} incarichi. Nella partita il governo è quello simulato qui sopra, nato dalle scelte dei gruppi e dalle tue.</p></section>`;
}
function officeLabel(office) {
  return office.endDate ? `${office.title} · concluso` : office.title;
}
// What the observatory of the polls (Sondaggi e media, and the race of the campaign in Elezioni → Sondaggi e avversari) asks of the app: logos by id, the verified leaders of the real parties, who can decide
// the alliances and with which odds, when they can change, what kind of entity each force is, and the panel of the media.
function observatoryOptions(state, options) {
  const logoFor = id => { const record = options.findParty?.(id); return record ? options.logoFor?.(record) : null; };
  // Only what is not a plain party is named: a movement, a list of several parties (AVS), a party of the player.
  const kindOf = id => forceKind(options.findParty?.(id), options.findParty);
  return { pollAd: state.game ? options.rewards?.()?.ads ?? null : null, pollAdPoints: AD_REWARD.points, view: options.tabFor?.('osservatorio', state), institute: options.tabFor?.('osservatorio-istituto', state), filters: options.views?.filters, logoFor, realLeader: options.realLeader, secretary: playerRoles(state).secretary, localRace: options.localRace, allianceOdds: options.allianceOdds, inviteOdds: options.inviteOdds, programAnalysis: options.programAnalysis, allianceTalkOptions: options.allianceTalkOptions, previewTerm: options.previewTerm, allianceNegotiations: options.allianceNegotiations, coalitionCandidates: options.coalitionCandidates, allianceRequests: options.allianceRequests, coalitionElections: options.coalitionElections, refusedUntil: options.refusedUntil, inviteBlock: options.inviteBlock, inviteImpact: options.inviteImpact, allianceBlock: options.allianceBlock, window: options.allianceWindow, allyKinds: options.allyKinds, allyActivities: options.allyActivities, allyOdds: options.allyOdds, funds: options.funds, capital: options.capital, kindOf, geography: options.electoralGeography ?? null, media: state.society ? () => renderMediaPanel(state) : null };
}
function subpage(state, page, player, party, events, catalog, options = {}) {
  // A page the form of State does not have (no free parties, no elections, no Parliament): said once, with the page that replaces it, never an empty republican screen.
  // The institutions of a regime with neither Parliament nor Government of a republic: the summit, the apparatus and the assembly are drawn for what they are, not as the Quirinale and the Chambers.
  // A page the form of State does not have (no free parties, no elections, no Parliament): said once, with the page that replaces it, never an empty republican screen.
  const gate = state.game ? pageAvailability(stateFormOf(state), state.ui.activePage) : { ok: true };
  const regimeOnly = state.game && state.regime && !state.regime.ended && ['quirinale', 'governo', 'parlamento'].includes(state.ui.activePage) && !stateFormAllows(stateFormOf(state), 'parliament') && !stateFormAllows(stateFormOf(state), 'government');
  const override = !gate.ok ? `<section class="hq-panel rg-unavailable" data-page-unavailable="${esc(state.ui.activePage)}"><span class="section-kicker">FORMA DI STATO</span><h2>Questa pagina non esiste sotto questo ordinamento</h2><p>${esc(gate.why)}</p><p>Quello che c’è al suo posto: <b>${esc(gate.insteadLabel)}</b>.</p><button type="button" class="primary-button" data-nav="${esc(gate.instead)}">Apri ${esc(gate.insteadLabel)}</button></section>` : regimeOnly ? renderRegimeInstitution(state, state.ui.activePage, options.regimeView?.() ?? null, options.regimeOrgsView?.() ?? null) : null;
  const personalStats = state.dataset.statistics.filter(item => item.subjectId === player?.id);
  const statOf = metric => personalStats.find(item => item.metric === metric) ?? (metric === 'consensus' ? state.dataset.statistics.find(item => item.metric === metric && item.subjectId === party?.id) ?? null : null);
  const catalogStatus = { loading: catalog.loadingPage === state.ui.activePage, error: catalog.errors[state.ui.activePage] ?? '' };
  // each page is built only when it is the one on screen (a getter): building all of them at every click was most of the time of a button
  const listContents = {
    get amministrazione() { return renderAdminPanel(options.admin, options.adminContext()); },
    get territori() { return renderAdministrationsPage(state, { ...options.territory, deputies: deputiesByRegion(realDatabase.politicians ?? []) }); },
    get paese() { return renderTerritoriesPage(state, { ...options.territory, facts: options.views?.filters?.terrFacts, factGroup: options.views?.filters?.terrGroup, deputies: deputiesByRegion(realDatabase.politicians ?? []) }); },
    get finanze() { return renderFinancePage(state, { view: options.tabFor?.('finanze', state) ?? 'mio' }); },
    get ricompense() { return renderRewardsPage(state, options.rewards?.() ?? null, options.dailyMessage?.() ?? ''); },
    get multiplayer() { return MATCH ? '<politicando-match></politicando-match>' : ''; },   // drawn by renderFrame: the page of the Multiplayer has its own frame
    get parlamento() { return renderParliamentPage('parlamento', state, { party, player, status: catalogStatus, politicians: realDatabase.politicians ?? [], hemicycle: state.parliament ? renderHemicycle(state, { politicians: realDatabase.politicians ?? [], db: realDatabase, view: options.views?.hemicycle, logoFor: options.logoFor }) : '', featured: state.parliament ? renderFeaturedMembers(state, realDatabase, options.views?.hemicycle) : '' }) + `<section class="hq-panel contacts-panel"><div class="home-section-heading"><div><span class="section-kicker">${state.parliament?.legislature?.reference === 'simulation' ? 'PARLAMENTARI DELLA XIX LEGISLATURA (REALE) · RAPPORTI SIMULATI' : 'PARLAMENTARI REALI · RAPPORTI SIMULATI'}</span><h2>${state.parliament?.legislature?.reference === 'simulation' ? 'I tuoi contatti della legislatura reale' : 'I tuoi interlocutori in Parlamento'}</h2></div></div>${state.parliament?.legislature?.reference === 'simulation' ? '<p class="sx-note">Dopo il voto della partita le Camere sono simulate: queste persone reali non vi siedono e non intervengono sulle tue proposte; restano contatti politici con i dati della XIX legislatura.</p>' : ''}${renderContactsPanel(state)}</section>`; },
    get quirinale() { return state.game && !formHasPresident(stateFormOf(state)) ? renderRegimeInstitution(state, 'quirinale', options.regimeView?.() ?? null, options.regimeOrgsView?.() ?? null) : state.game ? renderQuirinale(state, options.presidencyView?.() ?? null) : ''; },
    get diplomazia() { return renderDiplomacy(state); },
    get risultati() { return renderTerritoryPage(state, options.nationalOverview?.() ?? null, { geography: options.electoralGeography?.() ?? null, municipalities: realDatabase.municipalities ?? [], filters: options.views?.filters ?? {}, logoFor: options.logoFor, parties: options.parties ?? [] }); },
    // the full ledger of the consequences (chart, tickers, causes) is the last dossier of this page; the summary is in the Home
    get societa() { return `${renderCivicPage(state, options.civicView?.() ?? null, { scenes: (options.countryScenes?.() ?? []).filter(item => item.family === 'civica'), cast: options.countrySceneCast })}<section id="conseguenze" class="cv-detail-wrap"><details class="cv-detail" data-remember="societa-conseguenze"><summary><span class="section-kicker">REGISTRO DELLE CONSEGUENZE</span> Andamento, cause e decisioni che hanno mosso fiducia e soddisfazione</summary>${renderConsequencesPage(state, state.civic ?? null, state.regime?.log ?? [])}</details></section>`; },
    get cruscotto() { return renderConsequencesPage(state, state.civic ?? null, state.regime?.log ?? []); },
    get regime() { return `${renderRegimePage(state, options.regimeView?.() ?? null, { lands: options.regimeLandsView?.() ?? null, boundaries: options.italyBoundaries?.() ?? null, views: options.views ?? {}, rise: options.riseView?.() ?? null })}${renderCountrySceneLauncher((options.countryScenes?.() ?? []).filter(item => item.family === 'regime'), { kicker: 'SCENE DEL POTERE', title: 'Colpo di Stato, piazza, trattativa, palazzo', cast: options.countrySceneCast })}`; },
    get persone() { return (mode => mode === 'regime' ? renderRegimePeople(state, options.regimeOrgsView?.() ?? null, { views: options.views ?? {} }) : mode === 'both' ? `${renderPeoplePage(state, options.peopleView?.() ?? null, options.partyLists?.() ?? null, options.figuresView?.() ?? [], options.appointmentsView?.() ?? null, { tab: options.tabFor?.('persone', state), identity: options.identity ?? null, logoOf: id => { const known = options.findParty?.(id); return known ? options.logoFor?.(known) ?? null : null; } })}${renderRegimePeople(state, options.regimeOrgsView?.() ?? null, { views: options.views ?? {} })}` : renderPeoplePage(state, options.peopleView?.() ?? null, options.partyLists?.() ?? null, options.figuresView?.() ?? [], options.appointmentsView?.() ?? null, { tab: options.tabFor?.('persone', state), identity: options.identity ?? null, logoOf: id => { const known = options.findParty?.(id); return known ? options.logoFor?.(known) ?? null : null; } }))(state.game ? peopleMode(stateFormOf(state)) : 'party'); },
    get social() { return renderSocialPage(state, options.socialView?.() ?? null, { filters: options.views?.filters ?? {}, forecast: options.socialForecast, drafts: options.socialDraft, logo: options.identity?.logo ?? null }); },
    get trattative() { return renderTalksPage(state, options.talksView?.() ?? null, { filters: options.views?.filters ?? {}, problem: options.talkProblem }); },
    get attuazione() { return renderLawCyclePage(state, options.lawCycleView?.() ?? { items: [], done: [] }); },
    get vita() { return renderLifePage(state, options.personalView?.() ?? null); },
    get lab() { return renderLabPage(state, labAccess(), options.labScenarios?.() ?? [], labAccess().allowed ? options.labCommands?.() ?? [] : [], options.labUndo?.() ?? 0); },
    get rivoluzione() { return renderRevolutionPage(state, { cast: options.countrySceneCast }); },
    get referendum() { return renderReferendums(state, { targets: options.referendumTargets?.() ?? [], reforms: options.constitutionalReforms?.() ?? [], tab: options.tabFor?.('referendum', state), check: (() => { const first = (options.referendumTargets?.() ?? []).find(item => !item.taken && !item.excluded.length); return first ? options.referendumCheck?.({ statuteId: first.statuteId, scope: 'totale' }) ?? null : null; })() }); },
    get iniziative() { return renderInitiatives(state, item => options.initiativeContext?.(item?.area) ?? null, id => options.requestActions?.(id) ?? []); },
    get governo() { return crownText(renderParliamentPage('governo', state, { party, player, status: catalogStatus, politicians: realDatabase.politicians ?? [], secretary: playerRoles(state).secretary, ministryView: options.ministryView }), stateFormOf(state)) + realGovernmentCard(); },
    get archivio() { return renderArchiveHub(options.archive, { catalog, status: catalogStatus, logoFor: options.logoFor, realLaws: options.realLaws }); },
    get leggi() { return renderParliamentPage('leggi', state, { party, player, status: catalogStatus, politicians: realDatabase.politicians ?? [], lawFilter: options.views?.filters?.leggi, billPage: options.views?.filters?.leggiPage, archivePage: options.views?.filters?.leggiArchivio, committees: realDatabase.committees ?? [], realLaws: renderRealLaws(realDatabase.laws ?? [], options.realLaws, { canPropose: canManageParliament(state.parliament), loading: catalogStatus.loading && !(realDatabase.laws ?? []).length, error: catalogStatus.error }) }); },
    get calendario() { return state.game ? renderAgendaPage(state, { tab: options.tabFor?.('agenda', state), filter: options.views?.filters?.agenda, advanceDate: options.views?.filters?.advanceDate, events }) : `<div class="agenda-list">${events.map(e => `<div class="agenda-row"><div class="agenda-date"><strong>${formatDate(e.date, { day: '2-digit' })}</strong><span>${formatDate(e.date, { month: 'short' })}</span></div><div class="agenda-row-text"><span class="event-tag">${esc(e.category)}</span><strong>${esc(chronicleText(e.title))}</strong><small>${esc(chronicleLabel(e.status))}</small></div><span class="source-pill">${sourceLabel(e.source)}</span></div>`).join('') || '<div class="empty-state">La tua agenda è libera. Avanza il tempo per generare i primi appuntamenti.</div>'}</div>`; },
    get politici() { return `<div class="catalog-body" data-catalog-body>${renderPoliticianArchive(catalog,{status:catalogStatus,logoFor:options.logoFor})}</div>`; },
    get 'partiti-lista'() { return `<div class="catalog-body" data-catalog-body>${renderPartyArchive(catalog,{status:catalogStatus,logoFor:options.logoFor})}</div>`; },
    get sondaggi() { return renderObservatory(state, observatoryOptions(state, options)); },
    get elezioni() { return renderElectionsHub(state, { parties: options.parties ?? [], logoFor: options.logoFor, tab: options.tabFor?.('elezioni', state), national: options.nationalOverview, geography: options.electoralGeography?.() ?? null, nationalView: options.views?.filters?.nazionali, nationalMap: { boundaries: realDatabase.italyBoundaries ?? null, status: optionalDocumentStatus('italyBoundaries'), scope: options.views?.filters?.mapScope, group: options.views?.filters?.mapGroup, party: options.views?.filters?.mapParty, selected: options.views?.filters?.mapSel, terr: options.views?.filters?.terr, municipalities: realDatabase.municipalities ?? [] }, campaignPicks: { ...options.campaignPicks, filters: options.views?.filters ?? {} }, program: options.programView?.() ?? null, filters: options.views?.filters ?? {}, presidency: options.presidencyView, polls: observatoryOptions(state, options), races: { raceOptions: options.raceOptions } }); },
    get partito() { return state.game ? renderPartyPage(state, { office: options.tabFor?.('partito', state) === 'segreteria' ? options.secretariatView?.() ?? null : null, leavePreview: options.leavePreview?.() ?? null, filters: options.views?.filters ?? {}, tab: options.tabFor?.('partito', state), record: party, logoFor: options.logoFor, selectable: options.selectable ?? [], territory: { units: realDatabase.territorialUnits ?? [], municipalities: isRealCollectionLoaded('municipalities') ? realDatabase.municipalities : null, home: options.homePlace?.() ?? {}, filter: options.views?.filters?.comitati ?? 'tutti', region: options.views?.filters?.['comitati-regione'] ?? '', found: { region: options.views?.filters?.['found-region'], unit: options.views?.filters?.['found-unit'], municipality: options.views?.filters?.['found-municipality'] } } }) : `<div class="feature-card party-detail-card"><span class="feature-icon">◇</span><div class="eyebrow">${party ? 'AFFILIAZIONE ATTUALE' : 'PROFILO INDIPENDENTE'}</div><div class="party-detail-heading">${party && options.logoFor?.(party) ? `<img src="${esc(options.logoFor(party))}" alt="${esc(party.logoAlt || `Logo di ${party.officialName || party.name}`)}" />` : ''}<h2>${party ? esc(party.officialName || party.name) : 'Nessuna affiliazione'}</h2></div><p>${party ? esc(party.source === DATA_SOURCES.REAL ? party.factualDescription || 'Descrizione non disponibile nelle fonti consultate.' : party.description || 'Partito pronto a essere configurato.') : 'Sei indipendente. Qui sotto puoi aderire a un partito oppure continuare senza affiliazione.'}</p><div class="party-detail-meta">${party ? `<span class="source-pill">${sourceLabel(party.source)}${party.source === DATA_SOURCES.REAL ? ' verificato' : ''}</span>${party.abbreviation ? `<span>${esc(party.abbreviation)}</span>` : ''}${party.orientation ? `<span><small>ORIENTAMENTO</small><strong>${esc(party.orientation)}</strong></span>` : ''}${party.status ? `<span>${esc(party.status)}</span>` : ''}` : '<span class="source-pill">Nessuna affiliazione</span>'}</div>${party?.source === DATA_SOURCES.REAL && party.sourceUrl ? `<a class="catalog-source" href="${esc(party.sourceUrl)}" target="_blank" rel="noopener noreferrer">Fonte ufficiale ↗</a>` : ''}${party?.policyPositions ? `<div class="policy-summary">${[['economia','Economia'],['welfare','Welfare'],['ambiente','Ambiente'],['europa','Europa']].map(([key,label]) => `<span><small>${label}</small><strong>${Number(party.policyPositions[key] ?? 3)} <i>/ 5</i></strong><b><i style="width:${Number(party.policyPositions[key] ?? 3)*20}%"></i></b></span>`).join('')}</div>` : ''}</div>`; },
    get carriera() { return renderCareerPage(state, { tab: options.tabFor?.('carriera', state), timelineFilter: options.views?.timelineFilter, challenges: state.game ? options.challengeView?.() ?? null : null }); },
    get profilo() { return renderProfilePage({ player, portrait: player ? playerPortrait(player, { size: 120, label: 'Avatar di ' + player.displayName }) : '', office: player?.roleId && state.dataset.offices.some(item => item.id === player.roleId) ? (officeLabel(state.dataset.offices.find(item => item.id === player.roleId))) : '', territory: state.dataset.territories.find(item => item.id === player?.territoryId)?.name ?? player?.region ?? '', party: party ? partyName(party) : '', stats: Object.fromEntries(['popularity', 'reputation', 'consensus', 'experience', 'influence', 'notoriety'].map(metric => [metric, statOf(metric)])) }); },
    get notizie() { return `<section class="hq-panel news-page">${renderNewsroom(state, options.views?.newsFilter, { ...(options.views ?? {}), notices: options.notices?.() ?? [] })}</section>`; },
    get eventi() { return `<div class="agenda-list">${events.map(e => `<div class="agenda-row"><div class="agenda-date"><strong>${formatDate(e.date, { day: '2-digit' })}</strong><span>${formatDate(e.date, { month: 'short' })}</span></div><div class="agenda-row-text"><span class="event-tag">${esc(e.category)}</span><strong>${esc(chronicleText(e.title))}</strong><small>${esc(chronicleLabel(e.status))}</small></div><span class="source-pill">${sourceLabel(e.source)}</span></div>`).join('') || '<div class="empty-state">Nessun evento in programma.</div>'}</div>`; },
    get impostazioni() { return `<section class="hq-panel settings-panel">${settingsView(options.settings, { account: options.account, adsPrivacy: Boolean(options.adsPrivacy?.()) })}</section><div class="settings-grid"><article class="panel settings-card"><div class="eyebrow">PARTITA</div><h3>Salvataggi e partite</h3><p>${esc(options.lastSaved ?? '')}. Dal menu principale carichi, esporti o importi le partite; qui puoi salvare subito.</p><div class="setting-actions"><button class="secondary-button" data-action="save">Salva adesso ${icon('save', 16)}</button><button class="secondary-button" data-menu-action="save-slot">Salva in uno slot</button><button class="secondary-button" data-action="menu">Menu principale ${icon('menu', 15)}</button></div></article><article class="panel settings-card"><div class="eyebrow">ACCOUNT</div><h3>${options.account?.user ? `Connesso come ${esc(options.account.user.username)}` : 'Salvataggi online'}</h3><p>${options.account?.user ? `La carriera si salva anche online dopo ogni salvataggio${options.account.lastSync ? ` (ultima sincronizzazione ${esc(new Date(options.account.lastSync).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' }))})` : ''}: la ritrovi su qualsiasi dispositivo.` : 'Crea un account o accedi per ritrovare le tue carriere su qualsiasi dispositivo. Il browser continua a conservarne una copia.'}</p>${options.account?.conflict ? '<p class="menu-error">Su un altro dispositivo c’è una versione più recente: scegli quale tenere.</p>' : ''}<button class="secondary-button" data-action="account">${options.account?.user ? 'Gestisci l’account' : 'Accedi o registrati'} ${icon('arrow',15)}</button></article><article class="panel settings-card"><div class="eyebrow">DATI DI GIOCO</div><h3>Reale, simulazione, utente</h3><p>I dataset reali sono separati dalla partita e non vengono mai modificati. Le schede reali mostrano fonte, verifica e data di riferimento; i dati non disponibili restano vuoti.</p><span class="source-pill">${(realDatabase.manifest?.collections?.parties ?? 0) + (realDatabase.manifest?.collections?.politicalMovements ?? 0)} organizzazioni · ${realDatabase.manifest?.collections?.politicians ?? 0} parlamentari</span></article>${isAdminVerified() ? `<article class="panel settings-card"><div class="eyebrow">ASSET DEI PARTITI</div><h3>Gestione loghi</h3><p>Carica un file o incolla l’indirizzo di un’immagine: il logo resta salvato in questo browser, separato dai loghi ufficiali verificati.</p><button class="secondary-button" data-action="logo-admin">Apri gestione loghi ${icon('arrow',15)}</button></article><article class="panel settings-card"><div class="eyebrow">AREA RISERVATA</div><h3>Amministrazione dei dati</h3><p>Correggi nomi, sigle, descrizioni, loghi, collegamenti e incarichi di partiti e politici. Le modifiche restano in un archivio separato e non toccano il dataset reale.</p><button class="secondary-button" data-nav="amministrazione">Apri l’area amministrativa ${icon('arrow',15)}</button></article>` : ''}<article class="panel settings-card danger-card"><div class="eyebrow">NUOVA PARTITA</div><h3>Ricomincia da capo</h3><p>Crea un nuovo politico. La partita in corso viene conservata in uno slot di salvataggio.</p><button class="secondary-button" data-action="new-career">Nuova partita</button></article></div>`; },
  };
  // The pages of the destination the page belongs to, as a row of tabs (a destination with one page has none).
  const section = sectionOf(state.ui.activePage);
  const entries = section ? sectionEntries(section, state) : [];
  const routes = entries.length > 1 ? entries : [];
  // The redesigned central sections open with their own hero: the generic page heading is not repeated.
  const ownHero = [...(MATCH ? ['multiplayer'] : []), 'trattative', 'social', 'elezioni', 'carriera', 'partito', 'calendario', ...(state.people && peopleMode(stateFormOf(state)) !== 'regime' ? ['persone'] : []), ...(state.regime ? ['regime'] : [])].includes(state.ui.activePage) && state.game;
  const regimeHero = !ownHero && state.game && state.regime && !state.regime.ended && (regimeOnly || (state.ui.activePage === 'persone' && peopleMode(stateFormOf(state)) === 'regime'));
  return `${regimeHero ? `<h1 class="visually-hidden">${page.title}</h1>${sectionHero({ kicker: String(page.eyebrow ?? '').split(' · ').at(-1).toLowerCase().replace(/^./, letter => letter.toUpperCase()), title: page.title, lead: page.intro, icon: { persone: 'users', quirinale: 'crown', governo: 'briefcase', parlamento: 'dome' }[state.ui.activePage] })}` : ownHero ? `<h1 class="visually-hidden">${page.title}</h1>` : `<section class="welcome-row sub-welcome" data-hero="${esc(state.ui.activePage)}"><div><div class="eyebrow">${page.eyebrow} <span class="eyebrow-line"></span></div><h1>${page.title}<span class="period">.</span></h1><p class="intro">${page.intro}</p></div>${state.ui.activePage === 'carriera' && player ? `<button class="secondary-button" data-action="new-career">Nuova carriera ${icon('plus', 16)}</button>` : ''}</section>`}${routes.length ? `<nav class="section-subnav" aria-label="${esc(section.label)}">${routes.map(entry => `<button type="button" class="subnav-tab ${entryOn(entry, entries, state.ui.activePage, options.territory) ? 'active' : ''}" ${entryAttrs(entry)} aria-current="${entryOn(entry, entries, state.ui.activePage, options.territory) ? 'page' : 'false'}">${esc(entry.label)}</button>`).join('')}</nav>` : ''}${ownHero ? '' : renderActionFirst(state, state.ui.activePage)}<section class="subpage-content">${override ?? listContents[state.ui.activePage] ?? ''}</section><footer class="page-footer"><span>POLITICANDO 2026 <i>·</i> ${['politici','partiti-lista','archivio'].includes(state.ui.activePage)?'DATI REALI VERIFICATI':'SIMULAZIONE'}</span><span>${['politici','partiti-lista','archivio'].includes(state.ui.activePage)?`${realDatabase.manifest?.collections?.politicians ?? 0} parlamentari · ${(realDatabase.manifest?.collections?.parties ?? 0)+(realDatabase.manifest?.collections?.politicalMovements ?? 0)} organizzazioni · snapshot ${esc(realDatabase.manifest?.snapshotDate ?? '—')}` :'Partiti e persone reali restano invariati · tutto ciò che accade in partita è simulazione'}</span></footer>`;
}
function stateCatalogContent(state, catalog, options = {}) {
  const status = { loading: catalog.loadingPage === state.ui.activePage, error: catalog.errors[state.ui.activePage] ?? '' };
  if (state.ui.activePage === 'politici') return renderPoliticianArchive(catalog,{status,logoFor:options.logoFor});
  if (state.ui.activePage === 'partiti-lista') return renderPartyArchive(catalog,{status,logoFor:options.logoFor});
  if (state.ui.activePage === 'archivio') return renderArchiveBody(options.archive,{catalog,status,logoFor:options.logoFor,realLaws:options.realLaws});
  return '';
}
