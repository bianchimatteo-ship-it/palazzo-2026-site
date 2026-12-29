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
    const el = animation.effect?.target; if (!animation.animationName || !el || !root.contains(el) || el.closest('.pv-live, .rx, .rxp, .is-just-done, .so2-clip, .scene, .night, .aula-overlay, .protest-stage, .is-entering')) continue;
    const layer = el.closest(LAYERS); if (layer ? !known.has(layer) : !same) continue;
    if (animation.effect.getComputedTiming().iterations === Infinity) continue;
    try { animation.finish(); count += 1; } catch { /* already over */ }
  }
  return count;
}

// ---------- the scenes of the country and the ceremonies over a page (country-scene-view.js) ----------
// The page is drawn again at every choice, and whenever something else changes (a module that arrives, a notice): the scene must not start over. The same moment goes on from the same instant; a new moment
// of the same scene starts from where the camera was, with the people already in their places: only what is new (the line, the choices, the gestures) comes in.
const OVER = '.cs-overlay[data-scene-of], .cine-overlay[data-scene-of]';
const shown = { of: null, beat: null, at: 0 };
const now = () => globalThis.performance?.now?.() ?? 0;
export function readScene(root) {
  const box = root?.querySelector?.(OVER), stage = box?.querySelector('.cs-stage'); if (!box) return null;
  const style = stage ? getComputedStyle(stage) : null, [ox, oy] = (style?.transformOrigin ?? '0 0').split(' ').map(Number.parseFloat), matrix = /matrix\(([^)]+)\)/.exec(style?.transform ?? '')?.[1].split(',').map(Number) ?? [1, 0, 0, 1, 0, 0];
  return { of: box.dataset.sceneOf, beat: box.dataset.sceneBeat, zoom: matrix[0], x: matrix[4] + (1 - matrix[0]) * ox, y: matrix[5] + (1 - matrix[3]) * oy };
}
export function carryScene(root, was) {
  const box = root?.querySelector?.(OVER); if (!box) { shown.of = null; return; }
  const same = was && was.of === box.dataset.sceneOf && shown.of === was.of, still = same && was.beat === box.dataset.sceneBeat;
  if (!still) { shown.of = box.dataset.sceneOf; shown.beat = box.dataset.sceneBeat; shown.at = now(); }
  if (!same) return;
  const stage = box.querySelector('.cs-stage'), ended = box.dataset.sceneBeat === 'fine';
  if (!still && stage) {
    const [ox, oy] = getComputedStyle(stage).transformOrigin.split(' ').map(Number.parseFloat);
    stage.style.setProperty('--cam', `translate(${(was.x - (1 - was.zoom) * ox).toFixed(2)}px, ${(was.y - (1 - was.zoom) * oy).toFixed(2)}px) scale(${was.zoom.toFixed(4)})`);
    if (ended) box.querySelectorAll('.cs-cast > .st-actor').forEach((actor, index) => { actor.style.setProperty('--ex', index ? '62px' : '-62px'); });
  }
  for (const animation of box.getAnimations?.({ subtree: true }) ?? []) {
    const name = animation.animationName; if (!name) continue;
    try { if (still) animation.currentTime = now() - shown.at; else if (/^(mu-stage-in|cs-tag-in|cine-in|mu-light)$/.test(name) || (name === 'cs-enter' && !ended)) animation.finish(); } catch { /* already over */ }
  }
}
// ---------- what fills up below the screen ----------
// A bar or a chart far down the page would fill while nobody is looking: it waits, and plays when it is reached. Only what draws a value waits (never a text or a button, that must be there at once); a redraw puts
// everything on its last frame, as for the rest.
const FILLS = /^(cv-grow-x|cv-grow-y|cv-draw|cv-seal|kit-arc|kit-pop|mu-line-in|mu-dot-in|mu-donut-in|mu-bar-in)$/;
let watcher = null;
export function waitUnseen(root) {
  watcher?.disconnect(); watcher = null; if (!root?.querySelector || typeof globalThis.IntersectionObserver !== 'function') return 0;
  const waiting = new Map(), edge = (globalThis.innerHeight || 800) - 24, page = root.querySelector('.page-wrap');
  for (const animation of page?.getAnimations?.({ subtree: true }) ?? []) {
    const el = animation.effect?.target; if (!FILLS.test(animation.animationName ?? '') || animation.playState === 'finished') continue;
    const block = el.closest('svg, .cv-pans, .breakdown-row, article, section, li') ?? el; if (block.getBoundingClientRect().top < edge) continue;
    animation.pause(); waiting.set(block, [...(waiting.get(block) ?? []), animation]);
  }
  if (!waiting.size) return 0;
  watcher = new IntersectionObserver(entries => { for (const entry of entries) if (entry.isIntersecting) { watcher?.unobserve(entry.target); for (const animation of waiting.get(entry.target) ?? []) if (animation.playState === 'paused') animation.play(); waiting.delete(entry.target); } }, { rootMargin: '0px 0px -24px 0px' });
  for (const block of waiting.keys()) watcher.observe(block);
  return waiting.size;
}
