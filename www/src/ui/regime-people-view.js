// The organisations of a regime as a page of its own (the court, the dynasty, the apparatus, the party of the regime, the commands…): each one a card with its identity, its influence, its loyalty and its
// resources, and its people with their ambition, bond, grievance, memory and the actions the role of the player allows. Nothing here computes: it draws store.regimeOrgsView().
import { resText } from './visuals.js?v=20261225-9';
import { esc } from './charts.js?v=20261225-9';
import { playerOf } from './candidacy-cards.js?v=20261225-9';
import { face, facePlate, titleFor } from './regime-faces.js?v=20261225-9';
import { ROLE_POWER_TEXT } from '../core/mode-matrix.js?v=20261225-9';

const clamp = value => Math.max(0, Math.min(100, Number(value) || 0));
const gauge = (value, tone = '') => `<span class="pp-gauge ${tone}" role="img" aria-label="${Math.round(value)} su 100"><i data-grow style="width:${clamp(value)}%"></i></span>`;
const price = action => action.cost ? `${action.cost} capitale politico` : 'Gratuita';
const act = (id, action) => `<button type="button" class="pp-act${action.cost ? '' : ' is-free'}" data-regime-org-act="${esc(`${id}|${action.id}`)}"${action.available ? '' : ' disabled'}${action.reason ? ` title="${esc(action.reason)}"` : ''}><span>${esc(action.label)}</span><small>${action.available ? resText(price(action)) : esc(action.reason)}</small></button>`;
const person = member => ({ id: member.id, name: member.name, gender: member.gender, title: member.title, age: member.age });
function memberCard(member, leads = false) {
  const open = member.actions.filter(item => item.available), shut = member.actions.filter(item => !item.available), who = person(member);
  return `<article class="rp-member${member.hostile ? ' is-hostile' : ''}" data-regime-person="${esc(member.id)}">
    <header>${face(who, { size: 76 })}<div><h4 data-no-translate>${esc(member.name)}</h4><p>${esc(titleFor(who))}${leads ? ', guida il gruppo' : ''}</p><small>${Math.floor(member.age)} anni${member.hostile ? '. Lavora contro di te' : ''}${member.watched ? '. Sorvegliato' : ''}</small></div></header>
    <dl class="rp-lines"><div><dt>Fedeltà</dt><dd>${gauge(member.bond)}<b>${member.bond}</b></dd></div><div><dt>Influenza</dt><dd>${gauge(member.influence)}<b>${member.influence}</b></dd></div><div><dt>Rancore</dt><dd>${gauge(member.grievance, 'is-bad')}<b>${member.grievance}</b></dd></div><div class="is-wide"><dt>${esc(member.ambition)}</dt><dd>${gauge(member.progress, 'is-progress')}</dd></div></dl>
    ${member.memory.length ? `<details class="pp-more"><summary>Che cosa ricorda</summary><ul class="pp-memory">${member.memory.map(item => `<li class="is-${esc(item.tone)}">${esc(item.text)}</li>`).join('')}</ul></details>` : ''}
    <div class="rp-acts">${open.map(item => act(member.id, item)).join('')}</div>${shut.length ? `<details class="pp-more"><summary>Non ora (${shut.length})</summary><p class="pp-blocked">${shut.map(item => `<span><b>${esc(item.label)}</b> <small>${esc(item.reason ?? '')}</small></span>`).join('')}</p></details>` : ''}</article>`;
}
function orgCard(org) {
  const leader = org.members.find(member => member.name === org.leader?.name);
  return `<section class="rp-org${org.hostile ? ' is-hostile' : ''}" data-regime-org="${esc(org.id)}" aria-labelledby="rp-${esc(org.id)}">
    <header class="rp-head"><div><h3 id="rp-${esc(org.id)}">${esc(org.label)}</h3><p>${esc(org.text)}</p></div>
      <dl class="rp-stats"><div><dt>Influenza</dt><dd>${gauge(org.influence)}<b>${org.influence}</b></dd></div><div><dt>Lealtà</dt><dd>${gauge(org.loyalty, org.hostile ? 'is-bad' : '')}<b>${org.loyalty}</b></dd></div><div><dt>Risorse</dt><dd>${gauge(org.resources)}<b>${org.resources}</b></dd></div></dl></header>
    <div class="rp-people">${org.members.map(member => memberCard(member, member === leader)).join('')}</div></section>`;
}
// One organisation at a time, chosen by its name: how much it weighs is on the tab.
export function renderRegimePeople(state, view, { views = {} } = {}) {
  if (!view || !view.orgs.length) return `<section class="pp-empty"><p>Sotto questo ordinamento non ci sono organizzazioni da guidare. Le persone compaiono con la prima settimana di gioco.</p></section>`;
  const picked = view.orgs.find(org => org.id === views.filters?.['regime-org']) ?? view.orgs[0], everyone = view.orgs.flatMap(org => org.members), near = everyone.filter(member => !member.hostile).length;
  const closed = view.closed.length ? `<p class="pp-quiet">Organismi che non esistono più con la forma attuale: ${view.closed.map(item => esc(item.label)).join(', ')}. Le loro persone restano nella memoria del regime.</p>` : '';
  const caps = view.caps.length ? '' : '<p class="pp-quiet">Il tuo ruolo non ti dà potere diretto su queste persone: puoi soltanto ascoltarle.</p>';
  const tabs = `<nav class="rp-tabs" role="tablist" aria-label="Organizzazioni">${view.orgs.map(org => `<button type="button" role="tab" class="${org === picked ? 'is-on' : ''}${org.hostile ? ' is-hostile' : ''}" aria-selected="${org === picked}" data-view-filter="regime-org" data-view-filter-value="${esc(org.id)}"><b>${esc(org.label)}</b>${gauge(org.influence)}<small>influenza ${org.influence}, lealtà ${org.loyalty}</small></button>`).join('')}</nav>`;
  return `<div class="pp-page rp-page">${caps}<p class="rp-count">${everyone.length} persone in ${view.orgs.length} organizzazioni. ${near} stanno dalla parte del potere.</p>${tabs}${orgCard(picked)}${closed}${view.log.length ? `<section><h3>Novità</h3><ul class="pp-log">${view.log.map(item => `<li>${esc(item.text)}</li>`).join('')}</ul></section>` : ''}</div>`;
}

// ---------- the institutions of a regime with no Parliament and no Government of a republic: the summit, the apparatus, the assembly (when it exists) ----------
const POWERS = ROLE_POWER_TEXT;
const bar = value => gauge(value);
function metersBlock(view) {
  return `<section class="rg-balance rp-meters"><span class="section-kicker">LA TENUTA DEL REGIME</span><dl class="rp-stats">${view.meters.map(item => `<div><dt>${esc(item.label)}</dt><dd>${bar(item.value)}<b>${item.value}</b></dd></div>`).join('')}</dl></section>`;
}
// The assembly the regime allows (400 seats, filled by the last consultation): who sits there.
const assemblyBar = assembly => { if (!assembly) return ''; const rows = [['regime', 'Lista del regime'], ['opposition', 'Opposizione ammessa'], ['others', 'Altri']], total = rows.reduce((sum, [key]) => sum + (assembly[key] ?? 0), 0) || 1; return `<figure class="rp-seats"><div>${rows.map(([key]) => `<i data-side="${key}" style="flex:${assembly[key] ?? 0}"></i>`).join('')}</div><figcaption>${rows.map(([key, label]) => `<span><i data-side="${key}"></i>${label} <b>${assembly[key] ?? 0}</b></span>`).join('')}<span>${total} seggi, dal ${esc(assembly.since ?? '')}</span></figcaption></figure>`; };
export function renderRegimeInstitution(state, page, view, orgs) {
  if (!view) return '<section class="hq-panel"><p class="quiet-copy">Questa carriera non ha un regime.</p></section>';
  const regime = state.regime ?? {};
  const caps = orgs?.caps ?? [];
  const link = (nav, text) => `<button type="button" class="secondary-button" data-nav="${esc(nav)}">${esc(text)}</button>`;
  if (page === 'quirinale') {
    const head = regime.head, heir = regime.heir;
    const powers = caps.length ? caps.filter(cap => POWERS[cap]).map(cap => `<li>${esc(POWERS[cap])}</li>`).join('') : '<li>Nessun potere formale: il tuo ruolo non ti dà un posto nel vertice.</li>';
    return `<div class="pp-page rp-page"><section class="rp-org"><header class="rp-head"><div><div class="rf-row">${head ? facePlate({ ...head, gender: head.gender ?? (head.player ? playerOf(state)?.gender : null), id: `vertice|${head.name}` }, { size: 92, crown: Boolean(regime.house), player: head.player ? playerOf(state) : null, note: `${Math.floor(head.age)} anni` }) : ''}${heir ? facePlate({ ...heir, gender: heir.gender ?? (heir.player ? playerOf(state)?.gender : null), id: `erede|${heir.name}`, title: 'Principe ereditario' }, { size: 92, player: heir.player ? playerOf(state) : null, note: `${Math.floor(heir.age)} anni` }) : ''}</div><p>${regime.house ? `Casa regnante: ${esc(regime.house)}. ` : ''}${head ? `${Math.floor(head.age)} anni, salute ${Math.round(head.health)}%, gradimento ${Math.round(head.approval)}%.` : ''}</p></div></header>
      <div><h3>Che cosa puoi fare con il tuo ruolo</h3><ul class="rp-powers">${powers}</ul></div>
      <div class="rp-links">${link('regime', 'Decisioni e azioni del regime')}${link('persone', 'Chi ti circonda')}</div></section>${metersBlock(view)}</div>`;
  }
  if (page === 'governo') {
    const ranking = (orgs?.orgs ?? []).slice().sort((a, b) => b.influence - a.influence);
    return `<div class="pp-page rp-page"><section class="rp-org"><header class="rp-head"><div><h3>Chi esegue e chi rallenta</h3><p>Sotto questo ordinamento non c’è un Governo che risponde a una maggioranza: ministeri e apparati eseguono la linea del vertice, finché sono leali.</p></div></header>
      <ul class="rg-org-tree">${view.institutions.map(item => `<li class="rg-org-tile"><strong>${esc(item.label)}</strong>${gauge(item.value)}<b class="rg-org-num">${item.value}</b><small>${esc(item.note)}</small></li>`).join('')}</ul>
      ${ranking.length ? `<div><h3>Chi li guida</h3><ul class="rp-chiefs">${ranking.map(org => { const chief = org.members.find(member => member.name === org.leader?.name); return `<li>${chief ? facePlate(person(chief), { size: 64 }) : ''}<div><b>${esc(org.label)}</b><small>influenza ${org.influence}, lealtà ${org.loyalty}</small>${gauge(org.influence)}</div></li>`; }).join('')}</ul></div>` : ''}
      ${view.decision ? `<p class="rg-note"><b>Decisione aperta:</b> ${esc(view.decision.title)} (${view.decision.weeksLeft} settimane)</p>` : ''}
      <div class="rp-links">${link('regime', 'Decidi sul regime')}${link('persone', 'Le organizzazioni')}</div></section></div>`;
  }
  // parlamento: the assembly, if the form has one, is a facade; otherwise there is none
  const rules = state.regime?.form === 'regime-autoritario' ? 'Le elezioni sono controllate dal regime e l’assemblea registra le sue decisioni.' : 'Non c’è un’assemblea che vota le leggi: decide il vertice, e le sue decisioni sono nel registro del regime.';
  return `<div class="pp-page rp-page"><section class="rp-org"><header class="rp-head"><div><h3>${view.assembly ? 'Un’assemblea che non decide' : 'Nessun voto che conti'}</h3><p>${esc(rules)}</p></div></header>${assemblyBar(view.assembly)}
    ${view.log?.length ? `<ul class="rg-log">${view.log.slice(0, 6).map(item => `<li><time>${esc(item.date ?? '')}</time><span>${esc(item.text)}</span></li>`).join('')}</ul>` : '<p class="quiet-copy">Nessun atto recente.</p>'}
    <div class="rp-links">${link('regime', 'Apri la pagina dell’ordinamento')}${link('governo', 'Governo e apparati')}</div></section></div>`;
}
