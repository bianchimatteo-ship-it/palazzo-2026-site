// The entry of a page plays ONCE per real navigation (ZIP50 Prompt 2, 2.11): never again for a redraw of the same page (a lazy module, an inner tab, a toast, new data), never on the animation of a
// child (an `animationend` of a card or a seat must not end the entry of the wrapper), «Ridotte» gets a short fade and «Disattivate» nothing, and the class never stays on the wrapper.
// Counted in Chrome with animationstart/animationend/animationcancel on the document, on Istituzioni → Parlamento (the page with the lazy modules and the hemicycle).
import { chromeAvailable, createCareerInPage, openCareer, withBrowser } from './lib/browser.mjs';
if (!chromeAvailable) { console.log('Chrome non disponibile: controllo dell’ingresso delle pagine saltato.'); process.exit(0); }
const problems = []; const check = (condition, message) => { if (!condition) problems.push(message); };
await withBrowser(async browser => {
  const { evaluate, viewport, pause, send } = browser;
  const setMotion = value => evaluate(`(() => { const s = JSON.parse(localStorage.getItem('politicando.settings.v1') || '{}'); s.interfaceMotion = ${JSON.stringify(value)}; localStorage.setItem('politicando.settings.v1', JSON.stringify(s)); return true; })()`);
  await createCareerInPage(browser, { weeks: 2 });
  await viewport(1280, 900, false);
  const probe = `(() => { window.__anim = { start: [], end: [], cancel: [] }; for (const kind of ['start', 'end', 'cancel']) document.addEventListener('animation' + kind, e => window.__anim[kind].push({ t: performance.now(), at: e.target.getAnimations().find(a => a.animationName === e.animationName)?.currentTime ?? 0, name: e.animationName, wrap: e.target.classList?.contains('page-wrap') || false, child: e.target.parentElement?.classList?.contains('page-wrap') || false, cls: String(e.target.className?.baseVal ?? e.target.className ?? '').slice(0, 30) }), true); return true; })()`;
  const counts = () => evaluate(`(() => { const a = window.__anim; const wrap = n => { let first = null, plays = 0; for (const x of a.start.filter(x => x.wrap && x.name === n)) { if (first !== null && x.at >= x.t - first - 60) continue; plays++; first = x.t - x.at; } return plays; }; return { wrapFull: wrap('mu-page'), wrapSoft: wrap('mu-page-soft'), children: a.start.filter(x => x.child).length, seats: a.start.filter(x => /ui-seat/.test(x.name)).length, entering: Boolean(document.querySelector('.page-wrap.is-entering')) }; })()`);
  const reset = () => evaluate('(() => { window.__anim.start.length = 0; window.__anim.end.length = 0; window.__anim.cancel.length = 0; return true; })()');
  const go = async page => { await evaluate(`location.hash = ${JSON.stringify('#' + page)}, true`); await pause(1600); };

  // ---- «Complete»
  await setMotion('full');
  await openCareer(browser); await pause(1200); await evaluate(probe);
  await go('parlamento');
  let c = await counts();
  // (a page drawn again while it comes in goes on from the same instant, see app.js: what is counted is an entry that starts again FROM THE BEGINNING, not the event of the new element)
  // the first draw of Parlamento is the frame (the lazy modules are not loaded yet): the entry may start on it, or the module may arrive before the first frame and the content just appears; never twice
  check(c.wrapFull <= 1, `Parlamento, primo ingresso con moduli lazy da caricare: al più una entrata (${c.wrapFull}).`);
  check(!c.entering, 'Finita l’entrata la classe is-entering non resta sul contenitore.');
  await reset();
  // redraws of the same page (the two Chambers of the hemicycle; «Fattori e probabilità» goes to Carriera, which is another page and enters on its own): inner tab, a settings write that redraws, a resize
  for (let i = 0; i < 3; i++) { await evaluate(`(() => { const tabs = [...document.querySelectorAll('.page-wrap [data-section-tab="parlamento"], .page-wrap [data-hemi-chamber]')]; (tabs[${i} % Math.max(1, tabs.length)] ?? document.body).click(); return true; })()`); await pause(500); }
  await evaluate(`(async () => { const { store } = await import('/src/core/store.js?v=${browser.version}'); store.dispatchEvent?.(new Event('change')); window.dispatchEvent(new Event('resize')); return true; })()`); await pause(500);
  c = await counts();
  check(c.wrapFull === 0 && c.wrapSoft === 0, `Redraw della stessa pagina (schede interne, ridimensionamento): nessuna nuova entrata (${c.wrapFull + c.wrapSoft}).`);
  check(c.children === 0, `Redraw: nessun pannello figlio del contenitore si anima di nuovo (${c.children}).`);
  check(c.seats === 0, `Redraw: i seggi dell’emiciclo non ripartono (${c.seats}).`);
  await reset();
  await go('governo'); c = await counts();
  check(c.wrapFull === 1, `Cambio pagina: una sola entrata (${c.wrapFull}).`);
  await reset();
  // quick navigation: several pages in a row leave no class behind
  for (const page of ['panoramica', 'parlamento', 'finanze', 'parlamento']) { await evaluate(`location.hash = ${JSON.stringify('#' + page)}, true`); await pause(120); }
  await pause(1500); c = await counts();
  check(!c.entering, 'Navigazione rapida: nessuna classe is-entering rimasta.');
  // ---- «Ridotte»
  await setMotion('reduced'); await openCareer(browser); await pause(1000); await evaluate(probe); await go('parlamento'); await go('governo');
  c = await counts();
  check(c.wrapFull === 0 && c.wrapSoft >= 1, `Ridotte: solo la dissolvenza breve (${c.wrapFull} piene, ${c.wrapSoft} brevi).`);
  check(!c.entering, 'Ridotte: la classe non resta.');
  // ---- «Disattivate»
  await setMotion('off'); await openCareer(browser); await pause(1000); await evaluate(probe); await go('parlamento'); await go('governo');
  c = await counts();
  check(c.wrapFull === 0 && c.wrapSoft === 0, `Disattivate: nessuna entrata (${c.wrapFull + c.wrapSoft}).`);
  // ---- system preference during the page life: «Complete» + prefers-reduced-motion: no entry
  await setMotion('full'); await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await openCareer(browser); await pause(1000); await evaluate(probe); await go('parlamento'); c = await counts();
  check(c.wrapFull === 0 && !c.entering, `Preferenza del sistema «riduci»: nessuna entrata e nessuna classe rimasta (${c.wrapFull}).`);
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'no-preference' }] });
});
if (problems.length) { console.error(`Ingresso pagine: ${problems.length} problemi.`); for (const p of problems) console.error(`- ${p}`); process.exit(1); }
console.log('Ingresso delle pagine verificato in Chrome: una sola entrata per navigazione (Parlamento, Governo), nessun replay su schede interne e ridisegni, seggi dell’emiciclo senza ripartenza, «Ridotte» con dissolvenza breve, «Disattivate» e preferenza del sistema senza movimento, nessuna classe residua dopo navigazione rapida.');
