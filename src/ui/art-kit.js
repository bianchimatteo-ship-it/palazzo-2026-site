// The small geometry the drawings of the account share (ui/profile-items.js, ui/prize-art.js): colours, rounded numbers, points on a circle, stars, ribbons. No imports.
export const GOLD = '#c4a66a', PALE = '#e8d3a0', DEEP = '#77602f', IVORY = '#efe9da', TRE = Object.freeze(['#2f7a55', '#efe9da', '#b8473a']);
let serial = 0;
export const uid = p => `${p}${++serial}`;
export const f1 = n => Number(n.toFixed(1));
export const polar = (cx, cy, r, deg) => { const a = (deg - 90) * Math.PI / 180; return [f1(cx + r * Math.cos(a)), f1(cy + r * Math.sin(a))]; };
export const each = (n, fn) => Array.from({ length: n }, (_, k) => fn(k)).join('');
// a ribbon in the wind: the same wave above and below, so that its width never changes
export const ribbon = (y, h, a = 18) => { const at = x => y + a * Math.sin(x / 320 * 2 * Math.PI), xs = Array.from({ length: 41 }, (_, k) => -160 + k * 24); return `M${xs.map(x => `${x} ${f1(at(x))}`).join('L')}L${xs.reverse().map(x => `${x} ${f1(at(x) + h)}`).join('L')}Z`; };
export const starPath = (cx, cy, r, inner = 0.42) => `M${each(10, k => `${k ? 'L' : ''}${polar(cx, cy, k % 2 ? r * inner : r, k * 36).join(' ')}`)}Z`;
export const leaf = (r, deg, tilt, w, h, fill, cx = 60, cy = 60) => { const [x, y] = polar(cx, cy, r, deg); return `<ellipse cx="${x}" cy="${y}" rx="${w}" ry="${h}" transform="rotate(${f1(deg + tilt)} ${x} ${y})" fill="${fill}"/>`; };
export const gradient = (id, stops, x2 = 1, y2 = 1) => `<defs><linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}">${stops.map(([at, color]) => `<stop offset="${at}" stop-color="${color}"/>`).join('')}</linearGradient></defs>`;
