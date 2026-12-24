// Picks the words of the television studios (data/studio-lines.js) for a scene: the same scene (same seed, same choices) always says the same things, but two scenes do not: the variant of a line comes
// from a hash of the seed, the line's key and how many beats were already played, and a variant the scene has already used is skipped. Nothing here decides a result.
import { LINES } from '../data/studio-lines.js?v=20261224-12';
import { fill, tickerFor } from './studio-ticker.js?v=20261224-12';
export { fill, tickerFor };

const hashOf = text => { let h = 2166136261 >>> 0; const t = String(text); for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h; };
// the variant: by the seed, the key and the number of beats played (a pure function: the same scene always says the same line)
export function pick(scene, key, bank, args = []) {
  const list = bank?.length ? bank : [['', '']];
  return fill(list[hashOf(`${scene.seed}|${key}|${scene.history?.length ?? 0}`) % list.length][0], args);
}
export const formatOf = scene => scene.format ?? (scene.kind === 'talkshow' ? 'talk' : 'faccia');
const bankOf = (group, format) => Array.isArray(group) ? group : (group?.[format] ?? group?.any ?? group?.faccia ?? []);
export function line(scene, key, args = []) {
  const [group, sub] = key.split('.');
  const bank = sub ? LINES[group]?.[sub] : bankOf(LINES[group], formatOf(scene));
  return pick(scene, key, bank, args);
}

