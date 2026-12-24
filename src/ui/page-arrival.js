// The arrival of a page: what is on screen is drawn first, the rest right after, in short pieces, so that a tap is answered at once on a slow phone too. Nothing is left out and nothing moves:
//   - the parts of a new page far below the first screen wait for a moment (`content-visibility`: the browser neither styles nor lays them out) while the first picture is made; from the next frame they are drawn one at a time, and whoever scrolls
//     down at once finds them all the same, because the browser draws them as they come near;
//   - the three finishing touches of a page (long lists folded on a phone, rows of figures balanced, the index «In questa pagina») read the page once, all together, and write after: one layout instead of one each.
import { foldPlans, applyFolds, isPhone } from './mobile-fold.js?v=20261224-11';
import { gridPlans, applyGrids, watchGrids } from './balance-grid.js?v=20261224-11';
import { addPageOutline, planOutline, pruneOutline } from './page-outline.js?v=20261224-11';

const FIRST_NODES = 240, HEAVY = 420;   // about the elements of a first screen; a part heavier than this is looked into instead of being taken whole
let far = [], ticket = 0;
const isFar = el => Boolean(el.closest('.is-far'));
const weight = el => el.getElementsByTagName('*').length;

// Called on a page just written in the document, before anything asks for a measure.
export function deferFar(wrap) {
  ticket++; far = [];
  if (!wrap || !globalThis.CSS?.supports?.('content-visibility', 'auto')) return 0;
  let before = 0;
  const walk = (el, depth) => { for (const kid of el.children) {
    const own = weight(kid) + 1;
    if (before >= FIRST_NODES) { if (own > 12 && !kid.matches('script, style, dialog')) { kid.classList.add('is-far'); far.push(kid); } }
    else if (own > HEAVY && depth < 7) walk(kid, depth + 1);
    else before += own;
  } };
  walk(wrap, 0);
  return far.length;
}
// The first measure of the page is taken: the parts that turn out to be in view are drawn in this same frame (each one that is drawn may bring the next one up).
export function showNear() {
  for (let turn = 0; turn < 4 && far.length; turn++) {
    const limit = (globalThis.innerHeight || 800) * 1.15, near = far.filter(el => el.getBoundingClientRect().top < limit);
    if (!near.length) return;
    for (const el of near) el.classList.remove('is-far');
    far = far.filter(el => !near.includes(el));
  }
}
export function showAll() { ticket++; for (const el of far) el.classList.remove('is-far', 'is-near-ready'); far = []; }

const touch = (root, page, scope, { fold = isPhone() } = {}) => {
  const folds = fold ? foldPlans(root, page, el => isFar(el) || !scope.contains(el)) : [], grids = gridPlans(scope, isFar);
  applyFolds(folds); applyGrids(grids);
  return folds.reduce((sum, item) => sum + (item.capped ? item.height - item.limit : 0), 0);   // how much shorter the page has become
};
const idle = fn => (globalThis.requestIdleCallback ? requestIdleCallback(fn, { timeout: 320 }) : setTimeout(fn, 34));
export function dress(root, page, { outline = true } = {}) {
  const wrap = root?.querySelector?.('.page-wrap'); if (!wrap) return;
  watchGrids(root); showNear();
  const plan = outline ? planOutline(root) : null, saved = touch(root, page, wrap);   // (the index is read together with the rest, before the first writing: the page is laid out once)
  if (plan) addPageOutline(root, plan, saved);
  const mine = ticket;
  const next = () => {
    if (mine !== ticket || !wrap.isConnected) return;
    let nodes = 0; const now = [];
    while (far.length && nodes < HEAVY) { const el = far.shift(); nodes += weight(el); el.classList.remove('is-far', 'is-near-ready'); now.push(el); }
    for (const el of now) touch(root, page, el);
    if (far.length) idle(next); else if (outline) pruneOutline(root);
  };
  // (after the first picture of the page, never before it)
  if (far.length) requestAnimationFrame(() => requestAnimationFrame(() => { if (mine !== ticket) return; for (const el of far) el.classList.add('is-near-ready'); idle(next); }));
}

// A page drawn again while it is still coming in (its data have just arrived) goes on from where it was: its entrance neither starts over nor is cut short.
export function carryOn(wrap, elapsed) { for (const animation of wrap?.getAnimations?.({ subtree: true }) ?? []) { if (!animation.animationName || animation.effect?.getComputedTiming?.().iterations === Infinity) continue; try { animation.currentTime = elapsed; } catch { /* already over */ } } }

// The pressed control answers in the very next frame, with a finger as with a mouse (`:active` waits for the finger to be recognised as a tap, and some web views never give it).
const PRESSABLE = 'button, a[href], summary, [role="button"], [data-nav]';
export function wirePress(root, prepare) {
  let pressed = null;
  const off = () => { pressed?.classList.remove('is-pressed'); pressed = null; };
  root.addEventListener('pointerdown', event => {
    off(); const el = event.target.closest?.(PRESSABLE); if (!el || el.disabled || el.getAttribute('aria-disabled') === 'true') return;
    pressed = el; el.classList.add('is-pressed'); const page = el.closest('[data-nav]')?.dataset.nav; if (page) prepare?.(page);
  }, { passive: true });
  for (const type of ['pointerup', 'pointercancel', 'pointerleave']) globalThis.addEventListener?.(type, off, { passive: true });
}
// The destination is marked at once and the browser is given one frame to show it, before the page is built.
export function markDestination(root, el, page) {
  const bar = el.closest('.mobile-tabbar, .main-nav');
  if (bar) { for (const item of bar.querySelectorAll('.active')) item.classList.remove('active'); el.classList.add('active'); }
  if (page) root.querySelector('.page-wrap')?.classList.add('is-leaving');
  return oneFrame();
}
// The same for a tab of the page already open: the tab chosen lights up in its strip.
export function markTab(el) {
  const strip = el.closest('[role="tablist"]');
  if (strip) { for (const item of strip.querySelectorAll('.active')) item.classList.remove('active'); el.classList.add('active'); }
  return oneFrame();
}
// One frame for the browser, then on (a page in the background draws none: a short timer goes on anyway).
export function oneFrame() {
  return new Promise(resolve => { const timer = setTimeout(resolve, 60); requestAnimationFrame(() => { const channel = new MessageChannel(); channel.port1.onmessage = () => { clearTimeout(timer); channel.port1.close(); resolve(); }; channel.port2.postMessage(0); }); });
}
