// An object of the account ON THE SURFACE WHERE THE GAME SHOWS IT — the head of a profile, the room of the figure, the row of a list, the stage of an effect: one drawing for the sheet of the object (ui/item-sheet.js), the profile and the
// fitting room of the shop (ui/shop-avatar.js), so that what is seen before is what is worn after.
import { slotOf } from '../data/cosmetics.js?v=20261224-10';
import { badgeSvg, cardSvg, effectSvg, inRoom, itemInfo, portrait } from './profile-items.js?v=20261224-10';
import { profileHead } from './hub-profile.js?v=20261224-10';
import { reactionSvg } from './prize-art.js?v=20261224-10';
import { esc } from './charts.js?v=20261224-10';

const LOOPS = new Set(['cornice', 'sfondo', 'ambiente', 'distintivo']);
export const movesItem = id => { const slot = slotOf(id); return ['reazione', 'ingresso', 'vittoria'].includes(slot) || (LOOPS.has(slot) && Boolean(itemInfo(id)?.animated)); };
export const sceneTime = id => ({ ingresso: 3000, vittoria: 3000, reazione: 2200 }[slotOf(id)] ?? 6000);
export const isWide = id => ['ingresso', 'vittoria'].includes(slotOf(id));
// `me`: { name, avatar, bio, level, equipped }; the object is put on over what is worn
export function itemScene(id, me, { still = false, compact = false } = {}) {
  const slot = slotOf(id), worn = { ...me, equipped: { ...me.equipped, [slot]: id } }, head = () => profileHead(worn, { scene: false });
  const row = () => `<div class="is-row">${portrait(worn.avatar, worn.equipped.cornice, { size: 64, preview: true })}<span><b data-no-translate>${esc(worn.name)}</b><small>${esc(itemInfo(worn.equipped.titolo)?.name ?? '')}</small></span></div>`;
  if (slot === 'ingresso' || slot === 'vittoria') return `${effectSvg(id, { still })}<strong data-no-translate>${esc(me.name)}</strong>`;
  if (slot === 'reazione') return `<div class="is-pair is-reaction">${reactionSvg(id, 170, { still, label: esc(itemInfo(id)?.name ?? '') })}</div>`;
  if (slot === 'ambiente') return inRoom(me.avatar, id, { size: 300, preview: true });
  if (slot === 'cornice') return `<div class="is-pair">${portrait(me.avatar, id, { size: compact ? 170 : 200, preview: true })}${row()}</div>`;
  if (slot === 'distintivo') return `${compact ? '' : `<div class="is-pair">${badgeSvg(id, 150)}</div>`}${head()}`;
  if (slot === 'titolo') return `<div class="is-pair">${row()}</div>${head()}`;
  return slot === 'sfondo' ? head() : cardSvg(id);
}
export const WORN = Object.freeze({ cornice: 'frame-semplice', sfondo: 'card-antracite', ambiente: 'room-studio', titolo: 'title-cittadino' });
