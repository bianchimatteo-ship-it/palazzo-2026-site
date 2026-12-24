// What stands behind a heading: the building, low and still, only where the page IS that place (the institution of «Le mie amministrazioni», the Chamber one sits in, the Government, the Quirinale, the vote). Every other page
// has a plain surface. The drawing enters as ONE picture (a background, not three hundred nodes), is made once and is hidden from the screen readers.
import { watchStrips } from './strips.js?v=20261224-13';

const PLACE = Object.freeze({ quirinale: 'quirinale', parlamento: 'camera', leggi: 'camera', governo: 'governo', elezioni: 'camera', risultati: 'camera' });
const pictures = new Map(); let shown = '', seats = null;
function picture(kind, date) {
  const key = `${kind}|${seats.seasonOf(date)}`; if (pictures.has(key)) return pictures.get(key);
  const svg = seats.seatScene(kind, { date, seed: 'testata' }).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="600" ');
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' })); pictures.set(key, url); return url;
}
// `where`: the page it is drawn for; the picture fades in when the page opens and stays still when the same page is drawn again
const layer = (host, kind, date, where) => {
  if (host.querySelector(':scope > .amb')) return;
  const key = `${where}|${kind}`, fresh = shown !== key;
  const put = () => {
    if (!host.isConnected || host.querySelector(':scope > .amb')) return;
    // (`amb-fresh`, a name of its own: `is-new` is the pulse of the news of the game, which paints the whole picture again at every frame)
    const el = document.createElement('i'); el.className = `amb${fresh ? ' amb-fresh' : ''}`; shown = key;
    el.dataset.amb = kind; el.style.backgroundImage = `url("${picture(kind, date)}")`; el.setAttribute('aria-hidden', 'true'); host.prepend(el);
  };
  if (!seats) import('./seat-art.js?v=20261224-13').then(module => { seats = module; put(); }).catch(() => {}); else put();
};
// `seat`: the institution open in «Le mie amministrazioni»; `chamber`: the one of the player
// the confetti come in with the first page of the game, not with the opening Home
let rain = null; const falls = name => (...args) => { (rain ??= import('./confetti.js?v=20261224-13')).then(module => module[name](...args)).catch(() => { rain = null; }); };
export const cheer = falls('cheer'), cheerOffices = falls('cheerOffices');
export function paintAmbience(root, { page = '', seat = null, date = null, chamber = null } = {}) {
  watchStrips(); document.documentElement.dataset.place = root.querySelector(':scope > .menu-shell') ? 'menu' : page;
  const kind = page === 'territori' ? seat : ['parlamento', 'leggi'].includes(page) && chamber ? chamber : PLACE[page]; if (!kind) return;
  const host = root.querySelector('.page-wrap > .sub-welcome, .page-wrap .sx-hero, .page-wrap .pg-hero'); if (host) layer(host, kind, date, page);
}
