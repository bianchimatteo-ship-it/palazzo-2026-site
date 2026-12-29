// The Politicando Pass in the shop: the main offer of the first page and its own category. Level, claims and Premium are the answer of the Worker (GET /api/account/pass); without an account the season is shown as it is, with no invented
// progress. Every picture is the reward itself (ui/hub-pass.js). No price is written: none is approved, so there is no button that promises a purchase.
import { FREE, LEVELS, PREMIUM, chestLevels, rewardAt } from '../data/pass-season.js?v=20261228-2';
import { ITEM_BY_ID } from '../data/cosmetics.js?v=20261228-2';
import { itemArt } from './profile-items.js?v=20261228-2';
import { pieceKind } from './item-where.js?v=20261228-2';
import { avatarFullSvg } from './stage-art.js?v=20261228-2';
import { chestSvg } from './prize-art.js?v=20261228-2';
import { levelProgress, partsOf, rewardArt, wear, xpBar } from './hub-pass.js?v=20261228-2';
import { esc, glyph, number } from './hub-kit.js?v=20261228-2';

const CHECK = '<svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true"><path d="M3 8.4l3.2 3.2L13 4.6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const LOCK = '<svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true"><rect x="3" y="7" width="10" height="7" rx="1.8" fill="currentColor"/><path d="M5.2 7V5.2a2.8 2.8 0 0 1 5.6 0V7" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>';
const stateOf = (pass, track, level) => (!pass ? 'closed' : pass.claimed[track].includes(level) ? 'got' : pass.claimable.some(item => item.track === track && item.level === level) ? 'ready' : 'closed');
const SAID = Object.freeze({ got: 'riscattato', ready: 'da riscattare', closed: 'da raggiungere' });
function prize(pass, track, level, avatar, size) {
  const row = rewardAt(track, level); if (!row) return '';
  const state = stateOf(pass, track, level), many = partsOf(row).length;
  return `<button type="button" class="sp-prize is-${track} is-${state}${row.chest ? ` is-chest is-${row.chest}` : ''}" data-shop-sheet="pass:${track}:${level}" aria-label="${esc(`Livello ${level}, ${track === 'free' ? 'gratuito' : 'Premium'}: ${row.name}, ${many > 1 ? `${many} premi, ` : ''}${SAID[state]}`)}"><span class="sp-prize-art">${rewardArt(row, avatar, size)}</span>${many > 1 ? `<em class="hb-cell-many">${many} premi</em>` : ''}${state === 'closed' && track === 'free' ? '' : `<i>${state === 'got' ? CHECK : state === 'ready' ? '' : LOCK}</i>`}</button>`;
}
// the five levels around the player, both tracks: what is coming next, not the whole path
export function nearLevels(pass, avatar) {
  const at = Math.max(1, Math.min(LEVELS - 4, (pass?.level ?? 0)));
  return `<div class="sp-near" role="group" aria-label="I livelli più vicini">${Array.from({ length: 5 }, (_, k) => { const level = at + k, reached = (pass?.level ?? 0) >= level; return `<div class="sp-col${reached ? ' is-reached' : ''}">${prize(pass, 'premium', level, avatar, 74)}<b class="sp-step">${level}</b>${prize(pass, 'free', level, avatar, 74) || '<span class="sp-none" aria-hidden="true"></span>'}</div>`; }).join('')}</div>`;
}
const GOALS = Object.freeze([['premium', 18], ['premium', 24], ['premium', 28], ['premium', 30]]);
export const chestCount = () => ({ free: chestLevels('free').length, premium: chestLevels('premium').length });
const goals = (pass, avatar) => `<ul class="sp-goals">${GOALS.map(([track, level]) => { const row = rewardAt(track, level); return `<li>${prize(pass, track, level, avatar, 104)}<span><small>Livello ${level}</small><b>${esc(row.name)}</b></span></li>`; }).join('')}</ul>`;
const status = pass => (!pass ? '' : `<div class="sp-level"><span class="sp-level-n"><small>Livello</small><b>${pass.level}</b></span><div><p><span>${pass.level >= LEVELS ? 'Hai completato i 30 livelli' : `${number(levelProgress(pass).into)} di ${number(levelProgress(pass).need)} XP per il livello ${pass.level + 1}`}</span></p>${xpBar(levelProgress(pass).into, levelProgress(pass).need, pass.premium.active, 'Esperienza del livello')}</div></div>`);
const badges = pass => `<p class="sp-badges"><span class="is-free">${CHECK}Percorso gratuito attivo</span><span class="is-premium${pass?.premium.active ? ' is-on' : ''}">${pass?.premium.active ? CHECK : LOCK}${pass?.premium.active ? 'Premium attivo' : 'Premium non attivo'}</span></p>`;

// the offer at the top of the shop: the season, where the player is, the look of the last level, the levels nearby and the four prizes that matter
// a season whose prizes are not decided yet: no prize of another season is shown, and nothing is offered for sale
const awaited = pass => `<section class="sp-hero is-awaited" data-shop-product="politicando_pass_premium" aria-labelledby="sp-h"><div class="sp-top"><div class="sp-text"><h3 id="sp-h">Politicando Pass</h3><p class="sp-lead">I premi di questa stagione saranno annunciati. Il Pass Premium di questa stagione non è ancora in vendita.</p><p class="sp-lead">Quello che hai raggiunto nelle stagioni precedenti lo riscatti quando vuoi.</p><div class="shop-cta"><button type="button" class="primary-button is-hero sp-open" data-shop-hub="pass">Apri il Pass</button></div></div></div></section>`;
export function passHero(pass, avatar, { loggedIn = true } = {}) {
  if (pass?.season?.road === false) return awaited(pass);
  const ready = pass?.claimable.length ?? 0, count = chestCount();
  return `<section class="sp-hero" data-shop-product="politicando_pass_premium" aria-labelledby="sp-h"><div class="sp-top"><div class="sp-text"><h3 id="sp-h">Politicando Pass</h3><p class="sp-lead">Trenta livelli di premi in una stagione di trentun giorni. Sali giocando le tue carriere: il percorso gratuito è già tuo, con Premium hai un premio a ogni livello.</p>${badges(pass)}${status(pass)}
      <div class="shop-cta"><button type="button" class="primary-button is-hero sp-open" data-shop-hub="pass">${ready ? `Riscatta i premi (${ready})` : 'Apri il Pass'}</button><button type="button" class="shop-buy ghost" data-shop-tab="pass">Che cosa comprende</button></div>${loggedIn ? '' : '<p class="shop-why">Accedi al tuo account per salire di livello e riscattare i premi.</p>'}</div>
      <div class="sp-show"><span class="sp-rays" aria-hidden="true"></span><div class="sp-figure">${avatarFullSvg(wear(avatar, rewardAt('premium', LEVELS).items.slice(0, 3)), { size: 330, preview: true, label: 'Il look «Legislatura», premio del livello 30 Premium, sul tuo avatar' })}</div><div class="sp-chest">${chestSvg('tricolore', { size: 168 })}</div><p><b>${count.free} casse gratuite e ${count.premium} Premium</b><span>e il look completo del livello 30</span></p></div></div>
    <div class="sp-path"><div class="sp-lanes" aria-hidden="true"><span class="is-premium">Premium</span><span class="is-free">Gratis</span></div>${nearLevels(pass, avatar)}</div>${goals(pass, avatar)}</section>`;
}
// every object of the season that really moves, seen before anything is bought: the picture is still, the animation starts when it is asked for (ui/preview-player.js)
const MOVING = Object.freeze([...FREE.map(row => ['free', row]), ...PREMIUM.map(row => ['premium', row])].sort((a, b) => a[1].level - b[1].level).flatMap(([track, row]) => (row.items ?? []).filter(id => ITEM_BY_ID[id]?.animated).map(id => ({ id, track, level: row.level }))));
const PLAY = '<svg viewBox="0 0 16 16" width="11" height="11" aria-hidden="true"><path d="M4.500 2.800V13.200L13 8Z" fill="currentColor"/></svg>';
const moving = avatar => `<section class="sp-moving" aria-labelledby="sp-moving-h"><h3 id="sp-moving-h">Animazioni della stagione</h3><ul>${MOVING.map(({ id, track, level }) => `<li><button type="button" data-shop-sheet="oggetto:-:${esc(id)}" data-shop-play><span class="sp-moving-art">${itemArt(id, { avatar, size: 92 })}</span><b>${esc(ITEM_BY_ID[id].name)}</b><small>${esc(pieceKind(id))}</small><small>Livello ${level} · ${track === 'free' ? 'Gratis' : 'Premium'}</small><em class="sc-move">${PLAY}<span>Guarda animazione</span></em></button></li>`).join('')}</ul></section>`;
const items = list => `<ul class="shop-list">${list.map(item => `<li>${esc(item)}</li>`).join('')}</ul>`;
export function passPage(pass, avatar, options) {
  if (pass?.season?.road === false) return `<div class="shop-section">${awaited(pass)}</div>`;
  const count = chestCount(), levels = track => chestLevels(track).map(row => row.level).join(', ');
  return `<div class="shop-section">${passHero(pass, avatar, options)}
    <div class="sp-tracks"><article class="sp-track is-free"><header><span>${chestSvg('argento', { size: 92 })}</span><div><h3>Percorso gratuito</h3><p>Per tutti, senza acquisti</p></div></header>${items([`${FREE.length} premi, uno ogni due livelli`, `${count.free} Casse Argento, ai livelli ${levels('free')}`, 'Fondi, capitale politico, preparazione e tesoreria per le tue carriere', 'Reazioni, una cornice e due titoli', 'Al livello 30 il trofeo della Prima Legislatura'])}</article>
      <article class="sp-track is-premium"><header><span>${chestSvg('tricolore', { size: 92 })}</span><div><h3>Percorso Premium</h3><p>In più a quello gratuito</p></div></header>${items([`${PREMIUM.length} premi, uno a ogni livello`, `${count.premium} casse: una Argento al livello 18, due Tricolore ai livelli 24 e 28`, 'Tre completi interi, con pantaloni e scarpe, e altri tre abiti', 'Cornici, ambienti e animazioni che non sono in vendita nel Negozio', 'Al livello 30 il look Legislatura e 30 giorni di Ad-Free'])}${pass?.premium.active ? `<p class="shop-tile-state">${CHECK}<span>Premium attivo</span></p>` : `<p class="shop-tile-state is-locked">${LOCK}<span>Premium non è ancora in vendita</span></p>`}</article></div>${moving(avatar)}
    <p class="shop-fine">Con Premium riscatti anche il percorso gratuito: in tutto ${count.free + count.premium} casse. Ogni ricompensa riscattata resta tua anche a stagione finita. Il Pass non vende livelli né XP e non dà vantaggi nelle partite Multiplayer.</p></div>`;
}
