// THE SEAT: the building the career works in, drawn at dusk in true perspective (Home, first block; main menu). One drawing kit for all of them: a facade is a plane with a near and a far edge, and everything on it — windows,
// arches, cornices, balconies — is placed with the same projection, so nothing slides off the wall. Each institution has its own building: the town hall with its clock tower, the Chamber with the bell gable, the Senate with the
// heavy baroque cornice, the Region with its modern loggia, the European Parliament with the glass tower, the Quirinale, Palazzo Chigi with its column. No state, no timers, no words: the caption is written by the page.
const f = n => Math.round(n * 10) / 10;
const poly = (points, fill, extra = '') => `<path d="M${points.map(([x, y]) => `${f(x)} ${f(y)}`).join('L')}Z" fill="${fill}"${extra ? ` ${extra}` : ''}/>`;
export const seeded = text => { let h = 2166136261; for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return () => { h = (h + 0x6d2b79f5) >>> 0; let t = Math.imul(h ^ (h >>> 15), 1 | h); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
// A wall from the edge a to the edge b ({ x, top, foot }): at(u, v) is the point at u of its length (perspective included) and v of its height (0 the foot, 1 the top).
const wall = (a, b) => { const za = 1 / (a.foot - a.top), zb = 1 / (b.foot - b.top); return (u, v) => { const x = ((1 - u) * a.x * za + u * b.x * zb) / ((1 - u) * za + u * zb), t = (x - a.x) / (b.x - a.x), foot = a.foot + (b.foot - a.foot) * t, top = a.top + (b.top - a.top) * t; return [x, foot + (top - foot) * v]; }; };
const quad = (at, u0, v0, u1, v1) => [at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1)];
const arch = (at, u0, v0, u1, v1, rise) => { const pts = [at(u0, v0), at(u0, v1 - rise)]; for (let k = 1; k < 8; k++) { const a = Math.PI * (1 - k / 8); pts.push(at((u0 + u1) / 2 + Math.cos(a) * (u1 - u0) / 2, v1 - rise + Math.sin(a) * rise)); } return [...pts, at(u1, v1 - rise), at(u1, v0)]; };

// skin of each building: wall in light, wall in shade, stone, roof; then its shape. `front`/`side`: windows per floor on the two walls
export const SEATS = Object.freeze({
  comune: { wall: '#a8623f', shade: '#6d3d2b', stone: '#d9c39a', roof: '#5a2f24', floors: 3, front: 7, side: 4, portico: 7, tower: true, balcony: true, height: 128, cut: 0.46 },
  provincia: { wall: '#b08a55', shade: '#6f5636', stone: '#e0cfa8', roof: '#5a3a28', floors: 3, front: 8, side: 5, portico: 0, balcony: true, height: 118, cut: 0.5 },
  regione: { wall: '#8d9391', shade: '#565d5d', stone: '#cfd3cb', roof: '#3a4243', floors: 5, front: 11, side: 5, portico: 11, modern: true, height: 146, cut: 0.55 },
  camera: { wall: '#c49a68', shade: '#7f6242', stone: '#ead9b4', roof: '#5b3d2a', floors: 3, front: 11, side: 4, portico: 0, gable: true, portals: 3, balcony: true, height: 126, cut: 0.6 },
  senato: { wall: '#b98d62', shade: '#76573c', stone: '#eddcb8', roof: '#5b3a2a', floors: 3, front: 9, side: 5, portico: 0, heavy: true, portals: 1, balcony: true, height: 138, cut: 0.52 },
  quirinale: { wall: '#c9a266', shade: '#80663f', stone: '#efe1bd', roof: '#6a4530', floors: 3, front: 12, side: 3, portico: 0, portals: 1, balcony: true, belfry: true, height: 104, cut: 0.68 },
  governo: { wall: '#bf9a72', shade: '#7a6047', stone: '#e8d8b8', roof: '#573b2b', floors: 4, front: 8, side: 7, portico: 0, portals: 1, column: true, height: 146, cut: 0.42 },
  europa: { europe: true }
});
export const SKIES = Object.freeze({ inverno: ['#0a1722', '#17303a', '#8a5a48'], primavera: ['#0c1f28', '#1f4145', '#b07a4c'], estate: ['#10212c', '#27474c', '#c98b4a'], autunno: ['#0e1a20', '#2b3a38', '#a9603a'] });
export const seasonOf = date => { const m = Number(String(date ?? '').slice(5, 7)) || 10; return m <= 2 || m === 12 ? 'inverno' : m <= 5 ? 'primavera' : m <= 8 ? 'estate' : 'autunno'; };

function windowOn(at, u0, v0, u1, v1, { lit, skin, main, side, modern }) {
  const du = (u1 - u0) * 0.16, dv = (v1 - v0) * 0.09, glass = lit ? (side ? '#e0a552' : '#ffd38a') : '#1c2a30';
  if (modern) return poly(quad(at, u0, v0, u1, v1), glass, `opacity="${lit ? 0.92 : 0.85}"`);
  return poly(quad(at, u0 - du, v0 - dv, u1 + du, v1 + dv), skin.stone, `opacity="${side ? 0.45 : 0.8}"`) + poly(quad(at, u0, v0, u1, v1), glass)
    + poly(quad(at, (u0 + u1) / 2 - du * 0.18, v0, (u0 + u1) / 2 + du * 0.18, v1), side ? '#5b4029' : '#7c5733') + poly(quad(at, u0 - du * 1.7, v0 - dv * 1.9, u1 + du * 1.7, v0 - dv), skin.stone, `opacity="${side ? 0.5 : 0.95}"`)
    + (main ? poly([at(u0 - du * 1.8, v1 + dv * 1.2), at((u0 + u1) / 2, v1 + dv * 3.4), at(u1 + du * 1.8, v1 + dv * 1.2)], skin.stone, `opacity="${side ? 0.5 : 0.95}"`) : '');
}
function facade(at, skin, bays, { side = false, rand, night = 0.5 }) {
  let out = ''; const base = skin.portico ? 0.3 : 0.27, step = (0.93 - base) / (skin.floors - 1), pitch = 1 / bays;
  // the stone base with its courses, then a cornice line for each floor
  out += poly(quad(at, 0, 0, 1, base), side ? 'rgba(0,0,0,.18)' : 'rgba(255,240,205,.12)'); if (!skin.modern) for (const v of [0.07, 0.14, 0.21]) out += poly(quad(at, 0, v, 1, v + 0.006), 'rgba(0,0,0,.28)');
  for (let k = 0; k < bays; k++) {
    const u0 = (k + (side ? 0.33 : 0.27)) * pitch, u1 = (k + (side ? 0.67 : 0.73)) * pitch;
    const portal = !side && skin.portals && Math.abs(k - (bays - 1) / 2) < skin.portals / 2;
    if (skin.portico && !side) out += poly(arch(at, (k + 0.12) * pitch, 0, (k + 0.88) * pitch, base * 0.86, skin.modern ? 0.02 : 0.09), '#120e0b') + poly(arch(at, (k + 0.2) * pitch, 0, (k + 0.8) * pitch, base * 0.8, skin.modern ? 0.02 : 0.08), '#c98a45', 'opacity=".42"');
    else if (portal) out += poly(arch(at, (k + 0.04) * pitch, 0, (k + 0.96) * pitch, base * 0.98, 0.07), skin.stone) + poly(arch(at, (k + 0.18) * pitch, 0, (k + 0.82) * pitch, base * 0.86, 0.06), '#24150d') + poly(arch(at, (k + 0.3) * pitch, 0, (k + 0.7) * pitch, base * 0.74, 0.05), '#ffc978', 'opacity=".75"');
    else out += windowOn(at, u0, base * 0.36, u1, base * 0.76, { lit: rand() < night * 0.5, skin, side, modern: skin.modern });
    for (let floor = 0; floor < skin.floors - 1; floor++) { const v0 = base + floor * step + step * (skin.modern ? 0.2 : 0.24); out += windowOn(at, skin.modern ? (k + 0.1) * pitch : u0, v0, skin.modern ? (k + 0.9) * pitch : u1, v0 + step * (skin.modern ? 0.58 : floor === 0 ? 0.52 : 0.42), { lit: rand() < night * (floor === 0 ? 1.15 : 0.75), skin, side, main: floor === 0, modern: skin.modern }); }
  }
  for (let floor = 0; floor < skin.floors - 1; floor++) { const v = base + floor * step; out += poly(quad(at, 0, v, 1, v + 0.018), skin.stone, `opacity="${side ? 0.42 : 0.85}"`) + poly(quad(at, 0, v - 0.014, 1, v), 'rgba(0,0,0,.3)'); }
  return out;
}
const flag = (x, y, colours, size = 1) => `<path d="M${f(x)} ${f(y)}l${f(9 * size)} ${f(-15 * size)}" stroke="#d8c290" stroke-width="${f(1.1 * size)}"/>${colours.map((c, i) => `<path d="M${f(x + 9 * size + i * 4.4 * size)} ${f(y - 15 * size + i * 0.9)}q${f(2.2 * size)} ${f(1.6 * size)} ${f(4.4 * size)} .9v${f(10 * size)}q${f(-2.2 * size)} ${f(1 * size)} ${f(-4.4 * size)} -.9z" fill="${c}"/>`).join('')}`;
const ITALY = ['#1f8a52', '#f1eee2', '#c0392f'], EUROPE = ['#24459a', '#2a4fae', '#24459a'];
export const lamp = (x, y, h, id) => `<circle cx="${f(x)}" cy="${f(y - h)}" r="${f(h * 0.72)}" fill="url(#${id}-lamp)"/><path d="M${f(x)} ${f(y)}V${f(y - h)}" stroke="#0b0f0e" stroke-width="${f(h / 20)}"/><circle cx="${f(x)}" cy="${f(y - h)}" r="${f(h / 15)}" fill="#ffe3ac"/>`;
export const pine = (x, y, h) => `<path d="M${f(x)} ${f(y)}q${f(h * 0.04)} ${f(-h * 0.4)} 0 ${f(-h * 0.72)}" stroke="#0c1412" stroke-width="${f(h * 0.055)}" fill="none"/><path d="M${f(x - h * 0.42)} ${f(y - h * 0.7)}q${f(h * 0.06)} ${f(-h * 0.26)} ${f(h * 0.4)} ${f(-h * 0.3)}q${f(h * 0.38)} 0 ${f(h * 0.44)} ${f(h * 0.3)}q${f(-h * 0.42)} ${f(h * 0.1)} ${f(-h * 0.84)} 0z" fill="#0f1c18"/>`;
const person = (x, y, s, c = '#0a0d0c') => `<path d="M${f(x)} ${f(y - 11 * s)}a${f(1.7 * s)} ${f(1.7 * s)} 0 1 1 .1 0zM${f(x - 2.3 * s)} ${f(y - 4 * s)}q0 ${f(-6.4 * s)} ${f(2.3 * s)} ${f(-6.4 * s)}t${f(2.3 * s)} ${f(6.4 * s)}l${f(-0.9 * s)} ${f(4 * s)}h${f(-2.8 * s)}z" fill="${c}"/>`;

export function palace(skin, id, rand, night) {
  const foot = 226, h = skin.height, corner = { x: 118 + 404 * skin.cut, top: foot - h - 6, foot: foot + 10 }, left = { x: 96, top: foot - h * 0.8, foot: foot - 4 }, right = { x: 552, top: foot - h * 0.72, foot: foot - 8 };
  const front = wall(left, corner), flank = wall(corner, right); let out = '';
  if (skin.tower) { // the clock tower stands behind the front, with its own two walls
    const tf = wall({ x: 226, top: 40, foot: 140 }, { x: 262, top: 35, foot: 140 }), ts = wall({ x: 262, top: 35, foot: 140 }, { x: 280, top: 41, foot: 140 });
    out += poly(quad(tf, 0, 0, 1, 1), skin.wall) + poly(quad(ts, 0, 0, 1, 1), skin.shade) + poly(quad(tf, 0, 0, 1, 1), `url(#${id}-dusk)`) + poly(quad(tf, -0.1, 0.72, 1.06, 0.77), skin.stone) + poly(quad(ts, 0, 0.72, 1.16, 0.77), skin.stone, 'opacity=".5"');
    out += poly(arch(tf, 0.25, 0.8, 0.75, 0.98, 0.07), '#ffd38a') + poly(arch(ts, 0.25, 0.8, 0.75, 0.98, 0.07), '#b67c3c');
    const [cx, cy] = tf(0.5, 0.58); out += `<circle cx="${f(cx)}" cy="${f(cy)}" r="9.4" fill="${skin.stone}"/><circle cx="${f(cx)}" cy="${f(cy)}" r="7.6" fill="#fff1cf"/><path d="M${f(cx)} ${f(cy)}V${f(cy - 5.4)}M${f(cx)} ${f(cy)}l3.6 2.2" stroke="#2a1a10" stroke-width="1.2"/>`;
    for (let k = 0; k < 4; k++) out += poly(quad(tf, k * 0.27, 1, k * 0.27 + 0.18, 1.07), skin.stone); out += poly(quad(ts, 0.1, 1, 0.45, 1.07), skin.stone, 'opacity=".5"') + poly(quad(ts, 0.62, 1, 1, 1.07), skin.stone, 'opacity=".5"');
    out += `<path d="M244 36V14" stroke="#d8c290" stroke-width="1.3"/>${ITALY.map((c, i) => `<path d="M${244 + i * 5.6} ${15 + i * 0.7}q2.8 1.6 5.6 .7v9q-2.8 1-5.6-.7z" fill="${c}"/>`).join('')}`;
  }
  out += poly(quad(front, 0, 0, 1, 1), skin.wall) + poly(quad(flank, 0, 0, 1, 1), skin.shade) + facade(front, skin, skin.front, { rand, night }) + facade(flank, skin, skin.side, { side: true, rand, night: night * 0.8 });
  // the crown of the walls: cornice, its shadow and the low roof
  const deep = skin.heavy ? 0.06 : 0.04; out += poly(quad(front, 0, 0.93, 1, 0.955), 'rgba(0,0,0,.34)') + poly(quad(front, -0.015, 0.955, 1.01, 0.955 + deep), skin.stone) + poly(quad(flank, 0, 0.955, 1.02, 0.955 + deep), skin.stone, 'opacity=".5"');
  if (skin.heavy) for (let k = 0; k < 30; k++) out += poly(quad(front, k / 30 + 0.006, 0.925, k / 30 + 0.02, 0.955), skin.stone);
  if (!skin.modern) out += poly([front(0.02, 1 + deep * 0.4), front(1, 1 + deep * 0.2), front(0.94, 1.09), front(0.07, 1.1)], skin.roof) + poly([flank(0, 1 + deep * 0.2), flank(1, 1 + deep * 0.4), flank(0.9, 1.09), front(0.94, 1.09)], skin.roof, 'opacity=".72"');
  else out += poly(quad(front, 0.06, 1.0, 0.9, 1.06), skin.roof) + poly(quad(flank, 0.1, 1.0, 0.8, 1.05), skin.roof, 'opacity=".7"');
  if (skin.gable) { // the bell gable of the Chamber, over the middle of the front
    const g = (u, v) => front(0.5 + u, 1 + v); out += poly([g(-0.085, 0), g(0.085, 0), g(0.085, 0.17), g(0.05, 0.21), g(0.036, 0.33), g(0, 0.4), g(-0.036, 0.33), g(-0.05, 0.21), g(-0.085, 0.17)], skin.stone) + poly(arch(g, -0.02, 0.22, 0.02, 0.33, 0.04), '#23150d');
    const [cx, cy] = g(0, 0.1); out += `<circle cx="${f(cx)}" cy="${f(cy)}" r="6.4" fill="#fff1cf" stroke="#8d6a3c" stroke-width="1.3"/><path d="M${f(cx)} ${f(cy)}v-4M${f(cx)} ${f(cy)}l2.7 1.4" stroke="#2a1a10" stroke-width="1"/>`;
  }
  if (skin.belfry) { const g = (u, v) => front(0.72 + u, 1 + v); out += poly(quad(g, -0.05, 0, 0.05, 0.34), skin.wall) + poly(arch(g, -0.024, 0.13, 0.024, 0.28, 0.05), '#ffd38a') + poly(quad(g, -0.062, 0.34, 0.062, 0.38), skin.stone); const [x, y] = g(0, 0.38); out += `<path d="M${f(x)} ${f(y)}v-22" stroke="#d8c290" stroke-width="1.3"/><path d="M${f(x)} ${f(y - 22)}h16v10h-16z" fill="#2b58a8"/><path d="M${f(x + 4)} ${f(y - 19.5)}h8v5h-8z" fill="#d8b257"/>`; }
  if (skin.balcony) { // the balcony of honour with its flags
    const m = Math.floor((skin.front - 1) / 2) / skin.front, u0 = m - 0.02, u1 = m + 1 / skin.front + 0.02, v = (skin.portico ? 0.3 : 0.27) + 0.01; out += poly(quad(front, u0, v, u1, v + 0.03), skin.stone) + Array.from({ length: 9 }, (_, k) => poly(quad(front, u0 + (u1 - u0) * (k + 0.2) / 9, v + 0.03, u0 + (u1 - u0) * (k + 0.55) / 9, v + 0.085), skin.stone)).join('') + poly(quad(front, u0 - 0.004, v + 0.085, u1 + 0.004, v + 0.105), skin.stone);
    const a = front(u0 + 0.012, v + 0.1), b = front((u0 + u1) / 2, v + 0.1), c = front(u1 - 0.012, v + 0.1); out += flag(a[0], a[1], EUROPE, 0.95) + flag(b[0], b[1], ITALY, 1.08) + (skin.modern ? '' : flag(c[0], c[1], ['#8a2b2b', '#c4a66a', '#8a2b2b'], 0.95));
  }
  // light: the last sun on the left of the front, the lamps from below, the shade of the flank
  out += poly(quad(front, 0, 0, 1, 1), `url(#${id}-dusk)`) + poly(quad(front, 0, 0, 1, 0.55), `url(#${id}-up)`) + poly(quad(flank, 0, 0, 1, 1), 'rgba(8,16,20,.32)');
  if (skin.column) out += `<path d="M566 236V84h13v152z" fill="#cdbb95"/><path d="M572.5 236V84h6.500v152z" fill="rgba(0,0,0,.35)"/>${Array.from({ length: 12 }, (_, k) => `<path d="M566 ${96 + k * 12}l13 -7" stroke="#8a7753" stroke-width="1.5"/>`).join('')}<path d="M560 84h25l-3-7h-19zM556 246h33v-12h-33z" fill="#ddcca6"/><path d="M572.500 77v-9" stroke="#8c9a80" stroke-width="4"/><circle cx="572.500" cy="65" r="2.800" fill="#8c9a80"/>`;
  return out;
}
function europe(id, rand, night) { // Strasbourg: the round glass tower open at the top, and the long curved wing on the water
  let out = ''; const ring = (x, w, y0, y1, cells, rows) => { for (let r = 0; r < rows; r++) for (let k = 0; k < cells; k++) { const a = Math.PI * (k + 0.1) / cells, b = Math.PI * (k + 0.9) / cells, x0 = x - Math.cos(a) * w, x1 = x - Math.cos(b) * w, y = y0 + (y1 - y0) * r / rows, hgt = (y1 - y0) / rows * 0.74, sag = t => Math.sin(t) * 7; out += poly([[x0, y + sag(a)], [x1, y + sag(b)], [x1, y + sag(b) + hgt], [x0, y + sag(a) + hgt]], rand() < night * 0.9 ? '#ffd592' : ['#3d6a78', '#2c5160', '#4b7f8c'][Math.floor(rand() * 3)], `opacity="${f(0.62 + Math.sin((a + b) / 2) * 0.35)}"`); } };
  out += `<path d="M150 236V92q0-9 92-9t92 9v144z" fill="#8f7156"/><path d="M150 92q0-9 92-9t92 9" fill="none" stroke="#e2c79c" stroke-width="3"/><path d="M168 92q74-13 148 0l-10-18q-64-8-128 0z" fill="#33505a"/>`; ring(242, 88, 100, 224, 18, 9);
  out += '<path d="M322 236V150q130-26 262 8v78z" fill="#54656a"/><path d="M322 150q130-26 262 8" fill="none" stroke="#d6dfda" stroke-width="4"/>'; for (let r = 0; r < 4; r++) for (let k = 0; k < 21; k++) { const u = (k + 0.14) / 21, x = 328 + u * 248, w = 9, y = 160 + r * 18 - Math.sin(u * Math.PI) * 13 + u * 4; out += poly([[x, y], [x + w, y - 0.4], [x + w, y + 12], [x, y + 12]], rand() < night ? '#ffd592' : '#25424d'); }
  for (let k = 0; k < 9; k++) out += `<path d="M${352 + k * 26} 244v-54" stroke="#cfd8d3" stroke-width="1.300"/><path d="M${352 + k * 26} 191q6 3 12 1v8q-6 2-12-1z" fill="${['#24459a', '#1f8a52', '#c0392f', '#d9b23c', '#e8e4d6', '#24459a', '#3f7dbd', '#b8392f', '#2f8f63'][k]}"/>`;
  return out;
}
// the lights of a drawing: sky, last sun on the front, lamps from below, ground, wet paving, the halo of a lamp
export const seatDefs = (id, sky) => `<linearGradient id="${id}-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sky[0]}"/><stop offset=".55" stop-color="${sky[1]}"/><stop offset="1" stop-color="${sky[2]}"/></linearGradient><linearGradient id="${id}-dusk" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ffcf8a" stop-opacity=".26"/><stop offset=".55" stop-color="#ffcf8a" stop-opacity="0"/><stop offset="1" stop-color="#081418" stop-opacity=".34"/></linearGradient><linearGradient id="${id}-up" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#ffc06a" stop-opacity=".36"/><stop offset="1" stop-color="#ffc06a" stop-opacity="0"/></linearGradient><linearGradient id="${id}-ground" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6b5038"/><stop offset=".3" stop-color="#2b2a24"/><stop offset="1" stop-color="#0e1512"/></linearGradient><linearGradient id="${id}-wet" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffc676" stop-opacity=".3"/><stop offset="1" stop-color="#ffc676" stop-opacity="0"/></linearGradient><radialGradient id="${id}-lamp"><stop offset="0" stop-color="#ffdf9e" stop-opacity=".75"/><stop offset=".35" stop-color="#ffb95c" stop-opacity=".22"/><stop offset="1" stop-color="#ffb95c" stop-opacity="0"/></radialGradient>`;
const drawn = new Map();   // the same building of the same day is drawn once: the Home asks for it at every redraw
// kind: a key of SEATS · date: the day of the game (its season colours the sky) · seed: the career, so that the same windows stay lit through a redraw
export function seatScene(kind = 'comune', { date = null, seed = 'politicando', className = '', align = 'xMidYMax' } = {}) {
  if (!SEATS[kind]) kind = 'comune';
  const memo = `${kind}|${seasonOf(date)}|${seed}|${className}`; if (drawn.has(memo)) return drawn.get(memo);
  const skin = SEATS[kind], id = `seat-${kind}`, rand = seeded(`${seed}|${kind}`), season = seasonOf(date), sky = SKIES[season], night = season === 'inverno' ? 0.72 : season === 'estate' ? 0.42 : 0.56;
  const stars = Array.from({ length: 26 }, () => `<circle cx="${f(rand() * 640)}" cy="${f(rand() * 92)}" r="${f(0.4 + rand() * 0.7)}"/>`).join('');
  const paving = Array.from({ length: 13 }, (_, k) => { const x = -260 + k * 97; return `<path d="M${f(320 + (x - 320) * 0.32)} 232L${x} 330"/>`; }).join('') + [238, 247, 260, 279, 305].map(y => `<path d="M0 ${y}H640"/>`).join('');
  const svg = `<svg class="seat-scene ${className}" data-seat="${kind}" data-season="${season}" viewBox="0 0 640 300" preserveAspectRatio="${align} slice" aria-hidden="true" focusable="false"><defs>${seatDefs(id, sky)}</defs><rect width="640" height="226" fill="url(#${id}-sky)"/><g fill="#fff" opacity=".55">${stars}</g>`
    + `<g fill="#0f2024" opacity=".8"><path d="M0 214v-30h34v-12h40v18h30v-26l18-9 18 9v50zM470 220v-40h36v-16h44v-8q0-26 24-28 24 2 24 28v20h42v44z"/><path d="M573 129v-9" stroke="#0f2024" stroke-width="3"/></g><path d="M0 222h640v78H0z" fill="url(#${id}-ground)"/>`
    + `${pine(52, 230, 96)}${pine(612, 232, 82)}<ellipse cx="330" cy="236" rx="262" ry="11" fill="#000" opacity=".35"/>${skin.europe ? europe(id, rand, night) : palace(skin, id, rand, night)}`
    + `<g stroke="#000" stroke-opacity=".26" stroke-width="1" fill="none">${paving}</g><g fill="url(#${id}-wet)">${[[120, 34], [205, 44], [300, 38], [392, 30], [470, 24]].map(([x, w]) => `<path d="M${x} 238h${w}l${Math.round((x + w / 2 - 320) * 0.1)} 58h${-w}z"/>`).join('')}</g>${lamp(80, 252, 54, id)}${lamp(566, 250, 50, id)}${lamp(24, 284, 88, id)}`
    + `${person(196, 250, 1)}${person(205, 251, 1.05, '#151a18')}${person(388, 254, 1.15)}${person(470, 246, 0.9, '#151a18')}${person(300, 247, 0.85)}</svg>`;
  if (drawn.size > 6) drawn.clear(); drawn.set(memo, svg); return svg;
}
export const SEAT_KINDS = Object.freeze(Object.keys(SEATS));
