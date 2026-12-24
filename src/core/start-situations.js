// THE STARTING SITUATIONS of a new career: the country is not always at peace on day one. The player may start with early elections ahead, a Government that just fell, a Parliament
// without a majority, an economic crisis, a party split, a change of leadership, an institutional crisis or (alternative scenarios) a regime in transition. Each situation is the SAME set of
// engine changes the Test Lab presets apply (core/test-lab.js): one source, so the wizard and the lab never drift apart. Applied once, when the career is created, and written in the
// career's memory; the career is NOT marked as a lab career (no state.lab), because these are choices of the creator, open to every player.
import { labCommand } from './late-engines.js?v=20261224-12';

export const START_SITUATIONS = Object.freeze([
  { id: 'ordinaria', label: 'Situazione ordinaria', text: 'Il Paese com’è oggi: Governo, Parlamento e sondaggi reali, nessuna crisi aperta.', families: ['classica', 'alternativa'], preset: null },
  { id: 'elezioni-anticipate', label: 'Elezioni anticipate', text: 'Le prossime elezioni si spostano di circa cinque mesi e la maggioranza è in affanno: la campagna è vicina.', families: ['classica'], preset: 'preset-early-elections' },
  { id: 'governo-caduto', label: 'Governo appena caduto', text: 'Il Governo è in crisi aperta: consultazioni, fiducia da verificare, un nuovo esecutivo da costruire.', families: ['classica'], preset: 'preset-fallen-government' },
  { id: 'senza-maggioranza', label: 'Parlamento senza maggioranza', text: 'I partner di Governo sono scontenti e la maggioranza regge a stento: ogni voto può diventare un problema.', families: ['classica'], preset: 'preset-no-majority' },
  { id: 'crisi-economica', label: 'Crisi economica', text: 'Recessione, deficit e debito alti, disoccupazione e prezzi in salita: fiducia e soddisfazione in calo.', families: ['classica', 'alternativa'], preset: 'preset-economic-crisis' },
  { id: 'scissione', label: 'Scissione di un partito', text: 'Il primo partito che non è il tuo si spacca: nasce una nuova forza, la maggioranza si indebolisce e i sondaggi si ricompongono.', families: ['classica'], preset: 'preset-party-split' },
  { id: 'cambio-leadership', label: 'Cambio di leadership', text: 'Il primo partito che non è il tuo cambia segreteria e linea: alleanze e partner di Governo si rimettono in discussione.', families: ['classica'], preset: 'preset-leadership-change' },
  { id: 'crisi-istituzionale', label: 'Crisi istituzionale', text: 'Scontro tra poteri: inchieste aperte, legittimità in calo, maggioranza fragile; nei regimi crollano stabilità e legittimità.', families: ['classica', 'alternativa'], preset: 'preset-institutional-crisis' },
  { id: 'crisi-regime', label: 'Transizione o crisi di regime', text: 'Gli indicatori del regime crollano e una decisione di transizione aspetta una risposta nella prima settimana.', families: ['alternativa'], preset: 'preset-regime-crisis' },
  { id: 'colpo-di-stato', label: 'Colpo di Stato alle porte', text: 'Una congiura dei militari è matura: la decisione sul golpe è sul tavolo dal primo giorno.', families: ['alternativa'], preset: 'preset-coup' }
]);
export const startSituation = id => START_SITUATIONS.find(item => item.id === id) ?? START_SITUATIONS[0];
export const situationsOf = family => START_SITUATIONS.filter(item => item.families.includes(family === 'alternativa' ? 'alternativa' : 'classica'));
// the latest start date the creator accepts: the simulation runs the weeks in between (with its own choices), so it is kept within a year
export const MAX_START_WEEKS = 52;
export function startDateProblem(date, today) {
  if (!date || date === today) return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(`${date}T12:00:00Z`)) || new Date(`${date}T12:00:00Z`).toISOString().slice(0, 10) !== date) return 'Scrivi una data di inizio valida (quel giorno non esiste in quel mese).';
  const days = Math.round((Date.parse(`${date}T12:00:00Z`) - Date.parse(`${today}T12:00:00Z`)) / 86400000);
  if (days < 0) return `La carriera non può iniziare prima del ${today}: i dati reali partono da quel giorno.`;
  if (days > MAX_START_WEEKS * 7) return 'La data di inizio può essere al massimo un anno dopo i dati reali.';
  return null;
}
// Applies a situation to a newly created state: the steps that do not fit this career (no Government in a regime, no civic layer yet…) are skipped and said.
export function applyStartSituation(state, id, ctx) {
  const situation = startSituation(id);
  if (!situation.preset) return { state, line: null, situation };
  const command = labCommand(situation.preset);
  const out = command.apply(state, {}, ctx);
  return { state: out.state, line: out.line, situation };
}
