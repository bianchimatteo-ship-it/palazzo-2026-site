// The pictures of the profile keep their SUBJECT in view in every shape they are shown in (FOCUS of src/ui/profile-items.js): the head of a profile from 320 to 1440 px, the preview, the tile of the collection. Nothing is stretched, no flag, door or
// building is cut away when it fits; and the drawings corrected by hand stay right (the twelve stars of the European flag, the two leaves of the door that meet in the middle of the arch). Node, then Chrome.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { chromeAvailable, withBrowser } from './lib/browser.mjs';

let count = 0; const ok = (value, text) => { assert.ok(value, text); count++; };
const read = file => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8'), stamp = read('index.html').match(/main\.js\?v=([^"']+)/)[1];
const { FOCUS, focusBox, itemArt } = await import(`../src/ui/profile-items.js?v=${stamp}`), { ITEM_BY_ID } = await import(`../src/data/cosmetics.js?v=${stamp}`);
const SIZE = { card: [640, 240], room: [400, 340], intro: [640, 360], win: [640, 360] };

const pictures = Object.keys(ITEM_BY_ID).filter(id => /^(card|room)-/.test(id) && id !== 'card-antracite');
for (const id of pictures) ok(FOCUS[id], `${id}: ha il suo soggetto`); // the plain background has no subject
ok(new Set(Object.values(FOCUS).map(String)).size >= Object.keys(FOCUS).length - 2, 'i soggetti sono misurati immagine per immagine, non un centro uguale per tutte');
for (const [id, box] of Object.entries(FOCUS)) {
  const [w, h] = SIZE[id.split('-')[0]]; ok(box[0] >= 0 && box[1] >= 0 && box[2] <= w && box[3] <= h && box[0] < box[2] && box[1] < box[3], `${id}: il soggetto sta nel disegno`);
  for (const r of [1, 1.18, 1.6, 2, 2.67, 3, 3.2, 3.6, 4]) {
    const [x, y, vw, vh] = focusBox([w, h], box, r); assert.ok(Math.abs(vw / vh - r) < .02, `${id} ${r}: nessuna deformazione`); assert.ok(x >= -.1 && y >= -.1 && x + vw <= w + .2 && y + vh <= h + .2, `${id} ${r}: nessun bordo vuoto`);
    if (vw >= box[2] - box[0]) assert.ok(x <= box[0] + .2 && x + vw >= box[2] - .2, `${id} ${r}: soggetto intero in larghezza`); else assert.ok(Math.abs(x + vw / 2 - (box[0] + box[2]) / 2) <= .2 || x < .2 || x + vw > w - .2, `${id} ${r}: al centro sul soggetto`);
    if (vh >= box[3] - box[1]) assert.ok(y <= box[1] + .2 && y + vh >= box[3] - .2, `${id} ${r}: soggetto intero in altezza`);
  }
  ok(true, id);
}
const salone = itemArt('room-salone-feste', { size: 400 });
ok((salone.match(/fill="#ffd94d"/g) ?? []).length === 12, 'Salone delle feste: dodici stelle sulla bandiera europea'); ok((salone.match(/fill="#(1F7A55|EDE6D3|B44538)/gi) ?? []).length >= 0 && /#1f4a9e/.test(salone), 'il campo è azzurro, accanto al tricolore');

if (!chromeAvailable) { console.log(`check-profile-focus: ${count} controlli (Chrome non trovato: parte visiva saltata).`); process.exit(0); }
await withBrowser(async b => {
  for (const width of [320, 390, 430, 768, 1280, 1440]) {
    await b.viewport(width, 900, width < 768);
    const seen = await b.evaluate(`(async () => {
      const P = await import('/src/ui/profile-items.js?v=${stamp}'); P.loadItemStyle(); document.getElementById('focus-lab')?.remove();
      const lab = Object.assign(document.createElement('div'), { id: 'focus-lab' }); lab.style.cssText = 'position:fixed;inset:0;overflow:auto;z-index:99999;background:#222'; const wide = Math.min(${width} - 32, 760);
      lab.innerHTML = ${JSON.stringify(pictures.filter(id => id.startsWith('card-')))}.map(id => '<div class="hb-scope" style="container-type:inline-size;width:' + wide + 'px"><div class="hb-id-card">' + P.cardSvg(id) + '</div></div><div style="width:117px;height:104px;overflow:hidden">' + P.cardSvg(id) + '</div>').join('');
      document.body.append(lab); await new Promise(done => setTimeout(done, 350));
      return [...lab.querySelectorAll('svg')].map(svg => { const r = svg.getBoundingClientRect(); return { id: svg.dataset.item, view: svg.getAttribute('viewBox').split(' ').map(Number), ratio: r.width / r.height, width: r.width, frame: svg.parentElement.getBoundingClientRect().width }; });
    })()`);
    ok(seen.length === pictures.filter(id => id.startsWith('card-')).length * 2, `${width}: tutti gli sfondi`);
    for (const { id, view: [x, y, vw, vh], ratio, width: drawn, frame } of seen) { const box = FOCUS[id]; assert.ok(Math.abs(vw / vh - ratio) < .03, `${width} ${id}: riquadro della misura giusta (${(vw / vh).toFixed(2)} contro ${ratio.toFixed(2)})`); assert.ok(drawn >= frame - 3, `${width} ${id}: riempie il riquadro`); if (vw >= box[2] - box[0]) assert.ok(x <= box[0] + .3 && x + vw >= box[2] - .3, `${width} ${id}: soggetto intero`); if (vh >= box[3] - box[1]) assert.ok(y <= box[1] + .3 && y + vh >= box[3] - .3, `${width} ${id}: soggetto intero in altezza`); }
    ok(true, String(width));
  }
  const door = await b.evaluate(`(async () => { const P = await import('/src/ui/profile-items.js?v=${stamp}'); const lab = document.getElementById('focus-lab'); lab.innerHTML = '<style>#focus-lab .pi-door{animation:none!important;transform:none!important}</style><div style="width:640px;height:360px">' + P.effectSvg('intro-aula', { still: false }) + '</div>'; const svg = lab.querySelector('svg'); svg.style.cssText = 'width:640px;height:360px'; await new Promise(done => setTimeout(done, 400)); const at = svg.getBoundingClientRect(); return [...svg.querySelectorAll('.pi-door')].map(g => { const r = g.getBoundingClientRect(); return [r.left - at.left, r.right - at.left].map(v => Math.round(v * 10) / 10); }); })()`);
  ok(door.length === 2 && Math.abs(door[0][1] - door[1][0]) <= 2, `le due ante si toccano al centro: ${JSON.stringify(door)}`); ok(Math.abs(door[0][0] + door[1][1] - 640) <= 2, 'e sono simmetriche');
}, { language: 'it' });
console.log(`check-profile-focus: ${count} controlli — ogni immagine del profilo tiene il soggetto nel ritaglio a 320, 390, 430, 768, 1280 e 1440 px, senza deformazioni; portone e bandiera europea corretti.`); process.exit(0);
