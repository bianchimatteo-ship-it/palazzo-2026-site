// Director Mode, the model and the player (no network): sequences are bounded and sanitised whatever comes in (an imported file included), every template produces a valid sequence whose beats become real
// stage scenes with poses for the cast, the carry-over of poses between beats works, the regime scenes map to templates, and in Chrome the player plays / pauses / changes speed / repeats / skips and leaves
// no timer or animation behind when closed; the clean view hides every technical panel; reduced and off motion still show the scene.
import assert from 'node:assert/strict';
import { CEREMONY_ROOMS, LIMITS, ROOM_IDS, SPOTS, TEMPLATES, beatBefore, beatScene, normalizeSequence, posesAt, sequenceDuration, sequenceForRegimeScene, sequenceFromTemplate, sequenceProblems } from '../src/core/director.js';
import { stageOf } from '../src/core/stage-script.js?v=20261207-2';
import { chromeAvailable, createCareerInPage, openCareer, withBrowser } from './lib/browser.mjs';

const checks = [];
// 1. normalisation: hostile input becomes a bounded, valid sequence
const hostile = normalizeSequence({ title: 'x'.repeat(500), room: '<script>', cast: Array.from({ length: 40 }, (_, i) => ({ id: `<${i}>`, name: 'y'.repeat(300), gender: 'altro' })), beats: Array.from({ length: 400 }, (_, i) => ({ caption: 'z'.repeat(900), durationMs: i % 2 ? 1 : 10 ** 9, camera: 'inventata', crowd: 'boh', transition: 'esplosione', poses: { '<0>': { spot: 'luna', posture: 'volo', gesture: 'teletrasporto', facing: 9 } } })), speed: 99 });
assert.ok(hostile.title.length <= LIMITS.title && hostile.cast.length <= LIMITS.cast && hostile.beats.length <= LIMITS.beats, 'Limiti rispettati');
assert.ok(ROOM_IDS.includes(hostile.room), 'Ambientazione ricondotta a una nota');
assert.ok(hostile.beats.every(beat => beat.durationMs >= LIMITS.durationMin && beat.durationMs <= LIMITS.durationMax && beat.caption.length <= LIMITS.caption), 'Durate e didascalie limitate');
assert.ok(hostile.cast.every(member => /^[a-z0-9-]+$/.test(member.id) && member.name.length <= LIMITS.name && ['uomo', 'donna'].includes(member.gender)), 'ID, nomi e genere ripuliti');
assert.ok(JSON.stringify(hostile).indexOf('<script>') < 0 && !/[<>]/.test(hostile.cast.map(item => item.id).join('')), 'Nessun markup nei dati');
assert.deepEqual(normalizeSequence(JSON.parse(JSON.stringify(hostile))), hostile, 'Normalizzare due volte non cambia nulla');
assert.ok(sequenceProblems(normalizeSequence({})).length > 0, 'Una sequenza vuota non è valida');
checks.push('normalizzazione: limiti, markup, durate, idempotenza');

// 2. templates → valid sequences → stage scenes
const ids = Object.keys(TEMPLATES);
assert.ok(ids.length >= 16, 'Almeno 16 modelli (cerimonie del regime e scene promozionali)');
for (const id of ids) {
  const seq = sequenceFromTemplate(id, { head: 'Carlo Alberto', other: 'Anna Rossi' }, { id: `t-${id}`, seed: id });
  assert.deepEqual(sequenceProblems(seq), [], `${id}: sequenza valida`);
  assert.deepEqual(sequenceFromTemplate(id, { head: 'Carlo Alberto', other: 'Anna Rossi' }, { id: `t-${id}`, seed: id }), seq, `${id}: stesso modello, stessa sequenza`);
  assert.ok(seq.cast.length >= 2 && seq.beats.length >= 3, `${id}: personaggi e momenti`);
  assert.ok(!JSON.stringify(seq).includes('undefined'), `${id}: nessun «undefined» nei testi`);
  for (let i = 0; i < seq.beats.length; i++) {
    const scene = beatScene(seq, i), stage = stageOf(scene, null);
    assert.equal(scene.setting, 'regia'); assert.ok(stage && stage.poses && Object.keys(stage.poses).length >= seq.cast.length, `${id}/${i}: ogni personaggio ha una posa`);
    for (const pose of Object.values(stage.poses)) assert.ok(Number.isFinite(pose.x) && Number.isFinite(pose.y), `${id}/${i}: pose con coordinate`);
    if (i > 0) assert.ok(beatBefore(seq, i), `${id}/${i}: la posa precedente per l’animazione`);
  }
  assert.ok(sequenceDuration(seq, 2) < sequenceDuration(seq, 0.5), `${id}: la velocità cambia la durata`);
}
checks.push(`${ids.length} modelli: sequenze valide, riproducibili, con pose per ogni personaggio e nessun «undefined»`);
// carry-over
const carry = normalizeSequence({ title: 'c', room: 'sala', cast: [{ id: 'a', name: 'A' }, { id: 'b', name: 'B' }], beats: [{ caption: '1', poses: { a: { spot: 'sinistra' }, b: { spot: 'destra' } } }, { caption: '2', poses: { a: { spot: 'centro' } } }] });
const second = posesAt(carry, 1); assert.equal(second.a.x, SPOTS.centro.x); assert.equal(second.b.x, SPOTS.destra.x, 'Chi non si muove resta dov’è');
checks.push('le pose passano da un momento al successivo');
// regime scenes
for (const kind of ['incoronazione', 'successione', 'discorso', 'colpo-di-stato', 'ripristino', 'transizione', 'proteste', 'cerimonia', 'sconosciuta']) {
  const seq = sequenceForRegimeScene({ kind, date: '2030-02-03', title: 'T' }, { head: 'Carlo Alberto' });
  assert.deepEqual(sequenceProblems(seq), [], `${kind}: scena del regime valida`);
  assert.deepEqual(sequenceForRegimeScene({ kind, date: '2030-02-03', title: 'T' }, { head: 'Carlo Alberto' }), seq, 'Lo stesso episodio dà la stessa sequenza');
}
assert.ok(CEREMONY_ROOMS.every(room => ROOM_IDS.includes(room)), 'Le sale delle cerimonie sono selezionabili');
checks.push('scene del regime → sequenze (anche per un tipo sconosciuto)');

// 3. the player in Chrome
if (chromeAvailable) {
  await withBrowser(async ({ evaluate, goto, waitFor: wait, pause, viewport, errors, version }) => {
    await viewport(1280, 900, false);
    await createCareerInPage({ evaluate, version }, { weeks: 1, draft: { gameMode: 'sandbox', modeFamily: 'alternativa', scenario: 'monarchia-costituzionale' } });
    await openCareer({ evaluate, goto, waitFor: wait });
    const open = (kind, opts = '{ studio: false }') => evaluate(`(async () => { const { sequenceForRegimeScene } = await import('/src/core/director.js?v=${version}'); globalThis.__politicandoDirector.open(sequenceForRegimeScene({ kind: ${JSON.stringify(kind)}, date: '2030-01-01', title: 'S' }, { head: 'Carlo Alberto' }), ${opts}); return true; })()`);
    const stats = () => evaluate('globalThis.__politicandoDirector.stats()');
    await open('incoronazione', '{ studio: false, autoplay: true }');
    await wait(() => evaluate('Boolean(document.querySelector(".dir-host .st-svg"))'), 10000);
    let s = await stats(); assert.deepEqual([s.open, s.playing], [true, true], 'La scena parte da sola nel player');
    assert.equal(await evaluate('Boolean(document.querySelector(".dir-studio"))'), false, 'Il player non mostra il pannello di regia (solo il sito di prova)');
    await evaluate(`document.querySelector('[data-dir-toggle]').click(); true`); await pause(150);
    s = await stats(); assert.deepEqual([s.playing, s.timer], [false, false], 'Pausa: niente timer attivo');
    const at = s.index; await pause(1500); assert.equal((await stats()).index, at, 'In pausa la scena non avanza');
    await evaluate(`document.querySelector('[data-dir-speed]').value = '2'; document.querySelector('[data-dir-speed]').dispatchEvent(new Event('change', { bubbles: true })); document.querySelector('[data-dir-toggle]').click(); true`);
    await wait(async () => (await stats()).index > at, 9000);
    await evaluate(`document.querySelector('[data-dir-next]').click(); true`); await pause(200); assert.equal((await stats()).playing, false, 'Avanti passa al momento successivo e mette in pausa');
    await evaluate(`document.querySelector('[data-dir-skip]').click(); true`); await pause(200);
    assert.equal(await evaluate('document.querySelectorAll(".dir-step.is-on").length'), 1);
    assert.equal(await evaluate('document.querySelector(".dir-step.is-on").dataset.dirGo * 1'), await evaluate('document.querySelectorAll(".dir-step").length - 1'), 'Salta porta all’ultimo momento');
    // keyboard: Space toggles, Escape closes
    await evaluate(`document.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true })); true`); await pause(150); assert.equal((await stats()).playing, true, 'Spazio avvia');
    await evaluate(`document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); true`); await pause(300);
    assert.deepEqual(await evaluate(`({ host: Boolean(document.querySelector('.dir-host')), body: document.body.classList.contains('dir-open') })`), { host: false, body: false }, 'Escape chiude e ripulisce');
    s = await stats(); assert.deepEqual([s.open, s.playing, s.timer], [false, false, false], 'Chiuso: nessun timer');
    // closing while it plays leaves nothing behind
    await open('colpo-di-stato', '{ studio: false, autoplay: true }'); await wait(() => evaluate('Boolean(document.querySelector(".dir-host .st-svg"))'), 8000); await pause(600);
    await evaluate(`document.querySelector('[data-dir-close]').click(); true`); await pause(300);
    assert.deepEqual(await evaluate(`({ timer: globalThis.__politicandoDirector.stats().timer, running: document.getAnimations().filter(a => a.playState === 'running' && a.effect?.target?.closest?.('.dir-host')).length })`), { timer: false, running: 0 }, 'Chiudere in riproduzione non lascia timer né animazioni');
    // motion preferences: off and reduced still show the scene (static), full animates
    for (const motion of ['off', 'reduced', 'full']) {
      await evaluate(`localStorage.setItem('politicando.settings.v1', JSON.stringify({ ...JSON.parse(localStorage.getItem('politicando.settings.v1') ?? '{}'), sceneMotion: ${JSON.stringify(motion)} })); document.documentElement.dataset.sceneMotion = ${JSON.stringify(motion)}; true`);
      await open('proteste', '{ studio: false, autoplay: false }'); await wait(() => evaluate('Boolean(document.querySelector(".dir-host .st-svg"))'), 8000);
      assert.ok(await evaluate('document.querySelectorAll(".dir-host .st-actor").length') >= 2, `${motion}: la scena è visibile con i personaggi`);
      await evaluate(`document.querySelector('[data-dir-close]').click(); true`); await pause(150);
    }
    // the studio does not open on the public site, even if asked
    await open('discorso', '{ studio: true, autoplay: false }'); await wait(() => evaluate('Boolean(document.querySelector(".dir-host"))'), 8000);
    assert.equal(await evaluate('document.querySelector(".dir-host").dataset.mode'), 'player', 'Lo studio non si apre senza il permesso del server');
    await evaluate(`document.querySelector('[data-dir-close]').click(); true`);
    assert.deepEqual(errors, [], 'Nessun errore JavaScript');
    checks.push('player in Chrome: riproduci/pausa/velocità/avanti/salta/tastiera, chiusura senza timer né animazioni, movimento pieno/ridotto/off, lo studio non si apre senza permesso');
  });
} else console.log('Player del Director nel browser saltato: Chrome non trovato.');
console.log(`Director verificato: ${checks.join('; ')}.`);
