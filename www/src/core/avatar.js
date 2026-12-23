// The avatar of the player's politician: a small structured object (`avatar`) kept in the canonical record of the character, next to (and never mixed with) `gender`.
// Here only the data: the options, the stable default, the check and the cleaning of a stored value. The drawing is in ui/avatar-svg.js.
// The order of the fields is the order of the signature of an avatar (data-avatar); the old seven come first and the new ones are added after them, so that an avatar saved before is still a prefix.
export const AVATAR_FIELDS = Object.freeze(['face', 'skin', 'hair', 'hairstyle', 'beard', 'glasses', 'jacket', 'eyes', 'expression', 'moustache']);
// The order in which the editor shows them.
export const AVATAR_GROUPS = Object.freeze(['face', 'expression', 'skin', 'eyes', 'hair', 'hairstyle', 'beard', 'moustache', 'glasses', 'jacket']);
const option = (id, label, extra = {}) => Object.freeze({ id, label, ...extra });
export const AVATAR_OPTIONS = Object.freeze({
  face: Object.freeze([option('maschile', 'Maschile'), option('femminile', 'Femminile')]),
  skin: Object.freeze([option('porcellana', 'Pelle porcellana', { color: '#f6d9c1' }), option('chiara', 'Pelle chiara', { color: '#ebbf98' }), option('oliva', 'Pelle oliva', { color: '#cf9c6c' }), option('bruna', 'Pelle bruna', { color: '#a26b43' }), option('scura', 'Pelle scura', { color: '#6d4429' })]),
  hair: Object.freeze([option('nero', 'Capelli neri', { color: '#17110f' }), option('castano', 'Capelli castani', { color: '#5a3a24' }), option('biondo', 'Capelli biondi', { color: '#d9ac5c' }), option('rosso', 'Capelli rossi', { color: '#a4421f' }), option('grigio', 'Capelli grigi', { color: '#aeb0b4' })]),
  hairstyle: Object.freeze([option('corto', 'Corto'), option('riga', 'Con la riga'), option('riccio', 'Riccio'), option('caschetto', 'Caschetto'), option('lungo', 'Lungo'), option('raccolto', 'Raccolto'), option('stempiato', 'Stempiato'),
    option('rasato', 'Rasato'), option('afro', 'Afro'), option('codino', 'Codino'), option('frangia', 'Con la frangia'), option('ondulato', 'Ondulato'),
    // added later (the old ids never change): fades, quiffs, a mohawk, locks and braids
    option('sfumato', 'Sfumato'), option('undercut', 'Undercut'), option('ciuffo', 'Ciuffo laterale'), option('indietro', 'All’indietro'), option('cresta', 'Cresta'), option('dreadlocks', 'Dreadlocks'), option('treccine', 'Treccine')]),
  beard: Object.freeze([option('nessuna', 'Senza barba'), option('corta', 'Corta'), option('completa', 'Completa'), option('tregiorni', 'Di tre giorni'), option('pizzetto', 'Pizzetto'), option('lunga', 'Lunga'), option('basette', 'Basette'), option('collare', 'Collare')]),
  glasses: Object.freeze([option('nessuno', 'Senza occhiali'), option('tondi', 'Tondi'), option('rettangolari', 'Rettangolari')]),
  jacket: Object.freeze([option('blu', 'Giacca blu notte', { color: '#1d2f55' }), option('bordeaux', 'Giacca bordeaux', { color: '#5e1f2b' }), option('verde', 'Giacca verde bosco', { color: '#1d4a37' }), option('antracite', 'Giacca antracite', { color: '#33363d' }),
    option('nera', 'Giacca nera', { color: '#15171c' }), option('cammello', 'Giacca cammello', { color: '#8a6a43' }), option('prugna', 'Giacca prugna', { color: '#4a2a4a' }), option('petrolio', 'Giacca petrolio', { color: '#1f5b66' })]),
  eyes: Object.freeze([option('marroni', 'Occhi marroni', { color: '#4a2f1d' }), option('nocciola', 'Occhi nocciola', { color: '#9a6b2c' }), option('verdi', 'Occhi verdi', { color: '#3f8a58' }), option('azzurri', 'Occhi azzurri', { color: '#4f8fd4' }), option('grigi', 'Occhi grigi', { color: '#8a949e' })]),
  expression: Object.freeze([option('serena', 'Serena'), option('sorridente', 'Sorridente'), option('determinata', 'Determinata')]),
  moustache: Object.freeze([option('nessuno', 'Senza baffi'), option('sottili', 'Baffi sottili'), option('classici', 'Baffi classici'), option('folti', 'Baffi folti'), option('manubrio', 'Baffi a manubrio'), option('matita', 'Baffi a matita'), option('spazzola', 'Baffi a spazzola'), option('ferro', 'Baffi a ferro di cavallo'), option('chevron', 'Baffi chevron')])
});
export const AVATAR_LABELS = Object.freeze({ face: 'Volto', skin: 'Carnagione', hair: 'Capelli', hairstyle: 'Acconciatura', beard: 'Barba', glasses: 'Occhiali', jacket: 'Giacca', eyes: 'Colore degli occhi', expression: 'Espressione', moustache: 'Baffi' });
// The proportions of the face (sliders in the editor): six small integers, each from -3 to 3 (0 = the drawing as it always was). An avatar saved before them has none and is drawn exactly as before; one with
// all zeros is saved without them. The limits keep every feature inside the face, whatever the combination.
export const SHAPE_FIELDS = Object.freeze(['w', 'j', 'd', 's', 'b', 'm']);
export const SHAPE_LABELS = Object.freeze({ w: 'Larghezza del volto', j: 'Lunghezza del mento', d: 'Distanza degli occhi', s: 'Grandezza degli occhi', b: 'Altezza delle sopracciglia', m: 'Larghezza della bocca' });
export const SHAPE_LIMIT = 3;
export const normalizeShape = value => {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const out = Object.fromEntries(SHAPE_FIELDS.map(field => [field, Math.max(-SHAPE_LIMIT, Math.min(SHAPE_LIMIT, Math.round(Number(value[field]) || 0)))]));
  return SHAPE_FIELDS.some(field => out[field] !== 0) ? out : null;
};
const IDS = Object.fromEntries(AVATAR_FIELDS.map(field => [field, new Set(AVATAR_OPTIONS[field].map(item => item.id))]));

// ---------- purchasable cosmetics (NEW items only: every option above stays free) ----------
// Two optional traits, kept like `shape`: an avatar made before them has none and is drawn exactly as always (they are not in AVATAR_FIELDS, so no old avatar becomes invalid). `nessuno` is the free default.
// The entitlement that unlocks each trait is the one of src/data/billing-catalog.js; whether it is owned is asked through the gate set by the app (setPremiumGate): until it is set (tests, older code) everything is shown.
// Seven optional traits: the first three belong to the Presidential Wardrobe, the others to the Political Accessories. Each one has FREE options (usable by everybody: `free: true`, and `nessuno`) and paid ones.
export const PREMIUM_FIELDS = Object.freeze(['outfit', 'trousers', 'shoes', 'accessory', 'wrist', 'earring', 'piercing', 'headwear']);
export const PREMIUM_ENTITLEMENT = Object.freeze({ outfit: 'wardrobe_presidential', trousers: 'wardrobe_presidential', shoes: 'wardrobe_presidential', accessory: 'accessories', wrist: 'accessories', earring: 'accessories', piercing: 'accessories', headwear: 'accessories' });
export const PREMIUM_LABELS = Object.freeze({ outfit: 'Abiti e giacche', trousers: 'Pantaloni', shoes: 'Scarpe', accessory: 'Accessori istituzionali', wrist: 'Accessori da polso', earring: 'Orecchini', piercing: 'Piercing', headwear: 'Copricapi e corone' });
// which product sells a group of traits (shop titles)
// the names of the two packs (shop titles, and the pack an item belongs to)
export const PREMIUM_PACK_TITLES = Object.freeze({ wardrobe_presidential: 'Guardaroba Presidenziale', accessories: 'Accessori Politici' });
export const PREMIUM_PACKS = Object.freeze({ wardrobe_presidential: ['outfit', 'trousers', 'shoes'], accessories: ['accessory', 'wrist', 'earring', 'piercing', 'headwear'] });
// The items of the season «La vita delle Istituzioni» (data/pass-season.js) carry `pass`: they are drawn by ui/season-art.js, given one by one and never sold.
const SEASON_1 = 's1-istituzioni', season = (id, label, color) => option(id, label, { pass: SEASON_1, ...(color ? { color } : {}) });
export const PREMIUM_OPTIONS = Object.freeze({
  outfit: Object.freeze([option('nessuno', 'Giacca standard'), option('doppiopetto', 'Doppiopetto istituzionale', { color: '#1b2a4a' }), option('gessato', 'Completo gessato', { color: '#2b3140' }), option('presidenziale', 'Abito presidenziale', { color: '#10303f' }), option('cerimonia', 'Tight di cerimonia', { color: '#25262c' }), option('fascia', 'Giacca con fascia tricolore', { color: '#20344f' }), option('smoking', 'Smoking con revers in raso', { color: '#16171c' }), option('diplomatico', 'Completo diplomatico', { color: '#3a3f4a' }), option('chiaro', 'Abito istituzionale chiaro', { color: '#d8ccb4' }), option('giacca-presidenziale', 'Giacca presidenziale con spalline', { color: '#142a4a' }), option('sartoriale', 'Giacca sartoriale bordeaux', { color: '#5e1f2b' }), option('alta-uniforme', 'Alta uniforme militare', { color: '#2e3b2c' }), option('manto-sovrano', 'Manto sovrano con ermellino', { color: '#6b1426' }), option('abito-di-corte', 'Abito di corte da sovrana', { color: '#e8dcc2' }),
    season('rappresentanza', 'Completo Rappresentanza', '#22352c'), season('cerimoniale', 'Marsina cerimoniale', '#1a1d28'), season('alta-corte', 'Toga dell’Alta Corte', '#1c1b20'), season('cerimoniale-notte', 'Marsina cerimoniale di notte', '#101a33'), season('abito-rappresentanza', 'Abito di rappresentanza in velluto', '#4b1c28'), season('legislatura', 'Look Legislatura', '#2a2926'), season('legislatura-oro', 'Look Legislatura oro', '#8a6f3c'), season('gran-gala', 'Gran Gala del Palazzo', '#17213f')]),
  accessory: Object.freeze([option('nessuno', 'Nessun accessorio'), option('spilla-semplice', 'Spilla semplice', { free: true }), option('cravatta-grigia', 'Cravatta grigia', { free: true }), option('spilla-tricolore', 'Spilla tricolore'), option('spilla-stella', 'Spilla con stella'), option('medaglia-merito', 'Medaglia al merito'), option('cravatta-regimental', 'Cravatta regimental'), option('cravatta-oro', 'Cravatta in seta oro'), option('pochette', 'Pochette da taschino'), option('spilla-europea', 'Spilla europea'), option('distintivo-camera', 'Distintivo istituzionale'), option('ordine-cavaliere', 'Ordine al merito con nastro'), option('cravatta-bordeaux', 'Cravatta bordeaux'), option('cravatta-pois', 'Cravatta blu a pois'), option('pochette-tricolore', 'Pochette tricolore'),
    season('fascia-rappresentanza', 'Fascia di rappresentanza'), season('collare-onore', 'Collare d’onore')]),
  trousers: Object.freeze([option('nessuno', 'Come la giacca'), option('classici-grigi', 'Classici grigi', { free: true, color: '#5b606b' }), option('classici-neri', 'Classici neri', { free: true, color: '#1b1c21' }), option('blu-notte', 'Blu notte', { free: true, color: '#1a2a4a' }), option('beige', 'Beige', { free: true, color: '#b9a888' }),
    option('gessato', 'Gessati antracite', { color: '#2b3140' }), option('galles', 'Principe di Galles', { color: '#6a6f78' }), option('cerimonia', 'Rigati da cerimonia', { color: '#6b6e75' }), option('smoking', 'Smoking con banda in raso', { color: '#16171c' }), option('lino', 'Lino chiaro', { color: '#d6cdb4' }), option('sartoriali', 'Sartoriali bordeaux', { color: '#4a1f2a' }),
    season('rappresentanza', 'Rappresentanza con filetto', '#1a2822'), season('cerimoniale', 'Cerimoniali con banda dorata', '#14161f'), season('alta-corte', 'Alta Corte', '#1c1b20'), season('abito-rappresentanza', 'Da sera in velluto', '#2c1119'), season('legislatura', 'Legislatura con banda tricolore', '#201f1c'), season('gran-gala', 'Gran Gala avorio con doppia banda', '#ddd3bd')]),
  shoes: Object.freeze([option('nessuno', 'Scarpe scure'), option('classiche-nere', 'Classiche nere', { free: true, color: '#15110f' }), option('marroni', 'Marroni', { free: true, color: '#5a3a24' }), option('mocassini', 'Mocassini neri', { free: true, color: '#1c1714' }),
    option('oxford-lucide', 'Oxford lucide', { color: '#0d0b0a' }), option('stringate-bordeaux', 'Stringate bordeaux', { color: '#5e1f2b' }), option('derby-cuoio', 'Derby in cuoio', { color: '#8a5a32' }), option('vernice', 'Vernice da cerimonia', { color: '#08080a' }), option('bicolore', 'Bicolore', { color: '#d9cfb8' }), option('camoscio', 'Camoscio blu', { color: '#2e4a78' }),
    season('rappresentanza', 'Rappresentanza', '#17211c'), season('cerimoniale', 'Cerimoniali con fibbia', '#0a0a0d'), season('legislatura', 'Legislatura', '#1c1a17'), season('gran-gala', 'Gran Gala con profilo d’oro', '#0b0b10')]),
  wrist: Object.freeze([option('nessuno', 'Nessun accessorio'), option('orologio-classico', 'Orologio classico', { free: true }), option('filo-nero', 'Braccialetto di filo', { free: true }), option('orologio-oro', 'Orologio in oro'), option('cronografo', 'Cronografo'), option('bracciale-argento', 'Bracciale in argento'), option('bracciale-tricolore', 'Bracciale tricolore'),
    season('gemelli-rappresentanza', 'Gemelli di rappresentanza'), season('cronografo-aula', 'Cronografo dell’Aula')]),
  earring: Object.freeze([option('nessuno', 'Nessun orecchino'), option('borchia-oro', 'Borchia dorata', { free: true }), option('cerchio-piccolo', 'Cerchio piccolo', { free: true }), option('perla', 'Perla'), option('goccia', 'Pendente a goccia'), option('cerchio-grande', 'Cerchio in oro'), option('croce-argento', 'Croce in argento')]),
  piercing: Object.freeze([option('nessuno', 'Nessun piercing'), option('naso-brillante', 'Brillantino al naso', { free: true }), option('helix', 'Anello all’orecchio', { free: true }), option('setto', 'Anello al setto'), option('sopracciglio', 'Barretta al sopracciglio'), option('labbro', 'Anello al labbro'), option('naso-anello', 'Anello alla narice')]),
  // the headwear (added after the other traits: an avatar saved before has none and is drawn as always). Shown on the head in every drawing; the scenes and the ceremonies put a crown, a cap or a
  // ceremonial hat on the people who hold that role (ui/country-scene-view.js), never changing the avatar the player saved.
  headwear: Object.freeze([option('nessuno', 'Nessun copricapo'), option('coppola', 'Coppola', { free: true }), option('berretto-lana', 'Berretto di lana', { free: true }), option('borsalino', 'Borsalino'), option('cilindro', 'Cilindro da cerimonia'), option('cappellino', 'Cappellino da cerimonia'), option('berretto-ufficiale', 'Berretto da ufficiale'), option('basco', 'Basco militare'), option('feluca', 'Feluca da cerimonia'), option('diadema', 'Diadema'), option('corona', 'Corona reale'),
    season('tocco-onore', 'Tocco d’onore'), season('basco-istituzionale', 'Basco istituzionale')])
});
// What an outfit leaves room for: a tie needs a shirt with an open collar, a pocket square needs a breast pocket. The choice is kept (it shows again with another outfit) and the editor says why it is not seen now.
const NO_ROOM = Object.freeze({ 'alta-uniforme': /^cravatta-/, 'manto-sovrano': /^(cravatta|pochette)/, 'abito-di-corte': /^(cravatta|pochette)/, 'alta-corte': /^(cravatta|pochette|collare)/, legislatura: /^(collare|fascia)/, 'legislatura-oro': /^(collare|fascia)/, 'gran-gala': /^(cravatta|pochette|collare|fascia)/ });
export const accessoryShows = (outfit, accessory) => !NO_ROOM[outfit]?.test(accessory ?? '');
const PREMIUM_IDS = Object.fromEntries(PREMIUM_FIELDS.map(field => [field, new Set(PREMIUM_OPTIONS[field].map(item => item.id))]));
let premiumGate = () => true;
export const setPremiumGate = fn => { premiumGate = typeof fn === 'function' ? fn : () => true; };
export const premiumAllowed = field => PREMIUM_ENTITLEMENT[field] ? Boolean(premiumGate(PREMIUM_ENTITLEMENT[field])) : true;
// The free options of a trait (and `nessuno`) are always usable; the others need the entitlement of the pack.
// An item of the Politicando Pass (`pass: 'season id'`): never sold in the shop, never opened by a pack; it takes its own permanent grant, kept by the server with the account (setGrantGate, asked item by item).
// `seasonShown`: whether the season exists for this account: without it the editor lists only the pieces already owned.
let grantGate = () => false, seasonGate = () => false;
export const setGrantGate = (fn, shown = null) => { grantGate = typeof fn === 'function' ? fn : () => false; seasonGate = typeof shown === 'function' ? shown : () => false; };
export const seasonShown = () => Boolean(seasonGate());
export const itemOf = (field, id) => PREMIUM_OPTIONS[field]?.find(item => item.id === id) ?? null;
export const isPassItem = (field, id) => Boolean(itemOf(field, id)?.pass);
export const isFreeItem = (field, id) => id === 'nessuno' || Boolean(PREMIUM_OPTIONS[field]?.find(item => item.id === id)?.free);
export const premiumItemAllowed = (field, id) => (isPassItem(field, id) ? Boolean(grantGate(field, id)) : isFreeItem(field, id) || premiumAllowed(field));
// The paid options of a trait (what the shop sells).
export const paidItems = field => PREMIUM_OPTIONS[field].filter(item => !item.pass && !isFreeItem(field, item.id));

// What a new character starts with (the avatar is not derived from the gender: both are chosen on their own).
export const DEFAULT_AVATAR = Object.freeze({ face: 'maschile', skin: 'chiara', hair: 'castano', hairstyle: 'corto', beard: 'nessuna', glasses: 'nessuno', jacket: 'blu', eyes: 'marroni', expression: 'serena', moustache: 'nessuno' });

const hashText = value => [...String(value)].reduce((n, char) => (Math.imul(n, 31) + char.charCodeAt(0)) >>> 0, 2166136261) >>> 0;
// The look of a career that was made before avatars: always the same for the same character (from its id), without beard, moustache or glasses.
// The people the engine makes come in rows («persona-<career>-0», «-1», …; the candidates of a campaign too): their ids differ in the last digit only and the plain hash gave twelve neighbours the same face, so for them its bits are mixed.
// Every other character (the player and the politicians of the database included) keeps the look it always had.
const mixed = h => { h = Math.imul(h ^ (h >>> 16), 0x85ebca6b); h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35); return (h ^ (h >>> 16)) >>> 0; };
export function defaultAvatarFor(seed) {
  const plain = hashText(seed ?? 'giocatore'), h = /^(?:persona|figura|candidatura-simulata)-/.test(String(seed)) ? mixed(plain) : plain;
  const pick = (field, shift) => AVATAR_OPTIONS[field][((h >>> shift) + (h >>> (shift + 7))) % AVATAR_OPTIONS[field].length].id;
  return { ...DEFAULT_AVATAR, face: pick('face', 1), skin: pick('skin', 3), hair: pick('hair', 5), hairstyle: pick('hairstyle', 9), jacket: pick('jacket', 13) };
}

export const isValidAvatar = value => Boolean(value) && typeof value === 'object' && !Array.isArray(value) && AVATAR_FIELDS.every(field => IDS[field].has(value[field]));
// A stored value made safe: every field is one of the known options (the others fall back to the default), nothing else is kept.
export const normalizeAvatar = (value, fallback = DEFAULT_AVATAR) => {
  const base = Object.fromEntries(AVATAR_FIELDS.map(field => [field, value && IDS[field].has(value[field]) ? value[field] : fallback[field]]));
  const shape = normalizeShape(value?.shape);
  const premium = Object.fromEntries(PREMIUM_FIELDS.filter(field => value && PREMIUM_IDS[field].has(value[field]) && value[field] !== 'nessuno').map(field => [field, value[field]]));
  const full = { ...base, ...premium };
  return shape ? { ...full, shape } : full;
};
// The avatar to show for a politician record: its own (an avatar saved before the new traits keeps what it had; a trait that no longer exists, such as the old neutral face, and a missing one
// take the stable default of the character), or the stable default of a career made before avatars.
// A random look: EVERY visible trait is drawn again with the generator given (Math.random in the wizard and the editor, a seeded one in the tests): face (masculine or feminine), skin, eyes, expression, hair
// colour and style, beard, moustache, glasses, jacket, the six proportions of the face and the optional traits (outfit, trousers, shoes, sash-like accessory, wrist, earring, piercing). Nothing of the
// old look is kept (`keepShape` is still accepted for a caller that wants the proportions left alone, but no screen asks for it). The optional traits are drawn ONLY among the options usable now: the free
// ones and, for a pack the player owns, its paid ones (`premiumItemAllowed`, through the gate the app sets): a paid item that is not owned is never given. Beard and moustache are drawn for the masculine face
// only (a choice of this generator, not a rule of the drawings), glasses one time in four.
// `gender` (the one chosen in the wizard: 'uomo' / 'donna', also 'maschile' / 'femminile'): the face follows it, the other traits stay random; with another or no value the face is drawn too.
const FACE_OF_GENDER = Object.freeze({ uomo: 'maschile', maschile: 'maschile', donna: 'femminile', femminile: 'femminile' });
// how often each optional trait is drawn when it is available (earrings and piercings are drawn less often for a masculine face)
const ROLE_HEADWEAR = new Set(['corona', 'diadema', 'feluca', 'berretto-ufficiale', 'basco', 'tocco-onore', 'basco-istituzionale']);
const PREMIUM_ODDS = Object.freeze({ outfit: [0.7, 0.7], trousers: [0.8, 0.8], shoes: [0.8, 0.8], accessory: [0.5, 0.5], wrist: [0.35, 0.35], earring: [0.12, 0.4], piercing: [0.06, 0.2], headwear: [0.05, 0.05] });
export function randomAvatar(rand = Math.random, { keepShape = null, gender = null } = {}) {
  const pick = field => AVATAR_OPTIONS[field][Math.min(AVATAR_OPTIONS[field].length - 1, Math.floor(rand() * AVATAR_OPTIONS[field].length))].id;
  const drawn = pick('face');
  const face = FACE_OF_GENDER[String(gender ?? '').toLowerCase()] ?? drawn;
  const masculine = face === 'maschile';
  const beard = masculine && rand() < 0.4 ? pick('beard') : 'nessuna';
  const moustache = masculine && beard === 'nessuna' && rand() < 0.2 ? pick('moustache') : 'nessuno';
  const glasses = rand() < 0.25 ? AVATAR_OPTIONS.glasses[1 + Math.floor(rand() * (AVATAR_OPTIONS.glasses.length - 1))].id : 'nessuno';
  const hairstyle = pick('hairstyle');
  // a receding hairline is a masculine style: for a feminine face the next style of the list is taken (the variety stays)
  const hairs = AVATAR_OPTIONS.hairstyle, hairstyleId = face === 'femminile' && hairstyle === 'stempiato' ? hairs[(hairs.findIndex(item => item.id === hairstyle) + 1) % hairs.length].id : hairstyle;
  const out = { face, skin: pick('skin'), hair: pick('hair'), hairstyle: hairstyleId, beard, glasses, jacket: pick('jacket'), eyes: pick('eyes'), expression: pick('expression'), moustache };
  // the optional traits: drawn among what can be worn now (free options, plus the paid ones of an owned pack)
  for (const field of PREMIUM_FIELDS) {
    // (a random look may wear an everyday hat, never a crown, a diadem or a military cap: those belong to a role, a ceremony or the player's own choice)
    const usable = PREMIUM_OPTIONS[field].filter(item => item.id !== 'nessuno' && !ROLE_HEADWEAR.has(item.id) && premiumItemAllowed(field, item.id));
    const odds = PREMIUM_ODDS[field][masculine ? 0 : 1];
    if (usable.length && rand() < odds) out[field] = usable[Math.min(usable.length - 1, Math.floor(rand() * usable.length))].id;
  }
  // the proportions: each one drawn from -SHAPE_LIMIT to SHAPE_LIMIT (a mild draw: most are small), so a random look is a new face, not only new colours
  const shape = keepShape ?? Object.fromEntries(SHAPE_FIELDS.map(field => [field, Math.round((rand() + rand() + rand() - 1.5) * 2 * SHAPE_LIMIT / 1.5 * 0.9)]));
  return normalizeAvatar({ ...out, shape });
}
// The look of a person of a given gender: the face follows the gender, and what the drawings give only to a masculine face (a beard, a moustache, the receding hairline) is taken off a feminine one;
// everything else the player or the game chose (skin, hair and its colour, eyes, glasses, jacket, expression, proportions) stays as it is. With no gender known the avatar stays as it is: no feature is
// attributed to a person whose gender the data do not give.
export function avatarForGender(value, gender) {
  const face = FACE_OF_GENDER[String(gender ?? '').toLowerCase()] ?? null;
  const avatar = normalizeAvatar(value);
  if (!face) return avatar;
  const out = { ...avatar, face };
  if (face === 'femminile') {
    out.beard = 'nessuna'; out.moustache = 'nessuno';
    if (out.hairstyle === 'stempiato') { const hairs = AVATAR_OPTIONS.hairstyle; out.hairstyle = hairs[(hairs.findIndex(item => item.id === 'stempiato') + 1) % hairs.length].id; }
  }
  return out;
}
// The gender a record states (the player's choice in the wizard, the data of a simulated person): the explicit field only; a real politician whose verified data give no gender has none here.
export const statedGender = person => person?.legacyGender ? null : FACE_OF_GENDER[String(person?.gender ?? '').toLowerCase()] ?? null;
// The avatar of a politician record: its own, or the stable default of the character; the base follows the gender the record states.
export const avatarOf = player => player ? avatarForGender(player.avatar && typeof player.avatar === 'object' && !Array.isArray(player.avatar) ? normalizeAvatar(player.avatar, defaultAvatarFor(player.id)) : defaultAvatarFor(player.id), statedGender(player)) : { ...DEFAULT_AVATAR };
// A value given with a wrong trait is refused; a missing trait is not a problem (it is completed with the default one).
const shapeOk = value => value?.shape == null || (typeof value.shape === 'object' && !Array.isArray(value.shape) && Object.keys(value.shape).every(key => SHAPE_FIELDS.includes(key) && Number.isInteger(value.shape[key]) && Math.abs(value.shape[key]) <= SHAPE_LIMIT));
export const avatarProblems = value => value == null || (typeof value === 'object' && !Array.isArray(value) && AVATAR_FIELDS.every(field => !(field in value) || IDS[field].has(value[field])) && shapeOk(value)) ? [] : ['Scegli un aspetto valido per l’avatar.'];

// ---------- the gender of the characters of the scenes (written in the data) ----------
// The gender of the people of the scenes, written in the data (not left to chance and not drawn from a hash): every invented character (a guest, a host, a rival the game makes up, a scrutineer) has an explicit
// gender, and the avatar follows it. Three tables:
//   · FIRST_NAMES  – the first names the game uses, each with its gender;
//   · ROLE_GENDER  – the roles of the guests (the Italian label as shown), when the grammar of the role fixes the gender («Ministra», «Delegato», «Una maestra»); `x` = the role can be held by anyone;
//   · the real politicians of the database carry no gender (the field is empty in the verified data): for them the first name is the only evidence, and the character says so (`genderSource: 'nome'`).
// The player is never touched: the gender and the look chosen at the start stay as they are (they are saved in the career).
export const M = 'maschile', F = 'femminile';
const list = (gender, text) => Object.fromEntries(text.split(/\s+/).filter(Boolean).map(name => [name, gender]));
export const FIRST_NAMES = Object.freeze({
  ...list(M, `Marco Luca Andrea Paolo Giorgio Stefano Roberto Davide Matteo Fabio Claudio Enrico Sergio Alberto Franco Daniele Antonio Corrado Edoardo Elio Enzo Giacomo Ivan Massimo Mario Piero Renato Riccardo Salvatore Simone
    Tommaso Vittorio Ludovico Giuseppe Giovanni Francesco Carlo Pietro Alessandro Michele Nicola Gianluca Maurizio Fabrizio Flavio Raffaele Vincenzo Domenico Emilio Lorenzo Federico Filippo Gabriele Leonardo Mattia Samuele
    Cesare Ettore Fausto Guido Ignazio Lamberto Leone Livio Manuel Marcello Mauro Nunzio Orazio Osvaldo Pasquale Rocco Romano Rosario Saverio Silvano Tullio Umberto Valerio Walter Gianni Gino Bruno Aldo Dario Gianfranco Ugo`),
  ...list(F, `Elena Chiara Giulia Francesca Laura Marta Silvia Paola Anna Sara Federica Monica Cristina Valentina Irene Barbara Daniela Elisa Lucia Livia Matilde Noemi Rossella Valeria Ilaria Alessia Beatrice Bianca Carla Caterina
    Claudia Eleonora Emanuela Erica Giada Giorgia Ginevra Giovanna Giuliana Letizia Lidia Loredana Lorena Manuela Margherita Maria Martina Michela Nadia Nicoletta Patrizia Raffaella Roberta Rosa Simona Stefania Teresa Tiziana
    Vanessa Veronica Viola Alice Aurora Camilla Elly Emma Greta Ludovica Mara Marina Morena Paola Sabrina Serena Sofia Susanna Vittoria Wanda Debora Donatella Fiorella Gabriella Gianna Luisa Miriam Oriana Rita Tania`)
});
export const TITLES = Object.freeze({ 'Prof.': null, 'Dott.': M, 'Dott.ssa': F, 'Avv.': null, 'Ing.': null, 'Sig.': M, 'Sig.ra': F, 'On.': null, 'Sen.': null });
const stripTitle = name => String(name ?? '').trim().replace(/^(Prof\.|Dott\.ssa|Dott\.|Avv\.|Ing\.|Sig\.ra|Sig\.|On\.|Sen\.)\s+/, '');
// The gender of a person from the data: the explicit `gender` field first (when it is one of the two), then the title («Dott.ssa»), then the table of the first names. null when nothing says it.
export function genderOf(person) {
  const explicit = String(person?.gender ?? '').toLowerCase();
  if (['maschile', 'm', 'uomo', 'male'].includes(explicit)) return M;
  if (['femminile', 'f', 'donna', 'female'].includes(explicit)) return F;
  const name = String(person?.name ?? person?.fullName ?? person?.displayName ?? '').trim();
  const title = name.match(/^(Prof\.|Dott\.ssa|Dott\.|Avv\.|Ing\.|Sig\.ra|Sig\.|On\.|Sen\.)\s/)?.[1];
  if (title && TITLES[title]) return TITLES[title];
  return FIRST_NAMES[stripTitle(name).split(/\s+/)[0]] ?? null;
}
export const firstNameKnown = name => Boolean(FIRST_NAMES[stripTitle(name).split(/\s+/)[0]]);

// The roles of the guests whose grammar fixes the gender. The label is the Italian one as it is shown; everything not listed is `x` (anyone: «Presidente del comitato», «Portavoce», «Responsabile»…).
const roles = (gender, text) => Object.fromEntries(text.split('\n').map(line => line.trim()).filter(Boolean).map(line => [line, gender]));
export const ROLE_GENDER = Object.freeze({
  ...roles(F, `Dirigente scolastica
Delegata dei giovani
Direttrice del quotidiano
Ministra per i rapporti con il Parlamento
Ministra per gli Affari europei
Ministra per le Riforme
Una madre con due bambini piccoli
Un’operaia pendolare
Una maestra di scuola elementare
Una commerciante del quartiere
Una ragazza dei comitati per il clima
Una lavoratrice precaria
Dott.ssa Irene Bassi`),
  ...roles(M, `Medico di base del quartiere
Delegato del sindacato degli inquilini
Delegato sindacale
Direttore dei lavori
Delegato sindacale dei lavoratori
Direttore tecnico dell’impresa
Ragioniere dell’ente appaltante
Comandante della polizia locale
Ingegnere collaudatore
Capocantiere
Funzionario della soprintendenza
Segretario di sezione
Tesoriere della sezione
Militante storico
Direttore generale di un’azienda sanitaria
Geologo del dipartimento di protezione civile
Commercialista esperto in partite IVA
Caporedattore economia
Caporedattore della cronaca locale
Caposervizio politica
Ministro dell’Economia
Ministro del Lavoro
Ministro dell’Interno
Ministro degli Esteri
Ministro delle Infrastrutture
Sottosegretario alla Presidenza
Un pensionato in lista d’attesa
Uno studente delle superiori
Un padre di due alunni
Un anziano con lo sfratto in corso
Un residente di via Mazzini
Un contadino della zona
Un artigiano con la bottega in difficoltà`)
});
// The gender a role asks for: 'maschile' | 'femminile' | null (anyone). A role the table does not know is anyone's.
const EXTRA_ROLE_GENDER = new Map();
export const registerRoleGenders = map => { for (const [label, gender] of Object.entries(map)) EXTRA_ROLE_GENDER.set(label, gender); };
export const roleGender = label => { const text = String(label ?? '').trim(); return ROLE_GENDER[text] ?? EXTRA_ROLE_GENDER.get(text) ?? (/^(Il|Lo|Uno)\s|^Un\s/.test(text) ? M : /^(La|Una)\s|^Un’/.test(text) ? F : null); };

// Names to fall back on when the pool of a scene has no one of the gender the role asks for: complete names, each with its gender.
export const EXTRA_NAMES = Object.freeze({
  [M]: Object.freeze(['Gianni Moretti', 'Roberto Salvi', 'Carlo Benedetti', 'Nicola Ferri', 'Fabrizio Ruggeri', 'Lorenzo Gallo', 'Emilio Sartori', 'Davide Monti']),
  [F]: Object.freeze(['Paola Ricci', 'Monica Galli', 'Alessia Conte', 'Beatrice Fabbri', 'Roberta Mazza', 'Elena Sorrentino', 'Teresa Lombardo', 'Simona Costa'])
});

// The face of a person who is not the player, the same everywhere the person is shown (a debate, the campaign, the candidatures): from the id, with the gender the data state.
const textHash = text => { let h = 2166136261 >>> 0; for (let i = 0; i < String(text).length; i++) { h ^= String(text).charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h; };
export function characterAvatar(character) {
  // the face follows the gender written in the data (explicit, or from the first name when the person is a real politician whose gender the verified data does not give); an avatar given with the
  // character keeps every choice but takes the base of that gender (core/avatar.js avatarForGender)
  const gender = genderOf(character);
  if (character.avatar) return avatarForGender(character.avatar, gender);
  const base = { ...defaultAvatarFor(character.id), ...(gender ? { face: gender } : {}) };
  const h = textHash(`${character.id}|aspetto`);
  const out = { ...base, beard: base.face === 'maschile' && h % 5 === 0 ? 'corta' : base.beard, glasses: h % 4 === 0 ? 'tondi' : h % 7 === 0 ? 'rettangolari' : base.glasses, expression: character.role === 'rivale' && h % 3 === 0 ? 'determinata' : base.expression };
  // name, title and face are read together at a glance: the cuts that say the opposite of the name are changed for near ones (only for people made up by the game, never for an avatar that was chosen)
  if (gender) { const near = gender === F ? { rasato: 'caschetto', corto: 'ondulato', stempiato: 'lungo', undercut: 'frangia' } : { raccolto: 'indietro', caschetto: 'riga', lungo: 'ciuffo', frangia: 'corto', treccine: 'sfumato' }; out.hairstyle = near[out.hairstyle] ?? out.hairstyle; }
  if (character.role === 'conduttore') out.jacket = 'antracite';
  return normalizeAvatar(out);
}
