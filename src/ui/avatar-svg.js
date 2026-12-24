// The avatar of the player, drawn as one local SVG from the chosen traits: no library, no request, no remote image. The same renderer draws it in the wizard (live preview), in the profile, in the
// headquarters and in the Parliament, so that the player is the same face everywhere. The input is always cleaned first (an unknown value falls back to the default).
import { accessoryShows, isPassItem, PREMIUM_FIELDS, AVATAR_FIELDS, AVATAR_OPTIONS, PREMIUM_OPTIONS, SHAPE_FIELDS, avatarOf, normalizeAvatar, premiumItemAllowed } from '../core/avatar.js?v=20261224-13';

const colorOf = (field, id) => AVATAR_OPTIONS[field].find(item => item.id === id)?.color ?? '#888888';
// A colour made lighter (amount > 0) or darker (amount < 0).
export function shade(hex, amount) {
  const n = parseInt(hex.slice(1), 16);
  const mix = channel => Math.max(0, Math.min(255, Math.round(amount < 0 ? channel * (1 + amount) : channel + (255 - channel) * amount)));
  return `#${[n >> 16, (n >> 8) & 255, n & 255].map(mix).map(value => value.toString(16).padStart(2, '0')).join('')}`;
}
// The clothes of the Pass are drawn by a module of their own, asked for the first time somebody wears one (ui/season-art.js); until it is here the plain garment is drawn, then the page is told to draw again.
let seasonArt = null, asked = null;
export const useSeasonArt = art => { seasonArt = art; };
export const loadSeasonArt = () => (asked ??= import('./season-art.js?v=20261224-13').then(() => { globalThis.dispatchEvent?.(new Event('politicando:season-art')); return true; }).catch(() => { asked = null; return false; }));
const season = (field, id) => { if (!id || !isPassItem(field, id)) return null; if (!seasonArt) loadSeasonArt(); return seasonArt; };
export const seasonSleeve = (outfit, x, color) => season('outfit', outfit)?.sleeve(outfit, x, color) ?? '';
export const wearsSeason = avatar => PREMIUM_FIELDS.some(field => isPassItem(field, avatar?.[field]));
const esc = (value = '') => String(value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

// The head: a squarer jaw or a softer chin (viewBox 120 × 120, face centred on x = 60).
const HEADS = {
  maschile: 'M39 50C39 32 49 24 60 24C71 24 81 32 81 50L81 60C81 74 72 84 60 84C48 84 39 74 39 60Z',
  femminile: 'M41 50C41 32 49 24 60 24C71 24 79 32 79 50C79 68 70 86 60 86C50 86 41 68 41 50Z'
};
// The hair behind the head (long and bob styles, the bun) and the hair on top of it.
const HAIR_BACK = {
  caschetto: 'M35 54C32 28 47 17 60 17C73 17 88 28 85 54L85 78C85 84 80 86 76 85L76 58L44 58L44 85C40 86 35 84 35 78Z',
  lungo: 'M34 56C31 27 47 16 60 16C73 16 89 27 86 56L90 104L74 104L74 64L46 64L46 104L30 104Z',
  raccolto: '<circle cx="60" cy="17" r="9.5"/>',
  afro: '<circle cx="60" cy="36" r="28"/>',
  codino: 'M76 30C94 30 100 52 90 70C88 58 86 48 77 41Z',
  ondulato: 'M35 54C32 26 47 16 60 16C73 16 88 26 85 54C87 64 91 70 85 78C80 74 79 66 76 60L44 60C41 66 40 74 35 78C29 70 33 64 35 54Z',
  // locks that hang behind the head and the shoulders
  dreadlocks: '<path d="M36 52C31 70 31 92 35 108L41.5 108C39.5 90 40 70 43 56Z M84 52C89 70 89 92 85 108L78.5 108C80.5 90 80 70 77 56Z M43 44C40 62 40 84 43 102L48.5 102C47 84 47 64 49 48Z M77 44C80 62 80 84 77 102L71.5 102C73 84 73 64 71 48Z"/><path d="M33 78H40M33 92H39M80 78H87M81 92H87M41 70H47M41 86H47M73 70H79M73 86H79" stroke="rgba(0,0,0,.35)" stroke-width="1.1"/>',
  treccine: '<path d="M40 56C35 74 35 92 39 108L46 108C44 92 44 74 46 60Z M80 56C85 74 85 92 81 108L74 108C76 92 76 74 74 60Z"/><path d="M36.5 68H45M36 78H45M36 88H44.5M37 98H45.5M75 68H83.5M75 78H84M75.5 88H84M74.5 98H83" stroke="rgba(0,0,0,.4)" stroke-width="1.2"/>'
};
const HAIR_FRONT = {
  corto: 'M38 50C36 29 48 19 60 19C72 19 84 29 82 50C80 41 74 34 60 33C46 34 40 41 38 50Z',
  riga: 'M38 52C35 28 50 17 63 18C76 19 85 30 82 52C80 43 77 37 71 34C63 39 49 38 43 44C40 46 39 49 38 52Z',
  riccio: '<circle cx="41" cy="38" r="9"/><circle cx="50" cy="28" r="9.5"/><circle cx="61" cy="25" r="10"/><circle cx="72" cy="28" r="9.5"/><circle cx="80" cy="38" r="9"/><circle cx="38" cy="50" r="6.5"/><circle cx="82" cy="50" r="6.5"/>',
  caschetto: 'M39 50C40 31 50 24 60 24C70 24 80 31 81 50C74 40 68 35 60 35C52 35 46 40 39 50Z',
  lungo: 'M39 52C38 31 49 22 60 22C71 22 82 31 81 52C79 42 72 34 60 33C51 33 43 40 39 52Z',
  raccolto: 'M38 50C36 29 48 20 60 20C72 20 84 29 82 50C80 40 73 35 60 34C47 35 40 40 38 50Z',
  stempiato: 'M38 52C37 42 40 35 45 32C43 38 43 45 44 52Z M82 52C83 42 80 35 75 32C77 38 77 45 76 52Z M46 29C52 23 68 23 74 29C68 27 52 27 46 29Z',
  rasato: 'M39.5 46C39 31 49 23 60 23C71 23 81 31 80.5 46C78 36 71 30 60 30C49 30 42 36 39.5 46Z',
  afro: 'M38.4 51C37.6 34 49 28 60 28C71 28 82.4 34 81.6 51C78 41 70 37 60 37C50 37 42 41 38.4 51Z',
  codino: 'M38 50C36 29 48 20 60 20C72 20 84 29 82 50C80 40 73 35 60 34C47 35 40 40 38 50Z',
  frangia: 'M38 50C36 28 48 18 60 18C72 18 84 28 82 50L80 41C70 37 50 37 40 41Z',
  ondulato: 'M38 52C36 28 50 17 62 18C75 19 85 30 82 52C79 42 74 37 68 40C64 33 58 38 54 35C48 36 42 42 38 52Z',
  // a faded cut: volume on top, the sides shaved (a lighter layer)
  sfumato: '<path d="M41 45C40 30 50 20 61 20C72 20 81 28 79 45C78 38 74 33 70 31C62 28 52 29 47 34C44 37 42 41 41 45Z"/><path d="M38.6 53C37.4 42 39 35 42.5 31L44.5 45C43.5 48 42.5 51 42 55Z M81.4 53C82.6 42 81 35 77.5 31L75.5 45C76.5 48 77.5 51 78 55Z" opacity=".34"/>',
  undercut: '<path d="M44 41C43 28 51 20 60 20C70 20 78 27 76 41C74 35 68 31 60 31C52 31 46 35 44 41Z"/><path d="M38.8 53C37.6 42 40 35 44 32L45 46L43 55Z M81.2 53C82.4 42 80 35 76 32L75 46L77 55Z" opacity=".3"/>',
  ciuffo: '<path d="M38 51C35 30 48 19 63 18C78 18 86 29 82 51C80 43 78 37 72 34C66 29 54 30 48 34C42 38 39 44 38 51Z"/><path d="M47 34C45 22 56 14 69 16C79 18 82 27 79 35C77 29 71 25 63 25C56 25 50 28 47 34Z"/>',
  indietro: '<path d="M39 49C37 30 49 20 60 20C71 20 83 30 81 49C79 41 74 34 66 31C58 29.5 48 33 45 38C42 41 40 44 39 49Z"/><path d="M49 26C55 23.4 66 23.4 72 28M45 31C52 27.4 68 27.4 77 33" stroke="rgba(0,0,0,.28)" stroke-width="1" fill="none"/>',
  cresta: '<path d="M53.4 31C51 17 55 10 60 9C65 10 69 17 66.6 31C64 27 56 27 53.4 31Z"/><path d="M41 45C41 35 49 29 60 29C71 29 79 35 79 45C76 39 69 35 60 35C51 35 44 39 41 45Z" opacity=".26"/>',
  dreadlocks: 'M38 50C36 29 48 19 60 19C72 19 84 29 82 50C80 41 74 34 60 33C46 34 40 41 38 50Z',
  treccine: 'M38 50C36 29 48 19 60 19C72 19 84 29 82 50C80 41 74 34 66 33L60 27.5L54 33C46 34 40 41 38 50Z'
};

// ---------- purchasable cosmetics (core/avatar.js PREMIUM_OPTIONS): drawn over / instead of the standard jacket, in the same 120x120 drawing ----------
export const BODY_PATH = `M12 124C12 104 28 95 49 91L60 104L71 91C92 95 108 104 108 124Z`;   // (the check of the drawings reads single-quoted paths: this one is the same body as BODY below)
export const SHIRT = '<path d="M50 90.4L60 104L70 90.4L66 88.6L60 95L54 88.6Z" fill="#f4efe4"/>';
export const SHIRT_V = '<path d="M50 90.4L60 118.6L70 90.4L66 88.6L60 95L54 88.6Z" fill="#f4efe4"/>';   // under the lapels, down to where they close
export const GOLD = '#d9b45f';
export const lapels = (c, trim = null) => `<path d="M49 91L60 119L43 124L35 101Z" fill="${shade(c, -0.28)}"/><path d="M71 91L60 119L77 124L85 101Z" fill="${shade(c, -0.28)}"/>${trim ? `<path d="M49 91L35 101M71 91L85 101" stroke="${trim}" stroke-width="1.2" fill="none"/>` : ''}`;
export const buttons = (cx, ys, fill = GOLD) => ys.map(y => cx.map(x => `<circle cx="${x}" cy="${y}" r="1.9" fill="${fill}" stroke="${shade(fill, -0.35)}" stroke-width=".35"/>`).join('')).join('');
export const tie = fill => `<path d="M60 95L63 98L60 114L57 98Z" fill="${fill}"/><path d="M57.8 95.2L62.2 95.2L63 98L57 98Z" fill="${shade(fill, -0.25)}"/>`;
// The tricolour sash: one continuous band from the left shoulder to the right hip (green, white, red across its width), drawn in the bust (120 box) and continued in the torso of the full figure
// (stage coordinates) with the same slope, so that the two halves meet at the waist of the bust.
export const sashBands = (x0, y0, w, slope, length) => [['#2f9462', 0], ['#f3efe4', 1], ['#cf4a3a', 2]].map(([fill, k]) => { const a = x0 + k * w, b = a + w, y1 = y0 + length; return `<path d="M${a} ${y0}L${b} ${y0}L${b + slope * length} ${y1}L${a + slope * length} ${y1}Z" fill="${fill}"/>`; }).join('') + `<path d="M${x0} ${y0}L${x0 + slope * length} ${y0 + length}M${x0 + 3 * w} ${y0}L${x0 + 3 * w + slope * length} ${y0 + length}" stroke="#000" stroke-width=".5" opacity=".25"/>`;
// What stands on the chest: the pins on the left lapel, the medal and the pocket square on the right, the ties in the middle. An outfit that already has something there (the sash, the ribbons of a uniform, a brooch) gives way:
// a pin moves to the free lapel, an ornament of the outfit is not drawn under an accessory, a tie takes the place of the tie of the outfit.
const isTie = id => /^cravatta-/.test(id ?? ''), onRight = id => /^(medaglia|pochette)/.test(id ?? ''), onLeft = id => Boolean(id) && !isTie(id) && !onRight(id) && !/^(collare|fascia)-/.test(id);
const BLUE_SASH = (x0, y0, length) => `<path d="M${x0} ${y0}H${x0 + 13}L${x0 + 13 + 0.71 * length} ${y0 + length}H${x0 + 0.71 * length}Z" fill="#2b4f9a"/><path d="M${x0 + 2} ${y0}L${x0 + 2 + 0.71 * length} ${y0 + length}M${x0 + 11} ${y0}L${x0 + 11 + 0.71 * length} ${y0 + length}" stroke="#f4efe4" stroke-width=".8" opacity=".85"/>`;
const ermine = points => points.map(([x, y]) => `<path d="M${x} ${y - 1.6}L${x + 1} ${y + 1.6}L${x - 1} ${y + 1.6}Z" fill="#17181c"/>`).join('');
function outfitLayer(kind, uid, worn = null) {
  const ownTie = fill => isTie(worn) ? '' : tie(fill);
  const c = PREMIUM_OPTIONS.outfit.find(item => item.id === kind)?.color ?? '#1b2a4a';
  const base = `<path d="${BODY_PATH}" fill="${c}"/>`;
  if (isPassItem('outfit', kind)) return season('outfit', kind)?.outfit(kind, c, uid, { tieless: isTie(worn), left: onLeft(worn), right: onRight(worn) }) ?? `${base}${SHIRT_V}${ownTie('#1f3b2e')}${lapels(c, GOLD)}`;
  if (kind === 'doppiopetto') return `${base}${SHIRT_V}${ownTie('#7a1f2b')}${lapels(c, '#A5A095')}${buttons([51, 69], [113])}<path d="M74 113V124" stroke="${shade(c, 0.2)}" stroke-width=".9" opacity=".7"/>`;
  if (kind === 'gessato') {
    const stripes = Array.from({ length: 13 }, (_, i) => `<path d="M${12 + i * 8} 90L${12 + i * 8} 124" stroke="#c9d0dd" stroke-width=".7" opacity=".42"/>`).join('');
    return `<clipPath id="${uid}-bd"><path d="${BODY_PATH}"/></clipPath>${base}<g clip-path="url(#${uid}-bd)">${stripes}</g>${SHIRT_V}${ownTie('#3b5d8f')}${lapels(c)}`;
  }
  if (kind === 'presidenziale') return `${base}${SHIRT_V}${ownTie('#9fb8d6')}${lapels(c, GOLD)}${onLeft(worn) ? '' : `<path d="M42 108H49" stroke="${GOLD}" stroke-width="1.4" stroke-linecap="round"/>`}${onRight(worn) ? '' : `<circle cx="75" cy="108" r="2.8" fill="${GOLD}"/><path d="M75 105.9L75.7 107.4L77.3 107.6L76.1 108.7L76.4 110.3L75 109.5L73.6 110.3L73.9 108.7L72.7 107.6L74.3 107.4Z" fill="#10303f"/>`}`;
  if (kind === 'cerimonia') return `${base}<path d="M50 90.4L54 124H66L70 90.4Z" fill="#b9bcc4"/>${SHIRT}<path d="M49 91L54 124L41 124L35 101Z" fill="${shade(c, -0.3)}"/><path d="M71 91L66 124L79 124L85 101Z" fill="${shade(c, -0.3)}"/>${isTie(worn) ? '' : '<path d="M55 95.6L60 98.6L65 95.6L64 103L60 107L56 103Z" fill="#d7dae2" stroke="#a7abb6" stroke-width=".4"/>'}${buttons([60], [111, 120], '#7B7568')}`;
  if (kind === 'fascia') return `<clipPath id="${uid}-bd"><path d="${BODY_PATH}"/></clipPath>${base}${SHIRT_V}${ownTie('#7a1f2b')}${lapels(c)}<g clip-path="url(#${uid}-bd)">${sashBands(34, 90, 6, 0.71, 36)}</g>`;
  if (kind === 'smoking') return `${base}${SHIRT_V}<path d="M49 91L60 119L43 124L35 101Z" fill="${shade(c, 0.2)}"/><path d="M71 91L60 119L77 124L85 101Z" fill="${shade(c, 0.2)}"/>${isTie(worn) ? '' : `<path d="M60 96.4L54 93V99.8ZM60 96.4L66 93V99.8Z" fill="#0b0c10"/><circle cx="60" cy="96.4" r="1.6" fill="#0b0c10"/><circle cx="60" cy="104" r=".8" fill="#0b0c10"/><circle cx="60" cy="110" r=".8" fill="#0b0c10"/>`}`;
  if (kind === 'diplomatico') return `${base}${SHIRT_V}${ownTie('#8fb0d8')}<path d="M52.6 101L60 119L67.4 101L64 113L60 116L56 113Z" fill="#8F897B"/>${lapels(c, '#B4B0A6')}${onRight(worn) ? '' : `<path d="M66 106Q72 111.6 77 106.6" stroke="${GOLD}" stroke-width=".9" fill="none"/><circle cx="77" cy="106.4" r="1.4" fill="${GOLD}"/>`}`;
  if (kind === 'chiaro') return `${base}<path d="M50 90.4L60 118.6L70 90.4L66 88.6L60 95L54 88.6Z" fill="#cdd9e6"/>${ownTie('#6b4a2f')}${lapels(c, '#f3eadb')}${buttons([51, 69], [113], '#8a6a43')}<path d="M74 113V124" stroke="${shade(c, -0.2)}" stroke-width=".9" opacity=".7"/>`;
  if (kind === 'giacca-presidenziale') return `<clipPath id="${uid}-vt"><path d="M52 90L60 101L68 90Z"/></clipPath>${base}<path d="M52 91L60 100L68 91L66 88.8L60 94L54 88.8Z" fill="#f4efe4"/>${isTie(worn) ? `<g clip-path="url(#${uid}-vt)">${accessoryLayer(worn)}</g>` : ''}<path d="M49 91L60 104L71 91" stroke="${GOLD}" stroke-width="1.6" fill="none"/><path d="M16 105L31 95.6L35 100L20 110Z" fill="${GOLD}"/><path d="M104 105L89 95.6L85 100L100 110Z" fill="${GOLD}"/><path d="M19 106.6L31 99M101 106.6L89 99" stroke="${shade(GOLD, -0.35)}" stroke-width=".7"/><path d="M60 104V124" stroke="${shade(c, 0.2)}" stroke-width=".9"/>${buttons([51, 69], [104, 117])}`;
  if (kind === 'sartoriale') return `${base}${SHIRT_V}<path d="M49 91L60 119L43 124L35 101Z" fill="#17120f"/><path d="M71 91L60 119L77 124L85 101Z" fill="#17120f"/><path d="M49 91L35 101M71 91L85 101" stroke="${shade(c, 0.25)}" stroke-width="1"/>`;
  // the ceremonial outfits: the military full dress (red collar, gold buttons, epaulettes and ribbons), the sovereign's mantle (crimson, ermine collar and edge, gold chain), the court gown of a queen (ivory, blue sash of an order, brooch)
  if (kind === 'alta-uniforme') return `${base}<path d="M50 90.4L60 101L70 90.4L66 88.6L60 94L54 88.6Z" fill="#a3262f"/><path d="M60 101V124" stroke="${shade(c, -0.35)}" stroke-width="1"/>${buttons([54, 66], [106, 118])}<path d="M16 105L31 95.6L35 100L20 110Z" fill="${GOLD}"/><path d="M104 105L89 95.6L85 100L100 110Z" fill="${GOLD}"/><path d="M17 108L19 113M21 106L23 111M25 103.6L27 108.6M103 108L101 113M99 106L97 111M95 103.6L93 108.6" stroke="${GOLD}" stroke-width="1"/>${onRight(worn) ? '' : `<rect x="71" y="104" width="5" height="3" fill="#2f6fb4"/><rect x="76.4" y="104" width="5" height="3" fill="#c23b32"/><rect x="71" y="107.4" width="5" height="3" fill="#2f9462"/><rect x="76.4" y="107.4" width="5" height="3" fill="${GOLD}"/>`}`;
  if (kind === 'manto-sovrano') return `${base}${SHIRT}<path d="M54 104H66V124H54Z" fill="#f4efe4"/><path d="M12 112Q24 96 49 91L60 104L71 91Q96 96 108 112L108 118Q90 100 71 97L60 109L49 97Q30 100 12 118Z" fill="#f4efe4"/>${ermine([[22, 108], [32, 101], [44, 97], [76, 97], [88, 101], [98, 108], [57.4, 120], [62.6, 112]])}<path d="M43 103Q60 117 77 103" stroke="${GOLD}" stroke-width="1.6" fill="none" stroke-dasharray="2 1.2"/><circle cx="60" cy="111.4" r="2.8" fill="${GOLD}" stroke="${shade(GOLD, -0.35)}" stroke-width=".5"/>`;
  if (kind === 'abito-di-corte') return `<clipPath id="${uid}-bd"><path d="${BODY_PATH}"/></clipPath>${base}<path d="M49 91Q60 102 71 91" stroke="#cdbf9f" stroke-width="1.4" fill="none"/><g clip-path="url(#${uid}-bd)">${BLUE_SASH(34, 90, 36)}</g><circle cx="60" cy="97.4" r="1.6" fill="#f4efe4" stroke="#cdbf9f" stroke-width=".5"/>${onLeft(worn) || onRight(worn) ? '' : `<circle cx="78" cy="107" r="3.2" fill="${GOLD}"/><circle cx="78" cy="107" r="1.4" fill="#c23b32"/>`}`;
  return '';
}
function accessoryLayer(kind, uid = 'a') {
  if (isPassItem('accessory', kind)) return season('accessory', kind)?.accessory(kind, uid) ?? '';
  if (kind === 'spilla-semplice') return '<circle cx="45" cy="106" r="2.2" fill="#c4a66a" stroke="#8e7440" stroke-width=".5"/>';
  if (kind === 'cravatta-grigia') return '<g><path d="M60 95L63 98L60 114L57 98Z" fill="#8D887A"/><path d="M60 98V112" stroke="#B2AEA4" stroke-width=".7"/><path d="M57.8 95.2L62.2 95.2L63 98L57 98Z" fill="#6A655A"/></g>';
  if (kind === 'spilla-tricolore') return '<g><circle cx="45" cy="106" r="3" fill="#f3efe4" stroke="#d9b45f" stroke-width=".8"/><path d="M43 103.4V108.6" stroke="#2f9462" stroke-width="1.7"/><path d="M47 103.4V108.6" stroke="#cf4a3a" stroke-width="1.7"/></g>';
  if (kind === 'spilla-stella') return '<path d="M45 102.6L46.3 105.3L49.2 105.7L47.1 107.7L47.6 110.6L45 109.2L42.4 110.6L42.9 107.7L40.8 105.7L43.7 105.3Z" fill="#e3c06a" stroke="#a9852f" stroke-width=".5"/>';
  if (kind === 'medaglia-merito') return '<path d="M73 94L79 94L80.5 104L71.5 104Z" fill="#cf4a3a"/><path d="M75 94L77 94L77.6 104L74.4 104Z" fill="#f3efe4"/><circle cx="76" cy="107.6" r="4" fill="#e3c06a" stroke="#a9852f" stroke-width=".8"/><circle cx="76" cy="107.6" r="2" fill="none" stroke="#a9852f" stroke-width=".6"/>';
  if (kind === 'cravatta-regimental') return '<g><path d="M60 95L63 98L60 114L57 98Z" fill="#14305a"/><path d="M58 98.6L62.4 96.4M57.6 102L63 99.4M58.2 105.6L62.4 103.6M58.8 109L61.6 107.6" stroke="#cf4a3a" stroke-width="1.1"/><path d="M58.4 101.4L62.8 99M58.4 104.6L61.8 102.8" stroke="#f3efe4" stroke-width=".8"/></g>';
  if (kind === 'cravatta-oro') return '<g><path d="M60 95L63 98L60 114L57 98Z" fill="#c9a23f"/><path d="M60 97V112" stroke="#f1d98c" stroke-width=".8" opacity=".7"/><path d="M57.8 95.2L62.2 95.2L63 98L57 98Z" fill="#a17f26"/></g>';
  if (kind === 'pochette') return '<g><path d="M72 106L80 106L80 108.4L72 108.4Z" fill="#2a3a52" opacity=".5"/><path d="M72.6 105.6L74.4 101.8L76 104.4L77.6 101.4L79.4 105.6Z" fill="#f4efe4" stroke="#cfc6b0" stroke-width=".4"/></g>';
  if (kind === 'spilla-europea') return `<g><circle cx="45" cy="106" r="3.6" fill="#1f3f8f" stroke="#e3c06a" stroke-width=".6"/>${[0, 1, 2, 3, 4, 5].map(k => `<circle cx="${(45 + 2.1 * Math.cos(k * Math.PI / 3)).toFixed(2)}" cy="${(106 + 2.1 * Math.sin(k * Math.PI / 3)).toFixed(2)}" r=".55" fill="#f0d36a"/>`).join('')}</g>`;
  if (kind === 'distintivo-camera') return '<g><path d="M45 102L49 103.6V108.5Q49 111.3 45 112.8Q41 111.3 41 108.5V103.6Z" fill="#e3c06a" stroke="#a9852f" stroke-width=".5"/><path d="M45 104.6V110.6M42.4 107.6H47.6" stroke="#a9852f" stroke-width=".7"/></g>';
  if (kind === 'ordine-cavaliere') return '<g><path d="M43.6 99.6L48.4 99.6L49 107.6L43 107.6Z" fill="#2f6f4a"/><path d="M45.4 99.6H46.6L46.8 107.6H45.2Z" fill="#f3efe4"/><path d="M46 107.2L47.1 109.6L49.7 109.8L47.8 111.5L48.4 114L46 112.7L43.6 114L44.2 111.5L42.3 109.8L44.9 109.6Z" fill="#e3c06a" stroke="#a9852f" stroke-width=".5"/></g>';
  if (kind === 'cravatta-bordeaux') return '<g><path d="M60 95L63 98L60 114L57 98Z" fill="#6a1f2d"/><path d="M60 98V112" stroke="#8c3646" stroke-width=".8"/><path d="M57.8 95.2L62.2 95.2L63 98L57 98Z" fill="#4d1520"/></g>';
  if (kind === 'cravatta-pois') return `<g><path d="M60 95L63 98L60 114L57 98Z" fill="#16315c"/>${[[60, 100], [58.9, 103], [61.1, 105.5], [59.2, 108], [60.6, 110.6]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r=".62" fill="#f4efe4"/>`).join('')}<path d="M57.8 95.2L62.2 95.2L63 98L57 98Z" fill="#0f2144"/></g>`;
  if (kind === 'pochette-tricolore') return '<g><path d="M72 108.4V105.8H80.4V108.4Z" fill="#f4efe4" stroke="#cfc6b0" stroke-width=".4"/><path d="M72.6 105.8L74.2 101.8L75.7 105.8Z" fill="#2f9462"/><path d="M74.9 105.8L76.5 101.4L78.1 105.8Z" fill="#f4efe4" stroke="#cfc6b0" stroke-width=".3"/><path d="M77 105.8L78.8 102L80.2 105.8Z" fill="#cf4a3a"/></g>';
  return '';
}
const bodyFor = (a, jacket, uid, preview = false) => {
  const kind = a.outfit && (preview || premiumItemAllowed('outfit', a.outfit)) ? a.outfit : null;
  const worn = a.accessory && (preview || premiumItemAllowed('accessory', a.accessory)) ? a.accessory : null;
  const neck = kind === 'abito-di-corte' ? `<path d="M49 90.6L60 104.4L71 90.6Z" fill="${shade(colorOf('skin', a.skin), -0.16)}"/>` : '';   // (an open neckline: skin, not the background)
  const outfit = kind ? outfitLayer(kind, uid, worn) + neck : '';
  let accessory = worn && accessoryShows(kind, worn) ? accessoryLayer(worn, uid) : '';
  if (accessory && kind === 'giacca-presidenziale' && isTie(worn)) accessory = '';   // (drawn inside the closed collar)
  else if (accessory && isTie(worn) && kind && kind !== 'cerimonia') accessory = `<clipPath id="${uid}-tv"><path d="M50 90L60 118.6L70 90Z"/></clipPath><g clip-path="url(#${uid}-tv)">${accessory}</g>`;
  else if (accessory && onLeft(worn) && ['fascia', 'abito-di-corte'].includes(kind)) accessory = `<g transform="translate(31 0)">${accessory}</g>`;
  return (outfit || BODY(jacket)) + accessory;
};

// The proportions of the face (core/avatar.js `shape`, six integers from -3 to 3; none = the drawing as it always was): how far each feature is moved or scaled. Every value is small and bounded.
const unitOf = shape => shape ? { dx: 0.7 * shape.d, eye: 1 + 0.07 * shape.s, brow: -0.6 * shape.b, mouth: 1 + 0.06 * shape.m, width: 1 + 0.028 * shape.w, chin: 1 + 0.025 * shape.j } : null;
const wrap = (content, transform) => transform ? `<g transform="${transform}">${content}</g>` : content;
const aboutX = (scale, x = 60) => `translate(${x} 0) scale(${scale.toFixed(3)} 1) translate(${-x} 0)`;
function eyes(face, ink, iris, u = null) {
  const lashL = face === 'femminile' ? `<path d="M46.5 52.6L44.6 50.8M49.5 51.6L48.8 49.2" stroke="${ink}" stroke-width="1" stroke-linecap="round" fill="none"/>` : '';
  const lashR = face === 'femminile' ? `<path d="M72.8 49.2L72.1 51.6M75.4 50.8L73.5 52.6" stroke="${ink}" stroke-width="1" stroke-linecap="round" fill="none"/>` : '';
  const left = `<ellipse cx="51.5" cy="54.2" rx="3.2" ry="2.5" fill="#fbf8f2"/><circle cx="51.8" cy="54.3" r="2.1" fill="${iris}"/><circle cx="51.8" cy="54.3" r="1" fill="#1b130d"/><circle cx="52.5" cy="53.5" r=".55" fill="#fff"/>${lashL}`;
  const right = `<ellipse cx="68.5" cy="54.2" rx="3.2" ry="2.5" fill="#fbf8f2"/><circle cx="68.2" cy="54.3" r="2.1" fill="${iris}"/><circle cx="68.2" cy="54.3" r="1" fill="#1b130d"/><circle cx="68.9" cy="53.5" r=".55" fill="#fff"/>${lashR}`;
  if (!u) return `<ellipse cx="51.5" cy="54.2" rx="3.2" ry="2.5" fill="#fbf8f2"/><ellipse cx="68.5" cy="54.2" rx="3.2" ry="2.5" fill="#fbf8f2"/><circle cx="51.8" cy="54.3" r="2.1" fill="${iris}"/><circle cx="68.2" cy="54.3" r="2.1" fill="${iris}"/><circle cx="51.8" cy="54.3" r="1" fill="#1b130d"/><circle cx="68.2" cy="54.3" r="1" fill="#1b130d"/><circle cx="52.5" cy="53.5" r=".55" fill="#fff"/><circle cx="68.9" cy="53.5" r=".55" fill="#fff"/>${lashL}${lashR}`;
  const eye = (content, cx, side) => wrap(content, `translate(${(side * u.dx).toFixed(2)} 0) translate(${cx} 54.2) scale(${u.eye.toFixed(3)}) translate(${-cx} -54.2)`);
  return eye(left, 51.5, -1) + eye(right, 68.5, 1);
}
// The eyebrows follow the face and the expression (raised when smiling, lowered and angled when determined).
function brows(face, expression, color, u = null) {
  const thick = (face === 'maschile' ? 2 : 1.2) + (expression === 'determinata' ? 0.5 : 0);
  const d = expression === 'determinata' ? ['M45.4 46.6L57.2 49.8', 'M62.8 49.8L74.6 46.6'] : expression === 'sorridente' ? ['M46 47Q51.5 43.6 57 46.6', 'M63 46.6Q68.5 43.6 74 47'] : ['M46 48.4Q51.5 45.6 57 48', 'M63 48Q68.5 45.6 74 48.4'];
  const stroke = `stroke="${color}" stroke-width="${thick}" stroke-linecap="round" fill="none"`;
  if (!u) return `<path d="${d[0]}" ${stroke}/><path d="${d[1]}" ${stroke}/>`;
  return wrap(`<path d="${d[0]}" ${stroke}/>`, `translate(${(-u.dx).toFixed(2)} ${u.brow.toFixed(2)})`) + wrap(`<path d="${d[1]}" ${stroke}/>`, `translate(${u.dx.toFixed(2)} ${u.brow.toFixed(2)})`);
}
function mouth(face, expression, lips, skinShade) {
  if (expression === 'sorridente') return `<path d="M52.6 69.4Q60 77.4 67.4 69.4Q60 72.6 52.6 69.4Z" fill="#fbf8f2" stroke="${lips}" stroke-width="1" stroke-linejoin="round"/><path d="M49.8 66.8Q48.4 70.6 50.6 73.4M70.2 66.8Q71.6 70.6 69.4 73.4" stroke="${skinShade}" stroke-width=".9" fill="none" stroke-linecap="round"/>`;
  if (expression === 'determinata') return `<path d="M54.8 71.8Q60 70.8 65.2 71.8" stroke="${lips}" stroke-width="1.8" fill="none" stroke-linecap="round"/>`;
  return `<path d="${face === 'femminile' ? 'M54.5 70.4Q60 74 65.5 70.4Q60 72.6 54.5 70.4' : 'M54.6 70.2Q60 73.4 65.4 70.2Q60 71.6 54.6 70.2'}Z" fill="${lips}" stroke="${lips}" stroke-width=".8" stroke-linejoin="round"/>`;
}
// The beard follows the jaw and leaves the upper lip bare: the moustache is its own trait and sits on top, in a slightly darker tone with a light edge so that it reads over any beard.
function beard(kind, color) {
  if (kind === 'corta') return `<path d="M38.8 54C38.8 74.4 48 84.6 60 84.6C72 84.6 81.2 74.4 81.2 54C80 68 72 75 60 75C48 75 40 68 38.8 54Z" fill="${color}" opacity=".78"/>`;
  if (kind === 'completa') return `<path d="M38.5 52C37 76 48 91 60 91C72 91 83 76 81.5 52C80.5 63 77 67 71 69C66 66.6 54 66.6 49 69C43 67 39.5 63 38.5 52Z" fill="${color}"/>`;
  if (kind === 'tregiorni') return `<path d="M38.8 54C38.8 74.4 48 84.6 60 84.6C72 84.6 81.2 74.4 81.2 54C80 65.4 75 70 69 70C65 68 55 68 51 70C45 70 40 65.4 38.8 54Z" fill="${color}" opacity=".36"/>`;
  if (kind === 'pizzetto') return `<path d="M55 73.6C55.4 71.4 64.6 71.4 65 73.6C66 79 63 85 60 86.4C57 85 54 79 55 73.6Z" fill="${color}"/>`;
  if (kind === 'lunga') return `<path d="M38 52C35.5 78 46 102 60 106C74 102 84.5 78 82 52C80.4 63 77 67.4 71 69C66 66.6 54 66.6 49 69C43 67.4 39.6 63 38 52Z" fill="${color}"/>`;
  if (kind === 'basette') return `<path d="M38.4 49C37.6 59 39 69 42.4 75L45.6 72.6C43.4 66 43 58 43.4 49Z M81.6 49C82.4 59 81 69 77.6 75L74.4 72.6C76.6 66 77 58 76.6 49Z" fill="${color}"/>`;
  if (kind === 'collare') return `<path d="M39 60C40 78 49 85.4 60 85.4C71 85.4 80 78 81 60L78 62.4C77 74 70 80.4 60 80.4C50 80.4 43 74 42 62.4Z" fill="${color}"/>`;
  return '';
}
const MOUSTACHES = {
  sottili: 'M51 67.6Q55.4 65.2 60 66.6Q64.6 65.2 69 67.6Q64.6 67 60 67.9Q55.4 67 51 67.6Z',
  classici: 'M49.6 69Q54 63.8 60 65.6Q66 63.8 70.4 69Q65.4 67.2 60 68.4Q54.6 67.2 49.6 69Z',
  folti: 'M47.6 70C47.6 63.6 53.6 62.6 60 65C66.4 62.6 72.4 63.6 72.4 70C67.6 67.2 63.2 68.4 60 69.6C56.8 68.4 52.4 67.2 47.6 70Z',
  matita: 'M50 67.4Q55 65.8 60 66.6Q65 65.8 70 67.4L70 68.6Q65 67.2 60 67.9Q55 67.2 50 68.6Z',
  spazzola: 'M54.4 66.2Q60 65 65.6 66.2L65.6 69.8Q60 68.8 54.4 69.8Z',
  ferro: 'M50 66.2Q55 64.8 60 65.4Q65 64.8 70 66.2L70 79L66.4 79L66.4 69.6Q60 68.2 53.6 69.6L53.6 79L50 79Z',
  chevron: 'M60 64.4C65 63.6 70.4 66 72.8 70.2Q73 72 71 71.8Q65.6 69.4 60 69.8Q54.4 69.4 49 71.8Q47 72 47.2 70.2C49.6 66 55 63.6 60 64.4Z',
  manubrio: 'M50 68.4Q55 65.6 60 66.8Q65 65.6 70 68.4Q74.4 68.4 76.2 63.4Q75.8 70.8 67.4 69.6Q60 68.4 52.6 69.6Q44.2 70.8 43.8 63.4Q45.6 68.4 50 68.4Z'
};
function moustache(kind, hair, bearded = false) {
  if (!MOUSTACHES[kind]) return '';
  return `<path d="${MOUSTACHES[kind]}" fill="${shade(hair, -0.3)}" stroke="${shade(hair, bearded ? -0.12 : 0.38)}" stroke-width=".7" stroke-linejoin="round"/>`;   // (on a full beard no light edge: it would look like a cut)
}
function glasses(kind, u = null) {
  const frame = '#2b2118';
  const lens = (shapeL, shapeR, extra) => u
    ? `<g fill="rgba(210,225,240,.16)" stroke="${frame}" stroke-width="${extra.w}"><g transform="translate(${(-u.dx).toFixed(2)} 0)">${shapeL}</g><g transform="translate(${u.dx.toFixed(2)} 0)">${shapeR}</g></g>`
    : `<g fill="rgba(210,225,240,.16)" stroke="${frame}" stroke-width="${extra.w}">${shapeL}${shapeR}</g>`;
  if (kind === 'tondi') return `${lens('<circle cx="51.5" cy="54.2" r="7.6"/>', '<circle cx="68.5" cy="54.2" r="7.6"/>', { w: 1.6 })}<path d="M59.1 53.4Q60 52.2 60.9 53.4M44 53.6L40.2 52.4M76 53.6L79.8 52.4" stroke="${frame}" stroke-width="1.4" fill="none" stroke-linecap="round"/>`;
  if (kind === 'rettangolari') return `${lens('<rect x="43.6" y="49" width="15.4" height="10.4" rx="2.2"/>', '<rect x="61" y="49" width="15.4" height="10.4" rx="2.2"/>', { w: 1.8 })}<path d="M59 53.2L61 53.2M43.6 52L40.2 51M76.4 52L79.8 51" stroke="${frame}" stroke-width="1.5" fill="none" stroke-linecap="round"/>`;
  return '';
}

// The jacket, the collar, the shirt and the tie (the shoulders of the figure).
const BODY = jacket => `<path d="M12 124C12 104 28 95 49 91L60 104L71 91C92 95 108 104 108 124Z" fill="${jacket}"/>`
  + `<path d="M49 91L60 104L52 91ZM71 91L60 104L68 91Z" fill="${shade(jacket, -0.35)}"/><path d="M50 90.4L60 104L70 90.4L66 88.6L60 95L54 88.6Z" fill="#f4efe4"/><path d="M60 95L63 98L60 112L57 98Z" fill="#c9a25a"/>`
  + `<path d="M47 91L56 110" stroke="${shade(jacket, 0.18)}" stroke-width="1" fill="none" opacity=".6"/><path d="M73 91L64 110" stroke="${shade(jacket, 0.18)}" stroke-width="1" fill="none" opacity=".6"/><path d="M60 112V124" stroke="${shade(jacket, -0.35)}" stroke-width="1"/>`;
// The avatar as an SVG string. `size` in pixels (the drawing scales), `label` is the accessible name (empty: decorative). `focus` crops on the head and the shoulders, without the ring: it is what the
// small previews of the editor show, so that every choice is seen where it matters.
export function avatarSvg(input, { size = 96, label = 'Avatar del tuo politico', className = '', focus = false, preview = false, crop = null } = {}) {
  const a = normalizeAvatar(input);
  const code = AVATAR_FIELDS.map(field => a[field]);
  const shapeCode = a.shape ? SHAPE_FIELDS.map(field => a.shape[field]).join(',') : '';
  const premiumCode = [a.outfit, a.accessory, a.trousers, a.shoes, a.wrist, a.earring, a.piercing, a.headwear].map(value => value ?? '').join('.').replace(/^\.+$/, '').replace(/\.+$/, '');
  const uid = `av${code.map(value => value.slice(0, 3)).join('')}${premiumCode.replace(/[^a-z]/g, '')}${shapeCode.replace(/[^0-9]/g, m => m === '-' ? 'n' : '')}${size}${focus ? 'f' : ''}`;
  const a11y = label ? `role="img" aria-label="${esc(label)}"` : 'aria-hidden="true" focusable="false"';
  // (a hat or a crown rises above the face: the focused crop moves up to keep it whole)
  const view = crop ?? (focus ? (a.headwear && (preview || premiumItemAllowed('headwear', a.headwear)) ? '14 0 92 92' : '18 8 84 84') : '0 0 120 120');
  const parts = avatarParts(a, uid, { preview });
  return `<svg class="avatar-svg ${esc(className)}" xmlns="http://www.w3.org/2000/svg" viewBox="${view}" width="${size}" height="${size}" ${a11y} data-avatar="${esc(code.join('.'))}${shapeCode ? esc(`.${shapeCode}`) : ''}${premiumCode ? esc(`.${premiumCode}`) : ''}">`
    + parts.defs
    + `<g${focus ? '' : ` clip-path="url(#${uid}-c)"`}><rect width="120" height="120" fill="url(#${uid}-b)"/><circle cx="60" cy="52" r="46" fill="#f0cf85" opacity=".09"/>`
    + parts.figure
    + `</g>${focus ? '' : '<circle cx="60" cy="60" r="58" fill="none" stroke="#e7c98f" stroke-width="2.4"/>'}</svg>`;
}

// The figure of the avatar in separate groups, so that a scene can animate them without touching the identity: the whole body (.av-body), the head with the hair and the glasses (.av-head), the
// eyes (.av-eyes, they blink), the brows (.av-brows) and the mouth (.av-mouth, with an open mouth .av-mouth-open that shows while the character speaks). The drawing is the same as always: the
// groups only wrap it. `expression` overrides the trait for a moment (a scene changes the face, never who the person is).
// The colours of an avatar (skin, hair, jacket), for the stage that draws the rest of the body around it.
// The signature of an avatar (data-avatar): the traits in the order of AVATAR_FIELDS, then the proportions, then the clothes and accessories in use (only when there are some: an old avatar keeps its old signature).
export function avatarSignature(input) {
  const a = normalizeAvatar(input);
  const shapeCode = a.shape ? SHAPE_FIELDS.map(field => a.shape[field]).join(',') : '';
  const premiumCode = [a.outfit, a.accessory, a.trousers, a.shoes, a.wrist, a.earring, a.piercing, a.headwear].map(value => value ?? '').join('.').replace(/^\.+$/, '').replace(/\.+$/, '');
  return `${AVATAR_FIELDS.map(field => a[field]).join('.')}${shapeCode ? `.${shapeCode}` : ''}${premiumCode ? `.${premiumCode}` : ''}`;
}
// ---------- ears and face: earrings and piercings (core/avatar.js `earring`, `piercing`; the free ones are usable by everybody) ----------
// Drawn at the scale of the head (120 x 120): the ear lobe is at (38.4 | 81.6, 59.8). Every piece has a rim, a light and a shadow, so that it reads as an object and not as a dot; `s` mirrors the light for the right ear.
const METAL = '#d9bb6a', METAL_D = '#8e7440', METAL_L = '#f6e3a4', SILVER = '#d9dde6', SILVER_D = '#9F9B8F';
function earringSvg(kind, x, y, s = 1) {
  const ly = y - .6;   // the lobe
  if (kind === 'borchia-oro') return `<circle cx="${x}" cy="${ly + .4}" r="2" fill="${METAL}" stroke="${METAL_D}" stroke-width=".4"/><circle cx="${x - .6 * s}" cy="${ly - .2}" r=".7" fill="${METAL_L}"/>`;
  if (kind === 'cerchio-piccolo') return `<circle cx="${x}" cy="${ly + 3.6}" r="3.6" fill="none" stroke="${METAL_D}" stroke-width="1.5"/><circle cx="${x}" cy="${ly + 3.6}" r="3.6" fill="none" stroke="${METAL}" stroke-width="1"/><path d="M${x - 2.8 * s} ${ly + 5.4}A3.6 3.6 0 0 ${s > 0 ? 0 : 1} ${x - 1.4 * s} ${ly + 7}" stroke="${METAL_L}" stroke-width=".5" fill="none"/>`;
  if (kind === 'perla') return `<path d="M${x} ${ly - .4}V${ly + 1.2}" stroke="${METAL}" stroke-width=".7"/><circle cx="${x}" cy="${ly + 3.4}" r="2.5" fill="#f6f1e6" stroke="#cdc3ad" stroke-width=".45"/><path d="M${x + 1.9 * s} ${ly + 3.2}A2 2 0 0 ${s > 0 ? 1 : 0} ${x + .4 * s} ${ly + 5.3}" stroke="#d8cfba" stroke-width=".9" fill="none"/><circle cx="${x - .8 * s}" cy="${ly + 2.5}" r=".75" fill="#fff"/>`;
  if (kind === 'goccia') return `<path d="M${x} ${ly - .4}V${ly + 1.6}" stroke="${METAL}" stroke-width=".7"/><path d="M${x} ${ly + 1.2}Q${x + 3.1} ${ly + 4.6} ${x} ${ly + 8.2}Q${x - 3.1} ${ly + 4.6} ${x} ${ly + 1.2}Z" fill="#3f78c0" stroke="${METAL}" stroke-width=".8" stroke-linejoin="round"/><path d="M${x} ${ly + 2.2}L${x + 1.6 * s} ${ly + 4.6}L${x} ${ly + 7.2}L${x - 1.6 * s} ${ly + 4.6}Z" fill="#7fb0ea" opacity=".75"/><circle cx="${x - .7 * s}" cy="${ly + 3.6}" r=".55" fill="#fff"/>`;
  if (kind === 'cerchio-grande') return `<circle cx="${x}" cy="${ly + 5.6}" r="5.6" fill="none" stroke="${METAL_D}" stroke-width="1.8"/><circle cx="${x}" cy="${ly + 5.6}" r="5.6" fill="none" stroke="${METAL}" stroke-width="1.2"/><path d="M${x - 4.4 * s} ${ly + 8.2}A5.6 5.6 0 0 ${s > 0 ? 0 : 1} ${x - 2 * s} ${ly + 10.4}" stroke="${METAL_L}" stroke-width=".6" fill="none"/>`;
  if (kind === 'croce-argento') return `<circle cx="${x}" cy="${ly + .6}" r="1.1" fill="${SILVER}" stroke="${SILVER_D}" stroke-width=".3"/><path d="M${x} ${ly + 1}V${ly + 3}" stroke="${SILVER}" stroke-width=".6"/><path d="M${x} ${ly + 2.8}V${ly + 8.8}M${x - 2.4} ${ly + 4.6}H${x + 2.4}" stroke="${SILVER_D}" stroke-width="1.9" stroke-linecap="round"/><path d="M${x} ${ly + 2.8}V${ly + 8.8}M${x - 2.4} ${ly + 4.6}H${x + 2.4}" stroke="${SILVER}" stroke-width="1.1" stroke-linecap="round"/>`;
  return '';
}
// the face piercings: on the nostril, the septum, the brow, the lip and the rim of the ear (the helix is drawn on both ears)
function piercingSvg(kind, earAt = 38.4) {
  const ring = (cx, cy, r, w = .9) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${SILVER_D}" stroke-width="${w + .5}"/><circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${SILVER}" stroke-width="${w}"/>`;
  if (kind === 'naso-brillante') return `<circle cx="62.7" cy="61.4" r="1.25" fill="#eaf1ff" stroke="${SILVER_D}" stroke-width=".4"/><path d="M62.7 59.4V63.4M60.7 61.4H64.7" stroke="#fff" stroke-width=".35" opacity=".8"/>`;
  if (kind === 'naso-anello') return `${ring(62.4, 62, 2, .7)}`;
  if (kind === 'setto') return `<path d="M57.6 62.4C57.4 67.4 62.6 67.4 62.4 62.4" fill="none" stroke="${SILVER_D}" stroke-width="1.3" stroke-linecap="round"/><path d="M57.6 62.4C57.4 67.4 62.6 67.4 62.4 62.4" fill="none" stroke="${SILVER}" stroke-width=".8" stroke-linecap="round"/><circle cx="57.6" cy="62.2" r=".8" fill="${SILVER}"/><circle cx="62.4" cy="62.2" r=".8" fill="${SILVER}"/>`;
  if (kind === 'sopracciglio') return `<path d="M49.6 43.6L53.6 46.4" stroke="${SILVER_D}" stroke-width="1.2" stroke-linecap="round"/><path d="M49.6 43.6L53.6 46.4" stroke="${SILVER}" stroke-width=".7" stroke-linecap="round"/><circle cx="49.4" cy="43.5" r="1.15" fill="${SILVER}" stroke="${SILVER_D}" stroke-width=".35"/><circle cx="53.9" cy="46.6" r="1.15" fill="${SILVER}" stroke="${SILVER_D}" stroke-width=".35"/><circle cx="49" cy="43.1" r=".4" fill="#fff"/>`;
  if (kind === 'labbro') return `<path d="M62.2 73.2A2.4 2.4 0 1 1 61.6 77.4" fill="none" stroke="${SILVER_D}" stroke-width="1.2"/><path d="M62.2 73.2A2.4 2.4 0 1 1 61.6 77.4" fill="none" stroke="${SILVER}" stroke-width=".7"/>`;
  if (kind === 'helix') return `${ring(earAt - 2.4, 53, 1.9, .7)}${ring(122.4 - earAt, 53, 1.9, .7)}`;
  return '';
}
const earX = face => face === 'femminile' ? 40 : 38.4;   // the ear touches the side of the face (the feminine one is narrower)
const headItems = (a, preview) => {
  const left = earX(a.face), right = 120 - left;
  const ear = a.earring && (preview || premiumItemAllowed('earring', a.earring)) ? earringSvg(a.earring, left, 60.6, 1) + earringSvg(a.earring, right, 60.6, -1) : '';
  const pierce = a.piercing && (preview || premiumItemAllowed('piercing', a.piercing)) ? piercingSvg(a.piercing, left) : '';
  return ear + pierce;
};

// ---------- the full figure: trousers, shoes, wrist, torso (coordinates of ui/stage-art.js: feet at y = 0, hips at y = -105, shoulders at y = -200) ----------
const optionOf = (field, id) => PREMIUM_OPTIONS[field].find(item => item.id === id);
const usable = (a, field, preview) => a[field] && (preview || premiumItemAllowed(field, a[field]));
// The cut of every pair of trousers: how much the leg narrows towards the ankle (`inset`), the turn-up (`cuff`, in units), and the wide leg of the linen ones.
const CUT = Object.freeze({ 'classici-grigi': { inset: 1.8 }, 'classici-neri': { inset: 1.8 }, 'blu-notte': { inset: 1.8 }, beige: { inset: 2.6, cuff: 5 }, gessato: { inset: 1.6 }, galles: { inset: 1.2 }, cerimonia: { inset: 1.2 }, smoking: { inset: 2.8 }, lino: { inset: -.6 }, sartoriali: { inset: 2.2, cuff: 4 } });
// the trousers of a leg: a figure without the trait keeps the dark tone of its jacket (the old plain leg); a chosen one has its own cut, crease, fold at the hem and pattern
export function legSvg(a, side, fallback, { preview = false } = {}) {
  const x = side === 'l' ? -31 : 5;
  const id = usable(a, 'trousers', preview) ? a.trousers : null;
  const shoe = shoeSvg(a, x + 13, side, { preview });
  if (!id) return `<g class="st-leg st-leg-${side}">${shoe}<path d="M${x} -108H${x + 26}L${x + 23.4} -9Q${x + 13} -5.6 ${x + 2.6} -9Z" fill="${fallback}"/><path d="M${x + 13} -104V-12" stroke="${shade(fallback, .2)}" stroke-width=".9" opacity=".5"/><path d="${side === 'l' ? `M${x + 26} -108L${x + 23.4} -9H${x + 18}L${x + 20} -108Z` : `M${x} -108L${x + 2.6} -9H${x + 8}L${x + 6} -108Z`}" fill="#000" opacity=".16"/></g>`;
  const base = optionOf('trousers', id)?.color ?? fallback;
  const { inset = 1.6, cuff = 0 } = CUT[id] ?? {}, own = season('trousers', id);
  const bot = -11 - cuff, ink = shade(base, -.38), lit = shade(base, .24);
  const dir = side === 'l' ? -1 : 1;
  const hem = `M${x + inset} ${bot}H${x + 26 - inset}`;
  const body = `<path d="M${x} -108H${x + 26}L${x + 26 - inset} ${bot}H${x + inset}Z" fill="${base}"/>`;
  const clip = `<clipPath id="lg${side}${id}"><path d="M${x} -108H${x + 26}L${x + 26 - inset} ${bot}H${x + inset}Z"/></clipPath>`;
  const line = (px, extra = '') => `<path d="M${x + px} -106V${bot}" stroke="${lit}" stroke-width=".9" opacity=".5"${extra}/>`;
  let pattern = own?.trousers(id, x, side, base) ?? '';
  if (id === 'gessato') pattern = [3.5, 8, 12.5, 17, 21.5].map(px => line(px)).join('');
  else if (id === 'galles') pattern = [4, 9, 14, 19, 23].map(px => `<path d="M${x + px} -106V${bot}" stroke="${shade(base, -.3)}" stroke-width="1.1" opacity=".5"/>`).join('') + [-96, -80, -64, -48, -32, -18].map(py => `<path d="M${x} ${py}H${x + 26}" stroke="${shade(base, -.3)}" stroke-width="1.1" opacity=".5"/>`).join('') + [8.5, 17.5].map(px => `<path d="M${x + px} -106V${bot}" stroke="#b25a52" stroke-width=".7" opacity=".55"/>`).join('') + [-88, -56].map(py => `<path d="M${x} ${py}H${x + 26}" stroke="#b25a52" stroke-width=".7" opacity=".55"/>`).join('');
  else if (id === 'cerimonia') pattern = [0, 1, 2, 3, 4].map(k => `<rect x="${x + 1 + k * 5.2}" y="-108" width="2.6" height="100" fill="${shade(base, -.4)}" opacity=".6"/>`).join('');
  else if (id === 'smoking') pattern = `<rect x="${side === 'l' ? x : x + 21.5}" y="-108" width="4.5" height="100" fill="#36342E"/><rect x="${side === 'l' ? x + .4 : x + 21.9}" y="-108" width="1" height="100" fill="#6B665B" opacity=".7"/>`;
  else if (id === 'lino') pattern = [-98, -88, -78, -66, -56, -46, -36, -26, -16].map((py, k) => `<path d="M${x + 2 + (k % 3)} ${py}H${x + 24 - (k % 2) * 2}" stroke="${shade(base, -.25)}" stroke-width=".9" opacity=".32" stroke-linecap="round"/>`).join('') + `<path d="M${x + 4} -70Q${x + 13} -64 ${x + 22} -70M${x + 5} -46Q${x + 13} -41 ${x + 21} -46" stroke="${shade(base, -.25)}" stroke-width=".9" fill="none" opacity=".4"/>`;
  else if (id === 'beige') pattern = `<path d="M${x + 1} -104Q${x + 6} -96 ${x + 5.4} -88" stroke="${ink}" stroke-width=".9" fill="none" opacity=".4"/>`;
  else if (id === 'sartoriali') pattern = `<path d="M${x + 1} -104Q${x + 6} -96 ${x + 5.4} -88" stroke="${ink}" stroke-width=".9" fill="none" opacity=".45"/><path d="M${x + 3} -60H${x + 23}" stroke="${shade(base, .22)}" stroke-width=".6" opacity=".3"/>`;
  // the fold of the fabric that falls on the shoe, the inner shadow, the light on the outer edge and the crease
  const iw = 6, left = side === 'l';
  const shade2 = `<path d="M${left ? x + 26 - iw : x} -108H${left ? x + 26 : x + iw}L${left ? x + 26 - inset : x + inset + iw} ${bot}H${left ? x + 26 - inset - iw : x + inset}Z" fill="${ink}" opacity=".22"/>`;
  const crease = `<path d="M${x + 13} -104V${bot + 3}" stroke="${ink}" stroke-width=".9" opacity=".4"/><path d="M${x + 13 + dir * -1.1} -104V${bot + 3}" stroke="${lit}" stroke-width=".7" opacity=".4"/>`;
  const outer = `<path d="M${side === 'l' ? x + .8 : x + 25.2} -106V${bot - 2}" stroke="${lit}" stroke-width="1.2" opacity=".28"/>`;
  const folds = `<path d="M${x + inset + 1} ${bot - 11}Q${x + 13} ${bot - 6} ${x + 26 - inset - 1} ${bot - 11}" stroke="${ink}" stroke-width=".9" fill="none" opacity=".4"/><path d="M${x + inset + 2} ${bot - 6}Q${x + 13} ${bot - 2.6} ${x + 26 - inset - 2} ${bot - 6}" stroke="${ink}" stroke-width=".8" fill="none" opacity=".3"/>`;
  const edge = `<path d="${hem}" stroke="${ink}" stroke-width="1.6" opacity=".7"/>`;
  const turnup = cuff ? `<path d="M${x + inset - .8} ${bot}L${x + inset - .6} -11H${x + 26 - inset + .6}L${x + 26 - inset + .8} ${bot}Z" fill="${shade(base, .08)}" stroke="${ink}" stroke-width=".6"/><path d="M${x + inset} -13H${x + 26 - inset}" stroke="${lit}" stroke-width=".7" opacity=".5"/>` : '';
  const pocket = `<path d="M${side === 'l' ? x + 1 : x + 25} -106L${side === 'l' ? x + 6 : x + 20} -94" stroke="${ink}" stroke-width=".9" opacity=".45"/>`;
  return `<g class="st-leg st-leg-${side}">${shoe}${clip}${body}<g clip-path="url(#lg${side}${id})">${pattern}${shade2}${outer}</g>${crease}${folds}${pocket}${cuff ? turnup : edge}</g>`;
}
// the shoe seen from the front, a little turned outwards: a silhouette, a sole, the cap, the laces and the finish of each model. Without the trait: the dark shoe the figure always had.
function shoeSvg(a, cx, side, { preview = false } = {}) {
  const id = usable(a, 'shoes', preview) ? a.shoes : null;
  if (!id) return `<ellipse cx="${cx}" cy="-4" rx="17" ry="7" fill="#15110f"/>`;
  const color = optionOf('shoes', id)?.color ?? '#15110f';
  const ink = shade(color, -.45), lit = shade(color, .32), dir = side === 'l' ? -1 : 1;
  const sole = id === 'derby-cuoio' ? '#4a2c18' : id === 'camoscio' ? '#d8c9a8' : id === 'bicolore' ? '#5a3a24' : '#0c0a09';
  const upper = 'M-9.6 -2L9.6 -2L11.4 3.6C12.8 8.4 9.4 11.2 0 11.2C-9.4 11.2 -12.8 8.4 -11.4 3.6Z';
  const soleP = 'M-11.8 6.6C-12.6 9.8 -8.8 11.6 0 11.6C8.8 11.6 12.6 9.8 11.8 6.6L11.7 9C10.9 12.6 6.2 13.6 0 13.6C-6.2 13.6 -10.9 12.6 -11.7 9Z';
  const seam = (d, c = lit, w = .8, o = .75) => `<path d="${d}" stroke="${c}" stroke-width="${w}" fill="none" stroke-linecap="round" opacity="${o}"/>`;
  const laces = (open = false) => [-1, 1.2, 3.4].map((py, k) => `<path d="M${-3.8 - (open ? k * .6 : 0)} ${py}H${3.8 + (open ? k * .6 : 0)}" stroke="${id === 'bicolore' ? '#efe6d2' : lit}" stroke-width="1" stroke-linecap="round"/>`).join('') + `<path d="M-.6 -2.2L0 4.2L.6 -2.2" stroke="${ink}" stroke-width=".7" fill="none" opacity=".6"/>`;
  const cap = seam('M-9.4 5.4Q0 .8 9.4 5.4');
  const shine = (o = .5) => `<ellipse cx="${-3.4 * dir * -1 * -1}" cy="7.4" rx="4.8" ry="1.5" fill="#fff" opacity="${o}" transform="rotate(${-8 * dir} 0 7.4)"/>`;
  let detail = season('shoes', id)?.shoes(id, seam, laces) ?? '';
  if (id === 'classiche-nere' || id === 'marroni') detail = cap + laces() + shine(.3) + seam('M-11 9.4Q0 12.4 11 9.4', lit, .6, .5);
  else if (id === 'mocassini') detail = seam('M-8.6 4.2Q0 -1 8.6 4.2', lit, .9) + `<path d="M-7 .6Q0 4.2 7 .6" stroke="${lit}" stroke-width=".8" fill="none" opacity=".7"/><rect x="-2.9" y="1" width="5.8" height="2.2" rx="1" fill="#c9a24a" stroke="#8e6f26" stroke-width=".4"/><circle cx="-1.2" cy="2.1" r=".5" fill="#8e6f26"/><circle cx="1.2" cy="2.1" r=".5" fill="#8e6f26"/>` + shine(.32);
  else if (id === 'oxford-lucide') detail = cap + `<path d="M-4.4 -1.4L-1 3.8M4.4 -1.4L1 3.8" stroke="${lit}" stroke-width=".8" opacity=".7"/>` + [-.4, 1.6, 3.6].map(py => `<path d="M-3.4 ${py}H3.4" stroke="#cfd3dc" stroke-width=".9" stroke-linecap="round" opacity=".75"/>`).join('') + shine(.7) + `<path d="M-8.8 .8Q-6 -.6 -3 -.6" stroke="#fff" stroke-width="1.3" fill="none" opacity=".6" stroke-linecap="round"/>`;
  else if (id === 'stringate-bordeaux') detail = cap + [-7, -4.2, -1.4, 1.4, 4.2, 7].map(px => `<circle cx="${px}" cy="${(5.1 - 4.1 * Math.cos(px / 9.4 * Math.PI / 2) * 1).toFixed(1)}" r=".5" fill="${lit}"/>`).join('') + `<path d="M-6.4 1.4Q0 -2.6 6.4 1.4" stroke="${lit}" stroke-width=".7" fill="none" opacity=".7"/>` + laces() + shine(.26);
  else if (id === 'derby-cuoio') detail = cap + `<path d="M-10.6 8.8Q0 12 10.6 8.8" stroke="#e8c79a" stroke-width=".7" stroke-dasharray="1.6 1.2" fill="none" opacity=".8"/>` + laces(true) + shine(.3);
  else if (id === 'vernice') detail = `<path d="M-2.8 .2L0 1.8L2.8 .2V3.6L0 1.8L-2.8 3.6Z" fill="${shade(color, .22)}" stroke="${lit}" stroke-width=".4"/><ellipse cx="${-3 * dir * -1 * -1}" cy="6.4" rx="6" ry="2" fill="#fff" opacity=".6" transform="rotate(${-8 * dir} 0 6.4)"/><path d="M-9 1.6Q-6.5 -.8 -2.6 -.8" stroke="#fff" stroke-width="1.4" fill="none" opacity=".7" stroke-linecap="round"/>`;
  else if (id === 'bicolore') detail = `<path d="M-9.6 5.6Q0 .6 9.6 5.6C10.8 8.8 8.2 11.2 0 11.2C-8.2 11.2 -10.8 8.8 -9.6 5.6Z" fill="#6a4429"/><path d="M-9.6 5.6Q0 .6 9.6 5.6" stroke="#efe6d2" stroke-width=".8" fill="none"/>${[-6, -3, 0, 3, 6].map(px => `<circle cx="${px}" cy="${(6.8 - Math.abs(px) * .08).toFixed(1)}" r=".4" fill="#efe6d2"/>`).join('')}` + laces() + shine(.18);
  else if (id === 'camoscio') detail = Array.from({ length: 14 }, (_, k) => `<circle cx="${(-8 + ((k * 37) % 17)).toFixed(1)}" cy="${(-.4 + ((k * 53) % 11)).toFixed(1)}" r=".45" fill="${lit}" opacity=".5"/>`).join('') + seam('M-9.4 5.4Q0 .8 9.4 5.4', '#c6d6ee', .7, .6) + laces();
  return `<g transform="translate(${cx} -16) rotate(${dir * 6}) scale(1.26)"><path d="${upper}" fill="${color}"/>${detail}<path d="${soleP}" fill="${sole}"/><path d="M-11.4 6.6C-12 9 -8.6 10.6 0 10.6C8.6 10.6 12 9 11.4 6.6" stroke="${lit}" stroke-width=".4" fill="none" opacity=".35"/></g>`;
}
// what sits on the left wrist (x is the x of the arm): watches with a case, a dial, hands and a crown; bracelets with links, a clasp or a weave. Everything is centred on the wrist, below the cuff of the sleeve.
export function wristSvg(a, x, { preview = false } = {}) {
  const id = usable(a, 'wrist', preview) ? a.wrist : null;
  if (!id) return '';
  const c = x + 10, y = -108.5, w = 19;
  const dial = (face, ink, rim, lit) => `<circle cx="${c}" cy="${y}" r="6.6" fill="${rim}"/><circle cx="${c}" cy="${y}" r="5.4" fill="${face}"/>${[0, 90, 180, 270].map(d => { const r = d * Math.PI / 180; return `<path d="M${(c + 4.2 * Math.sin(r)).toFixed(2)} ${(y - 4.2 * Math.cos(r)).toFixed(2)}L${(c + 5 * Math.sin(r)).toFixed(2)} ${(y - 5 * Math.cos(r)).toFixed(2)}" stroke="${ink}" stroke-width=".7"/>`; }).join('')}<path d="M${c} ${y}V${y - 3.4}M${c} ${y}L${c + 2.4} ${y + 1.4}" stroke="${ink}" stroke-width=".9" stroke-linecap="round"/><circle cx="${c}" cy="${y}" r=".7" fill="${ink}"/><path d="M${c - 4} ${y - 2.4}A4.6 4.6 0 0 1 ${c - 1} ${y - 4.6}" stroke="${lit}" stroke-width=".8" fill="none" opacity=".7" stroke-linecap="round"/><rect x="${c + 6.4}" y="${y - 1.2}" width="1.6" height="2.4" rx=".6" fill="${rim}"/>`;
  const strap = (fill, edge, stitch) => `<rect x="${x + 1}" y="${y - 4.2}" width="${w - 1}" height="8.4" rx="1.6" fill="${fill}" stroke="${edge}" stroke-width=".6"/>${stitch ? `<path d="M${x + 2.4} ${y - 3}H${x + w - 1.4}M${x + 2.4} ${y + 3}H${x + w - 1.4}" stroke="${stitch}" stroke-width=".5" stroke-dasharray="1.5 1.1"/>` : ''}`;
  if (isPassItem('wrist', id)) return season('wrist', id)?.wrist(id, x, y, dial, strap) ?? '';
  if (id === 'orologio-classico') return strap('#2D2B26', '#0f1014', '#7C776A') + dial('#f4f1ea', '#1c1d22', '#bfc4cf', '#fff');
  if (id === 'orologio-oro') return strap('#d9bb6a', '#8e7440', null) + [-5, -2.5, 0, 2.5, 5].map(k => `<path d="M${x + 1.2} ${y + k}H${x + w - .4}" stroke="#8e7440" stroke-width=".35" opacity=".6"/>`).join('') + `<path d="M${x + 1.6} ${y - 3.8}H${x + w - 1}" stroke="#f6e3a4" stroke-width=".6" opacity=".7"/>` + dial('#fbf3d8', '#6b5320', '#caa745', '#fff');
  if (id === 'cronografo') return strap('#6a4528', '#3a2412', '#d8b98a') + `<circle cx="${c}" cy="${y}" r="7" fill="#c9ced8"/><circle cx="${c}" cy="${y}" r="6.1" fill="#1d2129"/><circle cx="${c - 2.4}" cy="${y + .2}" r="1.7" fill="none" stroke="#d9bb6a" stroke-width=".5"/><circle cx="${c + 2.4}" cy="${y + .2}" r="1.7" fill="none" stroke="#d9bb6a" stroke-width=".5"/><circle cx="${c}" cy="${y - 2.8}" r="1.2" fill="none" stroke="#d9bb6a" stroke-width=".45"/><path d="M${c} ${y + 1}L${c + 2} ${y - 2.4}" stroke="#f0cf85" stroke-width=".7" stroke-linecap="round"/><path d="M${c - 4.4} ${y - 3.6}A5.6 5.6 0 0 1 ${c - 1.2} ${y - 5.8}" stroke="#fff" stroke-width=".7" fill="none" opacity=".6" stroke-linecap="round"/><rect x="${c + 6.8}" y="${y - 2.6}" width="1.8" height="1.8" rx=".5" fill="#c9ced8"/><rect x="${c + 6.8}" y="${y + .8}" width="1.8" height="1.8" rx=".5" fill="#c9ced8"/>`;
  if (id === 'filo-nero') return `<rect x="${x + 1}" y="${y - 2.4}" width="${w - 1}" height="2" rx="1" fill="#17181c"/><rect x="${x + 1}" y="${y + .8}" width="${w - 1}" height="2" rx="1" fill="#17181c"/><path d="M${x + 1.4} ${y - 1.8}H${x + w - .6}M${x + 1.4} ${y + 1.4}H${x + w - .6}" stroke="#565249" stroke-width=".4"/><circle cx="${c + 1}" cy="${y - .2}" r="2" fill="#c9a24a" stroke="#8e6f26" stroke-width=".4"/><circle cx="${c + .4}" cy="${y - .8}" r=".6" fill="#f6e3a4"/><path d="M${c + 2.6} ${y + .8}Q${c + 5} ${y + 3.6} ${c + 4} ${y + 6}" stroke="#17181c" stroke-width=".8" fill="none" stroke-linecap="round"/>`;
  if (id === 'bracciale-argento') return `<rect x="${x + .6}" y="${y - 3.4}" width="${w}" height="6.8" rx="3.2" fill="#aeb5c4"/><rect x="${x + .8}" y="${y - 3}" width="${w - .4}" height="5.8" rx="2.8" fill="#dfe3ec"/><path d="M${x + 2} ${y - 1.8}H${x + w - 1}" stroke="#fff" stroke-width="1" opacity=".8" stroke-linecap="round"/><path d="M${x + 2} ${y + 1.8}H${x + w - 1}" stroke="#9F9B8F" stroke-width=".6" opacity=".7"/><rect x="${c - 2.4}" y="${y - 3.6}" width="4.8" height="7.2" rx="1.2" fill="#c3c9d6" stroke="#9F9B8F" stroke-width=".5"/><circle cx="${c}" cy="${y}" r=".9" fill="#9F9B8F"/>`;
  if (id === 'bracciale-tricolore') { const wd = (w - 1.2) / 3; return `<rect x="${x + 1}" y="${y - 3.6}" width="${w - .6}" height="7.2" rx="1.6" fill="#17181c"/>` + [['#2f9462', 0], ['#f3efe4', 1], ['#cf4a3a', 2]].map(([f, k]) => `<rect x="${(x + 1.6 + k * wd).toFixed(2)}" y="${y - 3}" width="${wd.toFixed(2)}" height="6" fill="${f}"/>`).join('') + Array.from({ length: 9 }, (_, k) => `<path d="M${x + 1.6 + k * 2} ${y - 3}L${x + 2.4 + k * 2} ${y + 3}" stroke="#000" stroke-width=".3" opacity=".22"/>`).join('') + `<circle cx="${x + w - 1.6}" cy="${y}" r="1.4" fill="#c9a24a" stroke="#8e6f26" stroke-width=".4"/>`; }
  return '';
}
// Where each hat meets the hair (a diadem rests on the hair and hides nothing; a crown keeps what stands inside it).
const HAT_EDGE = Object.freeze({ coppola: 31, 'berretto-lana': 33, borsalino: 30, cilindro: 30, cappellino: 33, 'berretto-ufficiale': 31, basco: 32, feluca: 28, corona: 21 });
// The headwear on the head (the units of the head: crown of the skull at y = 24, temples at x = 39 and 81): drawn over the hair and the glasses.
export function headwearSvg(id) {
  if (isPassItem('headwear', id)) return season('headwear', id)?.headwear(id) ?? '';
  if (id === 'coppola') return `<path d="M35.6 35Q34 19 60 17Q86 19 84.4 35Q60 28 35.6 35Z" fill="#6b5a45"/><path d="M60 17.4V30M46 20Q49 26 48 31.6M74 20Q71 26 72 31.6" stroke="#857158" stroke-width=".9" fill="none" opacity=".7"/><circle cx="60" cy="17.6" r="1.8" fill="#857158"/><path d="M39.6 34Q60 26.4 80.4 34Q81 38.6 60 39.6Q39 38.6 39.6 34Z" fill="#54462f"/>`;
  if (id === 'berretto-lana') return `<path d="M38 38Q37 13 60 13Q83 13 82 38Z" fill="#8a2f2f"/><rect x="37" y="31" width="46" height="8" rx="3" fill="#6f2323"/>${[44, 50, 56, 62, 68, 74].map(x => `<path d="M${x} 32V38" stroke="#5a1c1c" stroke-width=".8"/>`).join('')}<circle cx="60" cy="11" r="5" fill="#e8e2d0"/>`;
  if (id === 'borsalino') return `<ellipse cx="60" cy="33" rx="29" ry="5.4" fill="#2e2826"/><path d="M44 32L46 15Q60 9 74 15L76 32Z" fill="#3a3330"/><path d="M53 12Q60 17 67 12" stroke="#2a2422" stroke-width="1.4" fill="none"/><rect x="44.6" y="26" width="30.8" height="5" fill="#141110"/>`;
  if (id === 'cilindro') return `<ellipse cx="60" cy="33" rx="25" ry="4.6" fill="#0f0f11"/><rect x="46" y="4" width="28" height="29" rx="2" fill="#18181b"/><ellipse cx="60" cy="4.4" rx="14" ry="2.6" fill="#2C2A25"/><rect x="46" y="25" width="28" height="5" fill="#46433B"/>`;
  if (id === 'cappellino') return `<path d="M38 38Q36 17 60 16Q84 17 82 38Q60 33 38 38Z" fill="#2b4f9a"/><path d="M60 17V35" stroke="#1f3a63" stroke-width="1" opacity=".55"/><path d="M49 19Q55 33 53 35M71 19Q65 33 67 35" stroke="#1f3a63" stroke-width=".8" fill="none" opacity=".45"/><circle cx="60" cy="16.6" r="2" fill="#3a63b4"/><path d="M40 37Q60 30 80 37Q78 44 60 45Q42 44 40 37Z" fill="#1f3a63"/><path d="M44 38Q60 33 76 38" stroke="#3a63b4" stroke-width="1" fill="none" opacity=".7"/>`;
  if (id === 'berretto-ufficiale') return `<path d="M36 30Q38 16 60 15Q82 16 84 30L80 35H40Z" fill="#3b4a35"/><rect x="40" y="29" width="40" height="6" fill="#1f261c"/><path d="M40 29H80" stroke="${GOLD}" stroke-width="1"/><path d="M40 35Q60 43 80 35L79 38Q60 46 41 38Z" fill="#111214"/><circle cx="60" cy="23" r="3.6" fill="${GOLD}"/><path d="M57 23H63M60 20V26" stroke="#8e6f26" stroke-width=".8"/>`;
  if (id === 'basco') return `<path d="M36.6 35Q34 19 58 16.4Q88 15 91 27Q91 33.6 83.4 35Q60 29 36.6 35Z" fill="#7a1f2b"/><path d="M36.8 35.4Q60 28.6 83.2 35.4L82.6 38Q60 32 37.4 38Z" fill="#4c111b"/><circle cx="47" cy="28.4" r="3.4" fill="${GOLD}" stroke="#8e6f26" stroke-width=".5"/>`;
  if (id === 'feluca') return `<path d="M26 33Q60 2 94 33Q60 25 26 33Z" fill="#141416"/><path d="M26 33Q60 25 94 33" stroke="${GOLD}" stroke-width="1.4" fill="none"/><circle cx="60" cy="20" r="4.4" fill="#2f9462"/><circle cx="60" cy="20" r="3" fill="#f4efe4"/><circle cx="60" cy="20" r="1.6" fill="#cf4a3a"/>`;
  if (id === 'diadema') return `<path d="M43 31Q60 19 77 31L75 34Q60 24 45 34Z" fill="${GOLD}" stroke="#8e6f26" stroke-width=".5"/><path d="M52 25L54 20L56 24M58 23L60 16L62 23M64 24L66 20L68 25" fill="${GOLD}" stroke="#8e6f26" stroke-width=".5"/><circle cx="60" cy="22" r="1.6" fill="#9fc3ff"/><circle cx="53.6" cy="25.6" r="1" fill="#f4efe4"/><circle cx="66.4" cy="25.6" r="1" fill="#f4efe4"/>`;
  if (id === 'corona') return `<path d="M42 35V19L50 26L55 15L60 22L65 15L70 26L78 19V35Z" fill="${GOLD}" stroke="#8e6f26" stroke-width=".7"/><rect x="41" y="30" width="38" height="6" rx="1.4" fill="#c79f45" stroke="#8e6f26" stroke-width=".6"/><circle cx="50" cy="33" r="1.6" fill="#c23b32"/><circle cx="60" cy="33" r="1.8" fill="#2b4f9a"/><circle cx="70" cy="33" r="1.6" fill="#2f9462"/><path d="M60 22V9M56.5 12.5H63.5" stroke="${GOLD}" stroke-width="2"/>`;
  return '';
}
// the front of the jacket below the bust (the torso of the stage): the lapels carry on, the pockets, the hem and what is special about each outfit
export function torsoSvg(a, jacket, { preview = false } = {}) {
  const worn = usable(a, 'accessory', preview) && accessoryShows(a.outfit, a.accessory) ? a.accessory : null, art = season('outfit', usable(a, 'outfit', preview) ? a.outfit : null);
  return (art ? art.torso(a.outfit, jacket) : torsoOf(a, jacket, preview)) + (season('accessory', worn)?.accessoryTorso(worn) ?? '');
}
function torsoOf(a, jacket, preview) {
  const id = usable(a, 'outfit', preview) ? a.outfit : null;
  const base = `<path d="M-48 -167L-44 -104 44 -104 48 -167Z" fill="${jacket}"/><path d="M-44 -108H44" stroke="${shade(jacket, -0.5)}" stroke-width="5"/>`;
  // (the bust ends at y = -167: seams, buttons, stripes and sashes start there with the same x, the same size and the same slope, so that the figure wears one jacket and not two halves)
  const stud = (x, y, f = '#d9bb6a') => `<circle cx="${x}" cy="${y}" r="1.9" fill="${f}" stroke="${shade(f, -.35)}" stroke-width=".35"/>`;
  const rows = (xs, ys, f) => ys.map(y => xs.map(x => stud(x, y, f)).join('')).join('');
  const seam = `<path d="M0 -167V-106" stroke="${shade(jacket, -.35)}" stroke-width="1"/>`;
  const flaps = `<path d="M-38 -128H-20M20 -128H38" stroke="${shade(jacket, -.4)}" stroke-width="2.4" stroke-linecap="round"/><path d="M-38 -126H-20M20 -126H38" stroke="${shade(jacket, .22)}" stroke-width=".7" opacity=".6"/>`;
  const hip = `<path d="M-44 -104Q0 -99 44 -104" stroke="${shade(jacket, -.5)}" stroke-width="2" fill="none"/>`;
  const front = `<path d="M14 -167V-106" stroke="${shade(jacket, .2)}" stroke-width=".9" opacity=".7"/>`;
  if (!id) return base + seam + rows([0], [-160, -142], shade(jacket, -.45)) + flaps;
  if (id === 'doppiopetto') return base + front + rows([-9, 9], [-158, -138]) + flaps + hip;
  if (id === 'gessato') return base + Array.from({ length: 11 }, (_, i) => -40 + i * 8).map(x => `<path d="M${x} -167V-106" stroke="#c9d0dd" stroke-width=".7" opacity=".42"/>`).join('') + seam + rows([0], [-160, -142], '#1a1d25') + flaps + hip;
  if (id === 'presidenziale') return base + seam + rows([0], [-160, -144, -128]) + `<path d="M-38 -128H-20M20 -128H38" stroke="#d9bb6a" stroke-width="1.4" stroke-linecap="round"/><path d="M-44 -108H44" stroke="#d9bb6a" stroke-width="2.4"/>` + hip;
  if (id === 'cerimonia') return base + `<path d="M-6 -167C-8 -142 -20 -120 -36 -104H36C20 -120 8 -142 6 -167Z" fill="${shade(jacket, -.4)}"/><path d="M-6 -167C-7 -150 -10 -138 -14 -130L0 -122L14 -130C10 -138 7 -150 6 -167Z" fill="#b9bcc4"/><path d="M-6 -167C-8 -142 -20 -120 -36 -104M6 -167C8 -142 20 -120 36 -104" stroke="${shade(jacket, .22)}" stroke-width="1.2" fill="none"/>` + rows([0], [-159, -147, -135], '#7B7568');
  if (id === 'fascia') return base + seam + rows([0], [-142], shade(jacket, -.45)) + flaps + `<clipPath id="tsash"><path d="M-48 -167L-44 -104 44 -104 48 -167Z"/></clipPath><g clip-path="url(#tsash)"><g transform="translate(-60 -291)">${sashBands(58.14, 124, 6, 0.71, 70)}</g></g>`;
  if (id === 'smoking') return base + seam + rows([0], [-160], '#0b0c10') + `<path d="M-38 -128H-20M20 -128H38" stroke="${shade(jacket, .3)}" stroke-width="2" stroke-linecap="round"/>` + hip;
  if (id === 'diplomatico') return base + seam + rows([0], [-160, -142], '#d7dae2') + flaps + hip;
  if (id === 'chiaro') return base + `<path d="M14 -167V-106" stroke="${shade(jacket, -.2)}" stroke-width=".9" opacity=".7"/>` + rows([-9, 9], [-158, -138], '#8a6a43') + `<path d="M-38 -128H-20M20 -128H38" stroke="${shade(jacket, -.25)}" stroke-width="2" stroke-linecap="round"/>` + hip;
  if (id === 'giacca-presidenziale') return base + `<path d="M0 -167V-106" stroke="${shade(jacket, .2)}" stroke-width=".9"/>` + rows([-9, 9], [-161, -148, -135, -122]) + `<path d="M-48 -167L-44 -104M48 -167L44 -104" stroke="#d9bb6a" stroke-width="1.1" opacity=".8"/>` + flaps + hip;
  if (id === 'alta-uniforme') return base + `<path d="M0 -167V-106" stroke="${shade(jacket, -.35)}" stroke-width="1"/>` + rows([-6, 6], [-161, -149, -137, -125]) + `<path d="M-44 -109H44" stroke="#a3262f" stroke-width="5"/><path d="M-44 -112H44" stroke="#d9bb6a" stroke-width="1.2"/><rect x="-5" y="-113" width="10" height="8" rx="1.4" fill="#d9bb6a" stroke="#8e7440" stroke-width=".6"/>` + flaps;
  if (id === 'manto-sovrano') return `<path d="M-48 -167L-60 -92H60L48 -167Z" fill="${jacket}"/><path d="M-34 -167L-42 -98M34 -167L42 -98" stroke="${shade(jacket, -.3)}" stroke-width="1.4" opacity=".8"/><path d="M-6 -167H6V-96H-6Z" fill="#f4efe4"/><path d="M-60 -95H60" stroke="#f4efe4" stroke-width="8"/>` + ermine([[2.6, -160], [-2.6, -150], [2.6, -140], [-2.6, -130], [2.6, -120], [-2.6, -110], [-50, -95], [-36, -95], [-22, -95], [22, -95], [36, -95], [50, -95]]);
  if (id === 'abito-di-corte') return `<path d="M-48 -167L-44 -108Q-74 -40 -70 -6H70Q74 -40 44 -108L48 -167Z" fill="${jacket}"/><path d="M-30 -100Q-40 -50 -36 -8M0 -104V-8M30 -100Q40 -50 36 -8" stroke="${shade(jacket, -.12)}" stroke-width="1.2" fill="none" opacity=".7"/><path d="M-70 -8H70" stroke="#c9a24a" stroke-width="2"/><clipPath id="tsashb"><path d="M-48 -167L-44 -106H44L48 -167Z"/></clipPath><g clip-path="url(#tsashb)"><g transform="translate(-60 -291)">${BLUE_SASH(58.14, 124, 64)}</g></g><path d="M-44 -107H44" stroke="${shade(jacket, -.2)}" stroke-width="2"/>` + `<circle cx="38" cy="-110" r="3.4" fill="#d9bb6a" stroke="#8e7440" stroke-width=".5"/>`;
  if (id === 'sartoriale') return base + seam + rows([0], [-160, -142], '#17120f') + `<path d="M-38 -128H-20M20 -128H38" stroke="#17120f" stroke-width="2.6" stroke-linecap="round"/>` + hip;
  return base;
}
// The colours of the avatar for the figure that is drawn around it (skin, hair, jacket). An outfit in use brings its own jacket colour; the trousers and the shoes follow their own traits.
export function avatarColors(input, { preview = false } = {}) {
  const a = normalizeAvatar(input);
  const outfit = a.outfit && (preview || premiumItemAllowed('outfit', a.outfit)) ? PREMIUM_OPTIONS.outfit.find(item => item.id === a.outfit)?.color : null;
  return { skin: colorOf('skin', a.skin), hair: colorOf('hair', a.hair), jacket: outfit ?? colorOf('jacket', a.jacket) };
}
export function avatarParts(input, uid, { expression = null, preview = false } = {}) {
  const a = normalizeAvatar(expression ? { ...input, expression } : input);
  const skin = colorOf('skin', a.skin), hair = colorOf('hair', a.hair), jacket = colorOf('jacket', a.jacket), iris = colorOf('eyes', a.eyes);
  const skinShade = shade(skin, -0.16), hairShade = shade(hair, -0.28);
  const back = HAIR_BACK[a.hairstyle] ? (HAIR_BACK[a.hairstyle].startsWith('<') ? HAIR_BACK[a.hairstyle] : `<path d="${HAIR_BACK[a.hairstyle]}"/>`) : '';
  const frontPath = HAIR_FRONT[a.hairstyle];
  const front = frontPath.startsWith('<') ? frontPath : `<path d="${frontPath}" fill-rule="evenodd"${a.hairstyle === 'rasato' ? ' opacity=".6"' : ''}/>`;
  // Under a hat the hair is pressed: what would come out above its edge (a bun, a crest, the volume of an afro) is not drawn. The lower part of the hair, on the sides and behind, stays as it is.
  const edge = usable(a, 'headwear', preview) ? isPassItem('headwear', a.headwear) ? season('headwear', a.headwear)?.HAT_EDGES[a.headwear] ?? 31 : HAT_EDGE[a.headwear] : null;
  const pressed = content => edge && content ? `<g clip-path="url(#${uid}-h)">${content}</g>` : content;
  const lips = a.face === 'femminile' ? '#b4574f' : shade(skin, -0.32);
  const u = unitOf(a.shape);
  const defs = `<defs><clipPath id="${uid}-c"><circle cx="60" cy="60" r="58"/></clipPath><linearGradient id="${uid}-b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a3a52"/><stop offset="1" stop-color="#0f1a2b"/></linearGradient>${edge ? `<clipPath id="${uid}-h"><path d="M20 124V${edge + 11}Q24 ${edge + 1} 37 ${edge}H83Q96 ${edge + 1} 100 ${edge + 11}V124Z"/></clipPath>` : ''}</defs>`;
  const open = `<ellipse class="av-mouth-open" cx="60" cy="71.4" rx="5.4" ry="3.6" fill="#3a1713" stroke="${lips}" stroke-width="1" opacity="0"/>`;
  const figure = `<g class="av-body">${wrap(pressed(`<g fill="${hair}">${back}</g>`), u && aboutX(u.width))}`
    + `<path d="M53 76h14v22H53z" fill="${skinShade}"/>`
    + bodyFor(a, jacket, uid, preview)
    + `</g><g class="av-head">${u ? `<g transform="${aboutX(u.width)}">` : ''}`
    + `<circle cx="${earX(a.face)}" cy="56" r="4.4" fill="${skinShade}"/><circle cx="${120 - earX(a.face)}" cy="56" r="4.4" fill="${skinShade}"/>`
    + wrap(`<path d="${HEADS[a.face]}" fill="${skin}"/>`, u && `translate(0 24) scale(1 ${u.chin.toFixed(3)}) translate(0 -24)`)
    + `<path d="M60 56L58.4 62.4Q60 63.4 61.6 62.4Z" fill="${skinShade}" opacity=".8"/>`
    + `<g class="av-eyes">${eyes(a.face, hairShade, iris, u)}</g><g class="av-brows">${brows(a.face, a.expression, hair, u)}</g>`
    + wrap(beard(a.beard, hair), u && `translate(0 24) scale(1 ${u.chin.toFixed(3)}) translate(0 -24)`)
    // (the mouth is drawn over the beard: a beard never hides it)
    + wrap(`<g class="av-mouth">${mouth(a.face, a.expression, lips, skinShade)}</g>${open}`, u && aboutX(u.mouth))
    + moustache(a.moustache, hair, ['completa', 'lunga'].includes(a.beard))
    + pressed(`<g fill="${hair}">${front}</g>`)
    + headItems(a, preview)
    + glasses(a.glasses, u)
    + (usable(a, 'headwear', preview) ? headwearSvg(a.headwear) : '')
    + `${u ? '</g>' : ''}</g>`;
  return { defs, figure, avatar: a };
}

// The portrait of the player where the player is shown (the home, the profile, the Chamber): the illustrated avatar of the character — also when it was made from a photo (ui/photo-avatar.js turns
// the photo into the choices of the avatar; no photographic image is ever shown in its place).
export function playerPortrait(player, { size = 96, label = '' } = {}) {
  return avatarSvg(avatarOf(player), { size, label });
}
