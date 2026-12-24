// The animated scene of a territorial protest (core/local-life-engine.js): citizens who demonstrate in front of the place where the problem is — the square and the town hall, the hospital, the school, the
// road and its site, the industrial area, the transport hub — drawn in SVG from the record of the protest (its cause, its heat, its size, its slogans) and animated with CSS. Nothing is the same twice: the
// crowd (its size, its people, its signs, its banner), the framing, the weather and the setting come from the seed of the protest, so two protests of the same cause do not look alike.
// The motion follows the player's setting (html[data-scene-motion]: full / reduced / off, see protest.css): with the motion off the scene is simply the final picture.
import { esc } from './charts.js?v=20261224-11';
import { translateText } from '../core/i18n.js?v=20261224-11'; // (a sign is translated whole, before it is broken into lines)
import { PROTEST_SETTINGS } from '../data/simulation/local-life.js?v=20261224-11';

const hash = text => { let h = 2166136261 >>> 0; for (const ch of String(text)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; } return h >>> 0; };
const unit = text => hash(text) / 4294967296;
const pick = (list, text) => list[hash(text) % list.length];
const SKIN = ['#f6d9c1', '#ebbf98', '#cf9c6c', '#a26b43', '#6d4429'];
const HAIR = ['#17110f', '#5a3a24', '#d9ac5c', '#a4421f', '#aeb0b4', '#2b2118'];
const TOPS = ['#2f6f5a', '#8a3b3b', '#2d4a7a', '#c9a24a', '#5a4a7a', '#e8e2d0', '#46433B', '#b5563a', '#4a7a8a', '#6e8f4a'];
const LEGS = ['#37342E', '#3a3a3a', '#4a3b2a', '#1f2c3d', '#55504a'];
const SIGN_FILL = ['#fff6dc', '#f3efe4', '#ffe9a8', '#dff0e4', '#f7d4cf'];

// ---------- the settings (backgrounds), 640 x 360, the ground starts at y = 215 ----------
const sky = (weather, id) => {
  const top = { sereno: '#7fb5d8', nuvoloso: '#A19C90', sera: '#e3a46b', pioggia: '#837E70' }[weather];
  const bottom = { sereno: '#d8ecf3', nuvoloso: '#c9d0d3', sera: '#f6d9a8', pioggia: '#B7B3AA' }[weather];
  const cloud = (x, y, s) => `<g class="pr-cloud" style="--cx:${(x % 3 + 1) * 14}px"><ellipse cx="${x}" cy="${y}" rx="${46 * s}" ry="${12 * s}" fill="#fff" opacity="${weather === 'sereno' ? .55 : .8}"/><ellipse cx="${x + 24 * s}" cy="${y - 6 * s}" rx="${30 * s}" ry="${10 * s}" fill="#fff" opacity="${weather === 'sereno' ? .55 : .8}"/></g>`;
  return `<defs><linearGradient id="${id}-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${top}"/><stop offset="1" stop-color="${bottom}"/></linearGradient></defs><rect width="640" height="230" fill="url(#${id}-sky)"/>${cloud(90, 44, 1)}${cloud(380, 30, 1.2)}${cloud(560, 70, .8)}${weather === 'sera' ? '<circle cx="520" cy="150" r="30" fill="#f7b267" opacity=".85"/>' : ''}`;
};
const ground = (fill, line) => `<rect y="214" width="640" height="146" fill="${fill}"/>${[0, 1, 2, 3, 4].map(k => `<path d="M0 ${230 + k * 26}H640" stroke="${line}" stroke-width="1" opacity=".35"/>`).join('')}`;
const tree = (x, y, s = 1) => `<rect x="${x - 3 * s}" y="${y - 30 * s}" width="${6 * s}" height="${30 * s}" fill="#5a3a24"/><ellipse cx="${x}" cy="${y - 44 * s}" rx="${24 * s}" ry="${28 * s}" fill="#2d5a3f"/><ellipse cx="${x - 8 * s}" cy="${y - 50 * s}" rx="${12 * s}" ry="${14 * s}" fill="#3f7a54" opacity=".8"/>`;
const flag = (x, y, k) => `<rect x="${x}" y="${y}" width="2" height="38" fill="#6b6256"/><g class="pr-flag" style="--fd:${k * .3}s"><rect x="${x + 2}" y="${y}" width="9" height="14" fill="#2f9462"/><rect x="${x + 11}" y="${y}" width="9" height="14" fill="#f3efe4"/><rect x="${x + 20}" y="${y}" width="9" height="14" fill="#cf4a3a"/></g>`;
const windowGrid = (x, y, cols, rows, w, h, gx, gy, fill, lit = 0, id = '') => Array.from({ length: rows }, (_, r) => Array.from({ length: cols }, (_, c) => `<rect x="${x + c * gx}" y="${y + r * gy}" width="${w}" height="${h}" rx="1.5" fill="${fill}" opacity="${(r * cols + c + hash(id)) % 7 < lit ? 1 : .8}"/>`).join('')).join('');
const BACKGROUNDS = {
  piazza: id => `${ground('#b3a68c', '#8e816a')}
    <g opacity=".55">${[20, 70, 120, 480, 530, 580].map((x, k) => `<rect x="${x}" y="${120 + (k % 3) * 14}" width="44" height="${96 - (k % 3) * 14}" fill="#c9b99a"/>`).join('')}</g>
    <rect x="190" y="104" width="260" height="112" fill="#d8c9a8"/><rect x="180" y="94" width="280" height="13" fill="#b8a884"/><rect x="296" y="46" width="48" height="52" fill="#cdbb94"/><path d="M290 46L320 22L350 46Z" fill="#9c8a62"/>
    <circle cx="320" cy="68" r="12" fill="#fbf8ee" stroke="#8e7440" stroke-width="2"/><path d="M320 68V60M320 68L326 71" stroke="#2b2118" stroke-width="1.6" stroke-linecap="round"/>
    ${flag(196, 58, 0)}${flag(404, 58, 1)}${[0, 1, 2, 3, 4, 5].map(k => `<rect x="${206 + k * 40}" y="124" width="10" height="92" fill="#f2e9d0"/>`).join('')}
    <rect x="300" y="162" width="40" height="54" rx="3" fill="#5a3a24"/><rect x="190" y="206" width="260" height="10" fill="#a99c84"/><rect x="180" y="214" width="280" height="8" fill="#9d9078"/>
    ${windowGrid(222, 130, 2, 1, 14, 22, 18, 0, '#9F9A8E', 4, id)}${windowGrid(372, 130, 2, 1, 14, 22, 18, 0, '#9F9A8E', 4, id)}${tree(60, 224, 1.1)}${tree(590, 226, 1.2)}
    <rect x="148" y="150" width="3" height="66" fill="#4a4a4a"/><circle cx="149.5" cy="148" r="5" fill="#f0cf85"/><rect x="490" y="150" width="3" height="66" fill="#4a4a4a"/><circle cx="491.5" cy="148" r="5" fill="#f0cf85"/>`,
  ospedale: id => `${ground('#a9b0a4', '#8a9185')}
    <rect x="150" y="66" width="340" height="150" fill="#eef0ee"/><rect x="150" y="60" width="340" height="9" fill="#cfd5d2"/>${windowGrid(168, 82, 8, 4, 28, 20, 40, 32, '#9fc2d8', 6, id)}
    <rect x="262" y="40" width="116" height="24" rx="3" fill="#fff" stroke="#cfd5d2"/><rect x="316" y="44" width="8" height="16" fill="#c0392b"/><rect x="312" y="48" width="16" height="8" fill="#c0392b"/>
    <rect x="262" y="168" width="116" height="48" fill="#dfe6ea"/><rect x="250" y="160" width="140" height="10" fill="#c0392b"/><rect x="290" y="176" width="60" height="40" fill="#8fb7cb" opacity=".9"/><path d="M320 176V216" stroke="#eef0ee" stroke-width="2"/>
    <rect x="262" y="148" width="116" height="12" fill="#c0392b"/><text x="320" y="158" text-anchor="middle" font-size="9" font-weight="700" fill="#fff" font-family="sans-serif">PRONTO SOCCORSO</text>
    <g class="pr-amb"><rect x="60" y="188" width="82" height="30" rx="5" fill="#fff" stroke="#b8c0c4"/><rect x="60" y="202" width="82" height="5" fill="#c0392b"/><rect x="118" y="192" width="20" height="12" fill="#9fc2d8"/><circle cx="76" cy="220" r="6" fill="#2b2b2b"/><circle cx="124" cy="220" r="6" fill="#2b2b2b"/><rect x="88" y="182" width="16" height="6" rx="2" class="pr-blink" fill="#4a7fc4"/></g>
    ${tree(580, 226, 1.1)}${tree(100, 226, .8)}<path d="M150 216H490" stroke="#7a827c" stroke-width="3"/>`,
  scuola: id => `${ground('#b9ae8f', '#968b6f')}
    <rect x="170" y="108" width="300" height="108" fill="#d9a36a"/><path d="M160 108L320 70L480 108Z" fill="#c9a24a"/><rect x="298" y="44" width="44" height="52" fill="#cf9460"/><path d="M290 46L320 24L350 46Z" fill="#8f5a3a"/><circle cx="320" cy="68" r="8" fill="#f0cf85" stroke="#8e7440" stroke-width="1.5"/>
    ${windowGrid(190, 126, 5, 2, 24, 28, 48, 42, '#87aec4', 5, id)}${windowGrid(318 + 0, 126, 0, 0, 0, 0, 0, 0, '#000', 0, id)}<rect x="300" y="160" width="40" height="56" rx="20 20 0 0" fill="#5a3a24"/>
    ${flag(448, 70, 0)}<rect x="262" y="96" width="116" height="14" rx="2" fill="#fff6dc" stroke="#8e7440"/><text x="320" y="107" text-anchor="middle" font-size="9" font-weight="700" fill="#5a3a24" font-family="sans-serif">SCUOLA</text>
    <g stroke="#6b6256" stroke-width="2">${Array.from({ length: 40 }, (_, k) => `<path d="M${20 + k * 15.5} 202V224"/>`).join('')}<path d="M20 208H640M20 220H640"/></g>${tree(70, 224, 1)}${tree(560, 224, 1.2)}`,
  strada: id => `${ground('#8a8f78', '#72765f')}
    <g opacity=".55"><rect x="0" y="150" width="640" height="66" fill="#8aa57a"/>${[40, 140, 460, 560].map((x, k) => `<rect x="${x}" y="${132 + (k % 2) * 10}" width="64" height="${84 - (k % 2) * 10}" fill="#c7b89a"/>`).join('')}</g>
    <path d="M300 200L340 200L640 360L0 360Z" fill="#545148"/><path d="M320 204L320 360" stroke="#f0cf85" stroke-width="3" stroke-dasharray="14 12"/><path d="M0 360L300 200" stroke="#f3efe4" stroke-width="2" opacity=".6"/><path d="M640 360L340 200" stroke="#f3efe4" stroke-width="2" opacity=".6"/>
    ${[[250, 268, 22, 8], [400, 300, 30, 10], [340, 252, 16, 6], [200, 330, 36, 12]].map(([x, y, w, h]) => `<ellipse cx="${x}" cy="${y}" rx="${w}" ry="${h}" fill="#36342E"/><ellipse cx="${x}" cy="${y - 1}" rx="${w * .7}" ry="${h * .6}" fill="#1f2125"/>`).join('')}
    <g>${[0, 1, 2, 3].map(k => `<g transform="translate(${70 + k * 34} ${232 + k * 4})"><rect x="0" y="0" width="30" height="8" fill="#e8742a"/><rect x="0" y="0" width="7.5" height="8" fill="#fff"/><rect x="15" y="0" width="7.5" height="8" fill="#fff"/><rect x="2" y="8" width="2" height="12" fill="#6b6256"/><rect x="26" y="8" width="2" height="12" fill="#6b6256"/></g>`).join('')}</g>
    ${[480, 520, 560].map((x, k) => `<path d="M${x} ${236 + k * 5}l8-18l8 18z" fill="#e8742a"/><rect x="${x + 6}" y="${236 + k * 5}" width="4" height="4" fill="#fff"/>`).join('')}
    <g class="pr-dig"><rect x="470" y="168" width="64" height="30" rx="3" fill="#e0a63a"/><rect x="476" y="152" width="26" height="18" rx="2" fill="#9fc2d8"/><g class="pr-arm"><path d="M470 176L430 150L408 186" stroke="#c28a24" stroke-width="7" fill="none" stroke-linejoin="round"/><path d="M404 186l14 4l-8 12z" fill="#6b6256"/></g><rect x="466" y="198" width="72" height="12" rx="6" fill="#2b2b2b"/></g>
    <path d="M70 205l14-26l14 26z" fill="#fff" stroke="#cf4a3a" stroke-width="3"/><text x="84" y="202" text-anchor="middle" font-size="12" font-weight="800" fill="#2b2118" font-family="sans-serif">!</text><rect x="83" y="205" width="2" height="22" fill="#6b6256"/>`,
  industria: id => `${ground('#9a9d92', '#7c7f74')}
    <g><path d="M60 190V130L110 150V130L160 150V130L210 150V130L260 150V190Z" fill="#a9a59a"/><rect x="60" y="150" width="200" height="66" fill="#bdb8ab"/><rect x="290" y="120" width="150" height="96" fill="#a9a59a"/><path d="M290 120L440 120L440 108L290 108Z" fill="#8c887e"/>${windowGrid(76, 162, 5, 1, 24, 18, 36, 0, '#918C7E', 3, id)}</g>
    <rect x="460" y="40" width="24" height="176" fill="#cf4a3a"/>${[0, 1, 2].map(k => `<rect x="460" y="${52 + k * 38}" width="24" height="12" fill="#f3efe4"/>`).join('')}<rect x="516" y="70" width="22" height="146" fill="#cf4a3a"/>${[0, 1].map(k => `<rect x="516" y="${82 + k * 38}" width="22" height="11" fill="#f3efe4"/>`).join('')}
    ${[0, 1, 2, 3].map(k => `<circle class="pr-smoke" style="--sd:${k * .9}s" cx="${472 + (k % 2) * 6}" cy="38" r="${14 + k * 2}" fill="#b8b8b4" opacity=".7"/>`).join('')}${[0, 1, 2].map(k => `<circle class="pr-smoke" style="--sd:${k * 1.1 + .4}s" cx="527" cy="64" r="${12 + k * 2}" fill="#c9c9c4" opacity=".65"/>`).join('')}
    <g><rect x="300" y="170" width="44" height="46" fill="#cf4a3a"/><rect x="346" y="170" width="44" height="46" fill="#2f6f9a"/><rect x="392" y="170" width="44" height="46" fill="#e0a63a"/></g>
    <rect x="270" y="196" width="26" height="20" fill="#e8e2d0" stroke="#8c887e"/><g stroke="#4a4a4a" stroke-width="2.5">${Array.from({ length: 42 }, (_, k) => `<path d="M${k * 15.5} 214V236"/>`).join('')}<path d="M0 220H640M0 232H640"/></g><path d="M0 214L640 214" stroke="#2b2b2b" stroke-width="1" stroke-dasharray="3 3" opacity=".6"/>
    <rect x="236" y="176" width="150" height="18" rx="2" fill="#fff6dc" stroke="#8e7440"/><text x="311" y="189" text-anchor="middle" font-size="10" font-weight="700" fill="#5a3a24" font-family="sans-serif">AREA INDUSTRIALE</text>
    <g class="pr-truck"><rect x="8" y="190" width="70" height="30" fill="#e8e2d0" stroke="#8c887e"/><rect x="78" y="198" width="26" height="22" fill="#2f6f9a"/><circle cx="26" cy="222" r="6" fill="#2b2b2b"/><circle cx="90" cy="222" r="6" fill="#2b2b2b"/></g>`,
  nodo: id => `${ground('#8b8f90', '#6f7374')}
    <rect y="132" width="640" height="14" fill="#6b6f72"/>${[40, 180, 320, 460, 600].map(x => `<rect x="${x}" y="146" width="16" height="68" fill="#8b8f90"/>`).join('')}<path d="M0 132H640" stroke="#f3efe4" stroke-width="2" opacity=".6"/>
    <g class="pr-car-a"><rect x="30" y="116" width="40" height="16" rx="4" fill="#cf4a3a"/><rect x="38" y="108" width="22" height="10" rx="3" fill="#9fc2d8"/><circle cx="42" cy="133" r="4" fill="#222"/><circle cx="60" cy="133" r="4" fill="#222"/></g>
    <g class="pr-car-b"><rect x="0" y="112" width="70" height="20" rx="3" fill="#2f6f9a"/><rect x="48" y="104" width="20" height="10" fill="#9fc2d8"/><circle cx="14" cy="133" r="4" fill="#222"/><circle cx="56" cy="133" r="4" fill="#222"/></g>
    <rect x="236" y="64" width="168" height="40" rx="4" fill="#2f6f9a" stroke="#fff" stroke-width="2"/><text x="320" y="82" text-anchor="middle" font-size="12" font-weight="800" fill="#fff" font-family="sans-serif">STAZIONE · TANGENZIALE</text><text x="320" y="96" text-anchor="middle" font-size="9" fill="#dbe9f3" font-family="sans-serif">autobus · treni · svincolo</text><rect x="318" y="104" width="4" height="28" fill="#6b6f72"/>
    <path d="M300 214L340 214L640 360L0 360Z" fill="#505357"/><path d="M320 218L320 360" stroke="#f0cf85" stroke-width="3" stroke-dasharray="14 12"/>
    <g class="pr-bus"><rect x="40" y="168" width="96" height="40" rx="6" fill="#e0a63a"/>${[0, 1, 2, 3].map(k => `<rect x="${48 + k * 21}" y="174" width="16" height="14" rx="2" fill="#dbe9f3"/>`).join('')}<circle cx="64" cy="210" r="6" fill="#222"/><circle cx="114" cy="210" r="6" fill="#222"/></g>
    ${tree(590, 226, 1)}${tree(50, 226, .9)}`
};

// ---------- the crowd ----------
// A sign: the board, and the text FITTED inside it (broken into at most three lines, the size follows the longest line; the board is a nested <svg>, so nothing can ever come out of it).
const SIGN_W = 60, SIGN_H = 38;
function signSvg(sign, x, y) {
  const lines = sign.lines.slice(0, 3);
  const longest = Math.max(...lines.map(line => line.length), 1);
  const size = Math.max(5.2, Math.min(11, (SIGN_W - 8) / (longest * 0.66), (SIGN_H - 6) / (lines.length * 1.18)));
  const top = (SIGN_H - lines.length * size * 1.18) / 2 + size * 0.95;
  return `<svg x="${x}" y="${y}" width="${SIGN_W}" height="${SIGN_H}" viewBox="0 0 ${SIGN_W} ${SIGN_H}" overflow="hidden" class="pr-board"><rect x=".8" y=".8" width="${SIGN_W - 1.6}" height="${SIGN_H - 1.6}" rx="2.4" fill="${sign.fill}" stroke="#5a4a3a" stroke-width="1.2"/>${lines.map((line, k) => `<text x="${SIGN_W / 2}" y="${(top + k * size * 1.18).toFixed(1)}" text-anchor="middle" font-size="${size.toFixed(1)}" font-weight="800" fill="${sign.ink}" font-family="sans-serif">${esc(line)}</text>`).join('')}</svg>`;
}
// What each kind of crowd wears: nurses and doctors in white, students with backpacks, workers with helmets, commuters with bags, activists with green.
const KITS = { sanitari: { top: '#f1f4f2', extra: x => `<rect x="-3" y="-49" width="6" height="4" fill="#3f9d8f" opacity=".85"/>` }, studenti: { extra: () => `<rect x="-12" y="-44" width="6" height="16" rx="2.5" fill="#cf4a3a"/>` }, operai: { top: '#e8742a', extra: () => `<path d="M-8.6 -57Q0 -66 8.6 -57L8.6 -55H-8.6Z" fill="#f0c43a" stroke="#a9821a" stroke-width=".6"/>` }, pendolari: { extra: () => `<rect x="9" y="-30" width="9" height="10" rx="1.6" fill="#5a3a24"/>` }, attivisti: { top: '#4f9d6a', extra: () => `<path d="M-6 -46L0 -40L6 -46" stroke="#f3efe4" stroke-width="2" fill="none"/>` } };
function person(seed, x, y, s, { heat, role = 'person', sign = null, umbrella = false, kind = 'cittadini' }) {
  const kit = KITS[kind] ?? {}, skin = pick(SKIN, `${seed}s`), hair = pick(HAIR, `${seed}h`), top = kit.top && unit(`${seed}k`) < 0.8 ? kit.top : pick(TOPS, `${seed}t`), legs = pick(LEGS, `${seed}l`);
  const move = ['bob', 'jump', 'sway', 'bob', 'still'][hash(`${seed}m`) % 5];
  const raised = unit(`${seed}a`) < 0.25 + heat * 0.55;
  const left = unit(`${seed}f`) < 0.5;
  const delay = (unit(`${seed}d`) * 1.4).toFixed(2);
  const tone = 0.78 + 0.22 * (y - 230) / 100;
  const armX = left ? -13 : 8.5;
  const hairShape = unit(`${seed}hs`) < 0.5 ? `<path d="M-7.6 -52C-8 -62 8 -62 7.6 -52C4 -57 -4 -57 -7.6 -52Z" fill="${hair}"/>` : `<path d="M-8 -50C-9 -64 9 -64 8 -50L8 -46L5 -50C0 -55 -3 -55 -5 -50L-8 -46Z" fill="${hair}"/>`;
  const raisedArm = `<g class="pr-arm" style="--ad:${delay}s;transform-origin:${armX + 2.5}px -41px"><rect x="${armX}" y="-64" width="5" height="25" rx="2.5" fill="${top}"/><circle cx="${armX + 2.5}" cy="-66" r="3.4" fill="${skin}"/>${role === 'mega' ? `<path d="M${armX - 4} -70L${armX + 12} -76L${armX + 12} -64Z" fill="#e8742a"/><rect x="${armX - 7}" y="-71" width="5" height="5" fill="#2b2b2b"/>` : ''}${sign ? `<rect x="${armX + 1.5}" y="-96" width="2" height="32" fill="#8a6a43"/><g class="pr-sign" style="--sd:${delay}s">${signSvg(sign, armX - 26, -126)}</g>` : ''}</g>`;
  const downArm = `<rect x="${armX}" y="-42" width="5" height="19" rx="2.5" fill="${top}"/><circle cx="${armX + 2.5}" cy="-22" r="3.2" fill="${skin}"/>`;
  const other = `<rect x="${left ? 8.5 : -13}" y="-42" width="5" height="19" rx="2.5" fill="${top}"/><circle cx="${left ? 11 : -10.5}" cy="-22" r="3.2" fill="${skin}"/>`;
  const brolly = umbrella ? `<path d="M-20 -66Q0 -86 20 -66Z" fill="${pick(['#2f6f9a', '#cf4a3a', '#2b2b2b', '#e0a63a'], `${seed}u`)}"/><rect x="-.8" y="-66" width="1.6" height="26" fill="#444"/>` : '';
  return `<g class="pr-p pr-m-${heat < 0.35 && move === 'jump' ? 'bob' : move}" style="--pd:${delay}s;filter:brightness(${tone.toFixed(2)})" transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${s.toFixed(2)})"><ellipse cx="0" cy="1" rx="12" ry="3" fill="#000" opacity=".25"/><rect x="-6.4" y="-24" width="5.6" height="24" rx="2" fill="${legs}"/><rect x="0.8" y="-24" width="5.6" height="24" rx="2" fill="${legs}"/>
    <rect x="-9.5" y="-46" width="19" height="26" rx="7" fill="${top}"/>${other}${raised ? raisedArm : downArm}<circle cx="0" cy="-53" r="7.6" fill="${skin}"/>${hairShape}${kit.extra && unit(`${seed}x`) < 0.85 ? kit.extra() : ''}<circle cx="-2.6" cy="-53" r=".9" fill="#2b2118"/><circle cx="2.6" cy="-53" r=".9" fill="#2b2118"/>${heat > .55 ? `<path d="M-2.4 -49.6Q0 -47 2.4 -49.6" stroke="#6b2b2b" stroke-width="1.1" fill="none"/>` : ''}${brolly}</g>`;
}
const wrapLines = (text, width = 13) => { const words = String(text).split(/\s+(?![!?])/); const lines = ['']; for (const word of words) { const cur = lines.at(-1); if ((cur + ' ' + word).trim().length <= width || !cur) lines[lines.length - 1] = (cur + ' ' + word).trim(); else lines.push(word); } return lines.slice(0, 3); };
function crowdOf(protest, weather) {
  const { id, crowd, heat, slogans } = protest;
  const rows = crowd <= 10 ? [[262, .84, crowd]] : crowd <= 22 ? [[240, .66, Math.round(crowd * .36)], [282, .9, crowd - Math.round(crowd * .36)]] : [[232, .56, Math.round(crowd * .28)], [262, .74, Math.round(crowd * .3)], [296, .94, Math.round(crowd * .42)]];
  const people = [];
  let signIndex = 0;
  const signsWanted = Math.round(2 + heat * 6);
  rows.forEach(([y, s, count], row) => {
    for (let i = 0; i < count; i++) {
      const key = `${id}|${row}|${i}`;
      const x = 70 + (500) * (i + 0.5 + (unit(`${key}x`) - 0.5) * 0.7) / count;
      const wantsSign = signIndex < signsWanted && unit(`${key}g`) < 0.55;
      const words = protest.signs?.length ? protest.signs : slogans.map(text => text.toUpperCase());
      const sign = wantsSign ? { lines: wrapLines(translateText(words[signIndex % words.length]), 9), fill: pick(SIGN_FILL, `${key}sf`), ink: pick(['#2b2118', '#7a1f2b', '#1d4a37', '#1d2f55'], `${key}si`) } : null;
      if (sign) signIndex++;
      people.push({ y: y + (unit(`${key}y`) - 0.5) * 8, x, s, key, sign, mega: row === rows.length - 1 && i === Math.floor(count / 2) });
    }
  });
  return people.sort((a, b) => a.y - b.y).map(item => person(item.key, item.x, item.y, item.s, { heat, role: item.mega ? 'mega' : 'person', sign: item.mega ? null : item.sign, umbrella: weather === 'pioggia' && unit(`${item.key}u`) < 0.35, kind: protest.crowdKind ?? 'cittadini' })).join('');
}
// the banner held by two people at the front: the main slogan
const bannerOf = (protest, key) => {
  const text = translateText(protest.slogans[0]).toUpperCase();
  const w = Math.min(380, 150 + text.length * 8.5);
  const x = 320 - w / 2 + (unit(`${key}bx`) - 0.5) * 60;
  return `<g class="pr-banner" style="--bd:${(unit(`${key}bd`) * 1.2).toFixed(2)}s"><rect x="${x}" y="266" width="${w}" height="36" rx="3" fill="#f3efe4" stroke="#8e7440" stroke-width="1.4"/><rect x="${x}" y="266" width="${w}" height="6" fill="#2f9462"/><rect x="${x + w / 3}" y="266" width="${w / 3}" height="6" fill="#f3efe4"/><rect x="${x + 2 * w / 3}" y="266" width="${w / 3}" height="6" fill="#cf4a3a"/><text x="${x + w / 2}" y="291" text-anchor="middle" font-size="${Math.min(17, (w - 24) / (text.length * .62))}" font-weight="800" fill="#2b2118" font-family="sans-serif">${esc(text)}</text><rect x="${x + 3}" y="302" width="3" height="40" fill="#5a3a24"/><rect x="${x + w - 6}" y="302" width="3" height="40" fill="#5a3a24"/></g>`;
};
const FRAMES = { ampia: [1, 0, 0], media: [1.22, 0, -34], ravvicinata: [1.5, 0, -78] };
const frameOf = (protest, key) => protest.setting === 'strada' || protest.setting === 'industria' || protest.setting === 'nodo' ? (protest.crowd > 26 ? 'ampia' : 'media') : protest.crowd <= 12 ? 'ravvicinata' : protest.crowd <= 28 ? 'media' : 'ampia';
const WEATHER = ['sereno', 'nuvoloso', 'sera', 'pioggia'];
export const weatherOf = protest => protest.heat > 0.8 && unit(`${protest.id}|w`) < 0.5 ? 'nuvoloso' : pick(WEATHER, `${protest.id}|weather`);
export const frameName = protest => frameOf(protest);
// The scene: SVG with the camera group (the framing it ends on; with the motion on it moves from the wide shot to it), the crowd, the banner, the weather.
export function protestSceneSvg(protest, { label = null } = {}) {
  const uid = `ps${hash(protest.id) % 99999}`;
  const weather = weatherOf(protest);
  const frame = frameOf(protest, uid);
  const [z, tx, ty] = FRAMES[frame];
  const setting = PROTEST_SETTINGS[protest.setting] ?? PROTEST_SETTINGS.piazza;
  const bg = BACKGROUNDS[protest.setting] ?? BACKGROUNDS.piazza;
  const rain = weather === 'pioggia' ? `<g class="pr-rain" opacity=".55">${Array.from({ length: 46 }, (_, k) => `<path d="M${(k * 14 + unit(`${uid}r${k}`) * 10).toFixed(0)} ${(unit(`${uid}q${k}`) * 300).toFixed(0)}l-6 18" stroke="#dbe9f3" stroke-width="1.2" style="--rd:${(unit(`${uid}z${k}`) * 1.2).toFixed(2)}s"/>`).join('')}</g>` : '';
  const tint = weather === 'sera' ? '<rect width="640" height="360" fill="#7a3b1f" opacity=".16"/>' : weather === 'pioggia' ? '<rect width="640" height="360" fill="#1d2b36" opacity=".18"/>' : weather === 'nuvoloso' ? '<rect width="640" height="360" fill="#1d2b36" opacity=".07"/>' : '';
  const flares = protest.heat >= 0.7 ? `<g class="pr-flare">${[150, 330, 500].map((x, k) => `<circle cx="${x}" cy="${236 + k * 6}" r="${9 + k * 2}" fill="#cf4a3a" opacity=".5" style="--fd:${k * .5}s"/>`).join('')}</g>` : '';
  const tape = protest.setting === 'industria' || protest.heat >= 0.76 ? '<g opacity=".9"><path d="M0 346H640" stroke="#e0a63a" stroke-width="5" stroke-dasharray="14 10"/></g>' : '';
  const aria = label ?? `Scena animata: ${protest.sizeLabel?.toLowerCase() ?? 'protesta'} ${setting.where}. ${protest.who} protestano: ${protest.title}.`;
  return `<svg class="protest-svg" data-protest-scene="${esc(protest.id)}" data-setting="${esc(protest.setting)}" data-weather="${weather}" data-frame="${frame}" data-heat="${protest.heat}" data-crowd="${protest.crowd}" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360" role="img" aria-label="${esc(aria)}">
    <g class="pr-cam" data-cam="${['dolly', 'pan', 'pull'][hash(`${uid}cam`) % 3]}" style="--z:${z};--tx:${tx}px;--ty:${ty}px;transform-origin:320px 250px">${sky(weather, uid)}${bg(uid)}${flares}${crowdOf(protest, weather)}${bannerOf(protest, uid)}${tape}</g>${tint}${rain}</svg>`;
}
const shortList = list => list.map(item => item).filter(Boolean);
// The whole card: the scene, who protests and why, the evidence, the slogans (they appear one after the other), and the answers (the caller gives them).
export function renderProtestCard(protest, { responses = [], roleLabel = '', capital = 0, dateText = '', instName = '', overlay = false } = {}) {
  const setting = PROTEST_SETTINGS[protest.setting] ?? PROTEST_SETTINGS.piazza;
  const buttons = responses.map(item => `<button type="button" class="protest-act${item.id === 'ignora' ? ' is-quiet' : ''}" data-protest-answer="${esc(item.id)}" data-protest-id="${esc(protest.id)}" data-inst-id="${esc(protest.instId ?? '')}"${item.available ? '' : ' disabled aria-disabled="true"'}><strong>${esc(item.label)}</strong><small>${esc(item.text)}</small><em>${[item.cost.capital ? `${item.cost.capital} cap.` : '', item.cost.margin ? `${item.cost.margin} punti di bilancio` : ''].filter(Boolean).join(' · ') || 'senza costo'}${item.why ? ` · ${esc(item.why)}` : ''}</em></button>`).join('');
  return `<article class="protest-card${overlay ? ' is-overlay' : ''}" data-protest-card="${esc(protest.id)}" aria-label="${esc(protest.title)}">
    <header class="protest-head"><span class="section-kicker">${esc((protest.sizeLabel ?? 'Protesta').toUpperCase())} · ${esc(setting.label.toUpperCase())}</span><h3>${esc(protest.title)}</h3><p class="protest-where">${esc(instName)}${instName ? ' · ' : ''}${esc(setting.where)}${dateText ? ` · ${esc(dateText)}` : ''}</p></header>
    <div class="protest-stage">${protestSceneSvg(protest)}<ul class="protest-slogans" aria-label="Slogan">${protest.slogans.map((text, k) => `<li style="--sl:${(1.1 + k * 1.5).toFixed(1)}s">“${esc(text)}”</li>`).join('')}</ul></div>
    <dl class="protest-facts"><div><dt>Chi protesta</dt><dd>${esc(protest.who)}</dd></div><div><dt>Cosa chiedono</dt><dd>${esc(protest.demand)}</dd></div><div><dt>Contro chi</dt><dd>${esc(protest.target)}${roleLabel ? ` <small>(${esc(roleLabel)})</small>` : ''}</dd></div><div><dt>Perché proprio ora</dt><dd>${esc(protest.why.charAt(0).toUpperCase() + protest.why.slice(1))}</dd></div><div><dt>Cosa lo prova</dt><dd>${shortList(protest.evidence).map(esc).join('<br>')}</dd></div><div><dt>Tensione</dt><dd><span class="protest-heat" role="img" aria-label="${esc(`Tensione ${Math.round(protest.heat * 100)} su 100`)}"><i style="width:${Math.round(protest.heat * 100)}%"></i></span> ${Math.round(protest.heat * 100)}/100${protest.expiresAt ? ` · rispondi entro il ${esc(protest.expiresAt.split('-').reverse().join('/'))}` : ''}</dd></div></dl>
    ${buttons ? `<div class="protest-acts" role="group" aria-label="Come rispondi">${buttons}</div>` : ''}${overlay ? '<button type="button" class="ghost-button protest-later" data-protest-later>Decido dopo, dalla pagina dell’istituzione</button>' : ''}
  </article>`;
}
