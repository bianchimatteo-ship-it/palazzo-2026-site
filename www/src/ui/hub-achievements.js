// «Traguardi»: the ten categories, the four tiers of each goal with what is missing and what it gives, and what was already proved by the careers. A drawing from GET /api/account/achievements.
import { ACHIEVEMENTS, CATEGORIES, TIERS, TIER_VOUCHERS, conditionText } from '../data/achievements.js?v=20261222-5';
import { medal } from './profile-art.js?v=20261222-5';
import { amountOf, bar, chip, dateText, empty, esc, glyph, loading, number } from './hub-kit.js?v=20261222-5';

const PRIZE = tier => (tier === 0 ? `Distintivo e ${amountOf(TIER_VOUCHERS[0].options[0])}` : tier === 1 ? 'Distintivo e titolo' : tier === 2 ? 'Distintivo e un premio a scelta' : 'Distintivo e cornice della categoria');
export function renderAchievements(snap, view) {
  const state = snap.achievements;
  if (!state) return snap.error ? empty('alert', 'Traguardi non raggiungibili', 'Sei offline o il servizio non risponde. Quello che hai raggiunto è al sicuro sul tuo account.', '<button type="button" class="hb-button" data-hub-refresh>Riprova</button>') : loading(5);
  const tiersOf = id => state.unlocked.filter(item => item.id === id).sort((a, b) => a.tier - b.tier), total = ACHIEVEMENTS.length * TIERS.length, done = state.unlocked.length;
  const category = view.category ?? 'tutte', list = ACHIEVEMENTS.filter(item => category === 'tutte' || item.category === category);
  const perMetal = TIERS.map((name, tier) => `<li>${medal('elezioni', tier, { size: 34 })}<b>${state.unlocked.filter(item => item.tier === tier).length}</b><small>${name}</small></li>`).join('');
  const next = ACHIEVEMENTS.map(def => { const tier = tiersOf(def.id).length; return tier > 3 ? null : { def, tier, part: (state.values[def.id] ?? 0) / def.steps[tier] }; }).filter(item => item && item.part > 0).sort((a, b) => b.part - a.part)[0];
  const cards = list.map(def => {
    const got = tiersOf(def.id), tier = got.length, value = state.values[def.id] ?? 0, step = def.steps[Math.min(tier, 3)], last = got.at(-1), closed = tier > 3;
    return `<article class="hb-goal${closed ? ' is-full' : ''}${tier ? '' : ' is-new'}" data-goal="${esc(def.id)}">${medal(def.category, last ? last.tier : null, { size: 72 })}<div class="hb-goal-text"><h4>${esc(def.name)}</h4><p>${esc(conditionText(def, closed ? def.steps[3] : step, number(closed ? def.steps[3] : step)))}</p>
      <div class="hb-goal-bar">${bar(Math.min(value, step), step, def.name)}<small>${number(Math.min(value, step))} di ${number(step)}</small></div>
      <ol class="hb-tiers" aria-label="Livelli">${TIERS.map((name, index) => `<li class="is-t${index}${index < tier ? ' is-got' : index === tier ? ' is-next' : ''}" title="${esc(`${name}: ${PRIZE(index)}`)}"><i aria-hidden="true"></i><small>${name}</small></li>`).join('')}</ol>
      <small class="hb-goal-prize">${closed ? `Completato il ${esc(dateText(last.at))}` : `${TIERS[tier]}: ${esc(PRIZE(tier))}`}</small></div>
      <span class="hb-goal-scope">${chip(def.scope === 'account' ? 'Tutte le carriere' : 'Una carriera')}${last?.retro ? chip('Riconosciuto dai salvataggi') : ''}</span></article>`;
  }).join('');
  return `<section class="hb-panel hb-goals-top"><div><span class="hb-kicker">TRAGUARDI DELL’ACCOUNT</span><h3>${done} di ${total}</h3>${bar(done, total, 'Traguardi raggiunti')}<p>${next ? `Il più vicino: <b>${esc(next.def.name)}</b>, ${esc(TIERS[next.tier])}` : 'Si sbloccano da soli con quello che fai nelle tue carriere salvate online.'}</p></div><ul class="hb-metals">${perMetal}</ul></section>
    <div class="hb-filters hb-filters-wide" role="group" aria-label="Categorie">${[['tutte', 'Tutte'], ...CATEGORIES.map(([id, label]) => [id, label])].map(([id, label]) => `<button type="button" class="hb-filter${category === id ? ' is-on' : ''}" aria-pressed="${category === id}" data-hub-category="${id}">${esc(label)}</button>`).join('')}</div>
    <div class="hb-goals">${cards}</div><p class="hb-fine">${glyph('shield', 14)}<span>Contano solo risultati verificabili nei salvataggi online e nelle partite Multiplayer. Partito, ideologia e scelte di voto non contano mai.</span></p>`;
}
