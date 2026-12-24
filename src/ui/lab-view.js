// The control centre of the Test Lab (private TEST site only: shown when the Worker says «allowed»). It is drawn from the COMMANDS of core/test-lab.js: one panel per command with the current values,
// typed fields (number with its range, choice among the options, bounded text, date) and an «Applica» button; categories, a search box, undo of the last change and the log of the changes. Every control
// calls the store (store.labRun), which validates, calls the real engines and logs; the scenarios live on the server (account-sync labItems…).
import { esc } from './charts.js?v=20261224-12';
import { modeProfile } from '../core/game-modes.js?v=20261224-12';
import { LAB_CATEGORIES } from '../core/test-lab.js?v=20261224-12';

// The filter survives a redraw (the page is redrawn after every change).
export const labFilter = { cat: 'all', q: '' };
const normal = text => String(text ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const fieldHtml = field => {
  const value = field.value ?? '';
  if (field.type === 'select') return `<label>${esc(field.label)}<select name="${esc(field.name)}">${(field.options ?? []).map(option => `<option value="${esc(option.v)}"${String(option.v) === String(value) ? ' selected' : ''}>${esc(option.l)}</option>`).join('')}</select></label>`;
  if (field.type === 'date') return `<label>${esc(field.label)}<input name="${esc(field.name)}" type="date" value="${esc(value)}"/></label>`;
  if (field.type === 'text') return `<label>${esc(field.label)}<input name="${esc(field.name)}" maxlength="${field.max ?? 40}" value="${esc(value)}"/></label>`;
  return `<label>${esc(field.label)}<input name="${esc(field.name)}" type="number" inputmode="decimal" value="${esc(value)}" min="${field.min}" max="${field.max}" step="${field.step ?? (field.integer ? 1 : 'any')}"/></label>`;
};
const cardHtml = command => {
  const hidden = (labFilter.cat !== 'all' && command.cat !== labFilter.cat) || (labFilter.q && !normal(`${command.label} ${command.help}`).includes(normal(labFilter.q)));
  return `<section class="lab-card" data-lab-card="${esc(command.id)}" data-lab-cat="${esc(command.cat)}" data-lab-text="${esc(normal(`${command.label} ${command.help}`))}"${hidden ? ' hidden' : ''}><h3>${esc(command.label)}</h3><p>${esc(command.help)}</p>${command.reason ? `<p class="lab-reason" role="note">${esc(command.reason)}</p>` : `<div class="lab-row" data-lab-cmd-form="${esc(command.id)}">${command.fields.map(fieldHtml).join('')}</div><button type="button" class="dir-btn dir-primary" data-lab-cmd="${esc(command.id)}">Applica</button>`}</section>`;
};
const pct = value => Number.isFinite(value) ? `${Math.round(value)}` : '—';
function readouts(state) {
  const society = state.society, regime = state.regime?.meters, gov = state.parliament?.government;
  return [['Data', state.clock?.currentDate ?? '—'], ['Settimana', String(state.game?.week?.index ?? '—')], ['Fiducia', pct(society?.trust)], ['Soddisfazione', pct(society?.satisfaction)], ['Pressione', pct(state.radical?.pressure)], ['Governo', gov ? pct(gov.stability) : '—'], ['Regime', regime ? pct(regime.stability) : '—'], ['Persone', String((state.people?.people ?? []).filter(item => item.status === 'attivo').length || '—')]];
}
const tileHtml = command => `<button type="button" class="lab-tile" data-lab-cmd="${esc(command.id)}"${command.reason ? ` disabled title="${esc(command.reason)}"` : ''}><strong>${esc(command.label)}</strong><span>${esc(command.help)}</span>${command.reason ? `<em>${esc(command.reason)}</em>` : '<em>Applica ora</em>'}</button>`;
export function renderLabPage(state, access, scenarios = [], commands = [], undoDepth = 0) {
  if (!access?.allowed) return `<section class="lab-page"><p class="lab-banner" role="status">Il Test Lab esiste solo sul sito di prova privato e per gli account autorizzati dal server. ${access?.reason === 'login' ? 'Accedi con il tuo account per usarlo.' : ''}</p></section>`;
  if (!state?.game) return '<section class="lab-page"><p class="lab-banner">Crea una carriera per usare il Test Lab.</p></section>';
  const lab = state.lab, profile = modeProfile(state.career);
  const countOf = id => id === 'all' ? commands.length : commands.filter(item => item.cat === id).length;
  const chips = [['all', 'Tutto'], ...LAB_CATEGORIES].map(([id, label]) => `<button type="button" class="lab-chip${labFilter.cat === id ? ' on' : ''}" data-lab-filter="${id}" aria-pressed="${labFilter.cat === id}">${esc(label)}<i>${countOf(id)}</i></button>`).join('');
  return `<section class="lab-page" data-lab>
    <p class="lab-banner" role="status"><strong>Ambiente di prova.</strong> Ogni modifica segna la carriera come «Test Lab»: l’archivio online di produzione la rifiuta. ${lab?.active ? `Attivo · seme «${esc(lab.seed)}» · ${lab.log?.length ?? 0} modifiche.` : 'Non ancora attivato: la prima modifica lo attiva.'} Carriera: ${esc(profile.label)}.</p>
    <div class="lab-console" role="group" aria-label="Stato della simulazione">${readouts(state).map(([label, value]) => `<div class="lab-read"><span>${esc(label)}</span><b>${esc(value)}</b></div>`).join('')}</div>
    <section class="lab-recipes" aria-labelledby="lab-rec-t"><div class="lab-recipes-head"><span class="section-kicker">SITUAZIONI PRONTE</span><h2 id="lab-rec-t">Prepara una situazione e verificala subito</h2></div><div class="lab-tiles">${commands.filter(item => item.id.startsWith('preset-')).map(tileHtml).join('')}</div></section>
    <div class="lab-bar"><label class="lab-search"><span class="visually-hidden">Cerca un comando</span><input type="search" data-lab-search placeholder="Cerca: protesta, crisi, tempo, fiducia…" value="${esc(labFilter.q)}" autocomplete="off"/></label><div class="lab-chips" role="group" aria-label="Categorie">${chips}</div><button type="button" class="dir-btn" data-lab-undo${undoDepth ? '' : ' disabled'}>Annulla l’ultima modifica${undoDepth ? ` (${undoDepth})` : ''}</button></div>
    <p class="lab-empty" data-lab-empty hidden>Nessun comando corrisponde alla ricerca.</p>
    <div class="lab-grid">
      ${commands.map(cardHtml).join('')}
      <section class="lab-card" data-lab-cat="tempo" data-lab-card="scenari" data-lab-text="scenari salvati salva clona ripristina elimina"><h3>Scenari salvati</h3><p>Salva lo stato (con il seme) sul server di prova, ripristinalo, clonalo o eliminalo: ogni scenario riparte uguale e si può ripetere con lo stesso seme.</p><div class="lab-row"><label>Nome<input name="scenarioName" maxlength="60" placeholder="es. crisi-al-quarto-anno"/></label><button type="button" class="dir-btn dir-primary" data-lab-save>Salva lo stato</button></div>${scenarios.length ? `<ul class="rg-log">${scenarios.map(item => `<li><span>${esc(item.meta?.label ?? item.id)}</span><span><button type="button" class="dir-btn dir-small" data-lab-load="${esc(item.id)}">Ripristina</button> <button type="button" class="dir-btn dir-small" data-lab-clone="${esc(item.id)}">Clona</button> <button type="button" class="dir-btn dir-small" data-lab-delete="${esc(item.id)}" aria-label="Elimina ${esc(item.meta?.label ?? item.id)}">×</button></span></li>`).join('')}</ul>` : '<p class="quiet-copy">Nessuno scenario salvato sul server di prova.</p>'}</section>
      <section class="lab-card" data-lab-cat="carriera" data-lab-card="director" data-lab-text="director mode scene registrazione video"><h3>Director Mode</h3><p>Prepara scene promozionali, con vista pulita per la registrazione dello schermo.</p><button type="button" class="dir-btn dir-primary" data-lab-director>Apri lo studio</button></section>
      ${lab?.log?.length ? `<section class="lab-card" data-lab-cat="tempo" data-lab-card="registro" data-lab-text="registro delle modifiche log"><h3>Registro delle modifiche</h3><ul class="rg-log">${lab.log.slice(-12).reverse().map(item => `<li><time>${esc(item.at ?? '')}</time><span>${esc(item.text)}</span></li>`).join('')}</ul></section>` : ''}
    </div><p class="lab-out" data-lab-out role="status" hidden></p>
    <section class="lab-term" aria-label="Console delle modifiche"><header><span>console</span><b>${lab?.active ? `seme ${esc(lab.seed)}` : 'inattiva'}</b><b>${commands.length} comandi</b><b>annullabili ${undoDepth}</b></header><ol>${(lab?.log ?? []).slice(-8).map(item => `<li><time>${esc(item.at ?? '')}</time> <span>${esc(item.text)}</span></li>`).join('') || '<li><span>Nessuna modifica: scegli un comando o una situazione pronta.</span></li>'}</ol></section></section>`;
}
// Applies the search and the category to the cards already drawn (no redraw: the box keeps the focus).
export function applyLabFilter(root) {
  let shown = 0;
  for (const card of root.querySelectorAll('[data-lab-card]')) {
    const hidden = (labFilter.cat !== 'all' && card.dataset.labCat !== labFilter.cat) || (labFilter.q && !card.dataset.labText.includes(normal(labFilter.q)));
    card.hidden = Boolean(hidden); if (!hidden) shown++;
  }
  for (const chip of root.querySelectorAll('[data-lab-filter]')) { const on = chip.dataset.labFilter === labFilter.cat; chip.classList.toggle('on', on); chip.setAttribute('aria-pressed', String(on)); }
  const empty = root.querySelector('[data-lab-empty]'); if (empty) empty.hidden = shown > 0;
}
