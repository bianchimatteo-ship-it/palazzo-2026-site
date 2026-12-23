// The invitation to the Politicando Pass outside the shop: the card of the opening menu and ONE quiet bar in the game.
// The bar: at most once for each visit (sessionStorage), then nothing for COOLDOWN_HOURS (kept on this device), only on a page of the career that is at rest — no scene, vote, dialog, wizard, tutorial, notice or match (`quiet`
// answers with the same reasons that keep the ads away) — never to whoever has Premium, never when «Inviti al Pass» is off in Settings. It says what is true of this account now (level, prizes to take): no countdown, no scarcity, no price.
import { chestSvg } from './prize-art.js?v=20261223-4';
import { glyph } from './visuals.js?v=20261223-4';
import { esc } from './sections-kit.js?v=20261223-4';

export const PROMO = Object.freeze({ COOLDOWN_HOURS: 24, WAIT_MS: 9000, PAGES: Object.freeze(['panoramica', 'carriera', 'finanze', 'persone']) });
const KEY = 'politicando.pass-promo.v1', SEEN = 'politicando.pass-promo.session', EVERY = 10 * 60_000;
const read = (box, key) => { try { return JSON.parse(box?.getItem(key) ?? 'null'); } catch { return null; } }, write = (box, key, value) => { try { box?.setItem(key, JSON.stringify(value)); return true; } catch { return false; } };

// May the bar appear? A pure answer, with the reason when it may not (scripts/check-pass-promo.mjs).
export function mayShow({ enabled, pass, page, blockers = [], shownThisSession, lastAt, now, cooldownHours = PROMO.COOLDOWN_HOURS }) {
  if (!enabled) return [false, 'disattivata']; if (!pass) return [false, 'nessun Pass']; if (pass.season?.state !== 'in-corso') return [false, 'stagione chiusa']; if (pass.premium?.active) return [false, 'ha Premium'];
  if (!PROMO.PAGES.includes(page)) return [false, 'pagina']; if (blockers.length) return [false, blockers[0]]; if (shownThisSession) return [false, 'già vista in questa visita'];
  const passed = now - (Number(lastAt) || 0); if (passed >= 0 && passed < cooldownHours * 3_600_000) return [false, 'pausa']; return [true, ''];
}
export const promoText = pass => { const free = (pass.claimable ?? []).filter(item => item.track === 'free' || item.track === 'bonus').length;
  return free ? { title: free === 1 ? 'Hai un premio da riscattare' : `Hai ${free} premi da riscattare`, text: `Sei al livello ${pass.level} del Politicando Pass: il percorso gratuito è già tuo.`, action: 'Riscatta' } : { title: `Politicando Pass, livello ${pass.level}`, text: 'Premium aggiunge un premio a ogni livello e 3 casse, compresi i livelli già raggiunti.', action: 'Guarda i premi' }; };

export function createPassPromo({ call, signedIn, seasonOn, enabled, page, blockers, open, disable, doc = document, now = () => Date.now(), device = globalThis.localStorage, session = globalThis.sessionStorage }) {
  let pass = null, who = '', at = 0, busy = false, timer = null, bar = null;
  const drop = () => { bar?.remove(); bar = null; };
  async function refresh(force = false) {
    const user = signedIn() || ''; if (user !== who) { who = user; pass = null; at = 0; drop(); }
    if (!user || !seasonOn() || busy || (!force && now() - at < EVERY)) return pass;
    busy = true; at = now(); try { const answer = await call('/api/account/pass'); if (signedIn() === user) pass = answer?.season ? answer : null; } catch { at = now() - EVERY + 30_000; /* without the service there is no invitation; asked again in half a minute */ } finally { busy = false; } return pass;
  }
  const verdict = () => mayShow({ enabled: enabled(), pass, page: page(), blockers: blockers(), shownThisSession: Boolean(read(session, SEEN)), lastAt: read(device, KEY)?.at, now: now() });
  async function tick() {
    timer = null; if (bar || !enabled() || !signedIn() || read(session, SEEN) || now() - (read(device, KEY)?.at ?? 0) < PROMO.COOLDOWN_HOURS * 3_600_000) return; await refresh(); const [may, why] = verdict(); if (may) show(); else if (pass && !pass.premium?.active && why !== 'stagione chiusa') timer = setTimeout(tick, PROMO.WAIT_MS);   // something is open: it waits for the next pause
  }
  function show() {
    // written before it is drawn: a reload cannot show it twice
    if (!write(session, SEEN, 1)) return; write(device, KEY, { at: now() }); const text = promoText(pass);
    bar = doc.createElement('aside'); bar.className = 'pass-promo'; bar.setAttribute('aria-label', 'Politicando Pass');
    bar.innerHTML = `<span class="pass-promo-art" aria-hidden="true">${chestSvg('tricolore', { size: 76 })}</span><div><b>${esc(text.title)}</b><p>${esc(text.text)}</p></div><div class="pass-promo-do"><button type="button" class="pass-promo-go" data-pass-promo="open">${esc(text.action)}</button><button type="button" class="pass-promo-off" data-pass-promo="off">Non mostrare più</button></div><button type="button" class="pass-promo-x" data-pass-promo="close" aria-label="Chiudi"><span aria-hidden="true">×</span></button>`;
    bar.addEventListener('click', event => { const what = event.target.closest('[data-pass-promo]')?.dataset.passPromo; if (!what) return; drop(); if (what === 'open') open(); if (what === 'off') disable(); }); doc.body.append(bar);
  }
  return {
    refresh, verdict, get visible() { return Boolean(bar); },
    // called after each drawing of the page: it waits for a pause, and goes away by itself when the page stops being at rest
    sync() { if (bar && (blockers().length || !PROMO.PAGES.includes(page()) || pass?.premium?.active)) drop(); if (!timer && !bar) timer = setTimeout(tick, PROMO.WAIT_MS); },
    // the card of the opening menu: where the player is in the season; not there without a season, with Premium, or when the invitations are off
    card() { if (!enabled() || !seasonOn() || !signedIn() || !pass || pass.premium?.active || pass.season?.state !== 'in-corso') return ''; const text = promoText(pass), share = Math.round(Math.min(30, pass.level) / 30 * 100);
      return `<button type="button" class="menu-pass" data-menu="profilo" data-hub-tab="pass"><span class="menu-pass-art" aria-hidden="true">${chestSvg('tricolore', { size: 92 })}</span><span class="menu-pass-body"><strong>Politicando Pass</strong><small>${esc(text.title === `Politicando Pass, livello ${pass.level}` ? 'Un premio a ogni livello, con Premium' : text.title)}</small><span class="menu-pass-bar" aria-hidden="true"><i style="width:${share}%"></i></span><small class="menu-pass-level">Livello ${pass.level} di 30</small></span><span class="menu-shop-go" aria-hidden="true">${glyph('steady', 20)}</span></button>`; }
  };
}
