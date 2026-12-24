// «Salva»: the dialog that gives a save its name, an optional note and its place (the running game, a copy apart, or one of the copies of the same career). It says what happened as the store and the queue of the online
// saves report it: no success before the browser confirmed the write, no «online» before the server answered. The automatic saves of the game never open it. Loaded the first time it is opened.
import { avatarSvg } from './avatar-svg.js?v=20261224-11';
import { glyph } from './visuals.js?v=20261224-11';
import { esc } from './chart-base.js?v=20261224-11';
import { formatDate } from '../core/time.js?v=20261224-11';
import { cleanLabel, SAVE_NAME_MAX, SAVE_NOTE_MAX } from '../core/store.js?v=20261224-11';

const english = () => /^en/i.test(globalThis.document?.documentElement?.lang ?? '');
const realNow = at => new Intl.DateTimeFormat(english() ? 'en-GB' : 'it-IT', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(new Date(at));
const ONLINE_WAIT = 9000;
const same = (a, b) => String(a ?? '').trim().toLocaleLowerCase('it') === String(b ?? '').trim().toLocaleLowerCase('it');
// «Nome», «Nome (2)», «Nome (3)»: the first one still free among the copies.
export function freeName(name, taken) {
  if (!taken.some(item => same(item, name))) return name;
  const base = name.replace(/\s\(\d+\)$/, '').slice(0, SAVE_NAME_MAX - 5);
  for (let n = 2; ; n += 1) if (!taken.some(item => same(item, `${base} (${n})`))) return `${base} (${n})`;
}

export function createSaveDialog({ snapshot, labelNow, saveCurrent, saveCopy, pushOnline = async () => {}, online = () => null, onClose = () => {}, sound = () => {}, doc = globalThis.document }) {
  let host = null, lastFocus = null, view = null, timer = null;
  const defaultName = snap => snap.meta.title ?? `${snap.meta.player} · settimana ${snap.meta.week}`;
  const row = (label, value) => (value ? `<div><dt>${label}</dt><dd>${esc(value)}</dd></div>` : '');
  function choices(snap) {
    const full = snap.used >= snap.limit, free = snap.limit - snap.used;
    const option = (value, title, text, disabled = false) => `<label class="sv-choice${view.target === value ? ' is-on' : ''}${disabled ? ' is-off' : ''}"><input type="radio" name="target" value="${esc(value)}" ${view.target === value ? 'checked' : ''} ${disabled ? 'disabled' : ''}/><span><b>${title}</b><small>${text}</small></span></label>`;
    return `<fieldset class="sv-where"><legend>Dove</legend>
      ${option('current', 'Aggiorna la partita in corso', `${esc(snap.lastSaved || 'Non ancora salvata')}${snap.linked ? '<span class="sv-dot"> · </span><span>va anche online</span>' : ''}`)}
      ${option('new', 'Crea una copia separata', full ? `Hai usato tutti i ${snap.limit} posti: sostituisci una copia o eliminane una da «Carica partita».` : `Resta su questo dispositivo. Posti liberi: ${free} su ${snap.limit}.`, full)}
      ${snap.mine.map(slot => option(slot.id, `Sostituisci «<span data-no-translate>${esc(slot.name)}</span>»`, `Settimana ${esc(slot.week)} · salvata il ${esc(realNow(slot.savedAt))}`)).join('')}</fieldset>`;
  }
  function form(snap) {
    const m = snap.meta;
    return `<form class="sv-form" novalidate>
      <div class="sv-summary"><span class="sv-face" aria-hidden="true">${snap.avatar ? avatarSvg(snap.avatar, { size: 76, label: '' }) : glyph('user', 34)}</span><dl>${row('Carriera', m.player)}${row('Incarico', m.role ?? 'Senza incarico')}${row('Territorio', m.territory)}${row('Nel gioco', `Settimana ${m.week} · ${formatDate(m.gameDate)}`)}${row('Oggi', realNow(Date.now()))}</dl></div>
      <label class="sv-field"><span>Nome</span><input name="name" type="text" maxlength="${SAVE_NAME_MAX}" autocomplete="off" value="${esc(view.name)}" aria-describedby="sv-name-error" ${view.nameError ? 'aria-invalid="true"' : ''}/></label>
      <p class="sv-error" id="sv-name-error" role="alert">${esc(view.nameError ?? '')}</p>
      <label class="sv-field"><span>Nota <i>facoltativa</i></span><textarea name="note" rows="2" maxlength="${SAVE_NOTE_MAX}">${esc(view.note)}</textarea><small class="sv-count" aria-hidden="true">${view.note.length}/${SAVE_NOTE_MAX}</small></label>
      ${choices(snap)}
      ${view.error ? `<p class="sv-alert" role="alert">${glyph('alert', 16)}<span>${esc(view.error)}</span></p>` : ''}
      <footer><button type="button" class="secondary-button" data-save-close>Annulla</button><button type="submit" class="primary-button">${view.error ? 'Riprova' : 'Salva'}</button></footer></form>`;
  }
  const replaceStep = snap => { const slot = snap.mine.find(item => item.id === view.target); return `<div class="sv-step" role="alertdialog" aria-labelledby="sv-replace-h"><span class="sv-mark is-warn">${glyph('alert', 26)}</span><h3 id="sv-replace-h">Sostituire «<span data-no-translate>${esc(slot?.name ?? '')}</span>»?</h3>
    <div class="sv-compare"><div><small>Ora nella copia</small><b>Settimana ${esc(slot?.week ?? '')}</b><span>${esc(slot ? formatDate(slot.gameDate) : '')}</span></div>${glyph('steady', 22)}<div><small>Diventa</small><b>Settimana ${esc(snap.meta.week)}</b><span>${esc(formatDate(snap.meta.gameDate))}</span></div></div>
    <p>La copia di prima passa tra le copie di sicurezza di questo dispositivo, da dove puoi ripristinarla.</p><footer><button type="button" class="secondary-button" data-save-back>Indietro</button><button type="button" class="primary-button" data-save-replace>Sostituisci</button></footer></div>`; };
  const working = () => `<div class="sv-step" role="status"><span class="sv-mark is-busy">${glyph('clock', 26)}</span><h3>Salvataggio in corso…</h3><p>Non chiudere la pagina.</p></div>`;
  function done() {
    const o = view.online, tone = o?.kind === 'synced' ? 'ok' : ['conflict', 'error'].includes(o?.kind) ? 'bad' : 'wait';
    const line = (ok, title, text) => `<li class="is-${ok}">${glyph(ok === 'ok' ? 'shield' : ok === 'bad' ? 'alert' : 'clock', 18)}<span><b>${title}</b>${text ? `<small>${esc(text)}</small>` : ''}</span></li>`;
    return `<div class="sv-step" role="status"><span class="sv-mark is-ok">${glyph('shield', 26)}</span><h3>Salvata</h3><p class="sv-name" data-no-translate>${esc(view.name)}</p><ul class="sv-results">${line('ok', 'Su questo dispositivo', view.target === 'current' ? 'Partita in corso aggiornata' : 'Copia separata pronta in «Carica partita»')}
      ${view.target !== 'current' ? '' : view.pushing ? line('wait', 'Online', 'Invio in corso…') : o ? line(tone, esc(o.kind === 'synced' ? 'Online' : o.label), o.kind === 'synced' ? 'Copia aggiornata sul tuo account' : o.detail) : ''}</ul><footer><button type="button" class="primary-button" data-save-close>Chiudi</button></footer></div>`;
  }
  function draw({ focus = null } = {}) {
    const snap = view.snap;
    host.innerHTML = `<section class="sv-dialog" role="dialog" aria-modal="true" aria-labelledby="sv-title" tabindex="-1"><header><h2 id="sv-title">Salva la carriera</h2><button type="button" class="sv-close" data-save-close aria-label="Chiudi" ${view.step === 'work' ? 'disabled' : ''}>×</button></header>${view.step === 'form' ? form(snap) : view.step === 'replace' ? replaceStep(snap) : view.step === 'work' ? working() : done()}</section>`;
    (focus ? host.querySelector(focus) : host.querySelector('.sv-dialog'))?.focus({ preventScroll: true });
  }
  const read = () => { const f = host.querySelector('.sv-form'); if (!f) return; view.name = f.elements.name.value; view.note = f.elements.note.value; };
  async function run() {
    const label = cleanLabel(view); view.name = label.name; view.note = label.note ?? ''; view.step = 'work'; view.error = null; draw();
    let result;
    const chosen = view;
    try { if (view.target === 'current') { labelNow(label); result = await saveCurrent(); } else result = await saveCopy({ ...label, id: view.target === 'new' ? null : view.target }); }
    catch (error) { result = { ok: false, error: error?.message }; }
    if (view !== chosen) return;
    if (!result.ok) { view.step = 'form'; view.snap = snapshot(); view.error = `Salvataggio non riuscito: ${result.error ?? 'riprova'}`; draw({ focus: '.sv-alert' }); return; }
    sound('success'); view.step = 'done'; view.online = online(); view.pushing = view.target === 'current' && view.snap.linked; draw({ focus: '[data-save-close].primary-button' });
    if (view.pushing) {
      await Promise.race([Promise.resolve(pushOnline()).catch(() => {}), new Promise(resolve => { setTimeout(resolve, ONLINE_WAIT); })]);
      if (view !== chosen || host.hidden) return;
      view.pushing = false; view.online = online(); draw({ focus: '[data-save-close].primary-button' });
    }
    // everything went well: the dialog leaves by itself; a conflict, an error or a wait stays on screen until it is read
    if (!view.online || view.target !== 'current' || ['synced', 'local', 'unlinked'].includes(view.online.kind)) timer = setTimeout(close, 2600);
  }
  function submit() {
    read();
    const label = cleanLabel(view), others = view.snap.slots.filter(slot => slot.id !== view.target).map(slot => slot.name);
    view.nameError = null;
    if (!label.name) { view.nameError = 'Scrivi un nome per questo salvataggio.'; draw({ focus: 'input[name="name"]' }); return; }
    if (view.target !== 'current' && others.some(item => same(item, label.name))) { view.name = freeName(label.name, others); view.nameError = 'Hai già una copia con questo nome: ne proponiamo uno diverso.'; draw({ focus: 'input[name="name"]' }); return; }
    if (view.snap.mine.some(slot => slot.id === view.target)) { view.step = 'replace'; draw({ focus: '[data-save-back]' }); return; }
    void run();
  }
  function ensure() {
    if (host) return;
    host = doc.createElement('div'); host.className = 'sv-overlay'; host.hidden = true;
    host.addEventListener('submit', event => { event.preventDefault(); submit(); });
    host.addEventListener('click', event => {
      const t = event.target;
      if (view.step === 'work') return;
      if (t === host || t.closest('[data-save-close]')) return close();
      if (t.closest('[data-save-back]')) { view.step = 'form'; return draw({ focus: 'input[name="target"]:checked' }); }
      if (t.closest('[data-save-replace]')) return void run();
    });
    host.addEventListener('change', event => { if (event.target.name !== 'target') return; read(); const before = view.target; view.target = event.target.value; const slot = view.snap.mine.find(item => item.id === view.target), old = view.snap.mine.find(item => item.id === before), untouched = view.name === (old?.name ?? defaultName(view.snap)); if (untouched) { view.name = slot?.name ?? defaultName(view.snap); view.note = slot ? slot.note ?? '' : view.note; } view.nameError = null; draw({ focus: 'input[name="target"]:checked' }); });
    host.addEventListener('input', event => { if (event.target.name === 'note') host.querySelector('.sv-count').textContent = `${event.target.value.length}/${SAVE_NOTE_MAX}`; });
    host.addEventListener('keydown', event => {
      event.stopPropagation();
      if (event.key === 'Escape' && view.step !== 'work') return close();
      if (event.key !== 'Tab') return;
      const items = [...host.querySelectorAll('button:not([disabled]), input:not([disabled]), textarea')].filter(item => item.offsetParent !== null); if (!items.length) return;
      if (event.shiftKey && doc.activeElement === items[0]) { event.preventDefault(); items.at(-1).focus(); } else if (!event.shiftKey && doc.activeElement === items.at(-1)) { event.preventDefault(); items[0].focus(); }
    });
    doc.body.append(host);
  }
  function open(target = 'current') {
    ensure(); clearTimeout(timer);
    const snap = snapshot(), full = snap.used >= snap.limit;
    view = { step: 'form', snap, target: target === 'new' && full ? (snap.mine[0]?.id ?? 'current') : target, name: defaultName(snap), note: snap.meta.note ?? '', nameError: null, error: null, online: null, pushing: false };
    lastFocus = doc.activeElement; host.hidden = false; doc.documentElement.classList.add('shop-open');
    draw({ focus: 'input[name="name"]' }); host.querySelector('input[name="name"]').select();
  }
  function close() {
    clearTimeout(timer);
    if (!host || host.hidden) return;
    host.hidden = true; host.innerHTML = ''; doc.documentElement.classList.remove('shop-open');
    const action = lastFocus?.dataset?.action; onClose();
    (lastFocus?.isConnected ? lastFocus : action ? doc.querySelector(`[data-action="${action}"]`) : null)?.focus?.({ preventScroll: true });
  }
  return { open, close, isOpen: () => Boolean(host && !host.hidden) };
}
