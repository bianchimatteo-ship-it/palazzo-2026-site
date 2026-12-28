// THE LOGO OF A CLUB, drawn: the shape, the field, the symbol and the three colours of src/data/club-logo.js become one picture (an SVG inside an <img>, so nothing in it is ever a part of the page). The uploaded one, when there is one and it is already here, takes its place.
import { cleanCrest, defaultCrest } from '../data/club-logo.js?v=20261228-1';
const f = n => Number(n.toFixed(2)), esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const seal = () => Array.from({ length: 96 }, (_, i) => { const a = i / 96 * Math.PI * 2, r = 45 + 3.4 * Math.cos(a * 16); return `${i ? 'L' : 'M'}${f(50 + r * Math.sin(a))} ${f(56 - r * Math.cos(a))}`; }).join('') + 'Z';
const SHAPE = { scudo: 'M50 5 92 18V56C92 82 75 99 50 108 25 99 8 82 8 56V18Z', tondo: 'M50 9a47 47 0 1 0 .01 0Z', esagono: 'M50 6 93 31V81L50 106 7 81V31Z', stendardo: 'M12 6H88V91L50 106 12 91Z', rombo: 'M50 5 96 56 50 107 4 56Z', sigillo: seal() };
const wedge = i => { const a = i * Math.PI / 6, b = (i + 1) * Math.PI / 6; return `M50 56L${f(50 + 90 * Math.sin(a))} ${f(56 - 90 * Math.cos(a))}L${f(50 + 90 * Math.sin(b))} ${f(56 - 90 * Math.cos(b))}Z`; };
const FIELD = {
  pieno: () => '', palo: c => `<path d="M50 0H100V112H50Z" fill="${c.second}"/>`, fascia: c => `<path d="M0 33H100V79H0Z" fill="${c.second}"/>`, banda: c => `<path d="M-6 22 22-6 106 90 78 118Z" fill="${c.second}"/>`, raggi: c => `<path d="${[1, 3, 5, 7, 9, 11].map(wedge).join('')}" fill="${c.second}"/>`,
  tricolore: c => `<path d="M0 0H33V112H0Z" fill="#1f7a4d"/><path d="M33 0H67V112H33Z" fill="#f1ede2"/><path d="M67 0H100V112H67Z" fill="#b3382f"/><circle cx="50" cy="56" r="28" fill="${c.main}" stroke="#c4a66a" stroke-width="2"/>`
};
const leaves = side => Array.from({ length: 6 }, (_, i) => { const a = (155 - i * 25) * Math.PI / 180, x = 24 + side * 17 * Math.sin(a), y = 24 - 17 * Math.cos(a); return `<ellipse cx="${f(x)}" cy="${f(y)}" rx="3" ry="6.4" transform="rotate(${f(side * (155 - i * 25 - 58))} ${f(x)} ${f(y)})"/>`; }).join('');
const spokes = Array.from({ length: 8 }, (_, i) => `<path d="M22.4 1h3.2v14h-3.2z" transform="rotate(${i * 45} 24 24)"/>`).join('');
const path = d => `<path fill-rule="evenodd" d="${d}"/>`;
const SYMBOL = {
  stella: path('M24 2 29.4 17.200 45.500 17.600 32.700 27.400 37.300 42.800 24 33.700 10.700 42.800 15.300 27.400 2.500 17.600 18.600 17.200Z'), municipio: path('M24 3 45 16H3ZM24 8.500a3 3 0 1 0 .01 0ZM7 19h6v17H7zM17 19h5v17h-5zM26 19h5v17h-5zM35 19h6v17h-6zM3 39h42v5H3z'),
  torre: path('M11 4h6v5h4V4h6v5h4V4h6v12l-4 4v19h5v6H10v-6h5V20l-4-4ZM21 39v-8a3 3 0 0 1 6 0v8Z'), ponte: path('M1 13h46v6H1zM3 22h42v17h-5v-4a7 7 0 0 0-14 0v4h-4v-4a7 7 0 0 0-14 0v4H3z'), urna: path('M15 3h18v14H15zM18.500 9l4 4.500L30 6.500l-1.600-1.600-5.900 5.600-2.300-2.700ZM5 20h38v24H5zM14 26h20v3.600H14z'),
  megafono: path('M4 19h10L33 7v31L14 28H4zM11 31h8l3 12h-8zM37 15a9 9 0 0 1 0 15z'), bilancia: path('M22.300 5h3.400v33h-3.400zM13 40h22v4H13zM7 9h34v3.200H7zM1.500 28h17a8.500 8.500 0 0 1-17 0zM29.500 28h17a8.500 8.500 0 0 1-17 0zM10 12 3 28h2.400L10 17.500 14.600 28H17ZM38 12l-7 16h2.400L38 17.500 42.600 28H45Z'),
  alloro: `<g>${leaves(-1)}${leaves(1)}</g>${path('M24 14l2.900 7.200 7.700.5-5.900 5 1.900 7.500L24 30l-6.600 4.200 1.900-7.500-5.900-5 7.700-.5Z')}`, corona: path('M6 34 3 11l11 10L24 5l10 16 11-10-3 23zM6 38h36v5H6z'), faro: path('M19 15h10l4 24H15zM17 8h14v5H17zM20 2h8l2 4H18zM10 41h28v4H10zM34 7l12-5v13l-12-3zM14 7 2 2v13l12-3z'),
  timone: `${path('M24 6.500a17.500 17.500 0 1 0 .01 0ZM24 11.500a12.500 12.500 0 1 1-.01 0Z')}${spokes}<circle cx="24" cy="24" r="5"/>`, monte: path('M1 42 17 11l8 14 6-9 16 26zM17 18l-5 10 4-2 3 3 3-3Z'), libro: path('M3 9c8-3 15-3 19.500 1v31C17 37 10 37 3 40zM45 9c-8-3-15-3-19.500 1v31C31 37 38 37 45 40z'),
  alleanza: path('M17 11a13 13 0 1 0 .01 0ZM17 17a7 7 0 1 1-.01 0ZM31 11a13 13 0 1 0 .01 0ZM31 17a7 7 0 1 1-.01 0Z'), fulmine: path('M29 1 9 27h12l-5 20 23-28H26z')
};
const drawn = new Map();
export function crestSvg(c, { bare = false } = {}) {
  const x = cleanCrest(c.crest, c.color) ?? defaultCrest(c.color), text = esc(String(c.abbr ?? '').slice(0, 4)), size = [...String(c.abbr ?? '')].length > 3 ? 21 : 27, outline = SHAPE[x.shape], small = x.field === 'tricolore' ? .84 : x.shape === 'rombo' ? 1 : 1.18;
  const inside = x.symbol === 'sigla' ? `<text x="50" y="${56 + size * .36}" text-anchor="middle" font-family="Manrope, 'Helvetica Neue', Arial, sans-serif" font-size="${x.field === 'tricolore' ? size * .76 : size}" font-weight="800" fill="${x.mark}" stroke="#000" stroke-opacity=".38" stroke-width="3.4" stroke-linejoin="round" paint-order="stroke">${text}</text>` : `<g transform="translate(${f(50 - 24 * small)} ${f(56 - 24 * small)}) scale(${small})" fill="${x.mark}" stroke="#000" stroke-opacity=".34" stroke-width="2.4" stroke-linejoin="round" paint-order="stroke">${SYMBOL[x.symbol]}</g>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 112"${bare ? ' width="100" height="112"' : ''}><defs><clipPath id="c"><path d="${outline}"/></clipPath><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".2"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".26"/></linearGradient></defs><g clip-path="url(#c)"><path d="M0 0H100V112H0Z" fill="${x.main}"/>${FIELD[x.field](x)}<path d="M0 0H100V112H0Z" fill="url(#g)"/>${inside}</g><path d="${outline}" fill="none" stroke="#15170f" stroke-width="6" stroke-linejoin="round"/><path d="${outline}" fill="none" stroke="#c4a66a" stroke-width="3" stroke-linejoin="round"/></svg>`;
}
// The pictures already read (print → data) and the ones a page is waiting for (print → club).
export const crestPictures = new Map(), wantedCrests = new Map();
export function crest(c, size = 64) {
  if (c?.image && !crestPictures.has(c.image)) wantedCrests.set(c.image, c.id);
  const own = c?.image && crestPictures.get(c.image), key = own ? '' : JSON.stringify([c?.crest, c?.color, c?.abbr]); if (!own && !drawn.has(key)) drawn.set(key, `data:image/svg+xml,${encodeURIComponent(crestSvg(c ?? {}))}`);
  return `<img class="mc-crest${own ? ' is-own' : ''}" src="${own || drawn.get(key)}" width="${size}" height="${Math.round(size * 1.12)}" alt="" decoding="async" data-no-translate />`;
}
