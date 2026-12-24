// The drawings of the wardrobe of the Politicando Pass, season «La vita delle Istituzioni» (core/avatar.js, options with `pass`): the same 120 x 120 bust and the same full figure of ui/avatar-svg.js and ui/stage-art.js, whose helpers are
// used here. Loaded only when somebody wears or looks at one of these items (avatar-svg.js asks for it by itself). Coordinates of the figure: feet at y = 0, hips at -105, shoulders at -200; the bust ends at y = -167.
import { BODY_PATH, buttons, GOLD, lapels, sashBands, shade, SHIRT, SHIRT_V, tie, useSeasonArt } from './avatar-svg.js?v=20261224-13';
const SILVER = '#cfd4dd', RED = '#8c2232', IVORY = '#f4efe4', GREEN = '#2f6f4a';
const clip = (uid, inner) => `<clipPath id="${uid}-sb"><path d="${BODY_PATH}"/></clipPath><g clip-path="url(#${uid}-sb)">${inner}</g>`;
const base = c => `<path d="${BODY_PATH}" fill="${c}"/>`;
// a laurel twig along a line: the embroidery of the ceremonial clothes
const twig = (x, y, dx, dy, n, color, size = 1) => { const len = Math.hypot(dx, dy) || 1, nx = -dy / len, ny = dx / len; return `<path d="M${x} ${y}L${(x + dx * (n - 1)).toFixed(1)} ${(y + dy * (n - 1)).toFixed(1)}" stroke="${color}" stroke-width="${(.5 * size).toFixed(2)}"/>` + Array.from({ length: n }, (_, k) => { const cx = x + dx * k, cy = y + dy * k, a = Math.atan2(dy, dx) * 180 / Math.PI; return [1, -1].map(s => `<ellipse cx="${(cx + nx * 1.5 * s * size).toFixed(1)}" cy="${(cy + ny * 1.5 * s * size).toFixed(1)}" rx="${(1.7 * size).toFixed(2)}" ry="${(.75 * size).toFixed(2)}" transform="rotate(${(a + 38 * s).toFixed(0)} ${(cx + nx * 1.5 * s * size).toFixed(1)} ${(cy + ny * 1.5 * s * size).toFixed(1)})" fill="${color}"/>`).join(''); }).join(''); };
const collarStand = (c, trim) => `<path d="M48.6 91L52 88.6L60 97L68 88.6L71.4 91L60 103.6Z" fill="${c}"/><path d="M48.6 91L60 103.6L71.4 91" stroke="${trim}" stroke-width="1.1" fill="none"/>`;
const star = (cx, cy, r, fill = GOLD, edge = '#8e6f26') => `<path d="${Array.from({ length: 10 }, (_, k) => { const a = -Math.PI / 2 + k * Math.PI / 5, q = k % 2 ? r * .45 : r; return `${k ? 'L' : 'M'}${(cx + q * Math.cos(a)).toFixed(2)} ${(cy + q * Math.sin(a)).toFixed(2)}`; }).join('')}Z" fill="${fill}" stroke="${edge}" stroke-width=".4"/>`;
const chain = (y, w, color = GOLD) => `<path d="M${60 - w} ${y}Q60 ${y + 20} ${60 + w} ${y}" stroke="${shade(color, -.4)}" stroke-width="2.6" fill="none"/><path d="M${60 - w} ${y}Q60 ${y + 20} ${60 + w} ${y}" stroke="${color}" stroke-width="1.9" fill="none" stroke-dasharray="2.6 1"/>`;
const tricolour = (x, y, w, h) => ['#2f9462', IVORY, '#cf4a3a'].map((fill, k) => `<rect x="${(x + k * w / 3).toFixed(2)}" y="${y}" width="${(w / 3).toFixed(2)}" height="${h}" fill="${fill}"/>`).join('');

// ---------- the bust ----------
function tails(c, metal, uid) {   // the ceremonial tailcoat: high embroidered collar, ivory waistcoat, white bow tie
  return `${base(c)}<path d="M49 91L60 122L71 91L66 88.6L60 95L54 88.6Z" fill="${IVORY}"/><path d="M52.4 100L60 124L67.6 100L65 122H55Z" fill="${shade(IVORY, -.08)}"/>${buttons([60], [108, 114, 120], metal)}`
    + `<path d="M49 91L56 124L38 124L33 101Z" fill="${shade(c, -.25)}"/><path d="M71 91L64 124L82 124L87 101Z" fill="${shade(c, -.25)}"/>${clip(uid, twig(41, 99, 1.5, 4.6, 6, metal) + twig(79, 99, -1.5, 4.6, 6, metal) + twig(18, 108, 3.4, -2.2, 4, metal, .9) + twig(102, 108, -3.4, -2.2, 4, metal, .9))}`
    + `<path d="M49 91L56 124M71 91L64 124" stroke="${metal}" stroke-width="1"/>`;
}
const WHITE_TIE = `<path d="M60 97L53.4 93.4V100.6ZM60 97L66.6 93.4V100.6Z" fill="#fbf8f0" stroke="#cfc6b0" stroke-width=".4"/><circle cx="60" cy="97" r="1.7" fill="#efe8d8" stroke="#cfc6b0" stroke-width=".4"/>`;
function legislatura(c, uid, gold, tieless) {   // the look of level 30: brocade panels, tricolour on the collar, the chain with the star
  const metal = gold ? '#fff0c4' : GOLD;
  return `${base(c)}${clip(uid, Array.from({ length: 14 }, (_, k) => { const x = 16 + (k % 7) * 15, y = 101 + Math.floor(k / 7) * 13 + (k % 2) * 5; return `<path d="M${x} ${y - 3}Q${x + 2.6} ${y} ${x} ${y + 3}Q${x - 2.6} ${y} ${x} ${y - 3}Z" fill="${shade(c, gold ? .28 : .16)}" opacity=".8"/>`; }).join(''))}${SHIRT_V}${tieless ? '' : tie(gold ? '#23483a' : '#1f3b2e')}${lapels(shade(c, gold ? -.02 : .12), metal)}`
    + `<path d="M35 101L49 91L50.6 92.6L37 102.4ZM85 101L71 91L69.4 92.6L83 102.4Z" fill="#2f9462"/><path d="M37 102.4L50.6 92.6L52 94.4L39 103.8ZM83 102.4L69.4 92.6L68 94.4L81 103.8Z" fill="${IVORY}"/><path d="M39 103.8L52 94.4L53.2 96L41 105.2ZM81 103.8L68 94.4L66.8 96L79 105.2Z" fill="#cf4a3a"/>`
    + `${chain(100, 22, metal)}<circle cx="60" cy="112.4" r="5.4" fill="${gold ? '#23483a' : '#20372c'}" stroke="${metal}" stroke-width="1.1"/>${star(60, 112.4, 3.7, metal)}`;
}
// the great gala of the palace (the Presidenziale chest): a high collar, golden frogging from the neck to the waist, a half cape lined in crimson on one shoulder, held by a chain
const frog = (y, w, metal) => `<path d="M${60 - w} ${y}Q${60 - w * .5} ${y + 3.4} 60 ${y + 1.6}Q${60 + w * .5} ${y + 3.4} ${60 + w} ${y}" stroke="${metal}" stroke-width="1.7" fill="none"/>${[-1, 1].map(s => `<circle cx="${60 + s * w}" cy="${y}" r="1.7" fill="none" stroke="${metal}" stroke-width="1.1"/>`).join('')}<circle cx="60" cy="${y + 1.6}" r="1.9" fill="${metal}" stroke="#8e6f26" stroke-width=".4"/>`;
function granGala(c, uid) {
  return `${base(c)}${clip(uid, `<path d="M60 92V124" stroke="${shade(c, -.4)}" stroke-width="1"/>${[104, 110.6, 117.2].map((y, k) => frog(y, 15 - k * .6, GOLD)).join('')}<path d="M66 90L112 98V124H92Q86 104 66 96Z" fill="${RED}"/><path d="M69 90L112 96V124H98Q92 103 69 95Z" fill="${shade(c, .1)}"/><path d="M69 95Q92 103 98 124" stroke="${GOLD}" stroke-width="1.7" fill="none"/>${twig(104, 103, -.6, 5, 4, GOLD, .9)}<path d="M8 112Q18 98 34 97L30 106Q18 108 12 118Z" fill="${GOLD}"/>${Array.from({ length: 7 }, (_, k) => `<path d="M${12 + k * 3.2} ${115 - k * 1.7}l-1 6" stroke="${shade(GOLD, -.25)}" stroke-width="1.3"/>`).join('')}`)}`
    + `${collarStand(shade(c, .08), GOLD)}${twig(52.4, 95, 2.2, 2.6, 3, GOLD, .7)}${twig(67.6, 95, -2.2, 2.6, 3, GOLD, .7)}<path d="M46 99Q58 109 74 98" stroke="${shade(GOLD, -.4)}" stroke-width="2" fill="none"/><path d="M46 99Q58 109 74 98" stroke="${GOLD}" stroke-width="1.4" fill="none" stroke-dasharray="2.2 1"/><circle cx="74.4" cy="97.6" r="3" fill="${GOLD}" stroke="#8e6f26" stroke-width=".5"/>${star(74.4, 97.6, 2, '#fff6da', 'none')}`;
}
export function outfit(kind, c, uid, { tieless = false, left = false, right = false } = {}) {
  if (kind === 'rappresentanza') return `${base(c)}${SHIRT_V}<path d="M52 100L60 122L68 100L66 118H54Z" fill="#d9ceb4"/>${buttons([60], [112, 118], '#8a6a43')}${tieless ? '' : tie(GREEN)}${lapels(shade(c, .14), GOLD)}<path d="M20 112L34 101M100 112L86 101" stroke="${GOLD}" stroke-width=".9" opacity=".8"/>${left ? '' : `<rect x="40.4" y="106" width="8" height="4.6" rx=".6" fill="${IVORY}" stroke="${GOLD}" stroke-width=".5"/>${tricolour(41, 106.6, 6.8, 3.4)}`}${right ? '' : `<path d="M72.4 106.4L74.2 102.6L76 105.2L77.8 102.2L79.6 106.4Z" fill="${GREEN}" stroke="${shade(GREEN, -.3)}" stroke-width=".4"/>`}`;
  if (kind === 'cerimoniale') return tails(c, GOLD, uid) + (tieless ? '' : WHITE_TIE);
  if (kind === 'cerimoniale-notte') return tails(c, SILVER, uid) + (tieless ? '' : WHITE_TIE) + (left ? '' : star(42, 118, 3, SILVER, '#8e95a3'));
  if (kind === 'alta-corte') return `${base(c)}<path d="M49 91L55 124H34L28 98Z" fill="${RED}"/><path d="M71 91L65 124H86L92 98Z" fill="${RED}"/><path d="M49 91L55 124M71 91L65 124" stroke="${GOLD}" stroke-width="1"/>${clip(uid, twig(38, 100, 1.2, 5, 5, GOLD) + twig(82, 100, -1.2, 5, 5, GOLD))}${SHIRT}<path d="M54.6 95L65.4 95L67.4 113Q63.6 116 60 113.4Q56.4 116 52.6 113Z" fill="#fbf8f0" stroke="#d5ccb8" stroke-width=".5"/><path d="M57 97L55.6 113M60 97V113.4M63 97L64.4 113" stroke="#d5ccb8" stroke-width=".6"/><path d="M54 104Q60 107 66 104" stroke="#d5ccb8" stroke-width=".5" fill="none"/>`;
  if (kind === 'abito-rappresentanza') return `${base(c)}${SHIRT_V}${tieless ? '' : `<path d="M60 97L54 93.6V100.4ZM60 97L66 93.6V100.4Z" fill="#16130f"/><circle cx="60" cy="97" r="1.5" fill="#16130f"/>`}<path d="M49 91Q38 100 44 112Q50 120 60 122Q46 124 38 124Q30 108 36 99Z" fill="#351019"/><path d="M71 91Q82 100 76 112Q70 120 60 122Q74 124 82 124Q90 108 84 99Z" fill="#351019"/><path d="M49 91Q38 100 44 112Q50 120 60 122Q70 120 76 112Q82 100 71 91" stroke="${GOLD}" stroke-width=".9" fill="none"/>${left ? '' : `<circle cx="41" cy="107" r="2.6" fill="${GOLD}" stroke="#8e6f26" stroke-width=".4"/><circle cx="41" cy="107" r="1.1" fill="${GREEN}"/>`}`;
  if (kind === 'legislatura') return legislatura(c, uid, false, tieless);
  if (kind === 'legislatura-oro') return legislatura(c, uid, true, tieless);
  if (kind === 'gran-gala') return granGala(c, uid);
  return '';
}
// ---------- the front of the figure below the bust ----------
const stud = (x, y, f) => `<circle cx="${x}" cy="${y}" r="1.9" fill="${f}" stroke="${shade(f, -.35)}" stroke-width=".35"/>`;
export function torso(kind, c) {
  const body = `<path d="M-48 -167L-44 -104 44 -104 48 -167Z" fill="${c}"/>`, hip = `<path d="M-44 -104Q0 -99 44 -104" stroke="${shade(c, -.5)}" stroke-width="2" fill="none"/>`, pockets = color => `<path d="M-38 -128H-20M20 -128H38" stroke="${color}" stroke-width="1.6" stroke-linecap="round"/>`;
  if (kind === 'rappresentanza') return `${body}<path d="M0 -167V-106" stroke="${shade(c, -.35)}" stroke-width="1"/>${stud(0, -160, GOLD)}${stud(0, -144, GOLD)}${pockets(GOLD)}<path d="M-46 -120L-44 -104M46 -120L44 -104" stroke="${GOLD}" stroke-width="1"/>${hip}`;
  if (kind === 'cerimoniale' || kind === 'cerimoniale-notte') { const metal = kind === 'cerimoniale' ? GOLD : SILVER; return `<path d="M-48 -167L-50 -60Q-34 -56 -26 -70L-22 -118H22L26 -70Q34 -56 50 -60L48 -167Z" fill="${c}"/><path d="M-4 -167L-20 -118Q0 -108 20 -118L4 -167Z" fill="${IVORY}"/><path d="M-20 -118Q0 -108 20 -118L18 -104H-18Z" fill="${shade(c, -.5)}"/>${stud(0, -158, metal)}${stud(0, -146, metal)}${stud(0, -134, metal)}${twig(-30, -160, -1, 11, 8, metal, 1.5)}${twig(30, -160, 1, 11, 8, metal, 1.5)}<path d="M-4 -167L-20 -118L-26 -70M4 -167L20 -118L26 -70" stroke="${metal}" stroke-width="1.2" fill="none"/>`; }
  if (kind === 'alta-corte') return `<path d="M-48 -167L-60 -34Q0 -24 60 -34L48 -167Z" fill="${c}"/><path d="M-5 -167L-26 -167L-32 -30Q-20 -27.6 -9 -27ZM5 -167L26 -167L32 -30Q20 -27.6 9 -27Z" fill="${RED}"/><path d="M-5 -167L-9 -27M5 -167L9 -27" stroke="${GOLD}" stroke-width="1.2"/>${twig(-18, -158, -.6, 13, 9, GOLD, 1.6)}${twig(18, -158, .6, 13, 9, GOLD, 1.6)}<path d="M-44 -150L-52 -36M44 -150L52 -36" stroke="${shade(c, .25)}" stroke-width="1.2" opacity=".6"/><path d="M-60 -36Q0 -26 60 -36" stroke="${GOLD}" stroke-width="2.2" fill="none"/><rect x="-46" y="-112" width="92" height="7" fill="${RED}"/><path d="M-8 -105L-10 -76H-3L-2 -105ZM8 -105L10 -78H3L2 -105Z" fill="${shade(RED, -.15)}" stroke="${GOLD}" stroke-width=".6"/>`;
  if (kind === 'abito-rappresentanza') return `${body}<path d="M0 -167V-106" stroke="${shade(c, -.4)}" stroke-width="1"/>${[-160, -147].map(y => `<path d="M-6 ${y}H6" stroke="${GOLD}" stroke-width="1.3"/>${stud(-6, y, GOLD)}${stud(6, y, GOLD)}`).join('')}${pockets('#351019')}<path d="M-47 -150Q-30 -138 -44 -106M47 -150Q30 -138 44 -106" stroke="${shade(c, .22)}" stroke-width="1" fill="none" opacity=".6"/>${hip}`;
  if (kind === 'legislatura' || kind === 'legislatura-oro') { const gold = kind.endsWith('oro'), metal = gold ? '#fff0c4' : GOLD; return `<path d="M-48 -167L-52 -78Q0 -70 52 -78L48 -167Z" fill="${c}"/>${Array.from({ length: 24 }, (_, k) => { const x = -40 + (k % 6) * 16, y = -158 + Math.floor(k / 6) * 20 + (k % 2) * 8; return `<path d="M${x} ${y - 5}Q${x + 4} ${y} ${x} ${y + 5}Q${x - 4} ${y} ${x} ${y - 5}Z" fill="${shade(c, gold ? .28 : .16)}" opacity=".8"/>`; }).join('')}<path d="M0 -167V-76" stroke="${shade(c, -.4)}" stroke-width="1.2"/>${[-160, -146, -132, -118].map(y => stud(-7, y, metal) + stud(7, y, metal)).join('')}<rect x="-46" y="-110" width="92" height="6.6" fill="${gold ? '#23483a' : '#20372c'}"/><path d="M-46 -110H46M-46 -103.4H46" stroke="${metal}" stroke-width="1"/><circle cx="0" cy="-106.7" r="5.6" fill="${metal}" stroke="#8e6f26" stroke-width=".6"/>${star(0, -106.7, 3.6, gold ? '#23483a' : '#20372c', 'none')}<path d="M-52 -79.4Q0 -71.4 52 -79.4" stroke="#2f9462" stroke-width="1.8" fill="none"/><path d="M-51.8 -81.4Q0 -73.4 51.8 -81.4" stroke="${IVORY}" stroke-width="1.8" fill="none"/><path d="M-51.6 -83.4Q0 -75.4 51.6 -83.4" stroke="#cf4a3a" stroke-width="1.8" fill="none"/>`; }
  if (kind === 'gran-gala') {
    const line = y => `<path d="M-26 ${y}Q-13 ${y + 6} 0 ${y + 3}Q13 ${y + 6} 26 ${y}" stroke="${GOLD}" stroke-width="2.6" fill="none"/><circle cx="-26" cy="${y}" r="2.6" fill="none" stroke="${GOLD}" stroke-width="1.6"/><circle cx="26" cy="${y}" r="2.6" fill="none" stroke="${GOLD}" stroke-width="1.6"/>${stud(0, y + 3, GOLD)}`;
    return `<path d="M-48 -167L-45 -100Q-22 -92 0 -90Q22 -92 45 -100L48 -167Z" fill="${c}"/><path d="M0 -167V-92" stroke="${shade(c, -.4)}" stroke-width="1.2"/>${[-160, -147, -134].map(line).join('')}<path d="M-46 -121H46V-108H-46Z" fill="${RED}"/><path d="M-46 -121H46M-46 -108H46" stroke="${GOLD}" stroke-width="1.4"/><circle cx="0" cy="-114.5" r="7" fill="${GOLD}" stroke="#8e6f26" stroke-width=".7"/>${star(0, -114.5, 4.8, '#17213f', 'none')}<path d="M-45 -100Q-22 -92 0 -90Q22 -92 45 -100" stroke="${GOLD}" stroke-width="2" fill="none"/>
      <path d="M22 -167Q34 -120 30 -52Q48 -46 68 -58Q62 -120 50 -167Z" fill="${RED}"/><path d="M28 -167Q42 -120 38 -50Q54 -48 68 -58Q62 -120 50 -167Z" fill="${shade(c, .1)}"/><path d="M28 -167Q42 -120 38 -50" stroke="${GOLD}" stroke-width="2.2" fill="none"/><path d="M30 -52Q48 -46 68 -58" stroke="${GOLD}" stroke-width="2.2" fill="none"/><path d="M48 -150Q56 -110 54 -58M58 -140Q63 -100 62 -62" stroke="${shade(c, -.35)}" stroke-width="1.3" fill="none"/>${twig(46, -66, 5, -1.6, 4, GOLD, 1.2)}`;
  }
  return body;
}
// the trim of the sleeve (x: the left edge of the arm)
export function sleeve(kind, x, c) {
  const band = (color, w = 2.2, y = -112) => `<path d="M${x + 2} ${y}H${x + 18}" stroke="${color}" stroke-width="${w}" stroke-linecap="round"/>`;
  if (kind === 'rappresentanza') return band(GOLD, 1.6) + band(GREEN, 1.6, -115);
  if (kind === 'cerimoniale' || kind === 'cerimoniale-notte') { const metal = kind === 'cerimoniale' ? GOLD : SILVER; return band(metal, 1.4, -111) + band(metal, 1.4, -124) + twig(x + 5, -117.5, 5, 0, 3, metal, 1.2); }
  if (kind === 'alta-corte') return `<path d="M${x - 1} -126H${x + 21}L${x + 24} -108H${x - 4}Z" fill="${RED}"/><path d="M${x - 4} -108H${x + 24}" stroke="${GOLD}" stroke-width="1.4"/>`;
  if (kind === 'abito-rappresentanza') return `<rect x="${x + 1.5}" y="-119" width="17" height="9" rx="1.4" fill="#351019"/><path d="M${x + 1.5} -119H${x + 18.5}" stroke="${GOLD}" stroke-width=".9"/>`;
  if (kind.startsWith('legislatura')) { const metal = kind.endsWith('oro') ? '#fff0c4' : GOLD; return [['#2f9462', -122], [IVORY, -119.4], ['#cf4a3a', -116.8]].map(([f, y]) => `<path d="M${x + 1.6} ${y}H${x + 18.4}" stroke="${f}" stroke-width="2.6"/>`).join('') + band(metal, 1.6, -112); }
  if (kind === 'gran-gala') return `<path d="M${x + 1.4} -110V-122L${x + 10} -132L${x + 18.6} -122V-110Z" fill="${RED}"/><path d="M${x + 1.4} -122L${x + 10} -132L${x + 18.6} -122" stroke="${GOLD}" stroke-width="1.8" fill="none"/>${band(GOLD, 1.8, -111)}${stud(x + 10, -117, GOLD)}`;
  return '';
}
// ---------- trousers and shoes ----------
export const CUTS = Object.freeze({ rappresentanza: { inset: 1.6 }, cerimoniale: { inset: 2.2 }, 'alta-corte': { inset: 1.2 }, 'abito-rappresentanza': { inset: 2.4 }, legislatura: { inset: 1.8 }, 'gran-gala': { inset: 2.6 } });
export function trousers(kind, x, side, c) {
  const edge = side === 'l' ? x + 1.6 : x + 22, band = (color, w, dx = 0) => `<rect x="${edge + dx}" y="-108" width="${w}" height="100" fill="${color}"/>`;
  if (kind === 'rappresentanza') return band(GOLD, 1.1, .6);
  if (kind === 'cerimoniale') return band(GOLD, 3) + Array.from({ length: 9 }, (_, k) => `<path d="M${edge + 1.5} ${-103 + k * 11}l1 2.4l-1 2.4l-1 -2.4Z" fill="${shade(GOLD, -.45)}"/>`).join('');
  if (kind === 'alta-corte') return band(RED, 1.6);
  if (kind === 'abito-rappresentanza') return band('#5f2433', 3.4);
  if (kind === 'legislatura') return band('#2f9462', 1.3, -.4) + band(IVORY, 1.3, .9) + band('#cf4a3a', 1.3, 2.2);
  if (kind === 'gran-gala') return band(GOLD, 1.5, -1) + band(GOLD, 1.5, 1.9) + `<path d="M${x + 12} -100V-14" stroke="${shade(c, -.16)}" stroke-width="1"/>`;
  return '';
}
export function shoes(kind, seam, laces) {
  if (kind === 'rappresentanza') return seam('M-9.4 5.4Q0 .8 9.4 5.4', GOLD) + laces() + `<path d="M-10.8 9Q0 12 10.8 9" stroke="${GREEN}" stroke-width=".8" fill="none"/>`;
  if (kind === 'cerimoniale') return `<rect x="-3.6" y="-.4" width="7.2" height="5" rx="1.2" fill="none" stroke="${GOLD}" stroke-width="1.2"/><path d="M0 -.4V4.6" stroke="${GOLD}" stroke-width=".8"/><ellipse cx="-3" cy="8" rx="5" ry="1.4" fill="#fff" opacity=".55"/>`;
  if (kind === 'legislatura') return seam('M-9.4 5.4Q0 .8 9.4 5.4', GOLD, 1) + star(0, 1.8, 2.6) + `<path d="M-7 8.6Q0 10.6 7 8.6" stroke="#fff" stroke-width=".8" fill="none" opacity=".4"/>`;
  if (kind === 'gran-gala') return `<path d="M-10.6 7Q0 10.4 10.6 7" stroke="${GOLD}" stroke-width="1.5" fill="none"/><path d="M-6 -1.4Q0 2 6 -1.4" stroke="${GOLD}" stroke-width="1.4" fill="none"/>${star(0, 1.6, 2.2)}<ellipse cx="-4" cy="5" rx="4" ry="1.1" fill="#fff" opacity=".5"/>`;
  return '';
}
// ---------- accessories, wrist, headwear ----------
export function accessory(kind, uid) {
  if (kind === 'fascia-rappresentanza') return clip(`${uid}f`, sashBands(34, 90, 5, 0.71, 36)) + `<circle cx="54" cy="117" r="4.4" fill="${GOLD}" stroke="#8e6f26" stroke-width=".6"/>${star(54, 117, 2.8, IVORY, '#8e6f26')}`;
  if (kind === 'collare-onore') return `${chain(96, 27)}<path d="M60 108L62.2 112.4L67 113L63.4 116.2L64.4 121L60 118.6L55.6 121L56.6 116.2L53 113L57.8 112.4Z" fill="${IVORY}" stroke="${GOLD}" stroke-width=".9"/><circle cx="60" cy="115" r="2.2" fill="${GREEN}" stroke="${GOLD}" stroke-width=".6"/>`;
  return '';
}
// the sash goes on below the bust, down to the hip
export const accessoryTorso = kind => (kind === 'fascia-rappresentanza' ? `<clipPath id="tssash"><path d="M-48 -167L-44 -104 44 -104 48 -167Z"/></clipPath><g clip-path="url(#tssash)"><g transform="translate(-60 -291)">${sashBands(58.14, 124, 5, 0.71, 70)}</g></g>` : '');
export function wrist(kind, x, y, dial, strap) {
  const c = x + 10;
  if (kind === 'gemelli-rappresentanza') return `<rect x="${x + .6}" y="${y - 5}" width="19" height="7.4" rx="1.6" fill="${IVORY}" stroke="#cfc6b0" stroke-width=".6"/><rect x="${c - 3.6}" y="${y - 4.2}" width="7.2" height="5.8" rx="1" fill="${GOLD}" stroke="#8e6f26" stroke-width=".6"/>${tricolour(c - 2.4, y - 3, 4.8, 3.4)}`;
  if (kind === 'cronografo-aula') return strap('#20372c', '#101c16', GOLD) + dial('#f7f0dc', '#20372c', GOLD, '#fff') + `<path d="M${c - 3} ${y + 2.8}A4 4 0 0 0 ${c + 3} ${y + 2.8}" stroke="${GREEN}" stroke-width="1" fill="none"/>`;
  return '';
}
export const HAT_EDGES = Object.freeze({ 'tocco-onore': 30, 'basco-istituzionale': 32 });
export function headwear(kind) {
  if (kind === 'tocco-onore') return `<path d="M41 34L39.6 16Q60 10 80.4 16L79 34Q60 28 41 34Z" fill="#1c1b20"/><path d="M39.6 16Q60 22 80.4 16Q60 10 39.6 16Z" fill="#2c2a30"/><path d="M48 18.6L48.6 31M56 19.6L56.2 30M64 19.6L63.8 30M72 18.6L71.4 31" stroke="#0e0d11" stroke-width="1" opacity=".8"/><path d="M40.7 30Q60 24 79.3 30L79 34.4Q60 28.6 41 34.4Z" fill="${RED}"/><path d="M40.7 30Q60 24 79.3 30M41 34.4Q60 28.6 79 34.4" stroke="${GOLD}" stroke-width="1" fill="none"/>${star(60, 22, 3.6)}<path d="M80 17Q86 24 83.6 33" stroke="${GOLD}" stroke-width="1.2" fill="none"/><path d="M82 32.6H85.4L86 40H81.6Z" fill="${GOLD}" stroke="#8e6f26" stroke-width=".4"/>`;
  if (kind === 'basco-istituzionale') return `<path d="M36.6 35Q34 19 58 16.4Q88 15 91 27Q91 33.6 83.4 35Q60 29 36.6 35Z" fill="#20372c"/><path d="M42 24Q56 17.6 76 19" stroke="#3b5f4e" stroke-width="1.2" fill="none" opacity=".7"/><path d="M36.8 35.4Q60 28.6 83.2 35.4L82.6 38Q60 32 37.4 38Z" fill="#14241c"/><path d="M36.8 35.4Q60 28.6 83.2 35.4" stroke="${GOLD}" stroke-width="1" fill="none"/><path d="M43 23.4H52V30Q47.5 34.4 43 30Z" fill="${IVORY}" stroke="${GOLD}" stroke-width=".7"/>${tricolour(43.6, 24, 7.8, 4.6)}`;
  return '';
}
useSeasonArt({ outfit, torso, sleeve, CUTS, trousers, shoes, accessory, accessoryTorso, wrist, HAT_EDGES, headwear });
