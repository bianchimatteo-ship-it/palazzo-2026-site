// Every headwear is anchored to the skull of the avatar: its drawing reaches the hairline (it never floats above the head), stays inside the drawing and keeps the premium entitlement.
import assert from 'node:assert/strict';
import { withBrowser } from './lib/browser.mjs';
import { PREMIUM_OPTIONS, PREMIUM_ENTITLEMENT } from '../src/core/avatar.js';

const hats = PREMIUM_OPTIONS.headwear.map(item => item.id).filter(id => id !== 'nessuno');
assert.equal(PREMIUM_ENTITLEMENT.headwear, 'accessories', 'I copricapi restano nel pacchetto accessori.');
assert.equal(PREMIUM_ENTITLEMENT.outfit, 'wardrobe_presidential', 'Gli abiti restano nel guardaroba presidenziale.');
await withBrowser(async page => {
  const rows = await page.evaluate(`(async () => {
    const v = document.querySelector('script[type=module]').src.split('v=')[1];
    const { headwearSvg, loadSeasonArt } = await import('/src/ui/avatar-svg.js?v=' + v); await loadSeasonArt();
    const out = [];
    for (const id of ${JSON.stringify(hats)}) {
      const holder = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      holder.setAttribute('viewBox', '0 0 120 120'); holder.setAttribute('width', 120); holder.setAttribute('height', 120);
      holder.innerHTML = '<g id="h">' + headwearSvg(id) + '</g>'; document.body.appendChild(holder);
      const box = holder.querySelector('#h').getBBox();
      out.push({ id, x: box.x, y: box.y, w: box.width, h: box.height });
      holder.remove();
    }
    return out;
  })()`);
  for (const row of rows) {
    assert.ok(row.w > 0 && row.h > 0, `${row.id}: disegno vuoto.`);
    assert.ok(row.y + row.h >= 32, `${row.id}: non arriva all’attaccatura dei capelli (fondo a ${(row.y + row.h).toFixed(1)}), galleggia sopra la testa.`);
    assert.ok(row.y + row.h <= 48, `${row.id}: scende oltre la fronte (fondo a ${(row.y + row.h).toFixed(1)}).`);
    assert.ok(row.y >= -1 && row.x >= 8 && row.x + row.w <= 112, `${row.id}: esce dal disegno (${row.x.toFixed(0)},${row.y.toFixed(0)} ${row.w.toFixed(0)}x${row.h.toFixed(0)}).`);
    assert.ok(row.x + row.w / 2 > 52 && row.x + row.w / 2 < 70, `${row.id}: non è centrato sul cranio.`);
  }
  console.log(`Copricapi ancorati al cranio: ${rows.length} (attaccatura, centratura, limiti del disegno), pacchetti accessori e guardaroba invariati.`);
}, { language: 'it' });
