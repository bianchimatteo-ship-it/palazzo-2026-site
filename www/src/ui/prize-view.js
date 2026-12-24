// One prize of a chest, said and drawn the same way in the deposit, in the Pass and in the opening (ui/chest-scene.js): name, kind, rarity, what it is for, its picture. A prize is { kind: 'buono' | 'oggetto', … } of data/chests.js.
import { CHAMPION_ITEMS, CHEST_ITEMS, COLLECTIONS, COMPENSATION, RARITY, SETS } from '../data/chests.js?v=20261224-1';
import { avatarItemOf, isFree, slotOf } from '../data/cosmetics.js?v=20261224-1';
import { FREE, PREMIUM } from '../data/pass-season.js?v=20261224-1';
import { avatarFullSvg } from './stage-art.js?v=20261224-1';
import { itemArt } from './profile-items.js?v=20261224-1';
import { WHERE, dress, pieceKind, pieceName } from './item-where.js?v=20261224-1';
import { amountOf, esc, glyph, resourceName, RESOURCE_GLYPH } from './hub-kit.js?v=20261224-1';

export const CROP = { accessory: '-46 -210 92 84', wrist: '-78 -140 72 56', headwear: '-42 -314 84 84', trousers: '-62 -128 124 132', shoes: '-62 -30 124 38' };
export const coin = option => `<span class="hb-coin is-${option.type}">${glyph(RESOURCE_GLYPH[option.type], 26)}<b>${esc(amountOf(option))}</b></span>`;
export const prizeName = prize => (prize.kind === 'buono' ? amountOf(prize) : pieceName(prize.id));
export const prizeKind = prize => (prize.kind === 'buono' ? `Buono: ${resourceName(prize.type)}` : SETS[prize.id] ? 'Completo: giacca, pantaloni e scarpe' : pieceKind(prize.id));
export const prizeRarity = prize => RARITY[prize.rarity] ?? RARITY.comune;
export function prizeText(prize) {
  if (prize.instead) return `Hai già «${pieceName(prize.instead)}»: al suo posto ricevi questo buono.`;
  if (prize.compensation) return 'Hai già tutti gli oggetti di questa cassa: al loro posto ricevi questo buono.';
  if (prize.kind === 'oggetto') return WHERE[slotOf(prize.id)] ?? '';
  return prize.type === 'treasury' ? 'Per la tesoreria del partito che guidi o, senza partito, per i fondi personali. Lo assegni dal deposito.' : 'È nel deposito: lo assegni a una carriera quando vuoi.';
}
export function itemPicture(id, avatar, size = 150) {
  const piece = avatarItemOf(id);
  if (!piece) return itemArt(id, { avatar, size });
  if (SETS[id]) return avatarFullSvg(dress(avatar, [id, ...SETS[id]]), { size, preview: true, label: '', crop: '-68 -304 136 314' });
  return avatarFullSvg(dress(avatar, [id]), { size, preview: true, label: '', crop: CROP[piece.field] ?? '-68 -304 136 214' });
}
export const prizeArt = (prize, avatar, size = 150) => (prize.kind === 'buono' ? `<span class="hb-coin is-${prize.type} is-mark">${glyph(RESOURCE_GLYPH[prize.type], 40)}</span>` : itemPicture(prize.id, avatar, size));
// where an object comes from, for who does not own it: { short (for a card), long (for a sentence) }
export function originOf(id) {
  if (isFree(id)) return { short: 'Gratis', long: 'Gratuito per tutti', pass: false };
  for (const [name, list] of [['gratuito', FREE], ['Premium', PREMIUM]]) { const row = list.find(item => item.items?.includes(id) || item.holds?.includes(id)); if (row) return { short: `Pass, livello ${row.level}`, long: `Livello ${row.level}, percorso ${name} del Politicando Pass`, pass: true, track: name === 'gratuito' ? 'free' : 'premium', level: row.level }; }
  if (CHAMPION_ITEMS.includes(id)) return { short: 'Primo in classifica', long: 'Solo a chi chiude al primo posto una stagione del Multiplayer', pass: false };
  if (COLLECTIONS.palazzo.items.includes(id) || Object.values(SETS).flat().includes(id)) return { short: 'Cassa Presidenziale', long: 'Solo nella Cassa Presidenziale', pass: false, shop: 'casse' };
  if (CHEST_ITEMS.includes(id)) return { short: 'Nelle casse', long: 'Nelle casse: premi del giorno, Politicando Pass e classifica di stagione', pass: false, shop: 'casse' };
  return { short: 'Traguardo', long: 'Un traguardo raggiunto', pass: false };
}
export const prizeCard = (prize, avatar, { size = 96, action = '' } = {}) => `<li class="hb-prize-card is-${esc(prize.rarity ?? 'comune')}"><span class="hb-prize-pic">${prizeArt(prize, avatar, size)}</span><b>${esc(prizeName(prize))}</b><small>${esc(prizeKind(prize))}</small>${prize.compensation ? `<small class="hb-instead">${esc(prizeText(prize))}</small>` : ''}${action}</li>`;
// what is inside before the opening: the certain part and, for a draw, every outcome with its real odds
export function promiseHtml(chest, avatar) {
  const { certain, odds } = chest.promise, joined = odds.length ? 'Sempre' : 'Sempre, tutti e tre';
  return `<div class="hb-promise"><h4>${joined}</h4><ul class="hb-prize-cards">${certain.map(prize => prizeCard(prize, avatar)).join('')}</ul>${odds.length ? `<h4>E uno di questi, estratto dal servizio</h4><ul class="hb-odds">${odds.map(row => `<li><b>${row.percent}%</b><span>${row.prize.kind === 'oggetto' ? (row.left.length ? `Un oggetto che non hai: ${row.left.map(id => esc(`${pieceKind(id)} «${pieceName(id)}»`)).join(', ')}` : `${esc(amountOf(COMPENSATION.argento))}, perché hai già tutti gli oggetti`) : `${esc(amountOf(row.prize))} · ${esc(resourceName(row.prize.type))}`}</span></li>`).join('')}</ul>` : ''}</div>`;
}
