// The places of the game behind its pages: the building a page is about (ui/seat-art.js, the same drawings of the Home) at the right of its heading, and the square of the institutions behind the opening screen. Low in contrast (a quarter
// to a third of its strength) and faded towards the words. Every drawing enters the page as ONE picture (a background, not three hundred nodes), is made once and is hidden from the screen readers. It says nothing and moves nothing.
import { seatDefs, seatScene, SEATS, SKIES, lamp, palace, pine, seasonOf, seeded } from './seat-art.js?v=20261224-2';

const PLACE = Object.freeze({ governo: 'governo', attuazione: 'governo', quirinale: 'quirinale', ordinamento: 'quirinale', parlamento: 'camera', iniziative: 'camera', referendum: 'camera', elezioni: 'camera', risultati: 'camera', societa: 'camera', leggi: 'senato', archivio: 'senato',
  rivoluzione: 'senato', diplomazia: 'europa', paese: 'comune', sondaggi: 'regione', notizie: 'governo', partito: 'provincia', persone: 'provincia', 'partiti-lista': 'provincia', politici: 'camera', impostazioni: null, amministrazione: null, multiplayer: null });

// The square of the institutions at dusk, 1600 x 760: the domes of the city far behind, three palaces in the same perspective, the paving that runs to the vanishing point and two rows of lamps that grow towards who looks.
function panorama(date) {
  const rand = seeded('piazza'), sky = SKIES[seasonOf(date)], n = v => Math.round(v * 10) / 10;
  const stars = Array.from({ length: 70 }, () => `<circle cx="${n(rand() * 1600)}" cy="${n(rand() * 300)}" r="${n(0.6 + rand() * 1.1)}"/>`).join('');
  const dome = (x, y, s, c) => `<path d="M${x} ${y}h${120 * s}v${-34 * s}h${-12 * s}c0-${62 * s}-${26 * s}-${86 * s}-${42 * s}-${92 * s}v${-16 * s}h${-12 * s}v${16 * s}c-${16 * s} ${6 * s}-${42 * s} ${30 * s}-${42 * s} ${92 * s}h${-12 * s}z" fill="${c}"/>`;
  const roofs = (y, c, step, high) => { let d = `M0 760V${y}`; for (let x = 0; x < 1600; x += step) { const h = rand() * high; d += `V${n(y - h)}h${n(step * 0.6)}l${n(step * 0.2)} ${n(-high * 0.18)}l${n(step * 0.2)} ${n(high * 0.18)}`; } return `<path d="${d}V760z" fill="${c}"/>`; };
  const house = (kind, x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><ellipse cx="330" cy="237" rx="270" ry="10" fill="#000" opacity=".4"/>${palace(SEATS[kind], `seat-${kind}`, seeded(`piazza|${kind}`), 0.72)}</g>`;
  const paving = Array.from({ length: 27 }, (_, k) => `<path d="M${n(800 + (k - 13) * 26)} 520L${n(800 + (k - 13) * 190)} 760"/>`).join('') + [530, 545, 566, 596, 638, 696].map(y => `<path d="M0 ${y}H1600"/>`).join('');
  const lamps = [[0.16, 34], [0.36, 58], [0.68, 104], [1.12, 168]].map(([t, h]) => lamp(800 - 330 - t * 330, 520 + t * 170, h, 'seat-camera') + lamp(800 + 330 + t * 330, 520 + t * 170, h, 'seat-camera')).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="760" viewBox="0 0 1600 760"><defs>${['camera', 'quirinale', 'governo'].map(kind => seatDefs(`seat-${kind}`, sky)).join('')}<radialGradient id="sole" cx=".5" cy=".5"><stop offset="0" stop-color="#ffcf8a" stop-opacity=".75"/><stop offset="1" stop-color="#ffcf8a" stop-opacity="0"/></radialGradient></defs>
    <rect width="1600" height="530" fill="url(#seat-camera-sky)"/><g fill="#fff" opacity=".6">${stars}</g><ellipse cx="800" cy="500" rx="860" ry="230" fill="url(#sole)"/>${roofs(470, '#2a3c3f', 74, 60)}${dome(1130, 440, 1.25, '#24373b')}${dome(330, 446, 1.0, '#24373b')}${dome(650, 430, 0.8, '#2a3c3f')}${roofs(496, '#172a2d', 96, 54)}
    ${house('quirinale', -60, 262, 1.08)}${house('governo', 1010, 262, 1.08)}${house('camera', 330, 176, 1.46)}
    <rect y="518" width="1600" height="242" fill="url(#seat-camera-ground)"/><g stroke="#000" stroke-opacity=".34" stroke-width="1.6" fill="none">${paving}</g><g fill="url(#seat-camera-wet)">${[[560, 70], [690, 84], [830, 84], [960, 70]].map(([x, w]) => `<path d="M${x} 522h${w}l${n((x + w / 2 - 800) * 0.8)} 200h${-w * 1.7}z"/>`).join('')}</g>${pine(96, 560, 200)}${pine(1510, 560, 188)}${lamps}</svg>`;
}

const pictures = new Map(); let shown = '';
function picture(kind, date) {
  const key = `${kind}|${seasonOf(date)}`; if (pictures.has(key)) return pictures.get(key);
  const svg = kind === 'panorama' ? panorama(date) : seatScene(kind, { date, seed: 'testata' }).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="600" ');
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' })); pictures.set(key, url); return url;
}
// `where`: the page it is drawn for; the picture fades in when the page opens and stays still when the same page is drawn again
const layer = (host, kind, date, where) => {
  if (!kind || host.querySelector(':scope > .amb')) return;
  const key = `${where}|${kind}`, fresh = shown !== key;
  const put = () => {
    if (!host.isConnected || host.querySelector(':scope > .amb')) return;
    // (`amb-fresh`, a name of its own: `is-new` is the pulse of the news of the game, which paints the whole picture again at every frame)
    const el = document.createElement('i'); el.className = `amb${kind === 'panorama' ? ' is-panorama' : ''}${fresh ? ' amb-fresh' : ''}`; shown = key;
    el.dataset.amb = kind; el.style.backgroundImage = `url("${picture(kind, date)}")`; el.setAttribute('aria-hidden', 'true'); host.prepend(el);
  };
  // the opening screen answers the press first; its square, which fades in anyway, comes with the next frame (a picture already there is put back at once)
  if (fresh && where === 'menu') requestAnimationFrame(() => setTimeout(put, 0)); else put();
};
// `own`: the building of the office held today; `seat`: the institution open in «Le mie amministrazioni»
export function paintAmbience(root, { page = '', own = 'comune', seat = null, date = null, chamber = null } = {}) {
  // the two pop-ups of the opening screen with a page of their own: «Come giocare» and «Loghi dei partiti»
  const popup = root.querySelector('[data-menu-popup="guida"] > .menu-popup, [data-menu-popup="loghi"] > .menu-popup'); if (popup) layer(popup, 'panorama', new Date().toISOString().slice(0, 10), 'popup');
  const menu = root.querySelector(':scope > .menu-shell'); if (menu) { layer(menu, 'panorama', new Date().toISOString().slice(0, 10), 'menu'); return; }
  const home = root.querySelector('.page-wrap .hqc > .hqc-head'); if (home) { layer(home, 'panorama', date, 'home'); return; }
  const host = root.querySelector('.page-wrap > .sub-welcome, .page-wrap .sx-hero, .page-wrap .pg-hero'); if (!host) return;
  layer(host, page === 'territori' ? seat ?? own : page === 'parlamento' && chamber ? chamber : page in PLACE ? PLACE[page] : own, date, page);
}
