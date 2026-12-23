// THE OPENING of a chest: the closed case with what it holds, the lid, the light, the prizes one at a time and then together. Everything shown comes from the Worker's answer, which arrives and is saved BEFORE the lid moves: closing the
// app half way, opening again or asking twice shows the same prizes, already in the account. Loaded when a chest is touched; no sound, no library. It is a scene, so it follows
// «Animazioni delle scene di gioco» and the choice of the device: with less motion the pictures follow one another without movement.
import { CHEST_KINDS, CHEST_SOURCES } from '../data/chests.js?v=20261223-8';
import { chestSvg } from './prize-art.js?v=20261223-8';
import { prizeArt, prizeCard, prizeKind, prizeName, prizeRarity, prizeText, promiseHtml } from './prize-view.js?v=20261223-8';
import { esc, loadHubStyle } from './hub-kit.js?v=20261223-8';
import { trapFocus } from './focus-trap.js?v=20261223-8';

const LID_MS = 1500;
const loadStyle = doc => (doc.querySelector('link[data-chest-css]') ? Promise.resolve() : new Promise(resolve => { const link = doc.createElement('link'); link.rel = 'stylesheet'; link.href = new URL('../chest.css?v=20261223-8', import.meta.url).href; link.dataset.chestCss = '1'; link.onload = resolve; link.onerror = resolve; doc.head.append(link); }));
const calm = doc => ['reduced', 'off'].includes(doc.documentElement.dataset.sceneMotion) || Boolean(doc.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

// `chest`: a row of the deposit. `open(id)` → { ok, chest } | { ok: false, text }. `seen(id)`: said once, when the prizes have been shown. Resolves when it closes: { opened }.
export async function openChestScene({ chest, avatar = {}, open, seen = () => {}, translate = () => {}, doc = globalThis.document }) {
  await Promise.all([loadHubStyle(doc), loadStyle(doc)]); doc.querySelector('.kx-overlay')?.remove();
  const kind = CHEST_KINDS[chest.kind], still = calm(doc), root = doc.createElement('div'); let now = chest, stage = chest.state === 'aperta' ? 'riepilogo' : 'chiusa', at = 0, busy = false, error = '', timer = 0, opened = chest.state !== 'disponibile', told = chest.state === 'aperta', leave = () => {};
  root.className = `kx-overlay hb-scope is-${chest.kind}${still ? ' is-still' : ''}`; root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-labelledby', 'kx-title');
  const button = (name, label, tone = '') => `<button type="button" class="hb-button${tone ? ` is-${tone}` : ''}" data-kx-${name}${busy ? ' disabled aria-busy="true"' : ''}>${esc(label)}</button>`;
  const VIEWS = {
    chiusa: () => `<div class="kx-case">${chestSvg(now.kind, { size: 300 })}</div><div class="kx-text"><h2 id="kx-title">${esc(kind.name)}</h2><p>${esc(now.state === 'disponibile' ? kind.text : 'L’hai già aperta, ma non hai visto tutto: i premi sono gli stessi e sono già tuoi.')}</p></div>${now.promise ? promiseHtml(now, avatar) : ''}${error ? `<p class="kx-error" role="alert">${esc(error)}</p>` : ''}<div class="kx-foot">${button('open', busy ? 'Apro…' : 'Apri', 'main')}${button('close', 'Più tardi', 'quiet')}</div>`,
    apertura: () => `<div class="kx-case is-opening">${chestSvg(now.kind, { size: 300, open: true })}</div><div class="kx-text"><h2 id="kx-title">${esc(kind.name)}</h2><p role="status">Si apre…</p></div><div class="kx-foot">${button('skip', 'Salta animazione', 'quiet')}</div>`,
    premio: () => { const prize = now.contents[at]; return `<div class="kx-reveal is-${esc(prize.rarity ?? 'comune')}"><span class="kx-rays" aria-hidden="true"></span><div class="kx-prize">${prizeArt(prize, avatar, 190)}</div></div><div class="kx-text" role="status" aria-live="polite"><small class="kx-rarity is-${esc(prize.rarity ?? 'comune')}">${esc(prizeRarity(prize))}</small><h2 id="kx-title">${esc(prizeName(prize))}</h2><b>${esc(prizeKind(prize))}</b><p>${esc(prizeText(prize))}</p></div><div class="kx-case is-low">${chestSvg(now.kind, { size: 150, open: true })}</div><div class="kx-foot">${button('next', at + 1 < now.contents.length ? `Continua (${at + 1} di ${now.contents.length})` : 'Continua', 'main')}${button('skip', 'Salta animazione', 'quiet')}</div>`; },
    riepilogo: () => `<div class="kx-text"><h2 id="kx-title">${now.contents.length === 2 ? 'I tuoi due premi' : 'I tuoi tre premi'}</h2><p>${esc(kind.name)} · ${esc(CHEST_SOURCES[now.source] ?? '')}</p></div><ul class="hb-prize-cards is-sum">${now.contents.map(prize => prizeCard(prize, avatar, { size: 130 })).join('')}</ul><p class="kx-where">${now.contents.some(prize => prize.kind === 'oggetto') ? 'Gli oggetti sono nel tuo profilo e nell’editor dell’avatar. ' : ''}${now.contents.some(prize => prize.kind === 'buono') ? 'I buoni sono qui nel deposito.' : ''}</p><div class="kx-foot">${button('close', 'Continua', 'main')}${button('again', 'Rivedi', 'quiet')}</div>`
  };
  const draw = focus => { root.innerHTML = `<div class="kx-stage is-${stage}" data-stage="${stage}"><button type="button" class="hb-close kx-x" data-kx-close aria-label="Chiudi"><span aria-hidden="true">×</span></button>${VIEWS[stage]()}</div>`; translate(root); if (focus) root.querySelector('.kx-foot .hb-button')?.focus({ preventScroll: true }); };
  const go = next => { clearTimeout(timer); stage = next; draw(true); if (stage === 'riepilogo' && !told) { told = true; Promise.resolve(seen(now.id)).catch(() => {}); } if (stage === 'apertura') timer = setTimeout(() => { at = 0; go('premio'); }, still ? 0 : LID_MS); };
  async function start() {
    if (busy) return; busy = true; error = ''; draw();
    const out = await open(now.id).catch(() => null); busy = false; if (!root.isConnected) return;
    if (!out?.ok) { error = out?.text ?? 'Il servizio non risponde. La cassa resta tua: riprova quando torna la rete.'; return draw(true); }
    now = out.chest; opened = true; go('apertura');
  }
  doc.body.append(root); draw();
  return new Promise(resolve => {
    leave = () => { clearTimeout(timer); root.remove(); release(); resolve({ opened }); };
    root.addEventListener('click', event => {
      event.stopPropagation(); const hit = name => event.target.closest(`[data-kx-${name}]`);
      if (hit('close')) return leave();
      if (hit('open')) return void start();
      if (hit('skip')) return go('riepilogo');
      if (hit('next')) { at += 1; return go(at < now.contents.length ? 'premio' : 'riepilogo'); }
      if (hit('again')) { at = 0; return go('apertura'); }
    });
    const release = trapFocus(root, { onEscape: () => leave(), initial: '.kx-foot .hb-button', doc });
  });
}
