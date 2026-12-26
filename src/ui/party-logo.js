// Logo builder for parties created by the player: shape, symbol, two colours and the initials.
// The symbols are generic geometric marks, chosen to avoid the traditional emblems of existing parties.
const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const hex = value => /^#[\da-f]{6}$/i.test(value ?? '') ? value : null;

export const LOGO_SHAPES = Object.freeze({
  cerchio: { label: 'Cerchio', path: '<circle cx="60" cy="60" r="54"/>' },
  scudo: { label: 'Scudo', path: '<path d="M60 6 106 22v34c0 30-20 48-46 58C34 104 14 86 14 56V22z"/>' },
  quadrato: { label: 'Quadrato', path: '<rect x="8" y="8" width="104" height="104" rx="18"/>' },
  esagono: { label: 'Esagono', path: '<path d="M60 4 108 32v56L60 116 12 88V32z"/>' },
  goccia: { label: 'Goccia', path: '<path d="M60 5c25 28 43 47 43 68a43 43 0 0 1-86 0C17 52 35 33 60 5z"/>' },
  rombo: { label: 'Rombo', path: '<path d="M60 4 112 60 60 116 8 60z"/>' },
  ottagono: { label: 'Ottagono', path: '<path d="M38 6h44l32 32v44l-32 32H38L6 82V38z"/>' },
  arco: { label: 'Arco', path: '<path d="M16 112V56a44 44 0 0 1 88 0v56z"/>' },
  pentagono: { label: 'Pentagono', path: '<path d="M60 6 112 44 92 110H28L8 44z"/>' }
});
export const LOGO_SYMBOLS = Object.freeze({
  freccia: { label: 'Freccia', path: '<path d="M30 74 60 40l30 34M60 42v42"/>' },
  onda: { label: 'Onde', path: '<path d="M26 58c8-8 16-8 22 0s14 8 22 0 16-8 24 0M26 76c8-8 16-8 22 0s14 8 22 0 16-8 24 0"/>' },
  foglia: { label: 'Foglia', path: '<path d="M36 84c0-26 16-44 48-48-2 30-20 48-48 48zM36 84l30-30"/>' },
  torre: { label: 'Torre', path: '<path d="M44 86V46h32v40M40 46h40M46 46v-8h6v8M58 46v-8h6v8M70 46v-8h6v8M56 86V72h8v14"/>' },
  ponte: { label: 'Ponte', path: '<path d="M22 80h76M28 80c0-20 14-32 32-32s32 12 32 32M44 80V64M60 80V58M76 80V64"/>' },
  ali: { label: 'Ali', path: '<path d="M60 72c-10-18-24-24-38-22 8 10 20 18 38 22zM60 72c10-18 24-24 38-22-8 10-20 18-38 22zM60 72v14"/>' },
  cerchi: { label: 'Cerchi', path: '<circle cx="48" cy="62" r="16"/><circle cx="72" cy="62" r="16"/>' },
  spiga: { label: 'Spiga', path: '<path d="M60 90V36M60 44l-10-8M60 44l10-8M60 56l-11-8M60 56l11-8M60 68l-11-8M60 68l11-8"/>' },
  libro: { label: 'Libro', path: '<path d="M60 44c-10-6-22-6-32-2v40c10-4 22-4 32 2 10-6 22-6 32-2V42c-10-4-22-4-32 2zM60 44v40"/>' },
  montagna: { label: 'Montagna', path: '<path d="M22 84 48 46l12 16 10-12 28 34z"/>' },
  ingranaggio: { label: 'Ingranaggio', path: '<circle cx="60" cy="62" r="12"/><path d="M60 38v8M60 78v8M36 62h8M76 62h8M43 45l6 6M71 73l6 6M43 79l6-6M71 51l6-6"/>' },
  cuore: { label: 'Cuore', path: '<path d="M60 86C36 70 28 58 28 48a14 14 0 0 1 32-6 14 14 0 0 1 32 6c0 10-8 22-32 38z"/>' },
  bussola: { label: 'Bussola', path: '<circle cx="60" cy="62" r="24"/><path d="M60 44l7 18-7 18-7-18z"/>' },
  casa: { label: 'Tetto', path: '<path d="M30 64 60 38l30 26M38 58v28h44V58M54 86V70h12v16"/>' },
  bilancia: { label: 'Bilancia', path: '<path d="M60 38v48M44 86h32M34 50h52M34 50 24 70h20zM86 50 76 70h20z"/>' },
  faro: { label: 'Faro', path: '<path d="M52 88 56 50h8l4 38zM54 50l6-10 6 10M44 38h-8M76 38h8M46 30l-6-4M74 30l6-4M52 70h16"/>' },
  chiave: { label: 'Chiave', path: '<circle cx="46" cy="52" r="12"/><path d="M56 60 86 90M74 78l8-8M82 86l8-8"/>' },
  razzo: { label: 'Razzo', path: '<path d="M60 36c12 10 14 28 8 46H52c-6-18-4-36 8-46zM52 82l-8 8M68 82l8 8"/><circle cx="60" cy="56" r="4"/>' }
});
// The second colour of the logo (its outline, its symbol and its initials): gold unless the player chooses another, with a palette of ready colours.
export const DEFAULT_LOGO_SECONDARY = '#f2c14e';
export const LOGO_SECONDARY_PALETTE = Object.freeze(['#f2c14e', '#ffffff', '#f4efe4', '#e63946', '#f4845f', '#2a9d8f', '#4cc9f0', '#264d82', '#6a4c93', '#1b1b1f']);
export const isLogoColor = value => /^#[\da-f]{6}$/i.test(value ?? '');

// ---------- where the symbol and the initials go ----------
// Every shape has its own room inside: the symbol is moved and, only if it does not fit, made smaller; the initials take the lowest line on which they fit whole. Nothing is cut: with the outline and a margin everything stays inside the
// outline of the shape (scripts/check-logo-matrix.mjs measures every shape, symbol and length in the browser).
// The outline of each shape as a convex polygon (the curves sampled on their path); the box of each symbol, without its stroke.
const EDGE = {
  cerchio: Array.from({ length: 48 }, (_, i) => [60 + 54 * Math.cos(i * Math.PI / 24), 60 + 54 * Math.sin(i * Math.PI / 24)]),
  scudo: [[60, 6], [106, 22], [106, 56], [104.9, 67.7], [102.4, 76.4], [98.6, 84.5], [93.4, 91.8], [87.1, 98.2], [80, 103.7], [72.3, 108.4], [60, 114], [47.7, 108.4], [40, 103.7], [32.9, 98.2], [26.6, 91.8], [21.4, 84.5], [17.6, 76.4], [15.1, 67.7], [14, 56], [14, 22]],
  quadrato: [[26, 8], [94, 8], [106.7, 13.3], [112, 26], [112, 94], [106.7, 106.7], [94, 112], [26, 112], [13.3, 106.7], [8, 94], [8, 26], [13.3, 13.3]],
  esagono: [[60, 4], [108, 32], [108, 88], [60, 116], [12, 88], [12, 32]],
  goccia: [[60, 5], [71.1, 17.4], [81.9, 30], [89.6, 39.8], [96.4, 50.3], [101.3, 61.7], [103, 74], [100.9, 86.3], [95.4, 97.4], [86.9, 106.5], [76.2, 112.8], [64.2, 115.8], [55.8, 115.8], [43.8, 112.8], [33.1, 106.5], [24.6, 97.4], [19.1, 86.3], [17, 74], [18.7, 61.7], [23.6, 50.3], [30.4, 39.8], [38.1, 30], [48.9, 17.4]],
  rombo: [[60, 4], [112, 60], [60, 116], [8, 60]],
  ottagono: [[38, 6], [82, 6], [114, 38], [114, 82], [82, 114], [38, 114], [6, 82], [6, 38]],
  arco: [[16, 112], [16, 56], [19.3, 39.2], [28.9, 24.9], [43.2, 15.3], [60, 12], [76.8, 15.3], [91.1, 24.9], [100.7, 39.2], [104, 56], [104, 112]],
  pentagono: [[60, 6], [112, 44], [92, 110], [28, 110], [8, 44]]
};
const BOX = { freccia: [30, 40, 90, 84], onda: [26, 52, 94, 82], foglia: [36, 36, 84, 84], torre: [40, 38, 80, 86], ponte: [22, 48, 98, 80], ali: [22, 49.6, 98, 86], cerchi: [32, 46, 88, 78], spiga: [49, 36, 71, 90], libro: [28, 39.2, 92, 84], montagna: [22, 46, 98, 84], ingranaggio: [36, 38, 84, 86], cuore: [27.7, 28.7, 92.3, 86], bussola: [36, 38, 84, 86], casa: [30, 38, 90, 86], bilancia: [24, 38, 96, 86], faro: [36, 26, 84, 88], chiave: [34, 40, 90, 90], razzo: [44, 36, 76, 90] };
const SAFE = 5, STROKE = 6, GAP = 5;   // from the middle of the outline (2 are its own half); the stroke of the symbols; between symbol and initials
const LINES = Object.fromEntries(Object.entries(EDGE).map(([id, points]) => [id, points.map(([x, y], i) => { const [a, b] = points[(i + 1) % points.length], n = Math.hypot(a - x, b - y), px = -(b - y) / n, py = (a - x) / n, side = Math.sign((60 - x) * px + (60 - y) * py) || 1; return [px * side, py * side, -(x * px + y * py) * side]; })]));
// how far a rectangle centred on the axis is from the outline (negative: it goes out)
const room = (shape, half, top, bottom) => Math.min(...LINES[shape].map(([a, b, c]) => c + 60 * a - Math.abs(a) * half + b * (b > 0 ? top : bottom)));
// the width of a capital letter in the bold faces used here, for a size of 1; the drawn text is then held to this width whatever font the page or the image has
const WIDE = { I: 0.34, J: 0.58, L: 0.62, F: 0.63, T: 0.64, E: 0.67, S: 0.67, Z: 0.65, M: 0.88, W: 1, G: 0.79, O: 0.8, Q: 0.8, '.': 0.32, ' ': 0.3, '-': 0.38 };
const textWidth = text => [...text].reduce((sum, letter) => sum + (WIDE[letter] ?? 0.72), 0);
const layouts = new Map();
export function logoLayout(shape, symbol, text = '') {
  const key = `${shape}|${symbol}|${text}`; if (layouts.has(key)) return layouts.get(key);
  const [x0, y0, x1, y1] = BOX[symbol], w = x1 - x0 + STROKE, h = y1 - y0 + STROKE, wide = textWidth(text), spacing = Math.max(0, [...text].length - 1); let best = null;
  for (let font = text ? [...text].length > 3 ? 14 : 17 : 0; font >= (text ? 8 : 0); font--) {
    const half = (wide * font + spacing) / 2, cap = font * 0.74; let line = 107; if (font) { for (; line >= 70 && room(shape, half, line - cap, line + 0.5) < SAFE; line--); if (line < 70) continue; }
    const floor = font ? line - cap - GAP : 116;
    for (let cy = 24; cy <= 84; cy++) {
      let scale = Math.min(1, 2 * (floor - cy) / h); if (scale <= 0.2) continue;
      for (let k = 0; k < 40 && room(shape, w * scale / 2, cy - h * scale / 2, cy + h * scale / 2) < SAFE; k++) scale *= 0.97;
      const score = scale + (font ? font / 40 : 0) - Math.abs(cy - (font ? 52 : 60)) * 0.0015; if (!best || score > best.score) best = { score, scale: Math.round(scale * 1000) / 1000, cy, font, line, width: Math.round((half * 2) * 10) / 10 };
    }
    if (!font) break;
  }
  if (layouts.size > 600) layouts.clear(); layouts.set(key, best); return best;
}
// Two colours too close to each other would hide the symbol and the initials: then those are drawn in white or in black, whichever is read better; the outline keeps the chosen colour.
const light = value => { const c = [1, 3, 5].map(i => parseInt(value.slice(i, i + 2), 16) / 255).map(v => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
export const logoContrast = (a, b) => { const [x, y] = [light(a), light(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
export const logoColorsClash = (primary, secondary) => Boolean(hex(primary) && hex(secondary)) && logoContrast(primary, secondary) < 1.45;

export function partyLogoSvg({ shape = 'cerchio', symbol = 'freccia', primary = '#264d82', secondary = DEFAULT_LOGO_SECONDARY, text = '' } = {}) {
  const base = LOGO_SHAPES[shape] ? shape : 'cerchio', mark = LOGO_SYMBOLS[symbol] ? symbol : 'freccia', fill = hex(primary) ?? '#264d82', ink = hex(secondary) ?? DEFAULT_LOGO_SECONDARY;
  const initials = [...String(text ?? '').replace(/\s+/g, ' ').trim().toUpperCase()].slice(0, 5).join('').trim(), read = logoColorsClash(fill, ink) ? (light(fill) > 0.18 ? '#1b1b1f' : '#ffffff') : ink;
  const at = logoLayout(base, mark, initials), [x0, y0, x1, y1] = BOX[mark], move = `translate(60 ${at.cy}) scale(${at.scale}) translate(${-(x0 + x1) / 2} ${-(y0 + y1) / 2})`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" role="img" aria-label="${esc(initials || 'Logo')}"><g fill="${fill}" stroke="${ink}" stroke-width="4" stroke-linejoin="round">${LOGO_SHAPES[base].path}</g><g fill="none" stroke="${read}" stroke-width="${STROKE}" stroke-linecap="round" stroke-linejoin="round" transform="${move}">${LOGO_SYMBOLS[mark].path}</g>${initials ? `<text x="60" y="${at.line}" text-anchor="middle" font-family="Manrope, Arial, sans-serif" font-weight="800" font-size="${at.font}" fill="${read}" textLength="${at.width}" lengthAdjust="spacingAndGlyphs">${esc(initials)}</text>` : ''}</svg>`;
}
export function partyLogoDataUrl(logo = {}) {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(partyLogoSvg(logo))}`;
}
// The logo of a party created by the player, whatever way it was made.
export function userPartyLogo(party) {
  const logo = party?.logo;
  if (!logo) return null;
  if (logo.kind === 'builder') return partyLogoDataUrl({ ...logo, primary: logo.primary ?? party.color, secondary: logo.secondary, text: logo.text ?? party.abbreviation });
  return null;
}
