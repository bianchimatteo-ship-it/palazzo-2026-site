// The motion of the interface (ui/motion-kit.js): with «Complete» the rings fill, the figures count up and the bars grow, once per page and week; with «Ridotte», «Disattivate» or the system's
// prefers-reduced-motion the markup stays on its final values and nothing moves; a new page replaces the animation in progress; once it ends nothing keeps running (no frame left).
import assert from 'node:assert/strict';
import { chromeAvailable, withBrowser } from './lib/browser.mjs';

if (!chromeAvailable) { console.log('Saltato: Chrome non trovato.'); process.exit(0); }
await withBrowser(async ({ evaluate, version, pause }) => {
  const run = body => evaluate(`(async () => { const kit = await import('/src/ui/motion-kit.js?v=${version}'); ${body} })()`);
  const setup = `const root = document.createElement('div'); root.innerHTML = '<div class="page-wrap"><div class="rg" style="--p:80"><span class="rg-dial"><b>80</b></span></div><b data-count="42">42</b><span class="rg-bar"><i data-grow style="width:60%"></i></span></div>'; document.body.append(root); const state = () => ({ ring: root.querySelector('.rg').style.getPropertyValue('--p'), text: root.querySelector('.rg-dial b').textContent, count: root.querySelector('[data-count]').textContent, width: root.querySelector('[data-grow]').style.width });`;
  // 1. complete: starts from zero, passes through partial values, ends on the exact ones, leaves nothing running
  const full = await run(`${setup} const started = kit.playUiMotion(root, { motion: 'full', key: 'a' }); const first = state(); await new Promise(r => setTimeout(r, 250)); const mid = state(); await new Promise(r => setTimeout(r, 1100)); const end = state(); return { started, first, mid, end, running: kit.uiMotionRunning() };`);
  assert.equal(full.started, true); assert.equal(full.first.text, '0'); assert.equal(full.first.width, '0%');
  assert.ok(Number(full.mid.ring) > 0 && Number(full.mid.ring) < 80 && Number(full.mid.text) > 0 && Number(full.mid.text) < 80, 'A metà il numero e l’anello sono parziali');
  assert.deepEqual(full.end, { ring: '80', text: '80', count: '42', width: '60%' }); assert.equal(full.running, false, 'Finita l’animazione non resta nessun frame');
  // 2. the same page again (a redraw) does not play again
  assert.equal(await run(`${setup} kit.playUiMotion(root, { motion: 'full', key: 'b' }); await new Promise(r => setTimeout(r, 1100)); return kit.playUiMotion(root, { motion: 'full', key: 'b' });`), false);
  // 3. reduced / off: nothing moves, final values at once
  for (const motion of ['reduced', 'off']) {
    const out = await run(`${setup} const played = kit.playUiMotion(root, { motion: '${motion}', key: 'c-${motion}' }); const now = state(); await new Promise(r => setTimeout(r, 300)); return { played, now, later: state(), running: kit.uiMotionRunning() };`);
    assert.equal(out.played, false); assert.deepEqual(out.now, { ring: '80', text: '80', count: '42', width: '60%' }); assert.deepEqual(out.later, out.now); assert.equal(out.running, false);
  }
  // 4. prefers-reduced-motion of the system wins over «Complete»
  const reduced = await run(`${setup} const real = globalThis.matchMedia; globalThis.matchMedia = query => ({ matches: /reduce/.test(query), media: query }); const played = kit.playUiMotion(root, { motion: 'full', key: 'd' }); const now = state(); globalThis.matchMedia = real; return { played, now };`);
  assert.equal(reduced.played, false); assert.deepEqual(reduced.now, { ring: '80', text: '80', count: '42', width: '60%' });
  // 5. a new page interrupts the animation in progress and settles it
  const swap = await run(`${setup} kit.playUiMotion(root, { motion: 'full', key: 'e1' }); await new Promise(r => setTimeout(r, 120)); kit.playUiMotion(document.createElement('div'), { motion: 'full', key: 'e2' }); const now = state(); await new Promise(r => setTimeout(r, 200)); return { now, later: state(), running: kit.uiMotionRunning() };`);
  assert.deepEqual(swap.now, { ring: '80', text: '80', count: '42', width: '60%' }, 'Cambiando pagina l’animazione si chiude sui valori finali'); assert.deepEqual(swap.later, swap.now); assert.equal(swap.running, false);
  console.log('Movimento dell’interfaccia verificato: completo (parziale a metà, valori esatti alla fine, nessun frame residuo), stesso schermo senza ripetizione, ridotto/disattivato/prefers-reduced-motion senza movimento, cambio pagina che chiude l’animazione.');
});
