// The faces of who holds the power in an alternative career: the same shared avatar of every other character (core/avatar.js), dressed for the place held — uniform for the commands, court dress for the dynasty and the
// nobility, crown for who reigns — and the title in the gender of the person. The player always keeps the avatar chosen (or the photo).
import { avatarSvg, playerPortrait } from './avatar-svg.js?v=20261224-13';
import { characterAvatar, genderOf } from '../core/avatar.js?v=20261224-13';
import { esc } from './charts.js?v=20261224-13';

const ARMED = /general|coman|guardi|colonnell|capitan|marescial|ufficial|stato maggiore|intelligence|scorta|polizia|giunta|servizi/i, NOBLE = /princip|cugin|reggente|duc|cont[ei]|contessa|marches|baron/i, COURT = /ciambellan|cancellier|favorit|cerimoni|corona|sovrano|casa reale/i, PLAIN = /cellula|esule|clandestin|sindacal|giornal|dissident/i;
const FEMININE = Object.freeze({
  'Principe cadetto': 'Principessa cadetta', 'Cugino del Sovrano': 'Cugina del Sovrano', 'Principe ereditario': 'Principessa ereditaria', 'Gran ciambellano': 'Gran ciambellana', 'Cancelliere del Regno': 'Cancelliera del Regno', 'Consigliere privato': 'Consigliera privata', 'Favorito di corte': 'Favorita di corte', 'Segretario del Sovrano': 'Segretaria del Sovrano',
  'Duca di provincia': 'Duchessa di provincia', 'Conte di frontiera': 'Contessa di frontiera', 'Marchese delle terre': 'Marchesa delle terre', 'Barone di campagna': 'Baronessa di campagna', 'Capitano di palazzo': 'Capitana di palazzo', 'Segretario generale della Corona': 'Segretaria generale della Corona', 'Consigliere giuridico del Sovrano': 'Consigliera giuridica del Sovrano', 'Consigliere per gli affari di Stato': 'Consigliera per gli affari di Stato', 'Maestro delle cerimonie': 'Maestra delle cerimonie',
  'Segretario dell’apparato': 'Segretaria dell’apparato', 'Direttore della propaganda': 'Direttrice della propaganda', 'Direttore dei servizi': 'Direttrice dei servizi', 'Segretario particolare': 'Segretaria particolare', 'Ministro di fiducia': 'Ministra di fiducia', 'Consigliere del Capo': 'Consigliera del Capo', 'Organizzatore di cellula': 'Organizzatrice di cellula',
  'Segretario nazionale del partito': 'Segretaria nazionale del partito', 'Direttore delle liste': 'Direttrice delle liste', 'Deputato indipendente': 'Deputata indipendente', 'Direttore di giornale': 'Direttrice di giornale', 'Avvocato dei diritti': 'Avvocata dei diritti', 'Ministro dell’interno': 'Ministra dell’interno', 'Prefetto della capitale': 'Prefetta della capitale', 'Direttore dei media di Stato': 'Direttrice dei media di Stato',
  'Ufficiale congiurato': 'Ufficiale congiurata', 'Finanziatore della svolta': 'Finanziatrice della svolta', 'Politico compromesso': 'Politica compromessa', 'Emissario dei comandi': 'Emissaria dei comandi', 'Segretario della giunta': 'Segretaria della giunta', 'Ex ministro collaborazionista': 'Ex ministra collaborazionista', 'Magistrato indipendente': 'Magistrata indipendente', 'Commissario ai diritti': 'Commissaria ai diritti',
  'Reggente designato': 'Reggente designata', Sovrano: 'Sovrana', 'Presidente del regime': 'Presidente del regime'
});
const MASCULINE = Object.freeze({ 'Principessa reale': 'Principe reale' });
const HEIRESSES = new Set(['Elena', 'Costanza', 'Beatrice', 'Margherita']);   // the heirs of the engine that are women
export const sexOf = person => HEIRESSES.has(String(person?.name ?? '').split(' ')[0]) && !person.gender ? 'femminile' : ({ donna: 'femminile', uomo: 'maschile' })[person?.gender] ?? genderOf(person ?? {}) ?? 'maschile';
export const titleFor = person => (sexOf(person) === 'femminile' ? FEMININE[person.title] : MASCULINE[person.title]) ?? person.title;

const code = text => { let h = 2166136261; for (const ch of String(text)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; } return h >>> 0; };
export function lookOf(person, { crown = false } = {}) {
  const gender = sexOf(person), base = characterAvatar({ id: person.id ?? person.name, name: person.name, gender }), title = `${person.title ?? ''}`, h = code(`${person.id}|abito`), pick = list => list[h % list.length];
  const out = { ...base, ...((person.age ?? 45) >= 58 && h % 4 ? { hair: 'grigio' } : {}) };
  if (crown) return { ...out, headwear: gender === 'femminile' ? 'diadema' : 'corona', outfit: gender === 'femminile' ? 'abito-di-corte' : 'manto-sovrano' };
  if (PLAIN.test(title)) return { ...out, jacket: pick(['cammello', 'petrolio', 'antracite']) };
  if (ARMED.test(title)) return { ...out, headwear: /polizia|servizi|intelligence/i.test(title) ? 'nessuno' : 'berretto-ufficiale', outfit: 'alta-uniforme', hairstyle: gender === 'femminile' ? 'raccolto' : 'corto' };
  if (NOBLE.test(title)) return { ...out, outfit: gender === 'femminile' ? 'abito-di-corte' : 'cerimonia', ...(gender === 'femminile' && /princip/i.test(title) ? { headwear: 'diadema' } : { accessory: 'ordine-cavaliere' }) };
  if (COURT.test(title)) return { ...out, outfit: pick(['cerimonia', 'diplomatico', 'doppiopetto']), accessory: 'collare-onore' };
  return { ...out, outfit: pick(['nessuno', 'doppiopetto', 'gessato', 'diplomatico']) };
}
export const face = (person, { size = 64, crown = false, player = null } = {}) => `<span class="rf-face${crown ? ' is-crowned' : ''}" aria-hidden="true">${player ? playerPortrait(player, { size }) : avatarSvg(lookOf(person, { crown }), { size, label: '', preview: true })}</span>`;
// A person in one line: the face, the name, the place held
export const facePlate = (person, options = {}) => `<div class="rf-plate">${face(person, options)}<div><b data-no-translate>${esc(person.name)}</b><small>${esc(titleFor(person))}</small>${options.note ? `<em>${esc(options.note)}</em>` : ''}</div></div>`;
