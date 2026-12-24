// What stands behind a heading. Everywhere the engraving of the game (ui/engraving.js), thin and low; the building only where the page IS that place: the institution of «Le mie amministrazioni», the Chamber one sits in, the Quirinale.
// Every drawing enters the page as ONE picture (a background, not three hundred nodes), is made once and is hidden from the screen readers. It says nothing and moves nothing.
import { engravingPicture } from './engraving.js?v=20261224-11';

const PLACE = Object.freeze({ quirinale: 'quirinale', parlamento: 'camera' });
const pictures = new Map(); let shown = '', seats = null;
function picture(kind, date) {
  const key = kind === 'incisione' ? kind : `${kind}|${seats.seasonOf(date)}`; if (pictures.has(key)) return pictures.get(key);
  const svg = kind === 'incisione' ? engravingPicture() : seats.seatScene(kind, { date, seed: 'testata' }).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="600" ');
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' })); pictures.set(key, url); return url;
}
// `where`: the page it is drawn for; the picture fades in when the page opens and stays still when the same page is drawn again
const layer = (host, kind, date, where) => {
  if (!kind || host.querySelector(':scope > .amb')) return;
  const key = `${where}|${kind}`, fresh = shown !== key;
  const put = () => {
    if (!host.isConnected || host.querySelector(':scope > .amb')) return;
    // (`amb-fresh`, a name of its own: `is-new` is the pulse of the news of the game, which paints the whole picture again at every frame)
    const el = document.createElement('i'); el.className = `amb${kind === 'incisione' ? ' is-engraving' : ''}${fresh ? ' amb-fresh' : ''}`; shown = key;
    el.dataset.amb = kind; el.style.backgroundImage = `url("${picture(kind, date)}")`; el.setAttribute('aria-hidden', 'true'); host.prepend(el);
  };
  // the buildings are fetched the first time a page needs one; the opening screen answers the press first, its engraving comes with the next frame (a picture already there is put back at once)
  if (kind !== 'incisione' && !seats) import('./seat-art.js?v=20261224-11').then(module => { seats = module; put(); }).catch(() => {});
  else if (fresh && where === 'menu') requestAnimationFrame(() => setTimeout(put, 0)); else put();
};
// `seat`: the institution open in «Le mie amministrazioni»; `chamber`: the one of the player
export function paintAmbience(root, { page = '', seat = null, date = null, chamber = null } = {}) {
  const popup = root.querySelector('[data-menu-popup] > .menu-popup'); if (popup) layer(popup, 'incisione', null, 'popup');
  const menu = root.querySelector(':scope > .menu-shell'); if (menu) { layer(menu, 'incisione', null, 'menu'); return; }
  const home = root.querySelector('.page-wrap .hqc > .hqc-head'); if (home) { layer(home, 'incisione', null, 'home'); return; }
  const host = root.querySelector('.page-wrap > .sub-welcome, .page-wrap .sx-hero, .page-wrap .pg-hero'); if (!host) return;
  layer(host, (page === 'territori' ? seat : page === 'parlamento' && chamber ? chamber : PLACE[page]) || 'incisione', date, page);
}
