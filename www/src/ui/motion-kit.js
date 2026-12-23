// Motion of the interface, the light kind: when a page is shown, the rings fill, the figures count up and the bars grow, once, in about two thirds of a second. It is the only counter/ring animation of the
// game (the scenes, the Aula, the election night and the Director have their own, heavier, motion). It plays only with «Animazioni dell’interfaccia: Complete» and never with prefers-reduced-motion; with
// «Ridotte» or «Disattivate» (or when the system asks for less motion) nothing moves and the markup already shows the final values. A new page (or week) replaces the animation in progress; nothing keeps
// running afterwards: no timer, no frame, no listener is left once the animation ends.
const DURATION = 680;
let frame = 0, lastKey = null, active = [], startedAt = 0;
const raf = fn => (globalThis.requestAnimationFrame ?? (cb => setTimeout(() => cb(Date.now()), 16)))(fn);
const caf = id => (globalThis.cancelAnimationFrame ?? clearTimeout)(id);
const ease = t => 1 - (1 - t) ** 3;
const reducedBySystem = () => Boolean(globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches);

const settle = () => { for (const item of active) item.done(); active = []; };
export const stopUiMotion = () => { if (frame) caf(frame); frame = 0; settle(); };
export const uiMotionRunning = () => frame !== 0;
// The system preference can change WHILE a ring or a counter is running: the animation stops at once, every element is put on its final value (settle) and nothing is left to run. One listener for the
// whole module, added once; the same helper tells the rest of the interface what the system asks (reducedBySystem) so that no component keeps its own copy of the rule.
export const systemPrefersReducedMotion = reducedBySystem;
let watching = false;
function watchSystemMotion() {
  if (watching) return; watching = true;
  const query = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  const onChange = event => { if (event?.matches ?? query?.matches) { stopUiMotion(); lastKey = null; } };
  if (query?.addEventListener) query.addEventListener('change', onChange); else query?.addListener?.(onChange);
}
watchSystemMotion();

// `key` identifies what is on screen (page + week): the same key does not play again after a redraw.
export function playUiMotion(root, { motion = 'off', key = '' } = {}) {
  if (!root || motion !== 'full' || reducedBySystem()) { stopUiMotion(); lastKey = key; return false; }
  // (the same page drawn again while its figures are still counting: the new elements go on from the same instant)
  const resumed = key === lastKey && frame !== 0;
  if (key === lastKey && !resumed) return false;
  stopUiMotion(); lastKey = key;
  const items = [];
  root.querySelectorAll('.page-wrap .rg-dial').forEach((dial, index) => {
    const ring = dial.closest('.rg'), target = Number.parseFloat(ring?.style.getPropertyValue('--p'));
    const label = dial.querySelector('b'), text = label?.textContent ?? '', number = /^-?\d+$/.test(text.trim()) ? Number(text) : null;
    if (!ring || !Number.isFinite(target)) return;
    items.push({ delay: index * 45, update: p => { ring.style.setProperty('--p', String(target * p)); if (label && number !== null) label.textContent = String(Math.round(number * p)); }, done: () => { ring.style.setProperty('--p', String(target)); if (label) label.textContent = text; } });
  });
  root.querySelectorAll('.page-wrap [data-count]').forEach((el, index) => {
    const target = Number(el.dataset.count), text = el.textContent, decimals = Number(el.dataset.decimals ?? 0);
    if (!Number.isFinite(target)) return;
    items.push({ delay: index * 30, update: p => { el.textContent = `${el.dataset.prefix ?? ''}${(target * p).toFixed(decimals).replace('.', ',')}${el.dataset.suffix ?? ''}`; }, done: () => { el.textContent = text; } });
  });
  root.querySelectorAll('.page-wrap [data-grow]').forEach((el, index) => {
    const target = el.style.width;
    items.push({ delay: index * 25, update: p => { el.style.width = `${Number.parseFloat(target) * p}%`; }, done: () => { el.style.width = target; } });
  });
  if (!items.length) return false;
  active = items;
  const start = resumed ? startedAt : performance.now(); startedAt = start;
  for (const item of items) item.update(resumed ? ease(Math.min(1, Math.max(0, (performance.now() - start - item.delay) / DURATION))) : 0);
  const tick = now => {
    frame = 0;
    let running = false;
    for (const item of items) {
      const t = Math.min(1, Math.max(0, (now - start - item.delay) / DURATION));
      if (t < 1) { item.update(ease(t)); running = true; } else if (!item.finished) { item.done(); item.finished = true; }
    }
    if (running && root.isConnected) frame = raf(tick); else { for (const item of items) item.done(); active = []; }
  };
  frame = raf(tick);
  return true;
}

// The entrances of the style sheets (a chart that draws itself, a panel that opens, a dialog that rises) belong to the moment something APPEARS. A redraw of the same view builds the same elements again, and the browser would play
// them all once more at every click: here they are put at once on their last frame. What is really new keeps its entrance: another page, another tab, another week, a dialog that was not there, a card just done, a `details` opened.
const LAYERS = '.toast, .modal-backdrop, .profile-modal-backdrop, .report-backdrop, .outcome-overlay, .celebration, .menu-popup, [role="dialog"]';
const seen = { view: null, layers: new Set() };
const layerKey = el => `${String(el.className).replace(/\b(is-new|is-fresh)\b/g, '').trim()}|${(el.querySelector('h1, h2, h3') ?? el).textContent.trim().slice(0, 80)}`;
export function settleRedraw(root, view) {
  if (!root?.querySelectorAll || !root.ownerDocument?.getAnimations) return 0;
  const tabs = [...root.querySelectorAll('[role="tab"][aria-selected="true"], .tab-active, [aria-pressed="true"]')].map(el => el.textContent.trim().slice(0, 40)).join('|'), key = `${view}|${tabs}`;
  const layers = [...root.querySelectorAll(LAYERS)], keys = new Map(layers.map(el => [el, layerKey(el)])), same = key === seen.view;
  const known = new Set([...keys].filter(([, id]) => seen.layers.has(id)).map(([el]) => el)); let count = 0;
  seen.view = key; seen.layers = new Set(keys.values());
  if (!same && !known.size) return 0;
  for (const animation of root.ownerDocument.getAnimations()) {
    const el = animation.effect?.target; if (!animation.animationName || !el || !root.contains(el) || el.closest('.pv-live, .is-just-done, .scene, .night, .aula-overlay, .protest-stage, .is-entering')) continue;
    const layer = el.closest(LAYERS); if (layer ? !known.has(layer) : !same) continue;
    if (animation.effect.getComputedTiming().iterations === Infinity) continue;
    try { animation.finish(); count += 1; } catch { /* already over */ }
  }
  return count;
}
