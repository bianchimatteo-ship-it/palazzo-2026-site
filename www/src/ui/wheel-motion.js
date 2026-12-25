// HOW THE WHEEL MOVES. It starts the moment it is touched, reaches its speed, keeps it while the Worker decides (a slow network is only a longer run, never a stop) and then slows down for a long time, down to the slice of the prize that
// the Worker answered. One movement: every part begins at the speed the one before ended with, so nothing jumps. Nothing is asked and nothing is drawn here: this file only turns a disc.
//   start  ease-in of START ms, up to SPEED            run  SPEED, as long as the answer takes            stop  six or seven whole turns more, ending exactly on `to`
// With an answer at once the whole spin lasts about seven seconds and makes seven to eight turns. A lost answer slows the wheel down to where it was before.
export const MOTION = Object.freeze({ SPEED: .98, START: 800, TURNS: 6, SLOPE: 2.75 });
const EASE_IN = 'cubic-bezier(.33, 0, .67, .34)', EASE_OUT = 'cubic-bezier(.16, .44, .3, 1)';   // slope at the end of the first 2 (its distance is SPEED * START / 2), slope at the start of the second .44 / .16 = SLOPE
const mod = angle => ((angle % 360) + 360) % 360;
// from `at` (degrees) to the stop on `to`, at least `turns` whole turns further, always the same way round; the time follows from the speed
export function stopPlan(at, to, turns = MOTION.TURNS) { const distance = turns * 360 + mod(at - to); return { end: at - distance, ms: distance * MOTION.SLOPE / MOTION.SPEED }; }

export function spinDisc(disc, from) {
  const clock = disc.ownerDocument.timeline, reach = MOTION.SPEED * MOTION.START / 2, play = (a, b, options) => disc.animate([{ transform: `rotate(${a}deg)` }, { transform: `rotate(${b}deg)` }], { fill: 'forwards', ...options });
  const start = play(from, from - reach, { duration: MOTION.START, easing: EASE_IN }), run = play(from - reach, from - reach - 360, { delay: MOTION.START, duration: 360 / MOTION.SPEED, iterations: Infinity, fill: 'none' });
  let last = null, timer = null, over = false; disc.classList.add('is-turning');
  const rest = angle => { over = true; clearTimeout(timer); disc.style.transform = `rotate(${angle}deg)`; for (const move of [start, run, last]) move?.cancel(); disc.classList.remove('is-turning'); };
  // The stop is tied to the same clock as the start: it begins at the very instant and angle the run has reached, or at the end of the start when the answer came before.
  async function slow(to, turns) {
    await Promise.race([start.ready, new Promise(resolve => setTimeout(resolve, 300))]).catch(() => {}); if (over) return false;
    const now = Number(clock.currentTime) || 0, full = Number(start.startTime ?? now) + MOTION.START, begin = Math.max(now, full), at = from - reach - (begin - full) * MOTION.SPEED, { end, ms } = stopPlan(at, to, turns);
    last = play(at, end, { duration: ms, easing: EASE_OUT }); last.startTime = begin; run.cancel();
    return new Promise(resolve => { const done = () => { if (over) return resolve(false); rest(to); resolve(true); }; last.finished.then(done, () => resolve(false)); timer = setTimeout(done, begin - now + ms + 400); });   // (a hidden page may not finish its animations)
  }
  return { stopOn: to => slow(to, MOTION.TURNS), giveUp: () => slow(from, 1), drop: angle => { if (!over) rest(angle); } };
}
