// WHAT CAN BE WORN BY THE PROFILE of an account (never by a career): frames, cards (backgrounds), rooms, badges, titles, entrances, victory effects, trophies. One list with stable ids, shared by the game and the Worker: no imports,
// and nobody can wear what is not in the grants of the account (table cosmetic_grants). The drawings are in ui/profile-art.js; scripts/check-pass-assets.mjs draws every one. The ids of the achievements are made in data/achievements.js.
// The items of the wardrobe (avatar-<field>-<id>) are options of the avatar (core/avatar.js, `pass`): here only their names, for the lists.
export const SLOTS = Object.freeze({ cornice: 'Cornice', sfondo: 'Sfondo del profilo', ambiente: 'Ambiente', titolo: 'Titolo', distintivo: 'Distintivo', ingresso: 'Animazione di ingresso', vittoria: 'Animazione di vittoria' });
export const SLOT_IDS = Object.freeze(Object.keys(SLOTS));
const PREFIX = Object.freeze({ frame: 'cornice', card: 'sfondo', room: 'ambiente', title: 'titolo', badge: 'distintivo', trophy: 'distintivo', intro: 'ingresso', win: 'vittoria', avatar: 'avatar', react: 'reazione' });   // («reazione» is not worn: it is said in the Multiplayer, data/reactions.js)
export const slotOf = id => PREFIX[String(id ?? '').split('-')[0]] ?? null;
const I = (id, name, extra = {}) => Object.freeze({ id, name, slot: slotOf(id), ...extra });
// Free for everybody: a profile is complete from the first day.
export const FREE_ITEMS = Object.freeze([I('frame-semplice', 'Filo d’oro'), I('card-antracite', 'Antracite'), I('card-verde', 'Verde istituzionale'), I('room-studio', 'Studio'), I('title-cittadino', 'Cittadinanza attiva')]);
export const SEASON_ITEMS = Object.freeze([
  I('frame-aula', 'Aula', { animated: true }), I('badge-servizio-pubblico', 'Servizio Pubblico', { animated: true }), I('card-servizio-pubblico', 'Servizio Pubblico'), I('room-sala-consiglio', 'Sala del Consiglio'),
  I('intro-aula', 'Ingresso in Aula', { animated: true }), I('title-impegno-civico', 'Impegno Civico'), I('card-palazzo', 'Palazzo'), I('frame-istituzioni', 'Istituzioni', { animated: true }),
  I('title-presidente-commissione', 'Presidente di Commissione'), I('badge-presidente-commissione', 'Presidente di Commissione'),
  I('room-sala-istituzioni', 'Sala delle Istituzioni'), I('card-sala-istituzioni', 'Sala delle Istituzioni'), I('title-custode-istituzioni', 'Custode delle Istituzioni'),
  I('frame-territorio', 'Territorio'), I('card-tricolore', 'Drappo tricolore', { animated: true }), I('win-notte-elettorale', 'Notte elettorale', { animated: true }),
  I('trophy-prima-legislatura', 'Trofeo della Prima Legislatura'), I('title-prima-legislatura', 'Prima Legislatura'), I('win-legislatura', 'Festa della Legislatura', { animated: true })
]);
// What the chests and the season ranking give (data/chests.js): never sold, never in the track of the Pass.
export const CHEST_PROFILE_ITEMS = Object.freeze([
  I('frame-argento', 'Argento'), I('card-marmo', 'Marmo'), I('badge-argento', 'Sigillo d’argento'), I('card-filigrana', 'Filigrana d’argento'), I('intro-argento', 'Portone d’argento', { animated: true }), I('win-argento', 'Alloro d’argento', { animated: true }),
  I('frame-tricolore', 'Nastro tricolore', { animated: true }), I('room-loggia', 'Loggia della bandiera', { animated: true }), I('card-notte-repubblica', 'Notte della Repubblica', { animated: true }),
  I('win-frecce', 'Scie tricolori', { animated: true }), I('badge-coccarda', 'Coccarda', { animated: true }), I('title-alfiere', 'Alfiere della Repubblica'),
  I('frame-cordone', 'Cordone d’onore', { animated: true }), I('room-cortile-onore', 'Cortile d’onore', { animated: true }), I('intro-picchetto', 'Picchetto d’onore', { animated: true }),
  I('frame-alta-carica', 'Alta carica', { animated: true, retired: true }), I('room-salone-feste', 'Salone delle Feste', { animated: true, retired: true }), I('card-quirinale', 'Il Colle al tramonto', { animated: true, retired: true }),
  I('badge-stella-colle', 'Stella del Colle', { animated: true }), I('frame-torrino', 'Torrino del Colle', { animated: true }), I('win-luci-colle', 'Luci sul Colle', { animated: true }), I('title-alta-rappresentanza', 'Alta rappresentanza'),
  I('room-salone-specchi', 'Salone degli Specchi', { animated: true, retired: true })
]);
export const CHAMPION_PROFILE_ITEMS = Object.freeze([I('frame-primato', 'Primo in classifica', { animated: true }), I('title-primato', 'Primo in classifica')]);
export const REACTION_ITEMS = Object.freeze([I('react-stretta', 'Stretta di mano'), I('react-idea', 'Buona idea'), I('react-campanella', 'Campanella dell’Aula', { animated: true }), I('react-ovazione', 'Ovazione', { animated: true })]);
export const PROFILE_ITEMS = Object.freeze([...FREE_ITEMS, ...SEASON_ITEMS, ...CHEST_PROFILE_ITEMS, ...CHAMPION_PROFILE_ITEMS, ...REACTION_ITEMS]);
export const ITEM_BY_ID = Object.freeze(Object.fromEntries(PROFILE_ITEMS.map(item => [item.id, item])));
export const isFree = id => FREE_ITEMS.some(item => item.id === id);
// An item of the wardrobe: avatar-outfit-rappresentanza ⇄ { field: 'outfit', id: 'rappresentanza' }
export const avatarItemId = (field, id) => `avatar-${field}-${id}`;
export const avatarItemOf = itemId => { const m = /^avatar-([a-z]+)-([a-z0-9-]+)$/.exec(String(itemId ?? '')); return m ? { field: m[1], id: m[2] } : null; };
export const DEFAULT_EQUIPPED = Object.freeze({ cornice: 'frame-semplice', sfondo: 'card-antracite', ambiente: 'room-studio', titolo: 'title-cittadino', distintivo: null, ingresso: null, vittoria: null });
// What is worn, made safe: every slot holds an item of that slot which is free or owned; anything else goes back to the free one.
export function cleanEquipped(value, owned = []) {
  const has = owned instanceof Set ? owned : new Set(owned);
  return Object.fromEntries(SLOT_IDS.map(slot => { const id = value?.[slot]; return [slot, typeof id === 'string' && slotOf(id) === slot && (isFree(id) || has.has(id)) ? id : DEFAULT_EQUIPPED[slot]]; }));
}

// ---------- the text of a profile ----------
export const NAME_MIN = 3, NAME_MAX = 24, BIO_MAX = 160, SHOWCASE_MAX = 4, NAME_DAYS = 7;
export const PRIVACY = Object.freeze({ privato: 'Solo io', amici: 'Amici', pubblico: 'Tutti' });
const INVISIBLE = /[\u0000-\u001f\u007f-\u009f\u00ad\u061c\u115f\u1160\u17b4\u17b5\u180b-\u180f\u200b-\u200f\u2028-\u202f\u205f-\u206f\u3164\ufe00-\ufe0f\ufeff\uffa0\ufff0-\ufffb]/gu;
export const cleanText = (value, max) => [...String(value ?? '').normalize('NFKC').replace(INVISIBLE, ' ').replace(/(\p{M}{2})\p{M}+/gu, '$1').replace(/\s+/g, ' ').trim()].slice(0, max).join('').trim();
// Two names that look the same are the same name: case, accents, spaces, points and the letters of other alphabets drawn like ours do not make a difference.
const TWINS = Object.freeze({ а: 'a', в: 'b', е: 'e', к: 'k', м: 'm', н: 'h', о: 'o', р: 'p', с: 'c', т: 't', у: 'y', х: 'x', і: 'i', ј: 'j', ѕ: 's', α: 'a', β: 'b', ε: 'e', ι: 'i', κ: 'k', ν: 'v', ο: 'o', ρ: 'p', τ: 't', υ: 'u', χ: 'x', ı: 'i', ø: 'o', ł: 'l', đ: 'd' });
export const nameKey = name => [...cleanText(name, 80).toLowerCase().normalize('NFD').replace(/\p{M}/gu, '')].map(c => TWINS[c] ?? c).join('').replace(/[^\p{L}\p{N}]/gu, '');
const RESERVED = /^(admin|amministra|moderat|staff|support|assistenza|politicando|sistema|system|ufficiale|official|partitoeliminato|giocatoreeliminato|anonim)/;
const CONTACT = /@|https?:|www\.|\.(com|it|net|org|eu|io|gg|me)\b|(?:\d[ .-]?){8,}/i;
// null when the name is good, else why it is not (said to the player as it is).
export function nameProblem(value, { username = '' } = {}) {
  const name = cleanText(value, 80), length = [...name].length;
  if (length < NAME_MIN) return `Il nome pubblico deve avere almeno ${NAME_MIN} caratteri.`;
  if (length > NAME_MAX) return `Il nome pubblico può avere al massimo ${NAME_MAX} caratteri.`;
  if (!/^[\p{L}\p{N}][\p{L}\p{M}\p{N} .'’_-]*$/u.test(name) || nameKey(name).length < NAME_MIN) return 'Usa lettere, numeri, spazi, punti, trattini e apostrofi.';
  if (CONTACT.test(name)) return 'Il nome pubblico non può contenere email, numeri di telefono o siti.';
  if (RESERVED.test(nameKey(name))) return 'Questo nome è riservato.';
  if (username && nameKey(name) === nameKey(username)) return 'Scegli un nome diverso da quello con cui accedi: così il tuo nome di accesso resta privato.';
  return null;
}
export const bioProblem = value => (CONTACT.test(cleanText(value, 400)) ? 'La presentazione non può contenere email, numeri di telefono o siti.' : null);
