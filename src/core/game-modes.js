// The ONE place that says which family, mode and scenario a career belongs to, and which rules follow from it. No engine decides "is this sandbox?" on its own any more:
// they ask this module (modeProfile / modeRules). Two families:
//   CLASSICA     — the Italian republic. «realistica» (every requirement and constitutional constraint) and «sandbox» (free candidacies; no monarchy, no dictatorship).
//   ALTERNATIVA  — alternative political scenarios (monarchy, authoritarian regimes, regime crisis and coup). Always separate from the classic family.
// Compatibility with the saves already in the field: career.gameMode stays 'realistica' | 'sandbox' (an old career has no other field and is CLASSICA). An ALTERNATIVA career is written with
// gameMode 'sandbox' (the freedom of candidacy the institutions of the scenario need), modeFamily 'alternativa' and scenario <id>. A career that has no modeFamily is classic, always.

export const FAMILIES = Object.freeze({
  classica: { id: 'classica', label: 'Classica', tagline: 'La Repubblica italiana', text: 'Il sistema istituzionale italiano: Parlamento, Governo, elezioni a ogni livello. Scegli se rispettare i requisiti reali o giocare con più libertà.', perks: ['Istituzioni della Repubblica', 'Elezioni, Governo e Parlamento', 'Due modalità: realistica e libera'] },
  alternativa: { id: 'alternativa', label: 'Alternativa', tagline: 'Un altro ordinamento', text: 'Scenari politici alternativi: monarchie, regimi autoritari e crisi di regime. Il potere, la legittimità e la stabilità funzionano in modo diverso.', perks: ['Corona, dinastia e successione', 'Regimi autoritari, dissenso e opposizione', 'Crisi di regime e colpo di Stato'] }
});

export const CLASSIC_MODES = Object.freeze({
  realistica: { id: 'realistica', family: 'classica', label: 'Classica Realistica', short: 'Realistica', text: 'Segui il tuo percorso politico: ti candidi solo se hai i requisiti, le condizioni di eleggibilità e i vincoli istituzionali del sistema italiano.', note: 'Vivi la politica seguendo le regole e le dinamiche della realtà.', tag: 'Consigliata', dots: 3, level: 'Difficoltà: impegnativa', perks: ['Requisiti e vincoli del sistema italiano', 'Carriera passo dopo passo, dal territorio', 'Ogni candidatura va conquistata'] },
  sandbox: { id: 'sandbox', family: 'classica', label: 'Classica Libera', short: 'Modalità libera', text: 'Ti candidi a qualsiasi elezione senza bisogno dei requisiti: per esempio alle provinciali senza essere sindaco, o al Quirinale senza avere 50 anni.', note: 'Le incompatibilità tra cariche restano: ti avvisiamo prima del voto e le applichiamo dopo la vittoria. Nessuna monarchia, nessuna dittatura.', tag: 'Più libera', dots: 1, level: 'Difficoltà: accessibile', perks: ['Ti candidi a qualunque elezione', 'Ideale per esplorare il gioco', 'Restano le incompatibilità tra cariche'] }
});

// The scenarios of the ALTERNATIVA family. `form` is the form of State the career starts with; `engine` is the regime engine (core/regime-engine.js) that runs it week after week.
export const SCENARIOS = Object.freeze({
  'monarchia-costituzionale': { id: 'monarchia-costituzionale', family: 'alternativa', group: 'monarchia', form: 'monarchia-costituzionale', label: 'Monarchia costituzionale', short: 'Monarchia costituzionale', headTitle: 'Sovrano', text: 'Una Corona che regna ma non governa: il Sovrano nomina il Governo dopo le consultazioni, la dinastia garantisce la continuità, il Parlamento resta il centro delle decisioni.', note: 'Successione, popolarità della Corona e movimento repubblicano.', tag: 'Corona e Parlamento', dots: 2, level: 'Difficoltà: media', perks: ['Corona, dinastia e successione', 'Il Sovrano nomina e consulta', 'Il movimento repubblicano può crescere'] },
  'monarchia-assoluta': { id: 'monarchia-assoluta', family: 'alternativa', group: 'monarchia', form: 'monarchia-assoluta', label: 'Monarchia assoluta', short: 'Monarchia assoluta', headTitle: 'Sovrano', text: 'Il potere è nella Corona: decreta, nomina e licenzia. Le istituzioni esistono finché il Sovrano le tollera. Reggere, riformare o rovesciare l’ordine è la tua partita.', note: 'Concentrazione del potere, consiglio della Corona, dissenso a corte.', tag: 'Potere alla Corona', dots: 3, level: 'Difficoltà: impegnativa', perks: ['Il Sovrano governa per decreto', 'Corte, consiglio e fazioni', 'Concessioni, riforme o rivoluzione'] },
  dittatura: { id: 'dittatura', family: 'alternativa', group: 'autoritario', form: 'dittatura', label: 'Dittatura', short: 'Dittatura', headTitle: 'Capo del regime', text: 'Un Capo, un apparato, nessuna alternanza. Il consenso si compra o si impone: repressione, propaganda, fedeltà delle forze armate e paura di un tradimento interno.', note: 'Repressione, legittimità, dissenso e rischio di colpo di Stato interno.', tag: 'Potere personale', dots: 3, level: 'Difficoltà: impegnativa', perks: ['Apparato di potere e fedeltà', 'Opposizione e dissenso clandestino', 'Repressione contro legittimità'] },
  'regime-autoritario': { id: 'regime-autoritario', family: 'alternativa', group: 'autoritario', form: 'regime-autoritario', label: 'Regime autoritario', short: 'Regime autoritario', headTitle: 'Presidente del regime', text: 'Una facciata democratica con elezioni controllate, stampa sorvegliata e magistratura sotto pressione. Il regime può irrigidirsi o aprirsi: lo decidi con ogni scelta.', note: 'Elezioni gestite, media sotto pressione, opposizione tollerata o schiacciata.', tag: 'Democrazia di facciata', dots: 2, level: 'Difficoltà: media', perks: ['Elezioni controllate', 'Media e magistratura sotto pressione', 'Irrigidimento o apertura'] },
  'crisi-di-regime': { id: 'crisi-di-regime', family: 'alternativa', group: 'crisi', form: 'repubblica-in-crisi', label: 'Crisi di regime e colpo di Stato', short: 'Crisi di regime', headTitle: 'Presidente della Repubblica', text: 'Le istituzioni sono sotto tensione e qualcuno prepara una svolta. Il colpo di Stato è una dinamica: può maturare, fallire, riuscire o essere seguito dal ripristino dell’ordine costituzionale.', note: 'Tentativi, fallimenti, transizioni e ritorno all’ordine costituzionale.', tag: 'Scenario di crisi', dots: 3, level: 'Difficoltà: molto impegnativa', perks: ['Un colpo di Stato che matura', 'Esito aperto: fallimento, successo o ripristino', 'Transizioni e nuovi insediamenti'] }
});

// The forms of State a career can be in (the starting one of a scenario, or one it has turned into).
export const FORMS = Object.freeze({
  repubblica: { label: 'Repubblica parlamentare' },
  'monarchia-costituzionale': { label: 'Monarchia costituzionale' },
  'monarchia-assoluta': { label: 'Monarchia assoluta' },
  dittatura: { label: 'Dittatura' },
  'regime-autoritario': { label: 'Regime autoritario' },
  'repubblica-in-crisi': { label: 'Repubblica in crisi' },
  'giunta-militare': { label: 'Giunta militare di transizione' },
  'ordine-ripristinato': { label: 'Ordine costituzionale ripristinato' },
  'transizione-democratica': { label: 'Transizione democratica' }
});

// What institutions REALLY exist under each form (true = it works as in the republic): the generators of news, chronicle, agenda and invitations read this, so an absolute monarchy
// never announces «Firmato l’accordo di governo» and a junta never reports a party changing strategy. The engines may keep their numbers underneath (they come back after a
// transition), but nothing republican is told to the player while the form does not have it.
//   parliament: a Parliament that votes laws and confidence · government: a Government that answers to a majority (coalitions, accords, crises)
//   parties: free parties (congresses, splits, alliances, strategies) · elections: competitive elections
export const FORM_INSTITUTIONS = Object.freeze({
  repubblica: { parliament: true, government: true, parties: true, elections: true },
  'monarchia-costituzionale': { parliament: true, government: true, parties: true, elections: true },
  'monarchia-assoluta': { parliament: false, government: false, parties: false, elections: false },
  dittatura: { parliament: false, government: false, parties: false, elections: false },
  'regime-autoritario': { parliament: false, government: false, parties: false, elections: true },
  'repubblica-in-crisi': { parliament: true, government: true, parties: true, elections: true },
  'giunta-militare': { parliament: false, government: false, parties: false, elections: false },
  'ordine-ripristinato': { parliament: true, government: true, parties: true, elections: true },
  'transizione-democratica': { parliament: true, government: true, parties: true, elections: true }
});
// Fail closed: an unknown form, or an unknown institution, is NOT assumed to work like the republic. No form at all (a classic career, a regime that ended) is the republic; a few
// spellings used by old saves are read as the form they meant, so a legacy career keeps its institutions.
export const LEGACY_FORMS = Object.freeze({ 'repubblica-parlamentare': 'repubblica', parlamentare: 'repubblica', monarchia: 'monarchia-costituzionale', 'monarchia-parlamentare': 'monarchia-costituzionale', autoritario: 'regime-autoritario', militare: 'giunta-militare' });
export const knownForm = form => FORM_INSTITUTIONS[form] ? form : (LEGACY_FORMS[form] ?? null);
// How the country votes under a form — the ONE source for the engine, the calendar, the agenda, the notices and the election pages:
//   «libere»      the ordinary calendar of the votes (comune, province, region, Chambers, Europe);
//   «controllate» no ordinary vote: only the consultations the regime calls, admits and counts (core/regime-course.js);
//   «sospese»     nobody votes: the ordinary appointments are annulled and kept in the history, and come back with new dates when the institutions do.
export const ELECTORAL_MODES = Object.freeze({ libere: 'Elezioni libere', controllate: 'Consultazioni controllate dal regime', sospese: 'Nessuna elezione' });
export const electoralModeOf = form => !form ? 'libere' : knownForm(form) === 'regime-autoritario' ? 'controllate' : formAllows(form, 'elections') ? 'libere' : 'sospese';
// The Chambers elect a President of the Republic only where there is a republic with a Parliament (never under a Crown).
export const formHasPresident = form => !form || (formAllows(form, 'parliament') && knownForm(form) !== 'monarchia-costituzionale');
// Under a Crown the texts of the ordinary institutions (consultations, mandate, dissolution, treaties) name who holds that office there: the Sovereign, not a President of the Republic nobody elects.
const CROWN_WORDS = Object.freeze([['nelle mani del Presidente della Repubblica', 'nelle mani del Sovrano'], ['un governo del Presidente', 'un governo della Corona'], ['Consultazioni al Quirinale', 'Consultazioni dal Sovrano'], ['consultazioni al Quirinale', 'consultazioni dal Sovrano'], ['al Quirinale', 'a Palazzo Reale'], ['dal Quirinale', 'da Palazzo Reale'], ['il Quirinale', 'la Corona'], ['Quirinale', 'Palazzo Reale'], ['Presidente della Repubblica', 'Sovrano']]);
export const crownText = (text, form) => typeof text === 'string' && form && knownForm(form) === 'monarchia-costituzionale' ? CROWN_WORDS.reduce((out, [from, to]) => out.replaceAll(from, to), text) : text;
export const formAllows = (form, what) => {
  if (!form) return true;
  const known = knownForm(form);
  return known ? FORM_INSTITUTIONS[known][what] === true : false;
};
// the form in force in a state (null for a classic career or a regime that ended: then everything republican is real)
export const formOf = state => state?.regime && !state.regime.ended ? state.regime.form : null;
// Is a news fact compatible with the form? (category and kind of the fact, from news-engine)
const GOVERNMENT_KINDS = /^(accordo|fiducia|crisi|dimissioni-governo|cambio-maggioranza|nuovo-ministro|programma|sostegno|verifica|vertice-maggioranza|dissenso-maggioranza|tavolo-parti)/;
export function factFitsForm(fact, form) {
  if (!form) return true;
  const category = fact?.category ?? '', kind = fact?.kind ?? '';
  if (!formAllows(form, 'government') && (category === 'governo' || GOVERNMENT_KINDS.test(kind))) return false;
  if (!formAllows(form, 'parliament') && (category === 'parlamento' || /^(decreto|legge|respinta|fiducia-posta)/.test(kind))) return false;
  // a chronicle that names the Government, a majority or the Chambers where the form has none
  if (!formAllows(form, 'government') && /\b(governo|maggioranza|Camere|Parlamento|ministr)/i.test(`${fact?.text ?? ''} ${fact?.data?.title ?? ''}`)) return false;
  if (!formAllows(form, 'parties') && (['partiti', 'partito', 'politica'].includes(category) || fact?.data?.partyId || fact?.partyId)) return false;
  if (!formAllows(form, 'elections') && category === 'elezioni') return false;
  return true;
}
export const ALL_MODE_IDS = Object.freeze(['realistica', 'sandbox', ...Object.keys(SCENARIOS).map(id => `alt:${id}`)]);
export const isScenarioId = id => Object.prototype.hasOwnProperty.call(SCENARIOS, id);
export const isModeId = id => ALL_MODE_IDS.includes(id);

// A choice made in the new-game screen ('realistica' | 'sandbox' | 'alt:<scenario>') → the fields written in the career. Unknown → Classica Realistica, never an error.
export function careerFieldsOf(modeId) {
  if (typeof modeId === 'string' && modeId.startsWith('alt:') && isScenarioId(modeId.slice(4))) return { gameMode: 'sandbox', modeFamily: 'alternativa', scenario: modeId.slice(4) };
  return { gameMode: modeId === 'sandbox' ? 'sandbox' : 'realistica', modeFamily: 'classica', scenario: null };
}
// The id of the card chosen for a draft/career ('realistica' | 'sandbox' | 'alt:<scenario>').
export const modeIdOf = source => source?.modeFamily === 'alternativa' && isScenarioId(source.scenario) ? `alt:${source.scenario}` : (source?.gameMode === 'sandbox' ? 'sandbox' : 'realistica');

// The profile of a career: family, mode, scenario, labels and the rules that follow. `career` may be a saved career, a wizard draft or null (→ Classica Realistica).
export function modeProfile(career) {
  const scenario = career?.modeFamily === 'alternativa' && isScenarioId(career.scenario) ? SCENARIOS[career.scenario] : null;
  if (scenario) return { family: 'alternativa', familyLabel: FAMILIES.alternativa.label, mode: `alt:${scenario.id}`, label: scenario.label, scenario, form: scenario.form, classic: false, alternative: true, sandbox: true, strictEligibility: false, regimeEngine: true, headTitle: scenario.headTitle };
  const sandbox = career?.gameMode === 'sandbox';
  const mode = CLASSIC_MODES[sandbox ? 'sandbox' : 'realistica'];
  return { family: 'classica', familyLabel: FAMILIES.classica.label, mode: mode.id, label: mode.label, scenario: null, form: 'repubblica', classic: true, alternative: false, sandbox, strictEligibility: !sandbox, regimeEngine: false, headTitle: 'Presidente della Repubblica' };
}
export const isAlternative = career => modeProfile(career).alternative;
export const modeLabel = career => modeProfile(career).label;

// What the new-game screen shows for a family: the cards (mode or scenario) of it.
export const cardsOf = family => family === 'alternativa' ? Object.values(SCENARIOS).map(item => ({ ...item, id: `alt:${item.id}` })) : Object.values(CLASSIC_MODES);

// The checks of the wizard on the choice itself (kept here, not scattered in the engines).
export function modeProblems(draft) {
  const id = modeIdOf(draft);
  if (draft?.modeFamily === 'alternativa' && !isScenarioId(draft.scenario)) return ['Scegli uno scenario della modalità Alternativa.'];
  if (draft?.modeFamily === 'classica' && draft.scenario) return ['La modalità Classica non ha scenari alternativi.'];
  return isModeId(id) ? [] : ['Scegli la modalità di gioco.'];
}

// ---------- who the player IS in an alternative scenario ----------
// The scenario sets the institutions; the role says which of them the player holds. The capabilities come from the role (regime-head, regime-court...), never from the
// form of State alone: a court councillor does not sign the decrees of an absolute king, the head of a regime does not ask himself for an audience. A career saved before
// the roles existed has none and keeps every capability of its form (`legacy`).
export const REGIME_ROLES = Object.freeze({
  sovrano: { id: 'sovrano', label: 'Sovrano', text: 'La Corona è la tua carica: firmi, nomini, convochi il Consiglio e rispondi della dinastia.', head: true, caps: ['regime-head'] },
  erede: { id: 'erede', label: 'Erede al trono', text: 'Sei il successore designato: costruisci il tuo consenso a corte e nel Paese, aspetti il tuo momento o lo anticipi.', heir: true, caps: ['regime-heir', 'regime-court'] },
  corte: { id: 'corte', label: 'Consigliere della Corona', text: 'Siedi nel Consiglio della Corona: consigli, mediazioni tra le fazioni, nomine proposte al Sovrano.', caps: ['regime-court'] },
  dirigente: { id: 'dirigente', label: 'Dirigente di partito', text: 'Fai politica nel Parlamento del Regno: partiti, elezioni e Governo, sotto una Corona che regna.', caps: ['regime-party'] },
  vertice: { id: 'vertice', label: 'Vertice del regime', text: 'Il potere è tuo: apparato, Governo, informazione e opposizione rispondono a te, finché la fedeltà regge.', head: true, caps: ['regime-head', 'regime-apparatus'] },
  gerarca: { id: 'gerarca', label: 'Gerarca dell’apparato', text: 'Guidi un pezzo dell’apparato: fedeltà, rapporti col vertice e ambizioni da tenere nascoste.', caps: ['regime-apparatus'] },
  'dirigente-regime': { id: 'dirigente-regime', label: 'Dirigente del partito di regime', text: 'Organizzi il consenso del regime: elezioni gestite, liste, propaganda e rapporti con l’opposizione tollerata.', caps: ['regime-party', 'regime-apparatus'] },
  'capo-stato': { id: 'capo-stato', label: 'Presidente della Repubblica', text: 'Sei il garante delle istituzioni nel momento più fragile: tieni insieme Governo, Parlamento e comandi.', head: true, caps: ['regime-head', 'regime-institutions'] },
  parlamentare: { id: 'parlamentare', label: 'Parlamentare', text: 'Siedi in un Parlamento sotto pressione: difendi le istituzioni, tratti o scegli la svolta.', caps: ['regime-party', 'regime-institutions'] },
  ufficiale: { id: 'ufficiale', label: 'Ufficiale dei comandi', text: 'Sei nei comandi militari: la congiura ti cerca, le istituzioni ti chiedono lealtà.', caps: ['regime-officer'] },
  oppositore: { id: 'oppositore', label: 'Oppositore', text: 'Sei fuori dal potere e contro di esso: organizzi, denunci, rischi.', caps: ['regime-opposition'] },
  // never offered in the wizard: who comes out of a regime into free institutions without a seat (partiti, candidature e voto decidono il posto)
  privato: { id: 'privato', label: 'Esponente politico', text: 'Le istituzioni libere sono tornate: nessuna carica è tua di diritto, partiti e candidature decidono il tuo posto.', caps: ['regime-party'] }
});
export const SCENARIO_ROLES = Object.freeze({
  'monarchia-costituzionale': ['dirigente', 'sovrano', 'erede', 'corte', 'oppositore'],
  'monarchia-assoluta': ['sovrano', 'erede', 'corte', 'oppositore'],
  dittatura: ['vertice', 'gerarca', 'oppositore'],
  'regime-autoritario': ['vertice', 'dirigente-regime', 'oppositore'],
  'crisi-di-regime': ['parlamentare', 'capo-stato', 'ufficiale', 'oppositore']
});
// the roles a scenario offers (with the title of the head of that scenario), and the role a career really holds (null = classic career; 'legacy' = alternative career saved before the roles)
export const rolesOfScenario = scenario => (SCENARIO_ROLES[scenario] ?? []).map(id => ({ ...REGIME_ROLES[id], label: REGIME_ROLES[id].head ? (SCENARIOS[scenario]?.headTitle ?? REGIME_ROLES[id].label) : REGIME_ROLES[id].label }));
export const defaultRegimeRole = scenario => SCENARIO_ROLES[scenario]?.[0] ?? null;
// The role NOW: a transition (a coup, a succession, a constitution) moves the player, so the regime in force says who they are and the career only who they were at the start.
export function regimeRoleOf(career, regime = null) {
  if (regime && !regime.ended && REGIME_ROLES[regime.playerRole] && career?.modeFamily === 'alternativa') return regime.playerRole;
  if (career?.modeFamily !== 'alternativa' || !isScenarioId(career.scenario)) return null;
  return REGIME_ROLES[career.regimeRole] ? career.regimeRole : 'legacy';
}
// How the career calls the player at its start: the office in the scenario, with the title of its head («Sovrano», «Capo del regime»), never a post of the classic career.
export const startTitleOf = (scenario, role) => rolesOfScenario(scenario).find(item => item.id === role)?.label ?? REGIME_ROLES[role]?.label ?? SCENARIOS[scenario]?.label ?? 'Politico';
// The country as a place: an alternative career is lived in the State, not in a comune (Rome is only where the engine anchors it).
export const STATE_PLACE = 'Italia';
// Did this career start from the office of a scenario? (the family says it, not the path of the classic wizard)
// The place the player comes from, when it was chosen in the creator («Siena, Toscana»); a career made before that choice existed lives in the whole State.
export const homePlaceOf = career => career?.alternativeStart?.home?.region ? [career.alternativeStart.home.municipality, career.alternativeStart.home.region].filter(Boolean).join(', ') : STATE_PLACE;
export const isScenarioStart = career => career?.modeFamily === 'alternativa' && isScenarioId(career.scenario);
// The roles of a scenario that do politics in a party or in a group: the others hold no party card (and a regime without free parties has none to give).
export const PARTY_ROLES = Object.freeze(['dirigente', 'parlamentare']);
// The start of an alternative career. `startingOffice: 'scenario'` says it once: no candidacy, no council, no party card. The home town is the one chosen in the creator (it gives the region where the
// player counts more, core/regime-lands.js); a draft without one starts in Rome. Two roles hold a real office of the Republic in crisis: the member of Parliament a seat (in the chosen group, else in the Misto), the head of State the Quirinale.
export function altStartOf(draft, { groups = [] } = {}) {
  const role = (SCENARIO_ROLES[draft.scenario] ?? []).includes(draft.regimeRole) ? draft.regimeRole : defaultRegimeRole(draft.scenario);
  const party = PARTY_ROLES.includes(role) ? draft.altParty || (draft.partyMode === 'existing' ? draft.partyId : null) || null : null;
  const camera = groups.filter(group => group.chamber === 'camera' && group.source === 'real' && group.verified === true);
  const group = camera.find(item => item.id === (draft.altGroup || draft.parliamentaryGroupId)) ?? camera.find(item => /^misto$/i.test(item.officialName ?? '')) ?? camera[0] ?? null;
  const seated = role === 'parlamentare' && Boolean(group);
  return { ...draft, regimeRole: role, ...(draft.region && draft.municipality ? {} : { region: 'Lazio', municipality: 'Roma', municipalityCode: '058091', provinceCode: '258', provinceName: 'Roma', provinceType: 'Città metropolitana' }),
    initialLevel: seated ? 'deputato' : 'comunale', startingOffice: role === 'capo-stato' ? 'presidenteRepubblica' : seated ? null : 'scenario', parliamentStartMode: 'real-context', parliamentaryGroupId: seated ? group.id : '',
    partyMode: party ? 'existing' : 'independent', partyId: party ?? '', startingRole: party ? (role === 'dirigente' ? 'direzioneNazionale' : 'militante') : null };
}
// The place in the State the player holds NOW, in words (null for a classic career, or when the regime is over and only the offices really held count).
export function positionOf(state) {
  if (!isScenarioStart(state?.career) || !state.regime || state.regime.ended) return null;
  const spec = REGIME_ROLES[state.regime.playerRole];
  if (!spec) return null;
  return spec.head ? state.regime.head?.title ?? spec.label : spec.label;
}
export const LEGACY_ROLE_CAPS = Object.freeze(['regime-head', 'regime-heir', 'regime-court', 'regime-party', 'regime-apparatus', 'regime-institutions', 'regime-officer', 'regime-opposition']);
export const regimeRoleCaps = role => role === 'legacy' ? LEGACY_ROLE_CAPS : (REGIME_ROLES[role]?.caps ?? []);
// What the office held in the scenario does not allow: the Crown, the head of State and an officer in service do not stand for a vote and carry no party card; where there are no free parties nobody does.
const ABOVE_PARTIES = Object.freeze({ sovrano: 'Chi porta la Corona', erede: 'Chi è erede al trono', 'capo-stato': 'Il Presidente della Repubblica in carica', ufficiale: 'Un ufficiale in servizio' });
export const candidacyRoleBlock = state => { const role = isScenarioStart(state.career) && state.regime && !state.regime.ended ? regimeRoleOf(state.career, state.regime) : null; return ABOVE_PARTIES[role] ? `${ABOVE_PARTIES[role]} non può candidarsi.` : null; };
export function partyRoleBlock(state) {
  const form = formOf(state);
  if (form && !formAllows(form, 'parties')) return `Sotto la forma «${FORMS[form]?.label ?? form}» non ci sono partiti liberi.`;
  const role = isScenarioStart(state.career) && state.regime && !state.regime.ended ? regimeRoleOf(state.career, state.regime) : null;
  return ABOVE_PARTIES[role] ? `${ABOVE_PARTIES[role]} non può avere la tessera di un partito.` : null;
}
