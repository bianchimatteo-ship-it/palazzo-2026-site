// THE ONE MATRIX: Mode → Form of State → Role → Powers → Institutions → Organisations → Pages. Every screen asks this module what exists in the career, so no page keeps its own (and contradictory) rule:
// the institutions of a form come from game-modes.js (FORM_INSTITUTIONS), the roles and their powers from REGIME_ROLES, the organisations from regime-people.js (ORG_SPECS); what this file adds is which PAGES
// the form really has, what each is called there and where the person goes when a page does not exist. A classic career (no form, or a form that is a republic) is never touched: everything stays.
import { FORMS, FORM_INSTITUTIONS, SCENARIOS, SCENARIO_ROLES, REGIME_ROLES, formAllows } from './game-modes.js?v=20261224-13';
import { orgSpecsOf } from './regime-people.js?v=20261224-13';

// The page → the institution it needs. A page whose institution the form does not have is not listed, and when reached by address it says so and points to the page that replaces it.
export const PAGE_REQUIRES = Object.freeze({
  partito: 'parties', trattative: 'parties', 'partiti-lista': 'parties', sondaggi: 'parties',
  elezioni: 'elections', risultati: 'elections',
  leggi: 'parliament', attuazione: 'parliament', iniziative: 'parliament', referendum: 'parliament'
});
const NEED_TEXT = Object.freeze({ parties: 'non ci sono partiti liberi', elections: 'non si tengono elezioni libere', parliament: 'non c’è un Parlamento che vota le leggi' });
// where the person goes instead (the page that holds what the regime has in place of it)
const INSTEAD = Object.freeze({ partito: 'persone', trattative: 'persone', 'partiti-lista': 'persone', sondaggi: 'regime', elezioni: 'regime', risultati: 'regime', leggi: 'governo', attuazione: 'governo', iniziative: 'governo', referendum: 'governo' });
const INSTEAD_LABEL = Object.freeze({ persone: 'le organizzazioni del regime', regime: 'la pagina dell’ordinamento', governo: 'il Governo e gli apparati' });
export function pageAvailability(form, page) {
  const need = PAGE_REQUIRES[page];
  if (!form || !need || formAllows(form, need)) return { ok: true };
  return { ok: false, need, why: `Sotto la forma «${FORMS[form]?.label ?? form}» ${NEED_TEXT[need]}.`, instead: INSTEAD[page] ?? 'panoramica', insteadLabel: INSTEAD_LABEL[INSTEAD[page]] ?? 'la panoramica' };
}
// «party» = the roster of the party (classic); «regime» = only the organisations of the regime (no free parties); «both» = the party roster and, beside it, the organisations the form adds (the Crown, the commands).
export function peopleMode(form) {
  if (!form) return 'party';
  if (!formAllows(form, 'parties')) return orgSpecsOf(form).length ? 'regime' : 'party';
  return orgSpecsOf(form).length ? 'both' : 'party';
}
const PEOPLE_TEXT = Object.freeze({
  'monarchia-assoluta': { label: 'Corte e dinastia', title: 'Corte e dinastia', eyebrow: 'ORGANIZZAZIONI · LA CASA REGNANTE', intro: 'La dinastia, la corte, la nobiltà e la Guardia: chi ti sostiene, chi aspetta, chi trama.' },
  dittatura: { label: 'Apparato e fedelissimi', title: 'Apparato e fedelissimi', eyebrow: 'ORGANIZZAZIONI · L’APPARATO DEL REGIME', intro: 'L’apparato politico, la sicurezza, il cerchio del Capo e l’opposizione clandestina: fedeltà, ambizioni e rancori.' },
  'regime-autoritario': { label: 'Partito di regime e opposizione', title: 'Partito di regime e opposizione', eyebrow: 'ORGANIZZAZIONI · IL REGIME CONTROLLA', intro: 'Il partito del regime, le organizzazioni satellite, l’opposizione tollerata e le gerarchie.' },
  'giunta-militare': { label: 'Comandi e fazioni', title: 'Comandi e fazioni', eyebrow: 'ORGANIZZAZIONI · LA GIUNTA', intro: 'Il comando della giunta, le fazioni civili e le istituzioni in transizione.' },
  'monarchia-costituzionale': { label: 'Persone e Corona', title: 'Persone, liste e Corona', eyebrow: 'PARTITO E CORONA · POLITICI E CONSIGLIO', intro: 'I politici del partito e le liste per le elezioni; accanto, il Consiglio della Corona e la dinastia.' },
  'repubblica-in-crisi': { label: 'Persone e comandi', title: 'Persone, liste e comandi', eyebrow: 'PARTITO E COMANDI · POLITICI E FAZIONI', intro: 'I politici del partito e le liste; accanto, le fazioni e i comandi mentre la crisi matura.' }
});
export const peoplePageText = form => PEOPLE_TEXT[form] ?? null;
// The finances page is the one of the money of the career: with no party it is the treasury of the regime's man, not of a party.
export const FINANCE_TEXT = Object.freeze({ label: 'Risorse e tesoreria', title: 'Risorse e tesoreria', eyebrow: 'BILANCI E RISORSE', intro: 'Fondi, entrate e spese della tua carriera sotto questo ordinamento.' });
// The label of the destination «Partito»: with no free parties it is the destination of the organisations of the regime.
export const partySectionLabel = form => peopleMode(form) === 'regime' ? 'Organizzazioni' : null;

// The whole matrix of a scenario: for the tests, the guide and the documentation (nothing here is stored).
export function matrixOf(scenarioId) {
  const scenario = SCENARIOS[scenarioId];
  if (!scenario) return null;
  const form = scenario.form;
  const pages = Object.keys(PAGE_REQUIRES);
  return {
    scenario: scenario.id, form, label: scenario.label,
    institutions: FORM_INSTITUTIONS[form] ?? {},
    roles: (SCENARIO_ROLES[scenario.id] ?? []).map(id => ({ id, label: REGIME_ROLES[id].label, caps: REGIME_ROLES[id].caps })),
    organisations: orgSpecsOf(form).map(spec => spec.id), people: peopleMode(form),
    pagesMissing: pages.filter(page => !pageAvailability(form, page).ok), pagesKept: pages.filter(page => pageAvailability(form, page).ok)
  };
}
export const allMatrices = () => Object.keys(SCENARIOS).map(matrixOf);

// What each capability of a role means in words (the powers of the role, one line each): the organisations page, the summit page, the guide and the tutorial all say the same thing.
export const ROLE_POWER_TEXT = Object.freeze({
  'regime-head': 'Firmi i decreti, nomini e allontani, decidi su repressione, aperture e successione.',
  'regime-court': 'Consigli, medii tra le fazioni e proponi nomine al vertice.',
  'regime-heir': 'Costruisci il tuo consenso e puoi cercare appoggi in segreto, senza decidere.',
  'regime-apparatus': 'Guidi un pezzo dell’apparato: sorveglianza, fedeltà e ambizioni dei tuoi uomini.',
  'regime-party': 'Organizzi il consenso: liste, propaganda e rapporti con l’opposizione tollerata.',
  'regime-institutions': 'Difendi le istituzioni: tratti con i comandi e con le fazioni civili.',
  'regime-officer': 'Hai uomini e comandi: la congiura ti cerca, le istituzioni ti chiedono lealtà.',
  'regime-opposition': 'Non hai potere formale: organizzi, denunci, rischi.'
});
const FORM_GUIDE = Object.freeze({
  'monarchia-assoluta': { goal: 'Tenere o conquistare il trono e farlo passare, senza perdere la corte, la nobiltà e le armi.', activities: 'Udienze, grazie, nomine di corte, rapporti con la nobiltà e con la Guardia, decreti del Sovrano.', change: 'Successione, complotti di palazzo, concessione di una Costituzione o rivolta.', win: 'Restare in carica con la Corona stabile, oppure guidare una successione ordinata.', lose: 'La caduta del trono, l’esilio o la perdita del potere nella corte.' },
  'monarchia-costituzionale': { goal: 'Far funzionare la Corona accanto a Parlamento e partiti, senza smarrire il consenso.', activities: 'Elezioni, liste e partiti come in una repubblica; in più il Consiglio della Corona e la dinastia.', change: 'Una crisi di governo, un referendum sulla forma di Stato, una successione.', win: 'Una Corona stabile e legittimata; per un politico, la carica che hai scelto.', lose: 'Il referendum perso, la crisi istituzionale o la fine della carriera.' },
  dittatura: { goal: 'Restare al potere o conquistarlo, tenendo fedeli l’apparato e le armi mentre l’opposizione clandestina cresce.', activities: 'Propaganda, sorveglianza, promozioni e allontanamenti, decisioni di repressione o di apertura.', change: 'Colpi di Stato, fughe dall’apparato, aperture e transizioni democratiche.', win: 'Rimanere in carica con regime stabile, oppure guidare la transizione fino alla fine.', lose: 'Il rovesciamento, l’esilio o l’arresto.' },
  'regime-autoritario': { goal: 'Governare con elezioni controllate e un’opposizione limitata, senza perdere il controllo.', activities: 'Liste del partito di regime, organizzazioni satellite, rapporti con l’opposizione tollerata, comunicazione.', change: 'Una crisi di legittimità, una stretta o una riforma, una transizione.', win: 'Vincere elezioni controllate mantenendo il regime stabile.', lose: 'Perdere il controllo delle gerarchie o delle elezioni.' },
  'giunta-militare': { goal: 'Condurre la fase di emergenza e riconsegnare il potere alle istituzioni, o prolungarla.', activities: 'Decreti d’emergenza, trattative con le fazioni civili, controllo dei comandi.', change: 'Transizione verso istituzioni libere, scontro tra i comandi, ritorno alla repubblica.', win: 'Chiudere la transizione con istituzioni stabili.', lose: 'Perdere i comandi o essere rovesciato.' },
  'repubblica-in-crisi': { goal: 'Difendere o far cadere un ordine costituzionale in crisi.', activities: 'Mosse di partito e di governo come in una repubblica, in più la trattativa con i comandi e con i congiurati.', change: 'Un colpo di Stato, un governo di emergenza o il ritorno all’ordine.', win: 'Superare la crisi con le istituzioni in piedi o prendere il comando.', lose: 'Cadere con il governo o con il colpo di Stato.' }
});
// The guide of a mode and a role, from the same matrix as the screens: what to aim at, what the role can do, which institutions and pages exist, what changes and how it ends.
export function modeGuideOf(form, roleId) {
  const spec = FORM_GUIDE[form];
  if (!spec) return null;
  const caps = REGIME_ROLES[roleId]?.caps ?? [];
  const inst = FORM_INSTITUTIONS[form] ?? {};
  const names = [['parliament', 'Parlamento'], ['government', 'Governo'], ['parties', 'partiti liberi'], ['elections', 'elezioni']];
  return {
    form, label: FORMS[form]?.label ?? form, role: REGIME_ROLES[roleId]?.label ?? null, goal: spec.goal, activities: spec.activities, change: spec.change, win: spec.win, lose: spec.lose,
    powers: caps.map(cap => ROLE_POWER_TEXT[cap]).filter(Boolean),
    has: names.filter(([key]) => inst[key]).map(([, label]) => label), lacks: names.filter(([key]) => !inst[key]).map(([, label]) => label),
    organisations: orgSpecsOf(form).map(spec => spec.label)
  };
}
