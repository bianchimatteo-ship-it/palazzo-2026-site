// What the sheet of an object says for the player who is looking at it: owned or not, where it comes from, how long it lasts, what can be done now. Drawn from the profile and the Pass of the account (nothing is decided here).
import { isFree, slotOf } from '../data/cosmetics.js?v=20261224-13';
import { DEFAULT_AVATAR, PREMIUM_ENTITLEMENT, PREMIUM_PACK_TITLES, isFreeItem } from '../core/avatar.js?v=20261224-13';
import { rewardAt } from '../data/pass-season.js?v=20261224-13';
import { SETS } from '../data/chests.js?v=20261224-13';
import { originOf } from './prize-view.js?v=20261224-13';
import { partsList, partsOf, rewardArt } from './hub-pass.js?v=20261224-13';

const trackName = track => (track === 'free' ? 'percorso gratuito' : 'percorso Premium');

// `value`: the id of an object, or «pass|track|level»
export function itemFacts(value, snap) {
  const profile = snap.profile ?? {}, pass = snap.pass ?? null, owned = new Set((profile.items ?? []).map(item => item.id)), equipped = profile.equipped ?? {};
  const person = { name: profile.name, avatar: profile.avatar, bio: profile.bio, level: profile.level, equipped };
  const reward = value.startsWith('pass|') ? { track: value.split('|')[1], level: Number(value.split('|')[2]) } : null, row = reward ? rewardAt(reward.track, reward.level) : null;
  const items = row ? row.items ?? row.holds ?? [] : [value], one = items.length === 1 ? items[0] : null, origin = originOf(items[0]), slot = one ? slotOf(one) : null;
  const has = items.every(id => isFree(id) || owned.has(id)), worn = Boolean(slot && slot !== 'avatar' && slot !== 'reazione' && equipped[slot] === one), ready = Boolean(reward && pass?.claimable.some(item => item.track === reward.track && item.level === reward.level));
  const source = reward ? `Livello ${reward.level}, ${trackName(reward.track)} del Politicando Pass` : origin.long;
  const status = worn ? ['In uso', 'ok'] : has ? [items.every(isFree) ? 'Gratuito' : 'Posseduto', 'ok'] : ready ? ['Da riscattare', 'gold'] : ['Bloccato', ''];
  const actions = worn ? [] : has && one && slot === 'avatar' ? [{ id: 'avatar', label: 'Indossalo sull’avatar' }] : ready && !has ? [{ id: `claim:${reward.track}|${reward.level}`, label: 'Riscatta' }] : has && one && slot === 'reazione' ? [] : has && one && slot !== 'avatar' ? [{ id: `wear:${slot}|${one}`, label: 'Usa nel profilo' }] : has ? [{ id: 'profilo', label: 'Usalo nel profilo' }] : [...(!reward && origin.pass ? [{ id: 'pass', label: 'Vai al Pass' }] : origin.shop ? [{ id: `shop:${origin.shop}`, label: 'Vedi nel Negozio' }] : []), ...(one && !reward && !['avatar', 'reazione'].includes(slot) ? [{ id: `try:${slot}|${one}`, label: 'Provalo sul profilo', quiet: true }] : [])];
  const level = reward?.level ?? origin.level ?? null, track = reward?.track ?? origin.track ?? null, need = has ? null : level ? `Raggiungere il livello ${level}${track === 'premium' && !pass?.premium?.active ? ' con il Pass Premium' : ''}${pass && pass.level < level ? `: sei al livello ${pass.level}` : ''}` : origin.shop ? 'Aprire una cassa che lo contiene' : origin.short === 'Traguardo' ? 'Raggiungere il traguardo' : origin.long;
  // the price is said only for what it is: nothing here is sold alone, and no figure is written by the game
  const cost = has ? null : level ? (track === 'premium' ? 'Non si vende da solo: è compreso nel Pass Premium' : 'Gratuito') : origin.shop ? 'Non si vende da solo: è compreso nella cassa' : 'Non è in vendita';
  return { items, title: row?.name ?? '', extras: row && partsOf(row).length > 1 ? partsList(row, person.avatar ?? {}) : '', person, status, facts: [['Come si ottiene', source], ...(need ? [['Requisito', need], ['Prezzo', cost]] : []), ['Durata', 'Permanente: resta tuo anche a stagione finita']], actions };
}

const NOT_NOW = Object.freeze({ web: 'Dall’app per Android e iPhone', closed: 'Non ancora attivo', soon: 'Non ancora disponibile sullo store' });
const PRODUCT = Object.freeze({ wardrobe_presidential: 'politicando_wardrobe_presidential', accessories: 'politicando_accessories' });
// the same sheet for a piece of the shop: `piece` { pack, field, id }, or the look of a level of the Pass ({ pack: 'pass', field: track, id: level })
export function shopItemFacts({ pack, field, id }, service, avatar, profile = null) {
  const person = { avatar: avatar ?? { ...DEFAULT_AVATAR }, ...(profile ? { name: profile.name, level: profile.level, equipped: profile.equipped } : {}) }, owned = new Set((profile?.items ?? []).map(item => item.id));
  if (pack === 'pass') { const row = rewardAt(field, Number(id)); return { items: row.items ?? row.holds ?? [], title: row.name, kicker: 'POLITICANDO PASS', extras: partsList(row, person.avatar), art: row.items || row.holds ? '' : rewardArt(row, person.avatar, 200), person, status: ['Anteprima', ''], facts: [['Come si ottiene', `Livello ${id}, ${trackName(field)} del Politicando Pass`], ['Durata', row.items || row.holds ? 'Permanente: resta tuo anche a stagione finita' : 'Resta nel deposito anche a stagione finita']], actions: [{ id: 'pass', label: 'Apri il Pass' }] }; }
  // an object that is only looked at from the shop, with its animation before the choice
  if (pack === 'oggetto') { const origin = originOf(id), has = isFree(id) || owned.has(id); return { items: [id, ...(SETS[id] ?? [])], person, status: has ? [isFree(id) ? 'Gratuito' : 'Posseduto', 'ok'] : ['Anteprima', ''], facts: [['Come si ottiene', origin.long], ...(has ? [] : [['Requisito', origin.level ? `Raggiungere il livello ${origin.level}${origin.track === 'premium' ? ' con il Pass Premium' : ''}` : origin.shop ? 'Aprire una cassa che lo contiene' : origin.long], ['Prezzo', origin.track === 'premium' ? 'Non si vende da solo: è compreso nel Pass Premium' : origin.shop ? 'Non si vende da solo: è compreso nella cassa' : origin.pass ? 'Gratuito' : 'Non è in vendita']]), ['Durata', 'Permanente: resta tuo anche a stagione finita']], actions: has ? [{ id: 'profilo', label: 'Usalo nel profilo' }] : origin.pass ? [{ id: 'pass', label: 'Apri il Pass' }] : origin.shop ? [{ id: 'casse', label: 'Vedi la cassa' }] : [] }; }
  if (pack === 'cassa') { const origin = originOf(id); return { items: [id, ...(SETS[id] ?? [])], person, status: ['Anteprima', ''], facts: [['Come si ottiene', origin.long], ['Requisito', 'Aprire una cassa che lo contiene'], ['Prezzo', 'Non si vende da solo: è compreso nella cassa'], ['Durata', 'Permanente: resta tuo']], actions: [] }; }
  const snap = service.snapshot(), product = PRODUCT[pack], free = isFreeItem(field, id), have = Boolean(snap.entitlements?.[PREMIUM_ENTITLEMENT[field]]?.active), why = service.reason(product), price = snap.products?.[product]?.formattedPrice ?? null;
  return { items: [`avatar-${field}-${id}`], person, status: free ? ['Gratuito', 'ok'] : have ? ['Posseduto', 'ok'] : ['Nel pacchetto', 'gold'],
    facts: [['Come si ottiene', free ? 'Gratuito per tutti' : `Con il pacchetto ${PREMIUM_PACK_TITLES[pack]}`], ...(free ? [] : [['Tipo di acquisto', 'Una tantum'], ...(price ? [['Prezzo del pacchetto', price]] : []), ...(have || NOT_NOW[why] == null ? [] : [['Acquisto', NOT_NOW[why]]])]), ['Durata', 'Permanente']],
    actions: free || have ? [] : why === 'available' ? [{ id: `buy:${product}`, label: 'Acquista il pacchetto' }] : why === 'login' ? [{ id: 'login', label: 'Accedi per acquistare' }] : [] };
}
