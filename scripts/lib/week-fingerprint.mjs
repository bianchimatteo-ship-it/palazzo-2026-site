// A fingerprint of a played career: the same seed and the same choices must give the SAME state after N closed weeks, byte for byte (what an optimisation of «Chiudi settimana» may never change).
import { createHash } from 'node:crypto';
import { startCareer } from './long-run.mjs';
const clear = store => { for (const item of store.getState().game.inbox.filter(entry => ['urgente', 'situazione'].includes(entry.kind))) for (const choice of item.choices ?? []) { try { store.resolveAgendaItem(item.id, choice.id); break; } catch { /* next */ } } };
const scrub = (key, value) => (['savedAt', 'updatedAt', 'createdAt', 'revision'].includes(key) ? undefined : value);
export async function weekFingerprint({ seed = 'impronta-settimane', level = 'deputato', weeks = 60 } = {}) {
  const { store } = await startCareer({ seed, level });
  const marks = [];
  for (let index = 0; index < weeks; index++) {
    clear(store);
    const report = store.advanceTurn(1, { delegate: true });
    if (index % 10 === 9 || report.reason === 'fine') marks.push(createHash('sha256').update(JSON.stringify(store.getState(), scrub)).digest('hex').slice(0, 16));
    if (report.reason === 'fine') break;
  }
  return { marks, final: createHash('sha256').update(JSON.stringify(store.getState(), scrub)).digest('hex') };
}
