// The path of the career creator (ui/career-wizard.js draws it, ui/app.js walks it): which screens, in which order, for which family, and what an alternative career
// takes from its scenario instead of asking (no candidacy, no administrative level).
import { PARTY_ROLES, altStartOf } from './game-modes.js?v=20261225-7';
export const WIZARD_STEPS = Object.freeze([
  ['Identità', 'Identità e avatar', 'person'], ['Territorio', 'Territorio e partenza', 'pin'], ['Carriera', 'Scegli la tua carriera', 'route'], ['Partito', 'Scegli l’appartenenza', 'party'],
  ['Avanzate', 'Impostazioni avanzate', 'gauge'], ['Riepilogo', 'Riepilogo e avvio', 'summary']
]);
// The path of the creator depends on the family. A classic career goes through the six screens (the view numbers are those of the checks, career-rules: WIZARD_CHECKS).
// An ALTERNATIVE career has no candidacy and no administrative level to choose (the scenario gives them): who you are, the office you hold in the scenario with the date and the
// situation you start in, the place you come from (Rome is proposed, any comune can be chosen: it is the region where you count more), the advanced settings and the summary. A step is [short, title, icon, view]: the view is the screen drawn (and checked).
const CLASSIC_STEPS = Object.freeze(WIZARD_STEPS.map((step, index) => [...step, index + 1]));
const ALT_STEPS = Object.freeze([['Identità', 'Identità e avatar', 'person', 1], ['Scenario', 'Carica e situazione', 'route', 'scenario'], ['Territorio', 'Da dove vieni', 'pin', 2], ['Avanzate', 'Impostazioni avanzate', 'gauge', 5], ['Riepilogo', 'Riepilogo e avvio', 'summary', 6]]);
// In a Multiplayer match everybody starts from the same point: the office, the role in the party, the difficulty, the poll and the situation are the ones of the match (worker-mp-career.js cleanDraft), so they are not asked. The town is chosen
// by who opens the match; who enters finds it already set (`draft.match.place`).
const MATCH_STEPS = Object.freeze([['Identità', 'Identità e avatar', 'person', 1], ['Partito', 'Il partito che guidi', 'party', 4], ['Riepilogo', 'Pronti a cominciare', 'summary', 'match']]), OPENER_STEPS = Object.freeze([MATCH_STEPS[0], ['Territorio', 'Il comune della partita', 'pin', 2], ...MATCH_STEPS.slice(1)]);
export const wizardStepsOf = draft => draft?.match ? (draft.match.place ? MATCH_STEPS : OPENER_STEPS) : draft?.modeFamily === 'alternativa' ? ALT_STEPS : CLASSIC_STEPS;
export { PARTY_ROLES };
// An alternative career lives in the institutions of its scenario: the start comes from the office (core/game-modes.js altStartOf, the same rule the store applies), the draft
// keeps what the checks of the wizard read. Rome is proposed until the player chooses another place; a region chosen without its comune waits for the comune.
export function altCareerDefaults(draft, groups = []) {
  if (!draft.region && !draft.municipality) Object.assign(draft, { region: 'Lazio', municipality: 'Roma', municipalityCode: '058091', municipalityQuery: '', territorialUnit: '258', provinceCode: '258', provinceName: 'Roma', provinceType: 'Città metropolitana' });
  Object.assign(draft, { parliamentaryGroupId: '', partyMode: 'independent', partyId: '' });
  const { region, municipality, municipalityCode, provinceCode, provinceName, provinceType } = draft, start = altStartOf(draft, { groups });
  return Object.assign(draft, start, municipality ? {} : { region, municipality, municipalityCode, provinceCode, provinceName, provinceType });
}
