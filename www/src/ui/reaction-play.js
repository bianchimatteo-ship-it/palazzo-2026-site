// A reaction moves once, when it is sent or when it arrives, for as long as its gesture lasts: the pages that show it can be drawn again in the meantime (a message, a poll, the keyboard) and it goes on from where it was, it never
// starts over by itself. A touch on the picture plays it again. Nothing is kept after the page is closed: whoever comes back finds the messages still.
import { reactionSvg } from './prize-art.js?v=20261226-2';
export const REACTION_TIME = 3000;
const since = new Map(), clock = () => performance.now();
export const isPlaying = (key, length = REACTION_TIME) => since.has(key) && clock() - since.get(key) < length;
export function startReaction(key) { since.set(key, clock()); if (since.size > 60) since.delete(since.keys().next().value); }
// what was drawn with a provisional name (a message that is leaving) keeps its instant with the final one
export function renameReaction(from, to) { if (!since.has(from)) return startReaction(to); since.set(to, since.get(from)); since.delete(from); }
// `asked`: the player pressed «Riproduci», so it moves also with less motion, like every preview
export const playedSvg = (key, id, size, { asked = false, ...options } = {}) => reactionSvg(id, size, { ...options, still: !isPlaying(key) }).replace('<svg class="', `<svg data-play="${key}" class="${asked ? 'is-asked ' : ''}`);
// The same drawing made twice differs only in the names of its gradients: compared without them, an equal page is not replaced (and what is moving on it is not cut)
export const sameDrawing = html => html.replace(/(\bid="|url\(#|href="#)([a-z]{1,3})\d+/g, '$1$2');
// after a drawing: every picture that is moving takes up its own instant
export function resumeReactions(root) {
  for (const svg of root?.querySelectorAll?.('[data-play]:not(.is-still)') ?? []) { const at = clock() - (since.get(svg.dataset.play) ?? -Infinity); if (!Number.isFinite(at) || at < 40) continue; for (const animation of svg.getAnimations?.({ subtree: true }) ?? []) try { animation.currentTime = at; } catch { /* already over */ } }
}
// a still picture, wherever it is, that plays its gesture once: the drawing stays the same, no layout changes
export function playPicture(svg) {
  if (!svg) return false; const key = svg.dataset.play; if (key) startReaction(key);
  svg.classList.add('is-asked', 'is-still'); void svg.getBoundingClientRect(); getComputedStyle(svg.querySelector('g, path') ?? svg).animationName; svg.classList.remove('is-still');   // stilled for an instant, so that every part starts again together
  clearTimeout(svg.__still); svg.__still = setTimeout(() => { svg.classList.add('is-still'); svg.classList.remove('is-asked'); }, REACTION_TIME); return true;
}
globalThis.document?.addEventListener('click', event => { const button = event.target.closest?.('[data-replay]'); if (button) playPicture(button.querySelector('.rx, .rxp')); }, true);
// in the lists where one is chosen, the pointer on it shows its gesture (a finger chooses at once)
globalThis.document?.addEventListener('pointerover', event => { if (event.pointerType !== 'mouse') return; const button = event.target.closest?.('.mpc-react, .sr-card'); if (!button || button.contains(event.relatedTarget)) return; const svg = button.querySelector('.rx, .rxp'); if (svg?.classList.contains('is-still') && !['off', 'reduced'].includes(document.documentElement.dataset.uiMotion)) playPicture(svg); });
