// What the places one opens from a career need before the first visit: the styles of the shop, of the account hub, of the chests and of a match, the code of the Multiplayer, the pictures of the cards one meets first. Fetched one after the other in the
// quiet moments, after the pages of the game, so that opening them shows the final page at once instead of a plain one that is dressed a moment later. Nothing is drawn here and nothing depends on it: a file that does not arrive is asked for again
// by its own page. On a connection the player pays for, or a very slow one, nothing is fetched ahead of time.
import { preparePictures } from '../data/assets.js?v=20261228-2';
import { loadItemStyle } from './profile-items.js?v=20261228-2';

// (put in the page, not only fetched: a screen opened later is drawn already dressed, never plain for a moment. The marks are the ones each page looks for before adding its own.)
const STYLES = [['data-hub-css', '../hub.css?v=20261228-2'], ['data-shop-pages', '../shop-pages.css?v=20261228-2'], ['data-chest-css', '../chest.css?v=20261228-2'], ['data-match-css', '../match.css?v=20261228-2']];
const attach = (mark, href, doc = globalThis.document) => (!doc?.head || doc.querySelector(`link[${mark}]`)) ? Promise.resolve() : new Promise(resolve => { const link = doc.createElement('link'); link.rel = 'stylesheet'; link.setAttribute(mark, '1'); link.href = new URL(href, import.meta.url).href; link.onload = link.onerror = resolve; doc.head.append(link); });
const PICTURES = ['premio-fondi', 'premio-capitale', 'premio-preparazione', 'premio-tesoreria', 'cassa-argento', 'cassa-tricolore', 'cassa-presidenziale', 'modo-monarchia', 'modo-crisi', 'gettone-ruota', 'ruota-cornice-argento', 'room-studio', 'card-palazzo', 'card-quirinale'];
const quiet = () => new Promise(resolve => (globalThis.requestIdleCallback ? requestIdleCallback(() => resolve(), { timeout: 2500 }) : setTimeout(resolve, 250)));
export const metered = () => { const link = globalThis.navigator?.connection; return Boolean(link?.saveData) || /(^|-)2g$/.test(link?.effectiveType ?? ''); };
let started = null;
export function warmUp() {
  if (started || metered()) return started ?? Promise.resolve(false);
  started = (async () => {
    await quiet(); loadItemStyle();
    for (const [mark, href] of STYLES) { await quiet(); await attach(mark, href); }
    await quiet(); await import('./multiplayer-page.js?v=20261228-2').catch(() => {});
    for (const id of PICTURES) { await quiet(); await preparePictures([id]); }
    return true;
  })();
  return started;
}
