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
