// The gestures of the characters in the browser: the arms stay on the body (the shoulder and the elbow are fixed joints, whatever the angle), the hand is where `handOf` says (what somebody holds is drawn there),
// the gestures made in front of the body bring the hands there, and the shot that follows a walk ends with the head in the picture.
import assert from 'node:assert/strict';
import { chromeAvailable, withBrowser } from './lib/browser.mjs';
if (!chromeAvailable) { console.log('Gesti: saltati, Chrome non trovato.'); process.exit(0); }
let checks = 0; const ok = (value, label) => { assert.ok(value, label); checks++; };
await withBrowser(async ({ evaluate, viewport, goto, pause, version }) => {
  await viewport(1000, 800); await goto('');
  const rows = await evaluate(`import('/src/ui/stage-art.js?v=${version}').then(async m => {
    document.documentElement.dataset.sceneMotion = 'off'; const box = document.createElement('div'); box.style.cssText = 'position:fixed;left:0;top:0;z-index:99999'; document.body.append(box); const out = [];
    for (const posture of ['stand', 'sit']) for (const gesture of Object.keys(m.GESTURES)) for (const facing of [1, -1]) {
      const pose = { x: 300, y: 330, s: 1, posture, gesture, facing, visible: true };
      box.innerHTML = '<svg viewBox="0 0 600 400" width="600" height="400">' + m.actorSvg({ id: 'a', role: 'ospite', name: 'A' }, { ...pose, posture: 'stand' }, 'g') + '</svg>';
      const at = (el, x, y) => { const p = new DOMPoint(x, y).matrixTransform(el.getScreenCTM()); return [p.x, p.y]; };
      const arm = box.querySelector('.st-arm-r'), fore = arm.querySelector('.st-fore'), hand = fore.querySelector('circle:last-of-type');
      out.push({ gesture, facing, posture, shoulder: at(arm, 44, -185), elbowUp: at(arm, 44, -151), elbowDown: at(fore, 44, -151), hand: at(hand, 44, -100), want: m.handOf({ ...pose, posture: 'stand' }), left: at(box.querySelector('.st-arm-l .st-fore'), -44, -100) });
    } box.remove(); return out; })`);
  const near = (a, b, d) => Math.hypot(a[0] - b[0], a[1] - b[1]) <= d;
  for (const r of rows) {
    ok(near(r.shoulder, [300 + 44 * r.facing, 145], 1.5), `${r.gesture}: il braccio resta sulla spalla (${r.shoulder}).`);
    ok(near(r.elbowUp, r.elbowDown, 1), `${r.gesture}: il gomito non si stacca.`);
    ok(near(r.hand, r.want, 1.5), `${r.gesture}: la mano è dove il gioco la calcola (${r.hand} / ${r.want}).`);
  }
  for (const g of ['applaude', 'incrocia', 'ringrazia', 'piega', 'appunti', 'sedutoRiposo']) { const r = rows.find(item => item.gesture === g); ok(Math.abs(r.hand[0] - 300) < 26 && Math.abs(r.left[0] - 300) < 26, `${g}: le due mani stanno davanti al corpo.`); }
  for (const g of ['pensa', 'petto', 'scrive']) { const r = rows.find(item => item.gesture === g); ok(Math.abs(r.hand[0] - 300) < 26, `${g}: la mano sta davanti al corpo.`); }
  const camera = await evaluate(`import('/src/ui/stage-art.js?v=${version}').then(m => ({ follow: m.CAMERAS.follow, scale: m.depthScale(222) }))`);
  const top = 180 + camera.follow.s * (222 - 300 * camera.scale - camera.follow.y);
  ok(top > 8, `Alla fine della camminata la testa è nell’inquadratura (${top.toFixed(0)}).`);
  await pause(10);
}, { night: false });
console.log(`Gesti dei personaggi: ${checks} controlli superati.`);
process.exit(0);
