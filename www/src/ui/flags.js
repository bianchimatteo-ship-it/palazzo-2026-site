// Local SVG flags of the countries of the diplomacy (core/diplomacy-engine.js): no emoji, no network, drawn once as strings (3:2, viewBox 30×20) and reused everywhere a country name appears.
// Each flag is keyed by the id of the country in the game and carries its ISO 3166-1 alpha-2 code; the visible name stays next to it, the flag itself is an image with a text for screen readers.
const R = (x, y, w, h, fill) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"/>`;
const star = (cx, cy, r, fill = '#fff', rot = -90) => `<polygon fill="${fill}" points="${Array.from({ length: 10 }, (_, i) => { const a = (rot + i * 36) * Math.PI / 180; const d = i % 2 ? r * 0.382 : r; return `${(cx + d * Math.cos(a)).toFixed(2)},${(cy + d * Math.sin(a)).toFixed(2)}`; }).join(' ')}"/>`;
const circle = (cx, cy, r, fill) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}"/>`;
const hbands = (...colors) => colors.map((c, i) => R(0, i * 20 / colors.length, 30, 20 / colors.length + 0.05, c)).join('');
const vbands = (...colors) => colors.map((c, i) => R(i * 30 / colors.length, 0, 30 / colors.length + 0.05, 20, c)).join('');
const crescent = (cx, cy, r, fill, bg, shift = r * 0.28) => `${circle(cx, cy, r, fill)}${circle(cx + shift, cy, r * 0.8, bg)}`;
const usa = () => { let s = ''; for (let i = 0; i < 13; i++) s += R(0, i * 20 / 13, 30, 20 / 13 + 0.05, i % 2 ? '#fff' : '#B22234'); s += R(0, 0, 13, 10.77, '#3C3B6E'); for (let row = 0; row < 5; row++) for (let col = 0; col < (row % 2 ? 4 : 5); col++) s += circle(1.6 + col * 2.4 + (row % 2 ? 1.2 : 0), 1.5 + row * 1.9, 0.5, '#fff'); return s; };
const uk = () => `${R(0, 0, 30, 20, '#012169')}<path d="M0 0L30 20M30 0L0 20" stroke="#fff" stroke-width="4"/><path d="M0 0L30 20M30 0L0 20" stroke="#C8102E" stroke-width="1.4"/><path d="M15 0V20M0 10H30" stroke="#fff" stroke-width="6.5"/><path d="M15 0V20M0 10H30" stroke="#C8102E" stroke-width="3.8"/>`;
const greece = () => { let s = ''; for (let i = 0; i < 9; i++) s += R(0, i * 20 / 9, 30, 20 / 9 + 0.05, i % 2 ? '#fff' : '#0D5EAF'); return `${s}${R(0, 0, 11.1, 11.2, '#0D5EAF')}${R(4.4, 0, 2.2, 11.2, '#fff')}${R(0, 4.5, 11.1, 2.2, '#fff')}`; };
const canada = () => `${R(0, 0, 30, 20, '#fff')}${R(0, 0, 7.5, 20, '#D52B1E')}${R(22.5, 0, 7.5, 20, '#D52B1E')}<path fill="#D52B1E" d="M15 3.2l1.5 2.8 1.4-.6-.5 3.4 2.3-2 .4 1 1.6-.4-.7 2.5 1 .6-3.6 3.1.4 1.3-3.8-.5V17h-1v-3.6l-3.8.5.4-1.3-3.6-3.1 1-.6-.7-2.5 1.6.4.4-1 2.3 2-.5-3.4 1.4.6z"/>`;
const india = () => `${hbands('#FF9933', '#fff', '#138808')}<circle cx="15" cy="10" r="2.9" fill="none" stroke="#000080" stroke-width=".5"/>${Array.from({ length: 12 }, (_, i) => { const a = i * Math.PI / 12; return `<path d="M${(15 - 2.9 * Math.cos(a)).toFixed(2)} ${(10 - 2.9 * Math.sin(a)).toFixed(2)}L${(15 + 2.9 * Math.cos(a)).toFixed(2)} ${(10 + 2.9 * Math.sin(a)).toFixed(2)}" stroke="#000080" stroke-width=".25"/>`; }).join('')}`;
const brazil = () => `${R(0, 0, 30, 20, '#009C3B')}<polygon points="15,1.8 27.6,10 15,18.2 2.4,10" fill="#FFDF00"/>${circle(15, 10, 4.4, '#002776')}<path d="M10.8 8.8c3.2-.8 6.8-.2 9.6 2" stroke="#fff" stroke-width=".9" fill="none"/>`;
const china = () => `${R(0, 0, 30, 20, '#DE2910')}${star(5, 5, 3, '#FFDE00')}${star(10, 2, 1, '#FFDE00', -74)}${star(12, 4, 1, '#FFDE00', -50)}${star(12, 7, 1, '#FFDE00', -20)}${star(10, 9, 1, '#FFDE00', 10)}`;
export const FLAGS = Object.freeze({
  francia: { iso: 'FR', svg: vbands('#0055A4', '#fff', '#EF4135') },
  germania: { iso: 'DE', svg: hbands('#000', '#DD0000', '#FFCE00') },
  spagna: { iso: 'ES', svg: `${R(0, 0, 30, 20, '#AA151B')}${R(0, 5, 30, 10, '#F1BF00')}${R(7, 8, 3, 4.5, '#AD1519')}` },
  polonia: { iso: 'PL', svg: hbands('#fff', '#DC143C') },
  'stati-uniti': { iso: 'US', svg: usa() },
  'regno-unito': { iso: 'GB', svg: uk() },
  turchia: { iso: 'TR', svg: `${R(0, 0, 30, 20, '#E30A17')}${crescent(10.6, 10, 5, '#fff', '#E30A17', 1.3)}${star(16, 10, 2.3, '#fff', -90 + 18)}` },
  cina: { iso: 'CN', svg: china() },
  libia: { iso: 'LY', svg: `${R(0, 0, 30, 20, '#000')}${R(0, 0, 30, 5, '#E70013')}${R(0, 15, 30, 5, '#239E46')}${crescent(14.6, 10, 3.4, '#fff', '#000', 0.9)}${star(17.4, 10, 1.3, '#fff', -90)}` },
  egitto: { iso: 'EG', svg: `${hbands('#CE1126', '#fff', '#000')}${circle(15, 10, 1.7, '#C09300')}` },
  grecia: { iso: 'GR', svg: greece() },
  'paesi-bassi': { iso: 'NL', svg: hbands('#AE1C28', '#fff', '#21468B') },
  svezia: { iso: 'SE', svg: `${R(0, 0, 30, 20, '#006AA7')}${R(9, 0, 4, 20, '#FECC00')}${R(0, 8, 30, 4, '#FECC00')}` },
  canada: { iso: 'CA', svg: canada() },
  giappone: { iso: 'JP', svg: `${R(0, 0, 30, 20, '#fff')}${circle(15, 10, 6, '#BC002D')}` },
  india: { iso: 'IN', svg: india() },
  brasile: { iso: 'BR', svg: brazil() },
  'emirati-arabi': { iso: 'AE', svg: `${R(0, 0, 30, 20, '#fff')}${R(0, 0, 30, 6.7, '#00732F')}${R(0, 13.3, 30, 6.7, '#000')}${R(0, 0, 7.5, 20, '#FF0000')}` },
  algeria: { iso: 'DZ', svg: `${R(0, 0, 15, 20, '#006233')}${R(15, 0, 15, 20, '#fff')}${crescent(15.6, 10, 4.6, '#D21034', '#fff', 1.4)}${star(17.2, 10, 2, '#D21034', -90)}` },
  tunisia: { iso: 'TN', svg: `${R(0, 0, 30, 20, '#E70013')}${circle(15, 10, 5.6, '#fff')}${crescent(14.2, 10, 3.9, '#E70013', '#fff', 0.9)}${star(15.8, 10, 1.9, '#E70013', -90)}` }
});
const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const flagIso = id => FLAGS[id]?.iso ?? null;
// <span class="flag"> with the drawn flag; `name` is the country name shown by the caller (it is repeated only for assistive technology).
export function flag(id, name = '') {
  const item = FLAGS[id];
  if (!item) return '';
  return `<span class="flag" role="img" data-flag="${item.iso}" aria-label="Bandiera: ${escape(name || id)}"><svg viewBox="0 0 30 20" width="24" height="16" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">${item.svg}</svg></span>`;
}
