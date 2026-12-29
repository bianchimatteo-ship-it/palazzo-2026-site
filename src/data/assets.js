// THE REGISTRY of the pictures made with Blender (art/blender/, exported by scripts/build-asset.py into src/art/): one stable id for each, its file, its size, and what is drawn when the file does not arrive. The game needs only the files:
// nothing here knows Blender. Sources, commands, weights and the pages that use each one: docs/catalogo-asset.md, written and checked by scripts/check-assets.mjs. No imports.
const A = (file, w, h, fallback, text) => Object.freeze({ file, w, h, fallback, text });
export const ASSETS = Object.freeze({
  // the four resources, small (beside a number or a word) and large (a prize, the wheel): the same object everywhere
  'risorsa-fondi': A('icona-fondi', 72, 72, 'money', 'Fondi personali'), 'risorsa-capitale': A('icona-capitale', 72, 72, 'scales', 'Capitale politico'),
  'risorsa-preparazione': A('icona-preparazione', 72, 72, 'megaphone', 'Preparazione elettorale'), 'risorsa-tesoreria': A('icona-tesoreria', 72, 72, 'ministry', 'Tesoreria del partito'),
  // the funds packs of the shop: one coin is 1.000 € (art/blender/fondi.py), one size of coin in all four
  ...Object.fromEntries([6000, 15000, 40000, 100000].map(amount => [`fondi-${amount}`, A(`fondi-${amount}`, 420, 265, 'money', 'Fondi personali')])),
  'premio-fondi': A('premio-fondi', 260, 166, 'money', 'Fondi personali'), 'premio-capitale': A('premio-capitale', 260, 194, 'scales', 'Capitale politico'), 'premio-preparazione': A('premio-preparazione', 260, 248, 'megaphone', 'Preparazione elettorale'), 'premio-tesoreria': A('premio-tesoreria', 241, 260, 'ministry', 'Tesoreria del partito'),
  'gettone-ruota': A('gettone-ruota', 240, 240, 'star', 'Gettone della ruota'), 'ruota-cornice': A('ruota-cornice', 760, 760, null, 'Cornice della ruota Premium'), 'ruota-cornice-argento': A('ruota-cornice-argento', 760, 760, null, 'Cornice della ruota gratuita'),
  // the three chests: closed and open for the lists, and the strip with the seven moments of the opening (ui/chest-scene.js)
  ...Object.fromEntries([['argento', 'Cassa Argento'], ['tricolore', 'Cassa Tricolore'], ['presidenziale', 'Cassa Presidenziale']].flatMap(([id, name]) => [[`cassa-${id}`, A(`cassa-${id}`, 480, 400, 'drawn', name)], [`cassa-${id}-aperta`, A(`cassa-${id}-aperta`, 480, 400, 'drawn', `${name} aperta`)], [`cassa-${id}-apre`, A(`cassa-${id}-apre`, 3360, 400, 'drawn', `${name}: i sette momenti dell’apertura`)]])),
  // the two special modes in the shop
  'modo-monarchia': A('modo-monarchia', 960, 531, 'drawn', 'La sala del trono di un regno, di giorno'), 'modo-insieme': A('modo-insieme', 960, 531, 'drawn', 'La corona e la barriera sullo stesso palco, con il tricolore'), 'modo-crisi': A('modo-crisi', 960, 531, 'drawn', 'Il palazzo nella notte in cui le istituzioni vacillano'),
  // backgrounds, rooms, entrances and victories of the profile (ids of data/cosmetics.js); the last four are layers moved by the game
  'card-palazzo': A('card-palazzo', 960, 360, 'drawn', 'Palazzo'), 'card-servizio-pubblico': A('card-servizio-pubblico', 960, 360, 'drawn', 'Servizio Pubblico'), 'card-sala-istituzioni': A('card-sala-istituzioni', 960, 360, 'drawn', 'Sala delle Istituzioni'), 'card-quirinale': A('card-quirinale', 960, 360, 'drawn', 'Colle al crepuscolo'), 'card-tricolore': A('card-tricolore', 960, 360, 'drawn', 'Drappo tricolore'),
  'card-marmo': A('card-marmo', 960, 360, 'drawn', 'Marmo'), 'card-notte-repubblica': A('card-notte-repubblica', 960, 360, 'drawn', 'Notte della Repubblica'),
  'room-studio': A('room-studio', 800, 680, 'drawn', 'Studio'), 'room-sala-consiglio': A('room-sala-consiglio', 800, 680, 'drawn', 'Sala del Consiglio'), 'room-sala-istituzioni': A('room-sala-istituzioni', 800, 680, 'drawn', 'Sala delle Istituzioni'),
  'room-cortile-onore': A('room-cortile-onore', 800, 680, 'drawn', 'Cortile d’onore'), 'intro-picchetto': A('intro-picchetto', 960, 540, 'drawn', 'Picchetto d’onore: il portone'), 'picchetto-guardia': A('picchetto-guardia', 280, 640, 'drawn', 'Picchetto d’onore: una guardia'),
  'intro-aula': A('intro-aula', 960, 540, 'drawn', 'Ingresso in Aula'), 'intro-aula-anta': A('intro-aula-anta', 196, 600, 'drawn', 'Ingresso in Aula: un’anta della porta'), 'intro-argento-anta': A('intro-argento-anta', 200, 480, 'drawn', 'Portone d’argento: un’anta'),
  'win-legislatura-cupola': A('win-legislatura-cupola', 420, 420, 'drawn', 'Festa della Legislatura: la cupola'), 'win-argento-alloro': A('win-argento-alloro', 420, 420, 'drawn', 'Alloro d’argento'),
  // the places of the scenes of Società e istituzioni
  'ambiente-commissione': A('ambiente-commissione', 960, 540, 'drawn', 'Aula di una commissione'), 'ambiente-piazza': A('ambiente-piazza', 960, 540, 'drawn', 'Piazza davanti al palazzo'), 'ambiente-palazzo': A('ambiente-palazzo', 960, 540, 'drawn', 'Salone di un palazzo delle istituzioni'), 'ambiente-trattativa': A('ambiente-trattativa', 960, 540, 'drawn', 'Stanza di una trattativa riservata'),
  // the eight reactions of the Multiplayer (ids of ui/prize-art.js REACTION_IDS)
  ...Object.fromEntries([['applauso', 'Applauso'], ['sorpreso', 'Sorpreso'], ['daccordo', 'D’accordo'], ['calma', 'Calma'], ['react-stretta', 'Stretta di mano'], ['react-idea', 'Idea'], ['react-campanella', 'Campanella'], ['react-ovazione', 'Ovazione']].map(([id, name]) => [`reazione-${id}`, A(`reazione-${id}`, 160, 160, 'drawn', name)])),
  // the party made by the player: light and shadow of the nine shapes of the logo (over the colour chosen) and the stage of the first assembly, in white
  ...Object.fromEntries(['cerchio', 'scudo', 'quadrato', 'esagono', 'goccia', 'rombo', 'ottagono', 'arco', 'pentagono'].map(id => [`rilievo-${id}`, A(`rilievo-${id}`, 180, 180, 'drawn', `Rilievo del logo: ${id}`)])),
  'partito-palco': A('partito-palco', 1120, 560, 'drawn', 'Il palco della prima assemblea'),
  // the marks of the two social networks, at the size of the page head
  'social-politigram': A('social-politigram', 192, 192, 'drawn', 'Marchio di Politigram'), 'social-facepolis': A('social-facepolis', 192, 192, 'drawn', 'Marchio di Facepolis'),
  // the first seconds of the game (index.html): the hall behind the logo and what each of its four lamps adds to it (src/boot-guard.js). The start never waits for them
  'apertura-primo': A('apertura-primo', 240, 960, 'drawn', 'Schermata iniziale: la colonna in primo piano'),
  'apertura': A('apertura', 1080, 1080, null, 'Schermata iniziale: la sala dietro al logo, a luci spente'), ...Object.fromEntries(['verde', 'bianca', 'rossa', 'oro'].map(id => [`apertura-${id}`, A(`apertura-${id}`, 540, 540, null, `Schermata iniziale: la luce ${id}`)])), 'apertura-logo': A('apertura-logo', 580, 578, null, 'Schermata iniziale: la luce delle quattro lampade sul logo')
});
// the versions of the files change with the stamp of the build
const STAMP = new URL(import.meta.url).search;   // «?v=…»: this module is asked with the stamp of the build, and the pictures follow it
export const assetUrl = id => new URL(`../art/${ASSETS[id]?.file ?? id}.webp${STAMP}`, import.meta.url).href;

// A resource of the game → its small picture. `res:funds` can be asked to glyph() (ui/visuals.js) like any other icon.
export const RESOURCE_ASSET = Object.freeze({ funds: 'risorsa-fondi', capital: 'risorsa-capitale', prep: 'risorsa-preparazione', treasury: 'risorsa-tesoreria' });
// Which resource a written label or a price is about, so that the same words always carry the same picture. Italian, as the pages are written (the translator works later, on the text alone).
const WORDS = [['capital', /capitale politico|cap\. politico|\bcap\.|peso politico speso/i], ['treasury', /tesoreria|cassa del partito|dal partito|cassa di partito/i], ['prep', /preparazione( elettorale| al voto| accumulata|$)/i], ['funds', /fondi personali|tuoi fondi|^fondi$|saldo in cassa|€/i]];
export const resourceOfText = text => { const words = String(text ?? '').trim(); return WORDS.find(([, rule]) => rule.test(words))?.[0] ?? null; };

// One of these pictures inside a drawing (an <image> of the SVG). `drawn` in the registry means that a drawing takes its place when the file does not arrive, and only then (ui/visuals.js): while it is on its way one sees a plain ground (photoOver) or
// nothing (photoOr), never the drawing, which would look like an old version of the page that is replaced a moment later.
export const photo = (id, x, y, w, h, extra = '') => `<image data-asset="${id}" href="${assetUrl(id)}" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="xMidYMid slice"${extra}/>`;
// a layer with a transparent ground: the drawing it stands for is there, hidden, and comes back if the file does not arrive
export const photoOr = (id, x, y, w, h, drawn, extra = '') => `<g data-photo="or">${photo(id, x, y, w, h, extra)}<g class="ph-or" display="none">${drawn}</g></g>`;
// a picture that fills its box: the ground of the game while it arrives, the drawing only if it does not
export const photoOver = (id, x, y, w, h, drawn, extra = '') => `<g data-photo="or"><path class="ph-wait" d="M${x} ${y}h${w}v${h}h-${w}z" fill="#18211c"/>${photo(id, x, y, w, h, extra)}<g class="ph-or" display="none">${drawn}</g></g>`;
// The pictures of the pages one is about to open, fetched and decoded before the visit: the page is drawn with them already there. A file that is missing is not an error here (the page has its drawing).
const READY = new Map();
export const pictureReady = id => READY.get(id)?.done === true;
export function preparePictures(ids) {
  if (typeof Image === 'undefined') return Promise.resolve([]);
  return Promise.all([...new Set(ids)].filter(id => ASSETS[id]).map(id => { let kept = READY.get(id); if (!kept) { const image = new Image(); image.decoding = 'async'; image.src = assetUrl(id); kept = { image, done: false }; kept.wait = (image.decode?.() ?? Promise.resolve()).then(() => { kept.done = true; }, () => { READY.delete(id); }); READY.set(id, kept); } return kept.wait; }));
}
