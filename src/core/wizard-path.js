// The path of the career creator (ui/career-wizard.js draws it, ui/app.js walks it): which screens, in which order, for which family, and what an alternative career
// takes from its scenario instead of asking (no territory, no candidacy, no administrative level).
export const WIZARD_STEPS = Object.freeze([
  ['Identità', 'Identità e avatar', 'person'], ['Territorio', 'Territorio e partenza', 'pin'], ['Carriera', 'Scegli la tua carriera', 'route'], ['Partito', 'Scegli l’appartenenza', 'party'],
  ['Avanzate', 'Impostazioni avanzate', 'gauge'], ['Riepilogo', 'Riepilogo e avvio', 'summary']
]);
// The path of the creator depends on the family. A classic career goes through the six screens (the view numbers are those of the checks, career-rules: WIZARD_CHECKS).
// An ALTERNATIVE career has no territory, no candidacy and no administrative level to choose (the scenario gives them): who you are, the office you hold in the scenario with the
// date and the situation you start in, the advanced settings and the summary. A step is [short, title, icon, view]: the view is the screen drawn (and checked).
const CLASSIC_STEPS = Object.freeze(WIZARD_STEPS.map((step, index) => [...step, index + 1]));
const ALT_STEPS = Object.freeze([['Identità', 'Identità e avatar', 'person', 1], ['Scenario', 'Carica, data e situazione', 'route', 'scenario'], ['Avanzate', 'Impostazioni avanzate', 'gauge', 5], ['Riepilogo', 'Riepilogo e avvio', 'summary', 6]]);
export const wizardStepsOf = draft => draft?.modeFamily === 'alternativa' ? ALT_STEPS : CLASSIC_STEPS;
// the roles of an alternative scenario that do politics in a party (the others hold no party card)
export const PARTY_ROLES = Object.freeze(['dirigente', 'parlamentare', 'dirigente-regime']);
// An alternative career lives in the institutions of its scenario: the classic engine underneath still needs a place and a path, so it gets Rome (the seat of the
// national institutions) and a plain start with no seat and no candidacy. The roles that do politics in a party may name one (draft.altParty).
export function altCareerDefaults(draft) {
  const party = PARTY_ROLES.includes(draft.regimeRole) && draft.altParty ? draft.altParty : null;
  Object.assign(draft, { region: 'Lazio', municipality: 'Roma', municipalityCode: '058091', municipalityQuery: '', territorialUnit: '258', provinceCode: '258', provinceName: 'Roma', provinceType: 'Città metropolitana',
    initialLevel: 'comunale', startingOffice: 'iscritto', parliamentStartMode: 'real-context', parliamentaryGroupId: '', partyMode: party ? 'existing' : 'independent', partyId: party ?? draft.partyId, startingRole: party ? 'militante' : null });
  return draft;
}
