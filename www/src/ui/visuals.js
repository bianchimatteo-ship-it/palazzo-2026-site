// The icons. Every glyph is drawn here; the four resources of the game (`res:funds`, `res:capital`, `res:prep`, `res:treasury`) are the small Blender pictures of the registry (data/assets.js), the same on every page.
import { ASSETS, RESOURCE_ASSET, assetUrl, resourceOfText } from '../data/assets.js?v=20261226-2';
const PATHS = Object.freeze({
  calendar: 'M5 5h14v15H5z M5 10h14 M9 3v4 M15 3v4 M9 14h.01 M12 14h.01 M15 14h.01 M9 17h.01 M12 17h.01',
  check: 'M4.5 12.5l5 5 10-11', duel: 'M5 4l9.5 9.5 M19 4L9.5 13.5 M12 16l3 3 M9 13l-3 3 M4 18l2 2 M20 18l-2 2', spark: 'M12 3v5 M12 16v5 M3 12h5 M16 12h5 M6 6l3 3 M15 15l3 3 M18 6l-3 3 M9 15l-3 3',
  building: 'M5 21V5l7-2v18 M12 8l7 2v11 M3 21h18 M8 8v.01 M8 12v.01 M8 16v.01 M15.5 13v.01 M15.5 17v.01', scroll: 'M7 4h11v13a3 3 0 0 1-3 3H6a2 2 0 0 0 2-2V6a2 2 0 1 0-4 0v2h4 M11 9h4 M11 13h4', comitato: 'M8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z M2.5 19a5.5 5.5 0 0 1 11 0 M16 11a2.5 2.5 0 1 0 0-5 M16 14a5 5 0 0 1 5.5 5',
  // the megaphone stands for a public word: a rally, a protest, a post
  megaphone: 'M3 11v2a1 1 0 0 0 1 1h2l5 4V6L6 10H4a1 1 0 0 0-1 1Z M15 9a3 3 0 0 1 0 6 M18 6a7 7 0 0 1 0 12',
  storm: 'M7 16a4 4 0 1 1 .6-7.95A5 5 0 0 1 17 9a3.5 3.5 0 0 1 0 7 M12 13l-2 4h3l-2 4',
  scandal: 'M11 18a7 7 0 1 1 0-14 7 7 0 0 1 0 14Z M20 20l-4-4 M11 8v4 M11 14.5h.01',
  media: 'M4 7h16v11H4z M9 3l3 4 3-4 M8 21h8',
  mic: 'M12 3a3 3 0 0 1 3 3v5a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3Z M6 11a6 6 0 0 0 12 0 M12 17v4 M9 21h6',
  link: 'M10 14a4 4 0 0 0 5.6 0l3-3a4 4 0 0 0-5.6-5.6l-1 1 M14 10a4 4 0 0 0-5.6 0l-3 3a4 4 0 0 0 5.6 5.6l1-1',
  unlink: 'M9 15l-1.5 1.5a3.5 3.5 0 0 1-5-5L4 10 M15 9l1.5-1.5a3.5 3.5 0 0 1 5 5L20 14 M8 8 6 6 M16 16l2 2',
  ballot: 'M5 4h14v17H5z M8 8l1.5 1.5L12 7 M8 14l1.5 1.5L12 13 M14 9h2 M14 15h2',
  money: 'M12 3c4.4 0 8 1.3 8 3s-3.6 3-8 3-8-1.3-8-3 3.6-3 8-3Z M4 6v6c0 1.7 3.6 3 8 3s8-1.3 8-3V6 M4 12v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6',
  factory: 'M3 21V10l6 4V10l6 4V6h6v15z M7 17h2 M12 17h2 M17 17h2',
  dome: 'M3 21h18 M5 21v-8 M19 21v-8 M9 21v-8 M15 21v-8 M4 13h16 M6 13a6 6 0 0 1 12 0 M12 4v3',
  ministry: 'M3 21h18 M4 10h16 M12 3 3 8h18z M6 10v9 M10 10v9 M14 10v9 M18 10v9',
  crown: 'M3 18h18 M4 18 3 7l5 4 4-6 4 6 5-4-1 11',
  bag: 'M5 8h14l-1 12H6z M9 8V6a3 3 0 0 1 6 0v2',
  star: 'm12 3 2.6 5.6 6 .7-4.5 4.1 1.3 6-5.4-3.1-5.4 3.1 1.3-6L3.4 9.3l6-.7z',
  layers: 'm12 3 9 4.6-9 4.6-9-4.6z M3 12.200l9 4.600 9-4.600 M3 16.600l9 4.600 9-4.600',
  flag: 'M5 21V4 M5 4h11l-2 4 2 4H5',
  chart: 'M4 19V5 M4 19h17 M8 15l4-4 3 2 5-6',
  leaf: 'M5 19c0-8 5-14 15-14 0 10-6 15-14 15 M5 19l7-7',
  book: 'M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z M4 21V5 M9 7h6',
  cross: 'M9 3h6v6h6v6h-6v6H9v-6H3V9h6z',
  shield: 'M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z M9 12l2 2 4-4',
  bridge: 'M3 18h18 M3 12h18 M6 12v6 M18 12v6 M3 12c3-4 15-4 18 0 M12 9v9',
  scales: 'M12 3v18 M8 21h8 M5 7h14 M5 7l-3 6a3 3 0 0 0 6 0z M19 7l-3 6a3 3 0 0 0 6 0z',
  heart: 'M12 20s-7-4.4-9-9a5 5 0 0 1 9-3 5 5 0 0 1 9 3c-2 4.6-9 9-9 9Z',
  briefcase: 'M4 8h16v11H4z M9 8V5h6v3 M4 13h16',
  users: 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z M2 21a7 7 0 0 1 14 0 M17 11a3 3 0 1 0 0-6 M22 21a5 5 0 0 0-5-5',
  user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z M5 21a7 7 0 0 1 14 0',
  town: 'M3 21h18 M5 21V10l7-5 7 5v11 M9 21v-5h6v5 M12 5V2 M12 2h3v2h-3',
  energy: 'M13 2 4 14h7l-1 8 9-12h-7z',
  globe: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z M3 12h18 M12 3c3 3.2 3 14.8 0 18 M12 3c-3 3.2-3 14.8 0 18',
  alert: 'M12 3 2 20h20z M12 10v4 M12 17h.01',
  split: 'M6 3v6a6 6 0 0 0 6 6 6 6 0 0 0 6-6V3 M12 15v6',
  law: 'M6 3h9l4 4v14H6z M14 3v5h5 M9 13h6 M9 17h4',
  pin: 'M12 21s-7-6.2-7-12a7 7 0 0 1 14 0c0 5.8-7 12-7 12Z M12 11a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z',
  trophy: 'M8 21h8 M12 17v4 M7 4h10v5a5 5 0 0 1-10 0z M7 6H4a3 3 0 0 0 3 4 M17 6h3a3 3 0 0 1-3 4',
  route: 'M6 20a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z M18 8a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z M8 18h4a3 3 0 0 0 3-3V9a3 3 0 0 1 3-3',
  trendUp: 'M3 17l6-6 4 4 8-8 M15 7h6v6',
  trendDown: 'M3 7l6 6 4-4 8 8 M15 17h6v-6',
  steady: 'M3 12h16 M15 8l4 4-4 4',
  wallet: 'M4 7h15a1 1 0 0 1 1 1v11H5a1 1 0 0 1-1-1z M4 7l11-4 1 4 M16 13h4',
  map: 'M9 4 3 6v14l6-2 6 2 6-2V4l-6 2z M9 4v14 M15 6v14',
  news: 'M4 5h13v14H6a2 2 0 0 1-2-2z M17 9h3v8a2 2 0 0 1-2 2 M7 9h7 M7 13h7 M7 16h4',
  target: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z M12 12h.01',
  lock: 'M6 11h12v9H6z M8.5 11V8a3.5 3.5 0 0 1 7 0v3 M12 14.5v2',
  clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z M12 7v5l3 2',
  like: 'M7 11v9H4v-9h3Z M7 11l4-7a2.2 2.2 0 0 1 2 2.6l-.6 3.4H18a2 2 0 0 1 2 2.4l-1.2 6a2 2 0 0 1-2 1.6H7',
  dislike: 'M17 13V4h3v9h-3Z M17 13l-4 7a2.2 2.2 0 0 1-2-2.6l.6-3.4H6a2 2 0 0 1-2-2.4l1.2-6a2 2 0 0 1 2-1.6H17',
  share: 'M4 13v7h16v-7 M12 15V4 M8 8l4-4 4 4',
  eye: 'M2 12s4-6.5 10-6.5S22 12 22 12s-4 6.5-10 6.5S2 12 2 12Z M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z',
  play: 'M8 5v14l11-7L8 5Z',
  comment: 'M4 5h16v11H11l-5 4v-4H4V5Z',
  sections: 'M3 21h18 M5 21V11l4-3 4 3v10 M13 21v-7l3-2 3 2v7 M8 14h2 M8 17h2'
});

export function glyph(name, size = 20, stroke = 1.7) {
  const res = typeof name === 'string' && name.startsWith('res:') ? RESOURCE_ASSET[name.slice(4)] : null;
  if (res) { const px = Math.max(16, Math.round(size * 1.2)); return `<img class="glyph res-ico" data-asset="${res}" src="${assetUrl(res)}" width="${px}" height="${px}" alt="" decoding="async">`; }
  return `<svg class="glyph" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${stroke}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${PATHS[name] ?? PATHS.star}"/></svg>`;
}

// A written price or a label with the picture of the resource it speaks of («3 capitale politico», «1.500 € dal partito»): text in, safe HTML out. Without a resource in the words it is only the text.
export const resText = (text, size = 13) => { const kind = resourceOfText(text); return `${kind ? glyph(`res:${kind}`, size) : ''}${esc(text)}`; };
// A picture that does not arrive (offline, an old copy) leaves its place to what was drawn before it: an icon to its glyph, a layer of a drawing to the drawing itself, a chest to its own (ui/prize-art.js listens to `photo-missing`).
globalThis.document?.addEventListener?.('error', event => {
  const at = event.target, item = ASSETS[at?.dataset?.asset]; if (!item) return;
  if (at.tagName === 'IMG' && item.fallback && item.fallback !== 'drawn') { const box = at.ownerDocument.createElement('span'); box.innerHTML = glyph(item.fallback, at.width || 18); return at.replaceWith(box.firstElementChild); }
  if (at.tagName !== 'image') return;
  const holder = at.closest('[data-photo]'), drawn = holder?.querySelector(':scope > .ph-or'); if (drawn) drawn.removeAttribute('display'); else if (holder?.dataset.photo === 'nascondi') holder.hidden = true; else holder?.dispatchEvent(new CustomEvent('photo-missing', { bubbles: true })); at.remove();
}, true);

const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

export const EVENT_ICONS = Object.freeze({
  protesta: 'megaphone', collaboratore: 'scandal', rivale: 'users', 'lista-civica': 'link', 'prima-serata': 'media', congresso: 'crown', finanziatore: 'money',
  maltempo: 'storm', 'tensione-maggioranza': 'dome', decreto: 'law', corteggiamento: 'split', 'crisi-ministero': 'ministry', 'sindacati-vertenza': 'factory',
  'presa-posizione': 'megaphone', espulsione: 'unlink', dimissioni: 'alert', finanziamento: 'scandal',
  inaugurazione: 'town', assemblea: 'flag', imprenditori: 'briefcase', sindacati: 'users', radio: 'mic', festa: 'star', scuola: 'book',
  audizione: 'dome', 'riunione-gruppo': 'users', 'dossier-ministero': 'ministry'
});
export const CATEGORY_VISUALS = Object.freeze({
  territorio: { icon: 'pin', color: '#4C8F6B' }, media: { icon: 'mic', color: '#3C7C95' }, partito: { icon: 'flag', color: 'var(--party-accent)' },
  parlamento: { icon: 'dome', color: '#C4A66A' }, relazioni: { icon: 'link', color: '#4a3aa7' }, risorse: { icon: 'money', color: '#D6A54C' }, elezioni: { icon: 'ballot', color: '#C4574A' }
});
// The levels of the territory and what lives on them, each with one glyph and one tone, everywhere they appear (institutions, committees, local leaders): Comune, Provincia, Regione, the
// European Parliament, the party's committees and the institutions in general. Tones are tints for tiles and bars, never for text.
export const TERRITORY_VISUALS = Object.freeze({
  comune: { label: 'Comune', icon: 'town', color: '#6FA982' },
  provincia: { label: 'Provincia', icon: 'map', color: '#5FA5C2' },
  regione: { label: 'Regione', icon: 'pin', color: '#C4A66A' },
  europa: { label: 'Parlamento europeo', icon: 'globe', color: '#8F95D8' },
  comitato: { label: 'Comitato', icon: 'users', color: '#B98CC4' },
  istituzione: { label: 'Istituzione', icon: 'ministry', color: '#7FBF99' }
});
export const territoryVisual = kind => TERRITORY_VISUALS[kind] ?? TERRITORY_VISUALS.istituzione;
export const territoryTile = (kind, size = 'md') => artTile(territoryVisual(kind).icon, territoryVisual(kind).color, size);
export const LAW_ICONS = Object.freeze({
  Economia: 'money', Lavoro: 'briefcase', Sanità: 'cross', Scuola: 'book', Sicurezza: 'shield', Ambiente: 'leaf', Infrastrutture: 'bridge',
  Giustizia: 'scales', Welfare: 'heart', 'Pubblica amministrazione': 'ministry'
});
export function officeIcon(office) {
  const title = `${office?.title ?? ''} ${office?.level ?? ''}`;
  if (/ministr/i.test(title)) return 'star';
  if (/commissione/i.test(title)) return 'law';
  if (/partito/i.test(office?.level ?? '')) return 'flag';
  if (/deputat|senat|parlamento/i.test(title)) return 'dome';
  if (/sindac/i.test(title)) return 'town';
  if (/regione|regional/i.test(title)) return 'pin';
  if (/consiglier/i.test(title)) return 'users';
  return 'route';
}

// A square tile with a tinted field and one large glyph: the visual anchor of a card.
export function artTile(icon, color = 'var(--party-accent)', size = 'md') {
  return `<span class="art-tile art-${size}" style="--art:${esc(color)}" aria-hidden="true"><svg class="art-rings" viewBox="0 0 64 64"><circle cx="54" cy="10" r="18"/><circle cx="54" cy="10" r="28"/><circle cx="54" cy="10" r="38"/></svg>${glyph(icon, size === 'lg' ? 30 : size === 'sm' ? 18 : 24, 1.6)}</span>`;
}

// Ink that stays readable on a given fill: whichever of the two inks has the higher contrast (WCAG), never the one below 4.5:1 that the old fixed threshold gave on mid tones.
const INK_DARK = '#000000', INK_LIGHT = '#ffffff';
const channelLuminance = hex => [1, 3, 5].map(index => { const channel = parseInt(hex.slice(index, index + 2), 16) / 255; return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4; });
const luminanceOf = hex => { const [r, g, b] = channelLuminance(hex); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const expandHex = hex => /^#[\da-f]{3}$/i.test(hex ?? '') ? `#${[...hex.slice(1)].map(char => char + char).join('')}` : hex;
export const contrastRatio = (hexA, hexB) => { const [x, y] = [luminanceOf(expandHex(hexA)), luminanceOf(expandHex(hexB))]; return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
export function inkOn(hex) {
  hex = expandHex(hex);
  if (!/^#[\da-f]{6}$/i.test(hex ?? '')) return INK_LIGHT;
  return contrastRatio(hex, INK_DARK) >= contrastRatio(hex, INK_LIGHT) ? INK_DARK : INK_LIGHT;
}

// A real politician's mark: the logo of the party the database links them to; without a logo, that party's
// fallback emblem; with no documented party, the chamber initial as before. The link is never written here.
export function personMark({ chamber, link = null, logo = null } = {}, size = 'sm') {
  if (!link?.entity) return `<span class="catalog-mark" aria-hidden="true">${chamber === 'senato' ? 'S' : 'C'}</span>`;
  const title = `${link.entity.officialName} — ${link.detail}`;
  return `<span class="person-mark" title="${esc(title)}" role="img" aria-label="${esc(title)}">${emblem({ label: link.entity.officialName, abbreviation: link.entity.abbreviation, color: link.entity.color, logo }, size)}</span>`;
}

// Party mark: the verified logo when available, otherwise initials on the party colour.
// The short text of a party everywhere it has no room for its name: its abbreviation, otherwise the initials of its name (3 letters at most).
export function partyMarkText({ label, abbreviation } = {}) {
  // Connectors in lower case (e, di, per, del…) are not part of the initials: «Alleanza Verdi e Sinistra» is AVS, not AVE.
  const words = String(label ?? 'P').split(/[\s\-–—/]+/).map(word => word.replace(/[^\p{L}\p{N}]/gu, '')).filter(Boolean);
  const main = words.filter(word => !(word.length <= 3 && word === word.toLowerCase() && /\p{L}/u.test(word)));
  const initials = (main.length ? main : words).map(word => word[0]).join('');
  return (abbreviation || initials || 'P').slice(0, 3).toUpperCase();
}
export function emblem({ label, abbreviation, color, logo = null }, size = 'md') {
  const text = partyMarkText({ label, abbreviation });
  const fill = color || '#8c988b';
  return logo
    ? `<span class="emblem emblem-${size} has-logo" style="--emblem:${esc(fill)}"><img src="${esc(logo)}" alt="" loading="lazy" /></span>`
    : `<span class="emblem emblem-${size}" style="--emblem:${esc(fill)};color:${inkOn(fill)}" aria-hidden="true">${esc(text)}</span>`;
}
