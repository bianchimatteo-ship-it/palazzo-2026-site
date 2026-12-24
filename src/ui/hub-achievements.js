// «Traguardi»: the ten categories, the goals by state (begun, to begin, complete) in short rows, each opening on its four tiers with what is missing and what it gives. A drawing from GET /api/account/achievements.
import { ACHIEVEMENTS, CATEGORIES, TIERS, TIER_VOUCHERS, conditionText } from '../data/achievements.js?v=20261224-13';
import { medal } from './profile-art.js?v=20261224-13';
import { amountOf, bar, dateText, empty, esc, glyph, loading, number } from './hub-kit.js?v=20261224-13';
import { shareButton } from './sections-kit.js?v=20261224-13';

export const tierPrize = tier => (tier === 0 ? `Distintivo e ${amountOf(TIER_VOUCHERS[0].options[0])}` : tier === 1 ? 'Distintivo e titolo' : tier === 2 ? 'Distintivo e un premio a scelta' : 'Distintivo e cornice della categoria');
const CHECK = '<svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true"><path d="M3 8.4l3.2 3.2L13 4.6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
export function renderAchievements(snap, view) {
  const state = snap.achievements;
  if (!state) return snap.error ? empty('alert', 'Traguardi non raggiungibili', 'Sei offline o il servizio non risponde. Quello che hai raggiunto è al sicuro sul tuo account.', '<button type="button" class="hb-button" data-hub-refresh>Riprova</button>') : loading(5);
  const total = ACHIEVEMENTS.length * TIERS.length, done = state.unlocked.length, category = view.category ?? 'tutte';
  const all = ACHIEVEMENTS.map(def => {
    const got = state.unlocked.filter(item => item.id === def.id).sort((a, b) => a.tier - b.tier), tier = got.length, value = state.values[def.id] ?? 0, step = def.steps[Math.min(tier, 3)];
    return { def, got, tier, value, step, part: Math.min(1, value / step), last: got.at(-1), where: tier > 3 ? 'completi' : tier || value > 0 ? 'corso' : 'iniziare' };
  });
  const next = all.filter(item => item.where === 'corso' && item.value > 0).sort((a, b) => b.part - a.part)[0];
  const perMetal = TIERS.map((name, tier) => `<li>${medal('elezioni', tier, { size: 34 })}<b>${state.unlocked.filter(item => item.tier === tier).length}</b><small>${name}</small></li>`).join('');
  // the row says it all at a glance: the goal, how far it is, what the next tier gives; opened, the four tiers one under the other
  const row = ({ def, tier, value, step, last, got }) => {
    const closed = tier > 3, near = Math.min(value, step);
    return `<details class="hb-goal${closed ? ' is-full' : ''}${tier ? '' : ' is-new'}" data-goal="${esc(def.id)}"><summary>${medal(def.category, last ? last.tier : null, { id: def.id, size: 50 })}<span class="hb-goal-text"><b>${esc(def.name)}</b><small>${esc(conditionText(def, closed ? def.steps[3] : step, number(closed ? def.steps[3] : step)))}</small>${closed ? '' : bar(near, step, def.name)}</span>
      <span class="hb-goal-side">${closed ? `<em class="is-done">${CHECK}<span>Completato</span></em><small>${esc(dateText(last.at))}</small>` : `<em>${number(near)} di ${number(step)}</em><small>${TIERS[tier]}</small>`}</span></summary>
      <ol class="hb-tiers" aria-label="Livelli">${TIERS.map((name, index) => `<li class="is-t${index}${index < tier ? ' is-got' : index === tier ? ' is-next' : ''}"><i aria-hidden="true">${index < tier ? CHECK : ''}</i><span><b>${name}</b><small>${esc(conditionText(def, def.steps[index], number(def.steps[index])))}</small></span><span class="hb-tier-gives">${esc(tierPrize(index))}</span><small class="hb-tier-when">${index < tier ? esc(dateText(got[index].at)) : index === tier ? `${number(near)} di ${number(step)}` : 'Da raggiungere'}</small></li>`).join('')}</ol>
      <p class="hb-goal-scope">${def.scope === 'account' ? 'Conta la somma di tutte le tue carriere.' : 'Conta la migliore delle tue carriere.'}${last?.retro ? ' <span>In parte riconosciuto dai salvataggi già fatti.</span>' : ''}</p>${last ? shareButton({ kind: 'trofeo', headline: def.name, big: TIERS[last.tier], text: conditionText(def, def.steps[last.tier], number(def.steps[last.tier])), date: last.at }, { className: 'hb-button' }) : ''}</details>`;
  };
  const list = all.filter(item => category === 'tutte' || item.def.category === category);
  const group = (id, title, note, open) => { const rows = list.filter(item => item.where === id).sort((a, b) => b.part - a.part); if (!rows.length) return ''; return `<details class="hb-goal-group is-${id}" data-goal-group="${id}"${open ? ' open' : ''}><summary><h3>${title} <span class="hb-count">${rows.length}</span></h3><small>${note}</small></summary><div class="hb-goals">${rows.map(row).join('')}</div></details>`; };
  const begun = list.some(item => item.where === 'corso');
  return `<section class="hb-panel hb-goals-top"><div><span class="hb-kicker">TRAGUARDI DELL’ACCOUNT</span><h3>${done} di ${total}</h3>${bar(done, total, 'Traguardi raggiunti')}</div><ul class="hb-metals">${perMetal}</ul>
      ${next ? `<div class="hb-goal-next">${medal(next.def.category, next.tier, { id: next.def.id, size: 56 })}<div><small>Il più vicino</small><b>${esc(next.def.name)}, ${esc(TIERS[next.tier])}</b>${bar(Math.min(next.value, next.step), next.step, next.def.name)}<small>${number(Math.min(next.value, next.step))} di ${number(next.step)} · ${esc(tierPrize(next.tier))}</small></div></div>` : '<p class="hb-goal-hint">Si sbloccano da soli con quello che fai nelle tue carriere salvate online.</p>'}</section>
    <div class="hb-filters is-strip" role="group" aria-label="Categorie">${[['tutte', 'Tutte'], ...CATEGORIES.map(([id, label]) => [id, label])].map(([id, label]) => `<button type="button" class="hb-filter${category === id ? ' is-on' : ''}" aria-pressed="${category === id}" data-hub-category="${id}">${esc(label)}</button>`).join('')}</div>
    ${group('corso', 'In corso', 'Dal più vicino', true)}${group('iniziare', 'Da iniziare', 'Ancora nessun passo', !begun || category !== 'tutte')}${group('completi', 'Completati', 'Tutti e quattro i livelli', category !== 'tutte')}
    <p class="hb-fine">${glyph('shield', 14)}<span>Contano solo risultati verificabili nei salvataggi online e nelle partite Multiplayer. Partito, ideologia e scelte di voto non contano mai.</span></p>`;
}
