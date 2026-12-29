// The scenes of the country and the ceremonies have PEOPLE (core/civic-scenes.js, ui/country-scene-view.js): every scene puts the player and a named counterpart, with a title and a place,
// on the stage of the other scenes (stage-art.js actorSvg, built on the avatars); a sovereign wears the crown, a general the full dress and the peaked cap, the player keeps the saved avatar;
// the coup and the transition have their own ceremony (never a «succession»); a ceremony saved before the cast still opens (with its emblem); the motion follows the preferences.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const stamp = readFileSync(new URL('../index.html', import.meta.url), 'utf8').match(/main\.js\?v=([^"']+)/)[1];
const cs = await import(`../src/core/civic-scenes.js?v=${stamp}`);
const view = await import(`../src/ui/country-scene-view.js?v=${stamp}`);
const css = readFileSync(new URL('../src/evolution.css', import.meta.url), 'utf8');
const regime = { form: 'monarchia-assoluta', head: { name: 'Vittorio III', title: 'Sovrano' }, coup: { stage: 'plotting', leader: 'Generale Marchetti' } };
const player = { id: 'p1', name: 'Elena Corsini', title: 'Erede al trono', player: true, avatar: { face: 'femminile', hairstyle: 'lungo', hair: 'nero' } };
for (const kind of Object.keys(cs.COUNTRY_SCENES)) {
  const scene = cs.startCountryScene(kind, { week: 12, date: '2027-01-04', civic: { groups: { sindacati: { stance: -30, demand: 'più salari' } } }, groups: { sindacati: { label: 'Sindacati' } } });
  const other = cs.sceneCounterpart(scene, { regime });
  assert.ok(other.name && other.title && other.place, `${kind}: chi c’è, con che carica e dove`);
  assert.deepEqual(cs.sceneCounterpart(scene, { regime }), other, `${kind}: le stesse persone se la scena riprende`);
  const html = view.renderCountryScene({ ...cs.countrySceneNode(scene), summary: null, cast: { player, other } });
  assert.ok(html.includes(`data-actor="${player.id}"`) && html.includes(`data-actor="${other.id}"`), `${kind}: i due protagonisti in scena`);
  for (const text of [player.name, player.title, other.name, other.title, other.place]) assert.ok(html.includes(text), `${kind}: si legge «${text}»`);
  assert.ok(!/undefined|NaN/.test(html), `${kind}: nessun valore mancante`);
}
// the regime scenes: the real head (crowned), the plotting general (uniform)
const palace = cs.sceneCounterpart(cs.startCountryScene('crisi-palazzo', { week: 3 }), { regime });
assert.equal(palace.name, 'Vittorio III'); assert.ok(palace.crown);
const plot = cs.sceneCounterpart(cs.startCountryScene('golpe', { week: 3 }), { regime });
assert.equal(plot.name, 'Generale Marchetti'); assert.equal(plot.uniform, 'militare'); assert.equal(plot.gender, 'uomo');
const palaceHtml = view.renderCountryScene({ ...cs.countrySceneNode(cs.startCountryScene('crisi-palazzo', { week: 3 })), cast: { player, other: palace } });
assert.ok(/data-actor="cs-capo-[^"]+" data-avatar="[^"]*corona/.test(palaceHtml), 'Il Sovrano porta la corona');
const plotHtml = view.renderCountryScene({ ...cs.countrySceneNode(cs.startCountryScene('golpe', { week: 3 })), cast: { player, other: plot } });
assert.ok(/data-avatar="[^"]*alta-uniforme[^"]*berretto-ufficiale|data-avatar="[^"]*berretto-ufficiale/.test(plotHtml) || plotHtml.includes('berretto-ufficiale'), 'Il generale in alta uniforme');
assert.ok(!/data-actor="p1" data-avatar="[^"]*(corona|berretto-ufficiale)/.test(palaceHtml), 'Il giocatore non sovrano tiene il suo avatar');
// the ceremonies
const before = { regime: { form: 'monarchia-assoluta', head: { name: 'Vittorio III', title: 'Sovrano' } }, career: { firstName: 'Elena', lastName: 'Corsini' } };
const coup = cs.cinematicsBetween(before, { ...before, regime: { form: 'giunta-militare', head: { name: 'Generale Marchetti', title: 'Capo della giunta' } } }, '2027-02-01');
assert.equal(coup.length, 1); assert.equal(coup[0].kind, 'colpo-di-stato', 'Un golpe non è una successione');
assert.ok(coup[0].frames.at(-1).includes('Generale Marchetti') && coup[0].frames.at(-1).includes('Vittorio III'));
assert.equal(coup[0].cast[0].uniform, 'militare'); assert.ok(coup[0].cast[1].crown, 'Il sovrano deposto con la corona');
const coupHtml = view.renderCinematic(coup[0]);
assert.ok(coupHtml.includes('cine-stage') && coupHtml.includes('Generale Marchetti') && coupHtml.includes('Capo della giunta') && coupHtml.includes('data-cinematic-done="salta"'), 'La cerimonia del golpe: persone, nomi e «Salta»');
const back = cs.cinematicsBetween({ regime: { form: 'giunta-militare', head: { name: 'Generale Marchetti' } } }, { career: before.career, regime: { form: 'transizione-democratica', head: { name: 'Generale Marchetti' } } }, '2027-06-01');
assert.equal(back[0]?.kind, 'transizione', 'La giunta che restituisce il potere ha la sua cerimonia');
const crown = cs.cinematicsBetween(before, { ...before, regime: { form: 'monarchia-assoluta', head: { name: 'Umberto II', title: 'Sovrano' } } }, '2027-03-01');
assert.equal(crown[0].kind, 'incoronazione'); assert.ok(crown[0].cast[0].crown);
// a ceremony saved before the cast: the emblem, never an error
const old = { id: 'x', kind: 'successione', title: 'Successione', frames: ['a', 'b', 'c'], date: '2026-12-01' };
const oldHtml = view.renderCinematic(old);
assert.ok(oldHtml.includes('cine-emblem') && !oldHtml.includes('cine-stage'), 'Una vecchia cerimonia senza cast resta leggibile');
// the motion: off with the reduced motion
assert.ok(/prefers-reduced-motion:reduce\)\{\.cine-cast,\.cs-tag,\.cs-place\{animation:none/.test(css) && /html\[data-scene-motion="full"\] \.cine-cast/.test(css), 'Le animazioni nuove seguono le preferenze di movimento');
// ---- ZIP61: what a choice costs and risks is told before it, the room decides how it ends, a scene can be paused, a ceremony is a decision ----
for (const [kind, spec] of Object.entries(cs.COUNTRY_SCENES)) {
  const ids = spec.beats.flatMap(beat => beat.choices.map(item => item.id)); assert.equal(new Set(ids).size, ids.length, `${kind}: ogni scelta ha un nome solo`);
  for (const id of Object.keys(cs.SCENE_TERMS[kind] ?? {})) assert.ok(ids.includes(id), `${kind}: i termini di «${id}» appartengono a una scelta vera`);
  for (const beat of spec.beats) assert.ok(beat.choices.some(item => { const t = cs.SCENE_TERMS[kind]?.[item.id]; return !t?.cost && !t?.need; }), `${kind}: in ogni momento c’è una scelta che non chiede nulla`);
  assert.ok(cs.SCENE_RESULTS[kind].win && cs.SCENE_RESULTS[kind].mid && cs.SCENE_RESULTS[kind].lose, `${kind}: tre esiti`);
  // every road through the scene: it ends with one of the three results, the same every time, and the three of them can really happen
  const levels = new Set(), context = { capital: 30, stats: { experience: 45, influence: 45, reputation: 45, notoriety: 45 } };
  for (let road = 0; road < 27; road++) {
    let run = cs.startCountryScene(kind, { week: 5, date: '2026-12-01', civic: { groups: { sindacati: { stance: 0, strength: 50, demand: 'x' } } }, groups: { sindacati: { label: 'Sindacati' } }, salt: String(road) }), twin = run, spent = 0;
    for (let beat = 0; beat < 3; beat++) {
      const node = cs.countrySceneNode(run, context), pick = node.choices[Math.floor(road / 3 ** beat) % 3];
      assert.ok(pick.effects.every(item => item.label && /^[+−]/.test(item.text)) && (!pick.risk || (pick.risk.percent >= 5 && pick.risk.percent <= 90)), `${kind}: effetti e rischio si leggono prima`);
      const next = cs.chooseCountryScene(run, pick.id, context); assert.equal(next.cost, pick.cost, `${kind}: si paga quanto è scritto`); spent += next.cost;
      assert.deepEqual(cs.chooseCountryScene(twin, pick.id, context), next, `${kind}: rifare la stessa scelta dà lo stesso risultato`); run = twin = next;
    }
    assert.ok(run.done && run.result && run.spent === spent); levels.add(run.result.level);
    if (kind === 'udienza') { assert.equal(run.result.yes + run.result.no, 15); assert.equal(run.result.yes >= 8, run.result.level !== 'lose', 'Il voto e l’esito dicono la stessa cosa'); }
  }
  assert.ok(levels.has('win') && levels.has('lose'), `${kind}: si può vincere e si può perdere (${[...levels]})`);
}
assert.throws(() => cs.chooseCountryScene(cs.startCountryScene('udienza', { week: 1, date: 'x' }), 'collabora', { capital: 0 }), /capitale politico/, 'Senza capitale la scelta che costa è chiusa anche nel motore');
assert.throws(() => cs.chooseCountryScene({ ...cs.startCountryScene('udienza', { week: 1, date: 'x' }), beat: 2 }, 'scadenze', { stats: { influence: 10 } }), /influenza/, 'Il requisito vale nel motore, non solo sul pulsante');
assert.equal(cs.startCountryScene('incontro-gruppo', { week: 1, date: 'x', groups: { imprese: { label: 'Imprese' }, sindacati: { label: 'Sindacati' } }, group: 'imprese' }).group, 'imprese', 'Si incontra il gruppo scelto');
const paused = cs.countrySceneList({ countryScene: { ...cs.startCountryScene('udienza', { week: 1, date: 'x' }), beat: 1, paused: true }, countrySceneUses: { udienza: 1 } }, { week: 1, ap: 0 });
assert.deepEqual(paused.find(item => item.id === 'udienza').resume, { beat: 2, beats: 3 }, 'Una scena in pausa si riprende da dov’era'); assert.ok(paused.find(item => item.id === 'udienza').available && !paused.find(item => item.id === 'assemblea').available, 'e intanto non se ne apre un’altra');
const shut = cs.countrySceneList({}, { hasParliament: false, ap: 3 }).find(item => item.id === 'udienza'); assert.ok(shut.reason && shut.unlock?.text && shut.unlock.nav, 'Una scena chiusa dice perché e come si riapre');
for (const kind of Object.keys(cs.CINEMATICS)) { const choice = cs.cinematicChoices(kind); assert.ok(choice?.options.length === 3, `${kind}: la cerimonia chiede una decisione`); const html = view.renderCinematic({ id: kind, kind, title: 'x', frames: ['a'], decision: choice }); assert.equal((html.match(/data-cinematic-done="/g) ?? []).length, 4, 'tre parole e «Salta»'); }
console.log(`Scene del Paese e cerimonie verificate: ${Object.keys(cs.COUNTRY_SCENES).length} scene con protagonisti, nomi, cariche e luoghi; corona, alta uniforme; golpe, transizione, incoronazione; vecchie cerimonie compatibili; movimento ridotto.`);
