// THE PREVIEW of something that moves (an entrance, a victory, a frame, a banner), one controller for the whole game: the profile, the Pass, the shop and the sheet of an object (ui/item-sheet.js). It plays ONLY when the player asks,
// one preview at a time, for a known time, and says where it is: pronta → in riproduzione → terminata. A preview asked for by hand is not the motion of the interface: it plays once also with «Animazioni dell’interfaccia» reduced or
// off, and the preference stays as it is. When the DEVICE asks for less motion the still picture is shown and declared, and only a second, explicit choice plays it.
import { esc } from './charts.js?v=20261224-11';
import { systemPrefersReducedMotion } from './motion-kit.js?v=20261224-11';

const TEXT = Object.freeze({ pronta: 'Anteprima pronta', ferma: 'Il dispositivo chiede meno movimento: vedi un’immagine ferma.', corso: 'Anteprima in riproduzione', terminata: 'Anteprima terminata', interrotta: 'Anteprima interrotta', errore: 'L’anteprima non è partita: riprova.' });
const LABEL = Object.freeze({ pronta: 'Guarda animazione', ferma: 'Riproduci comunque questa anteprima', corso: 'Ferma', terminata: 'Rivedi', interrotta: 'Rivedi', errore: 'Riprova' });
let current = null;
export const stopPreview = () => current?.stop('interrotta');
export const previewRunning = () => Boolean(current);

export const previewMarkup = (still = '', { wide = true } = {}) => `<div class="pv${wide ? ' is-wide' : ''}" data-pv><div class="pv-stage" data-pv-stage>${still}</div><div class="pv-bar"><p class="pv-status" role="status" aria-live="polite" data-pv-status></p><button type="button" class="hb-button is-small is-quiet" data-pv-toggle></button></div></div>`;

// `draw({ still })` → the picture; `duration` in ms, never longer than ten seconds. Returns { play, stop, state, destroy }.
export function mountPreview(box, { draw, duration = 3000, doc = box.ownerDocument, translate = () => {} }) {
  const stage = box.querySelector('[data-pv-stage]'), status = box.querySelector('[data-pv-status]'), button = box.querySelector('[data-pv-toggle]'), time = Math.min(10_000, Math.max(500, duration));
  let state = 'pronta', timer = null, dead = false;
  const show = next => { state = next; box.dataset.state = next; status.textContent = TEXT[next]; button.textContent = LABEL[next]; button.dataset.i18nSource = ''; delete button.dataset.i18nSource; button.classList.toggle('is-quiet', next !== 'pronta' && next !== 'ferma'); translate(box); };
  const still = () => { stage.classList.remove('pv-live'); stage.innerHTML = draw({ still: true }); };
  const onHidden = () => { if (doc.hidden) stop('interrotta'); };
  function release() { clearTimeout(timer); timer = null; doc.removeEventListener('visibilitychange', onHidden); if (current === self) current = null; }
  function stop(why = 'interrotta') { if (state !== 'corso') return; release(); if (dead || !box.isConnected) return; still(); show(why); }
  function play() {
    if (dead) return false; if (current && current !== self) current.stop('interrotta'); release();
    try { stage.classList.add('pv-live'); stage.innerHTML = draw({ still: false }); if (!stage.firstElementChild) throw new Error('empty'); } catch { still(); show('errore'); return false; }
    current = self; show('corso'); doc.addEventListener('visibilitychange', onHidden); timer = setTimeout(() => stop('terminata'), time); return true;
  }
  const self = { play, stop, get state() { return state; }, destroy() { release(); dead = true; button.removeEventListener('click', onClick); } };
  const onClick = event => { event.stopPropagation(); if (state === 'corso') stop('interrotta'); else play(); };
  button.addEventListener('click', onClick);
  still(); show(systemPrefersReducedMotion() ? 'ferma' : 'pronta');
  return self;
}
export const previewText = key => esc(TEXT[key] ?? '');
