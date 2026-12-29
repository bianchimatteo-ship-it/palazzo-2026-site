// The shop overlay: opens from the top bar, the main menu and the avatar editor; keeps its own host element (outside the game's render cycle, so a game refresh never closes it) and talks to the billing service.
import { renderShop, SHOP_TABS } from './shop-view.js?v=20261228-2';
import { catOf, catalogueHtml, chipsHtml, fittingHtml, isWear, lookOf, personOf, piecesOf } from './shop-avatar.js?v=20261228-2';
import { itemScene, sceneTime } from './item-scene.js?v=20261228-2';
import { mountPreview } from './preview-player.js?v=20261228-2';
import { loadHubStyle } from './hub-kit.js?v=20261228-2';
import { resumeReactions, startReaction } from './reaction-play.js?v=20261228-2';

const RETURN_KEY = 'politicando.shop.return';
const DETAIL_OF = Object.freeze({ politicando_wardrobe_presidential: 'wardrobe_presidential', politicando_accessories: 'accessories', politicando_presidential_bundle: 'bundle' });
const TAB_OF = Object.freeze({ politicando_reactions_pack: 'reazioni', politicando_archive_plus: 'archivio', politicando_complete_bundle: 'evidenza', politicando_mega_bundle: 'tutto', politicando_wheel_day: 'evidenza' });
const FOCUSABLE = 'button:not([disabled]), [href], input, select, [tabindex]:not([tabindex="-1"])';

export function createShop({ avatar = () => null, translate = () => {}, service, careerLabel = () => null, openAccount = () => {}, openHub = () => {}, passView = () => null, api = null, afterChest = () => {}, onToggle = () => {}, doc = globalThis.document }) {
  // the two style sheets of the pages: fetched with the module, waited for by the app before the first opening
  const styleReady = doc?.head ? Promise.all([loadHubStyle(doc), new Promise(done => { if (doc.querySelector('link[data-shop-pages]')) return done(); const link = doc.createElement('link'); link.rel = 'stylesheet'; link.href = new URL('../shop-pages.css?v=20261228-2', import.meta.url).href; link.dataset.shopPages = '1'; link.onload = link.onerror = done; doc.head.append(link); })]) : Promise.resolve();
  let host = null, tab = 'evidenza', detail = null, opened = false, lastFocus = null;
  // the fitting room: the category open, the pieces tried on (one look for each page: { page: { field: id } }), the objects of the profile tried, how the figure is shown and the look kept beside it
  let reaction = null, cat = null, mode = 'dopo', pin = null, player = null, profile = null;
  const looks = {}, objects = {};
  let mega = null, megaBusy = false, megaError = null, megaTry = null;
  let pass = null, chests = null, waiting = [], chestBusy = null, chestWon = null, chestError = null;   // the answers of the Worker for this account: the Pass and what each chest would give
  const tries = {};   // the request of a trial purchase not answered yet: asked again with the same number, it is the same chest
  const view = () => ({ avatar: avatar(), tab, reaction, careerLabel: careerLabel(), looks, objects, detail, cat, mode, pin, profile, passState: pass, mega, megaBusy, megaError, chests, chestsWaiting: waiting, chestBusy, chestWon, chestError, ...(passView() ?? {}) });
  // ---- the fitting room changes in place: the figure, the name beside it and the mark on the piece; the page does not move and nothing else is drawn again ----
  function mountObject() {
    player?.destroy(); player = null; const box = host?.querySelector('[data-shop-fit] [data-pv]'); if (!box) return;
    const now = view(), id = objects[catOf(now)] ?? now.profile?.equipped?.[catOf(now)], person = personOf(now); if (!id) return;
    player = mountPreview(box, { draw: ({ still }) => { const picture = itemScene(id, person, { still, compact: true }); return still ? `<div class="pi-frozen">${picture}</div>` : picture; }, duration: sceneTime(id), doc, translate });
  }
  function refit() { const box = host?.querySelector('[data-shop-fit]'); if (!box) return; const focus = doc.activeElement?.dataset?.shopMode; box.innerHTML = fittingHtml(service.snapshot(), view()); mountObject(); translate(box); if (focus) box.querySelector(`[data-shop-mode="${focus}"]`)?.focus({ preventScroll: true }); }
  function tryOn(value) {
    const [field, id] = value.split(':'); cat = field; if (isWear(field)) { const page = detail ?? 'tutto'; looks[page] = { ...(looks[page] ?? {}), [field]: id }; if (mode === 'prima') mode = 'dopo'; } else objects[field] = id;
    for (const el of host.querySelectorAll('[data-shop-look]')) { const on = el.dataset.shopLook === value; el.classList.toggle('is-on', on); el.setAttribute('aria-pressed', String(on)); }
    refit();
  }
  function openCat(next) {
    cat = next; const body = host.querySelector('.shop-body'), bar = host.querySelector('[data-shop-chips]'), list = host.querySelector('[data-shop-list]'); if (!list) return draw();
    bar.innerHTML = chipsHtml(view()); list.innerHTML = catalogueHtml(service.snapshot(), view()); refit(); translate(bar); translate(list);
    // already inside the catalogue: the new list starts from its first piece, under the chips
    const held = getComputedStyle(bar).position === 'sticky', line = held ? bar.getBoundingClientRect().bottom + 14 : host.querySelector('[data-shop-fit]').getBoundingClientRect().bottom, over = (held ? list : bar).getBoundingClientRect().top - line; if (over < 0) body.scrollTop += over;
    const chip = bar.querySelector('.sf-chip.is-on'); chip?.focus({ preventScroll: true }); showChip(chip);
  }
  const showChip = chip => { const strip = chip?.closest('.sf-chips'); if (strip && strip.scrollWidth > strip.clientWidth) strip.scrollLeft = chip.offsetLeft - (strip.clientWidth - chip.offsetWidth) / 2; };
  const draw = ({ top = false } = {}) => {
    if (!host || !opened) return;
    const body = host.querySelector('.shop-body'), scroll = body?.scrollTop ?? 0, focused = doc.activeElement?.dataset?.shopTab, focusedLook = doc.activeElement?.dataset?.shopLook;
    host.innerHTML = renderShop(service.snapshot(), service, view()); resumeReactions(host);
    const next = host.querySelector('.shop-body'); if (next) next.scrollTop = top ? 0 : scroll;
    mountObject(); if (tab === 'personalizzazione') showChip(host.querySelector('.sf-chip.is-on'));
    if (focused) host.querySelector(`[data-shop-tab="${focused}"]`)?.focus({ preventScroll: true });
    if (focusedLook) host.querySelector(`[data-shop-look="${focusedLook}"]`)?.focus({ preventScroll: true });
  };
  // the sheet of a piece, the same of the profile and the Pass (ui/item-sheet.js): the figure is the player's own, the price is the one the store returned, and trying never gives anything
  async function openSheet(value, play = false) {
    const [pack, field, id] = value.split(':'), [{ openItemSheet }, { shopItemFacts }] = await Promise.all([import('./item-sheet.js?v=20261228-2'), import('./item-facts.js?v=20261228-2')]); if (!opened) return;
    const answer = await openItemSheet({ ...shopItemFacts({ pack, field, id }, service, avatar(), profile), play, translate, doc }); if (!opened || !answer) return;
    if (answer.startsWith('buy:')) void buy(answer.slice(4), null); else if (answer === 'login') { close(); openAccount(); } else if (answer === 'pass' || answer === 'profilo') { close(); openHub(answer); } else if (answer === 'casse') { tab = 'casse'; detail = null; draw({ top: true }); }
  }
  // what the shop shows of the account: read when it opens and after a chest; without network the pages stay complete, only without the player's own progress
  async function loadAccount() {
    if (!api || !service.snapshot().loggedIn) { pass = null; chests = null; waiting = []; profile = null; mega = null; return; }
    const [a, b, c, d, e] = await Promise.allSettled([api('/api/account/pass'), api('/api/account/deposit/chest/shop'), api('/api/account/profile'), api('/api/account/bundle'), api('/api/account/deposit')]);
    if (d.status === 'fulfilled') mega = d.value; if (e.status === 'fulfilled') waiting = (e.value.chests ?? []).filter(item => item.state !== 'aperta' && item.state !== 'rimborsata');
    if (a.status === 'fulfilled') pass = a.value.enabled === false ? null : a.value; if (b.status === 'fulfilled') chests = b.value; if (c.status === 'fulfilled') profile = c.value.profile ?? null;
    draw();
  }
/*<test>*/  async function tryChest(product) {
    if (chestBusy || !api) return; chestBusy = product; chestError = null; draw();
    const requestId = tries[product] ??= `t-${globalThis.crypto.randomUUID()}`;
    try { chestWon = (await api('/api/account/deposit/chest/test-buy', { method: 'POST', body: { product, requestId } })).chest; delete tries[product]; afterChest(); }
    catch (error) { if (error?.status && error.status < 500) delete tries[product]; chestError = error?.status && error.status < 500 ? error.data?.error ?? error.message : 'Il servizio non ha risposto. Riprova: se la cassa è già stata registrata non ne riceverai due.'; }
    chestBusy = null; draw({ top: true }); if (chestWon && !chestError) await openBought(chestWon.id); else void loadAccount();
  }/*</test>*/
  const openBought = id => openWon(id).catch(() => { chestError = 'Il servizio non risponde. La cassa resta tua: la trovi nel Deposito premi.'; draw(); });
/*<test>*/  // the whole bundle on the private TEST site: delivered for real, without a payment; the same number until there is an answer
  async function tryMega() {
    if (megaBusy || !api) return; megaBusy = true; megaError = null; draw(); megaTry ??= `m-${globalThis.crypto.randomUUID()}`;
    try { mega = await api('/api/account/bundle/test-buy', { method: 'POST', body: { requestId: megaTry } }); megaTry = null; afterChest(); await service.refresh(); }
    catch (error) { if (error?.status && error.status < 500) megaTry = null; megaError = error?.status && error.status < 500 ? error.data?.error ?? error.message : 'Il servizio non ha risposto. Riprova: se la consegna è già avvenuta la ritrovi, senza doppioni.'; }
    megaBusy = false; draw(); void loadAccount();
  }/*</test>*/
  // a trial on the TEST site passes from the same panel of a real purchase: the odds first, then the button that goes on
  async function askOdds(id, read = false) { const [{ discloseOdds }, { getProduct }] = await Promise.all([import('./wheel-odds.js?v=20261228-2'), import('../data/billing-catalog.js?v=20261228-2')]), seen = await discloseOdds(getProduct(id), { api, test: !read, read, translate, doc }); return typeof seen === 'string' ? true : seen; }
  const NO_ODDS = 'Non riusciamo a mostrarti le probabilità dei premi. Riprova quando sei online.';
  // «Informazioni e probabilità»: the panel of the odds by itself. Where the product can be bought (or tried on TEST) it is the first step of that very purchase; elsewhere it can only be read. Without an account there is nobody the odds are for
  async function showOdds(id) {
    if (!api || !service.snapshot().loggedIn) return void openAccount();
/*<test>*/    const chest = id.startsWith('politicando_chest_'); if (chest ? chests?.test : mega?.test && mega.reason === 'available') return void (chest ? askChest(id) : askMega());/*</test>*/
    if (service.reason(id) === 'available') return void buy(id, null);
    if (await askOdds(id, true) === null) { if (chest) chestError = NO_ODDS; else megaError = NO_ODDS; draw({ top: true }); }
  }
/*<test>*/  async function askChest(id) { if (chestBusy) return; const seen = await askOdds(id); if (seen === true) return void tryChest(id); if (seen === null) { chestError = NO_ODDS; draw({ top: true }); } }/*</test>*/
  async function askMega() { if (megaBusy) return; /*<test>*/if (mega?.test) { const seen = await askOdds('politicando_mega_bundle'); if (seen === true) return void tryMega(); if (seen === null) { megaError = NO_ODDS; draw(); } return; } /*</test>*/return void buy('politicando_mega_bundle', null); }
  // A chest just bought is already in the deposit: the scene shows it closed and the player opens it; if anything goes wrong it is still there.
  async function openWon(id) {
    const [{ openChestScene }, chest] = await Promise.all([import('./chest-scene.js?v=20261228-2'), api('/api/account/deposit').then(out => out.chests.find(item => item.id === id))]); if (!opened || !chest) return;
    const post = (path, value) => api(`/api/account/deposit/chest/${path}`, { method: 'POST', body: { id: value } });
    const out = await openChestScene({ chest, avatar: avatar() ?? {}, translate, doc, seen: value => post('seen', value), open: value => post('open', value).catch(error => ({ ok: false, text: error?.status && error.status < 500 ? error.data?.error : null })) });
    chestWon = null; afterChest(); if (out.item) { close(); return void openHub('profilo'); } await loadAccount(); draw(); host?.querySelector('.shop-tab.is-on')?.focus({ preventScroll: true });
  }
  const buy = async (id, offer) => { const out = await service.buy(id, offer); if (out?.chest) { chestWon = out.chest; tab = 'casse'; afterChest(); draw({ top: true }); await openBought(out.chest.id); } else if (out?.ok) void loadAccount(); };
  function ensureHost() {
    if (host) return host;
    host = doc.createElement('div');
    host.className = 'shop-overlay'; host.hidden = true;
    host.addEventListener('click', event => {
      const t = event.target;
      if (t === host || t.closest('[data-shop-close]')) return close();
      const tabButton = t.closest('[data-shop-tab]');
      if (tabButton) { tab = tabButton.dataset.shopTab; detail = null; pin = null; mode = 'dopo'; return draw({ top: true }); }
      const page = t.closest('[data-shop-detail]');
      if (page) { mode = 'dopo'; pin = null; cat = null; detail = page.dataset.shopDetail || null; tab = 'personalizzazione'; draw({ top: true }); host.querySelector(detail ? '.shop-back' : '.shop-tab.is-on')?.focus({ preventScroll: true }); return; }
      const hub = t.closest('[data-shop-hub]');
      if (hub) { close(); openHub(hub.dataset.shopHub); return; }
      const said = t.closest('[data-shop-reaction]');
      if (said) {   // a reaction is tried: only the stage changes, the page stays where it is
        reaction = said.dataset.shopReaction; const stage = host.querySelector('[data-shop-reaction-stage]');
        return void import('./shop-reactions.js?v=20261228-2').then(module => { if (!stage?.isConnected) return; startReaction(`shop|${reaction}`); stage.innerHTML = module.reactionStage(reaction); translate(stage); for (const el of host.querySelectorAll('.sr-card')) { const on = el.dataset.shopReaction === reaction; el.classList.toggle('is-on', on); el.setAttribute('aria-pressed', String(on)); } const box = stage.getBoundingClientRect(), body = host.querySelector('.shop-body').getBoundingClientRect(); if (box.bottom < body.top + 90 || box.top > body.bottom - 90) stage.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); });
      }
      const look = t.closest('[data-shop-look]'); if (look) return tryOn(look.dataset.shopLook);
      const chip = t.closest('[data-shop-cat]'); if (chip) return openCat(chip.dataset.shopCat);
      const side = t.closest('[data-shop-mode]'); if (side) { mode = side.dataset.shopMode; return refit(); }
      if (t.closest('[data-shop-pin]')) { const now = view(), field = catOf(now), worn = lookOf(now); pin = { look: { ...worn }, label: piecesOf(field, service.snapshot(), now).find(item => item.id === (worn[field] ?? 'nessuno'))?.name ?? '' }; mode = 'affianca'; return refit(); }
      const sheet = t.closest('[data-shop-sheet]');
      if (sheet) return void openSheet(sheet.dataset.shopSheet, sheet.dataset.shopPlay != null);
      const odds = t.closest('[data-shop-odds]');
      if (odds) return void showOdds(odds.dataset.shopOdds);
/*<test>*/      const chest = t.closest('[data-shop-chest-try]');/*</test>*/
/*<test>*/      if (chest) return void askChest(chest.dataset.shopChestTry);/*</test>*/
      if (t.closest('[data-shop-mega-ask]')) return void askMega();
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
    host.addEventListener('keydown', event => {
      const thumb = event.target.closest?.('.shop-thumb');   // the arrows walk through a group of the catalogue
      if (thumb && ['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) {
        const all = [...thumb.parentElement.querySelectorAll('.shop-thumb')], at = all.indexOf(thumb);
        const to = event.key === 'Home' ? 0 : event.key === 'End' ? all.length - 1 : Math.max(0, Math.min(all.length - 1, at + (event.key === 'ArrowRight' ? 1 : -1)));
        event.preventDefault(); all[to].focus({ preventScroll: true }); all[to].scrollIntoView({ block: 'nearest' }); return;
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
    if (next && (SHOP_TABS.some(([id]) => id === next))) tab = next; else if (product && TAB_OF[product]) tab = TAB_OF[product];
    // a piece of the editor opens the page of the pack that sells it, with everything to try on
    detail = tab === 'personalizzazione' && product ? DETAIL_OF[product] ?? null : null;
    ensureHost();
    lastFocus = doc.activeElement;
    if (!opened) { host.classList.add('is-entering'); setTimeout(() => host?.classList.remove('is-entering'), 260); } opened = true; host.hidden = false; try { onToggle(true); } catch { /* the ads follow the shop: never a reason to fail */ }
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
    opened = false; chestError = null; host.hidden = true; player?.destroy(); player = null; host.innerHTML = ''; try { onToggle(false); } catch { /* as above */ }
    doc.documentElement.classList.remove('shop-open');
    try { lastFocus?.focus?.({ preventScroll: true }); } catch { /* the opener may be gone */ }
  }
  return {
    open, close, ready: styleReady, isOpen: () => opened,
    // after a sign-in: back to the shop at the tab the player left
    returnAfterLogin() { let back = null; try { back = globalThis.sessionStorage?.getItem(RETURN_KEY); globalThis.sessionStorage?.removeItem(RETURN_KEY); } catch { /* none */ } if (back) { service.start().finally(() => open(back)); return true; } return false; }
  };
}
