import { canStartMode } from '../data/mode-access.js?v=20261228-2';
import { moveOnMap, renderWizardMap } from './wizard-map.js?v=20261228-2';
export { moveOnMap };
import { FAMILIES, cardsOf, defaultRegimeRole, modeIdOf, modeProfile, rolesOfScenario } from '../core/game-modes.js?v=20261228-2';
import { BRIEFS, BRIEF_SECTIONS } from '../core/mode-briefs.js?v=20261228-2';
import { residentsText } from '../core/municipal-rules.js?v=20261228-2';
import { MONTHS, parseBirth, splitBirth } from '../core/birth-date.js?v=20261228-2';
import { CAREER_LEVELS, ITALIAN_REGIONS, PROVINCIAL_LEVEL_PROBLEM, hasProvincialLevel, initialCareerStatistics } from '../data/regions.js?v=20261228-2';
import { DEFAULT_LOGO_SECONDARY, LOGO_SECONDARY_PALETTE, LOGO_SHAPES, LOGO_SYMBOLS, isLogoColor, partyLogoDataUrl } from './party-logo.js?v=20261228-2';
import { assetUrl, photo } from '../data/assets.js?v=20261228-2';
import { AREA_GROUPS, POLICY_AREAS } from '../data/simulation/policy-rules.js?v=20261228-2';
import { STARTING_ROLES, validateCareerStep } from '../core/career-rules.js?v=20261228-2';
import { accessoryShows, AVATAR_GROUPS, AVATAR_LABELS, AVATAR_OPTIONS, DEFAULT_AVATAR, PREMIUM_FIELDS, PREMIUM_LABELS, PREMIUM_OPTIONS, PREMIUM_ENTITLEMENT, PREMIUM_PACK_TITLES, isFreeItem, SHAPE_FIELDS, SHAPE_LABELS, SHAPE_LIMIT, normalizeAvatar, avatarForGender, premiumAllowed, premiumItemAllowed, isPassItem, seasonShown } from '../core/avatar.js?v=20261228-2';
import { avatarItemId } from '../data/cosmetics.js?v=20261228-2';
import { RETIRED_ITEMS } from '../data/chests.js?v=20261228-2';
import { avatarSvg } from './avatar-svg.js?v=20261228-2';
import { avatarFullSvg } from './stage-art.js?v=20261228-2';
import { DATA_SOURCES, isPendingReal, isSelectableParty } from '../data/schema.js?v=20261228-2';
import { DIFFICULTIES } from '../data/simulation/difficulty-rules.js?v=20261228-2';
import { POLL_SCENARIOS, SCENARIO_LIMITS } from '../core/poll-scenario.js?v=20261228-2';
import { startStep, startSummary } from './start-wizard.js?v=20261228-2';
import { START_PROFILES } from '../data/simulation/start-rules.js?v=20261228-2';
import { normalizeStart } from '../core/start-engine.js?v=20261228-2';
import { legacyBanner } from './hall-view.js?v=20261228-2';
import { formatDate } from '../core/time.js?v=20261228-2';
import { situationsOf, startSituation } from '../core/start-situations.js?v=20261228-2';

const POSITIONS = ['estrema sinistra', 'sinistra', 'centro-sinistra', 'centro', 'centro-destra', 'destra', 'estrema destra'];

const esc = (value = '') => String(value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const icon = (path, size = 17) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>`;
const iconPaths = {
  lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>', back: '<path d="m15 18-6-6 6-6M9 12h10"/>',
  person: '<circle cx="12" cy="8" r="4"/><path d="M5 21a7 7 0 0 1 14 0"/>', route: '<circle cx="6" cy="18" r="2"/><circle cx="18" cy="6" r="2"/><path d="M8 18h4a3 3 0 0 0 3-3V9a3 3 0 0 1 3-3"/>',
  party: '<path d="M4 5h16v14H4zM8 9h8M8 13h5"/>', summary: '<path d="M5 4h14v16H5zM8 8h8M8 12h8M8 16h5"/>',
  pin: '<path d="M12 21s-6-5.3-6-10a6 6 0 0 1 12 0c0 4.7-6 10-6 10z"/><circle cx="12" cy="11" r="2"/>', gauge: '<path d="M4 16a8 8 0 1 1 16 0"/><path d="m12 16 4-5"/>'
};
// The six screens of a new career, from the essential to the detail: who you are (with the avatar), the territory you start from, the career path, the party (or none), the advanced
// settings (difficulty and starting conditions) and the summary. Each screen runs the checks it gathers (career-rules: WIZARD_CHECKS, which keeps its own numbering).
import { WIZARD_STEPS, PARTY_ROLES, wizardStepsOf, altCareerDefaults } from '../core/wizard-path.js?v=20261228-2';
export { WIZARD_STEPS, PARTY_ROLES, wizardStepsOf, altCareerDefaults };
const LAST_STEP = WIZARD_STEPS.length;
const ico = (name, size) => icon(iconPaths[name], size);
const val = (draft, field) => esc(draft[field] ?? '');

export function makeCareerDraft(currentDate, parties = [], hall = []) {
  return {
    step: 1, gameMode: null, family: null, modeFamily: null, scenario: null, errors: [], firstName: '', lastName: '', birthDate: '', gender: 'uomo', avatar: { ...DEFAULT_AVATAR }, previousProfession: '', startingRole: null, startingOffice: null,
    region: '', territorialUnit: '', municipality: '', municipalityCode: '', municipalityQuery: '', municipalityLimit: 40,
    initialLevel: 'comunale', parliamentStartMode: 'real-context', parliamentaryGroupId: '', groupQuery: '',
    partyMode: 'independent', partyId: parties.find(isSelectableParty)?.id ?? '',
    partyName: '', partyAbbreviation: '', partyDescription: '', partyColor: '#264d82', partyOrientation: 'Centrismo civico',
    partyProgram: [], partyLogoMode: 'builder', partyLogoShape: 'cerchio', partyLogoSymbol: 'freccia', partyLogoSecondaryColor: DEFAULT_LOGO_SECONDARY, partyLogoUrl: '',
    partyPosition: 'centro', difficulty: 'normale', start: { profile: 'ordinaria', levels: {} }, hall, legacyId: '',
    pollMode: 'realistico', pollSeed: '', pollCustom: {},
    policyPositions: { economia: 3, welfare: 3, ambiente: 3, europa: 3 }, currentDate
  };
}

// territory: { units, municipalities, source } — the ISTAT list (territorial-units.json, municipalities.json), or
// { status: 'loading' | 'error', error } while it is missing. data: { loading, failed } — the other real data.
// The choice that comes before the six steps: how the career is played. «Realistica» keeps every requirement of the Italian system; «Sandbox» opens every candidacy of every election of the game (the
// incompatibilities between offices stay: they are told before the vote and applied after the win). The choice is saved with the career.
export const GAME_MODE_CARDS = Object.freeze([
  ['realistica', 'Realistica', 'Segui il tuo percorso politico: ti candidi solo se hai i requisiti, le condizioni di eleggibilità e i vincoli istituzionali del sistema italiano.', 'Vivi la politica seguendo le regole e le dinamiche della realtà.'],
  ['sandbox', 'Modalità libera', 'Ti candidi a qualsiasi elezione senza bisogno dei requisiti: per esempio alle provinciali senza essere sindaco, o al Quirinale senza avere 50 anni.', 'Le incompatibilità tra cariche restano: ti avvisiamo prima del voto e le applichiamo dopo la vittoria.']
]);
// What each mode is like at a glance: a tag, the difficulty and three advantages (the card says them before the long description).
const MODE_FACTS = Object.freeze({
  realistica: { tag: 'Consigliata', level: 'Difficoltà: impegnativa', dots: 3, perks: ['Requisiti e vincoli del sistema italiano', 'Carriera passo dopo passo, dal territorio', 'Ogni candidatura va conquistata'] },
  sandbox: { tag: 'Più libera', level: 'Difficoltà: accessibile', dots: 1, perks: ['Ti candidi a qualunque elezione', 'Ideale per esplorare il gioco', 'Restano le incompatibilità tra cariche'] }
});
// In an alternative scenario the player chooses WHO they are: the sovereign, the heir, a member of the court, the head of the regime, an officer, an opponent...
// The choice decides the offices, the powers and the first page of the career (the regime never creates a separate sovereign when the player wears the crown).
function roleChooser(picked, draft) {
  const scenario = picked?.id?.startsWith('alt:') ? picked.id.slice(4) : null;
  if (!scenario) return '';
  const roles = rolesOfScenario(scenario);
  const chosen = roles.some(item => item.id === draft.regimeRole) ? draft.regimeRole : defaultRegimeRole(scenario);
  return `<section class="wizard-roles" aria-labelledby="wizard-roles-title"><h3 id="wizard-roles-title">Chi sei in questo scenario</h3><div class="wizard-role-grid" role="radiogroup" aria-labelledby="wizard-roles-title">${roles.map(role => `<button type="button" role="radio" class="wizard-role${role.id === chosen ? ' selected' : ''}" aria-checked="${role.id === chosen}" data-wizard-role="${esc(role.id)}"><strong>${esc(role.label)}</strong><small>${esc(role.text)}</small></button>`).join('')}</div></section>`;
}
function renderModeGate(draft) {
  const factsOf = card => card.tag ? card : MODE_FACTS[card.id], lockOf = card => (card?.id?.startsWith('alt:') ? !canStartMode(card.id.slice(4)).ok : false);
  const cardHtml = card => {
    const facts = factsOf(card);
    const on = draft.pick === card.id, locked = lockOf(card);
    return `<button type="button" class="wizard-mode-card ${on ? 'selected' : ''}${locked ? ' is-locked' : ''}" data-wizard-mode="${esc(card.id)}" aria-pressed="${on}"><span class="mode-top"><span class="mode-tag">${esc(facts.tag)}</span>${locked ? `<span class="mode-lock">${ico('lock', 13)}Bloccata</span>` : ''}<span class="mode-level" aria-label="${esc(facts.level)}">${[1, 2, 3].map(n => `<i class="${n <= facts.dots ? 'on' : ''}"></i>`).join('')}<em>${esc(facts.level)}</em></span></span><strong>${esc(card.label)}</strong><span class="mode-text">${esc(card.text)}</span><ul class="mode-perks">${facts.perks.map(perk => `<li>${esc(perk)}</li>`).join('')}</ul><small>${esc(card.note)}</small><span class="mode-pick">${on ? 'Selezionata' : locked ? 'Leggi la scheda' : 'Scegli questa modalità'}</span></button>`;
  };
  // One screen, two families: the cards of each family under its own heading (the classic republic first, then the alternative scenarios).
  const familyBlock = item => `<section class="wizard-family" data-family-card="${item.id}" aria-labelledby="family-${item.id}"><header class="wizard-family-head"><span class="mode-tag">${esc(item.tagline)}</span><h2 id="family-${item.id}">${esc(item.label)}</h2><p>${esc(item.text)}</p></header><div class="wizard-mode-cards${item.id === 'alternativa' ? ' is-scenarios' : ''}" role="group" aria-label="${esc(item.label)}">${cardsOf(item.id).map(cardHtml).join('')}</div></section>`;
  // The dossier of the mode picked: read before the career is created (what it is, where it starts, institutions, roles, mechanics, goals, rules, what is NOT available).
  const lockedNote = `<div class="wizard-locked" role="note">${ico('lock', 20)}<div><strong>Modalità bloccata</strong><p>Per iniziare una nuova carriera serve lo sblocco di questa modalità. Non è ancora disponibile all’acquisto.</p><p>Le carriere già iniziate in questa modalità restano apribili da «Carica partita».</p></div><button type="button" class="secondary-button" data-wizard-mode-shop>Vedi nel Negozio</button></div>`;
  const picked = [...Object.values(FAMILIES).flatMap(item => cardsOf(item.id))].find(card => card.id === draft.pick);
  const brief = picked ? BRIEFS[picked.id] : null;
  const dossier = brief ? `<section class="wizard-dossier" data-dossier="${esc(picked.id)}" aria-labelledby="dossier-title" tabindex="-1"><header><span class="mode-tag">SCHEDA</span><h2 id="dossier-title">${esc(picked.label)}</h2><p>${esc(brief.represents)}</p></header><div class="wizard-dossier-grid">${BRIEF_SECTIONS.filter(([key]) => key !== 'represents').map(([key, title]) => `<article class="dossier-block${key === 'not' ? ' is-not' : ''}"><h3>${esc(title)}</h3>${Array.isArray(brief[key]) ? `<ul>${brief[key].map(item => `<li>${esc(item)}</li>`).join('')}</ul>` : `<p>${esc(brief[key])}</p>`}</article>`).join('')}</div>${lockOf(picked) ? lockedNote : `${roleChooser(picked, draft)}<button type="button" class="wizard-begin" data-wizard-begin>Crea la carriera: ${esc(picked.label)}<span aria-hidden="true">→</span></button>`}</section>` : `<p class="wizard-dossier-hint" role="status">Scegli una famiglia e uno scenario: qui leggerai la scheda completa prima di creare la carriera.</p>`;
  return `<div class="wizard-backdrop" data-wizard-backdrop><section class="career-wizard wizard-mode-gate" data-step="0" role="dialog" aria-modal="true" aria-labelledby="wizard-title">
    <aside class="wizard-aside"><div class="wizard-brand"><img class="brand-logo wizard-logo" src="icons/logo-politicando-640.webp" srcset="icons/logo-politicando-240.webp 240w, icons/logo-politicando-640.webp 640w" sizes="88px" width="88" height="88" alt="POLITICANDO 2026" decoding="async" /></div><span class="wizard-aside-label">NUOVA CARRIERA</span><h2>Una storia<br/>da scrivere.</h2><p>Prima di cominciare scegli come giocare: una carriera classica ha sei passaggi (territorio, percorso e partito compresi); uno scenario alternativo quattro, perché è la carica a decidere il resto.</p></aside>
    <div class="wizard-main"><header class="wizard-header"><div><span class="wizard-kicker">PRIMA DI COMINCIARE</span><h1 id="wizard-title">Come vuoi giocare?</h1><p>Tre passi: la famiglia, lo scenario, la scheda con le regole. Poi crei la carriera. La scelta resta con questa carriera.</p></div><button class="wizard-x" type="button" aria-label="Annulla nuova carriera" data-wizard-action="cancel">×</button></header>
      <div class="wizard-body">${legacyBanner(draft)}${Object.values(FAMILIES).map(familyBlock).join('')}${dossier}</div>
      <footer class="wizard-footer"><button type="button" class="wizard-cancel" data-wizard-action="cancel">Annulla</button>${picked ? `<span class="wizard-footer-pick"><small>Scelta</small><b>${esc(picked.label)}</b><button type="button" class="text-link" data-wizard-dossier>Leggi la scheda</button></span>${lockOf(picked) ? `<span class="mode-lock is-foot">${ico('lock', 14)}Bloccata</span>` : `<button type="button" class="primary-button" data-wizard-begin>Continua ${ico('arrow', 16)}</button>`}` : '<span class="wizard-footer-note">Scegli una modalità: la scheda con regole, istituzioni e cariche compare sotto. Non potrai cambiarla dopo.</span>'}</footer>
    </div>
  </section></div>`;
}
// The date of birth as three simple fields (day, month, year) for a phone, with the same «YYYY-MM-DD» in a hidden field: what the game saves is unchanged.
export function birthField(d, today) {
  const split = d.birthDate ? splitBirth(d.birthDate) : { day: d.birthDay ?? '', month: d.birthMonth ?? '', year: d.birthYear ?? '' };
  const parsed = parseBirth(split, today);
  const hint = parsed.error ?? (parsed.iso ? `Hai ${parsed.age} anni.` : 'Scrivi il giorno, scegli il mese e scrivi l’anno di quattro cifre.');
  return `<fieldset class="birth-field" data-birth data-birth-today="${esc(today)}"><legend>Data di nascita</legend>
    <div class="birth-row">
      <label>Giorno<input name="birthDay" value="${esc(split.day)}" inputmode="numeric" pattern="[0-9]*" maxlength="12" placeholder="GG" autocomplete="bday-day" enterkeyhint="next" aria-describedby="birth-hint" /></label>
      <label>Mese<select name="birthMonth" autocomplete="bday-month" aria-describedby="birth-hint"><option value="">Mese</option>${MONTHS.map((month, index) => `<option value="${index + 1}"${String(index + 1) === String(split.month) ? ' selected' : ''}>${month[0].toUpperCase()}${month.slice(1)}</option>`).join('')}</select></label>
      <label>Anno<input name="birthYear" value="${esc(split.year)}" inputmode="numeric" pattern="[0-9]*" maxlength="4" placeholder="AAAA" autocomplete="bday-year" aria-describedby="birth-hint" /></label>
    </div>
    <input type="hidden" name="birthDate" value="${esc(parsed.iso ?? '')}" />
    <small id="birth-hint" class="birth-hint${parsed.error ? ' is-error' : ''}" data-birth-hint role="status" aria-live="polite">${esc(hint)}</small></fieldset>`;
}
export function renderCareerWizard(state, draft, realParties = [], logoFor = () => null, parliamentaryGroups = [], partyLeaderships = [], politicalFigures = [], realPoliticians = [], territory = null, data = null, pollView = null) {
  if (!draft.gameMode) return renderModeGate(draft);
  const steps = wizardStepsOf(draft);
  const LAST_STEP = steps.length;
  const alt = draft.modeFamily === 'alternativa';
  const level = CAREER_LEVELS[draft.initialLevel];
  const parties = [...state.dataset.parties.filter(isSelectableParty), ...realParties.filter(isSelectableParty)];
  const activeStep = steps[draft.step - 1] ?? steps[0];
  const view = activeStep[3];
  const place = chosenPlace(draft, territory);
  const body = view === 1 ? profileStep(state, draft) : view === 'scenario' ? scenarioStep(draft, parties, parliamentaryGroups) : view === 2 ? startingPoint(draft, territory) : view === 3 ? careerStep(draft, place, parliamentaryGroups, realPoliticians) : view === 4 ? partyStep(draft, parties, logoFor, parliamentaryGroups, partyLeaderships, politicalFigures) : view === 5 ? advancedStep(draft, pollView) : view === 'match' ? matchSummary(draft, place, level, parties, steps) : alt ? altSummaryStep(draft, parties) : summaryStep(draft, parties, level, parliamentaryGroups, place, pollView);
  // «Annulla» is there at every step (and the × in the header): it always goes back to the initial menu, without creating or loading anything.
  const backButton = `${draft.step > 1 ? `<button type="button" class="secondary-button wizard-back" data-wizard-action="back">${ico('back', 16)} Indietro</button>` : ''}<button type="button" class="wizard-cancel" data-wizard-action="cancel">Annulla</button>`;
  const actionButton = draft.step === LAST_STEP
    ? `<button type="button" class="primary-button is-hero cta-main" data-wizard-action="finish">${draft.match ? draft.match.place ? 'Entra nella partita' : 'Crea la partita' : 'Inizia carriera'} ${ico('arrow', 16)}</button>`
    : `<button type="button" class="primary-button" data-wizard-action="next">Continua ${ico('arrow', 16)}</button>`;
  // When the career in progress cannot be kept, the new one does not start: the box says why and offers the file of the career in progress.
  const exportBox = draft.blocked ? `<div class="wizard-errors wizard-blocked" role="alert"><button type="button" class="secondary-button" data-wizard-action="export-current">Esporta la carriera in corso su file</button>${draft.exported ? '<span>File scaricato: controlla che sia nella cartella dei download prima di liberare spazio.</span>' : ''}</div>` : '';
  const errorBox = `${draft.errors?.length ? `<div class="wizard-errors" role="alert">${draft.errors.map(error => `<span>${esc(error)}</span>`).join('')}</div>` : ''}${exportBox}`;
  // Real data that did not arrive (parties, groups, people): the wizard goes on with the rest and offers a new attempt.
  const dataBox = data?.failed?.length ? `<div class="wizard-data-alert" role="alert"><span>Non è stato possibile caricare: ${esc(data.failed.join(', '))}. Le scelte che ne dipendono restano vuote finché i dati non arrivano.</span><button type="button" class="secondary-button" data-wizard-retry-data>Riprova</button></div>` : '';
  return wizardShell({
    step: draft.step, steps, label: draft.match ? 'MULTIPLAYER' : 'NUOVA CARRIERA', headline: draft.match ? 'Stesso punto<br/>di partenza.' : 'Una storia<br/>da scrivere.', chipsLabel: draft.match ? 'Passaggi della partita' : 'Passaggi della nuova carriera', closeLabel: draft.match ? 'Annulla la partita' : 'Annulla nuova carriera', cancel: 'data-wizard-action="cancel"', backdrop: 'data-wizard-backdrop',
    about: draft.match ? 'Scegli chi sei e quale partito guidi. Comune, risorse, peso del partito, calendario e sondaggi sono uguali per tutti.' : alt ? 'Chi sei, quale carica ricopri nello scenario, quando e in quale situazione entri in scena: quattro passaggi.' : 'Chi sei, da dove parti, quale carriera scegli, con quale partito e con quali regole: sei passaggi, dal più importante al dettaglio.',
    foot: draft.match ? 'La partita vive sul server: le tue carriere non cambiano.' : 'Il salvataggio avviene solo quando inizi la carriera.', title: activeStep[1], intro: draft.match ? matchIntro(view) : stepIntro(view, alt), body: `${legacyBanner(draft)}${errorBox}${dataBox}${body}`,
    footer: `${backButton}<span class="wizard-footer-note">${draft.step < LAST_STEP ? 'Puoi tornare indietro e modificare ogni scelta.' : draft.match ? 'La partita comincia quando tutti i posti sono pieni.' : `Avvio della carriera il ${esc(fmtDay(draft.currentDate ?? state.clock.currentDate))}.`}</span>${actionButton}`
  });
}
// The frame of a guided path: side panel with the steps, progress, chips, title, body, footer. ONE frame for the two places that ask the player to build something: the new career (above) and a Multiplayer
// match (ui/mp-wizard.js). It knows nothing of either: the texts, the body and the buttons come from the caller. `steps`: [name, title, icon].
export function wizardShell({ step, steps, label, headline, about, foot, title, intro, body, footer, chipsLabel, closeLabel, cancel, backdrop = '', aside = '', kind = '' }) {
  const LAST_STEP = steps.length;
  return `<div class="wizard-backdrop" ${backdrop}><section class="career-wizard${kind ? ` ${kind}` : ''}" data-step="${step}" role="dialog" aria-modal="true" aria-labelledby="wizard-title">
    <aside class="wizard-aside"><div class="wizard-brand"><img class="brand-logo wizard-logo" src="icons/logo-politicando-640.webp" srcset="icons/logo-politicando-240.webp 240w, icons/logo-politicando-640.webp 640w" sizes="88px" width="88" height="88" alt="POLITICANDO 2026" decoding="async" /></div><span class="wizard-aside-label">${label}</span><h2>${headline}</h2><p>${about}</p><div class="wizard-steps">${steps.map((s, i) => `<div class="wizard-step ${step === i + 1 ? 'current' : ''} ${step > i + 1 ? 'complete' : ''}"><span class="wizard-step-icon">${step > i + 1 ? '✓' : ico(s[2], 16)}</span><span><small>PASSAGGIO ${String(i + 1).padStart(2, '0')}</small><strong>${s[0]}</strong></span></div>`).join('')}</div>${aside}<div class="wizard-aside-foot"><span class="live-dot"></span><span>${foot}</span></div></aside>
    <div class="wizard-main"><header class="wizard-header"><div><div class="wizard-progress" role="progressbar" aria-label="Avanzamento" aria-valuemin="1" aria-valuemax="${LAST_STEP}" aria-valuenow="${step}">${steps.map((_, i) => `<i class="${step > i + 1 ? 'done' : step === i + 1 ? 'current' : ''}"></i>`).join('')}</div><ol class="wizard-chips" aria-label="${chipsLabel}">${steps.map((st, i) => `<li class="${step > i + 1 ? 'done' : step === i + 1 ? 'current' : ''}" ${step === i + 1 ? 'aria-current="step"' : ''}><span>${step > i + 1 ? '✓' : i + 1}</span><b>${st[0]}</b></li>`).join('')}</ol><span class="wizard-kicker">PASSAGGIO ${String(step).padStart(2, '0')} <i>/</i> ${String(LAST_STEP).padStart(2, '0')}</span><h1 id="wizard-title">${title}</h1><p>${intro}</p></div><button class="wizard-x" type="button" aria-label="${closeLabel}" ${cancel}>×</button></header>
      <div class="wizard-body">${body}</div>
      <footer class="wizard-footer">${footer}</footer>
    </div>
  </section></div>`;
}

const matchIntro = view => view === 1 ? 'Nome, età, lavoro e volto raccontano chi sei: non danno vantaggi.' : view === 4 ? 'Guidi un partito esistente o ne fondi uno. In partita tutti partono con lo stesso peso nei sondaggi.' : 'Quello che hai scelto tu e quello che è uguale per tutti.';
// The summary of a match: what is mine, and what is the same for everybody.
function matchSummary(d, place, level, parties, steps) {
  const party = d.partyMode === 'new' ? { officialName: d.partyName } : parties.find(item => item.id === d.partyId), fixed = d.match.place, step = view => steps.findIndex(item => item[3] === view) + 1;
  const row = (kicker, title, text, view) => `<section class="summary-section"><div class="summary-section-heading"><div><span>${kicker}</span><strong>${title}</strong></div>${view ? `<button type="button" data-wizard-goto="${step(view)}">Modifica</button>` : ''}</div><small>${text}</small></section>`;
  const town = fixed ? `Comune di ${esc(fixed.municipality)}` : 'Un comune estratto dal server';
  return `<div class="summary-sheet">${row('CHI SEI', esc(`${d.firstName} ${d.lastName}`.trim() || 'Senza nome'), esc(d.previousProfession || 'Professione da scegliere'), 1)}${row('IL TUO PARTITO', esc(party?.officialName || 'Da scegliere'), d.partyMode === 'new' ? 'Lo fondi tu e lo guidi.' : 'Lo guidi da segretario nazionale.', 4)}${row('DOVE SI GIOCA', town, fixed ? 'Estratto quando è nata la partita, uguale per tutti.' : 'Lo leggi appena la partita è creata, uguale per tutti.', null)}<section class="summary-section"><div class="summary-section-heading"><div><span>UGUALE PER TUTTI</span><strong>${esc(level?.label ?? 'Consiglio comunale')}</strong></div></div><div class="summary-facts"><span>Stesse risorse e stessi punti azione</span><span>Stesso peso dei partiti nel primo sondaggio</span><span>Stesse statistiche, stessa difficoltà, stesso calendario</span><span>Scenario Classica realistica</span></div></section></div>`;
}
function stepIntro(step, alt = false) {
  if (step === 'scenario') return 'La carica che ricopri decide poteri, mosse e prima pagina della carriera. Scegli anche in quale situazione trovi il Paese: la data di inizio è una sola per tutti.';
  if (alt && step === 2) return 'Il comune da cui vieni. Il potere si gioca in tutto lo Stato, ma nella tua regione ti conoscono: lì ogni mossa vale di più. Roma è proposta, puoi cambiarla.';
  if (alt && step === 6) return 'Controlla le scelte: nello scenario alternativo candidatura e livello amministrativo non servono, li decide la carica.';
  return [
    'Il tuo politico: nome, data di nascita, genere, il lavoro che facevi prima e il suo volto. I dati servono solo a questa carriera.',
    'Il territorio da cui parti: regione, provincia o città metropolitana e comune (elenco ufficiale ISTAT aggiornato al 21 febbraio 2026).',
    'Il percorso con cui cominci: dal consiglio comunale alla Camera, fino agli scenari di Presidente del Consiglio e della Repubblica. Compaiono solo le scelte del percorso che selezioni.',
    'Scegli l’appartenenza e, solo se hai un partito, la posizione che ricopri già. Partito e gruppo parlamentare non sono la stessa cosa.',
    'Le scelte di contorno hanno già un valore predefinito: apri solo ciò che vuoi cambiare. La difficoltà resta per tutta la carriera; le condizioni di partenza continuano a pesare.',
    'Controlla le scelte: potrai correggere ogni passaggio prima di confermare.'
  ][step - 1];
}
// ---------- where: Regione → (provincia) → Comune, from the ISTAT list ----------
const fold = value => String(value ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’']/g, ' ').toLocaleLowerCase('it-IT').replace(/\s+/g, ' ').trim();
const searchKeys = new WeakMap();
const keysOf = municipalities => { if (!searchKeys.has(municipalities)) searchKeys.set(municipalities, municipalities.map(item => fold(`${item.name} ${item.alt ?? ''}`))); return searchKeys.get(municipalities); };
const unitLabel = unit => `${unit.name}${unit.sigla ? ` (${unit.sigla})` : ''}`;
// The chosen comune with its unit and region (null until one is picked from the list).
export function chosenPlace(d, territory) {
  const municipality = territory?.municipalities?.find(item => item.code === d.municipalityCode) ?? null;
  const unit = municipality ? territory.units.find(item => item.code === municipality.unit) ?? null : null;
  return municipality && unit ? { municipality, unit, region: unit.gameRegion } : null;
}
// A choice of the second rank: shut by default (the default value is already good), and left as the player puts it.
// Open or shut as the player left it (draft.open), otherwise by its default.
const more = (d, key, title, hint, body, open = false) => `<details class="wizard-more" data-wizard-more="${key}" ${(d.open?.[key] ?? open) ? 'open' : ''}><summary data-wizard-toggle="${key}"><span>${title}</span>${hint ? `<small>${hint}</small>` : ''}</summary><div class="wizard-more-body">${body}</div></details>`;
export const wizardBlock = (kicker, title, body) => `<section class="wizard-block"><header class="wizard-block-head"><span>${kicker}</span><strong>${title}</strong></header>${body}</section>`;
// Screen 2: the territory the career starts from (region, province or metropolitan city, comune: the essential).
function startingPoint(d, territory) {
  return wizardBlock('DOVE', 'Il territorio da cui parti', whereStep(d, territory));
}
// Screen 3: the career path, on its own page: the cards of every supported path (CAREER_LEVELS and the two institutional scenarios) and, only for the path chosen, its dependent options
// (the group of the Parliament, the context of the Prime Minister). `place` is the comune chosen on the previous screen.
function careerStep(d, place, parliamentaryGroups, realPoliticians) {
  const where = place ? `<div class="wizard-place-selected career-where"><span class="source-pill">DATO REALE · ISTAT</span><strong>Comune di ${esc(place.municipality.name)}</strong><small>${esc(place.unit.type)} di ${esc(unitLabel(place.unit))} · ${esc(place.region)}</small><button type="button" class="secondary-button" data-wizard-goto="2">Cambia territorio</button></div>` : '';
  return where + wizardBlock('RUOLO E SCENARIO', 'La carica o il percorso', levelStep(d, parliamentaryGroups, realPoliticians, place));
}
// Screen 5: difficulty (three cards, one chosen) and the starting conditions, shut under their current choice.
function advancedStep(d, pollView) {
  const start = START_PROFILES[normalizeStart(d.start).profile];
  if (d.modeFamily === 'alternativa') return difficultyStep(d) + more(d, 'start', 'Condizioni di partenza', `${esc(start?.label ?? 'Ordinaria')} · outsider, debiti, carriera consolidata o scenario tuo`, startStep(d));
  const situation = startSituation(d.situation);
  return difficultyStep(d) + more(d, 'situation', 'Situazione di partenza', `${esc(situation.label)}${` · dal ${esc(fmtDay(d.currentDate))}`}`, situationBlock(d, 'classica'), Boolean(d.situation && d.situation !== 'ordinaria')) + pollStep(d, pollView) + more(d, 'start', 'Condizioni di partenza', `${esc(start?.label ?? 'Ordinaria')} · outsider, debiti, partito diviso, carriera consolidata o scenario tuo`, startStep(d));
}
function whereStep(d, territory) {
  const regionSelect = `<label>Regione<select name="region" data-wizard-region><option value="">Scegli la regione</option>${ITALIAN_REGIONS.map(region => `<option value="${esc(region)}" ${d.region === region ? 'selected' : ''}>${esc(region)}</option>`).join('')}</select></label>`;
  const note = `<div class="wizard-data-note">Fonte: ${territory?.sourceUrl ? `<a href="${esc(territory.sourceUrl)}" target="_blank" rel="noopener noreferrer">${esc(territory.sourceName ?? 'ISTAT')} ↗</a>` : 'ISTAT, Elenco dei comuni italiani (21 febbraio 2026)'} · ${Number(territory?.municipalities?.length ?? 7894).toLocaleString('it-IT')} comuni, codici e denominazioni 2026 (compreso il nuovo assetto della Sardegna). Dato reale, in sola lettura: la tua carriera resta una simulazione.</div>`;
  // The ISTAT list is compulsory: while it is loading the wizard says so; if it failed, the reason and “Riprova”.
  if (!territory?.municipalities?.length) return `<div class="wizard-form-grid">${regionSelect}</div>${territory?.status === 'error'
    ? `<div class="wizard-data-alert" role="alert"><span>L’elenco ISTAT dei comuni non è stato caricato${territory.error ? ` (${esc(territory.error)})` : ''}. Il comune va scelto da quell’elenco: controlla la connessione e riprova.</span><button type="button" class="secondary-button" data-wizard-retry-data>Riprova</button></div>`
    : '<div class="empty-inline" role="status">Caricamento dell’elenco ISTAT dei comuni…</div>'}${note}`;
  // The search by name works from the start, over the whole country; with a region chosen it looks there first, and widens to Italy when the region has no comune with that name.
  const search = `<label class="wizard-full-field">Cerca il comune<input type="search" name="municipalityQuery" data-wizard-municipality-search value="${val(d, 'municipalityQuery')}" placeholder="Nome del comune…" autocomplete="off" /></label>`;
  const query = fold(d.municipalityQuery), keys = keysOf(territory.municipalities), unitOf = new Map(territory.units.map(unit => [unit.code, unit])), limit = Math.max(40, Number(d.municipalityLimit) || 40);
  const find = allowed => territory.municipalities.map((item, index) => [item, keys[index]]).filter(([item, key]) => (!allowed || allowed.has(item.unit)) && (!query || key.includes(query)))
    .sort(([a, keyA], [b, keyB]) => (query ? Number(!keyB.startsWith(query)) - Number(!keyA.startsWith(query)) : 0) || a.name.localeCompare(b.name, 'it')).map(([item]) => item);
  const option = (item, wide = false) => `<button type="button" class="municipality-option ${d.municipalityCode === item.code ? 'selected' : ''}" data-municipality-code="${esc(item.code)}" aria-pressed="${d.municipalityCode === item.code}"><strong>${esc(item.name)}${item.alt ? ` <em>/ ${esc(item.alt)}</em>` : ''}</strong><small>${esc(unitLabel(unitOf.get(item.unit) ?? { name: '' }))}${wide ? ` · ${esc(unitOf.get(item.unit)?.gameRegion ?? '')}` : ''}${item.capital ? ' · capoluogo' : ''} · ${esc(residentsText(item.code))}</small></button>`;
  const countText = found => found.length ? `Mostrati ${Math.min(limit, found.length).toLocaleString('it-IT')} di ${found.length.toLocaleString('it-IT')} comuni` : 'Nessun comune corrisponde alla ricerca.';
  const listOf = (found, wide) => `<div class="wizard-party-count">${countText(found)}</div><div class="municipality-list">${found.slice(0, limit).map(item => option(item, wide)).join('')}</div>${found.length > limit ? '<button type="button" class="wizard-show-more" data-wizard-show-municipalities>Mostra altri comuni</button>' : ''}`;
  const layout = side => `<div class="wz-where">${renderWizardMap(d, territory, chosenPlace(d, territory))}<div class="wz-side">${side}</div></div>`;
  if (!d.region) return layout(`<div class="wizard-form-grid wizard-where-grid">${regionSelect}${search}</div>${query.length > 1 ? listOf(find(null), true) : `<div class="wizard-place-hint">${ico('pin', 18)}<span>Scegli la regione sulla mappa o dall’elenco, oppure scrivi subito il nome del comune.</span></div><div class="wz-regions" role="group" aria-label="Regioni">${ITALIAN_REGIONS.map(name => `<button type="button" data-map-region="${esc(name)}">${esc(name)}</button>`).join('')}</div>`}`) + note;
  const units = territory.units.filter(unit => unit.gameRegion === d.region).sort((a, b) => a.name.localeCompare(b.name, 'it'));
  const unitSelect = `<label>Provincia o città metropolitana<select name="territorialUnit" data-wizard-unit><option value="">Tutte (${units.length})</option>${units.map(unit => `<option value="${esc(unit.code)}" ${d.territorialUnit === unit.code ? 'selected' : ''}>${esc(unitLabel(unit))} · ${esc(unit.type)}</option>`).join('')}</select></label>`;
  const allowed = new Set((d.territorialUnit ? units.filter(unit => unit.code === d.territorialUnit) : units).map(unit => unit.code));
  const here = find(allowed), elsewhere = !here.length && query.length > 1 ? find(null) : [], matches = here.length ? here : elsewhere;
  const place = chosenPlace(d, territory);
  const unitChosen = units.find(unit => unit.code === d.territorialUnit);
  const trail = `<nav class="wizard-place-trail" aria-label="Territorio scelto"><span>${esc(d.region)}</span>${unitChosen || place ? `<span>${esc(unitLabel(place?.unit ?? unitChosen))}</span>` : ''}${place ? `<span class="is-current">${esc(place.municipality.name)}</span>` : '<span class="is-pending">scegli il comune</span>'}</nav>`;
  const chosen = place ? `<div class="wizard-place-selected"><span class="source-pill">DATO REALE · ISTAT</span><strong>Comune di ${esc(place.municipality.name)}${place.municipality.alt ? ` / ${esc(place.municipality.alt)}` : ''}</strong><small>${esc(place.unit.type)} di ${esc(unitLabel(place.unit))} · ${esc(place.region)} · codice ISTAT ${esc(place.municipality.code)}</small><small class="wizard-residents" data-residents="${esc(place.municipality.code)}">${esc(residentsText(place.municipality.code))}</small><small>Sarà il territorio iniziale della tua carriera.</small></div>` : '<div class="wizard-place-selected is-empty">Nessun comune scelto: cercalo nell’elenco.</div>';
  return `${trail}${layout(`<div class="wizard-form-grid wizard-where-grid">${regionSelect}${search}</div>
    ${more(d, 'province', 'Filtra per provincia o città metropolitana', unitChosen ? esc(unitLabel(unitChosen)) : `tutte (${units.length})`, `<div class="wizard-form-grid">${unitSelect}</div>`, Boolean(d.territorialUnit))}
    ${chosen}
    ${more(d, 'comuni', place ? 'Cambia comune' : 'Elenco dei comuni', esc(countText(matches)), `${elsewhere.length ? '<p class="wizard-place-hint">Nessun comune con questo nome qui: ecco quelli del resto d’Italia.</p>' : ''}${listOf(matches, elsewhere.length > 0)}`, !place || elsewhere.length > 0)}`)}${note}`;
}
// ---------- the opening poll: the real Supermedia, an invented but plausible picture drawn from a seed, or the numbers the player writes ----------
const fmt1 = value => (Math.round(Number(value) * 10) / 10).toFixed(1).replace('.', ',');
export const pollScenarioOf = d => ({ mode: d.pollMode ?? 'realistico', seed: d.pollSeed ?? '', custom: d.pollCustom ?? {} });
function pollStep(d, view) {
  const mode = view?.mode ?? d.pollMode ?? 'realistico';
  const heading = `<div class="summary-section-heading"><div><span>SONDAGGIO INIZIALE</span><strong>${esc(POLL_SCENARIOS[mode]?.label ?? 'Realistico')}</strong></div></div>`;
  if (!view?.available) return `<section class="summary-section poll-scenario">${heading}<small>La Supermedia reale non è ancora stata caricata: la partita partirà dai dati disponibili.</small></section>`;
  const cards = Object.entries(POLL_SCENARIOS).map(([id, item]) => `<label class="difficulty-card ${mode === id ? 'selected' : ''}"><input type="radio" name="pollMode" value="${id}" ${mode === id ? 'checked' : ''} /><strong>${esc(item.label)}</strong><small>${esc(item.detail)}</small></label>`).join('');
  const base = view.base ? `${esc(view.base.label)} del ${esc(formatDate(view.base.referenceDate ?? view.base.publishedAt))}` : 'Supermedia reale';
  const custom = mode === 'personalizzato';
  const rows = view.rows.map(row => {
    const cell = custom
      ? `<input type="number" inputmode="decimal" step="0.1" min="${SCENARIO_LIMITS.minShare}" max="${SCENARIO_LIMITS.maxShare}" name="poll_${esc(row.partyId)}" value="${esc(d.pollCustom?.[row.partyId] ?? row.share)}" aria-label="${esc(row.label)}: percentuale nel sondaggio iniziale" />`
      : `<b>${fmt1(row.share)}%</b>`;
    return `<li class="poll-scenario-row"><span class="poll-scenario-name">${esc(row.label)}</span><span class="poll-scenario-real" title="Supermedia reale">${fmt1(row.real)}%</span><span class="poll-scenario-new">${cell}</span></li>`;
  }).join('');
  const table = `<ul class="poll-scenario-table" aria-label="Sondaggio iniziale: reale e della partita"><li class="poll-scenario-row is-head"><span>Forza</span><span>Reale</span><span>In partita</span></li>${rows}<li class="poll-scenario-row is-others"><span class="poll-scenario-name">Altri</span><span class="poll-scenario-real">${fmt1(view.realOthers)}%</span><span class="poll-scenario-new"><b>${fmt1(view.others)}%</b></span></li></ul>`;
  const seed = mode === 'casuale' ? `<div class="poll-scenario-seed"><label>Seme<input name="pollSeed" data-poll-seed value="${esc(d.pollSeed ?? '')}" maxlength="40" autocomplete="off" spellcheck="false" placeholder="Un testo qualsiasi" /></label><button type="button" class="secondary-button" data-poll-new-seed>Nuovo seme</button></div>` : '';
  const tools = custom ? `<div class="poll-scenario-seed"><button type="button" class="secondary-button" data-poll-fit>Porta a 100</button><button type="button" class="secondary-button" data-poll-reset>Rimetti i valori reali</button></div>` : '';
  const problems = view.problems?.length ? `<ul class="poll-problems" role="alert">${view.problems.map(item => `<li>${esc(item)}</li>`).join('')}</ul>` : '';
  const total = `<p class="poll-scenario-total ${view.problems?.length ? 'is-bad' : ''}" role="status">Totale <b>${fmt1(view.partiesTotal + view.others)}%</b> · partiti ${fmt1(view.partiesTotal)}% + Altri ${fmt1(view.others)}%</p>`;
  const note = mode === 'realistico'
    ? `Parti dal sondaggio reale: ${base} (${esc(view.base?.sourceName ?? 'fonte')}).`
    : `Quadro simulato sulle stesse forze di ${base}: i dati reali restano intatti e il sondaggio è segnato ovunque come «scenario», mai come dato della fonte. Dalla prima settimana i sondaggi sono comunque simulati.`;
  return `<section class="summary-section poll-scenario">${heading}<div class="difficulty-grid" role="radiogroup" aria-label="Sondaggio iniziale">${cards}</div>${seed}${more(d, 'poll', mode === 'realistico' ? 'Vedi le percentuali di partenza' : 'Le percentuali di partenza', `${fmt1(view.total)}% con Altri`, table + tools + total + problems, mode !== 'realistico')}<small>${note}</small></section>`;
}
function difficultyStep(d) {
  const setting = DIFFICULTIES[d.difficulty] ?? DIFFICULTIES.normale;
  return '<section class="summary-section difficulty-section"><div class="summary-section-heading"><div><span>DIFFICOLTÀ</span><strong>' + esc(setting.label) + '</strong></div></div><div class="difficulty-grid" role="radiogroup" aria-label="Difficoltà della partita">' + Object.entries(DIFFICULTIES).map(([id, item]) => '<label class="difficulty-card ' + ((d.difficulty ?? 'normale') === id ? 'selected' : '') + '"><input type="radio" name="difficulty" value="' + id + '" ' + ((d.difficulty ?? 'normale') === id ? 'checked' : '') + ' /><strong>' + esc(item.label) + '</strong><em>' + esc(item.short) + '</em><small>' + esc(item.detail) + '</small></label>').join('') + '</div><small>Si sceglie all’inizio e resta per tutta la carriera.</small></section>';
}
// The previous job: a list to choose from, with «Altro» to write one's own; the value kept in the draft is always the text itself (previousProfession), as before.
export const PROFESSIONS = Object.freeze(['Insegnante', 'Avvocato', 'Medico', 'Infermiere', 'Ingegnere', 'Imprenditore', 'Commerciante', 'Artigiano', 'Agricoltore', 'Operaio', 'Impiegato', 'Dirigente d’azienda', 'Libero professionista', 'Giornalista', 'Docente universitario', 'Ricercatore', 'Funzionario pubblico', 'Sindacalista', 'Studente', 'Pensionato']);
function professionField(d) {
  const text = String(d.previousProfession ?? '').trim();
  const choice = PROFESSIONS.includes(text) ? text : (text || d.professionChoice === 'altro') ? 'altro' : '';
  return '<label class="wizard-full-field">Professione precedente<select name="professionChoice" autocomplete="off"><option value="" ' + (choice === '' ? 'selected' : '') + '>Scegli dall’elenco…</option>' + PROFESSIONS.map(item => '<option value="' + esc(item) + '" ' + (choice === item ? 'selected' : '') + '>' + esc(item) + '</option>').join('') + '<option value="altro" ' + (choice === 'altro' ? 'selected' : '') + '>Altro…</option></select></label>'
    + (choice === 'altro' ? '<label class="wizard-full-field">Scrivi la professione<input name="previousProfession" value="' + val(d, 'previousProfession') + '" autocomplete="organization-title" maxlength="100" placeholder="Es. restauratrice, pilota, musicista" /></label>' : '<input type="hidden" name="previousProfession" value="' + esc(choice) + '" />');
}
function profileStep(state, d) {
  return `<section class="summary-section wizard-profile"><div class="summary-section-heading"><div><span>CHI SEI</span><strong>Il tuo politico</strong></div></div><div class="wizard-form-grid">
    <label>Nome<input name="firstName" value="${val(d, 'firstName')}" autocomplete="given-name" maxlength="40" placeholder="Il tuo nome" /></label>
    <label>Cognome<input name="lastName" value="${val(d, 'lastName')}" autocomplete="family-name" maxlength="50" placeholder="Il tuo cognome" /></label>
    ${birthField(d, d.currentDate ?? state.clock.currentDate)}
    <label>Genere<select name="gender"><option value="uomo" ${d.gender === 'uomo' ? 'selected' : ''}>Uomo</option><option value="donna" ${d.gender === 'donna' ? 'selected' : ''}>Donna</option></select></label>
    ${professionField(d)}
  </div><small class="wizard-hint">Sono i dati del tuo personaggio, non i tuoi: puoi inventarli. Servono solo a questa carriera. La data di nascita è quella del personaggio.</small></section>${avatarEditor(d, d.photoSource?.photo ?? null)}`;
}
// The visual editor of the avatar: a live preview and one group of choices per trait. Each choice is a button (data-avatar-field / data-avatar-value) that changes the draft's `avatar` at once;
// the gender gives the avatar its base: the face of that gender, and for a woman no beard or moustache (core/avatar.js avatarForGender); skin, hair, eyes, glasses, jacket, expression and proportions
// stay free choices.
// The proportions: six sliders (-3 … +3), the drawing as it always was at zero; moving one redraws the preview and the little previews at once.
function shapeSliders(avatar) {
  const shape = avatar.shape ?? {};
  const rows = SHAPE_FIELDS.map(field => `<label class="avatar-slider"><span>${esc(SHAPE_LABELS[field])}</span><input type="range" min="${-SHAPE_LIMIT}" max="${SHAPE_LIMIT}" step="1" value="${shape[field] ?? 0}" data-avatar-shape="${field}" aria-label="${esc(SHAPE_LABELS[field])}"><output data-avatar-shape-out="${field}">${(shape[field] ?? 0) > 0 ? '+' : ''}${shape[field] ?? 0}</output></label>`).join('');
  return `<fieldset class="avatar-group avatar-shape" data-avatar-group="shape"><legend>Proporzioni del volto</legend><div class="avatar-sliders">${rows}</div><button type="button" class="ghost-button" data-avatar-shape-reset${avatar.shape ? '' : ' disabled'}>Azzera le proporzioni</button></fieldset>`;
}
// `profile`: the avatar of the ACCOUNT (ui/hub-controller.js): the face is free, and the photo stays with the careers.
export function avatarEditor(d, photo = null, { photo: withPhoto = true } = {}) {
  const avatar = avatarForGender(d.avatar, d.gender);
  const feminine = withPhoto && avatar.face === 'femminile';
  // what the gender fixes is shown, not offered: the other face, and beard and moustache for a woman
  const lockedBy = (field, id) => (withPhoto && field === 'face' && id !== avatar.face) || (feminine && ((field === 'beard' && id !== 'nessuna') || (field === 'moustache' && id !== 'nessuno')));
  // Every trait is shown with what it looks like: a colour sample for the colours, a small preview of the avatar itself (cropped on the head, with that choice applied) for the shapes.
  const groups = AVATAR_GROUPS.map(field => {
    const swatches = AVATAR_OPTIONS[field][0].color !== undefined;
    const choices = AVATAR_OPTIONS[field].map(item => {
      const on = avatar[field] === item.id;
      const locked = lockedBy(field, item.id);
      const attrs = `data-avatar-field="${field}" data-avatar-value="${item.id}" aria-pressed="${on}" title="${esc(locked ? `${item.label}: segue il genere scelto` : item.label)}" aria-label="${esc(item.label)}"${locked ? ' disabled' : ''}`;
      return swatches
        ? `<button type="button" class="avatar-choice is-swatch ${on ? 'selected' : ''}" ${attrs} style="--sw:${item.color}"><i></i></button>`
        : `<button type="button" class="avatar-choice is-mini ${on ? 'selected' : ''}" ${attrs}>${avatarSvg({ ...avatar, [field]: item.id }, { size: 56, label: '', focus: true, className: 'avatar-mini' })}<span>${esc(item.label)}</span></button>`;
    }).join('');
    return `<fieldset class="avatar-group" data-avatar-group="${field}"><legend>${esc(AVATAR_LABELS[field])}</legend><div class="avatar-choices ${swatches ? '' : 'is-minis'}">${choices}</div></fieldset>`;
  }).join('');
  // Purchasable cosmetics (Guardaroba Presidenziale, Accessori politici): only NEW items. Owned: chosen like any other trait. Not owned: the item is shown, locked, and leads to the shop (nothing free is ever locked).
  // Clothes and accessories: every trait has FREE options (usable by everybody) and paid ones (the Presidential Wardrobe: jackets, trousers, shoes; the Political Accessories: accessories, wrist, earrings, piercings).
  // Trousers, shoes and the wrist are seen on the whole figure (cropped on the part they change); the others on the bust. A paid item the player does not own is shown, locked, and leads to the shop.
  // Every preview shows WHAT IS CHOSEN, on the part of the figure it changes: the suits and jackets on the whole figure, the trousers on the legs, the shoes on the feet, the accessory on the chest, the wrist on the hand, earrings,
  // piercings and headwear on the head (close up). A face-only crop hid every one of them. The previews follow the figure of the editor (same avatar, same look).
  const FULL_CROP = { outfit: '-62 -300 124 306', accessory: '-52 -232 104 92', trousers: '-62 -124 124 134', shoes: '-62 -28 124 36', wrist: '-78 -140 72 56', earring: '-32 -286 64 64', piercing: '-32 -286 64 64', headwear: '-42 -314 84 84' };
  const premiumGroups = PREMIUM_FIELDS.map(field => {
    const owned = premiumAllowed(field);
    const usable = item => isFreeItem(field, item.id) || (isPassItem(field, item.id) ? premiumItemAllowed(field, item.id) : owned), every = PREMIUM_OPTIONS[field].filter(item => !isPassItem(field, item.id) || premiumItemAllowed(field, item.id) || (seasonShown() && !RETIRED_ITEMS.includes(avatarItemId(field, item.id))));   // a retired piece (data/chests.js) is shown only to who has it
    // what the player can wear now first, then what is still to be had
    const choices = [...every.filter(usable), ...every.filter(item => !usable(item))].map(item => {
      const on = (avatar[field] ?? 'nessuno') === item.id;
      const free = isFreeItem(field, item.id), pass = isPassItem(field, item.id);
      const look = { ...avatar, [field]: item.id };
      const picture = avatarFullSvg(look, { size: field === 'outfit' ? 110 : 64, label: '', preview: true, crop: FULL_CROP[field], className: `avatar-mini is-${field}` });
      const inner = `${picture}<span>${esc(item.label)}</span>`;
      if (pass && !premiumItemAllowed(field, item.id)) return `<button type="button" class="avatar-choice is-mini is-locked is-pass" data-shop-open="pass" title="${esc(item.label)}: si ottiene con il Politicando Pass" aria-label="${esc(item.label)}: si ottiene con il Politicando Pass; apre il Pass">${inner}<b class="avatar-lock" aria-hidden="true">Pass</b></button>`;
      return free || owned || pass
        ? `<button type="button" class="avatar-choice is-mini ${on ? 'selected' : ''}" data-avatar-field="${field}" data-avatar-value="${item.id}" aria-pressed="${on}" title="${esc(item.label)}" aria-label="${esc(item.label)}">${inner}</button>`
        : `<button type="button" class="avatar-choice is-mini is-locked" data-shop-open="personalizzazione" data-shop-product="politicando_${esc(PREMIUM_ENTITLEMENT[field])}" title="${esc(item.label)}: premium, incluso nel pacchetto ${esc(PREMIUM_PACK_TITLES[PREMIUM_ENTITLEMENT[field]])} (si acquista nel negozio)" aria-label="${esc(item.label)}: premium, incluso nel pacchetto ${esc(PREMIUM_PACK_TITLES[PREMIUM_ENTITLEMENT[field]])}; apre il negozio">${inner}<b class="avatar-lock" aria-hidden="true">Premium</b></button>`;
    }).join('');
    return `<fieldset class="avatar-group avatar-premium" data-avatar-group="${field}"><legend>${esc(PREMIUM_LABELS[field])}${owned ? '' : ` <small>premium · nel pacchetto ${esc(PREMIUM_PACK_TITLES[PREMIUM_ENTITLEMENT[field]])}</small>`}</legend>${fitNote(field, avatar)}<div class="avatar-choices is-minis">${choices}</div></fieldset>`;
  }).join('');
  return `<section class="summary-section avatar-editor" aria-labelledby="avatar-title" data-avatar-editor><div class="summary-section-heading"><div><span>AVATAR</span><strong id="avatar-title">Il tuo volto</strong></div></div><div class="avatar-editor-body"><div class="avatar-preview is-full" data-avatar-preview>${avatarFullSvg(avatar, { size: 300, label: 'Anteprima dell’avatar' })}${photo ? '<small class="avatar-from-photo" data-avatar-from-photo>Creato dalla tua foto</small>' : ''}</div><div class="avatar-controls"><div class="avatar-random"><button type="button" class="secondary-button" data-avatar-random>Avatar casuale</button>${withPhoto ? `<button type="button" class="secondary-button" data-avatar-photo>${photo ? 'Modifica dalla foto' : 'Crea l’avatar da una foto'} <em class="beta-tag" data-beta-tag>BETA</em></button>${photo ? '<button type="button" class="ghost-button" data-avatar-photo-remove>Elimina la foto</button>' : ''}<small class="wizard-hint">Genera un aspetto a caso o crealo da una tua foto: il gioco ne legge capelli, occhiali, barba e carnagione e li disegna nel suo stile; poi correggi tu. La foto si legge sul dispositivo, non viene inviata a nessun server e non entra nel salvataggio.</small>` : '<small class="wizard-hint">È l’avatar del tuo profilo: resta diverso da quello delle carriere.</small>'}</div>${groups}${premiumGroups}${shapeSliders(avatar)}</div></div>${withPhoto ? '<small class="wizard-hint">L’avatar è disegnato sul tuo dispositivo e compare in Profilo, in Home, in Parlamento e nelle scene. Il volto segue il genere scelto.</small>' : ''}</section>`;
}
// Said only when a chosen piece is not seen with the outfit in use (core/avatar.js accessoryShows): the choice is kept and shows again with another outfit.
function fitNote(field, avatar) {
  const outfit = PREMIUM_OPTIONS.outfit.find(item => item.id === avatar.outfit);
  const hidden = field === 'accessory' ? avatar.accessory && !accessoryShows(avatar.outfit, avatar.accessory) : field === 'trousers' && avatar.trousers && avatar.outfit === 'abito-di-corte';
  return outfit && hidden ? `<p class="wizard-hint avatar-fit" data-avatar-fit role="status">Con «${esc(outfit.label)}» questa scelta non si vede: resta salvata e torna con un altro abito.</p>` : '';
}
function levelStep(d, parliamentaryGroups, realPoliticians, place = null) {
  const details = {
    comunale: ['Territorio locale', 'Parti dal tuo comune e costruisci relazioni nella comunità.'],
    provinciale: ['Area vasta', 'Consigliere comunale e provinciale: la provincia la eleggono sindaci e consiglieri, non i cittadini. Contano la rete degli amministratori e le strade e le scuole del territorio.'],
    regionale: ['Scala regionale', 'Costruisci una carriera con una prospettiva regionale.'],
    deputato: ['Camera dei deputati', 'Inizia una carriera parlamentare alla Camera.'],
    senatore: ['Senato della Repubblica', 'Inizia una carriera parlamentare al Senato.'],
    europeo: ['Parlamento europeo', 'Inizia da eurodeputato: commissioni, relazioni e voti al Parlamento europeo.']
  };
  const levels = Object.entries(CAREER_LEVELS);
  // A provincial career needs a province with organs in the chosen place (not Valle d’Aosta, the autonomous provinces, FVG).
  const noProvince = key => key === 'provinciale' && Boolean(place) && !hasProvincialLevel({ region: place.region, provinceCode: place.unit.code, provinceType: place.unit.type });
  const cards = levels.map(([key], i) => {
    // an elected start is selected only when no other way of starting is: «Semplice iscritto» is a choice of its own (its territory is chosen below, and is not an office)
    const selected = !d.startingOffice && d.initialLevel === key;
    return '<button type="button" class="level-card ' + (selected ? 'selected' : '') + (noProvince(key) ? ' is-disabled' : '') + '" data-level="' + esc(key) + '" aria-pressed="' + selected + '"' + (noProvince(key) ? ' disabled aria-disabled="true"' : '') + '><span class="level-card-top"><span class="level-index">0' + (i + 1) + '</span><span class="radio-ring"></span></span><strong>' + (key === 'deputato' ? 'DEPUTATO' : key === 'senatore' ? 'SENATORE' : key === 'comunale' ? 'COMUNALE' : key === 'europeo' ? 'EURODEPUTATO' : key === 'provinciale' ? 'PROVINCIALE' : 'REGIONALE') + '</strong><p>' + esc(noProvince(key) ? PROVINCIAL_LEVEL_PROBLEM : details[key][1]) + '</p><span class="level-scope">' + esc(details[key][0]) + '</span></button>';
  }).join('');
  const pdcSelected = d.startingOffice === 'presidenteConsiglio';
  const presidentSelected = d.startingOffice === 'presidenteRepubblica';
  const memberSelected = d.startingOffice === 'iscritto';
  const pdcCard = '<button type="button" class="level-card ' + (pdcSelected ? 'selected' : '') + '" data-starting-office="presidenteConsiglio" aria-pressed="' + pdcSelected + '"><span class="level-card-top"><span class="level-index">07</span><span class="radio-ring"></span></span><strong>PRESIDENTE DEL CONSIGLIO</strong><p>Governo attivo e maggioranza nelle due Camere; scegli se avere un seggio personale.</p><span class="level-scope">Punto di partenza istituzionale</span></button>';
  const presidentCard = '<button type="button" class="level-card ' + (presidentSelected ? 'selected' : '') + '" data-starting-office="presidenteRepubblica" aria-pressed="' + presidentSelected + '"><span class="level-card-top"><span class="level-index">08</span><span class="radio-ring"></span></span><strong>PRESIDENTE DELLA REPUBBLICA</strong><p>Partenza diretta al Quirinale, senza seggio o incarichi di partito.</p><span class="level-scope">Scenario alternativo</span></button>';
  const memberCard = '<button type="button" class="level-card ' + (memberSelected ? 'selected' : '') + '" data-starting-office="iscritto" aria-pressed="' + memberSelected + '"><span class="level-card-top"><span class="level-index">09</span><span class="radio-ring"></span></span><strong>SEMPLICE ISCRITTO</strong><p>Parti da militante, senza incarichi istituzionali: nessun seggio, nessuna giunta. Gli incarichi si conquistano con il partito, il territorio e le candidature.</p></button>';
  const memberScope = memberSelected ? '<div class="wizard-member-scope" data-member-scope-box><strong>Territorio di riferimento</strong><small>Dove fai politica da iscritto. Non è una carica: nessun seggio, nessuna giunta, nessun incarico.</small><div class="wizard-pdc-chambers" role="group" aria-label="Territorio di riferimento">' + [['comunale', 'Il tuo comune'], ['provinciale', 'La tua provincia'], ['regionale', 'La tua regione']].map(([id, label]) => '<button type="button" class="level-scope-choice ' + (d.initialLevel === id ? 'selected' : '') + '" data-member-scope="' + id + '" aria-pressed="' + (d.initialLevel === id) + '"' + (noProvince(id) ? ' disabled aria-disabled="true"' : '') + '>' + label + '</button>').join('') + '</div></div>' : '';
  const chamber = pdcSelected && d.parliamentStartMode === 'external' ? null : CAREER_LEVELS[d.initialLevel]?.chamber;
  const pdcContext = d.parliamentStartMode === 'external' ? 'external' : chamber ?? 'camera';
  const pdcChambers = pdcSelected ? '<div class="wizard-pdc-context"><strong>Contesto parlamentare del PdC</strong><div class="wizard-pdc-chambers">' + [['camera', 'Camera · con seggio'], ['senato', 'Senato · con seggio'], ['external', 'Esterno al Parlamento']].map(([id, label]) => '<button type="button" class="level-scope-choice ' + (pdcContext === id ? 'selected' : '') + '" data-pdc-context="' + id + '" aria-pressed="' + (pdcContext === id) + '"><span class="radio-ring"></span>' + label + '</button>').join('') + '</div><small>' + (pdcContext === 'external' ? 'Nessun seggio o gruppo personale; il Governo usa un gruppo solo come riferimento di coalizione, senza attribuirlo al giocatore.' : 'Il gruppo personale resta quello reale selezionato per il contesto parlamentare.') + '</small></div>' : '';
  let context = '';
  if (chamber) {
    const query = String(d.groupQuery ?? '').trim().toLocaleLowerCase('it-IT');
    const compatible = parliamentaryGroups.filter(group => group.source === DATA_SOURCES.REAL && group.verified === true && group.chamber === chamber);
    const shown = compatible.filter(group => !query || group.officialName.toLocaleLowerCase('it-IT').includes(query));
    const selected = compatible.find(group => group.id === d.parliamentaryGroupId);
    const groupRows = shown.map(group => {
      const leader = realPoliticians.find(person => person.id === group.leaderPoliticianId && person.source === DATA_SOURCES.REAL && person.verified === true);
      const count = Number.isInteger(group.memberCount) ? group.memberCount + ' componenti nel riferimento reale' : 'Composizione numerica non disponibile';
      const leaderLabel = leader ? ' · Capogruppo documentato: ' + (leader.fullName || leader.firstName + ' ' + leader.lastName) : '';
      return '<div class="wizard-group-option ' + (d.parliamentaryGroupId === group.id ? 'selected' : '') + '"><button type="button" data-group-id="' + esc(group.id) + '" aria-pressed="' + (d.parliamentaryGroupId === group.id) + '"><span class="radio-ring"></span><span><strong>' + esc(group.officialName) + '</strong><small>' + esc(count + (group.countAsOf ? ' · ' + group.countAsOf : '') + leaderLabel) + '</small></span></button><a href="' + esc(group.sourceUrl) + '" target="_blank" rel="noopener noreferrer">Fonte ↗</a></div>';
    }).join('');
    context = '<section class="wizard-parliament-context"><div class="wizard-parliament-title"><div><span class="section-kicker">CONTESTO AVANZATO · ' + (chamber === 'camera' ? 'CAMERA' : 'SENATO') + '</span><strong>' + (pdcSelected ? 'Gruppo parlamentare di riferimento' : 'Parti da un contesto parlamentare reale') + '</strong></div><span class="source-pill">Dati reali verificati</span></div><p>La Camera, il Senato e i gruppi provengono dal database reale. L’ingresso del tuo personaggio, il posto nello scenario e le variabili di gioco sono simulati.</p><label class="wizard-group-search">Cerca un gruppo<input type="search" name="groupQuery" data-wizard-group-search value="' + val(d, 'groupQuery') + '" placeholder="Nome del gruppo…" autocomplete="off" /></label><div class="wizard-group-list">' + (groupRows || '<div class="empty-inline">' + (compatible.length ? 'Nessun gruppo corrisponde alla ricerca.' : 'Caricamento dei gruppi reali in corso…') + '</div>') + '</div>' + (selected ? '<div class="wizard-group-selected">Riferimento scelto: <strong>' + esc(selected.officialName) + '</strong> · ' + esc(selected.sourceName || 'Fonte istituzionale') + '</div>' : '<div class="wizard-group-selected">Seleziona un gruppo per configurare lo scenario parlamentare.</div>') + '<div class="wizard-data-note">Partito e gruppo parlamentare restano separati. Il database non documenta una relazione diretta con questo personaggio creato da te: la scelta del gruppo è esplicita e simulata.</div></section>';
  }
  const contextBlock = context ? more(d, 'group', 'Contesto parlamentare', esc(d.parliamentaryGroupId ? (parliamentaryGroups.find(group => group.id === d.parliamentaryGroupId)?.officialName ?? 'gruppo scelto') : 'scegli il gruppo di riferimento'), context, !d.parliamentaryGroupId) : '';
  // two families, said apart: the elected offices (a seat in an assembly from the first day) and the special starts (a scenario at the top of the State, or no office at all)
  const group = (title, note, inner, kind) => '<section class="level-group" data-level-group="' + kind + '"><header class="level-group-head"><strong>' + title + '</strong><small>' + note + '</small></header><div class="level-cards">' + inner + '</div></section>';
  return group('Cariche elettive', 'Parti con un seggio in un’assemblea: comune, provincia, regione, Camera, Senato o Parlamento europeo.', cards, 'cariche') + group('Percorsi e scenari speciali', 'Al vertice dello Stato come scenario di gioco, oppure da iscritto senza incarichi.', pdcCard + presidentCard + memberCard, 'percorsi') + memberScope + pdcChambers + contextBlock + '<div class="wizard-data-note">La carriera parlamentare è uno scenario di gioco: non aggiunge il tuo personaggio agli elenchi dei parlamentari reali e non modifica le consistenze ufficiali.</div>';
}
// --- Party-selection filter: only criteria that exist in the data (orientation, kind, status, origin) plus name search. ---
// The label of a card says what the data is: «verified» only for a record read on its source; a declared one that waits for confirmation says so; a party of the player is the player's.
export const partySourceLabel = party => (party.entityType === 'coalition' ? 'COALIZIONE / LISTA ELETTORALE · ' : '') + (party.source === DATA_SOURCES.REAL ? (party.verified === true ? 'DATO REALE VERIFICATO' : isPendingReal(party) ? 'IN ATTESA DI VERIFICA' : 'DATO REALE NON VERIFICATO') : party.adminCreated ? 'AGGIUNTO DALL’AMMINISTRATORE · NON VERIFICATO' : party.source === DATA_SOURCES.USER ? 'CREATO DA TE' : 'SIMULAZIONE');
const KIND_LABELS = { party: 'Partito', politicalMovement: 'Movimento', coalition: 'Coalizione / lista' };
const STATUS_LABELS = { active: 'In attività', historical: 'Storico' };
const NO_VALUE = '__none__';
const capital = text => text.charAt(0).toUpperCase() + text.slice(1);
const orientationOf = party => POSITIONS.includes(party.politicalPosition) ? party.politicalPosition : NO_VALUE;
const kindOf = party => party.entityType ?? NO_VALUE;
const statusOf = party => party.status ?? NO_VALUE;
const selectedOrientations = d => Array.isArray(d.partyOrient) ? d.partyOrient : [];
const partyMatches = (party, d, skip) => {
  const query = String(d.partyQuery ?? '').trim().toLocaleLowerCase('it-IT');
  if (query && ![party.officialName, party.name, party.abbreviation].filter(Boolean).join(' ').toLocaleLowerCase('it-IT').includes(query)) return false;
  // «Dati reali verificati» holds only what was read on its source (verified: true); what is declared and waits for confirmation has its own entry, and nothing unverified is ever counted as verified
  if (d.partyFilter === 'real' && !(party.source === DATA_SOURCES.REAL && party.verified === true)) return false;
  if (d.partyFilter === 'pending' && !isPendingReal(party)) return false;
  // (a party the owner added to the catalogue is not «yours»: it has its own entry)
  if (d.partyFilter === 'user' && (party.source !== DATA_SOURCES.USER || party.adminCreated)) return false;
  if (d.partyFilter === 'admin' && !party.adminCreated) return false;
  if (skip !== 'orient' && selectedOrientations(d).length && !selectedOrientations(d).includes(orientationOf(party))) return false;
  if (skip !== 'kind' && d.partyKind && d.partyKind !== 'all' && kindOf(party) !== d.partyKind) return false;
  if (skip !== 'status' && d.partyStatus && d.partyStatus !== 'all' && statusOf(party) !== d.partyStatus) return false;
  return true;
};
export function filterWizardParties(parties, d) {
  return parties.filter(party => partyMatches(party, d)).sort((a, b) => (a.officialName ?? a.name).localeCompare(b.officialName ?? b.name, 'it'));
}
// The criteria currently applied, as { key, value, label } — each can be removed on its own.
export function activePartyCriteria(d) {
  const out = [];
  if (String(d.partyQuery ?? '').trim()) out.push({ key: 'query', value: '', label: '“' + String(d.partyQuery).trim() + '”' });
  for (const value of selectedOrientations(d)) out.push({ key: 'orient', value, label: value === NO_VALUE ? 'Orientamento non indicato' : capital(value) });
  if (d.partyKind && d.partyKind !== 'all') out.push({ key: 'kind', value: d.partyKind, label: KIND_LABELS[d.partyKind] ?? 'Tipo non indicato' });
  if (d.partyStatus && d.partyStatus !== 'all') out.push({ key: 'status', value: d.partyStatus, label: STATUS_LABELS[d.partyStatus] ?? 'Stato non indicato' });
  if (d.partyFilter && d.partyFilter !== 'all') out.push({ key: 'source', value: d.partyFilter, label: d.partyFilter === 'real' ? 'Dati reali verificati' : d.partyFilter === 'pending' ? 'In attesa di verifica' : d.partyFilter === 'admin' ? 'Aggiunti dall’amministratore' : 'Creati da te' });
  return out;
}
export function removePartyCriterion(d, key, value) {
  if (key === 'query') d.partyQuery = '';
  else if (key === 'orient') d.partyOrient = selectedOrientations(d).filter(item => item !== value);
  else if (key === 'kind') d.partyKind = 'all';
  else if (key === 'status') d.partyStatus = 'all';
  else if (key === 'source') d.partyFilter = 'all';
  else if (key === 'all') { d.partyQuery = ''; d.partyOrient = []; d.partyKind = 'all'; d.partyStatus = 'all'; d.partyFilter = 'all'; }
  d.partyListLimit = 12;
}
export function togglePartyOrientation(d, value) {
  const current = selectedOrientations(d);
  d.partyOrient = current.includes(value) ? current.filter(item => item !== value) : [...current, value];
  d.partyListLimit = 12;
}
function partyFilterControls(parties, d) {
  const count = (skip, test) => parties.filter(party => partyMatches(party, d, skip) && test(party)).length;
  const present = (get, order) => {
    const values = [...new Set(parties.map(get))];
    return order ? [...order.filter(value => values.includes(value)), ...(values.includes(NO_VALUE) ? [NO_VALUE] : [])] : values;
  };
  const chosen = selectedOrientations(d);
  const chips = present(orientationOf, POSITIONS).map(value => {
    const n = count('orient', party => orientationOf(party) === value);
    const on = chosen.includes(value);
    return '<button type="button" class="party-chip pos-' + esc(value === NO_VALUE ? 'nd' : value.replace(/\s+/g, '-')) + (on ? ' on' : '') + '" data-party-orient="' + esc(value) + '" aria-pressed="' + on + '"' + (!n && !on ? ' disabled' : '') + '>' + esc(value === NO_VALUE ? 'Non indicato' : capital(value)) + ' <b>' + n + '</b></button>';
  }).join('');
  const select = (name, label, skip, get, values, labels, current, nothing) => values.length < 2 ? '' :
    '<label>' + label + '<select name="' + name + '" data-wizard-party-facet><option value="all">' + nothing + '</option>' + values.map(value => '<option value="' + esc(value) + '" ' + (current === value ? 'selected' : '') + '>' + esc(labels[value] ?? 'Non indicato') + ' (' + count(skip, party => get(party) === value) + ')</option>').join('') + '</select></label>';
  const criteria = activePartyCriteria(d);
  const removable = criteria.map(item => '<button type="button" class="party-criterion" data-party-criterion="' + esc(item.key) + '" data-value="' + esc(item.value) + '" aria-label="Rimuovi criterio: ' + esc(item.label) + '">' + esc(item.label) + ' <span aria-hidden="true">×</span></button>').join('');
  const facets = select('partyKind', 'Tipo', 'kind', kindOf, present(kindOf), KIND_LABELS, d.partyKind, 'Tutti i tipi') + select('partyStatus', 'Stato', 'status', statusOf, present(statusOf), STATUS_LABELS, d.partyStatus, 'Tutti gli stati');
  return '<div class="wizard-party-controls"><label>Cerca partito<input type="search" name="partyQuery" data-wizard-party-search value="' + val(d, 'partyQuery') + '" placeholder="Nome o sigla…" autocomplete="off" /></label>' +
    '<label>Origine<select name="partyFilter" data-wizard-party-filter><option value="all" ' + (!d.partyFilter || d.partyFilter === 'all' ? 'selected' : '') + '>Tutte le origini</option><option value="real" ' + (d.partyFilter === 'real' ? 'selected' : '') + '>Dati reali verificati</option><option value="pending" ' + (d.partyFilter === 'pending' ? 'selected' : '') + '>In attesa di verifica</option><option value="admin" ' + (d.partyFilter === 'admin' ? 'selected' : '') + '>Aggiunti dall’amministratore</option><option value="user" ' + (d.partyFilter === 'user' ? 'selected' : '') + '>Creati da te</option></select></label></div>' +
    '<div class="party-orient" role="group" aria-label="Orientamento politico"><span class="party-orient-title">Orientamento politico <small>(puoi sceglierne più di uno)</small></span><div class="party-chip-row">' + chips + '</div></div>' +
    (facets ? '<div class="wizard-party-controls wizard-party-facets">' + facets + '</div>' : '') +
    (criteria.length ? '<div class="party-criteria" aria-label="Criteri applicati">' + removable + '<button type="button" class="party-criterion party-clear" data-party-criterion="all">Rimuovi tutti i filtri</button></div>' : '');
}
// The catalogue of the parties to join: search, filters, criteria and one card for each party, a dozen at a time. Shared by the new career and by the Multiplayer (the party one plays a match with).
export function renderPartyPicker(parties, d, { logoFor = () => null, partyLeaderships = [], politicalFigures = [], note = 'Mostriamo solo informazioni presenti nel dataset. Le appartenenze a gruppi non vengono dedotte dal nome del partito; il riferimento al gruppo resta una scelta separata dello scenario.' } = {}) {
  const available = filterWizardParties(parties, d);
  const limit = Math.max(12, Number(d.partyListLimit) || 12);
  const shown = available.slice(0, limit);
  const cards = shown.map(party => {
    const name = party.officialName ?? party.name;
    const logo = logoFor(party) ?? party.logoAsset ?? party.logoUrl;
    const color = /^#[\da-f]{6}$/i.test(party.color ?? '') ? party.color : null;
    const mark = logo ? '<img class="wizard-party-logo" src="' + esc(logo) + '" alt="' + esc(party.logoAlt ?? ('Logo di ' + name)) + '" loading="lazy" />' : '<span class="wizard-party-placeholder" aria-hidden="true">' + esc((party.abbreviation || name.slice(0, 2)).slice(0, 3)) + '</span>';
    // A coalition that stands as one list (AVS) is a political force one can join, not a party: it says so.
    const sourceName = partySourceLabel(party);
    const leaders = partyLeaderships.filter(item => item.partyId === party.id && item.source === DATA_SOURCES.REAL && item.verified === true).map(item => {
      const figure = politicalFigures.find(person => person.id === item.politicalFigureId && person.source === DATA_SOURCES.REAL && person.verified === true);
      return figure ? item.role + ': ' + figure.fullName : null;
    }).filter(Boolean);
    const facts = [
      party.level ? 'Livello: ' + party.level : null,
      party.geographicArea ? 'Territorio: ' + party.geographicArea : null,
      party.status ? 'Stato: ' + (STATUS_LABELS[party.status] ?? party.status) : null,
      Number.isInteger(party.parliamentaryPresence) ? 'Presenza parlamentare documentata: ' + party.parliamentaryPresence : null,
      Number.isInteger(party.regionalPresence) ? 'Presenza regionale documentata: ' + party.regionalPresence : null,
      party.foundedAt ? 'Fondato: ' + party.foundedAt : null,
      party.adminCreated && party.leadership?.[0]?.name ? 'Leader indicato dall’amministratore: ' + party.leadership[0].name : null
    ].filter(Boolean);
    const description = party.factualDescription ?? party.description;
    const officialSource = party.source === DATA_SOURCES.REAL && party.sourceUrl ? '<a class="wizard-party-source" href="' + esc(party.sourceUrl) + '" target="_blank" rel="noopener noreferrer">Fonte ufficiale ↗</a>' : '';
    const website = party.source === DATA_SOURCES.REAL && party.website ? '<a class="wizard-party-source" href="' + esc(party.website) + '" target="_blank" rel="noopener noreferrer">Sito ↗</a>' : '';
    return '<article class="wizard-party-entry ' + (d.partyId === party.id ? 'selected' : '') + '" style="' + (color ? '--party-color:' + esc(color) : '') + '"><button type="button" class="demo-party ' + (d.partyId === party.id ? 'selected' : '') + '" data-party-id="' + esc(party.id) + '" aria-pressed="' + (d.partyId === party.id) + '">' + mark + '<span class="demo-party-copy"><strong>' + esc(name) + '</strong><small>' + esc(party.abbreviation || 'Sigla non documentata') + ' · ' + esc(description || 'Descrizione non presente nelle fonti caricate.') + '</small><em>' + esc([sourceName, ...facts, ...leaders].join(' · ')) + '</em></span><span class="source-pill">' + sourceName + '</span></button>' + officialSource + website + '</article>';
  }).join('');
  return partyFilterControls(parties, d) + '<div class="wizard-party-count">' + (available.length ? 'Mostrati ' + shown.length + ' di ' + available.length : 'Nessun partito corrisponde ai criteri scelti.') + '</div><div class="demo-party-list">' + (cards || '<div class="empty-inline">Rimuovi un criterio o prova un altro nome.</div>') + '</div>' + (shown.length < available.length ? '<button type="button" class="wizard-show-more" data-wizard-show-parties>Mostra altri partiti</button>' : '') + '<div class="wizard-data-note">' + note + '</div>';
}
export const renderPartyModes = (d, modes) => '<div class="party-mode-grid">' + modes.map(([key, title, description]) => '<button type="button" class="party-mode ' + (d.partyMode === key ? 'selected' : '') + '" data-party-mode="' + key + '" aria-pressed="' + (d.partyMode === key) + '"><span class="radio-ring"></span><strong>' + title + '</strong><small>' + description + '</small></button>').join('') + '</div>';
function partyStep(d, parties, logoFor, parliamentaryGroups, partyLeaderships, politicalFigures) {
  const modes = [
    ['independent', 'Indipendente', 'Comincia senza affiliazione.'],
    ['existing', 'Entra in un partito', 'Consulta le schede documentate e scegli un riferimento reale o simulato.'],
    ['new', 'Crea un partito', 'Definisci una nuova organizzazione.']
  ];
  let detail = '';
  if (d.partyMode === 'existing') {
    detail = renderPartyPicker(parties, d, { logoFor, partyLeaderships, politicalFigures });
  }
  if (d.partyMode === 'new') detail = renderNewPartyFields(d);
  const group = parliamentaryGroups.find(item => item.id === d.parliamentaryGroupId);
  const parliamentaryNote = CAREER_LEVELS[d.initialLevel]?.chamber ? '<div class="wizard-data-note wizard-context-note"><strong>Contesto parlamentare scelto:</strong> ' + esc(group?.officialName || 'gruppo non selezionato') + '. Partito e gruppo rimangono dati separati.</div>' : '';
  const availableModes = d.match ? modes.filter(([key]) => key !== 'independent') : d.startingOffice === 'presidenteRepubblica' ? modes.filter(([key]) => key === 'independent') : modes;
  const position = d.match ? (d.partyMode === 'independent' ? '<div class="wizard-data-note">Scegli come entrare in partita: con un partito che esiste o con uno tuo.</div>' : '') : d.partyMode === 'independent'
    ? '<div class="wizard-data-note">Carriera indipendente: nessuna posizione di partito.</div>'
    : d.partyMode === 'new'
      ? '<div class="wizard-data-note wizard-party-position"><strong>Posizione: Fondatore e leader</strong><small>La guida usa lo stato di fondatore del partito; non viene creato un incarico di segreteria duplicato.</small></div>'
      : '<section class="wizard-party-position"><strong>Posizione nel partito</strong><small>La carica istituzionale resta distinta dalla posizione politica.</small><div class="level-cards wizard-party-role-cards">' + Object.entries(STARTING_ROLES).map(([id, role]) => '<button type="button" class="level-card ' + ((d.startingRole ?? 'militante') === id ? 'selected' : '') + '" data-starting-role="' + esc(id) + '" aria-pressed="' + ((d.startingRole ?? 'militante') === id) + '"><span class="level-card-top"><span class="level-index">' + String(role.partyRank).padStart(2, '0') + '</span><span class="radio-ring"></span></span><strong>' + esc(role.label) + '</strong><p>' + (role.partyRank === 0 ? 'Iscritto senza incarico direttivo.' : role.partyRank === 5 ? 'Guida nazionale del partito.' : 'Incarico coerente con il livello organizzativo.') + '</p></button>').join('') + '</div></section>';
  return renderPartyModes(d, availableModes) + position + detail + parliamentaryNote;
}
// The logo of the new party: built from shape, symbol and colours, linked from an address, or uploaded.
export function wizardLogoPreview(d) {
  if (d.partyLogoMode === 'upload') return d.partyLogoPreview ?? null;
  return partyLogoDataUrl({ shape: d.partyLogoShape, symbol: d.partyLogoSymbol, primary: d.partyColor, secondary: d.partyLogoSecondaryColor, text: d.partyAbbreviation });
}
// How the logo looks once made: an enamel pin (the light of its shape, art/blender/partito.py, over the colours chosen) and the stage of the first assembly, with the banners in the colour of the party. The pictures are white: every colour comes from here,
// so the same two files serve every party. Changed in place at every touch (`paintPartyLogo`), never drawn again: the fields keep the focus.
const PIN = shape => `<i class="lp-light" data-lp-light style="background-image:url(${assetUrl(`rilievo-${LOGO_SHAPES[shape] ? shape : 'cerchio'}`)})" aria-hidden="true"></i>`;
const STAGE = Object.freeze({ banners: [[47.5, 0, 106.4, 257.4], [486.1, 0, 106.4, 257.4]], panel: [220.7, 20.2, 198.6, 163.6], desk: [282.7, 251.4, 74.6, 62.5] }); // where the white cloths are in the picture (the script prints them: «DOVE»)
function partyStage(src, look) {
  const on = ([x, y, w, h], k, top = .5) => { const side = Math.min(w, h) * k; return `<image data-lp-on href="${esc(src ?? '')}" x="${(x + (w - side) / 2).toFixed(1)}" y="${(y + (h - side) * top).toFixed(1)}" width="${side.toFixed(1)}" height="${side.toFixed(1)}"/>`; };
  const paint = ([x, y, w, h], c) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="var(${c})" style="mix-blend-mode:multiply"/>`;
  return `<figure class="lp-stage" data-photo="nascondi" data-party-stage style="--pc:${esc(look.primary)};--ps:${esc(look.secondary)}"><svg viewBox="0 0 640 320" role="img" aria-label="Il partito sul palco della prima assemblea">${photo('partito-palco', 0, 0, 640, 320)}${STAGE.banners.map(b => paint(b, '--pc') + on(b, .78, .2)).join('')}${paint(STAGE.panel, '--pc')}${on(STAGE.panel, .84)}${paint(STAGE.desk, '--pc')}${on(STAGE.desk, .8)}</svg></figure>`;
}
export function paintPartyLogo(root, { src, shape, primary, secondary, builder = true } = {}) {
  const box = root?.querySelector?.('[data-wizard-logo-preview]'); if (!box) return;
  if (!src) box.innerHTML = '<span>Logo</span>'; else { let img = box.querySelector('img'); if (!img) { box.innerHTML = '<img alt="Anteprima del logo" />'; img = box.firstElementChild; } if (img.getAttribute('src') !== src) img.setAttribute('src', src); }
  box.querySelector('[data-lp-light]')?.remove(); if (src && builder) box.insertAdjacentHTML('beforeend', PIN(shape));
  const stage = root.querySelector('[data-party-stage]'); if (!stage) return;
  if (isLogoColor(primary)) stage.style.setProperty('--pc', primary); if (isLogoColor(secondary)) stage.style.setProperty('--ps', secondary); stage.querySelectorAll('[data-lp-on]').forEach(item => item.setAttribute('href', src ?? ''));
}
export const paintWizardLogo = (root, d) => paintPartyLogo(root, { src: wizardLogoPreview(d), shape: d.partyLogoShape, primary: d.partyColor, secondary: d.partyLogoSecondaryColor, builder: d.partyLogoMode !== 'upload' });
// The second colour of the logo: the picker, its hexadecimal value (always in view) and a palette of ready colours. The main colour of the party stays its own field (partyColor).
function secondaryColor(d) {
  const value = isLogoColor(d.partyLogoSecondaryColor) ? d.partyLogoSecondaryColor : DEFAULT_LOGO_SECONDARY;
  const palette = LOGO_SECONDARY_PALETTE.map(color => '<button type="button" class="logo-swatch ' + (color.toLowerCase() === value.toLowerCase() ? 'selected' : '') + '" data-logo-secondary="' + color + '" aria-pressed="' + (color.toLowerCase() === value.toLowerCase()) + '" title="' + color + '" aria-label="Secondo colore ' + color + '" style="--sw:' + color + '"><i></i></button>').join('');
  return '<div class="wizard-full-field logo-secondary"><label class="color-field">Secondo colore del logo<span class="color-input-wrap"><input type="color" name="partyLogoSecondaryColor" value="' + esc(value) + '" /><span data-logo-secondary-hex>' + esc(value) + '</span></span></label><div class="logo-palette" role="group" aria-label="Colori predefiniti del logo">' + palette + '</div><small>Contorno, simbolo e sigla del logo. Il colore principale del partito resta quello scelto sopra.</small></div>';
}
// The identity of a party made by the player: name, initials, description, orientation, colour, logo (shape and symbols, or a file), programme of up to four priorities and positions. The same fields serve the new career and the foundation of a party in the course of it.
// The programme of a party: up to four priorities (the areas the caller allows) and the four positions.
export function renderProgramFields(d, { areas = POLICY_AREAS, hint = 'Le aree interne del partito le confrontano con i loro temi; da segretario potrai cambiarle.' } = {}) {
  return '<section class="wizard-section wizard-program-section" aria-label="Programma del partito"><div class="policy-heading"><strong>Programma: fino a quattro priorità</strong><small>' + hint + '</small></div><div class="wizard-program">' + Object.entries(AREA_GROUPS).filter(([group]) => areas.some(item => item.group === group)).map(([group, label]) => '<fieldset><legend>' + esc(label) + '</legend>' + areas.filter(item => item.group === group).map(item => '<label class="agenda-option"><input type="checkbox" name="partyProgram" value="' + esc(item.id) + '" ' + ((d.partyProgram ?? []).includes(item.id) ? 'checked' : '') + ' /><span>' + esc(item.label) + '</span></label>').join('') + '</fieldset>').join('') + '</div></section><section class="wizard-section" aria-label="Posizioni sulle grandi aree"><div class="policy-heading"><strong>Posizione sulle grandi aree</strong><small>1 = più prudente · 5 = più orientata al cambiamento</small></div><div class="policy-grid">' + [['economia', 'Economia'], ['welfare', 'Welfare e servizi'], ['ambiente', 'Ambiente'], ['europa', 'Integrazione europea']].map(([key, label]) => '<label class="policy-slider"><span>' + label + '</span><input type="range" name="policy_' + key + '" min="1" max="5" step="1" value="' + Number(d.policyPositions?.[key] ?? 3) + '" /><output>' + Number(d.policyPositions?.[key] ?? 3) + '</output></label>').join('') + '</div></section>';
}
export function renderNewPartyFields(d, { upload = true, areas = POLICY_AREAS, limits = { name: 60, abbreviation: 8, description: 240 }, hint, note = 'Il partito creato da te sarà marcato come dato utente e non sarà presentato come organizzazione reale.' } = {}) {
  return '<div class="new-party-form"><div class="wizard-form-grid"><label>Nome del partito<input name="partyName" value="' + val(d, 'partyName') + '" maxlength="' + limits.name + '" placeholder="Il nome del tuo partito" /></label><label>Abbreviazione<input name="partyAbbreviation" value="' + val(d, 'partyAbbreviation') + '" maxlength="' + limits.abbreviation + '" placeholder="Sigla" /></label><label class="wizard-full-field">Descrizione<textarea name="partyDescription" maxlength="' + limits.description + '" rows="2" placeholder="Qual è la ragione d’essere del partito?">' + val(d, 'partyDescription') + '</textarea></label><label>Orientamento generale<select name="partyOrientation">' + ['Centrismo civico', 'Progressista', 'Conservatore', 'Liberale', 'Socialdemocratico', 'Ecologista', 'Popolare', 'Autonomista', 'Altro'].map(option => '<option ' + (d.partyOrientation === option ? 'selected' : '') + '>' + esc(option) + '</option>').join('') + '</select></label><label>Collocazione<select name="partyPosition">' + POSITIONS.map(option => '<option value="' + option + '" ' + ((d.partyPosition ?? 'centro') === option ? 'selected' : '') + '>' + esc(option.charAt(0).toUpperCase() + option.slice(1)) + '</option>').join('') + '</select></label><label class="color-field">Colore principale<span class="color-input-wrap"><input type="color" name="partyColor" value="' + val(d, 'partyColor') + '" /><span>' + esc(d.partyColor || '#264d82') + '</span></span></label></div>' + logoBuilder(d, upload) + renderProgramFields(d, { areas, hint }) + '<div class="wizard-data-note">' + note + '</div></div>';
}
function logoBuilder(d, allowUpload = true) {
  const mode = allowUpload ? (d.partyLogoMode ?? 'builder') : 'builder';
  const preview = wizardLogoPreview(d);
  const modes = [['builder', 'Crea con forme e simboli'], ['upload', 'Carica un file']].filter(([id]) => allowUpload || id === 'builder').map(([id, label]) => '<label class="' + (mode === id ? 'active' : '') + '"><input type="radio" name="partyLogoMode" value="' + id + '" ' + (mode === id ? 'checked' : '') + ' />' + label + '</label>').join('');
  const builder = mode === 'builder' ? '<label>Forma<select name="partyLogoShape">' + Object.entries(LOGO_SHAPES).map(([id, item]) => '<option value="' + id + '" ' + (d.partyLogoShape === id ? 'selected' : '') + '>' + esc(item.label) + '</option>').join('') + '</select></label><label>Simbolo<select name="partyLogoSymbol">' + Object.entries(LOGO_SYMBOLS).map(([id, item]) => '<option value="' + id + '" ' + (d.partyLogoSymbol === id ? 'selected' : '') + '>' + esc(item.label) + '</option>').join('') + '</select></label>' + secondaryColor(d) : '';
  const url = '';
  // After choosing the file the editor opens in its slot: crop, ratio, zoom, transparency, dominant colour.
  const upload = mode === 'upload' ? '<label class="wizard-full-field logo-admin-upload">File PNG, JPEG o WebP (' + (typeof allowUpload === 'string' ? allowUpload : 'resta su questo dispositivo, nel tuo catalogo dei loghi') + ')<input type="file" accept="image/png,image/jpeg,image/webp" data-wizard-logo-upload /></label>' + (d.partyLogoError ? '<small class="menu-error">' + esc(d.partyLogoError) + '</small>' : '') + '<div class="wizard-full-field" data-logo-editor-slot></div>' : '';
  return '<section class="wizard-section wizard-logo-section" aria-label="Logo del partito"><div class="policy-heading"><strong>Logo del partito</strong><small>Anteprima e strumenti per crearlo o caricarlo.</small></div>' + partyStage(preview, { primary: isLogoColor(d.partyColor) ? d.partyColor : '#264d82', secondary: isLogoColor(d.partyLogoSecondaryColor) ? d.partyLogoSecondaryColor : DEFAULT_LOGO_SECONDARY }) + '<div class="wizard-logo-builder"><div class="wizard-logo-preview" data-wizard-logo-preview>' + (preview ? '<img src="' + esc(preview) + '" alt="Anteprima del logo" />' + (mode === 'builder' ? PIN(d.partyLogoShape) : '') : '<span>Logo</span>') + '</div><div class="wizard-logo-controls"><div class="segmented" role="group" aria-label="Tipo di logo">' + modes + '</div><div class="wizard-form-grid">' + builder + url + upload + '</div><small>I simboli disponibili sono segni grafici generici, diversi dagli emblemi dei partiti esistenti. Il logo è un dato dell’utente.</small></div></div></section>';
}
// The situation the country is in on day one and the date the career enters the scene (core/start-situations.js): cards with a radio each, and a date within a year of the real data.
function situationBlock(d, family) {
  const chosen = startSituation(d.situation).id;
  const today = d.currentDate ?? '';
  const list = situationsOf(family);
  return `<fieldset class="wizard-situations" data-wizard-situations><legend>In quale situazione trovi il Paese</legend><div class="wizard-situation-grid">${list.map(item => `<label class="wizard-situation"><input type="radio" name="situation" value="${esc(item.id)}"${item.id === chosen ? ' checked' : ''} /><strong>${esc(item.label)}</strong><small>${esc(item.text)}</small></label>`).join('')}</div></fieldset>
    ${startDateField(d, today)}`;
}
// The start date is ONE for every mode and every role: the day of the real data (store.startDate(), the official time source of the game, never the clock of the computer). It is shown, never chosen:
// no quick choices, no day/month/year selects. (A save made with an earlier «requestedDate» keeps it: nothing here touches a career that already exists.)
const fmtDay = iso => { const [y, m, dd] = String(iso).split('-').map(Number); return y ? `${dd} ${MONTHS[m - 1]} ${y}` : ''; };
function startDateField(d, today) {
  if (!today) return '';
  return `<section class="wizard-start-date wz-date" data-start-date aria-label="Data di inizio"><span class="section-kicker">DATA DI INIZIO</span><p class="wz-date-fixed"><b>${esc(fmtDay(today))}</b></p>
    <input type="hidden" name="startDate" value="${esc(today)}" />
    <p class="wz-date-note" data-start-note>Si parte dai dati reali di questo giorno, uguale per tutte le modalità e per tutti i ruoli: è la data del mondo reale su cui si fonda la simulazione, non quella del tuo computer. Da qui il tempo scorre una settimana alla volta.</p></section>`;
}
// What each capability of an office lets the player do, in words (core/game-modes.js REGIME_ROLES caps): the powers shown with the office before the career starts.
const CAP_POWERS = Object.freeze({ 'regime-head': 'Decreti e decisioni del regime', 'regime-heir': 'Successione e consenso a corte', 'regime-court': 'Consiglio e intrighi di corte', 'regime-party': 'Partito e mobilitazione', 'regime-apparatus': 'Apparato e sicurezza', 'regime-institutions': 'Parlamento e leggi', 'regime-officer': 'Comandi militari', 'regime-opposition': 'Opposizione, piazza e alleanze' });
// The head of the screen «Scenario»: the scenario named, where it starts, the office picked with its powers, the institutions and the goals, side by side (one look, before the choices).
function scenarioHero(d, brief) {
  const role = rolesOfScenario(d.scenario).find(item => item.id === d.regimeRole) ?? rolesOfScenario(d.scenario)[0];
  const picked = Object.values(FAMILIES).flatMap(item => cardsOf(item.id)).find(card => card.id === `alt:${d.scenario}`);
  const list = items => `<ul>${(items ?? []).slice(0, 4).map(item => `<li>${esc(item)}</li>`).join('')}</ul>`;
  return `<section class="wz-scen-hero"><header><span class="mode-tag">SCENARIO</span><h3>${esc(picked?.label ?? d.scenario)}</h3><p>${esc(brief?.represents ?? '')}</p></header><div class="wz-scen-grid">
    <article class="wz-scen-start"><h4>Da dove si parte</h4><p>${esc(brief?.start ?? '')}</p></article>
    <article class="wz-scen-role"><h4>La tua carica</h4><strong>${esc(role?.label ?? '')}</strong><p>${esc(role?.text ?? '')}</p><div class="wz-powers">${(role?.caps ?? []).map(cap => CAP_POWERS[cap]).filter(Boolean).map(text => `<span>${esc(text)}</span>`).join('')}</div></article>
    <article><h4>Istituzioni</h4>${list(brief?.institutions)}</article>
    <article><h4>Obiettivi</h4>${list(brief?.goals)}</article></div></section>`;
}
// Screen «Scenario» of an alternative career: the office held, the institutions of the scenario, an optional party (only for the roles that do politics in a party), the situation and the date.
function scenarioStep(d, parties, groups = []) {
  const scenario = d.scenario;
  const brief = BRIEFS[`alt:${scenario}`];
  const roles = roleChooser({ id: `alt:${scenario}` }, d);
  const institutions = brief?.institutions?.length ? `<section class="wizard-block"><header class="wizard-block-head"><span>ISTITUZIONI</span><strong>Quelle che esistono in questo scenario</strong></header><ul class="wizard-inst">${brief.institutions.map(item => `<li>${esc(item)}</li>`).join('')}</ul></section>` : '';
  const party = PARTY_ROLES.includes(d.regimeRole) ? wizardBlock('PARTITO', d.regimeRole === 'dirigente' ? 'Il partito che dirigi nel Regno' : 'Facoltativo: il partito in cui fai politica', `<label>Partito<select name="altParty"${d.regimeRole === 'dirigente' ? ' required' : ''}><option value="">${d.regimeRole === 'dirigente' ? 'Scegli il partito' : 'Nessun partito'}</option>${parties.filter(item => item.source === DATA_SOURCES.REAL).slice(0, 40).map(item => `<option value="${esc(item.id)}"${d.altParty === item.id ? ' selected' : ''}>${esc(item.officialName ?? item.name)}</option>`).join('')}</select></label>${d.regimeRole === 'parlamentare' ? `<label>Gruppo alla Camera<select name="altGroup"><option value="">Gruppo misto</option>${groups.filter(item => item.chamber === 'camera' && item.source === 'real' && item.verified === true && !/^misto$/i.test(item.officialName ?? '')).map(item => `<option value="${esc(item.id)}"${d.altGroup === item.id ? ' selected' : ''}>${esc(item.officialName)}</option>`).join('')}</select></label>` : ''}<small class="wizard-hint">${d.regimeRole === 'parlamentare' ? 'Parti con un seggio alla Camera dei deputati, nel gruppo che scegli.' : 'Nel Regno si vota e ci si candida con il calendario ordinario delle elezioni.'}</small>`) : '';
  return scenarioHero(d, brief) + roles + party + wizardBlock('QUANDO E COME', 'Situazione di partenza e data comune', situationBlock(d, 'alternativa'));
}
// The summary of an alternative career: identity, scenario and office, institutions, situation and date, difficulty, party (if any).
function altSummaryStep(d, parties) {
  const role = rolesOfScenario(d.scenario).find(item => item.id === d.regimeRole) ?? rolesOfScenario(d.scenario)[0];
  const situation = startSituation(d.situation);
  const setting = DIFFICULTIES[d.difficulty] ?? DIFFICULTIES.normale;
  const party = d.altParty ? parties.find(item => item.id === d.altParty) : null;
  const section = (kicker, title, text, goto) => `<section class="summary-section"><div class="summary-section-heading"><div><span>${kicker}</span><strong>${esc(title)}</strong></div>${goto ? `<button type="button" data-wizard-goto="${goto}">Modifica</button>` : ''}</div>${text ? `<small>${esc(text)}</small>` : ''}</section>`;
  const identity = `<section class="summary-section summary-identity"><div class="summary-avatar">${avatarSvg(d.avatar, { size: 64, label: 'Avatar del tuo politico' })}</div><div class="summary-section-heading"><div><span>01 · IDENTITÀ</span><strong>${esc([d.firstName, d.lastName].filter(Boolean).join(' ') || 'Nome da inserire')}</strong></div><button type="button" data-wizard-goto="1">Modifica</button></div><small>${esc(d.previousProfession || '')}</small></section>`;
  return `<div class="summary-sheet"><p class="summary-mode"><span>MODALITÀ DI GIOCO</span> <strong>${esc(modeProfile(d).label)}</strong></p>${identity}${section('02 · CARICA', role?.label ?? '', role?.text ?? '', 2)}${section('02 · SITUAZIONE', situation.label, `${situation.text} Inizio: ${d.startDate && d.startDate !== d.currentDate ? fmtDay(d.startDate) : `${fmtDay(d.currentDate)} (dati reali)`}.`, 2)}${party ? section('02 · PARTITO', party.officialName ?? party.name, 'Fai politica dentro il partito, sotto le regole dello scenario.', 2) : ''}${section('03 · TERRITORIO', [d.municipality, d.region].filter(Boolean).join(', '), 'Vieni da qui: in questa regione ogni tua mossa vale di più.', 3)}${section('04 · DIFFICOLTÀ', setting.label, setting.short, 4)}</div>`;
}
function summaryStep(d, parties, level, parliamentaryGroups, place = null, pollView = null) {
  const party = d.partyMode === 'existing' ? parties.find(p => p.id === d.partyId) : null;
  const parliamentaryGroup = parliamentaryGroups.find(group => group.id === d.parliamentaryGroupId);
  const partySummary = d.partyMode === 'independent' ? 'Indipendente'
    : d.partyMode === 'existing' ? (party?.officialName ?? party?.name ?? 'Partito non selezionato') + (party?.abbreviation ? ' · ' + party.abbreviation : '') + ' · ' + (party?.source === DATA_SOURCES.REAL ? 'Dato reale verificato' : party?.source === DATA_SOURCES.USER ? 'Creato da te' : 'Simulazione')
      : (d.partyName || 'Nuovo partito') + ' (' + (d.partyAbbreviation || '—').toUpperCase() + ') · Creato da te' + ((d.partyProgram ?? []).length ? ' · programma: ' + d.partyProgram.map(id => POLICY_AREAS.find(item => item.id === id)?.label ?? id).join(', ') : '');
  const partyPosition = d.partyMode === 'independent' ? 'Nessuna'
    : d.partyMode === 'new' ? 'Fondatore e leader'
      : STARTING_ROLES[d.startingRole ?? 'militante']?.label ?? 'Giovane militante';
  const setting = DIFFICULTIES[d.difficulty] ?? DIFFICULTIES.normale;
  const stats = Object.fromEntries(Object.entries(initialCareerStatistics(d.initialLevel)).map(([metric, value]) => [metric, ['popularity', 'reputation', 'influence'].includes(metric) ? Math.max(0, Math.min(100, value + setting.statStart)) : value]));
  const directPresident = d.startingOffice === 'presidenteRepubblica';
  const externalPremier = d.startingOffice === 'presidenteConsiglio' && d.parliamentStartMode === 'external';
  const chamber = directPresident || externalPremier ? null : CAREER_LEVELS[d.initialLevel]?.chamber;
  // Difficulty: chosen once (step 4), it changes resources, events, outcomes, relations, candidacies and Parliament.
  const difficulty = '<section class="summary-section"><div class="summary-section-heading"><div><span>05 · DIFFICOLTÀ</span><strong>' + esc(setting.label) + '</strong></div><button type="button" data-wizard-goto="5">Modifica</button></div><small>' + esc(setting.short) + '</small></section>';
  const pollMode = pollView?.available ? pollView.mode : 'realistico';
  const pollSummary = pollView?.available ? '<section class="summary-section"><div class="summary-section-heading"><div><span>05 · SONDAGGIO INIZIALE</span><strong>' + esc(POLL_SCENARIOS[pollMode]?.label ?? 'Realistico') + '</strong></div><button type="button" data-wizard-goto="5">Modifica</button></div><small>' + (pollMode === 'realistico' ? 'Supermedia reale ' + esc(pollView.base ? formatDate(pollView.base.referenceDate ?? pollView.base.publishedAt) : '') : pollMode === 'casuale' ? 'Quadro simulato dal seme «' + esc(d.pollSeed || '—') + '» · Altri ' + fmt1(pollView.others) + '%' : 'Percentuali scritte da te · Altri ' + fmt1(pollView.others) + '%') + '</small></section>' : '';
  const pathLabel = directPresident ? 'Presidente della Repubblica — scenario alternativo' : d.startingOffice === 'presidenteConsiglio' ? 'Presidente del Consiglio' : d.startingOffice === 'iscritto' ? 'Semplice iscritto — nessun incarico' : level.label;
  const territorySummary = directPresident ? 'Scenario nazionale alternativo · nessuna carica territoriale personale'
    : externalPremier ? 'Governo nazionale · senza seggio parlamentare personale'
      : d.initialLevel === 'comunale' ? 'Comune di ' + (d.municipality || 'da scegliere') + ' · ' + (d.region || 'Regione') : d.initialLevel === 'provinciale' ? 'Provincia di ' + (d.provinceName || 'da scegliere') + ' · Comune di ' + (d.municipality || 'da scegliere') : d.initialLevel === 'regionale' ? (d.region || 'Regione da scegliere') : (chamber === 'camera' ? 'Camera dei deputati' : chamber === 'senato' ? 'Senato della Repubblica' : 'Territorio nazionale') + ' · ' + (d.region || 'territorio da selezionare');
  const where = '<section class="summary-section"><div class="summary-section-heading"><div><span>02 · DOVE INIZI</span><strong>' + esc(place ? 'Comune di ' + place.municipality.name : d.municipality || 'Comune da scegliere') + '</strong></div><button type="button" data-wizard-goto="2">Modifica</button></div><small>' + esc(place ? place.unit.type + ' di ' + unitLabel(place.unit) + ' · ' + place.region + ' · codice ISTAT ' + place.municipality.code + ' · ' + residentsText(place.municipality.code) : d.region || 'Regione da scegliere') + '</small></section>';
  const metrics = [['Popolarità', stats.popularity], ['Reputazione', stats.reputation], ['Consenso', stats.consensus], ['Esperienza', stats.experience], ['Influenza', stats.influence], ['Notorietà', stats.notoriety]];
  const parliamentary = directPresident || externalPremier || chamber ? '<section class="summary-section"><div class="summary-section-heading"><div><span>CONTESTO PARLAMENTARE</span><strong>' + (directPresident ? 'Nessun seggio o gruppo personale' : externalPremier ? 'Esterno al Parlamento' : chamber === 'camera' ? 'Camera dei deputati' : 'Senato della Repubblica') + '</strong></div><button type="button" data-wizard-goto="3">Modifica</button></div>' + (chamber ? '<div class="summary-facts"><span>Seggio personale simulato · gruppo: ' + esc(parliamentaryGroup?.officialName || 'Da selezionare') + '</span><span>Territorio di riferimento: ' + esc(d.region || 'Non definito') + '</span></div><small>Il riferimento istituzionale è reale; il seggio del tuo personaggio appartiene solo allo scenario simulato.</small>' : '<small>' + (directPresident ? 'Le Camere esistono nello scenario, ma non hai un seggio o un gruppo personale.' : 'Il Governo usa un gruppo solo come riferimento di coalizione, senza attribuirlo al giocatore.') + '</small>') + '</section>' : '';
  const scenario = d.startingOffice === 'iscritto' ? '<section class="summary-section"><div class="summary-section-heading"><div><span>PUNTO DI PARTENZA</span><strong>Semplice iscritto, senza incarichi</strong></div></div><small>Nessun seggio e nessuna carica: l’attività è sul territorio e nel partito, e le candidature si aprono con il calendario elettorale.</small></section>' : d.startingOffice ? '<section class="summary-section"><div class="summary-section-heading"><div><span>SCENARIO ISTITUZIONALE</span><strong>' + (directPresident ? 'Mandato presidenziale simulato · scenario alternativo' : 'Governo attivo formato dal giocatore') + '</strong></div></div><small>' + (directPresident ? 'Poteri del Quirinale attivi; nessuna carica parlamentare, governativa o di partito.' : externalPremier ? 'PdC esterno al Parlamento, senza seggio né gruppo personale.' : 'PdC con il seggio e il gruppo selezionati.') + '</small></section>' : '';
  const position = '<section class="summary-section"><div class="summary-section-heading"><div><span>POSIZIONE NEL PARTITO</span><strong>' + esc(partyPosition) + '</strong></div><button type="button" data-wizard-goto="4">Modifica</button></div></section>';
  const affiliation = '<section class="summary-section"><div class="summary-section-heading"><div><span>04 · APPARTENENZA</span><strong>' + esc(partySummary) + '</strong></div><button type="button" data-wizard-goto="4">Modifica</button></div>' + (party?.source === DATA_SOURCES.REAL && party.sourceUrl ? '<a class="catalog-source" href="' + esc(party.sourceUrl) + '" target="_blank" rel="noopener noreferrer">Fonte del partito ↗</a>' : '') + (d.partyMode === 'new' ? '<small>' + esc(d.partyOrientation) + ' · ' + esc(d.partyPosition ?? 'centro') + ' · Colore <i class="summary-color" style="--party:' + esc(d.partyColor) + '"></i></small>' : '') + '</section>';
  const initialStatus = directPresident ? 'Presidente della Repubblica · nessun seggio personale' : externalPremier ? 'Presidente del Consiglio · esterno al Parlamento' : chamber ? 'componente del gruppo nello scenario' : 'carriera territoriale in avvio';
  const identity = '<section class="summary-section summary-identity"><div class="summary-avatar">' + avatarSvg(d.avatar, { size: 64, label: 'Avatar del tuo politico' }) + '</div><div class="summary-section-heading"><div><span>01 · IDENTITÀ</span><strong>' + esc([d.firstName, d.lastName].filter(Boolean).join(' ') || 'Nome da inserire') + '</strong></div><button type="button" data-wizard-goto="1">Modifica</button></div><small>' + esc([d.birthDate, d.previousProfession].filter(Boolean).join(' · ') || 'Data di nascita e professione da inserire') + '</small></section>';
  const modeLine = '<p class="summary-mode"><span>MODALITÀ DI GIOCO</span> <strong>' + esc(modeProfile(d).label) + '</strong></p>';
  return '<div class="summary-sheet">' + modeLine + identity + where + '<section class="summary-section"><div class="summary-section-heading"><div><span>03 · PERCORSO ISTITUZIONALE</span><strong>' + esc(pathLabel) + '</strong></div><button type="button" data-wizard-goto="3">Modifica</button></div><small>' + esc(territorySummary) + '</small></section>' + scenario + parliamentary + affiliation + position + '<section class="summary-section"><div class="summary-section-heading"><div><span>STATISTICHE INIZIALI</span><strong>Valori di gioco simulati · base bilanciata per percorso</strong></div></div><div class="summary-stat-grid">' + metrics.map(([label, value]) => '<span><small>' + label + '</small><strong>' + value + '<i>/100</i></strong></span>').join('') + '</div><small>Posizione iniziale: ' + initialStatus + ' · situazione politica non garantita.</small></section>' + difficulty + pollSummary + startSummary(d) + '<div class="summary-disclaimer">Il giocatore è un personaggio creato da te. I valori, la posizione e gli eventi di questa carriera sono simulati. Le fonti istituzionali restano in sola lettura.</div></div>';
}
// for the tests of the start (scripts/check-starting-member.mjs)
export const levelStepHtml = (draft, groups = [], politicians = [], place = null) => levelStep(draft, groups, politicians, place);
