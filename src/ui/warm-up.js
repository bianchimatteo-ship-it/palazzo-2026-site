// What the places one opens from a career need before the first visit: the styles of the shop, of the account hub, of the chests and of a match, the code of the Multiplayer, the pictures of the cards one meets first. Fetched one after the other in the
// quiet moments, after the pages of the game, so that opening them shows the final page at once instead of a plain one that is dressed a moment later. Nothing is drawn here and nothing depends on it: a file that does not arrive is asked for again
// by its own page. On a connection the player pays for, or a very slow one, nothing is fetched ahead of time.
import { preparePictures } from '../data/assets.js?v=20261226-3';
import { loadItemStyle } from './profile-items.js?v=20261226-3';

const STYLES = ['../hub.css?v=20261226-3', '../shop-pages.css?v=20261226-3', '../chest.css?v=20261226-3', '../match.css?v=20261226-3'];
const PICTURES = ['premio-fondi', 'premio-capitale', 'premio-preparazione', 'premio-tesoreria', 'cassa-argento', 'cassa-tricolore', 'cassa-presidenziale', 'modo-monarchia', 'modo-crisi', 'gettone-ruota', 'ruota-cornice-argento', 'room-studio', 'card-palazzo', 'card-quirinale'];
const quiet = () => new Promise(resolve => (globalThis.requestIdleCallback ? requestIdleCallback(() => resolve(), { timeout: 2500 }) : setTimeout(resolve, 250)));
export const metered = () => { const link = globalThis.navigator?.connection; return Boolean(link?.saveData) || /(^|-)2g$/.test(link?.effectiveType ?? ''); };
let started = null;
export function warmUp() {
  if (started || metered()) return started ?? Promise.resolve(false);
  started = (async () => {
    await quiet(); loadItemStyle();
    for (const href of STYLES) { await quiet(); await fetch(new URL(href, import.meta.url)).then(answer => answer.arrayBuffer()).catch(() => {}); }
    await quiet(); await import('./multiplayer-page.js?v=20261226-3').catch(() => {});
    for (const id of PICTURES) { await quiet(); await preparePictures([id]); }
    return true;
  })();
  return started;
}
