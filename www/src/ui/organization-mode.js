// The party as an organisation, and the real parliamentarians the career deals with.
import { rewardOffer } from './funds-ad.js?v=20261225-9';
import { ORGANS, feeEffects, isPartyLeader, membershipOf, organOf, projectMembers, treasuryOutlook } from '../core/organization-engine.js?v=20261225-9';
import { affiliationOf, markForPerson } from './person-marks.js?v=20261225-9';
import { contactStance } from '../core/contacts-engine.js?v=20261225-9';
import { primariesPanel } from './primaries-panel.js?v=20261225-9';
import { MEMBERSHIP, SELECTION_METHODS } from '../data/simulation/organization-rules.js?v=20261225-9';
import { artTile, glyph, resText } from './visuals.js?v=20261225-9';
import { foldTools, phoneFold } from './sections-kit.js?v=20261225-9';
import { OFFICIAL_TIERS, PARTY_ROLE_LADDER, officialPreview, officialRenewal, officialsViewOf, partyRoleViewOf } from '../core/party-roles.js?v=20261225-9';
import { MEMBERSHIP_CAMPAIGNS, campaignPreview, activeCampaigns, membershipSegments } from '../core/membership-ops.js?v=20261225-9';
import { POSITIONS as PEOPLE_POSITIONS, termOf } from '../core/people-engine.js?v=20261225-9';
import { donut, stackedBar } from './chart-kit.js?v=20261225-9';
import { avatarSvg } from './avatar-svg.js?v=20261225-9';
import { avatarOf } from '../core/avatar.js?v=20261225-9';
import { illustration } from './illustrations.js?v=20261225-9';
const weeks = count => `${count} ${count === 1 ? 'settimana' : 'settimane'}`;
import { ringRow, ringTone } from './rings.js?v=20261225-9';
import { breakdown, esc, euro, levelState, lineChart, meter, num, rampColor, SERIES, signed, sparkline, stateBadge, trendState } from './charts.js?v=20261225-9';

const TREND_LABELS = { crescita: 'In crescita', calo: 'In calo', stabile: 'Stabile' };

// The membership fee: what it is now, what it does week after week, and what each fee would do (members and money), so that the choice is made with the consequences in front.
const FEE_STEPS = Object.freeze([[0, 'Gratuita', 'leaf'], [10, 'Simbolica', 'heart'], [30, 'Ordinaria', 'users'], [60, 'Alta', 'trendUp'], [90, 'Molto alta', 'alert']]);
const pctChange = value => `${value >= 1 ? '+' : '−'}${Math.round(Math.abs(value - 1) * 100)}%`;
const eurosYear = value => `${num(Math.round(value / 10) * 10, 0)} €`;
function membershipCard(state, org, party) {
  const week = state.game.week.index;
  const membership = membershipOf(org), leader = isPartyLeader(party);
  const weekly = membership.weekly;
  const vitality = org.sections.reduce((sum, item) => sum + item.vitality * item.members, 0) / Math.max(1, org.members);
  const context = { members: org.members, cohesion: org.cohesion, vitality, climate: weekly?.drivers?.climate ?? 0 };
  const now = feeEffects(membership.fee, context);
  const wait = membership.changedWeek !== null ? Math.max(0, MEMBERSHIP.cooldownWeeks - (week - membership.changedWeek)) : 0;
  const locked = !leader ? 'La quota la decide la direzione nazionale: tu non ne fai parte.' : wait ? `Hai cambiato la quota di recente: si può cambiare di nuovo tra ${weeks(wait)}.` : '';
  const options = FEE_STEPS.map(([fee, label, icon]) => {
    const effect = feeEffects(fee, context), current = fee === membership.fee;
    const good = effect.joinMultiplier >= now.joinMultiplier && effect.leaveMultiplier <= now.leaveMultiplier;
    const moneyGain = effect.yearly - now.yearly, members = projectMembers(org, fee, context), memberDelta = members - org.members;
    return `<button type="button" class="fee-option ${current ? 'is-current' : ''}" data-membership-fee="${fee}" ${current || locked ? 'disabled' : ''} aria-pressed="${current}" aria-label="${esc(`Quota ${label}: ${fee} euro l’anno`)}"><span class="fee-top">${glyph(icon, 16)}<strong>${esc(label)}</strong><b>${fee} €</b></span>
      <span class="fee-chips"><span class="fee-chip ${effect.joinMultiplier >= 1 ? 'up' : 'down'}">Adesioni ${esc(pctChange(effect.joinMultiplier / now.joinMultiplier))}</span><span class="fee-chip ${effect.leaveMultiplier <= 1 ? 'up' : 'down'}">Abbandoni ${esc(pctChange(effect.leaveMultiplier / now.leaveMultiplier))}</span></span>
      <span class="fee-members ${memberDelta >= 0 ? 'up' : 'down'}">Iscritti tra un anno ≈ ${num(members, 0)} (${memberDelta >= 0 ? '+' : '−'}${num(Math.abs(memberDelta), 0)})</span>
      <span class="fee-money ${moneyGain >= 0 ? 'up' : 'down'}">Entrate ≈ ${eurosYear(effect.yearly)}/anno${current ? ' · in vigore' : ` (${moneyGain >= 0 ? '+' : '−'}${eurosYear(Math.abs(moneyGain))})`}</span></button>`;
  }).join('');
  const drivers = weekly?.drivers;
  const chip = (label, value, positive, negative) => `<li class="driver ${value > 0.15 ? 'up' : value < -0.15 ? 'down' : ''}"><span>${esc(label)}</span><b>${value > 0.15 ? esc(positive) : value < -0.15 ? esc(negative) : 'neutro'}</b></li>`;
  const driverList = drivers ? `<ul class="fee-drivers" aria-label="Che cosa muove gli iscritti">${chip('Consenso e clima', drivers.climate, 'favorevole', 'sfavorevole')}${chip('Vitalità delle sezioni', drivers.sections, 'alta', 'bassa')}${chip('Coesione del partito', drivers.unity, 'alta', 'bassa')}<li class="driver ${drivers.treasuryRed ? 'down' : ''}"><span>${resText('Tesoreria')}</span><b>${drivers.treasuryRed ? 'in rosso' : 'in ordine'}</b></li><li class="driver ${drivers.conflict ? 'down' : ''}"><span>Scontri interni</span><b>${drivers.conflict ? 'accesi' : 'sotto controllo'}</b></li></ul>` : '<p class="parliament-note">Le cause si leggono dopo la prima settimana di gioco.</p>';
  const weekText = weekly ? `<strong class="${weekly.net > 0 ? 'good' : weekly.net < 0 ? 'bad' : ''}">${weekly.net > 0 ? '+' : weekly.net < 0 ? '−' : ''}${num(Math.abs(weekly.net), 0)}</strong><span>${num(weekly.joins, 0)} adesioni · ${num(weekly.leaves, 0)} abbandoni</span>` : '<strong>—</strong><span>prima settimana in corso</span>';
  const custom = leader ? `<div class="fee-custom"><label>Un’altra cifra<input type="number" inputmode="numeric" min="${MEMBERSHIP.min}" max="${MEMBERSHIP.max}" step="1" value="${membership.fee}" data-membership-custom ${wait ? 'disabled' : ''} /></label><button type="button" class="secondary-button" data-membership-apply ${wait ? 'disabled' : ''}>Applica quota</button></div>` : '';
  const last = membership.history.at(-1);
  return `<section class="membership-card" data-membership aria-label="Quota di tesseramento">
    <div class="home-section-heading"><div><span class="section-kicker">TESSERAMENTO · QUOTA ANNUALE · SIMULAZIONE</span><h3>Quota di ${membership.fee} € l’anno</h3><p class="section-subtitle">${esc(now.index > 1.15 ? 'Più alta di quanto gli iscritti accettano oggi: scoraggia le adesioni e spinge qualcuno ad andarsene.' : now.index < 0.7 ? 'Più bassa di quanto gli iscritti accettano: aiuta la crescita ma lascia soldi sul tavolo.' : 'In linea con quanto gli iscritti sono disposti a pagare oggi.')}</p></div>${stateBadge(now.index > 1.4 ? 'crisi' : now.index > 1.1 ? 'rischio' : 'solida', now.index > 1.4 ? 'Quota pesante' : now.index > 1.1 ? 'Quota alta' : now.index < 0.5 ? 'Quota leggera' : 'Quota equilibrata')}</div>
    <div class="fee-kpis"><div class="k-members"><small>ISCRITTI</small><strong>${num(org.members, 0)}</strong><span>${esc(TREND_LABELS[trendState(org.growth, { threshold: 0.05 })])}</span></div><div class="k-week"><small>ULTIMA SETTIMANA</small>${weekText}</div><div class="k-income"><small>QUOTE INCASSATE</small><strong>${euro(weekly?.income ?? 0)}</strong><span>${weekly ? `${num(weekly.payers, 0)} paganti su ${num(org.members, 0)} (${num((weekly.collected ?? 1) * 100, 0)}%)` : 'a settimana'}</span></div><div class="k-year"><small>STIMA ANNUA</small><strong>${euro(now.yearly)}</strong><span>quota accettata ≈ ${num(now.accepted, 0)} €</span></div></div>
    ${driverList}
    <h4 class="fee-heading">Che cosa farebbe ogni quota</h4><p class="parliament-note">Le percentuali dicono quanto cambiano ogni settimana adesioni e abbandoni rispetto a oggi; la stima a un anno tiene fermi clima, coesione e sezioni (è una guida, non una promessa). Il costo del partito non dipende dalla quota: più entrate non significano più spese.</p>
    <div class="fee-options" role="group" aria-label="Scegli la quota annuale">${options}</div>${custom}
    ${locked ? `<p class="fee-note" role="status">${esc(locked)}</p>` : ''}${last ? `<p class="parliament-note">Ultimo cambio: settimana ${last.week}, da ${last.from} a ${last.to} €. ${membership.shock > 0.0005 ? 'Il rialzo si sente ancora tra gli iscritti.' : membership.boost > 0.0005 ? 'Il taglio sta ancora attirando nuovi iscritti.' : ''}</p>` : ''}
  </section>`;
}

// Tesseramento: the campaigns the leadership can run (cost from the treasury, duration, effects told before and the risk), the ones running, who the members are (a simulation) and what moves them.
function membershipOpsPanel(state, org, party) {
  const week = state.game.week.index, leader = isPartyLeader(party), membership = membershipOf(org);
  const running = activeCampaigns(org, week);
  const preview = MEMBERSHIP_CAMPAIGNS.map(item => campaignPreview(org, item.id, { week }));
  const groups = [...new Set(preview.map(item => item.group))];
  const card = item => `<article class="mc-card${item.ok ? '' : ' is-closed'}" data-campaign="${esc(item.id)}"><header><strong>${esc(item.label)}</strong><span class="mc-cost">${euro(item.cost)}</span></header><p>${esc(item.detail)}</p>
    <ul class="mc-effects">${item.effects.map(text => `<li>${esc(text)}</li>`).join('')}</ul><small class="mc-risk">Rischio: ${esc(item.risk)}</small>
    <button type="button" class="secondary-button" data-membership-campaign="${esc(item.id)}" ${item.ok && leader ? '' : 'disabled aria-disabled="true"'}>Avvia per ${item.weeks} settimane</button>
    ${!leader ? '<small class="mc-why">Le decide la direzione nazionale.</small>' : item.blocked ? `<small class="mc-why">${esc(item.blocked)}</small>` : ''}</article>`;
  const seg = membershipSegments(org, { collected: membership.weekly?.collected ?? 1 });
  const segBar = seg.members ? stackedBar([{ label: 'Militanti attivi', value: seg.segments[0].value, color: '#6FAE8A' }, { label: 'Iscritti attivi', value: seg.segments[1].value, color: '#C4A66A' }, { label: 'Iscritti dormienti', value: seg.segments[2].value, color: '#8B8F96' }], { label: 'Chi sono gli iscritti (stima di gioco)', unit: '' }) : '';
  const runningList = running.length ? `<ul class="mc-running">${running.map(item => { const spec = MEMBERSHIP_CAMPAIGNS.find(entry => entry.id === item.id); return `<li><strong>${esc(spec.label)}</strong><span>finisce alla settimana ${item.untilWeek} (${weeks(item.untilWeek - week + 1)})</span></li>`; }).join('')}</ul>` : '<p class="parliament-note">Nessuna campagna in corso: ogni campagna parte subito e costa dalla tesoreria.</p>';
  const log = (membership.campaignLog ?? []).slice(0, 5).map(item => `<li>S${item.week} · ${esc(MEMBERSHIP_CAMPAIGNS.find(entry => entry.id === item.id)?.label ?? item.id)} · ${euro(item.cost)}</li>`).join('');
  const weekly = membership.weekly;
  const churn = weekly ? `<div class="mc-flow"><div><small>ADESIONI (ULTIMA SETTIMANA)</small><strong>${num(weekly.joins, 0)}</strong></div><div><small>ABBANDONI</small><strong>${num(weekly.leaves, 0)}</strong></div><div><small>RICAMBIO</small><strong>${org.members ? num(weekly.leaves / org.members * 100, 2) : 0}%</strong><span>a settimana</span></div><div><small>MILITANTI</small><strong>${num(org.militants, 0)}</strong><span>${num(org.members ? org.militants / org.members * 100 : 0, 0)}% degli iscritti</span></div></div>` : '';
  const sectionRows = [...org.sections].sort((a, b) => b.vitality - a.vitality).slice(0, 6).map(sec => `<li><span>${esc(sec.label)}</span><span class="mc-bar" role="img" aria-label="vitalità ${Math.round(sec.vitality)}"><i style="width:${Math.max(4, sec.vitality)}%"></i></span><b>${Math.round(sec.vitality)}</b><small>${num(sec.members, 0)} iscritti</small></li>`).join('');
  return `<section class="membership-ops" data-membership-ops aria-label="Campagne e movimento degli iscritti">
    <div class="home-section-heading"><div><span class="section-kicker">CAMPAGNE DI TESSERAMENTO · SIMULAZIONE</span><h3>Far crescere e tenere gli iscritti</h3><p class="section-subtitle">Ogni campagna ha un costo dalla tesoreria (${euro(org.treasury.balance)} disponibili), una durata e effetti che si vedono settimana per settimana. Fino a 3 insieme.</p></div></div>
    <h4 class="fee-heading">In corso</h4>${runningList}
    ${groups.map(group => `<h4 class="fee-heading">${esc(group)}</h4><div class="mc-grid">${preview.filter(item => item.group === group).map(card).join('')}</div>`).join('')}
    <h4 class="fee-heading">Chi sono gli iscritti</h4>${segBar}<p class="parliament-note">${num(seg.payers, 0)} versano la quota, ${num(seg.exempt, 0)} no (esenti o in ritardo). Stima di gioco: non è una statistica di nessun partito reale.</p>
    ${churn}
    ${sectionRows ? `<h4 class="fee-heading">Attività delle sezioni</h4><ul class="mc-sections">${sectionRows}</ul>` : ''}
    ${log ? `<h4 class="fee-heading">Campagne recenti</h4><ul class="mc-log">${log}</ul>` : ''}
  </section>`;
}

// ---------- who works in the party ----------
// The posts of the national secretariat, then ONE federation at a time with its six posts, each with who holds it, until when, what it does every week, and who could take it, with cost and effect before the confirmation.
// The store checks authority, money, limits and terms again (core/party-roles.js); the page only shows what is possible.
const POST_ICONS = { organizzazione: 'sections', comunicazione: 'megaphone', tesoriere: 'wallet', territorio: 'map', candidature: 'ballot', campagna: 'flag', regionale: 'pin', segreteria: 'briefcase', capogruppo: 'dome' };   // the same marks as in people-roster.js
const portrait = (state, id, size = 44) => `<span class="pp-face" aria-hidden="true">${avatarSvg(avatarOf({ id, gender: state.people?.people?.find(item => item.id === id)?.gender ?? null }), { size, label: '' })}</span>`;
const fitTone = fit => fit >= 60 ? 'good' : fit < 45 ? 'danger' : '';
const termText = term => term.over ? 'Mandato finito: in proroga' : `Mandato: ${term.left === 1 ? 'manca' : 'mancano'} ${weeks(term.left)}`;
const points = value => `${value > 0 ? '+' : value < 0 ? '−' : ''}${num(Math.abs(value), 2)}`;
const EFFECT_NAMES = { vitality: 'vitalità della sezione', cohesion: 'coesione del partito', members: 'nuove adesioni' };
const effectLine = preview => preview.again ? 'Ha lasciato questo posto da meno di due anni: l’effetto iniziale non si ripete.' : preview.effects.filter(item => item.amount).map(item => `${EFFECT_NAMES[item.key]} ${item.key === 'members' ? points(item.amount * 100) + ' punti %' : points(item.amount)}`).join(' · ') || 'nessun effetto iniziale';
const priceLine = cost => [cost.treasury ? `${euro(cost.treasury)} dalla tesoreria` : '', cost.capital ? `${num(cost.capital, 1)} di capitale politico` : ''].filter(Boolean).join(' e ') || 'nessun costo';
function officialSlot(state, view, section, post) {
  const tier = view.tiers.find(item => item.tier === post.tier), holder = post.holder, week = state.game.week.index, org = state.game.party.org, many = tier.slots > 1, name = `${tier.label}${many ? ` ${post.index + 1}` : ''}`;
  const base = { org, tier: post.tier, sectionId: section.id, index: post.index, resources: state.game.resources, party: state.game.party, week }, options = tier.candidates.slice(0, 6).map(item => ({ ...item, preview: officialPreview({ ...base, procedure: 'nomina', candidate: item }) })), vote = officialPreview({ ...base, procedure: 'voto' }), first = options[0], key = `of-${post.slot}`;
  const term = holder ? termOf(holder, week) : null, renewal = holder && term.renewable ? officialRenewal(org, post.slot, { week, resources: state.game.resources, party: state.game.party }) : null;
  const weekly = fit => { const value = (fit - 50) / 50 * OFFICIAL_TIERS[post.tier].weekly; return Math.abs(value) < 0.005 ? 'Ogni settimana: nessun effetto' : `Ogni settimana: vitalità ${points(Math.max(-1, Math.min(1, value)))}`; };
  const person = (item, i) => `<div class="pp-cand" data-cand="${esc(key)}|${esc(item.personId)}"${i ? ' hidden' : ''}><div class="pp-cand-head">${portrait(state, item.personId)}<span><strong>${esc(item.name)}</strong><small>${esc(item.role)}${item.holds ? ` · già ${esc(PEOPLE_POSITIONS.find(entry => entry.id === item.holds)?.label ?? item.holds)}` : ''}</small></span></div><div class="pp-cand-fit"><span>Compatibilità</span>${meter(item.fit, fitTone(item.fit))}<b>${item.fit}</b></div><p class="pp-why">${item.reasons.slice(0, 3).map(esc).join(' · ')}</p><dl class="of-deal"><div><dt>Costo</dt><dd>${priceLine(item.preview.cost)}</dd></div><div><dt>Subito</dt><dd>${effectLine(item.preview)}</dd></div><div><dt>Poi</dt><dd>${weekly(item.fit)}</dd></div></dl>${item.preview.blocked ? `<p class="of-why">${esc(item.preview.blocked)}</p>` : ''}</div>`;
  const choose = !tier.power.ok ? `<p class="of-why">${esc(tier.power.reason)}</p>` : `<details class="ro-choose" data-remember="${esc(key)}"><summary>${holder ? 'Sostituisci o togli' : 'Scegli chi nominare'}</summary><section class="pp-next">${options.length ? `<label class="pp-select"><span>${holder ? 'Sostituisci con' : 'Candidato'}</span><select data-appoint-select="${esc(key)}" aria-label="${esc(`Candidato: ${name}, ${section.label}`)}">${options.map(item => `<option value="${esc(item.personId)}"${item.preview.blocked ? ' data-blocked="1"' : ''}>${esc(item.name)} · ${item.fit}</option>`).join('')}</select></label>${options.map(person).join('')}
      <div class="of-actions"><button type="button" class="primary-button" data-official-appoint="${esc(post.slot)}"${first.preview.blocked ? ' disabled aria-disabled="true"' : ''}>${holder ? 'Sostituisci' : 'Nomina'}</button><button type="button" class="secondary-button" data-official-vote="${esc(post.slot)}"${vote.blocked ? ' disabled aria-disabled="true"' : ''}>Fai votare gli iscritti</button></div><p class="pp-quiet">Il voto sceglie tra i primi tre, anche contro la tua preferenza: ${vote.blocked ? esc(vote.blocked) : `costa ${priceLine(vote.cost)}`}.</p>` : '<p class="pp-quiet">Nessun candidato disponibile: chi ha già un posto sul territorio o due incarichi non può prenderne un altro.</p>'}${holder ? `<button type="button" class="of-remove" data-official-revoke="${esc(post.slot)}">Togli l’incarico a ${esc(holder.name)}</button>` : ''}</section></details>`;
  return `<article class="pp-slot of-slot is-${post.tier}${holder ? ' is-held' : ''}" data-official-tier="${esc(post.tier)}" data-official-slot="${esc(post.slot)}"><header><h4>${esc(name)}</h4>${holder ? stateBadge(term.over ? 'rischio' : 'buono', term.over ? 'In proroga' : 'In carica') : '<span class="of-empty">Vacante</span>'}</header>
    ${holder ? `<div class="pp-cand-head">${portrait(state, holder.personId)}<span><strong>${esc(holder.name)}</strong><small>${termText(term)}</small></span></div><div class="pp-cand-fit"><span>Compatibilità</span>${meter(holder.fit, fitTone(holder.fit))}<b>${Math.round(holder.fit)}</b></div><p class="pp-quiet">${weekly(holder.fit)}</p>${renewal ? `<button type="button" class="secondary-button" data-official-renew="${esc(post.slot)}"${renewal.ok ? '' : ' disabled aria-disabled="true"'}>Conferma per due anni</button><p class="pp-quiet">${renewal.ok ? `Costa ${priceLine(renewal.cost)}.` : esc(renewal.blocked)}</p>` : ''}` : `<p class="pp-quiet">${first ? `Il più adatto: <b>${esc(first.name)}</b> (${first.fit})` : 'Nessun candidato disponibile.'}</p>`}
    ${choose}</article>`;
}
function officialsPanel(state) {
  const roleView = partyRoleViewOf(state), view = officialsViewOf(state);
  if (!roleView || !view) return '';
  const role = roleView.role, chosen = view.sections.find(item => item.id === state.ui?.officialSection) ?? view.sections.find(item => state.game.party.org.sections.find(entry => entry.id === item.id)?.region === state.game.place?.region) ?? view.sections[0];
  const filled = section => section.posts.filter(post => post.holder).length, total = view.sections.reduce((sum, item) => sum + filled(item), 0), posts = chosen?.posts ?? [];
  const ladder = PARTY_ROLE_LADDER.map(step => `<li class="${step.id === role.id ? 'is-current' : step.order < role.order ? 'is-done' : ''}"><strong>${esc(step.label)}</strong><ul>${step.functions.map(text => `<li>${esc(text)}</li>`).join('')}</ul></li>`).join('');
  const log = view.log.slice(0, 6).map(item => `<li><b>Settimana ${item.week}</b><span>${esc(item.name)} → ${esc(OFFICIAL_TIERS[item.tier]?.label ?? item.tier)}</span><small>${esc(view.sections.find(entry => entry.id === item.sectionId)?.label ?? 'sezione chiusa')} · ${item.procedure === 'voto' ? 'eletto dagli iscritti' : item.procedure === 'conferma' ? 'confermato' : 'nominato'}</small></li>`).join('');
  return `<section class="officials-panel" data-officials aria-label="Ruolo nel partito e dirigenti territoriali">
    <div class="of-role"><span class="ro-post-ico">${glyph('star', 20)}</span><div><small>Il tuo ruolo</small><strong>${esc(role.label)}</strong><p>${role.functions.map(esc).join(' · ')}</p></div></div>
    <details class="ro-choose of-steps" data-remember="of-scala"><summary>Tutti i ruoli del partito</summary><ol class="of-ladder">${ladder}</ol></details>
    <div class="of-bar"><label class="pp-select"><span>Federazione</span><select data-official-section aria-label="Federazione da guardare">${view.sections.map(section => `<option value="${esc(section.id)}"${section.id === chosen?.id ? ' selected' : ''}>${esc(section.label)} · ${filled(section)} su ${section.posts.length}</option>`).join('')}</select></label>
      <ul class="of-facts"><li><small>Vitalità</small><b>${Math.round(chosen?.vitality ?? 0)}</b></li><li><small>Iscritti</small><b>${num(chosen?.members ?? 0, 0)}</b></li><li><small>Capitale</small><b>${num(view.capital, 1)}</b></li><li><small>Tesoreria</small><b>${euro(view.treasury)}</b></li></ul></div>
    <div class="of-tree">${['regionale', 'provinciale', 'locale'].map(tier => `<div class="of-level is-${tier}">${posts.filter(post => post.tier === tier).map(post => officialSlot(state, view, chosen, post)).join('')}</div>`).join('')}</div>
    <details class="ro-choose of-steps" data-remember="of-federazioni"><summary>Tutte le federazioni: ${total} ${total === 1 ? 'dirigente' : 'dirigenti'} in carica</summary><ul class="of-all">${view.sections.map(section => `<li><button type="button" data-official-go="${esc(section.id)}" aria-pressed="${section.id === chosen?.id}"><strong>${esc(section.label)}</strong><small>${filled(section)} su ${section.posts.length} · vitalità ${Math.round(section.vitality)}</small></button></li>`).join('')}</ul></details>
    ${log ? `<details class="ro-choose of-steps" data-remember="of-storia"><summary>Ultime nomine</summary><ul class="ro-log">${log}</ul></details>` : ''}
    <p class="pp-quiet">Al massimo due incarichi a persona, uno solo sul territorio. Un mandato dura due anni e si può confermare una volta. Chi viene sostituito o tolto se ne ricorda.</p>
  </section>`;
}

const band = (id, number, title, hint) => `<div class="org-band" data-org-band="${id}"><span class="org-band-no">${number}</span><div><strong>${title}</strong><small>${hint}</small></div></div>`;
// a numbered part of the page: heading and content on a computer, a panel to open on a phone
const part = (id, number, title, hint, body, { icon = '', start = 'closed', wide = start } = {}) => phoneFold(`org-${id}`, { title, hint, icon, start, wide, lead: band(id, number, title, hint) }, body);
export function renderOrganizationPanel(state, { dashboard = '', cardStudio = '' } = {}) {
  const game = state.game;
  const party = game?.party;
  const org = party?.org;
  if (!org) return '';
  const organ = organOf(party);
  const weeksToCongress = org.congress.nextWeek - game.week.index;
  const growthState = trendState(org.growth, { threshold: 0.05 });
  const [cohesionState, cohesionLabel] = levelState(org.cohesion, { crisis: 30, risk: 45, good: 65 });
  const sections = [...org.sections].sort((a, b) => b.members - a.members);
  const history = (org.membersHistory ?? []).slice(-26);
  const selections = Object.values(org.selections ?? {}).slice(-4).reverse();
  const vitality = sections.length ? sections.reduce((sum, item) => sum + item.vitality * item.members, 0) / Math.max(1, org.members) : null;
  const organs = ORGANS.map(item => `<li class="${item.level === organ.level ? 'current' : item.level < organ.level ? 'done' : ''}"><span>${esc(item.label)}</span><small>${esc(item.scope)}</small></li>`).join('');
  const tab = ['struttura', 'tessera', 'dirigenti', 'congresso'].includes(state.ui?.orgTab) ? state.ui.orgTab : 'struttura';
  const structureBlock = `    ${part('struttura', '2', 'Struttura', 'organi, congresso, selezioni e crescita degli iscritti', `<div class="org-grid">
      <div><div class="home-section-heading"><div><span class="section-kicker">ORGANI INTERNI</span></div></div><ol class="organ-ladder">${organs}</ol>
        <div class="org-agenda"><div>${glyph('crown', 18)}<span><strong>${org.founder ? 'Guidi il partito da fondatore' : weeksToCongress > 0 ? `Congresso ordinario tra ${weeks(weeksToCongress)}` : 'Congresso in corso'}</strong><small>${org.congress.history?.[0] ? `Ultimo congresso: vince ${esc(org.congress.history[0].winner)}${org.congress.history[0].backed ? ' (la tua area)' : ''}` : 'Il congresso elegge la guida e ridisegna gli organi.'}</small></span></div>
        ${selections.length ? selections.map(item => `<div>${glyph('ballot', 18)}<span><strong>${esc(item.election)}</strong><small>${esc(SELECTION_METHODS[item.method] ?? item.method)} · peso sulla candidatura ${signed(item.bonus, 0)}</small></span></div>`).join('') : `<div>${glyph('ballot', 18)}<span><strong>Selezione dei candidati</strong><small>Si apre tre settimane prima di ogni finestra di candidatura.</small></span></div>`}</div>
      </div>
      <div><div class="home-section-heading"><div><span class="section-kicker">ISCRITTI NEL TEMPO</span></div></div>${lineChart({ series: [{ label: 'Iscritti', color: SERIES[0], values: history.map(item => item.members), emphasis: true }], labels: history.map(item => `S${item.week}`), tips: history.map(item => `Settimana ${item.week}`), digits: 0, height: 180, ariaLabel: 'Iscritti al partito per settimana' })}</div>
    </div>`, { icon: 'crown', wide: 'open' })}
    ${part('tesseramento', '3', 'Tesseramento', 'quota annuale, iscritti e tessere in regola', membershipCard(state, org, party), { icon: 'shield' })}
    ${phoneFold('org-campagne', { title: 'Campagne di tesseramento', hint: activeCampaigns(org, game.week.index).length ? `${activeCampaigns(org, game.week.index).length} in corso` : 'nessuna in corso', icon: 'megaphone', wide: activeCampaigns(org, game.week.index).length ? 'open' : 'closed' }, membershipOpsPanel(state, org, party))}
    ${part('decisioni', '5', 'Decisioni e conflitti', org.conflicts.length ? `${org.conflicts.length} da gestire` : 'nessun conflitto aperto', org.conflicts.length ? `<div class="home-section-heading"><div><span class="section-kicker">CONFLITTI APERTI</span></div></div><div class="conflict-list">${org.conflicts.map(conflict => `<div class="conflict-row">${stateBadge(conflict.intensity >= 70 ? 'crisi' : 'rischio', conflict.intensity >= 70 ? 'Scontro aperto' : 'Tensione')}<span>${esc(conflict.title)}</span>${meter(conflict.intensity, conflict.intensity >= 70 ? 'danger' : 'gold')}</div>`).join('')}</div>` : '<p class="parliament-note">Le aree del partito lavorano insieme: nessuno scontro aperto.</p>', { icon: 'scales', start: org.conflicts.length ? 'open' : 'closed' })}
    ${part('attivita', '6', 'Sezioni e territorio', 'dove il partito è presente e quanto è vivo', `<div class="home-section-heading"><div><span class="section-kicker">${org.founder ? 'SEZIONI TERRITORIALI' : 'FEDERAZIONI REGIONALI'}</span></div></div>
    <div class="section-grid">${sections.slice(0, 12).map(section => `<div class="section-tile ${section.region === game.place.region ? 'is-home' : ''}" data-tip="${esc(`${section.label}: ${num(section.members, 0)} iscritti · vitalità ${section.vitality}`)}" tabindex="0"><strong>${esc(section.region)}</strong><small>${num(section.members, 0)} iscritti</small>${meter(section.vitality, section.vitality < 25 ? 'danger' : section.vitality >= 60 ? 'good' : '')}</div>`).join('')}</div>
    ${sections.length > 12 ? `<p class="parliament-note">e altre ${sections.length - 12} federazioni.</p>` : ''}
    ${sections.length >= 3 ? `<div class="home-section-heading"><div><span class="section-kicker">${org.founder ? 'ISCRITTI PER SEZIONE · SIMULAZIONE' : 'ISCRITTI PER FEDERAZIONE · SIMULAZIONE'}</span></div></div><div class="org-split">${donut([...sections.slice(0, 6).map(section => ({ label: section.region ?? section.label, value: section.members })), ...(sections.length > 6 ? [{ label: 'Altre', value: sections.slice(6).reduce((sum, section) => sum + section.members, 0) }] : [])], { size: 170, thickness: 22, label: 'Iscritti per federazione', center: { value: num(org.members, 0), label: 'iscritti' }, unit: '' })}${breakdown([...sections].sort((x, y) => y.vitality - x.vitality).slice(0, 8).map(section => ({ label: section.region ?? section.label, value: section.vitality, color: rampColor(section.vitality, 20, 90) })), { max: 100, format: value => `${num(value, 0)}/100` })}</div>` : ''}`, { icon: 'pin' })}
`;
  const leadersBlock = `    ${staffingBand(state, org, sections)}
    ${phoneFold('org-dirigenti', { title: 'Dirigenti del territorio', hint: 'il tuo ruolo e i sei posti di ogni federazione', icon: 'star', wide: 'open' }, officialsPanel(state))}
`;
  const congressBlock = congressPanel(state, org, weeksToCongress, selections);
  const tabs = `<nav class="org-tabs" role="tablist" aria-label="Sezioni del partito">${[['struttura', 'Organizzazione e struttura'], ...(cardStudio ? [['tessera', 'Tessera']] : []), ['dirigenti', 'Dirigenti e incarichi'], ['congresso', 'Congresso']].map(([id, label]) => `<button type="button" role="tab" class="org-tab${tab === id ? ' is-on' : ''}" aria-selected="${tab === id}" data-org-tab="${id}">${label}</button>`).join('')}</nav>`;
  return `<section class="party-org">
    ${illustration('piazza', 'org-art')}<div class="home-section-heading"><div><span class="section-kicker">IL PARTITO COME ORGANIZZAZIONE · SIMULAZIONE</span><h2>Siedi in: ${esc(organ.label)}</h2><p class="section-subtitle">${esc(organ.detail)}</p></div>${stateBadge(cohesionState, cohesionLabel)}</div>
    <div class="org-band" data-org-band="riepilogo"><span class="org-band-no">1</span><div><strong>Riepilogo</strong><small>come sta il partito oggi</small></div></div>
    ${ringRow([{ value: org.cohesion, label: 'Coesione', tone: ringTone(org.cohesion, { good: 65, bad: 45 }) }, { value: org.discipline, label: 'Disciplina', sub: 'personale', tone: ringTone(org.discipline, { good: 60, bad: 35 }) }, Number.isFinite(vitality) ? { value: vitality, label: 'Vitalità', sub: 'sezioni', tone: ringTone(vitality, { good: 60, bad: 25 }) } : null, Number.isFinite(party.support) ? { value: party.support, label: 'Sostegno', sub: 'interno', tone: ringTone(party.support) } : null], { label: 'Stato del partito' })}
    ${dashboard}
    ${rewardOffer('tesoreria', 'organizzazione', game)}
    ${tabs}
    <div class="fold-group" data-fold-group>${tab === 'tessera' ? '' : foldTools('Sezioni dell’organizzazione')}${tab === 'struttura' ? structureBlock : tab === 'tessera' ? cardStudio : tab === 'dirigenti' ? leadersBlock : congressBlock}</div>
    <p class="parliament-note">Iscritti, sezioni, organi, conflitti e tesoreria sono una simulazione di gioco anche quando il partito è reale: non descrivono l’organizzazione effettiva del partito.</p>
  </section>`;
}


// Congress: the calendar, the currents and how they stand, what each prepares, the history of the votes and the selections of candidates (the methods of the party).
// The primaries of the party, one card for each election: candidates with their strengths and weaknesses, the internal campaign moves (with their costs) while it lasts, and the result once counted.
function primariesBlock(state, org) {
  const list = Object.values(org.primaries ?? {}).sort((a, b) => (b.openedWeek ?? 0) - (a.openedWeek ?? 0)).slice(0, 4);
  if (!list.length) return '<p class="quiet-copy" data-primaries-none>Nessuna primaria in corso. Quando il partito sceglie i candidati puoi chiedere le primarie: sostegni tra gli iscritti, candidati, campagna interna, voto e ballottaggio, con le regole di gioco del partito (non la normativa elettorale vigente).</p>';
  return list.map(primaries => primariesPanel(state, primaries)).join('');
}
function congressPanel(state, org, weeksToCongress, selections) {
  const game = state.game, party = game.party;
  const currents = party.currents ?? [];
  const history = org.congress.history ?? [];
  const next = org.founder ? '<strong>Guidi il partito da fondatore</strong><small>Un partito fondato non ha congressi ordinari: le correnti nascono quando cresce.</small>' : weeksToCongress > 0 ? `<strong>Congresso ordinario tra ${weeks(weeksToCongress)}</strong><small>Settimana ${org.congress.nextWeek}${org.congress.lastWeek != null ? ` · l’ultimo è stato alla settimana ${org.congress.lastWeek}` : ''}</small>` : '<strong>Congresso in corso</strong><small>Il voto si chiude questa settimana.</small>';
  const rows = currents.map(current => { const prep = org.congress.preparations?.[current.id]; const value = Math.round(current.value ?? current.relation ?? 0); return `<li class="${party.alignedCurrentId === current.id ? 'is-aligned' : ''}"><span><strong>${esc(current.label)}</strong>${party.alignedCurrentId === current.id ? '<em>la tua area</em>' : ''}<small>${esc(prep?.plan?.action ? 'Prepara: ' + String(prep.plan.action).replace(/-/g, ' ') : prep?.objective ? String(prep.objective).replace(/-/g, ' ') : 'nessuna mossa dichiarata')}</small></span>${meter(value, value >= 60 ? 'good' : value < 40 ? 'danger' : '')}<b>${value}</b></li>`; }).join('');
  const past = history.length ? history.slice(0, 6).map(item => `<li><time>S${item.week}</time><span>Vince <strong>${esc(item.winner)}</strong>${item.backed ? ' · la tua area' : ''}</span></li>`).join('') : '<li class="quiet-copy">Nessun congresso ancora: lo storico comparirà dopo il primo voto.</li>';
  const sel = selections.length ? selections.map(item => `<li><span><strong>${esc(item.election)}</strong><small>${esc(SELECTION_METHODS[item.method] ?? item.method)} · peso sulla candidatura ${signed(item.bonus, 0)}</small></span></li>`).join('') : '<li class="quiet-copy">Nessuna selezione recente: i metodi (nomina, primarie, voto degli iscritti) si applicano quando si aprono le candidature.</li>';
  return `${part('congresso', '1', 'Calendario e scadenze', 'quando si vota e che cosa si gioca', `<div class="org-agenda org-agenda-big">${glyph('crown', 22)}<span>${next}</span></div>`, { icon: 'clock', start: 'open' })}
    ${part('correnti', '2', 'Correnti e candidature alla guida', 'peso delle aree prima del voto: chi resta neutrale conta meno', `<ul class="org-currents">${rows || '<li class="quiet-copy">Il partito non ha ancora correnti.</li>'}</ul>
    <p class="parliament-note">Schierarti, trattare e preparare le mozioni si fa dalla Segreteria (sezione «Il tuo partito»).</p>`, { icon: 'split' })}
    ${part('procedure', '3', 'Procedure di voto e selezioni', 'come il partito sceglie le candidature', `${primariesBlock(state, org)}<ul class="org-selections">${sel}</ul>`, { icon: 'ballot', start: Object.keys(org.primaries ?? {}).length ? 'open' : 'closed' })}
    ${part('storico', '4', 'Storico', 'risultati degli ultimi congressi', `<ul class="org-history">${past}</ul>`, { icon: 'book' })}`;
}

// The secretariat and the committees as they are staffed today: who holds each post, how well they fit, what is vacant, and where the sections are strongest or weakest.
function staffingBand(state, org, sections) {
  const held = state.game?.appointments ?? {}, week = state.game.week.index, tasks = org.office?.tasks ?? [];
  const filled = PEOPLE_POSITIONS.filter(position => held[position.id]).length, fits = PEOPLE_POSITIONS.map(position => held[position.id]?.fit).filter(Number.isFinite), avg = fits.length ? Math.round(fits.reduce((a, b) => a + b, 0) / fits.length) : null;
  const posts = PEOPLE_POSITIONS.map(position => { const holder = held[position.id], term = holder ? termOf(holder, week) : null, task = holder ? tasks.find(item => item.postId === position.id) : null; return `<li class="${holder ? 'is-held' : 'is-vacant'}"><span class="ro-post-ico">${glyph(POST_ICONS[position.id] ?? 'briefcase', 18)}</span><div class="org-post-what"><strong>${esc(position.label)}</strong><small>${esc(position.note)}</small></div>${holder ? `<div class="org-post-who"><b>${esc(holder.name)}</b><small>${termText(term)}${task ? ' · ha un incarico in corso' : ''}</small></div><div class="org-post-fit">${meter(holder.fit, fitTone(holder.fit))}<b>${Math.round(holder.fit)}</b></div>` : '<em class="org-post-who">Vacante</em>'}</li>`; }).join('');
  const strong = sections.filter(item => item.vitality >= 60).length, weak = sections.filter(item => item.vitality < 40).length, mid = Math.max(0, sections.length - strong - weak);
  const bars = sections.length ? stackedBar([{ label: 'Vive', value: strong, color: '#6FAE8A' }, { label: 'In affanno', value: mid, color: '#C4A66A' }, { label: 'Spente', value: weak, color: '#C4574A' }], { label: 'Vitalità delle sezioni', height: 16, unit: '' }) : '';
  return `${part('segreteria', '4', 'Segreteria nazionale', `${filled} incarichi coperti su ${PEOPLE_POSITIONS.length}`, `<div class="org-staff"><div class="org-staff-kpis"><div><small>Incarichi coperti</small><strong>${filled}/${PEOPLE_POSITIONS.length}</strong></div><div><small>Compatibilità media</small><strong>${avg ?? '—'}</strong></div><div><small>Sezioni vive</small><strong>${strong}/${sections.length}</strong></div></div>
      <button type="button" class="primary-button" data-section-tab="persone" data-section-tab-value="incarichi">${filled < PEOPLE_POSITIONS.length ? 'Assegna gli incarichi' : 'Cambia gli incarichi'}</button>
      <ul class="org-posts">${posts}</ul>${bars ? `<div class="org-staff-sections"><h4>Come stanno le sezioni</h4>${bars}</div>` : ''}</div>`, { icon: 'briefcase', start: 'open' })}`;
}

export function renderPartyCard(state) {
  const party = state.game?.party;
  const org = party?.org;
  if (!org) return '<p class="dash-quiet">Sei indipendente: nessuna struttura alle spalle, nessuna leadership da convincere.</p>';
  const organ = organOf(party);
  const growthState = trendState(org.growth, { threshold: 0.05 });
  const tension = org.conflicts.some(item => item.intensity >= 70) ? ['crisi', 'Scontro interno'] : org.conflicts.length ? ['rischio', 'Tensioni'] : levelState(org.cohesion, { crisis: 30, risk: 45, good: 65 });
  return `<div class="dash-body"><div class="dash-number"><strong>${num(party.support, 0)}</strong><small>/100 sostegno interno</small>${stateBadge(tension[0], tension[1])}</div><p class="dash-role">${glyph('flag', 14)} ${esc(party.rankTitle)} · ${esc(organ.label)}</p><dl class="dash-facts"><div><dt>Iscritti</dt><dd>${num(org.members, 0)} ${org.growth ? `<em class="${growthState}">${signed(org.growth)}%</em>` : ''}</dd></div><div><dt>Sezioni</dt><dd>${org.sections.length}</dd></div><div><dt>Coesione</dt><dd>${num(org.cohesion, 0)}</dd></div><div><dt>${resText('Tesoreria')}</dt><dd>${euro(org.treasury.balance)}</dd></div></dl>${sparkline((org.membersHistory ?? []).slice(-12).map(item => item.members))}</div>`;
}

const REASONS = { territorio: 'Eletto nel tuo territorio', gruppo: 'Collega di gruppo', capogruppo: 'Presidente di gruppo' };
export function renderContactsPanel(state, { compact = false } = {}) {
  const contacts = state.game?.contacts ?? [];
  if (!contacts.length) return `<p class="quiet-copy">I parlamentari reali legati al tuo territorio e al tuo gruppo compariranno qui appena caricato l’archivio del Parlamento.</p>`;
  const busy = !state.game || state.game.status === 'ended' || state.game.week.ap < 1 || state.game.resources.politicalCapital < 1 || state.campaign?.status === 'active';
  const rows = [...contacts].sort((a, b) => b.relation - a.relation).slice(0, compact ? 4 : contacts.length).map(contact => {
    const [stance, label] = contactStance(contact.relation);
    const person = contact.person;
    const chamber = person.chamber === 'senato' ? 'Senato' : 'Camera';
    return `<article class="contact-card stance-${stance}"><header>${affiliationOf(person.id) ? markForPerson(person.id, 'md') : artTile(person.chamber === 'senato' ? 'dome' : 'users', stance === 'ostile' ? '#C4574A' : stance === 'alleato' ? '#4C8F6B' : '#3C7C95', 'sm')}<div><strong>${esc(person.fullName)}</strong><small>${esc(chamber)} · ${esc(person.groupName ?? 'Gruppo non indicato')}${person.circoscription ? ` · ${esc(person.circoscription)}` : ''}</small>${person.verifiedRole ? `<small class="verified-role">${glyph('shield', 12)} ${esc(person.verifiedRole)}</small>` : ''}</div></header>
      <div class="contact-relation"><span>${esc(label)}</span>${meter(contact.relation, stance === 'ostile' ? 'danger' : stance === 'alleato' ? 'good' : '')}<b>${num(contact.relation, 0)}</b></div>
      <footer><span class="badge">${esc(REASONS[contact.reason] ?? 'Contatto')}</span>${contact.cosigned?.length ? `<span class="badge">${contact.cosigned.length} firme su tue proposte</span>` : ''}${compact ? '' : `${person.sourceUrl ? `<a class="catalog-source" href="${esc(person.sourceUrl)}" target="_blank" rel="noopener noreferrer">Scheda ufficiale ↗</a>` : ''}<button class="secondary-button" data-game-activity="incontro-parlamentare" data-activity-target-value="${esc(person.id)}" ${busy ? 'disabled' : ''}>Incontra · 1 giorno · 1 cap.</button>`}</footer></article>`;
  }).join('');
  return `<div class="contact-grid ${compact ? 'is-compact' : ''}">${rows}</div><p class="parliament-note">Persone reali: nome, Camera, gruppo, circoscrizione e incarichi vengono dal dataset verificato e non sono modificati. Rapporto, firme e iniziative nei loro confronti sono simulati dal gioco.</p>`;
}
