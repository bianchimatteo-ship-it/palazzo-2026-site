// One prize of a chest, said and drawn the same way in the deposit, in the Pass and in the opening (ui/chest-scene.js): name, kind, rarity, what it is for, its picture. A prize is { kind: 'buono' | 'oggetto', … } of data/chests.js.
import { BONUS, CHAMPION_ITEMS, COLLECTIONS, RARITY, RETIRED_ITEMS, SETS, SILVER_ITEMS } from '../data/chests.js?v=20261226-2';
import { avatarItemOf, isFree, slotOf } from '../data/cosmetics.js?v=20261226-2';
import { FREE, PREMIUM } from '../data/pass-season.js?v=20261226-2';
import { avatarFullSvg } from './stage-art.js?v=20261226-2';
import { itemArt } from './profile-items.js?v=20261226-2';
import { WHERE, dress, pieceKind, pieceName } from './item-where.js?v=20261226-2';
import { amountOf, esc, glyph, resourceArt, resourceName } from './hub-kit.js?v=20261226-2';

export const CROP = { accessory: '-46 -210 92 84', wrist: '-78 -140 72 56', headwear: '-42 -314 84 84', trousers: '-62 -128 124 132', shoes: '-62 -30 124 38' };
export const coin = option => `<span class="hb-coin is-${option.type}">${resourceArt(option.type, 56)}<b>${esc(amountOf(option))}</b></span>`;
export const prizeName = prize => (prize.kind === 'buono' ? amountOf(prize) : pieceName(prize.id));
export const prizeKind = prize => (prize.kind === 'buono' ? `Buono: ${resourceName(prize.type)}` : !SETS[prize.set ?? prize.id] ? pieceKind(prize.id) : prize.with?.length !== 1 ? (prize.with ? 'Completo: giacca, pantaloni e scarpe' : pieceKind(prize.id)) : `${pieceKind(prize.id)} e ${pieceKind(prize.with[0]).toLowerCase()}`);   // of an outfit only the parts that were missing
export const prizeRarity = prize => RARITY[prize.rarity] ?? RARITY.comune;
export function prizeText(prize) {
  if (prize.instead) return `«${pieceName(prize.instead)}» è già tuo: al suo posto c’è questa risorsa.`;
  if (prize.compensation) return 'Hai completato la collezione: al posto degli oggetti c’è questa risorsa.';
  if (prize.set && (prize.with?.length ?? 0) < 2) return 'Ti mancava solo questo per avere il completo intero.';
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
  if (BONUS.presidenziale.flat().includes(id)) return { short: 'Cassa Presidenziale', long: 'Nella Cassa Presidenziale: ogni cassa contiene un oggetto «Colle» finché te ne manca uno', pass: false, shop: 'casse' };
  if (BONUS.tricolore.flat().includes(id)) return { short: 'Cassa Tricolore', long: 'Nella Cassa Tricolore: ogni cassa contiene un oggetto «Bandiera» finché te ne manca uno', pass: false, shop: 'casse' };
  if (SILVER_ITEMS.includes(id)) return { short: 'Cassa Argento', long: 'Nella Cassa Argento: premi del giorno, Politicando Pass, classifica di stagione e Negozio', pass: false, shop: 'casse' };
  return { short: 'Traguardo', long: 'Un traguardo raggiunto', pass: false };
}
export const prizeCard = (prize, avatar, { size = 96, action = '' } = {}) => `<li class="hb-prize-card is-${esc(prize.rarity ?? 'comune')}"><span class="hb-prize-pic">${prizeArt(prize, avatar, size)}</span><b${prize.kind === 'buono' ? ' class="is-amount"' : ''}>${esc(prizeName(prize))}</b><small>${esc(prizeKind(prize))}</small>${prize.compensation ? `<small class="hb-instead">${esc(prizeText(prize))}</small>` : ''}${action}</li>`;
// ---------- what is inside before the opening ----------
// WHAT CAN COME OUT, by kind and always in the same order: no number, no bar, nothing that says what is more likely (the draw is of the Worker alone, worker-chest-odds.js).
const KIND_ORDER = Object.freeze(['funds', 'treasury', 'capital', 'prep']);
export function kindsHtml(draw) {
  const objects = draw.left.length ? `<ul class="pz-left">${draw.left.map(id => `<li><span>${esc(pieceKind(id))}</span> <b>${esc(pieceName(id))}</b></li>`).join('')}</ul>` : '', types = KIND_ORDER.filter(type => draw.kinds.includes(type));
  const rows = [...types.map(type => `<li>${resourceArt(type, 30)}<span>${esc(resourceName(type))}</span></li>`), ...(types.length && draw.kinds.includes('oggetto') ? [`<li>${glyph('trophy', 22)}<span>Un secondo oggetto Argento</span></li>`] : [])];
  return `<section class="pz-kinds"><h4>${esc(draw.title)}</h4><p>${types.length ? 'Uno solo di questi:' : draw.left.length === 1 ? 'Sempre:' : 'Sempre, uno di questi:'}</p>${types.length ? `<ul>${rows.join('')}</ul>` : objects}</section>`;
}
// How the collection of this account stands, said BEFORE the opening: what is owned never comes out again, what is missing comes out until nothing is missing, then only resources.
export function collectionsHtml(promise) {
  const lines = promise.collections.map(({ name, total, missing }) => (missing.length
    ? `<li><b>${esc(`Collezione «${name}»: ne hai ${total - missing.length} su ${total}`)}</b><span>${missing.length === 1 ? 'Te ne manca uno: è in questa cassa.' : total - missing.length ? 'Gli oggetti che hai già non escono più: ne ricevi uno che ti manca.' : 'Ogni oggetto esce una volta sola.'}</span></li>`
    : `<li class="is-full"><b>${esc(`Collezione «${name}» completa`)}</b><span>Da qui in poi niente oggetti: al loro posto ricevi risorse per la carriera.</span></li>`));
  return `<ul class="pz-collections">${lines.join('')}</ul>`;
}
const COUNT = Object.freeze({ 1: 'Sempre', 2: 'Sempre, tutti e due', 3: 'Sempre, tutti e tre', 4: 'Sempre, tutti e quattro', 8: 'Sempre, tutti e otto', 9: 'Sempre, tutti e nove' });
// the certain part and, for each prize left to chance, the kinds of prize it can be
export function promiseHtml(chest, avatar) {
  const { certain, draws = [] } = chest.promise;
  return `<div class="hb-promise">${collectionsHtml(chest.promise)}<h4>${COUNT[certain.length] ?? 'Sempre'}</h4><ul class="hb-prize-cards">${certain.map(prize => prizeCard(prize, avatar)).join('')}</ul>${draws.map(kindsHtml).join('')}</div>`;
}
// what a chest holds, in one line: on the deposit, on the shop's first page
const NATURE = Object.freeze({ argento: '3 premi', tricolore: '3 risorse e un oggetto che ti manca', presidenziale: '4 oggetti, 4 risorse e un oggetto che ti manca' });
export const natureOf = (kind, edition = '') => ['onori', 'picchetto'].includes(edition) ? 'Tre oggetti importanti, garantiti' : NATURE[kind];
