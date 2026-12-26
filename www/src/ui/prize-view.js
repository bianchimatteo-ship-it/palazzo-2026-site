// One prize of a chest, said and drawn the same way in the deposit, in the Pass and in the opening (ui/chest-scene.js): name, kind, rarity, what it is for, its picture. A prize is { kind: 'buono' | 'oggetto', … } of data/chests.js.
import { BONUS, CHAMPION_ITEMS, COLLECTIONS, RARITY, RETIRED_ITEMS, SETS, SILVER_ITEMS } from '../data/chests.js?v=20261226-1';
import { avatarItemOf, isFree, slotOf } from '../data/cosmetics.js?v=20261226-1';
import { FREE, PREMIUM } from '../data/pass-season.js?v=20261226-1';
import { avatarFullSvg } from './stage-art.js?v=20261226-1';
import { itemArt } from './profile-items.js?v=20261226-1';
import { WHERE, dress, pieceKind, pieceName } from './item-where.js?v=20261226-1';
import { amountOf, esc, glyph, resourceArt, resourceName } from './hub-kit.js?v=20261226-1';

export const CROP = { accessory: '-46 -210 92 84', wrist: '-78 -140 72 56', headwear: '-42 -314 84 84', trousers: '-62 -128 124 132', shoes: '-62 -30 124 38' };
export const coin = option => `<span class="hb-coin is-${option.type}">${resourceArt(option.type, 56)}<b>${esc(amountOf(option))}</b></span>`;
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
export const prizeArt = (prize, avatar, size = 150) => (prize.kind === 'buono' ? `<span class="hb-coin is-${prize.type} is-mark">${resourceArt(prize.type, 72)}</span>` : itemPicture(prize.id, avatar, size));
// where an object comes from, for who does not own it: { short (for a card), long (for a sentence) }
export function originOf(id) {
  if (isFree(id)) return { short: 'Gratis', long: 'Gratuito per tutti', pass: false };
  for (const [name, list] of [['gratuito', FREE], ['Premium', PREMIUM]]) { const row = list.find(item => item.items?.includes(id) || item.holds?.includes(id)); if (row) return { short: `Pass, livello ${row.level}`, long: `Livello ${row.level}, percorso ${name} del Politicando Pass`, pass: true, track: name === 'gratuito' ? 'free' : 'premium', level: row.level }; }
  if (CHAMPION_ITEMS.includes(id)) return { short: 'Primo in classifica', long: 'Solo a chi chiude al primo posto una stagione del Multiplayer', pass: false };
  if (RETIRED_ITEMS.includes(id)) return { short: 'Non più disponibile', long: 'Nelle prime Casse Presidenziali: oggi non si ottiene più', pass: false };
  if (COLLECTIONS.palazzo.items.includes(id) || Object.values(SETS).flat().includes(id)) return { short: 'Cassa Presidenziale', long: 'Sempre nella Cassa Presidenziale', pass: false, shop: 'casse' };
  if (BONUS.presidenziale.flat().includes(id)) return { short: 'Bonus Presidenziale', long: 'Premio bonus della Cassa Presidenziale', pass: false, shop: 'casse' };
  if (BONUS.tricolore.flat().includes(id)) return { short: 'Bonus Tricolore', long: 'Premio bonus della Cassa Tricolore: classifica di stagione e Negozio', pass: false, shop: 'casse' };
  if (SILVER_ITEMS.includes(id)) return { short: 'Cassa Argento', long: 'Nella Cassa Argento: premi del giorno, Politicando Pass, classifica di stagione e Negozio', pass: false, shop: 'casse' };
  return { short: 'Traguardo', long: 'Un traguardo raggiunto', pass: false };
}
export const prizeCard = (prize, avatar, { size = 96, action = '' } = {}) => `<li class="hb-prize-card is-${esc(prize.rarity ?? 'comune')}"><span class="hb-prize-pic">${prizeArt(prize, avatar, size)}</span><b${prize.kind === 'buono' ? ' class="is-amount"' : ''}>${esc(prizeName(prize))}</b><small>${esc(prizeKind(prize))}</small>${prize.compensation ? `<small class="hb-instead">${esc(prizeText(prize))}</small>` : ''}${action}</li>`;
// ---------- what is inside before the opening ----------
// (`percent` and `outcomeHtml` are of the panel before a payment: ui/wheel-odds.js)
export const percent = value => `${String(value).replace('.', ',')}%`;
// one outcome of a draw, in words (each part on its own, so that every language finds it); `left`: the objects among which its share is divided equally
const named = id => `<span>${esc(pieceKind(id))}</span> «<span>${esc(pieceName(id))}</span>»`;
export function outcomeHtml(row) {
  if (!row.prize) return '<span>Nessun premio in più</span>';
  if (row.left) return row.left.length === 1 ? named(row.left[0]) : '<span>Un oggetto Argento che non hai</span>';
  if (row.prize.compensation) return `<span>${esc(amountOf(row.prize))}</span>, <span>perché hai già tutti gli oggetti</span>`;
  return row.prize.kind === 'oggetto' ? named(row.prize.id) : `<span>${esc(amountOf(row.prize))}</span> <span>${esc(resourceName(row.prize.type))}</span>`;
}
const COUNT = Object.freeze({ 1: 'Sempre', 3: 'Sempre, tutti e tre', 4: 'Sempre, tutti e quattro', 8: 'Sempre, tutti e otto' });
// WHAT CAN COME OUT, by kind and always in the same order: no number, no bar, nothing that says what is more likely. The odds are told before a payment, next to its button (ui/wheel-odds.js), and nowhere else.
const KIND_ORDER = Object.freeze(['funds', 'treasury', 'capital', 'prep']);
export function kindsHtml(draw) {
  const prizes = draw.odds.map(row => row.prize).filter(Boolean), spent = prizes.every(prize => prize.compensation), types = KIND_ORDER.filter(type => prizes.some(prize => prize.kind === 'buono' && prize.type === type));
  const rows = [...types.map(type => `<li>${resourceArt(type, 30)}<span>${esc(resourceName(type))}</span></li>`), ...(prizes.some(prize => prize.kind === 'oggetto') ? [`<li>${glyph('trophy', 22)}<span>Oggetti della collezione</span></li>`] : [])];
  return `<section class="pz-kinds"><h4>${esc(draw.title)}</h4><p>${draw.odds.some(row => !row.prize) ? 'Non esce in ogni cassa. Tra i premi possibili:' : rows.length > 1 ? 'Tra i premi possibili:' : 'Sempre:'}</p><ul>${rows.join('')}</ul>${spent ? '<p class="pz-note">Hai già tutti gli oggetti: al loro posto ricevi un buono.</p>' : ''}</section>`;
}
// the certain part and, for each prize left to chance, the kinds of prize it can be
export function promiseHtml(chest, avatar) {
  const { certain, draws = [] } = chest.promise;
  return `<div class="hb-promise"><h4>${COUNT[certain.length] ?? 'Sempre'}</h4><ul class="hb-prize-cards">${certain.map(prize => prizeCard(prize, avatar)).join('')}</ul>${draws.map(kindsHtml).join('')}</div>`;
}
// what a chest holds, in one line: on the deposit, on the shop's first page
const NATURE = Object.freeze({ argento: '3 premi: uno certo, due a sorte', tricolore: '3 premi certi e un bonus possibile', presidenziale: '8 premi certi e un bonus possibile' });
export const natureOf = (kind, edition = '') => ['onori', 'picchetto'].includes(edition) ? 'Tre oggetti importanti, garantiti' : NATURE[kind];
