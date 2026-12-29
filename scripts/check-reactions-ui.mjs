// The twenty-three reactions in a real browser: each has a gesture that starts, lasts, ends and can be played again without moving anything around it; in the shop, in the profile, in the tray, in the chat (sent, received, after a
// reconnection) and in a match. And the aeroplanes of «Scie tricolori»: every smoke is attached to its own aeroplane for the whole scene.      node scripts/check-reactions-ui.mjs [--shots=<new folder>] [--only=gesti|frecce|chat]
import { mkdirSync } from 'node:fs';
import { chromeAvailable, pause, waitFor, withBrowser } from './lib/browser.mjs';
if (!chromeAvailable) { console.log('Chrome non disponibile: NON ESEGUITO.'); process.exit(0); }
const ONLY = process.argv.find(x => x.startsWith('--only='))?.slice(7), part = name => !ONLY || ONLY === name;
const OUT = process.argv.find(x => x.startsWith('--shots='))?.slice(8), port = 8800 + Math.floor(Math.random() * 90); if (OUT) mkdirSync(OUT, { recursive: true });
process.argv[2] = String(port); const { db } = await import('./mp-dev-server.mjs');
let passed = 0; const failures = [], ok = (cond, label, extra = '') => { if (cond) passed++; else { failures.push(label); console.log(`- ${label} ${extra}`); } };
const api = (who, method, path, body) => fetch(`http://127.0.0.1:${port}/api/mp${path}`, { method, headers: { 'content-type': 'application/json', authorization: `Bearer ${who}`, 'idempotency-key': Math.random().toString(36).slice(2).padEnd(12, 'x') }, body: body && JSON.stringify(body) }).then(r => r.json());
let n = 0; const say = (from, to, text) => api(from, 'POST', '/chat/messages', { with: to, id: `prova-${String(++n).padStart(8, '0')}`, ...(text.startsWith(':') ? { reaction: text.slice(1) } : { text }) });
await waitFor(() => fetch(`http://127.0.0.1:${port}/api/mp/status`).then(r => r.ok));
for (const who of ['giulia', 'marco']) await api(who, 'GET', '/hub');
await api('marco', 'POST', '/friends/request', { username: 'giulia' }); await api('giulia', 'POST', '/friends/respond', { username: 'marco', accept: true });
db.sqlite.prepare("INSERT OR IGNORE INTO cosmetic_grants (user_id, item_id, source, granted_at) VALUES ('u-giulia', 'react-stretta', 'prova', '')").run();
try {
  await withBrowser(async ({ evaluate, send, viewport, goto, screenshot, errors, version }) => {
    await send('Page.addScriptToEvaluateOnNewDocument', { source: `try { localStorage.setItem('politicando.account.v1', JSON.stringify({ username: 'giulia', token: 'giulia' })); } catch {}` });
    const has = sel => evaluate(`!!document.querySelector(${JSON.stringify(sel)})`), click = sel => evaluate(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return false; e.click(); return true; })()`), shot = name => OUT ? screenshot(`${OUT}/${name}.png`) : null;
    const wait = (test, label, ms = 8000) => waitFor(test, ms).then(() => ok(true, label), () => ok(false, label)), load = file => `await import('/src/ui/${file}.js?v=${version}')`;
    // what is moving inside one picture, and where it is
    const state = sel => evaluate(`(() => { const s = [...document.querySelectorAll(${JSON.stringify(sel)})].at(-1); if (!s) return null; const list = s.getAnimations({ subtree: true }).filter(a => a.animationName); return { still: s.classList.contains('is-still'), running: list.filter(a => a.playState === 'running').length, all: list.length, at: Math.max(0, ...list.map(a => Number(a.currentTime) || 0)) }; })()`);
    await viewport(1280, 900, false); await goto(); await evaluate(`import('/src/core/settings.js?v=${version}').then(m => { m.saveSetting('interfaceMotion', 'full'); return true; })`); await goto(); await evaluate(`(document.documentElement.dataset.uiMotion = 'full', true)`);

    // ---- one by one: the gesture
    if (part('gesti')) {
    const all = await evaluate(`(async () => {
      const { REACTIONS } = await import('/src/data/reactions.js?v=${version}'), play = ${load('reaction-play')}, items = ${load('profile-items')}; items.loadItemStyle(); await new Promise(r => setTimeout(r, 700));
      const lab = document.createElement('div'); lab.id = 'lab'; lab.style.cssText = 'position:fixed;inset:0;z-index:99999;background:#171915;padding:20px;display:grid;grid-template-columns:repeat(6,150px);gap:14px;align-content:start'; document.body.append(lab);
      lab.innerHTML = REACTIONS.map(r => { play.startReaction('lab|' + r.id); return '<button type="button" data-replay style="padding:0;border:0;background:none;line-height:0">' + play.playedSvg('lab|' + r.id, r.id, 130) + '</button>'; }).join('');
      await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
      return [...lab.querySelectorAll('svg')].map((svg, i) => { const list = svg.getAnimations({ subtree: true }), before = svg.getBoundingClientRect();
        const pose = t => { for (const a of list) { a.pause(); a.currentTime = t; } return [...svg.querySelectorAll('g, path, ellipse, circle')].map(e => { const m = e.getScreenCTM(), c = getComputedStyle(e); return [m.a, m.b, m.e, m.f].map(v => v.toFixed(1)).join() + c.opacity; }).join('|'); };
        const poses = new Set([40, 160, 300, 450, 700, 1000].map(pose)), after = svg.getBoundingClientRect(), box = list.length ? Math.max(...list.map(a => a.effect.getComputedTiming().endTime)) : 0; for (const a of list) { a.currentTime = 0; a.play(); }
        return { id: REACTIONS[i].id, n: list.length, poses: poses.size, end: box, finite: list.every(a => a.effect.getComputedTiming().iterations !== Infinity), steady: before.width === after.width && before.top === after.top }; }); })()`);
    ok(all.length === 23, 'le reazioni sono ventitré');
    for (const r of all) ok(r.n > 0 && r.poses >= 3 && r.finite && r.end >= 450 && r.end <= 3000 && r.steady, `${r.id}: il gesto parte, si vede, finisce entro tre secondi e non sposta nulla`, JSON.stringify(r));
    await pause(450); await shot('reazioni-ventitre'); await pause(3000);
    ok(await evaluate(`[...document.querySelectorAll('#lab svg')].every(s => !s.getAnimations({ subtree: true }).some(a => a.playState === 'running'))`), 'a gesto finito resta il disegno completo');
    await evaluate(`document.querySelectorAll('#lab button').forEach(b => b.click())`); await pause(120); ok(await evaluate(`[...document.querySelectorAll('#lab svg')].every(s => s.getAnimations({ subtree: true }).some(a => a.playState === 'running'))`), 'un tocco le fa ripartire tutte');
    // drawn again in the middle: they go on from where they were
    const cut = await evaluate(`(async () => { await new Promise(r => setTimeout(r, 500)); const play = ${load('reaction-play')}, { REACTIONS } = await import('/src/data/reactions.js?v=${version}'), lab = document.querySelector('#lab'); lab.innerHTML = REACTIONS.map(r => play.playedSvg('lab|' + r.id, r.id, 130)).join(''); play.resumeReactions(lab); return [...lab.querySelectorAll('svg')].map(s => Math.max(0, ...s.getAnimations({ subtree: true }).map(a => Number(a.currentTime)))); })()`);
    ok(cut.filter(t => t >= 400).length >= 20 && cut.every(t => t === 0 || t >= 400), 'un ridisegno della pagina non le fa ricominciare', JSON.stringify(cut));
    ok(await evaluate(`(async () => { const play = ${load('reaction-play')}, prize = ${load('prize-art')}; return ['react-trionfo', 'react-campanella', 'applauso'].every(id => play.sameDrawing(prize.reactionSvg(id, 44)) === play.sameDrawing(prize.reactionSvg(id, 44))) && play.sameDrawing(prize.reactionSvg('react-ops', 44)) !== play.sameDrawing(prize.reactionSvg('react-ops', 44, { still: false })); })()`), 'lo stesso disegno due volte è riconosciuto uguale: la pagina non viene sostituita senza motivo');
    // asked for with less motion: only what the player starts
    await evaluate(`(document.documentElement.dataset.uiMotion = 'off', true)`); await evaluate(`(async () => { const play = ${load('reaction-play')}, lab = document.querySelector('#lab'); lab.innerHTML = '<button data-replay>' + play.playedSvg('altro', 'react-trionfo', 130) + '</button>'; return true; })()`);
    ok((await state('#lab svg')).all === 0, 'con meno movimento restano ferme'); await click('#lab button'); await pause(100); ok((await state('#lab svg')).running > 0, 'e si muovono se è il giocatore a chiederlo'); await evaluate(`(document.documentElement.dataset.uiMotion = 'full', document.querySelector('#lab').remove(), true)`);
    }

    // ---- the aeroplanes
    if (part('frecce')) {
    for (const [w, h] of [[1280, 720], [390, 844]]) {
      await viewport(w, h, w < 800); const air = await evaluate(`(async () => { const { playEffect } = ${load('profile-items')}, host = document.createElement('div'); host.style.cssText = innerWidth < 800 ? 'position:absolute;z-index:99999;top:' + (scrollY + 120) + 'px;left:16px;width:358px;height:1200px' : 'position:fixed;inset:0;z-index:99999'; document.body.append(host); playEffect('win-frecce', { host, caption: 'Vittoria' }); const box = host.querySelector('.pi-stage'); await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
        const view = box.getBoundingClientRect(), list = box.getAnimations({ subtree: true }).filter(a => a.animationName === 'pi-fly'), jets = [...box.querySelectorAll('.pi-jet')], trails = [...box.querySelectorAll('.pi-trail')], unit = box.querySelector('svg').getScreenCTM().a, rows = [];
        for (let t = 0; t <= 3000; t += 60) { for (const a of list) { a.pause(); a.currentTime = t; } rows.push(jets.map((jet, k) => { const j = jet.getBoundingClientRect(), s = trails[k].getBoundingClientRect(); return [(j.left - s.right) / unit, (j.left - view.left) / unit, j.right <= view.right + 6 && j.top >= view.top && j.bottom <= Math.min(view.bottom, innerHeight)]; })); }
        const end = Math.max(...list.map(a => a.effect.getComputedTiming().endTime)); host.remove(); return { end, n: [jets.length, trails.length], gaps: rows.flat().map(r => r[0]), seen: rows.map(r => r.filter(x => x[1] > 0 && x[2]).length), back: rows.slice(1).some((r, i) => r.some((x, k) => x[1] < rows[i][k][1] - .5)), step: Math.max(...rows.slice(1).flatMap((r, i) => r.map((x, k) => x[1] - rows[i][k][1]))) }; })()`);
      ok(air.n[0] === 9 && air.n[1] === 9, `${w}: nove aerei e nove scie`); ok(air.gaps.every(g => g > -14 && g < 6), `${w}: ogni scia comincia dalla coda del proprio aereo, in ogni istante`, `${Math.min(...air.gaps).toFixed(1)} … ${Math.max(...air.gaps).toFixed(1)}`);
      ok(!air.back && air.step < 90, `${w}: avanzano senza salti e senza tornare indietro`, String(air.step)); ok(air.seen[0] === 0 && air.seen[16] === 9 && air.seen.at(-1) === 9, `${w}: entrano da fuori e dopo un secondo si vedono tutti e nove`, JSON.stringify(air.seen.slice(0, 20))); ok(air.end <= 2800, `${w}: il volo finisce prima che la scena si chiuda`, String(air.end));
    }
    ok(await evaluate(`(async () => { const { playEffect } = ${load('profile-items')}, host = document.createElement('div'); document.body.append(host); playEffect('win-frecce', { host, caption: 'A' }); playEffect('win-frecce', { host, caption: 'B' }); const one = host.querySelectorAll('.pi-stage').length === 1; await new Promise(r => setTimeout(r, 3150)); const gone = !host.querySelector('.pi-stage'); host.remove(); return one && gone; })()`), 'due riproduzioni non si sovrappongono e la scena si toglie da sola');
    }

    // ---- the chat, on the real handler
    if (part('chat')) {
    await viewport(390, 844, true); await say('marco', 'giulia', 'Ciao!'); await say('marco', 'giulia', ':sorpreso'); await goto(); await evaluate(`(document.documentElement.dataset.uiMotion = 'full', true)`);
    await wait(() => has('[data-menu="multiplayer"]'), 'il menu'); await click('[data-menu="multiplayer"]'); await wait(() => has('.mpn [data-mp-view="friends"], [data-mp-view="friends"]'), 'il Multiplayer'); await pause(600); await click('[data-mp-view="friends"]'); await wait(() => has('[data-mp-chat="marco"]'), 'gli amici'); await click('[data-mp-chat="marco"]');
    await wait(async () => { const s = await state('.mpc-msg svg[data-reaction="sorpreso"]'); return s && s.all > 0; }, 'quella arrivata mentre non c’eri si muove quando la vedi la prima volta'); await pause(3200);
    await say('marco', 'giulia', ':applauso'); await wait(async () => { const s = await state('.mpc-msg svg[data-reaction="applauso"]'); return s && !s.still && s.running > 0; }, 'quella ricevuta parte da sola', 14000);
    const first = await state('.mpc-msg svg[data-reaction="applauso"]'); await say('marco', 'giulia', 'E poi?'); await pause(500); const kept = await evaluate(`(async () => { const { S } = await import('/src/ui/mp-state.js?v=${version}'); const area = document.querySelector('.mpc-form textarea'); S.chat.text = 'x'; const mp = document.querySelector('[data-mpc-tray]'); mp.click(); return true; })()`); void kept;
    const second = await state('.mpc-msg svg[data-reaction="applauso"]'); ok(second.at >= first.at + 300 || second.running === 0, 'aprire il menu delle reazioni ridisegna la pagina ma non la interrompe', JSON.stringify([first, second])); await wait(() => has('.mpc-tray [data-mpc-react="react-stretta"]'), 'il menu di scelta'); await shot('reazioni-menu-390');
    ok(await evaluate(`document.querySelectorAll('.mpc-tray svg').length === 23 && document.documentElement.scrollWidth <= innerWidth`), 'nel menu ci sono tutte e ventitré, senza scorrere di lato');
    await click('[data-mpc-react="react-stretta"]'); await wait(async () => { const s = await state('.mpc-msg.is-mine svg[data-reaction="react-stretta"]'); return s && s.running > 0; }, 'quella inviata si muove subito'); await wait(() => evaluate(`!document.querySelector('.is-leaving')`), 'e parte davvero'); const sent = await state('.mpc-msg.is-mine svg[data-reaction="react-stretta"]'); ok(!sent.still, 'la conferma del server non la ferma'); await pause(250); await shot('reazioni-chat-390'); await pause(3000);
    // again, and after a reconnection
    await click('.mpc-msg.is-mine [data-replay]'); await pause(80); ok((await state('.mpc-msg.is-mine svg[data-reaction="react-stretta"]')).running > 0, 'un tocco sulla reazione la fa rivedere');
    const box = await evaluate(`(() => { const l = document.querySelector('[data-mpc-log]'); return [l.scrollHeight, l.scrollWidth <= l.clientWidth]; })()`); await pause(700); ok(box[1] && await evaluate(`document.querySelector('[data-mpc-log]').scrollHeight`) === box[0], 'il movimento non cambia la pagina');
    await goto(); await evaluate(`(document.documentElement.dataset.uiMotion = 'full', true)`); await wait(() => has('[data-menu="multiplayer"]'), 'di nuovo il menu'); await click('[data-menu="multiplayer"]'); await wait(() => has('[data-mp-view="friends"]'), 'di nuovo il Multiplayer'); await pause(600); await click('[data-mp-view="friends"]'); await wait(() => has('[data-mp-chat="marco"]'), 'di nuovo gli amici'); await click('[data-mp-chat="marco"]'); await wait(() => has('.mpc-msg.is-mine svg[data-reaction="react-stretta"]'), 'dopo una riconnessione le reazioni ci sono ancora');
    ok((await state('.mpc-msg.is-mine svg[data-reaction="react-stretta"]')).still, 'quelle già viste restano ferme'); await click('.mpc-msg.is-mine [data-replay]'); await pause(80); ok((await state('.mpc-msg.is-mine svg[data-reaction="react-stretta"]')).running > 0, 'e si possono rivedere');
    }
    ok(!errors.length, 'nessun errore nella console', errors.slice(0, 2).join(' | '));
  }, { language: 'it', serverPort: port });
} catch (error) { failures.push(error.message); console.error(error); }
console.log(`Reazioni e Frecce: ${passed} controlli superati, ${failures.length} no.`); process.exit(failures.length ? 1 : 0);
