// The shop overlay: opens from the top bar, the main menu and the avatar editor; keeps its own host element (outside the game's render cycle, so a game refresh never closes it) and talks to the billing service.
import { renderShop, SHOP_TABS } from './shop-view.js?v=20261126-3';

const RETURN_KEY = 'politicando.shop.return';
const FOCUSABLE = 'button:not([disabled]), [href], input, select, [tabindex]:not([tabindex="-1"])';

export function createShop({ service, careerLabel = () => null, openAccount = () => {}, doc = globalThis.document }) {
  let host = null, tab = 'adfree', opened = false, lastFocus = null;
  const looks = {};   // what the player tried on in the showcases of the packs: { pack: { field: id } }
  const view = () => ({ tab, careerLabel: careerLabel(), looks });
  const draw = () => {
    if (!host || !opened) return;
    const body = host.querySelector('.shop-body'), scroll = body?.scrollTop ?? 0, focused = doc.activeElement?.dataset?.shopTab, focusedLook = doc.activeElement?.dataset?.shopLook;
    host.innerHTML = renderShop(service.snapshot(), service, view());
    const next = host.querySelector('.shop-body'); if (next) next.scrollTop = scroll;
    if (focused) host.querySelector(`[data-shop-tab="${focused}"]`)?.focus({ preventScroll: true });
    if (focusedLook) host.querySelector(`[data-shop-look="${focusedLook}"]`)?.focus({ preventScroll: true });
  };
  function ensureHost() {
    if (host) return host;
    host = doc.createElement('div');
    host.className = 'shop-overlay'; host.hidden = true;
    host.addEventListener('click', event => {
      const t = event.target;
      if (t === host || t.closest('[data-shop-close]')) return close();
      const tabButton = t.closest('[data-shop-tab]');
      if (tabButton) { tab = tabButton.dataset.shopTab; return draw(); }
      const look = t.closest('[data-shop-look]');
      if (look) { const [pack, field, id] = look.dataset.shopLook.split(':'); looks[pack] = { ...(looks[pack] ?? {}), [field]: id }; return draw(); }
      const buy = t.closest('[data-shop-buy]');
      if (buy) return void service.buy(buy.dataset.shopBuy, buy.dataset.shopOffer ?? null);
      const deliver = t.closest('[data-shop-deliver]');
      if (deliver) return void service.deliver(deliver.dataset.shopDeliver);
      if (t.closest('[data-shop-restore]')) return void service.restore();
      if (t.closest('[data-shop-manage]')) return void service.manageSubscription();
      if (t.closest('[data-shop-login]')) { try { globalThis.sessionStorage?.setItem(RETURN_KEY, tab); } catch { /* the return is a convenience */ } close(); openAccount(); }
    });
    host.addEventListener('keydown', event => {
      if (event.key === 'Escape') { event.stopPropagation(); return close(); }
      if (event.key !== 'Tab') return;
      const items = [...host.querySelectorAll(FOCUSABLE)].filter(item => !item.hidden && item.offsetParent !== null);
      if (!items.length) return;
      const first = items[0], last = items.at(-1);
      if (event.shiftKey && doc.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && doc.activeElement === last) { event.preventDefault(); first.focus(); }
    });
    doc.body.append(host);
    service.subscribe(draw);
    return host;
  }
  function open(next = null) {
    if (next && SHOP_TABS.some(([id]) => id === next)) tab = next;
    ensureHost();
    lastFocus = doc.activeElement;
    opened = true; host.hidden = false;
    doc.documentElement.classList.add('shop-open');
    draw();
    host.querySelector('.shop-tab.is-on')?.focus({ preventScroll: true });
    service.refresh().then(draw).catch(() => {});
  }
  function close() {
    if (!host || !opened) return;
    opened = false; host.hidden = true; host.innerHTML = '';
    doc.documentElement.classList.remove('shop-open');
    try { lastFocus?.focus?.({ preventScroll: true }); } catch { /* the opener may be gone */ }
  }
  return {
    open, close, isOpen: () => opened,
    // after a sign-in: back to the shop at the tab the player left
    returnAfterLogin() { let back = null; try { back = globalThis.sessionStorage?.getItem(RETURN_KEY); globalThis.sessionStorage?.removeItem(RETURN_KEY); } catch { /* none */ } if (back) { service.start().finally(() => open(back)); return true; } return false; }
  };
}
