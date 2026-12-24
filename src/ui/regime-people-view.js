// The organisations of a regime as a page of its own (the court, the dynasty, the apparatus, the party of the regime, the commands…): each one a card with its identity, its influence, its loyalty and its
// resources, and its people with their ambition, bond, grievance, memory and the actions the role of the player allows. Nothing here computes: it draws store.regimeOrgsView().
import { esc } from './charts.js?v=20261224-13';
import { ROLE_POWER_TEXT } from '../core/mode-matrix.js?v=20261224-13';

const clamp = value => Math.max(0, Math.min(100, Number(value) || 0));
const gauge = (value, tone = '') => `<span class="pp-gauge ${tone}" role="img" aria-label="${Math.round(value)} su 100"><i data-grow style="width:${clamp(value)}%"></i></span>`;
const price = action => action.cost ? `${action.cost} capitale politico` : 'Gratuita';
const act = (id, action) => `<button type="button" class="pp-act${action.cost ? '' : ' is-free'}" data-regime-org-act="${esc(`${id}|${action.id}`)}"${action.available ? '' : ' disabled'}${action.reason ? ` title="${esc(action.reason)}"` : ''}><span>${esc(action.label)}</span><small>${esc(action.available ? price(action) : action.reason)}</small></button>`;
function memberCard(member) {
  const open = member.actions.filter(item => item.available), shut = member.actions.filter(item => !item.available);
  return `<article class="pp-card pp-member${member.hostile ? ' is-hostile' : ''}" data-regime-person="${esc(member.id)}">
    <header><span class="pp-role">${esc(member.title)}</span><h4>${esc(member.name)}</h4><p>${member.age} anni${member.hostile ? ' · lavora contro di te' : ''}${member.watched ? ' · sorvegliato' : ''}</p></header>
    <p class="pp-ambition"><span>Ambizione</span> ${esc(member.ambition)}</p>${gauge(member.progress, 'is-progress')}
    <dl class="pp-meters"><div><dt>Influenza</dt><dd>${gauge(member.influence)}<b>${member.influence}</b></dd></div><div><dt>Fedeltà</dt><dd>${gauge(member.bond)}<b>${member.bond}</b></dd></div><div><dt>Rancore</dt><dd>${gauge(member.grievance, 'is-bad')}<b>${member.grievance}</b></dd></div></dl>
    ${member.memory.length ? `<details class="pp-more"><summary>Che cosa ricorda</summary><ul class="pp-memory">${member.memory.map(item => `<li class="is-${esc(item.tone)}">${esc(item.text)}</li>`).join('')}</ul></details>` : ''}
    <div class="pp-actions">${open.map(item => act(member.id, item)).join('')}</div>${shut.length ? `<details class="pp-more"><summary>Non ora (${shut.length})</summary><p class="pp-blocked">${shut.map(item => `<span><b>${esc(item.label)}</b> <small>${esc(item.reason ?? '')}</small></span>`).join('')}</p></details>` : ''}</article>`;
}
function orgCard(org) {
  return `<section class="rp-org${org.hostile ? ' is-hostile' : ''}" data-regime-org="${esc(org.id)}" aria-labelledby="rp-${esc(org.id)}">
    <header class="rp-head"><div><span class="section-kicker">${org.hostile ? 'FUORI DAL POTERE' : 'ORGANIZZAZIONE'}</span><h3 id="rp-${esc(org.id)}">${esc(org.label)}</h3><p>${esc(org.text)}</p></div>
      <dl class="rp-stats"><div><dt>Influenza</dt><dd>${gauge(org.influence)}<b>${org.influence}</b></dd></div><div><dt>Lealtà</dt><dd>${gauge(org.loyalty, org.hostile ? 'is-bad' : '')}<b>${org.loyalty}</b></dd></div><div><dt>Risorse</dt><dd>${gauge(org.resources)}<b>${org.resources}</b></dd></div></dl></header>
    ${org.leader ? `<p class="rp-leader"><span>Guida</span> <b>${esc(org.leader.name)}</b> <em>${esc(org.leader.title)}</em></p>` : ''}
    <div class="pp-grid">${org.members.map(memberCard).join('')}</div></section>`;
}
export function renderRegimePeople(state, view) {
  if (!view || !view.orgs.length) return `<section class="pp-empty"><p>Sotto questo ordinamento non ci sono organizzazioni da guidare. Le persone compaiono con la prima settimana di gioco.</p></section>`;
  const closed = view.closed.length ? `<p class="pp-quiet">Organismi che non esistono più con la forma attuale: ${view.closed.map(item => esc(item.label)).join(' · ')}. Le loro persone restano nella memoria del regime.</p>` : '';
  const caps = view.caps.length ? '' : '<p class="pp-quiet">Il tuo ruolo non ti dà potere diretto su queste persone: puoi soltanto ascoltarle.</p>';
  return `<div class="pp-page rp-page">${caps}${view.orgs.map(orgCard).join('')}${closed}${view.log.length ? `<section><span class="section-kicker">NOVITÀ</span><ul class="pp-log">${view.log.map(item => `<li>${esc(item.text)}</li>`).join('')}</ul></section>` : ''}</div>`;
}

// ---------- the institutions of a regime with no Parliament and no Government of a republic: the summit, the apparatus, the assembly (when it exists) ----------
const POWERS = ROLE_POWER_TEXT;
const bar = value => gauge(value);
function metersBlock(view) {
  return `<section class="rg-balance rp-meters"><span class="section-kicker">LA TENUTA DEL REGIME</span><dl class="rp-stats">${view.meters.map(item => `<div><dt>${esc(item.label)}</dt><dd>${bar(item.value)}<b>${item.value}</b></dd></div>`).join('')}</dl></section>`;
}
export function renderRegimeInstitution(state, page, view, orgs) {
  if (!view) return '<section class="hq-panel"><p class="quiet-copy">Questa carriera non ha un regime.</p></section>';
  const regime = state.regime ?? {};
  const caps = orgs?.caps ?? [];
  const link = (nav, text) => `<button type="button" class="secondary-button" data-nav="${esc(nav)}">${esc(text)}</button>`;
  if (page === 'quirinale') {
    const head = regime.head, heir = regime.heir;
    const powers = caps.length ? caps.filter(cap => POWERS[cap]).map(cap => `<li>${esc(POWERS[cap])}</li>`).join('') : '<li>Nessun potere formale: il tuo ruolo non ti dà un posto nel vertice.</li>';
    return `<div class="pp-page rp-page"><section class="rp-org"><header class="rp-head"><div><span class="section-kicker">${esc((view.roleLabel ?? 'IL VERTICE').toUpperCase())}</span><h3>${head ? `${esc(head.title)} ${esc(head.name)}` : 'Il vertice'}</h3><p>${regime.house ? `Casa regnante: ${esc(regime.house)}. ` : ''}${head ? `${Math.floor(head.age)} anni, salute ${Math.round(head.health)}%, gradimento ${Math.round(head.approval)}%.` : ''}</p></div></header>
      ${heir ? `<p class="rp-leader"><span>Erede</span> <b>${esc(heir.name)}</b>, ${Math.floor(heir.age)} anni, gradimento ${Math.round(heir.approval)}%</p>` : ''}
      <div><span class="section-kicker">CHE COSA PUOI FARE CON IL TUO RUOLO</span><ul class="rp-powers">${powers}</ul></div>
      <div class="rp-links">${link('regime', 'Decisioni e azioni del regime')}${link('persone', 'Chi ti circonda')}</div></section>${metersBlock(view)}</div>`;
  }
  if (page === 'governo') {
    const ranking = (orgs?.orgs ?? []).slice().sort((a, b) => b.influence - a.influence);
    return `<div class="pp-page rp-page"><section class="rp-org"><header class="rp-head"><div><span class="section-kicker">APPARATI E AMMINISTRAZIONE</span><h3>Chi esegue e chi rallenta</h3><p>Sotto questo ordinamento non c’è un Governo che risponde a una maggioranza: ministeri e apparati eseguono la linea del vertice, finché sono leali.</p></div></header>
      <ul class="rg-org-tree">${view.institutions.map(item => `<li class="rg-org-tile"><strong>${esc(item.label)}</strong>${gauge(item.value)}<b class="rg-org-num">${item.value}</b><small>${esc(item.note)}</small></li>`).join('')}</ul>
      ${ranking.length ? `<div><span class="section-kicker">PER INFLUENZA</span><ol class="rp-rank">${ranking.map(org => `<li><b>${esc(org.label)}</b><span>influenza ${org.influence} · lealtà ${org.loyalty}</span></li>`).join('')}</ol></div>` : ''}
      ${view.decision ? `<p class="rg-note"><b>Decisione aperta:</b> ${esc(view.decision.title)} (${view.decision.weeksLeft} settimane)</p>` : ''}
      <div class="rp-links">${link('regime', 'Decidi sul regime')}${link('persone', 'Le organizzazioni')}</div></section></div>`;
  }
  // parlamento: the assembly, if the form has one, is a facade; otherwise there is none
  const rules = state.regime?.form === 'regime-autoritario' ? 'Le elezioni sono controllate dal regime e l’assemblea registra le sue decisioni.' : 'Non c’è un’assemblea che vota le leggi: decide il vertice, e le sue decisioni sono nel registro del regime.';
  return `<div class="pp-page rp-page"><section class="rp-org"><header class="rp-head"><div><span class="section-kicker">L’ASSEMBLEA</span><h3>Nessun voto che conti</h3><p>${esc(rules)}</p></div></header>
    ${view.log?.length ? `<ul class="rg-log">${view.log.slice(0, 6).map(item => `<li><time>${esc(item.date ?? '')}</time><span>${esc(item.text)}</span></li>`).join('')}</ul>` : '<p class="quiet-copy">Nessun atto recente.</p>'}
    <div class="rp-links">${link('regime', 'Apri la pagina dell’ordinamento')}${link('governo', 'Governo e apparati')}</div></section></div>`;
}
