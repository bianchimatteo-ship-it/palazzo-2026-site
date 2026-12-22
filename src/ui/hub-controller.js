// The account hub: one overlay for what belongs to the ACCOUNT and not to a career (the Pass, the Reward Center, the achievements, the profile). Loaded the first time it is opened, with its style sheet; it lives outside the
// render cycle of the game, like the shop, and asks the services for everything it shows.
import { renderDeposit } from './hub-deposit.js?v=20261222-1';
import { renderAchievements } from './hub-achievements.js?v=20261222-1';
import { empty, esc, glyph, loading } from './hub-kit.js?v=20261222-1';

export const HUB_TABS = Object.freeze([['premi', 'Deposito premi', 'bag'], ['traguardi', 'Traguardi', 'trophy']]);
const FOCUSABLE = 'button:not([disabled]), [href], input, select, textarea, summary, [tabindex]:not([tabindex="-1"])';
const loadStyle = doc => { if (doc.querySelector('link[data-hub-css]')) return Promise.resolve(); return new Promise(resolve => { const link = doc.createElement('link'); link.rel = 'stylesheet'; link.href = new URL('../hub.css?v=20261222-1', import.meta.url).href; link.dataset.hubCss = '1'; link.onload = resolve; link.onerror = resolve; doc.head.append(link); }); };

export function createHub({ rewards, username = () => null, openAccount = () => {}, openShop = () => {}, linkCareer = async () => {}, onToggle = () => {}, translate = () => {}, doc = globalThis.document }) {
  let host = null, opened = false, tab = 'premi', lastFocus = null, deposit = null, scrolls = {}, problem = null;
  const view = { options: {}, confirm: null, filter: null, career: null, limit: 24, category: null, factsOf: id => deposit?.factsOf(id) ?? null, claimable: id => deposit?.claimable(id) ?? [] };
  const waiting = () => deposit?.waiting() ?? 0;
  const guest = () => empty('users', 'Accedi per aprire il tuo profilo', 'Premi, traguardi e oggetti appartengono al tuo account: li ritrovi su ogni dispositivo e in ogni carriera. Senza account i premi vanno subito alla carriera aperta.', '<button type="button" class="hb-button" data-hub-login>Accedi o crea un account</button>');
  const body = () => {
    if (!username()) return guest();
    if (problem) return empty('alert', 'Servizio non disponibile', 'Non è stato possibile aprire questa pagina. I tuoi premi sono al sicuro sul tuo account.', '<button type="button" class="hb-button" data-hub-refresh>Riprova</button>');
    if (!deposit) return loading(4);
    const snap = deposit.snapshot();
    return tab === 'traguardi' ? renderAchievements(snap, view) : renderDeposit(snap, rewards()?.snapshot?.() ?? null, view);
  };
  function draw() {
    if (!host || !opened) return;
    const old = host.querySelector('.hb-body'); if (old) scrolls[old.dataset.tab] = old.scrollTop;
    const active = doc.activeElement, key = active && host.contains(active) ? [...active.attributes].find(item => item.name.startsWith('data-hub')) : null;
    host.innerHTML = `<div class="hb-sheet" role="dialog" aria-modal="true" aria-labelledby="hb-title" tabindex="-1"><header class="hb-top"><div class="hb-top-text"><span class="hb-kicker">IL TUO ACCOUNT</span><h2 id="hb-title">${username() ? esc(username()) : 'Profilo'}</h2></div><button type="button" class="hb-close" data-hub-close aria-label="Chiudi"><span aria-hidden="true">×</span></button></header>
      <nav class="hb-tabs" role="tablist" aria-label="Sezioni dell’account">${HUB_TABS.map(([id, label, icon]) => `<button type="button" role="tab" id="hb-tab-${id}" class="hb-tab${id === tab ? ' is-on' : ''}" aria-selected="${id === tab}" aria-controls="hb-panel" data-hub-tab="${id}">${glyph(icon, 18)}<span>${label}</span>${id === 'premi' && waiting() ? `<b class="hb-tab-n" aria-label="${waiting()} da assegnare">${waiting() > 99 ? '99+' : waiting()}</b>` : ''}</button>`).join('')}</nav>
      <div class="hb-body" id="hb-panel" role="tabpanel" aria-labelledby="hb-tab-${tab}" data-tab="${tab}">${body()}</div></div>`;
    host.querySelector('.hb-body').scrollTop = scrolls[tab] ?? 0;
    host.querySelector('.hb-tab.is-on')?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
    translate(host);
    if (key) host.querySelector(`[${key.name}="${CSS.escape(key.value)}"]`)?.focus({ preventScroll: true });
  }
  async function refresh() {
    if (!username()) { draw(); return; }
    problem = null;
    try { deposit = await rewards()?.openDeposit?.(); if (!deposit) problem = 'assente'; else if (deposit.snapshot().known === false) problem = 'assente'; } catch { problem = 'offline'; }
    if (tab === 'traguardi') await deposit?.loadAchievements();
    draw();
  }
  function onClick(event) {
    const t = event.target, data = name => t.closest(`[data-hub-${name}]`)?.getAttribute(`data-hub-${name}`);
    if (t === host || t.closest('[data-hub-close]')) return close();
    if (t.closest('[data-hub-login]')) { close(); return openAccount(); }
    if (t.closest('[data-hub-refresh]')) return void refresh();
    let value;
    if ((value = data('tab')) != null) { tab = value; draw(); if (tab === 'traguardi') deposit?.loadAchievements(); return; }
    if ((value = data('career')) != null) { view.career = value; view.confirm = null; return draw(); }
    if ((value = data('filter')) != null) { view.filter = value; view.limit = 24; return draw(); }
    if ((value = data('category')) != null) { view.category = value; return draw(); }
    if (t.closest('[data-hub-limit]')) { view.limit += 48; return draw(); }
    if ((value = data('option')) != null) { const [id, index] = value.split('|'); view.options[id] = Number(index); return draw(); }
    if ((value = data('assign')) != null) { view.confirm = value; draw(); host.querySelector('.hb-confirm .hb-button')?.focus({ preventScroll: true }); return; }
    if (t.closest('[data-hub-cancel]')) { const id = view.confirm; view.confirm = null; draw(); host.querySelector(`[data-hub-assign="${CSS.escape(id ?? '')}"]`)?.focus({ preventScroll: true }); return; }
    if ((value = data('claim')) != null) { const career = currentCareer(); if (career) deposit.claim({ ledgerId: value, careerId: career, option: view.options[value] ?? null }).then(() => { view.confirm = null; draw(); }); return; }
    if ((value = data('claim-all')) != null) return void deposit.claimAll(value).then(draw);
    if ((value = data('release')) != null) return void deposit.release(value).then(draw);
    if ((value = data('double')) != null) return void rewards()?.double?.(value).then(() => deposit.refresh()).then(draw);
    const link = t.closest('[data-hub-link]'); if (link) { link.disabled = true; link.setAttribute('aria-busy', 'true'); return void linkCareer().then(refresh); }
    if (t.closest('[data-hub-shop]')) { close(); openShop(); }
  }
  const currentCareer = () => { const snap = deposit?.snapshot(); return view.career ?? snap?.openCareer ?? snap?.data?.careers.find(item => !item.ended)?.careerId ?? null; };
  function ensureHost() {
    if (host) return;
    host = doc.createElement('div'); host.className = 'hb-overlay'; host.hidden = true;
    host.addEventListener('click', onClick);
    host.addEventListener('toggle', event => { if (event.target?.dataset?.hubHistory != null && event.target.open && !deposit?.snapshot().history) deposit?.loadHistory(); }, true);
    host.addEventListener('keydown', event => {
      const on = event.target.closest?.('[role="tab"]');
      if (on && ['ArrowLeft', 'ArrowRight'].includes(event.key)) { const all = HUB_TABS.map(([id]) => id), next = all[(all.indexOf(tab) + (event.key === 'ArrowRight' ? 1 : -1) + all.length) % all.length]; event.preventDefault(); host.querySelector(`[data-hub-tab="${next}"]`)?.click(); host.querySelector(`[data-hub-tab="${next}"]`)?.focus(); return; }
      if (event.key === 'Escape') { event.stopPropagation(); return close(); }
      if (event.key !== 'Tab') return;
      const items = [...host.querySelectorAll(FOCUSABLE)].filter(item => item.offsetParent !== null); if (!items.length) return;
      if (event.shiftKey && doc.activeElement === items[0]) { event.preventDefault(); items.at(-1).focus(); } else if (!event.shiftKey && doc.activeElement === items.at(-1)) { event.preventDefault(); items[0].focus(); }
    });
    doc.body.append(host);
  }
  async function open(next = null) {
    if (next && HUB_TABS.some(([id]) => id === next)) tab = next;
    await loadStyle(doc); ensureHost();
    if (!opened) lastFocus = doc.activeElement;
    opened = true; host.hidden = false; doc.documentElement.classList.add('shop-open'); try { onToggle(true); } catch { /* the ads follow the overlay: never a reason to fail */ }
    draw(); host.querySelector('.hb-tab.is-on')?.focus({ preventScroll: true });
    await refresh();
  }
  function close() {
    if (!opened) return;
    opened = false; host.hidden = true; host.innerHTML = ''; view.confirm = null; doc.documentElement.classList.remove('shop-open'); try { onToggle(false); } catch { /* as above */ }
    try { lastFocus?.focus?.({ preventScroll: true }); } catch { /* the opener may be gone */ }
  }
  // called at every change of the rewards service: once a second only the clock of the day moves, anything else is drawn again
  let seen = '';
  function sync() {
    if (!opened || !deposit) return;
    const daily = rewards()?.snapshot?.()?.daily, clockEl = host.querySelector('[data-hub-daily]'), snap = deposit.snapshot(), now = [daily?.state, snap.loading, snap.busy, snap.message?.at, snap.data?.vouchers.length, snap.data?.today.claimed, snap.data?.today.doubled, snap.history?.length, Boolean(snap.achievements), snap.error].join('|');
    if (now !== seen) { seen = now; return draw(); }
    if (clockEl && daily) { const s = Math.floor(Math.max(0, daily.ms) / 1000); clockEl.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')} di ${daily.minutes}:00`; const fill = clockEl.parentElement.querySelector('.hb-bar i'); if (fill) fill.style.width = `${Math.min(100, daily.ms / (daily.minutes * 600))}%`; }
  }
  return { open, close, sync, isOpen: () => opened };
}
