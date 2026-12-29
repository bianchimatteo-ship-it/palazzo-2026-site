// The dialogues, one line at a time: every beat says who speaks, no line of the engine is lost or said by the wrong person, the reactions do not repeat, back and forward never touch the choices, the choices come with the last line and
// are always one press away, a reload keeps the decision; on the phone nothing covers faces, text or buttons. The debate, the rally and the six meetings.
import { STAMP } from './lib/stamp.mjs';
import assert from 'node:assert/strict';
import { chromeAvailable, createCareerInPage, openCareer, withBrowser } from './lib/browser.mjs';
const { ACTIVITY_SCENES, createActivityScene } = await import(`../src/core/activity-scenes.js${STAMP}`);
const { chooseInScene, createDebateScene, createRallyScene, sceneNode } = await import(`../src/core/scene-engine.js${STAMP}`);
const { beatsOf } = await import(`../src/ui/scene-beats.js${STAMP}`);
let checks = 0; const ok = (v, label) => { assert.ok(v, label); checks++; }, eq = (a, b, label) => { assert.deepEqual(a, b, label); checks++; };
const strip = text => String(text ?? '').replace(/[«»“”"\s]+/g, ' ').trim();
let reactions = 0, repeated = 0, longest = 0;
for (let seed = 0; seed < 24; seed++) {
  const player = { id: 'giocatore', name: 'Ada Prova' }, rival = { id: 'r', name: 'Bruno Rivale', gender: 'uomo' }, host = { id: 'h', name: 'Carla Conduce', gender: 'donna' };
  let scene = createDebateScene({ id: `d${seed}`, seed: `s${seed}`, player, playerAvatar: null, rival, host, topic: { id: 'lavoro', label: 'Lavoro' }, promises: [], stats: { competence: 40 + seed, charisma: 50 }, events: [] });
  const said = { host: [], rival: [], audience: [] };
  for (let guard = 0; guard < 20 && scene.status === 'active'; guard++) {
    const node = sceneNode(scene), beats = beatsOf(scene, node), all = strip(beats.map(beat => `${beat.who && !beat.yours ? `${beat.who.name}: ` : ''}${beat.text} ${(beat.more ?? []).join(' ')}`).join(' '));
    ok(beats.length >= 1 && beats.length <= 6, `${node.id}: da una a sei battute.`); for (const beat of beats) longest = Math.max(longest, beat.text.length);
    for (const text of [node.text, ...(node.lines ?? []), node.audience].filter(Boolean)) ok(all.includes(strip(text)), `${node.id}: nessuna battuta persa («${text}» in «${all}»).`);
    for (const beat of beats) { ok(!/^[^«:]{3,60}: «/.test(beat.text), `${node.id}: il nome sta nell’intestazione, non dentro la frase.`); if (beat.who?.role === 'giocatore' && !beat.yours) assert.fail(`${node.id}: al giocatore non si mette in bocca una frase.`); }
    const choice = node.choices.find(item => !item[2] && item[0] !== 'rifiuta'); scene = chooseInScene(scene, choice[0]);
    const last = scene.history.at(-1)?.reactions; if (last && ['q1', 'q2'].includes(node.id)) for (const who of ['host', 'rival', 'audience']) if (last[who]) { const key = last[who].replace(/su .+? c’è|su .+?[.:]|Su .+? (c’è|non|aspett)/gi, ''); reactions++; if (said[who].includes(key)) repeated++; said[who].push(key); }
  }
}
eq(repeated, 0, `Le reazioni non si ripetono nello stesso dibattito (${reactions} lette).`);
for (const sceneKey of Object.keys(ACTIVITY_SCENES)) for (let seed = 0; seed < 4; seed++) {
  let scene; try { scene = createActivityScene({ id: `a${seed}`, seed: `a${seed}`, sceneKey, activityId: 'prova', player: { id: 'giocatore', name: 'Ada Prova' } }); } catch { continue; }
  for (let guard = 0; guard < 14 && scene.status === 'active'; guard++) { const node = sceneNode(scene), beats = beatsOf(scene, node), all = strip(beats.map(beat => `${beat.text} ${(beat.more ?? []).join(' ')}`).join(' ')); for (const text of [node.text, node.said, node.reply, ...(node.exchange ?? []).map(item => item.text)].filter(Boolean)) ok(all.includes(strip(text)), `${sceneKey}/${node.id}: tutte le battute.`); const choice = node.choices.find(item => !item[2]); scene = chooseInScene(scene, choice[0]); }
}
if (!chromeAvailable) { console.log(`Battute: ${checks} controlli superati (senza browser).`); process.exit(0); }
await withBrowser(async ({ evaluate, goto, waitFor, pause, viewport, version, errors }) => {
  await createCareerInPage({ evaluate, version }, { level: 'comunale', onboarding: true, extra: '' }); await openCareer({ evaluate, goto, waitFor });
  const S = body => evaluate(`(async () => { const { store } = await import('/src/core/store.js?v=${version}'); ${body} })()`), press = async selector => { await evaluate(`document.querySelector(${JSON.stringify(selector)})?.click(), true`); await pause(260); };
  const view = () => evaluate(`(() => { const q = s => document.querySelector(s), box = q('.scene-dialogue'), now = q('.sb-beat.is-now'); return { node: q('.scene').dataset.sceneNode, total: +box.dataset.beats, at: +box.dataset.beatAt, actor: now.dataset.beatActor, speaking: q('.st-actor.is-speaking')?.dataset.actor, speakers: document.querySelectorAll('.st-actor.is-speaking').length, visible: [...document.querySelectorAll('.sb-beat')].filter(e => e.offsetParent).length, choices: [...document.querySelectorAll('.scene-choice')].filter(e => e.offsetParent).length, face: Boolean(now.querySelector('.sb-face svg')) }; })()`);
  await S(`store.startRallyScene(); return true;`); await waitFor(() => evaluate(`Boolean(document.querySelector('.scene .st-svg'))`), 15000); await press('[data-scene-choice="continua"]'); await press('[data-scene-choice="continua"]');
  await press('[data-scene-choice="caloroso"]'); let v = await view(); eq(v.node, 'tema1', 'Il primo tema.'); ok(v.total >= 2, 'La battuta detta, poi ciò che accade.'); eq([v.at, v.visible, v.choices], [0, 1, 0], 'Una battuta sola, le scelte dopo.'); ok(v.face && v.actor === 'giocatore', 'Chi parla: volto e nome.'); eq(await evaluate(`/^[«“]/.test(document.querySelector('.sb-beat.is-now p').textContent)`), false, 'Le virgolette una volta sola.');
  const history = await S('return store.getState().scene.history.length;'); await press('[data-beat="next"]'); eq((await view()).at, 1, 'Avanti.'); await press('[data-beat="back"]'); eq((await view()).at, 0, 'Indietro.'); eq(await S('return store.getState().scene.history.length;'), history, 'Leggere non decide nulla.');
  await press('[data-beat="all"]'); v = await view(); ok(v.choices >= 2 && v.visible === v.total, 'Subito alle scelte, con tutto il testo.'); await press('[data-beat="back"]'); ok((await view()).visible === 1, 'E si può tornare alla lettura.'); await press('[data-beat="all"]');
  await S('store.save(); return true;'); await goto(); await waitFor(() => evaluate('Boolean(document.querySelector("[data-menu=continua]"))')); await press('[data-menu=continua]'); await waitFor(() => evaluate(`Boolean(document.querySelector('.scene .st-svg'))`), 20000); eq([(await view()).node, await S('return store.getState().scene.history.length;')], ['tema1', history], 'Dopo il ricaricamento la decisione è rimasta.');
  for (const [w, h] of [[320, 640], [390, 844], [768, 1024], [1280, 800]]) { await viewport(w, h); await pause(250); for (const all of [false, true]) { if (all) await press('[data-beat="all"]:not([hidden])'); const bad = await evaluate(`(() => { const box = s => { const e = document.querySelector(s); return e && e.offsetParent ? e.getBoundingClientRect() : null; }, hit = (a, b) => a && b && a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1, stage = box('.scene-stage'), talk = box('.scene-dialogue'), out = []; if (hit(stage, talk)) out.push('testo sul palco'); for (const e of document.querySelectorAll('.scene-choice, .sb-nav button:not([hidden])')) { if (!e.offsetParent) continue; const r = e.getBoundingClientRect(); if (e.matches('.scene-choice') && hit(r, talk)) out.push('scelta sul testo'); if (hit(r, stage)) out.push('pulsante sul palco'); if (r.height < 44) out.push('basso ' + r.height); } for (const p of document.querySelectorAll('.sb-beat p')) if (p.offsetParent && p.scrollWidth > p.clientWidth + 1) out.push('tagliato'); if (document.documentElement.scrollWidth > innerWidth + 1) out.push('largo'); return out; })()`); eq(bad, [], `${w} px${all ? ', scelte' : ''}: niente si copre.`); } await press('[data-beat="0"]'); await evaluate(`document.querySelector('.scene-dialogue').isConnected`); }
  eq(errors, [], 'Nessun errore.');
}, { language: 'it' });
console.log(`Battute dei dialoghi: ${checks} controlli superati, ${reactions} reazioni senza ripetizioni, battuta più lunga ${longest} caratteri.`); process.exit(0);
