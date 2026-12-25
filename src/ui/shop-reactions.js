// The page of the shop with the fifteen reactions: a stage where the chosen one plays, the five collections to try (trying never gives anything), and the eight that are already free or in the Pass.
import { REACTIONS, REACTION_COLLECTIONS, reactionAllowed } from '../data/reactions.js?v=20261225-4';
import { reactionSvg } from './prize-art.js?v=20261225-4';
import { playedSvg } from './reaction-play.js?v=20261225-4';
import { loadItemStyle } from './profile-items.js?v=20261225-4';
import { FITS, PERMANENT, REACTIONS_PACK, buyButton, facts, priceBlock, priceOf, type, whyLine } from './shop-kit.js?v=20261225-4';
import { esc } from './charts.js?v=20261225-4';

const PACK_LIST = REACTIONS.filter(item => item.pack);
export const reactionStage = id => { const item = REACTIONS.find(entry => entry.id === id) ?? PACK_LIST[0]; return `<div class="sr-picture">${playedSvg(`shop|${item.id}`, item.id, 230, { label: esc(item.name), asked: true })}</div><p><b>${esc(item.name)}</b><small>${esc(item.pack ? REACTION_COLLECTIONS[item.collection] : item.item ? 'Politicando Pass' : 'Gratis')}</small></p><button type="button" class="shop-buy ghost" data-shop-reaction="${item.id}">Riproduci</button>`; };
export function reactionsSection(snap, service, view = {}) {
  loadItemStyle();
  const why = service.reason(REACTIONS_PACK), now = view.reaction ?? PACK_LIST[0].id, items = new Set((view.profile?.items ?? []).map(item => item.id)), rights = { has: key => Boolean(snap.entitlements?.[key]?.active) };
  const card = item => `<button type="button" class="sr-card${item.id === now ? ' is-on' : ''}" data-shop-reaction="${item.id}" aria-pressed="${item.id === now}">${reactionSvg(item.id, 84)}<span>${esc(item.name)}</span></button>`;
  const group = (id, title) => `<section class="sr-group"><h4>${esc(title)}</h4><div>${PACK_LIST.filter(item => item.collection === id).map(card).join('')}</div></section>`;
  const others = REACTIONS.filter(item => !item.pack).map(item => `<button type="button" class="sr-card is-small${item.id === now ? ' is-on' : ''}" data-shop-reaction="${item.id}" aria-pressed="${item.id === now}">${reactionSvg(item.id, 48)}<span>${esc(item.name)}</span><small>${!item.item ? 'Gratis' : reactionAllowed(item, items, rights) ? 'Tua' : item.track === 'premium' ? 'Pass Premium' : 'Pass gratuito'}</small></button>`).join('');
  return `<section class="shop-section" aria-labelledby="shop-react-h"><div class="sr-top" data-shop-product="${REACTIONS_PACK}"><div class="sr-stage" data-shop-reaction-stage aria-live="polite">${reactionStage(now)}</div>
      <div class="sr-text">${type('once')}<h3 id="shop-react-h">Pacchetto Reazioni</h3><p>Quindici personaggi di Politicando, ognuno con il suo gesto: li mandi agli amici in chat e all’avversario durante le partite.</p>${priceBlock(priceOf(snap, REACTIONS_PACK), 'una tantum')}<div class="shop-cta">${buyButton(REACTIONS_PACK, why)}</div>${whyLine(why)}<p class="shop-fine">Tocca una reazione per provarla. Non dà alcun vantaggio nelle partite.</p></div></div>
    <div class="sr-groups">${Object.entries(REACTION_COLLECTIONS).map(([id, title]) => group(id, title)).join('')}</div>
    <section class="sr-group is-others"><h4>Le reazioni che non si comprano</h4><p class="shop-fine">Quattro sono di tutti, quattro si ottengono con il Politicando Pass e restano tue.</p><div>${others}</div></section>
    ${facts([['Dove si usano', ['Nella chat con gli amici', 'Durante le partite Multiplayer, dal pannello Reazioni', 'Le ritrovi nel profilo, alla voce Reazioni']], ['Compatibilità', [FITS[1]]], ['Durata', PERMANENT]])}</section>`;
}
