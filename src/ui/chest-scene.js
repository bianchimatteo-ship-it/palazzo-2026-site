// THE OPENING of a chest, always in this order: the closed case, the touch of the player, the lid and the light, the prizes one at a time, the summary. Nothing that is inside, or that could be inside, is written before the lid has opened, whatever the
// chest and the road that led here (bought, won, left half way, seen again). Everything shown comes from the Worker's answer, which arrives and is saved BEFORE the lid moves: closing the
// app half way, opening again or asking twice shows the same prizes, already in the account. Loaded when a chest is touched; no sound, no library. It is a scene, so it follows
// «Animazioni delle scene di gioco» and the choice of the device: with less motion the pictures follow one another without movement.
import { CHEST_KINDS, CHEST_SOURCES } from '../data/chests.js?v=20261228-1';
import { chestSvg } from './prize-art.js?v=20261228-1';
import { prizeArt, prizeCard, prizeKind, prizeName, prizeRarity, prizeText } from './prize-view.js?v=20261228-1';
import { esc, loadHubStyle } from './hub-kit.js?v=20261228-1';
import { trapFocus } from './focus-trap.js?v=20261228-1';

const LID_MS = Object.freeze({ argento: 1500, tricolore: 1700, presidenziale: 1900 });
// what flies out with the light, by kind of chest: silver sparks, tricolour ribbons, gold stars. Positions are fixed by the number, so that every opening is composed the same way; transform and opacity only
const BURST = Object.freeze({ argento: { n: 12, shapes: ['spark'], colors: ['#e6e9e8', '#c9d6de', '#f4f5f2'] }, tricolore: { n: 20, shapes: ['ribbon', 'spark'], colors: ['#3f9a68', '#f4efe2', '#d0523f'] }, presidenziale: { n: 24, shapes: ['star', 'spark'], colors: ['#f0d28e', '#fff3c9', '#c4a66a'] } });
const SHAPE = Object.freeze({ spark: '<path d="M10 0L12 8L20 10L12 12L10 20L8 12L0 10L8 8Z"/>', ribbon: '<path d="M4 0H14Q18 7 12 11Q8 15 14 20H5Q0 14 6 9Q10 5 4 0Z"/>', star: '<path d="M10 0L12.900 6.700L20 7.300L14.600 12L16.200 19L10 15.300L3.800 19L5.400 12L0 7.300L7.100 6.700Z"/>' });
export function burst(kind) {
  const { n, shapes, colors } = BURST[kind] ?? BURST.argento;
  return `<span class="kx-burst" aria-hidden="true">${Array.from({ length: n }, (_, k) => { const angle = (-170 + (160 / (n - 1)) * k) * Math.PI / 180, far = 120 + ((k * 47) % 90); return `<i style="--x:${Math.round(Math.cos(angle) * far)}px;--y:${Math.round(Math.sin(angle) * far)}px;--r:${(k * 83) % 360}deg;--d:${((k * 37) % 26) / 100}s"><svg viewBox="0 0 20 20" width="${10 + (k * 5) % 9}" height="${10 + (k * 5) % 9}" fill="${colors[k % colors.length]}">${SHAPE[shapes[k % shapes.length]]}</svg></i>`; }).join('')}</span>`;
}
const TOTAL = Object.freeze({ 2: 'I tuoi due premi', 3: 'I tuoi tre premi', 4: 'I tuoi quattro premi', 5: 'I tuoi cinque premi', 6: 'I tuoi sei premi', 8: 'I tuoi otto premi', 9: 'I tuoi nove premi' });
const RARE = new Set(['prestigioso', 'esclusivo']);
const loadStyle = doc => (doc.querySelector('link[data-chest-css]') ? Promise.resolve() : new Promise(resolve => { const link = doc.createElement('link'); link.rel = 'stylesheet'; link.href = new URL('../chest.css?v=20261228-1', import.meta.url).href; link.dataset.chestCss = '1'; link.onload = resolve; link.onerror = resolve; doc.head.append(link); }));
const calm = doc => ['reduced', 'off'].includes(doc.documentElement.dataset.sceneMotion) || Boolean(doc.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

// The pictures a moment needs, decoded before it is drawn, so that nothing appears late or for an instant only: `html` is the markup that will show them. A file that does not come does not hold the scene: after `most` milliseconds it goes on.
const decoded = (html, doc, most) => { const make = doc.defaultView?.Image, files = [...new Set([...html.matchAll(/(?:href|src)="([^"#]+\.(?:webp|png|jpe?g|avif|svg)[^"]*)"/g)].map(m => m[1]))]; if (!make || !files.length) return Promise.resolve(); return Promise.race([Promise.allSettled(files.map(src => { const image = new make(); image.src = src; return image.decode(); })), new Promise(resolve => setTimeout(resolve, most))]); };

// `chest`: a row of the deposit. `open(id)` → { ok, chest } | { ok: false, text }. `seen(id)`: said once, when the prizes have been shown. Resolves when it closes: { opened, item } (`item`: the object whose sheet was asked for, to use it).
export async function openChestScene({ chest, avatar = {}, open, seen = () => {}, translate = () => {}, doc = globalThis.document }) {
  await Promise.all([loadHubStyle(doc), loadStyle(doc)]); doc.querySelector('.kx-overlay')?.remove();
  const kind = CHEST_KINDS[chest.kind], still = calm(doc), root = doc.createElement('div'); let turned = 0, now = chest, stage = 'chiusa', at = 0, busy = false, error = '', timer = 0, opened = chest.state !== 'disponibile', told = chest.state === 'aperta', item = null, leave = () => {};
  root.className = `kx-overlay hb-scope is-${chest.kind}${still ? ' is-still' : ''}`; root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-labelledby', 'kx-title');
  const button = (name, label, tone = '') => `<button type="button" class="hb-button${tone ? ` is-${tone}` : ''}" data-kx-${name}${busy ? ' disabled aria-busy="true"' : ''}>${esc(label)}</button>`;
  const VIEWS = {
    chiusa: () => `<div class="kx-case is-touch" title="Tocca la cassa per aprirla"><span class="kx-aura" aria-hidden="true"></span>${chestSvg(now.kind, { size: 300, strip: true })}</div><div class="kx-text"><h2 id="kx-title">${esc(kind.name)}</h2><p>${esc(now.state === 'disponibile' ? 'È tua. Aprila quando vuoi.' : now.state === 'aperta' ? 'L’hai già aperta: rivedi l’apertura. I premi sono gli stessi e sono già tuoi.' : 'L’avevi aperta senza vedere tutto: i premi sono gli stessi e sono già tuoi.')}</p></div>${error ? `<p class="kx-error" role="alert">${esc(error)}</p>` : ''}<div class="kx-foot"><button type="button" class="primary-button is-hero kx-go" data-kx-open${busy ? ' disabled aria-busy="true"' : ''}>${busy ? 'Apro…' : 'Apri la cassa'}</button>${button('close', 'Più tardi', 'quiet')}</div>`,
    apertura: () => `<div class="kx-case is-opening"><span class="kx-aura" aria-hidden="true"></span><span class="kx-beam" aria-hidden="true"></span>${chestSvg(now.kind, { size: 300, open: true, strip: true })}${burst(now.kind)}</div><div class="kx-text"><h2 id="kx-title">${esc(kind.name)}</h2><p role="status">Si apre…</p></div><div class="kx-foot">${button('skip', 'Salta animazione', 'quiet')}</div>`,
    premio: () => { const prize = now.contents[at], rare = RARE.has(prize.rarity) && prize.kind === 'oggetto'; return `<div class="kx-reveal is-${esc(prize.rarity ?? 'comune')}${rare ? ' is-rare' : ''}"><span class="kx-rays" aria-hidden="true"></span><span class="kx-ring" aria-hidden="true"></span>${rare ? burst(now.kind) : ''}<div class="kx-prize">${prizeArt(prize, avatar, 190)}</div></div><ol class="kx-pips" aria-hidden="true">${now.contents.map((_, k) => `<li${k === at ? ' class="is-on"' : k < at ? ' class="is-past"' : ''}></li>`).join('')}</ol><div class="kx-text" role="status" aria-live="polite"><small class="kx-rarity is-${esc(prize.rarity ?? 'comune')}">${prize.bonus ? '<b>Premio bonus</b> ' : ''}<span>${esc(prizeRarity(prize))}</span></small><h2 id="kx-title">${esc(prizeName(prize))}</h2><b>${esc(prizeKind(prize))}</b><p>${esc(prizeText(prize))}</p></div><div class="kx-case is-low">${chestSvg(now.kind, { size: 150, open: true })}</div><div class="kx-foot">${button('next', at + 1 < now.contents.length ? `Continua (${at + 1} di ${now.contents.length})` : 'Continua', 'main')}${button('skip', 'Salta animazione', 'quiet')}</div>`; },
    riepilogo: () => `<div class="kx-text"><h2 id="kx-title">${esc(TOTAL[now.contents.length] ?? 'I tuoi premi')}</h2><p>${esc(kind.name)} · ${esc(CHEST_SOURCES[now.source] ?? '')}</p></div><ul class="hb-prize-cards is-sum" data-n="${now.contents.length}">${now.contents.map(prize => prizeCard(prize, avatar, { size: 130, action: prize.kind === 'oggetto' ? `<button type="button" class="hb-button is-quiet is-small" data-kx-item="${esc(prize.id)}">Vedi e usa</button>` : '' })).join('')}</ul><p class="kx-where">${now.contents.some(prize => prize.kind === 'oggetto') ? 'Gli oggetti sono nel tuo profilo e nell’editor dell’avatar. ' : ''}${now.contents.some(prize => prize.kind === 'buono') ? 'I buoni sono qui nel deposito.' : ''}</p><div class="kx-foot">${button('close', 'Continua', 'main')}${button('again', 'Rivedi', 'quiet')}</div>`
  };
  const draw = focus => { const lid = root.querySelector('.kx-case:not(.is-low) .kc-strip'); root.innerHTML = `<div class="kx-stage is-${stage}" data-stage="${stage}"><button type="button" class="hb-close kx-x" data-kx-close aria-label="Chiudi"><span aria-hidden="true">×</span></button>${VIEWS[stage]()}</div>`; const place = root.querySelector('.kx-case:not(.is-low) .kc-strip'); if (lid && place) place.replaceWith(lid); translate(root); if (focus) root.querySelector('.kx-foot button')?.focus({ preventScroll: true }); };
  // the opening lasts what its lid takes; the first prize waits for the end of it and for its own picture. `turn`: a moment left behind (closed, skipped, seen again) never draws over the one after it
  let turn = 0;
  const go = next => {
    clearTimeout(timer); const mine = ++turn; stage = next; turned = Date.now(); draw(true); if (stage === 'riepilogo' && !told) { told = true; Promise.resolve(seen(now.id)).catch(() => {}); }
    if (stage === 'apertura') { const ready = decoded(now.contents.map(prize => prizeArt(prize, avatar, 190)).join('') + chestSvg(now.kind, { size: 150, open: true }), doc, still ? 400 : 4000); timer = setTimeout(() => void ready.then(() => { if (mine !== turn || !root.isConnected) return; at = 0; go('premio'); }), still ? 0 : LID_MS[now.kind] ?? 1500); }
  };
  async function start() {
    if (busy) return; busy = true; error = ''; root.querySelector('.kx-error')?.remove(); const press = root.querySelector('[data-kx-open]'), mine = turn;
    if (press) { press.disabled = true; press.setAttribute('aria-busy', 'true'); press.textContent = 'Apro…'; translate(press); }   // only the button changes: the chest stays where it is, without a second entrance
    const [out] = await Promise.all([open(now.id).catch(() => null), still ? null : decoded(chestSvg(now.kind, { strip: true }), doc, 2500)]); busy = false; if (!root.isConnected || mine !== turn) return;
    if (!out?.ok) { error = out?.text ?? 'Il servizio non risponde. La cassa resta tua: riprova quando torna la rete.'; root.classList.add('is-again'); return draw(true); }
    now = out.chest; opened = true; go('apertura');
  }
  doc.body.append(root); draw();
  return new Promise(resolve => {
    leave = () => { clearTimeout(timer); turn++; root.remove(); release(); resolve({ opened, item }); };
    root.addEventListener('click', event => {
      event.stopPropagation(); const hit = name => event.target.closest(`[data-kx-${name}]`);
      if (hit('close')) return leave();
      const use = hit('item'); if (use) { item = use.dataset.kxItem; return leave(); }
      if (hit('open')) return void start();
      const link = event.target.closest('button, a, summary, details, input');
      if (hit('skip')) return go('riepilogo');
      if (hit('next')) { at += 1; return go(at < now.contents.length ? 'premio' : 'riepilogo'); }
      if (hit('again')) { at = 0; return go('apertura'); }
      // the picture is a button too: a touch on the chest opens it, a touch on the prize (or on the empty part of the stage) goes on. A second touch of the same gesture is not a new one: half a second must pass from the last change.
      if (link || Date.now() - turned < 500) return;
      if (stage === 'chiusa' && event.target.closest('.kx-case')) return void start();
      if (stage === 'premio' && event.target.closest('.kx-stage')) { at += 1; return go(at < now.contents.length ? 'premio' : 'riepilogo'); }
    });
    const release = trapFocus(root, { onEscape: () => leave(), initial: '.kx-foot button', doc });
  });
}
