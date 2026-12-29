// «Avatar» in the shop, the fitting room: the player's own figure stays in view while the catalogue scrolls beside it (above it on a phone), a tap puts a piece on at once and changes nothing else on the page, and two looks can stand side by
// side. Every category lists first what is already the player's, then what is not, each with where it comes from and its sheet. The objects of the profile are tried on the very surface where the game shows them (ui/item-scene.js).
// Trying never gives anything: what is owned is the answer of the server (GET /api/account/profile, the entitlements).
import { PREMIUM_FIELDS, PREMIUM_LABELS, PREMIUM_OPTIONS, PREMIUM_PACKS, PREMIUM_PACK_TITLES, accessoryShows, isFreeItem, isPassItem, paidItems } from '../core/avatar.js?v=20261228-2';
import { PROFILE_ITEMS, SLOTS, avatarItemId, isFree } from '../data/cosmetics.js?v=20261228-2';
import { avatarSvg } from './avatar-svg.js?v=20261228-2';
import { avatarFullSvg } from './stage-art.js?v=20261228-2';
import { niche } from './profile-art.js?v=20261228-2';
import { itemArt } from './profile-items.js?v=20261228-2';
import { WORN, isWide, itemScene, movesItem } from './item-scene.js?v=20261228-2';
import { previewMarkup } from './preview-player.js?v=20261228-2';
import { originOf } from './prize-view.js?v=20261228-2';
import { RETIRED_ITEMS } from '../data/chests.js?v=20261228-2';
import { glyph } from './visuals.js?v=20261228-2';
import { esc } from './charts.js?v=20261228-2';
import { BUNDLE, BUNDLE_LOOK, CHECK, FITS, LOCK, PACK, PERMANENT, SAMPLE, SHOWCASE, bundleWhy, buyButton, facts, packOwned, priceBlock, priceOf, type, whyLine } from './shop-kit.js?v=20261228-2';

const SHORT = Object.freeze({ outfit: 'Abiti', trousers: 'Pantaloni', shoes: 'Scarpe', accessory: 'Accessori', wrist: 'Da polso', earring: 'Orecchini', piercing: 'Piercing', headwear: 'Copricapi', cornice: 'Cornici', sfondo: 'Sfondi', ambiente: 'Ambienti', distintivo: 'Distintivi', titolo: 'Titoli', ingresso: 'Ingressi', vittoria: 'Vittorie' });
const SLOT_ORDER = Object.freeze(['cornice', 'sfondo', 'ambiente', 'distintivo', 'titolo', 'ingresso', 'vittoria']);
export const isWear = cat => PREMIUM_FIELDS.includes(cat);
const PLAY = '<svg viewBox="0 0 16 16" width="10" height="10" aria-hidden="true"><path d="M4.500 2.800V13.200L13 8Z" fill="currentColor"/></svg>';
// the part of the figure a small piece changes: its picture in the catalogue and the lens beside the figure
const FULL_CROP = Object.freeze({ trousers: '-62 -124 124 134', shoes: '-62 -28 124 36', wrist: '-78 -140 72 56' }), LENS = Object.freeze({ shoes: '-46 -30 92 38', accessory: '-46 -210 92 84', wrist: '-78 -140 72 56', earring: '-42 -300 84 72', piercing: '-42 -300 84 72', headwear: '-46 -318 92 84' });
const BUST_CROP = Object.freeze({ accessory: '24 78 72 46', outfit: '12 34 96 90', earring: '22 36 76 50', piercing: '26 30 68 56', headwear: '22 0 76 52' });
const thumb = (look, field, id) => (FULL_CROP[field] ? avatarFullSvg({ ...look, [field]: id }, { size: 92, label: '', preview: true, crop: FULL_CROP[field] }) : avatarSvg({ ...look, [field]: id }, { size: 92, label: '', focus: true, preview: true, crop: BUST_CROP[field] ?? null }));

export const catsOf = detail => (PACK[detail] ? PREMIUM_PACKS[detail] : detail === 'bundle' ? PREMIUM_FIELDS : [...PREMIUM_FIELDS, ...SLOT_ORDER]);
export const catOf = view => (catsOf(view.detail).includes(view.cat) ? view.cat : catsOf(view.detail)[0]);
const mineOf = view => new Set((view.profile?.items ?? []).map(item => item.id));
// every piece of a category with its state: free, mine (bought, won or earned), pack (in a pack of the shop), locked (Pass, chests, achievements)
export function piecesOf(cat, snap, view) {
  const mine = mineOf(view);
  // a retired piece (data/chests.js) cannot be had any more: it is shown only to who has it
  if (isWear(cat)) return PREMIUM_OPTIONS[cat].filter(({ id }) => !RETIRED_ITEMS.includes(avatarItemId(cat, id)) || mine.has(avatarItemId(cat, id))).map(({ id, label }) => { const key = avatarItemId(cat, id), pass = isPassItem(cat, id), pack = Object.keys(PREMIUM_PACKS).find(name => PREMIUM_PACKS[name].includes(cat)), state = isFreeItem(cat, id) ? 'free' : pass ? (mine.has(key) ? 'mine' : 'locked') : packOwned(snap, pack) ? 'mine' : 'pack'; return { id, key, name: label, state, moves: false, from: state === 'pack' ? 'Nel pacchetto' : state === 'locked' ? originOf(key).short : '', long: state === 'pack' ? `Con il pacchetto ${PREMIUM_PACK_TITLES[pack]}` : state === 'locked' ? originOf(key).long : '', sheet: pass ? `oggetto:-:${key}` : `${pack}:${cat}:${id}` }; });
  return PROFILE_ITEMS.filter(item => item.slot === cat && (!item.retired || mine.has(item.id))).map(item => { const state = isFree(item.id) ? 'free' : mine.has(item.id) ? 'mine' : 'locked', origin = originOf(item.id); return { id: item.id, key: item.id, name: item.name, state, moves: movesItem(item.id), from: state === 'locked' ? origin.short : '', long: state === 'locked' ? origin.long : '', sheet: `oggetto:-:${item.id}` }; });
}
const has = piece => piece.state === 'free' || piece.state === 'mine';
export const lookOf = view => ({ ...SAMPLE, ...(view.avatar ?? {}), ...(view.detail === 'bundle' ? BUNDLE_LOOK : SHOWCASE[view.detail] ?? {}), ...(view.looks?.[view.detail ?? 'tutto'] ?? {}) });
const chosenId = (cat, view) => (isWear(cat) ? lookOf(view)[cat] ?? 'nessuno' : view.objects?.[cat] ?? view.profile?.equipped?.[cat] ?? WORN[cat] ?? null);
const TAG = Object.freeze({ free: ['is-free', '', 'Gratis'], mine: ['is-owned', CHECK, 'Tuo'], pack: ['is-locked', LOCK, 'Nel pacchetto'], locked: ['is-locked', LOCK, ''] });
const tag = piece => { const [name, icon, text] = TAG[piece.state]; return `<span class="shop-tag ${name}">${icon}<span>${esc(piece.state === 'locked' ? piece.from : text)}</span></span>`; };

// ---------- the figure, always in view ----------
const figure = (look, cat, label) => `<div class="sf-figure" role="img" aria-label="${esc(label)}">${avatarFullSvg(look, { size: 340, label: '', preview: true })}${LENS[cat] ? `<span class="sf-lens" aria-hidden="true">${avatarFullSvg(look, { size: 120, label: '', preview: true, crop: LENS[cat] })}</span>` : ''}</div>`;
const nude = (view, fields) => ({ ...SAMPLE, ...(view.avatar ?? {}), ...Object.fromEntries(fields.map(field => [field, 'nessuno'])) });
const labelOf = (cat, id) => PREMIUM_OPTIONS[cat]?.find(item => item.id === id)?.label ?? '';
export const personOf = view => ({ name: view.profile?.name ?? 'Il tuo nome', bio: '', level: view.profile?.level ?? null, avatar: { ...SAMPLE, ...(view.avatar ?? {}) }, equipped: { ...WORN, ...(view.profile?.equipped ?? {}) } });
export function fittingHtml(snap, view) {
  const cat = catOf(view), pieces = piecesOf(cat, snap, view), id = chosenId(cat, view), piece = pieces.find(item => item.id === id) ?? null, wear = isWear(cat), look = lookOf(view), mode = wear ? view.mode ?? 'dopo' : 'dopo';
  let body;
  if (wear) {
    const plain = view.pin?.look ?? nude(view, catsOf(view.detail).filter(isWear)), left = view.pin?.label ?? 'Senza';
    body = mode === 'affianca' ? `<div class="sf-stage is-two">${niche({ wide: true })}<figure>${figure(plain, cat, left)}<figcaption>${esc(left)}</figcaption></figure><figure>${figure(look, cat, piece?.name ?? '')}<figcaption>${esc(piece?.name ?? '')}</figcaption></figure></div>`
      : `<div class="sf-stage">${niche({ wide: true })}${figure(mode === 'prima' ? plain : look, cat, mode === 'prima' ? left : `Il tuo avatar con: ${piece?.name ?? ''}`)}</div>`;
  } else body = !piece ? `<div class="sf-stage is-empty"><p>Tocca un oggetto per vederlo qui.</p></div>` : piece.moves ? `<div class="sf-object hb-scope">${previewMarkup('', { wide: isWide(id) })}</div>` : `<div class="sf-object hb-scope"><div class="pv is-fixed"><div class="pv-stage">${itemScene(id, personOf(view), { compact: true })}</div></div></div>`;
  const modes = wear ? `<div class="shop-compare is-three" role="group" aria-label="Confronto">${[['prima', 'Prima'], ['dopo', 'Dopo'], ['affianca', 'Affianca']].map(([value, label]) => `<button type="button" data-shop-mode="${value}" aria-pressed="${mode === value}">${label}</button>`).join('')}</div>` : '';
  const hidden = cat === 'accessory' && piece && !accessoryShows(look.outfit, id) ? '<p class="sf-note">Con questo abito non si vede: provalo con un altro.</p>' : '';
  const say = !piece ? '' : piece.state === 'free' ? 'Gratuito per tutti' : piece.state === 'mine' ? (wear ? 'È già tuo: lo indossi dall’editor dell’avatar.' : 'È già tuo: lo scegli dal profilo.') : piece.long;
  const worn = wear && mode !== 'prima' ? catsOf(view.detail).filter(isWear).map(field => [field, look[field]]).filter(([, value]) => value && value !== 'nessuno') : [];
  return `${body}<div class="sf-side">${piece ? `<div class="sf-now" aria-live="polite"><small>${esc(PREMIUM_LABELS[cat] ?? SLOTS[cat])}</small><b>${esc(piece.name)}</b>${tag(piece)}<p>${esc(say)}</p></div>` : ''}${hidden}${modes}
    <div class="sf-do">${wear && piece ? `<button type="button" class="shop-link" data-shop-pin>${view.pin?.label === piece.name ? 'Tenuto da parte' : 'Tieni per il confronto'}</button>` : ''}${piece && id !== 'nessuno' ? `<button type="button" class="shop-buy ghost" data-shop-sheet="${esc(piece.sheet)}">${has(piece) ? 'Vedi la scheda' : 'Come si ottiene'}</button>` : ''}</div>
    ${worn.length > 1 ? `<p class="shop-wearing"><b>Nell’immagine</b> ${worn.map(([field, value]) => `<span>${esc(labelOf(field, value))}</span>`).join('')}</p>` : ''}</div>`;
}

// ---------- the catalogue: what is the player's first, then the rest ----------
export function catalogueHtml(snap, view) {
  const cat = catOf(view), pieces = piecesOf(cat, snap, view).filter(piece => !PACK[view.detail] || piece.state !== 'locked'), id = chosenId(cat, view), base = lookOf(view), wear = isWear(cat);
  const card = piece => { const on = piece.id === id; return `<button type="button" class="shop-thumb is-${piece.state}${wear ? '' : ` is-object is-${cat}`}${on ? ' is-on' : ''}" data-shop-look="${cat}:${esc(piece.id)}" aria-pressed="${on}"><span class="shop-thumb-art">${wear ? thumb(base, cat, piece.id) : itemArt(piece.id, { avatar: base, size: 92 })}${piece.moves ? `<i class="sf-moves">${PLAY}</i>` : ''}</span><span class="shop-thumb-name">${esc(piece.name)}</span>${tag(piece)}</button>`; };
  const group = (title, list) => (list.length ? `<section class="sf-group"><h4>${title} <span>${list.length}</span></h4><div class="shop-thumbs" role="group" aria-label="${title}">${list.map(card).join('')}</div></section>` : '');
  const mine = pieces.filter(has), rest = pieces.filter(piece => !has(piece)); return `${group('Già tuoi', mine)}${group('Da ottenere', rest)}`;
}
const chips = view => { const now = catOf(view), row = (title, cats) => (cats.length ? `<div class="sf-chips-row" role="group" aria-label="${title}">${cats.map(cat => `<button type="button" class="sf-chip${cat === now ? ' is-on' : ''}" aria-pressed="${cat === now}" data-shop-cat="${cat}">${SHORT[cat]}</button>`).join('')}</div>` : ''), cats = catsOf(view.detail); return `<div class="sf-chips">${row('Sulla figura', cats.filter(isWear))}${row('Nel profilo', cats.filter(cat => !isWear(cat)))}</div>`; };
const room = (snap, view, head, foot = '') => `<div class="sf-room"><aside class="shop-fitting" data-shop-fit aria-label="Anteprima">${fittingHtml(snap, view)}</aside><div class="sf-main">${head}<div class="sf-bar" data-shop-chips>${chips(view)}</div><div class="sf-list" data-shop-list>${catalogueHtml(snap, view)}</div>${foot}</div></div>`;
export const chipsHtml = chips;

// ---------- the products: three offers above the catalogue, and the page of each ----------
const count = fields => fields.reduce((sum, field) => sum + paidItems(field).length, 0);
export function personalizationSection(snap, service, view) {
  const offer = (key, id, title, text, why) => `<article class="sf-offer${key === 'bundle' ? ' is-first' : ''}" data-shop-product="${id}"${key === 'bundle' ? ' data-shop-bundle' : ''}><div><h3>${esc(title)}</h3><p>${esc(text)}</p></div>${priceBlock(priceOf(snap, id), 'una tantum')}<div class="shop-cta">${buyButton(id, why)}<button type="button" class="shop-buy ghost" data-shop-detail="${key}">Vedi i pezzi</button></div>${key === 'bundle' || why !== bundleWhy(snap, service) ? whyLine(why) : ''}</article>`;
  const head = `<header class="shop-lede is-avatar"><div><h3 id="shop-looks-h">Il tuo avatar</h3><p>Prova tutto prima di scegliere: la figura cambia subito e resta sempre in vista.</p></div></header>
    <div class="shop-looks">${offer('bundle', BUNDLE, 'Pacchetto Avatar', `Guardaroba e Accessori insieme: ${count(PREMIUM_FIELDS)} pezzi.`, bundleWhy(snap, service))}${offer('wardrobe_presidential', PACK.wardrobe_presidential.id, PACK.wardrobe_presidential.title, `${paidItems('outfit').length} giacche e abiti, ${paidItems('trousers').length} pantaloni, ${paidItems('shoes').length} scarpe.`, service.reason(PACK.wardrobe_presidential.id))}${offer('accessories', PACK.accessories.id, PACK.accessories.title, `${count(PREMIUM_PACKS.accessories)} pezzi tra spille, orologi, gioielli e copricapi.`, service.reason(PACK.accessories.id))}</div>`;
  return `<section class="shop-section" aria-labelledby="shop-looks-h">${room(snap, view, head, '<p class="shop-fine">Con «Ripristina acquisti» ritrovi tutto. I prezzi sono quelli indicati dallo store.</p>')}</section>`;
}
const back = `<button type="button" class="shop-back" data-shop-detail="">${glyph('steady', 18)}<span>Torna a tutto il catalogo</span></button>`;
const piecesList = pack => PREMIUM_PACKS[pack].map(field => `<div><dt>${esc(PREMIUM_LABELS[field])} <b>${paidItems(field).length}</b></dt><dd>${paidItems(field).map(item => esc(item.label)).join(', ')}</dd></div>`).join('');
const contents = packs => packs.map(pack => `<details class="shop-contents"><summary>${esc(PREMIUM_PACK_TITLES[pack])}: tutti i pezzi</summary><p>Ogni capo è un pezzo singolo: lo combini come vuoi con gli altri.</p><dl>${piecesList(pack)}</dl></details>`).join('');
export function detailSection(snap, service, view) {
  const both = view.detail === 'bundle', spec = PACK[view.detail], id = both ? BUNDLE : spec.id, why = both ? bundleWhy(snap, service) : service.reason(id), title = both ? 'Pacchetto Avatar' : spec.title;
  const buy = both ? Object.values(PREMIUM_PACKS).flat().map(field => `${PREMIUM_LABELS[field]}: ${paidItems(field).length} pezzi premium`) : spec.buy();
  const more = both ? [['Che cosa non comprende', ['I completi e gli accessori del Politicando Pass e delle casse']], ['Compatibilità', FITS], ['Durata', PERMANENT]] : [['Che cosa non comprende', spec.not], ['Come funziona', spec.how], ['Compatibilità', FITS], ['Durata', PERMANENT]];
  const rights = both ? `<ul class="shop-bundle-rights">${Object.keys(PACK).map(pack => `<li><span class="shop-tag is-${packOwned(snap, pack) ? 'owned' : 'locked'}">${packOwned(snap, pack) ? `${CHECK}<span>Posseduto</span>` : `${LOCK}<span>Incluso</span>`}</span> <span>${esc(PACK[pack].title)}</span></li>`).join('')}</ul>` : '';
  const head = `<div class="shop-detail-text" data-shop-product="${id}">${type('once')}<h3 id="shop-detail-h">${esc(title)}</h3><p>${esc(both ? 'Guardaroba Presidenziale e Accessori Politici in un unico acquisto: tutti i pezzi premium dei due pacchetti per l’avatar del tuo politico.' : spec.text)}</p>${rights}${priceBlock(priceOf(snap, id), 'una tantum')}<div class="shop-cta">${buyButton(id, why)}</div>${whyLine(why)}${facts([['Che cosa compri', buy]])}<details class="shop-contents is-more"><summary>Come funziona, compatibilità e durata</summary>${facts(more)}</details>${contents(both ? Object.keys(PACK) : [view.detail])}</div>`;
  return `<section class="shop-section shop-detail" aria-labelledby="shop-detail-h">${back}${room(snap, view, head)}</section>`;
}
