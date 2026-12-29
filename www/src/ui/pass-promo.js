// THE INVITATIONS outside the shop, ONE system for all of them: the card of the opening menu, the window of the promotion of the day (ui/daily-promo.js, on the opening page) and ONE quiet bar in the game (the Pass only).
// The window and the bar share the same day: at most once a visit (sessionStorage), once every COOLDOWN_HOURS on this device, and above all once a day for each ACCOUNT, which the server writes down before anything is drawn
// (worker-promo.js): another device, another browser or a reload find the day already taken. Without the answer of the server nothing appears.
// The bar: only on a page of the career that is at rest — no scene, vote, dialog, wizard, tutorial, notice or match (`blockers` answers with the same reasons that keep the ads away) — never to whoever has Premium. Everything stops
// when «Promozioni» is off in Settings. It says what is true of this account now (level, prizes to take): no countdown that is not the one of the season, no scarcity, no price that the store did not give.
import { chestSvg } from './prize-art.js?v=20261228-2';
import { glyph } from './visuals.js?v=20261228-2';
import { esc } from './sections-kit.js?v=20261228-2';

export const PROMO = Object.freeze({ COOLDOWN_HOURS: 24, WAIT_MS: 9000, HOME_WAIT_MS: 1800, PAGES: Object.freeze(['panoramica', 'carriera', 'finanze', 'persone']) });
const KEY = 'politicando.pass-promo.v1', SEEN = 'politicando.pass-promo.session', CARD = 'politicando.pass-promo.card', EVERY = 10 * 60_000;
const read = (box, key) => { try { return JSON.parse(box?.getItem(key) ?? 'null'); } catch { return null; } }, write = (box, key, value) => { try { box?.setItem(key, JSON.stringify(value)); return true; } catch { return false; } };

// May the bar appear? A pure answer, with the reason when it may not (scripts/check-pass-promo.mjs).
export function mayShow({ enabled, pass, page, blockers = [], shownThisSession, lastAt, now, cooldownHours = PROMO.COOLDOWN_HOURS }) {
  if (!enabled) return [false, 'disattivata']; if (!pass) return [false, 'nessun Pass']; if (pass.season?.state !== 'in-corso' || pass.season.road === false) return [false, 'stagione chiusa']; if (pass.premium?.active) return [false, 'ha Premium'];
  if (!PROMO.PAGES.includes(page)) return [false, 'pagina']; if (blockers.length) return [false, blockers[0]]; if (shownThisSession) return [false, 'già vista in questa visita'];
  const passed = now - (Number(lastAt) || 0); if (passed >= 0 && passed < cooldownHours * 3_600_000) return [false, 'pausa']; return [true, ''];
}
export const promoText = pass => { const free = (pass.claimable ?? []).filter(item => item.track === 'free' || item.track === 'bonus').length;
  return free ? { title: free === 1 ? 'Hai un premio da riscattare' : `Hai ${free} premi da riscattare`, text: `Sei al livello ${pass.level} del Politicando Pass: il percorso gratuito è già tuo.`, action: 'Riscatta' } : { title: `Politicando Pass, livello ${pass.level}`, text: 'Premium aggiunge un premio a ogni livello e 3 casse, compresi i livelli già raggiunti.', action: 'Guarda i premi' }; };

// `home()`: the opening page is on screen with nothing above it (true), or it is there but something is open (false), or it is not there (null).
export function createPassPromo({ call, signedIn, seasonOn, enabled, page, blockers, home = () => null, service = null, avatar = () => ({}), open, openShop = () => {}, disable, translate = () => {}, doc = document, now = () => Date.now(), device = globalThis.localStorage, session = globalThis.sessionStorage }) {
  let pass = null, passAt = 0, who = '', at = 0, busy = false, timer = null, bar = null, windowOpen = false, day = null;
  const drop = () => { bar?.remove(); bar = null; };
  async function refresh(force = false) {
    const user = signedIn() || ''; if (user !== who) { who = user; pass = null; at = 0; day = null; drop(); }
    if (!user || !seasonOn() || busy || (!force && now() - at < EVERY)) return pass;
    busy = true; at = now(); try { const answer = await call('/api/account/pass'); if (signedIn() === user) { pass = answer?.season ? answer : null; passAt = Date.now(); } } catch { at = now() - EVERY + 30_000; /* without the service there is no invitation; asked again in half a minute */ } finally { busy = false; } return pass;
  }
  // what the server says of the day of this account; asked once, then only when its pause is over
  async function dayOf() {
    const user = signedIn(); if (day?.user === user && (day.may || now() < day.until)) return day;
    try { const out = await call('/api/account/promo'); day = { user, may: out?.may === true, recent: out?.recent ?? [], until: Date.parse(out?.nextAt ?? '') || now() + EVERY }; } catch { day = { user, may: false, recent: [], until: now() + 60_000 }; }
    return day;
  }
  // the note is written BEFORE anything is drawn; only the request that wrote it may show something
  async function take(kind) {
    const user = signedIn(); if (!write(session, SEEN, 1)) return false;
    try { const out = await call('/api/account/promo', { method: 'POST', body: { kind } }); day = { user, may: false, recent: day?.recent ?? [], until: now() + PROMO.COOLDOWN_HOURS * 3_600_000 }; if (out?.shown === true) { write(device, KEY, { at: now(), user }); return signedIn() === user; } } catch { /* the service did not answer: nothing is shown in this visit */ }
    return false;
  }
  const answered = answer => { void call('/api/account/promo/answer', { method: 'POST', body: { answer } }).catch(() => {}); if (answer === 'spenta') disable(); };
  const paused = () => { const last = read(device, KEY); return Boolean(last && (!last.user || last.user === signedIn()) && now() - (last.at ?? 0) >= 0 && now() - (last.at ?? 0) < PROMO.COOLDOWN_HOURS * 3_600_000); };
  const verdict = () => mayShow({ enabled: enabled(), pass, page: page(), blockers: blockers(), shownThisSession: Boolean(read(session, SEEN)), lastAt: paused() ? read(device, KEY)?.at : 0, now: now() });
  async function tick() {
    timer = null; if (bar || windowOpen || !enabled() || !signedIn() || read(session, SEEN) || paused()) return;
    const place = home(); if (!(await dayOf()).may) return; await refresh();
    if (place !== null) { if (home() === true) await showWindow(); else if (home() === false) again(); return; }
    const [may, why] = verdict(); if (may) { if (await take(promoKind())) { if (verdict()[1] === 'già vista in questa visita' || verdict()[0]) showBar(); } } else if (pass && !pass.premium?.active && why !== 'stagione chiusa') again();   // something is open: it waits for the next pause
  }
  const again = () => { clearTimeout(timer); timer = setTimeout(tick, home() === null ? PROMO.WAIT_MS : PROMO.HOME_WAIT_MS); };
  const promoKind = () => ((pass?.claimable ?? []).some(item => item.track !== 'premium') ? 'pass-premi' : 'pass');
  async function showWindow() {
    const m = await import('./daily-promo.js?v=20261228-2'), choice = m.choosePromo({ pass, passAt, recent: day?.recent ?? [], service, now: Date.now() });
    if (!choice || home() !== true || windowOpen) return;
    windowOpen = true;
    try {
      if (!(await take(choice.kind)) || home() !== true) return;
      const { answer, open: target } = await m.openPromo(choice, { pass, passAt, avatar: avatar() }, { translate, doc }); answered(answer);
      if (target?.hub) open(); else if (target?.shop) openShop(target.shop, { product: target.product });
    } finally { windowOpen = false; }
  }
  function showBar() {
    if (bar || blockers().length || !PROMO.PAGES.includes(page())) return; const text = promoText(pass);
    bar = doc.createElement('aside'); bar.className = 'pass-promo'; bar.setAttribute('aria-label', 'Politicando Pass');
    bar.innerHTML = `<span class="pass-promo-art" aria-hidden="true">${chestSvg('tricolore', { size: 76 })}</span><div><b>${esc(text.title)}</b><p>${esc(text.text)}</p></div><div class="pass-promo-do"><button type="button" class="pass-promo-go" data-pass-promo="open">${esc(text.action)}</button><button type="button" class="pass-promo-off" data-pass-promo="off">Non mostrare più</button></div><button type="button" class="pass-promo-x" data-pass-promo="close" aria-label="Chiudi"><span aria-hidden="true">×</span></button>`;
    bar.addEventListener('click', event => { const what = event.target.closest('[data-pass-promo]')?.dataset.passPromo; if (!what) return; drop(); answered({ open: 'aperta', off: 'spenta', close: 'non-ora' }[what]); if (what === 'open') open(); }); doc.body.append(bar);
  }
  // the card of the menu is put away until the next day by whoever does not want it now
  doc.addEventListener('click', event => { const x = event.target.closest?.('[data-pass-card-hide]'); if (!x) return; event.preventDefault(); event.stopPropagation(); write(device, CARD, { at: now() }); x.closest('.menu-pass-box')?.remove(); }, true);
  return {
    refresh, verdict, get visible() { return Boolean(bar) || windowOpen; },
    // called after each drawing of the page: it waits for a pause, and goes away by itself when the page stops being at rest
    sync() { if (bar && (blockers().length || !PROMO.PAGES.includes(page()) || pass?.premium?.active)) drop(); if (windowOpen && home() === null) doc.querySelector('.pday-overlay')?.dispatchEvent(new Event('pday-drop')); if (!timer && !bar && !windowOpen) again(); },
    // the card of the opening menu: where the player is in the season; not there without a season, with Premium, or when the invitations are off
    card() { if (!enabled() || !seasonOn() || !signedIn() || !pass || pass.premium?.active || pass.season?.state !== 'in-corso') return ''; const hidden = now() - (read(device, CARD)?.at ?? 0); if (hidden >= 0 && hidden < PROMO.COOLDOWN_HOURS * 3_600_000) return ''; const text = promoText(pass), share = Math.round(Math.min(30, pass.level) / 30 * 100);
      return `<div class="menu-pass-box"><button type="button" class="menu-pass" data-menu="profilo" data-hub-tab="pass"><span class="menu-pass-art" aria-hidden="true">${chestSvg('tricolore', { size: 92 })}</span><span class="menu-pass-body"><strong>Politicando Pass</strong><small>${esc(text.title === `Politicando Pass, livello ${pass.level}` ? 'Un premio a ogni livello, con Premium' : text.title)}</small><span class="menu-pass-bar" aria-hidden="true"><i style="width:${share}%"></i></span><small class="menu-pass-level">Livello ${pass.level} di 30</small></span><span class="menu-shop-go" aria-hidden="true">${glyph('steady', 20)}</span></button><button type="button" class="menu-pass-hide" data-pass-card-hide aria-label="Nascondi fino a domani" title="Nascondi fino a domani"><span aria-hidden="true">×</span></button></div>`; }
  };
}
