// The weekly report («rassegna stampa») and the safe areas, in real Chrome with the safe area EMULATED (CDP Emulation.setSafeAreaInsetsOverride: Android status bar, notch, Dynamic Island, landscape notch).
//   phone portrait (≤ 640 px): the report fills the screen; its HEAD sits below the status bar (inset + 12 px, once: not doubled, not missing), the FOOT with «Continua» is fully on screen above the gesture bar,
//     the middle scrolls, nothing is cut at the sides;
//   wider window / landscape: the report is kept off every edge by at least max(20 px, inset) and never touches the status bar or the notch.
// The head, the foot and the button are always inside the visible area; the head and the foot do not scroll away. Emulated insets are NOT a real phone (see docs/qa). Chrome; skipped without it.
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { chromeAvailable, createCareerInPage, openCareer, withBrowser } from './lib/browser.mjs';
if (!chromeAvailable) { console.log('Rassegna stampa e safe area: SKIPPED (Chrome non trovato, imposta CHROME_PATH).'); process.exit(0); }
const SHOTS = process.argv.find(item => item.startsWith('--shots='))?.split('=')[1];
const CASES = [
  [320, 640, { top: 24, bottom: 0, left: 0, right: 0 }, 'Android 320 px, barra di stato 24'],
  [360, 800, { top: 32, bottom: 0, left: 0, right: 0 }, 'Android 360 px, barra di stato 32'],
  [360, 800, { top: 0, bottom: 0, left: 0, right: 0 }, 'Android 360 px senza inset (WebView che non li comunica)'],
  [393, 873, { top: 40, bottom: 24, left: 0, right: 0 }, 'Android 393 px, barra di stato 40, gesture 24'],
  [375, 812, { top: 44, bottom: 34, left: 0, right: 0 }, 'iPhone X, notch 44'],
  [430, 932, { top: 59, bottom: 34, left: 0, right: 0 }, 'iPhone 14 Pro Max, Dynamic Island 59'],
  [915, 412, { top: 0, bottom: 0, left: 48, right: 48 }, 'Android orizzontale, notch laterale 48'],
  [932, 430, { top: 0, bottom: 21, left: 59, right: 59 }, 'iPhone orizzontale, notch 59'],
  [1024, 768, { top: 24, bottom: 20, left: 0, right: 0 }, 'tablet, barra di stato 24'],
  [1280, 800, { top: 0, bottom: 0, left: 0, right: 0 }, 'computer, nessun inset']
];
const problems = [], rows = [];
const check = (ok, message) => { if (!ok) problems.push(message); };
await withBrowser(async browser => {
  const { evaluate, send, pause, goto, waitFor: wait, version } = browser;
  await createCareerInPage({ evaluate, version }, { weeks: 3 });
  await openCareer(browser);
  await evaluate(`localStorage.setItem('politicando.settings.v1', JSON.stringify({ newsPopup: 'off', sceneMotion: 'off', language: 'it', weeklyReport: 'on', weeksPerTurn: 1 })); true`);
  await goto(); await wait(() => evaluate('Boolean(document.querySelector("[data-menu=continua]"))')); await evaluate('document.querySelector("[data-menu=continua]").click(), true'); await wait(() => evaluate('Boolean(document.querySelector("[data-action=advance]"))'));
  await evaluate(`document.querySelector('[data-action="advance"]').click(); true`);
  await wait(() => evaluate('Boolean(document.querySelector(".weekly-report .weekly-head"))'), 20000); await pause(800);
  for (const platform of ['android', 'ios']) {
    await evaluate(`document.documentElement.classList.remove('platform-ios', 'platform-android'); document.documentElement.classList.add('platform-${platform}'); true`);
    for (const [w, h, insets, label] of CASES) {
      await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 3, mobile: w < 1100 });
      await send('Emulation.setSafeAreaInsetsOverride', { insets });
      await send('Emulation.setTouchEmulationEnabled', { enabled: w < 1100, maxTouchPoints: 5 });
      await pause(450);
      const m = await evaluate(`(() => {
        const box = el => { const r = el.getBoundingClientRect(); return { top: r.top, bottom: r.bottom, left: r.left, right: r.right, height: r.height, width: r.width }; };
        const modal = document.querySelector('.weekly-report'), head = modal.querySelector('.weekly-head'), body = modal.querySelector('.weekly-body'), foot = modal.querySelector('.weekly-foot'), button = foot.querySelector('button');
        const kicker = head.querySelector('.section-kicker') ?? head.firstElementChild;
        const cs = getComputedStyle(head), bs = getComputedStyle(body), fs = getComputedStyle(foot);
        return { vw: innerWidth, vh: innerHeight, modal: box(modal), head: box(head), kicker: box(kicker), body: box(body), foot: box(foot), button: box(button), headPadTop: parseFloat(cs.paddingTop), footPadBottom: parseFloat(fs.paddingBottom), bodyOverflow: bs.overflowY, scrolls: body.scrollHeight > body.clientHeight, scrollTop0: body.scrollTop };
      })()`);
      const inset = insets, phone = w <= 640, tag = `${platform} · ${label}`;
      const e = 1;   // tolerance (px) of the emulation
      check(m.head.top >= 0 && m.foot.bottom <= m.vh + e, `${tag}: testata e piede dentro lo schermo`);
      check(m.kicker.top >= inset.top - e, `${tag}: il titolo (${m.kicker.top.toFixed(1)}) è sotto la barra di stato (${inset.top})`);
      check(m.button.bottom <= m.vh - inset.bottom + e && m.button.top >= inset.top, `${tag}: «Continua» (${m.button.top.toFixed(0)}–${m.button.bottom.toFixed(0)}) è visibile sopra la barra dei gesti (${m.vh - inset.bottom})`);
      check(m.modal.left >= inset.left - e && m.modal.right <= m.vw - inset.right + e, `${tag}: la rassegna non finisce sotto il notch laterale`);
      check(['auto', 'scroll'].includes(m.bodyOverflow), `${tag}: il corpo scorre`);
      check(m.head.bottom <= m.body.top + e && m.body.bottom <= m.foot.top + e, `${tag}: testata, corpo e piede sono tre fasce separate (la testata e il piede restano fissi)`);
      if (phone) {
        check(Math.abs(m.modal.top) <= e && Math.abs(m.modal.height - m.vh) <= e, `${tag}: a schermo intero (${m.modal.top.toFixed(1)}, ${m.modal.height.toFixed(1)} su ${m.vh})`);
        check(Math.abs(m.headPadTop - (12 + inset.top)) <= 0.6, `${tag}: spazio sopra la testata ${m.headPadTop.toFixed(1)} = 12 + ${inset.top} (né doppio né mancante)`);
        check(m.footPadBottom >= inset.bottom + 12 - 0.6 && m.footPadBottom <= inset.bottom + 12.6, `${tag}: spazio sotto il piede ${m.footPadBottom.toFixed(1)} = 12 + ${inset.bottom}`);
      } else {
        check(m.modal.top >= Math.max(20, inset.top) - e && m.modal.bottom <= m.vh - Math.max(20, inset.bottom) + e, `${tag}: la rassegna sta almeno a max(20, inset) dai bordi alto/basso (${m.modal.top.toFixed(0)}–${m.modal.bottom.toFixed(0)} su ${m.vh})`);
        check(m.modal.left >= Math.max(20, inset.left) - e && m.modal.right <= m.vw - Math.max(20, inset.right) + e, `${tag}: la rassegna sta almeno a max(20, inset) dai bordi laterali`);
        check(m.headPadTop <= 20, `${tag}: nessun inset aggiunto una seconda volta nella testata (${m.headPadTop.toFixed(1)})`);
      }
      rows.push(`${tag}: ${w}×${h}, testata ${m.head.top.toFixed(0)}–${m.head.bottom.toFixed(0)}, «Continua» ${m.button.top.toFixed(0)}–${m.button.bottom.toFixed(0)}`);
      if (SHOTS && platform === 'android') { await mkdir(SHOTS, { recursive: true }); const { data } = await send('Page.captureScreenshot', { format: 'png' }); await writeFile(`${SHOTS}/rassegna-${w}x${h}-top${inset.top}.png`, Buffer.from(data, 'base64')); }
    }
  }
});
if (problems.length) { console.error(`Rassegna stampa e safe area: ${problems.length} problemi\n- ${problems.join('\n- ')}`); process.exit(1); }
console.log(`Rassegna stampa e safe area verificate su ${CASES.length} schermi × 2 piattaforme (emulati): testata sotto la barra di stato una sola volta, «Continua» sempre visibile sopra la barra dei gesti, corpo scorrevole, nessun bordo sotto il notch.`);
process.exit(0);
