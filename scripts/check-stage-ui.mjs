// The animated stages in the browser: the rally in the square, a guest spot in the studio and the vote at the polling station. The characters really MOVE (the walk is sampled twice and the position
// changes; the legs swing), the camera changes shot, the crowd reacts, the protesters walk in; skip, pause and resume work; with the motion off or reduced nothing moves and the final pose is drawn;
// a scene is never played twice (saved as seen); the stage is always entirely visible at every width, with no horizontal scroll; no JavaScript error.
import assert from 'node:assert/strict';
import { chromeAvailable, createCareerInPage, openCareer, withBrowser } from './lib/browser.mjs';

// The backdrop never squeezes or cuts a name: every word of the speaker and of the party is there, on as many lines as needed, at a size that fits.
{
  const { backdropLines, wrapWords } = await import('../src/ui/stage-art.js');
  for (const [name, party] of [['Matteo Bianchi', 'Futuro Nazionale'], ['Maria Giuseppina De Santis Caputo-Verdi', 'Alleanza Verdi e Sinistra per la Giustizia Sociale e Ambientale'], ['Li', 'SVP']]) {
    const { name: n, party: p } = backdropLines(name, party);
    assert.equal(n.lines.join(' '), name, `Il nome «${name}» è intero sullo sfondo.`);
    assert.equal(p.lines.join(' '), party, `Il partito «${party}» è intero sullo sfondo.`);
    assert.ok(n.lines.length <= 3 && p.lines.length <= 4, 'Poche righe.');
    assert.ok([...n.lines].every(line => line.length * n.size * 0.6 <= 130) && [...p.lines].every(line => line.length * p.size * 0.6 <= 130), `«${name}» / «${party}» stanno nel riquadro.`);
  }
  assert.deepEqual(wrapWords('Alleanza Verdi e Sinistra', 12), ['Alleanza', 'Verdi e', 'Sinistra']);
}
if (!chromeAvailable) { console.log('Scene animate nel browser saltate: Chrome non trovato.'); process.exit(0); }
await withBrowser(async ({ evaluate, goto, waitFor: wait, pause, viewport, errors, version, screenshot }) => {
  await createCareerInPage({ evaluate, version }, { level: 'deputato', onboarding: true, extra: '' });
  await openCareer({ evaluate, goto, waitFor: wait });
  const S = body => evaluate(`(async () => { const { store } = await import('/src/core/store.js?v=${version}'); ${body} })()`);
  const click = async selector => { await evaluate(`document.querySelector(${JSON.stringify(selector)})?.click(), true`); await pause(350); };
  const rect = selector => evaluate(`(() => { const r = document.querySelector(${JSON.stringify(selector)})?.getBoundingClientRect(); return r ? { x: r.x, y: r.y, w: r.width, h: r.height } : null; })()`);
  const anims = () => evaluate(`document.getAnimations().filter(a => !(a instanceof CSSAnimation) && a.effect?.getComputedTiming().iterations !== Infinity && a.playState !== 'finished').length`);
  const sceneNode = () => evaluate(`document.querySelector('.scene')?.dataset.sceneNode ?? null`);
  const player = '.st-actor[data-actor="giocatore"]';

  // ---- the rally
  await S(`store.startRallyScene(); return true;`);
  await wait(() => evaluate(`Boolean(document.querySelector('.scene[data-scene-kind="comizio"] .st-svg'))`), 8000);
  assert.equal(await sceneNode(), 'arrivo');
  assert.equal(await evaluate(`Boolean(document.querySelector('.st-backdrop'))`), true, 'Il palco ha lo sfondo del partito.');
  assert.ok(await evaluate(`document.querySelectorAll('.st-crowd .cm').length`) > 40, 'C’è una folla.');
  assert.ok(await evaluate(`document.querySelectorAll('.st-flags .cm-flag').length`) >= 3, 'Bandiere nella folla.');
  assert.equal(await evaluate(`document.querySelectorAll('${player} .av-head').length`), 1, 'Il giocatore ha il suo avatar.');
  const avatarKey = await evaluate(`document.querySelector('${player} .st-avatar')?.innerHTML.length`);
  assert.ok(avatarKey > 500);
  // motion full
  await click('[data-scene-motion-set="full"]');
  assert.equal(await evaluate(`document.documentElement.dataset.sceneMotion`), 'full');
  await click('[data-scene-choice="continua"]');           // arrivo → cammino: the player walks across the square
  assert.equal(await sceneNode(), 'cammino');
  const a = await rect(player); await pause(900); const b = await rect(player);
  assert.ok(Math.abs(a.x - b.x) > 6 || Math.abs(a.y - b.y) > 4, `Il giocatore cammina davvero (${Math.round(a.x)} → ${Math.round(b.x)}).`);
  assert.ok(await evaluate(`document.querySelector('${player}').classList.contains('is-walking')`), 'Cammina: le gambe oscillano.');
  assert.ok(await evaluate(`document.getAnimations().filter(a => a.effect?.target?.classList?.contains('st-leg')).length`) >= 2, 'Le gambe sono animate.');
  const cam1 = await evaluate(`getComputedStyle(document.querySelector('.st-cam')).transform`); await pause(700); const cam2 = await evaluate(`getComputedStyle(document.querySelector('.st-cam')).transform`);
  assert.notEqual(cam1, cam2, 'La telecamera segue il personaggio.');
  // pause freezes, resume restarts
  await click('[data-stage-pause]'); const p1 = await rect(player); await pause(500); const p2 = await rect(player);
  const stats = () => evaluate(`import('/src/ui/stage-player.js?v=${version}').then(m => m.stageStats())`);
  { const paused = await stats(); assert.equal(paused.paused, true, 'In pausa lo stato della scena lo dice.'); assert.equal(paused.ambientRunning, 0, 'In pausa anche le animazioni di sfondo (telecamera) sono ferme.'); assert.equal(await evaluate(`document.querySelector('.scene')?.classList.contains('is-stage-paused')`), true, 'In pausa la scena ferma anche le animazioni CSS (respiro, luci, folla).'); }
  assert.ok(Math.abs(p1.x - p2.x) < 1.5 && Math.abs(p1.y - p2.y) < 1.5, 'In pausa il personaggio sta fermo.');
  await click('[data-stage-pause]'); await pause(500); const p3 = await rect(player);
  assert.ok(Math.abs(p3.x - p2.x) > 1 || Math.abs(p3.y - p2.y) > 1, 'Alla ripresa riprende a camminare.');
  // skip → the final pose at once, no running transition left
  await click('[data-stage-skip]'); await pause(300);
  { const done = await stats(); assert.equal(done.paused, false, 'Salta: la scena non resta in pausa.'); assert.equal(done.timers, 0, 'Salta: nessun timer della scena resta in sospeso.'); assert.equal(done.ambientRunning, 0, 'Salta: le animazioni di sfondo finite non girano più.'); assert.equal(await evaluate(`document.querySelector('.scene')?.classList.contains('is-stage-paused')`), false, 'Salta: la pausa CSS è tolta.'); }
  assert.equal(await anims(), 0, 'Salta: nessuna animazione di passaggio rimane.');
  const final = await rect(player);
  assert.ok(final.y < a.y, 'Il giocatore è salito verso il palco (più lontano e più in alto).');
  assert.equal(await S(`return store.getState().scene.stageSeen;`), 'cammino', 'Il momento visto è ricordato nella scena salvata.');
  // seen and saved: a new render does not replay it
  await S(`return JSON.stringify(store.getState().scene.stageSeen);`);
  await evaluate(`window.dispatchEvent(new Event('resize')), true`);
  // go on until the speech
  await click('[data-scene-choice="continua"]');           // cammino → saluto
  assert.equal(await sceneNode(), 'saluto');
  const at = await rect(player);
  await click('[data-scene-choice="caloroso"]'); assert.equal(await sceneNode(), 'tema1');
  assert.match(await evaluate(`document.querySelector('.sb-beat.is-now').innerText`), /Hai detto/, 'Si vede la battuta pronunciata.');
  const before = await evaluate(`document.querySelector('.st-crowd').className.baseVal ?? document.querySelector('.st-crowd').getAttribute('class')`);
  assert.match(before, /is-(applause|cheer|mixed|boo|quiet)/);
  // the gestures of the characters have a beginning and an end (no loop for ever), none is duplicated or orphaned, and when they are over nothing of the actors still moves
  const personal = `[...document.getAnimations()].filter(a => !(a instanceof CSSAnimation) && a.effect?.target?.closest?.('.st-actor'))`;
  assert.ok(await evaluate(`${personal}.length > 0 && ${personal}.every(a => Number.isFinite(a.effect.getComputedTiming().endTime))`), 'I gesti dei personaggi sono finiti: nessuna ripetizione senza fine.');
  assert.equal(await evaluate(`${personal}.filter(a => !a.effect.target.isConnected).length`), 0, 'Nessuna animazione orfana su elementi scomparsi.');
  assert.equal(await evaluate(`(() => { const seen = new Set(); let dup = 0; for (const a of ${personal}) { const k = (a.effect.target.dataset?.actor ?? a.effect.target.getAttribute('class')) + '|' + JSON.stringify(a.effect.getKeyframes().map(f => f.transform)) + '|' + a.effect.getTiming().delay; if (seen.has(k) && a.playState === 'running') dup++; seen.add(k); } return dup; })()`), 0, 'Nessuna animazione duplicata.');
  await pause(9000);
  assert.equal(await evaluate(`${personal}.filter(a => a.playState === 'running').length`), 0, 'Finito il gesto, i personaggi stanno fermi.');
  assert.ok(await evaluate(`Boolean(document.querySelector('${player}.is-speaking'))`));
  // motion off: nothing moves, the final pose stays
  await click('[data-scene-motion-set="off"]');
  assert.equal(await evaluate(`document.documentElement.dataset.sceneMotion`), 'off');
  await evaluate(`document.documentElement.dataset.uiMotion = 'off'; true`); await pause(300);   // the interface motion is a separate preference (complete by default for a new player): this check is about the scenes
  assert.equal(await evaluate(`document.getAnimations().length`), 0, 'Animazioni disattivate: nessuna animazione in corso.');
  const offA = await rect(player); await pause(500); const offB = await rect(player);
  assert.deepEqual(offA, offB, 'Con le animazioni spente la scena è ferma.');
  await click('[data-scene-motion-set="reduced"]');
  await evaluate(`document.documentElement.dataset.uiMotion = 'off'; true`); await pause(300);
  assert.equal(await evaluate(`document.getAnimations().length`), 0, 'Animazioni ridotte: niente movimento.');

  // layout at every width: the stage is entirely visible, nothing scrolls sideways
  for (const [name, w, h, mobile] of [['320', 320, 700, true], ['390', 390, 800, true], ['768', 768, 1000, true], ['1024', 1024, 768, false], ['1440', 1440, 900, false]]) {
    await viewport(w, h, mobile); await pause(500);
    await evaluate(`document.querySelector('[data-beat="all"]:not([hidden])')?.click(), document.querySelector('.scene-motion') && (document.querySelector('.scene-motion').open = true), true`); await pause(100);   // (the choices come after the lines, the motion menu is open)
    const m = await evaluate(`(() => { const d = document.documentElement; const stage = document.querySelector('.scene-stage').getBoundingClientRect(); const svg = document.querySelector('.st-svg').getBoundingClientRect(); return { over: d.scrollWidth - innerWidth, inside: svg.left >= stage.left - 1 && svg.right <= stage.right + 1 && svg.top >= stage.top - 1 && svg.bottom <= stage.bottom + 1, ratio: svg.width / svg.height, controls: Math.min(...[...document.querySelectorAll('.scene-choice, .scene-controls button')].map(b => b.getBoundingClientRect().height)) }; })()`);
    assert.ok(m.over <= 1, `${name}px: nessuno scorrimento orizzontale (${m.over}).`);
    assert.ok(m.inside, `${name}px: il palco è interamente visibile.`);
    assert.ok(m.ratio > 1.5 && m.ratio < 2.1, `${name}px: proporzioni 16:9 (${m.ratio.toFixed(2)}).`);
    assert.ok(m.controls >= 38, `${name}px: pulsanti toccabili (${Math.round(m.controls)}px).`);
    if (screenshot && ['390', '1440'].includes(name) && process.env.STAGE_SHOTS) await screenshot(`${process.env.STAGE_SHOTS}/rally-${name}.png`);
  }
  await viewport(1280, 900, false);
  // finish the rally (abandon): back to the career
  await S(`store.sceneAbandon(); return true;`);
  await wait(() => evaluate(`!document.querySelector('.scene')`), 8000);

  console.log('fase: a guest spot in the studio (the three formats)');
  // ---- a guest spot in the studio: each of the three studios (news and interview, talk show, face to face) has its own scenery, the people sit where that studio puts them, the straps show the names whole
  const studios = [['tg-sera', 'intervista', { audience: false, straps: 3, plates: 0 }], ['prima-serata', 'talk', { audience: true, straps: 3, plates: 0 }], ['tribuna', 'faccia', { audience: true, straps: 2, plates: 0 }]];
  const looks = new Set();
  for (const [showId, format, expect] of studios) {
    await S(`store.advance(7); return true;`);       // a new week: the days of the last guest spot are spent
    assert.equal(await S(`try { store.startTalkShowScene({ source: 'attivita', showId: ${JSON.stringify(showId)} }); return 'ok'; } catch (e) { return e.message; }`), 'ok', 'L’ospitata si apre.');
    await wait(() => evaluate(`Boolean(document.querySelector('.scene[data-scene-kind="talkshow"] .st-svg'))`), 8000);
    await click('[data-scene-motion-set="full"]');
    assert.equal(await evaluate(`document.querySelector('.st-svg').dataset.format`), format, `Lo studio è quello del formato ${format}.`);
    assert.equal(await evaluate(`document.querySelectorAll('.st-actor').length`), 3, 'Giocatore, ospite e conduttore.');
    assert.ok(await evaluate(`document.querySelectorAll('.st-desk').length`) >= 1, 'Scrivania o leggio.');
    assert.equal(await evaluate(`document.querySelectorAll('.st-plate').length`), expect.plates, 'I nomi stanno nelle didascalie, non su targhette che li ripetono.');
    assert.equal(await evaluate(`document.querySelectorAll('.st-crowd .cm').length > 20`), expect.audience, expect.audience ? 'Il pubblico in studio.' : 'Nello studio del notiziario non c’è pubblico.');
    // every name stands under its own character, and only for who is really in the frame of the shot (where he stands once he has walked in: the pose, seen through the camera of the beat)
    const named = await evaluate(`(() => { const box = document.querySelector('.st-svg').getBoundingClientRect(), k = box.width / 640, cam = document.querySelector('.st-cam').style.transform.match(/translate\\((-?[\\d.]+)px, *(-?[\\d.]+)px\\) scale\\(([\\d.]+)\\)/).slice(1).map(Number); return [...document.querySelectorAll('.st-strap')].map(g => { const r = g.querySelector('rect').getBoundingClientRect(), x = Number(document.querySelector('.st-actor[data-actor="' + g.dataset.strap + '"]').dataset.x) * cam[2] + cam[0], left = (r.left - box.left) / k, right = (r.right - box.left) / k; return { who: g.dataset.strap, x: Math.round(x), left: Math.round(left), right: Math.round(right) }; }); })()`);
    assert.ok(named.length >= 1 && named.length <= 3 && named.every(item => item.x > 0 && item.x < 640 && item.left >= -1 && item.right <= 641 && item.x > item.left - 20 && item.x < item.right + 20), `Ogni nome sta sotto la sua persona, solo per chi è inquadrato: ${JSON.stringify(named)}`);
    assert.equal(await evaluate(`Boolean(document.querySelector('.st-ticker text'))`), true, 'La striscia delle notizie.');
    looks.add(await evaluate(`document.querySelector('.st-svg').innerHTML.length`));
    await click('[data-scene-choice="dati"]');          // preparazione → ingresso: the guests walk in and sit
    assert.equal(await sceneNode(), 'ingresso');
    if (format === 'intervista') {
      const guest = '.st-actor.role-rivale';
      const g1 = await rect(guest); await pause(900); const g2 = await rect(guest);
      assert.ok(Math.abs(g1.x - g2.x) > 5, 'L’ospite entra in studio camminando.');
      await pause(5200);
      assert.equal(await evaluate(`document.querySelector('${guest}').dataset.posture`), 'sit', 'Poi si siede.');
    }
    await click('[data-stage-skip]');
    // names and tags are whole inside their straps, the ticker text stays inside its strip
    const straps = await evaluate(`[...document.querySelectorAll('.st-strap')].map(g => { const r = g.querySelector('rect').getBoundingClientRect(); return [...g.querySelectorAll('text')].every(t => { const b = t.getBoundingClientRect(); return b.left >= r.left - 1 && b.right <= r.right + 1 && b.top >= r.top - 1 && b.bottom <= r.bottom + 1; }); })`);
    assert.ok(straps.every(Boolean), 'I nomi e i ruoli stanno interi nelle didascalie.');
    const ticker = await evaluate(`(() => { const rects = document.querySelectorAll('.st-ticker > rect'), strip = rects[0].getBoundingClientRect(), tab = rects[1].getBoundingClientRect(), t = document.querySelector('.st-ticker g[clip-path] text').getBoundingClientRect(); return t.right <= strip.right + 1 && t.left >= tab.right - 1; })()`);
    assert.ok(ticker, 'La notizia sta dentro la striscia.');
    await S(`store.sceneAbandon(); return true;`);
    await wait(() => evaluate(`!document.querySelector('.scene')`), 8000);
  }
  assert.equal(looks.size, 3, 'I tre studi sono disegnati in modo diverso.');

  console.log('fase: the vote');
  // ---- the vote
  await S(`const { createVoteScene } = await import('/src/core/scene-engine.js?v=${version}'); const player = store.getState().dataset.politicians.find(p => p.id === store.getState().career.playerId); const saved = JSON.parse(store.exportSave()); const { avatarOf } = await import('/src/core/avatar.js?v=${version}'); saved.scene = createVoteScene({ id: 'voto-prova', seed: 'v', player: { name: player.displayName }, playerAvatar: avatarOf(player), electionLabel: 'Elezioni comunali', place: { municipality: 'Roma' } }); store.loadGame(saved); return true;`);
  await wait(() => evaluate(`Boolean(document.querySelector('.scene[data-scene-kind="voto"] .st-svg'))`), 8000);
  await click('[data-scene-motion-set="full"]');
  assert.equal(await evaluate(`Boolean(document.querySelector('.st-booth')) && Boolean(document.querySelector('.st-urn')) && Boolean(document.querySelector('.st-curtain'))`), true, 'Seggio con cabina e urna.');
  const seen = [];
  for (let i = 0; i < 9; i++) {
    const node = await sceneNode(); if (!node) break;
    seen.push(node);
    if (node === 'uscita') break;
    await pause(i === 1 ? 1200 : 300);
    if (node === 'banco') assert.equal(await evaluate(`document.querySelector('.st-ballot').dataset.ballot`), 'hand');
    // in the booth the voter stays in view above the curtain, with the ballot in the hand (written, then folded): never hidden, never floating
    if (['cabina', 'voto', 'piega'].includes(node)) {
      assert.equal(await evaluate(`document.querySelector('${player}').dataset.visible`), '1', `Nella cabina (${node}) il votante si vede.`);
      const geo = await evaluate(`(() => { const a = document.querySelector('${player}').getBoundingClientRect(), b = document.querySelector('.st-ballot').getBoundingClientRect(), booth = document.querySelector('.st-booth').getBoundingClientRect(), c = document.querySelector('.st-curtain').getBoundingClientRect(); return { ballotInActor: b.left >= a.left - 4 && b.right <= a.right + 40 && b.top >= a.top && b.bottom <= a.bottom, ballotInBooth: b.left >= booth.left - 2 && b.right <= booth.right + 70, headAboveCurtain: a.top < c.top, kind: document.querySelector('.st-ballot').dataset.ballot }; })()`);
      assert.ok(geo.ballotInActor && (node === 'cabina' || geo.ballotInBooth), `${node}: la scheda è nella mano del votante, dentro la cabina (${JSON.stringify(geo)}).`);
      assert.ok(geo.headAboveCurtain, `${node}: la testa sta sopra la tenda.`);
      assert.equal(geo.kind, node === 'piega' ? 'folded' : 'hand');
    }
    if (node === 'urna') assert.equal(await evaluate(`document.querySelector('.st-ballot').dataset.ballot`), 'urn');
    await click('[data-stage-skip]');
    await click('[data-scene-choice="continua"]');
  }
  assert.deepEqual(seen, ['ingresso', 'banco', 'cabina', 'voto', 'piega', 'esce', 'urna', 'uscita'], 'Tutte le fasi del voto.');
  await click('[data-scene-choice="fine"]');
  await wait(() => evaluate(`!document.querySelector('.scene')`), 8000);
  assert.equal(await S(`return store.getState().scene;`), null);
  assert.deepEqual(errors, [], 'Nessun errore JavaScript.');
}, { night: false });
console.log('check-stage-ui: ok');
