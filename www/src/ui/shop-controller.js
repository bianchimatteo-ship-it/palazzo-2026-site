// The shop overlay: opens from the top bar, the main menu and the avatar editor; keeps its own host element (outside the game's render cycle, so a game refresh never closes it) and talks to the billing service.
import { renderShop, SHOP_TABS } from './shop-view.js?v=20261224-2';
import { loadHubStyle } from './hub-kit.js?v=20261224-2';

const RETURN_KEY = 'politicando.shop.return';
const DETAIL_OF = Object.freeze({ politicando_wardrobe_presidential: 'wardrobe_presidential', politicando_accessories: 'accessories', politicando_presidential_bundle: 'bundle' });
const FOCUSABLE = 'button:not([disabled]), [href], input, select, [tabindex]:not([tabindex="-1"])';

export function createShop({ avatar = () => null, translate = () => {}, service, careerLabel = () => null, openAccount = () => {}, openHub = () => {}, passView = () => null, api = null, afterChest = () => {}, onToggle = () => {}, doc = globalThis.document }) {
  // the two style sheets of the pages: fetched with the module, waited for by the app before the first opening
  const styleReady = doc?.head ? Promise.all([loadHubStyle(doc), new Promise(done => { if (doc.querySelector('link[data-shop-pages]')) return done(); const link = doc.createElement('link'); link.rel = 'stylesheet'; link.href = new URL('../shop-pages.css?v=20261224-2', import.meta.url).href; link.dataset.shopPages = '1'; link.onload = link.onerror = done; doc.head.append(link); })]) : Promise.resolve();
  let host = null, tab = 'evidenza', detail = null, opened = false, lastFocus = null, suppressClick = false;
  let before = false;   // the fitting shows the person without the pack
  const looks = {};   // what the player tried on in the showcases of the packs: { pack: { field: id } }
  const railX = {};   // the horizontal position of every gallery (a new drawing must not send it back to the start)
  const reduced = () => Boolean(globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches);
  let pass = null, chests = null, chestBusy = null, chestWon = null, chestError = null;   // the answers of the Worker for this account: the Pass and what each chest would give
  const tries = {};   // the request of a trial purchase not answered yet: asked again with the same number, it is the same chest
  let last = null;    // the piece touched last: named beside the figure
  const view = () => ({ avatar: avatar(), last, tab, careerLabel: careerLabel(), looks, detail, before, passState: pass, chests, chestBusy, chestWon, chestError, ...(passView() ?? {}) });
  // ---- the galleries: arrows, the fades at the edges and the little bar tell that there is more; the thumbs scroll with the finger, the wheel, the keys and a mouse drag ----
  function railState(railEl) {
    const strip = railEl.querySelector('.shop-thumbs'), bar = railEl.querySelector('.shop-rail-bar i');
    if (!strip) return;
    const max = strip.scrollWidth - strip.clientWidth;
    railEl.dataset.start = strip.scrollLeft <= 2 ? '1' : '0';
    railEl.dataset.end = max <= 2 || strip.scrollLeft >= max - 2 ? '1' : '0';
    railEl.dataset.scrollable = max > 2 ? '1' : '0';
    if (bar) { const w = strip.scrollWidth ? Math.min(1, strip.clientWidth / strip.scrollWidth) : 1; bar.style.width = `${(w * 100).toFixed(1)}%`; bar.style.left = `${(max > 0 ? (strip.scrollLeft / max) * (1 - w) * 100 : 0).toFixed(1)}%`; }
  }
  function setupRails() {
    for (const railEl of host.querySelectorAll('[data-shop-rail]')) {
      const strip = railEl.querySelector('.shop-thumbs');
      const key = railEl.dataset.shopRail;
      if (railX[key] != null) strip.scrollLeft = railX[key];
      else { const on = strip.querySelector('.shop-thumb.is-on'); if (on) strip.scrollLeft = Math.max(0, on.offsetLeft - (strip.clientWidth - on.offsetWidth) / 2); railX[key] = strip.scrollLeft; }
      railState(railEl);
    }
  }
  const keepVisible = (strip, el) => { const l = el.offsetLeft - 6, r = el.offsetLeft + el.offsetWidth + 6; if (l < strip.scrollLeft) strip.scrollLeft = l; else if (r > strip.scrollLeft + strip.clientWidth) strip.scrollLeft = r - strip.clientWidth; };
  const draw = ({ top = false } = {}) => {
    if (!host || !opened) return;
    const body = host.querySelector('.shop-body'), scroll = body?.scrollTop ?? 0, focused = doc.activeElement?.dataset?.shopTab, focusedLook = doc.activeElement?.dataset?.shopLook;
    host.innerHTML = renderShop(service.snapshot(), service, view());
    const next = host.querySelector('.shop-body'); if (next) next.scrollTop = top ? 0 : scroll;
    setupRails();
    if (focused) host.querySelector(`[data-shop-tab="${focused}"]`)?.focus({ preventScroll: true });
    if (focusedLook) host.querySelector(`[data-shop-look="${focusedLook}"]`)?.focus({ preventScroll: true });
  };
  // the sheet of a piece, the same of the profile and the Pass (ui/item-sheet.js): the figure is the player's own, the price is the one the store returned, and trying never gives anything
  async function openSheet(value, play = false) {
    const [pack, field, id] = value.split(':'), [{ openItemSheet }, { shopItemFacts }] = await Promise.all([import('./item-sheet.js?v=20261224-2'), import('./item-facts.js?v=20261224-2')]); if (!opened) return;
    const answer = await openItemSheet({ ...shopItemFacts({ pack, field, id }, service, avatar()), play, translate, doc }); if (!opened || !answer) return;
    if (answer.startsWith('buy:')) void buy(answer.slice(4), null); else if (answer === 'login') { close(); openAccount(); } else if (answer === 'pass') { close(); openHub('pass'); }
  }
  // what the shop shows of the account: read when it opens and after a chest; without network the pages stay complete, only without the player's own progress
  async function loadAccount() {
    if (!api || !service.snapshot().loggedIn) { pass = null; chests = null; return; }
    const [a, b] = await Promise.allSettled([api('/api/account/pass'), api('/api/account/deposit/chest/shop')]);
    if (a.status === 'fulfilled') pass = a.value.enabled === false ? null : a.value; if (b.status === 'fulfilled') chests = b.value;
    draw();
  }
  async function tryChest(product) {
    if (chestBusy || !api) return; chestBusy = product; chestError = null; draw();
    const requestId = tries[product] ??= `t-${globalThis.crypto.randomUUID()}`;
    try { chestWon = (await api('/api/account/deposit/chest/test-buy', { method: 'POST', body: { product, requestId } })).chest; delete tries[product]; afterChest(); }
    catch (error) { if (error?.status && error.status < 500) delete tries[product]; chestError = error?.status && error.status < 500 ? error.data?.error ?? error.message : 'Il servizio non ha risposto. Riprova: se la cassa è già stata registrata non ne riceverai due.'; }
    chestBusy = null; draw({ top: true }); void loadAccount();
  }
  async function openWon(id) {
    const [{ openChestScene }, chest] = await Promise.all([import('./chest-scene.js?v=20261224-2'), api('/api/account/deposit').then(out => out.chests.find(item => item.id === id))]); if (!opened || !chest) return;
    const post = (path, value) => api(`/api/account/deposit/chest/${path}`, { method: 'POST', body: { id: value } });
    const out = await openChestScene({ chest, avatar: avatar() ?? {}, translate, doc, seen: value => post('seen', value), open: value => post('open', value).catch(error => ({ ok: false, text: error?.status && error.status < 500 ? error.data?.error : null })) });
    chestWon = null; afterChest(); if (out.item) { close(); return void openHub('profilo'); } await loadAccount(); draw(); host?.querySelector('.shop-tab.is-on')?.focus({ preventScroll: true });
  }
  const buy = async (id, offer) => { const out = await service.buy(id, offer); if (out?.chest) { chestWon = out.chest; tab = 'casse'; afterChest(); draw({ top: true }); void loadAccount(); } };
  function ensureHost() {
    if (host) return host;
    host = doc.createElement('div');
    host.className = 'shop-overlay'; host.hidden = true;
    host.addEventListener('click', event => {
      const t = event.target;
      if (t === host || t.closest('[data-shop-close]')) return close();
      const tabButton = t.closest('[data-shop-tab]');
      if (tabButton) { tab = tabButton.dataset.shopTab; detail = null; return draw({ top: true }); }
      const page = t.closest('[data-shop-detail]');
      if (page) { before = false; detail = page.dataset.shopDetail || null; tab = 'personalizzazione'; draw({ top: true }); host.querySelector(detail ? '.shop-back' : '.shop-tab.is-on')?.focus({ preventScroll: true }); return; }
      const hub = t.closest('[data-shop-hub]');
      if (hub) { close(); openHub(hub.dataset.shopHub); return; }
      if (suppressClick) { suppressClick = false; event.preventDefault(); return; }
      const go = t.closest('[data-shop-rail-go]');
      if (go) { const strip = go.closest('[data-shop-rail]')?.querySelector('.shop-thumbs'); strip?.scrollBy({ left: Number(go.dataset.shopRailGo) * Math.max(120, strip.clientWidth * 0.8), behavior: reduced() ? 'auto' : 'smooth' }); return; }
      const look = t.closest('[data-shop-look]');
      if (look) { const [pack, field, id] = look.dataset.shopLook.split(':'); looks[pack] = { ...(looks[pack] ?? {}), [field]: id }; last = { pack, field }; before = false; return draw(); }
      const side = t.closest('[data-shop-before]');
      if (side) { before = Boolean(side.dataset.shopBefore); draw(); return void host.querySelector(`[data-shop-before="${before ? '1' : ''}"]`)?.focus({ preventScroll: true }); }
      const sheet = t.closest('[data-shop-sheet]');
      if (sheet) return void openSheet(sheet.dataset.shopSheet, sheet.dataset.shopPlay != null);
      const chest = t.closest('[data-shop-chest-try]');
      if (chest) return void tryChest(chest.dataset.shopChestTry);
      const won = t.closest('[data-shop-chest-open]');
      if (won) return void openWon(won.dataset.shopChestOpen).catch(() => { chestError = 'Il servizio non risponde. La cassa resta tua: la trovi nel Deposito premi.'; draw(); });
      const purchase = t.closest('[data-shop-buy]');
      if (purchase) return void buy(purchase.dataset.shopBuy, purchase.dataset.shopOffer ?? null);
      const deliver = t.closest('[data-shop-deliver]');
      if (deliver) return void service.deliver(deliver.dataset.shopDeliver);
      if (t.closest('[data-shop-restore]')) return void service.restore();
      if (t.closest('[data-shop-manage]')) return void service.manageSubscription();
      if (t.closest('[data-shop-login]')) { try { globalThis.sessionStorage?.setItem(RETURN_KEY, tab); } catch { /* the return is a convenience */ } close(); openAccount(); }
    });
    // the galleries: scroll (does not bubble either) updates the arrows and the bar; a mouse drag scrolls them (touch and trackpad already do)
    host.addEventListener('scroll', event => { const strip = event.target; if (strip?.classList?.contains('shop-thumbs')) { const railEl = strip.closest('[data-shop-rail]'); if (railEl) { railX[railEl.dataset.shopRail] = strip.scrollLeft; railState(railEl); } } }, true);
    host.addEventListener('pointerdown', event => {
      const strip = event.target.closest?.('.shop-thumbs');
      if (!strip || event.pointerType !== 'mouse' || event.button !== 0) return;
      let startX = event.clientX, startLeft = strip.scrollLeft, moved = false;
      const move = e => { const dx = e.clientX - startX; if (!moved && Math.abs(dx) > 6) { moved = true; strip.classList.add('is-drag'); } if (moved) strip.scrollLeft = startLeft - dx; };
      const up = () => { host.removeEventListener('pointermove', move); host.removeEventListener('pointerup', up); host.removeEventListener('pointercancel', up); strip.classList.remove('is-drag'); if (moved) { suppressClick = true; setTimeout(() => { suppressClick = false; }, 0); } };
      host.addEventListener('pointermove', move); host.addEventListener('pointerup', up); host.addEventListener('pointercancel', up);
    });
    host.addEventListener('keydown', event => {
      const thumb = event.target.closest?.('.shop-thumb');
      if (thumb && ['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) {
        const all = [...thumb.parentElement.querySelectorAll('.shop-thumb')], at = all.indexOf(thumb);
        const to = event.key === 'Home' ? 0 : event.key === 'End' ? all.length - 1 : Math.max(0, Math.min(all.length - 1, at + (event.key === 'ArrowRight' ? 1 : -1)));
        event.preventDefault(); all[to].focus({ preventScroll: true }); keepVisible(thumb.parentElement, all[to]); return;
      }
      if (event.key === 'Escape') { event.stopPropagation(); return close(); }
      if (event.key !== 'Tab') return;
      const items = [...host.querySelectorAll(FOCUSABLE)].filter(item => !item.hidden && item.offsetParent !== null);
      if (!items.length) return;
      const first = items[0], last = items.at(-1);
      if (event.shiftKey && doc.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && doc.activeElement === last) { event.preventDefault(); first.focus(); }
    });
    doc.defaultView?.addEventListener('politicando:season-art', () => { if (opened && ['pass', 'evidenza', 'casse'].includes(tab)) draw(); });
    doc.body.append(host);
    service.subscribe(() => draw());
    return host;
  }
  function open(next = null, { product = null } = {}) {
    if (next && SHOP_TABS.some(([id]) => id === next)) tab = next;
    // a piece of the editor opens the page of the pack that sells it, with everything to try on
    detail = tab === 'personalizzazione' && product ? DETAIL_OF[product] ?? null : null;
    ensureHost();
    lastFocus = doc.activeElement;
    opened = true; host.hidden = false; try { onToggle(true); } catch { /* the ads follow the shop: never a reason to fail */ }
    doc.documentElement.classList.add('shop-open');
    draw();
    // a locked item of the editor opens the shop ON the product that sells it: the card is brought into view and marked
    const target = () => { if (!product || !host) return; const mark = host.querySelector(`[data-shop-product="${CSS.escape(product)}"]`)?.closest('.shop-card, .shop-detail-text, article, section') ?? null; if (!mark) return; host.querySelectorAll('.is-target').forEach(item => item.classList.remove('is-target')); mark.classList.add('is-target'); mark.scrollIntoView?.({ block: 'center', behavior: 'auto' }); };
    target();
    if (!product) host.querySelector('.shop-tab.is-on')?.focus({ preventScroll: true });
    service.refresh().then(() => { draw(); target(); return loadAccount(); }).catch(() => {});
    if (service.snapshot().loggedIn) void loadAccount();
  }
  function close() {
    if (!host || !opened) return;
    opened = false; chestError = null; host.hidden = true; host.innerHTML = ''; try { onToggle(false); } catch { /* as above */ }
    for (const key of Object.keys(railX)) delete railX[key];
    doc.documentElement.classList.remove('shop-open');
    try { lastFocus?.focus?.({ preventScroll: true }); } catch { /* the opener may be gone */ }
  }
  return {
    open, close, ready: styleReady, isOpen: () => opened,
    // after a sign-in: back to the shop at the tab the player left
    returnAfterLogin() { let back = null; try { back = globalThis.sessionStorage?.getItem(RETURN_KEY); globalThis.sessionStorage?.removeItem(RETURN_KEY); } catch { /* none */ } if (back) { service.start().finally(() => open(back)); return true; } return false; }
  };
}
