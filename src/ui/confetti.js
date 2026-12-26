// The rain of confetti of a real victory — a congress, an election, an office taken, a Multiplayer match, a great milestone. Never for a defeat or a neutral result: who draws the page says it with `data-confetti="<key>"` and only then.
// One canvas, a few dozen pieces that fall, turn and flutter for less than five seconds, then nothing is left on the page. A key rains once (the ones of a finished match are remembered on this device); the button of the card stops it
// or plays the scene again. It follows «Animazioni delle scene» and the «reduced motion» of the device: without motion there is no canvas at all. A slow phone is noticed in the first frames and gets half of the pieces.
const COLORS = ['#2f9462', '#f3efe4', '#cf4a3a', '#d9b878', '#c4a66a'], LENGTH = 4700, MEMORY = 'politicando-coriandoli';
const root = () => document.documentElement;
export const motionAllowed = () => { return (root().dataset.sceneMotion ?? 'full') === 'full' && !globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches; };
let run = null; const played = new Set();
export const confettiState = () => (run ? { key: run.key, pieces: run.pieces.length, running: true } : { running: false, last: confettiState.last ?? null });
export function stopConfetti() { if (!run) return; cancelAnimationFrame(run.frame); confettiState.last = { key: run.key, frames: run.frames, ms: Math.round(run.now - run.start), pieces: run.pieces.length, slow: run.slow }; run.canvas.remove(); run = null; label(); }
const label = () => { for (const button of document.querySelectorAll('[data-confetti-again]')) { const text = run ? 'Ferma l’animazione' : button.dataset.idle ?? 'Rivedi l’animazione'; if (button.textContent !== text) button.textContent = text; button.setAttribute('aria-pressed', String(Boolean(run))); } };

export function throwConfetti({ key = 'prova', host = null, amount = null } = {}) {
  stopConfetti();
  if (!motionAllowed()) return false;
  const canvas = document.createElement('canvas'); canvas.className = 'confetti-rain'; canvas.setAttribute('aria-hidden', 'true'); (host ?? document.body).append(canvas);
  const ratio = Math.min(2, globalThis.devicePixelRatio || 1), w = innerWidth, h = innerHeight, pen = canvas.getContext('2d'); if (!pen) { canvas.remove(); return false; }
  canvas.width = Math.round(w * ratio); canvas.height = Math.round(h * ratio); pen.scale(ratio, ratio);
  const count = amount ?? Math.round(Math.min(130, Math.max(54, w / 9)));
  const pieces = Array.from({ length: count }, (_, i) => ({ x: Math.random() * w, y: -20 - Math.random() * h * .55, w: 6 + Math.random() * 6, h: 9 + Math.random() * 8, speed: 150 + Math.random() * 170, sway: 14 + Math.random() * 34, beat: 1.4 + Math.random() * 2.4, phase: Math.random() * 6.3, turn: (Math.random() - .5) * 5, flip: 2 + Math.random() * 5, color: COLORS[i % COLORS.length], round: i % 9 === 0 }));
  canvas.dataset.pieces = pieces.length;
  run = { key, canvas, pieces, start: performance.now(), now: performance.now(), frames: 0, frame: 0, slow: false };
  const mine = run;
  const draw = now => {
    if (run !== mine) return;
    const t = (now - mine.start) / 1000, left = LENGTH / 1000 - t; mine.now = now; mine.frames++;
    // the card may have been redrawn or closed: a canvas with no page under it stops
    if (left <= 0 || (!canvas.isConnected && mine.lost++ > 8)) { stopConfetti(); return; }
    if (canvas.isConnected) mine.lost = 0;
    if (mine.frames === 24 && now - mine.start > 24 * 26 && pieces.length > 40) { mine.slow = true; pieces.length = Math.ceil(pieces.length / 2); }
    pen.clearRect(0, 0, w, h); pen.globalAlpha = Math.min(1, left / .9);
    for (const p of pieces) {
      const y = p.y + p.speed * t, x = p.x + Math.sin(t * p.beat + p.phase) * p.sway; if (y < -20 || y > h + 20) continue;
      const a = p.phase + p.turn * t, c = Math.cos(a), s = Math.sin(a), flat = Math.cos(t * p.flip + p.phase);
      pen.setTransform(ratio * c, ratio * s, -ratio * s * flat, ratio * c * flat, ratio * x, ratio * y); pen.fillStyle = p.color;
      if (p.round) { pen.beginPath(); pen.arc(0, 0, p.w / 2, 0, 6.3); pen.fill(); } else pen.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
    }
    pen.setTransform(ratio, 0, 0, ratio, 0, 0);
    mine.frame = requestAnimationFrame(draw);
  };
  mine.lost = 0; mine.frame = requestAnimationFrame(draw); label();
  return true;
}
const remembered = () => { try { return JSON.parse(localStorage.getItem(MEMORY) ?? '[]'); } catch { return []; } };
// After every drawing of a page: what asks for confetti gets them once. A page drawn again while they fall keeps the same canvas, where it was.
export function cheer(scope = document) {
  const asks = [...(scope.querySelectorAll?.('[data-confetti]') ?? [])], host = asks.find(el => el.dataset.confetti === run?.key);
  if (run) { if (host && !run.canvas.isConnected) (host.matches('.outcome-confetti') ? host : document.body).append(run.canvas); label(); return; }
  for (const el of asks) {
    const key = el.dataset.confetti; if (played.has(key)) continue; played.add(key);
    if (el.hasAttribute('data-confetti-once')) { const seen = remembered(); if (seen.includes(key)) continue; try { localStorage.setItem(MEMORY, JSON.stringify([...seen, key].slice(-80))); } catch { /* the memory of the device is full: it only rains again */ } }
    if (throwConfetti({ key, host: el.matches('.outcome-confetti') ? el : null })) return;
  }
  label();
}
// The offices of the player: the first look only takes note, a new one in the same career is a conquest (an appointment has no card of its own). While a result card is open, the card does it.
// An office is known by what it is (title and institution), not by its id: the engine may write the same office again under another id. The rank inside the party counts only when it goes up in the same party.
let known = null;
const officeName = item => `${String(item.title ?? '').replace(/ \(scenario\)$/, '')}|${item.institution ?? ''}`;
export function officesTaken(state) {
  const id = state?.career?.playerId, career = state?.career?.id; if (!id || !state.game) { known = null; return []; }
  const now = new Set((state.dataset?.offices ?? []).filter(item => item.politicianId === id && !item.endDate && item.level !== 'partito' && !/iscritt|inizial/i.test(item.title ?? '')).map(officeName)); if (state.regime && !state.regime.ended && ['vertice', 'sovrano', 'capo-stato'].includes(state.regime.playerRole)) now.add(`regime-${state.regime.playerRole}`);
  const party = state.game.party?.affiliation === 'member' ? { id: state.game.party.partyId ?? state.game.party.label ?? null, rank: Number(state.game.party.rank) || 0 } : null;
  const before = known; known = { id: career, now, party };
  if (before?.id !== career) return [];
  const taken = [...now].filter(item => !before.now.has(item));
  if (party && before.party && party.id === before.party.id && party.rank > before.party.rank) taken.push(`partito-${party.rank}`);
  return taken;
}
export const cheerOffices = (state, busy = false) => { const taken = officesTaken(state); if (taken.length && !busy && !run) throwConfetti({ key: `carica-${taken[0]}` }); };
// Another page: what was being celebrated is no longer on screen.
globalThis.addEventListener?.('hashchange', () => stopConfetti());

if (typeof document !== 'undefined') document.addEventListener('click', event => {
  const button = event.target?.closest?.('[data-confetti-again]'); if (!button) return;
  event.preventDefault(); event.stopPropagation();
  if (run) { stopConfetti(); return; }
  const box = button.closest('.outcome-overlay, .outcome-popup, .mc-result, .mp-final'); if (box) for (const el of [box, ...box.querySelectorAll('.is-fresh, .outcome-popup')]) if (el.matches('.outcome-overlay, .outcome-popup, .is-fresh')) { el.classList.remove('is-fresh'); void el.getBoundingClientRect(); el.classList.add('is-fresh'); }
  if (!button.hasAttribute('data-still')) throwConfetti({ key: 'replica', host: box?.querySelector('.outcome-confetti') ?? null });
}, true);
