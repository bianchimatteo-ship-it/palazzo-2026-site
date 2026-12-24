// The scene on screen (scene-engine.js): a 2D stage drawn in SVG (ui/stage-art.js) — the television studio, the square of a rally, the polling station — with the characters built from the game's own
// avatars (the player is always the avatar chosen at the start of the career), the poses and the shots decided by core/stage-script.js and played by ui/stage-player.js. Below the stage: the line,
// the reactions, the choices; above it the controls of the animation (skip, pause, complete / reduced / off). The same scenes with the motion off or reduced: the stage is simply in its final pose.
import { ASKS, CLOSINGS, REPLIES, STYLES, sceneNode, sceneProgress } from '../core/scene-engine.js?v=20261224-10';
import { stageBefore, stageOf } from '../core/stage-script.js?v=20261224-10';
import { renderStageSvg } from './stage-art.js?v=20261224-10';
import { ROOMS } from './room-art.js?v=20261224-10';
export const SCENE_ROOMS = ROOMS; // the rooms of the optional scenes register themselves when room-art.js is imported
import { ACTIVITY_SCENES } from '../core/activity-scenes.js?v=20261224-10';
import { esc } from './charts.js?v=20261224-10';
import { avatarSvg } from './avatar-svg.js?v=20261224-10';
import { defaultAvatarFor } from '../core/avatar.js?v=20261224-10';
import { renderBeats } from './scene-beats.js?v=20261224-10';
export { moveBeat, syncBeats } from './scene-beats.js?v=20261224-10';
import { DEBATE_CHOICES } from '../data/debate-choices.js?v=20261224-10';   // (loading it registers the choices of the debate in the scene engine)
export const DEBATE_TOPIC_IDS = Object.freeze(Object.keys(DEBATE_CHOICES));

const KIND_LABELS = { risposta: 'Risposta', domanda: 'Domanda', replica: 'Replica', chiusura: 'Chiusura', saluto: 'Saluto', discorso: 'Discorso', contestazione: 'Contestazione' };
const STYLE_LABELS = { ...Object.fromEntries([...Object.entries(STYLES), ...Object.entries(REPLIES), ...Object.entries(ASKS), ...Object.entries(CLOSINGS)].map(([id, spec]) => [id, spec.label])), caloroso: 'Saluto caloroso', sobrio: 'Saluto sobrio', locale: 'Saluto locale', combattivo: 'Apertura all’attacco', promessa: 'Dalle promesse', territorio: 'Dal territorio', attualita: 'Dall’attualità', governo: 'Dal Governo', proposta: 'Dalla proposta del partito', attacco: 'All’attacco', ascolta: 'Ascoltare', rispondi: 'Rispondere', prosegui: 'Proseguire', interrompi: 'Interrompere', appello: 'Appello al voto', impegno: 'Impegno pubblico', ringraziamento: 'Ringraziamento', coro: 'Slogan' };
const HEAD = {
  'dibattito-tv': ['DIBATTITO TELEVISIVO · IN DIRETTA', scene => `Faccia a faccia: ${scene.topic.label}`, 'Dibattito televisivo'],
  talkshow: ['OSPITE IN STUDIO · IN DIRETTA', scene => `Ospite del talk show: ${scene.topic.label}`, 'Ospitata televisiva'],
  comizio: ['COMIZIO IN PIAZZA', scene => `Piazza di ${scene.place.label}`, 'Comizio in piazza'],
  voto: ['IL TUO VOTO', scene => scene.electionLabel, 'Voto al seggio']
};
// the head of a studio scene follows the show and the format of the studio (the news, the talk show, the face-to-face)
const FORMAT_HEAD = { intervista: ['INTERVISTA IN STUDIO · IN DIRETTA', 'Intervista televisiva'], talk: ['TALK SHOW · IN DIRETTA', 'Ospitata televisiva'], faccia: ['DIBATTITO TELEVISIVO · IN DIRETTA', 'Dibattito televisivo'] };
function studioHead(scene) {
  if (!scene.format || !FORMAT_HEAD[scene.format]) return null;
  const [kicker, aria] = FORMAT_HEAD[scene.format];
  return [kicker, item => `${item.show?.name ?? 'In studio'}: ${item.topic.label}`, aria];
}
const MOTIONS = [['full', 'Complete'], ['reduced', 'Ridotte'], ['off', 'Disattivate']];

// Who is on the stage, as a row of faces with name and role: on a phone it takes the place of the name straps of the picture, which would be too small to read there.
const IN_CAST = ['giocatore', 'rivale', 'conduttore', 'ospite'];
const castRow = (scene, speaker, poses = {}) => { const list = scene.cast.filter(item => IN_CAST.includes(item.role)).sort((a, b) => (poses[a.id]?.x ?? 0) - (poses[b.id]?.x ?? 0)); return list.length < 2 ? '' : `<ul class="scene-cast" aria-label="Chi c’è nella scena">${list.map(item => `<li class="${item.id === speaker?.id ? 'is-speaking' : ''}" data-cast="${esc(item.id)}"><span data-no-translate aria-hidden="true">${avatarSvg(item.avatar ?? defaultAvatarFor(item.id), { size: 40, label: '' })}</span><b data-no-translate>${esc(item.name)}</b><small>${esc(item.role === 'giocatore' ? 'Tu' : item.roleLabel ?? item.tag ?? '')}</small></li>`).join('')}</ul>`; };
function stageData(scene, node) {
  const stage = stageOf(scene, node);
  const earlier = stageBefore(scene, sceneNode);
  const before = earlier ? { camera: earlier.camera, crowd: earlier.crowd, props: earlier.props, protest: earlier.protest ?? false, poses: Object.fromEntries(Object.entries(earlier.poses).map(([id, pose]) => [id, { ...pose }])) } : null;
  return { stage, before };
}
// The six optional scenes of the weekly activities: the head follows the scene (its kicker and its title).
function activityHead(scene) {
  if (scene.kind !== 'attivita') return null;
  const spec = ACTIVITY_SCENES[scene.sceneKey];
  const head = scene.heading ?? { kicker: spec.kicker[0], title: spec.title[0] };
  return [head.kicker, () => head.title, head.title];
}
export function renderScene(state, { identity = null, motion = 'off' } = {}) {
  const scene = state.scene;
  if (!scene) return '';
  const node = sceneNode(scene);
  const [kicker, titleOf, aria] = studioHead(scene) ?? activityHead(scene) ?? HEAD[scene.kind] ?? HEAD['dibattito-tv'];
  const speaker = scene.cast.find(item => item.id === node.speaker);
  const progress = sceneProgress(scene);
  const { stage, before } = stageData(scene, node);
  const label = `${aria}: ${scene.cast.filter(item => ['giocatore', 'rivale', 'conduttore', 'ospite'].includes(item.role)).map(item => item.name).join(', ')}`;
  const choices = node.choices.map(([id, text, disabled, detail, odds]) => `<button type="button" class="scene-choice${id === 'continua' || id === 'fine' ? ' primary-button' : ''}" data-scene-choice="${esc(id)}"${disabled ? ' disabled' : ''}><strong>${esc(text)}</strong>${detail ? `<small>${esc(detail)}</small>` : ''}${odds ? `<span class="scene-procon" data-procon>${odds.pro.length ? `<em class="pro"><b>Pro</b> ${odds.pro.map(esc).join(' · ')}</em>` : ''}${odds.contro.length ? `<em class="contro"><b>Contro</b> ${odds.contro.map(esc).join(' · ')}</em>` : ''}${odds.effect?.length ? `<em class="effetto"><b>Effetto</b> ${odds.effect.map(esc).join(' · ')}</em>` : ''}${odds.cost?.length ? `<em class="costo"><b>Costo</b> ${odds.cost.map(esc).join(' · ')}</em>` : ''}</span>` : ''}</button>`).join('');
  const why = node.why?.length ? `<div class="scene-why"><b>Perché:</b><ul>${node.why.map(item => `<li>${esc(item)}</li>`).join('')}${Number.isFinite(node.score) ? `<li>Esito: ${node.score}/100</li>` : ''}</ul></div>` : '';
  const result = node.final && scene.outcome && scene.kind !== 'voto' ? `<ul class="scene-result"><li>Prestazione: <strong>${scene.outcome.performance}/100</strong></li><li>${scene.kind === 'attivita' ? 'Clima dell’incontro' : 'Pubblico'}: ${Math.round(scene.outcome.audience ?? scene.audience.mood)}/100</li>${scene.kind === 'comizio' ? `<li>Contestazione: ${esc({ nessuna: 'nessuna', gestita: 'gestita', incerta: 'incerta, ma il comizio è proseguito', degenerata: 'degenerata: comizio interrotto', interrotta: 'comizio interrotto da te' }[scene.outcome.protest] ?? scene.outcome.protest)}</li>${scene.outcome.pledge ? '<li>Hai preso un impegno pubblico: lo trovi nel Programma.</li>' : ''}` : ''}${scene.outcome.best ? `<li>Momento migliore: ${esc(KIND_LABELS[scene.outcome.best.kind] ?? scene.outcome.best.kind)} · ${esc(STYLE_LABELS[scene.outcome.best.style] ?? scene.outcome.best.style)} ${scene.outcome.best.score}</li>` : ''}${scene.outcome.worst ? `<li>Momento peggiore: ${esc(KIND_LABELS[scene.outcome.worst.kind] ?? scene.outcome.worst.kind)} · ${esc(STYLE_LABELS[scene.outcome.worst.style] ?? scene.outcome.worst.style)} ${scene.outcome.worst.score}</li>` : ''}</ul>` : '';
  const motionNote = motion === 'full' ? '' : `<small class="scene-motion-note">${motion === 'off' ? 'Le animazioni sono disattivate: la scena mostra la posizione di ogni momento.' : 'Animazioni ridotte: la scena mostra la posizione di ogni momento.'}</small>`;
  const controls = `<div class="scene-controls" role="group" aria-label="Controlli dell’animazione"><button type="button" class="ghost-button" data-stage-skip>Salta l’animazione</button><button type="button" class="ghost-button" data-stage-pause aria-pressed="false">Pausa</button>${scene.kind === 'voto' ? '<button type="button" class="ghost-button" data-scene-skip>Salta il voto</button>' : ''}<details class="scene-motion"><summary>Animazioni: ${(MOTIONS.find(([id]) => id === motion) ?? MOTIONS[2])[1].toLowerCase()}</summary><span role="group" aria-label="Animazioni">${MOTIONS.map(([id, text]) => `<button type="button" class="ghost-button${motion === id ? ' is-on' : ''}" data-scene-motion-set="${id}" aria-pressed="${motion === id}">${text}</button>`).join('')}</span></details></div>`;
  const facts = (node.facts ?? []).length ? `<dl class="scene-facts" data-scene-facts>${node.facts.map(([label, value]) => `<div><dt>${esc(label)}</dt><dd>${esc(value)}</dd></div>`).join('')}</dl>` : '';
  const dialogue = renderBeats(scene, node, { after: `${facts}${why}${result}`, stance: node.stance ? `<span class="scene-stance" data-stance="${esc(node.stance.id)}">Posizione: ${esc(node.stance.label)}</span>` : '', reaction: node.kind ? `<span class="scene-reaction" data-reaction="${esc(node.reaction ?? '')}">${esc(node.kind)}</span>` : '' });
  return `<section class="scene" data-scene-kind="${esc(scene.kind)}" data-scene-node="${esc(scene.nodeId)}" data-stage-seen="${scene.stageSeen === scene.nodeId ? 1 : 0}" aria-label="${esc(aria)}">
    <header class="scene-head"><div><span class="section-kicker">${esc(kicker)}</span><h2>${esc(titleOf(scene))}</h2></div><div class="scene-steps" role="img" aria-label="${esc(`Momento ${progress.index + 1} di ${progress.total}`)}"><span style="width:${Math.round((progress.index + 1) / progress.total * 100)}%"></span></div></header>
    <div class="scene-left"><div class="scene-stage">${renderStageSvg(scene, stage, node, { identity, before, label, playerPhoto: null })}</div>${castRow(scene, speaker, stage.poses)}
    ${scene.kind === 'voto' ? '' : `<div class="scene-meter" role="img" aria-label="${esc(`Umore del pubblico ${Math.round(scene.audience.mood)} su 100`)}"><span>${scene.kind === 'attivita' ? 'Clima dell’incontro' : 'Pubblico'}</span><b><i style="width:${scene.audience.mood}%"></i></b><small class="scene-meter-values" data-scene-meter>${Math.round(scene.audience.mood)}/100 · ${Math.round(scene.audience.mood) === 50 ? 'neutro' : `${scene.audience.mood > 50 ? '+' : '−'}${Math.abs(Math.round(scene.audience.mood - 50))} dal neutro`}${(scene.audience.history ?? []).length > 1 ? ` · ultima mossa ${(() => { const h = scene.audience.history, d = Math.round(h.at(-1) - (h.at(-2) ?? 50)); return d > 0 ? `+${d}` : d < 0 ? `−${Math.abs(d)}` : '0'; })()}` : ''}</small></div>`}
    ${controls}${motionNote}</div>
    <div class="scene-right">${dialogue}
    <div class="scene-choices" role="group" aria-label="Le tue scelte">${choices}</div></div>
    ${node.final ? '' : `<footer class="scene-foot"><button type="button" class="ghost-button" data-scene-abandon>${scene.kind === 'voto' ? 'Salta il resto' : scene.kind === 'comizio' ? 'Lascia la piazza' : scene.kind === 'attivita' ? 'Lascia la scena' : 'Lascia lo studio'}</button><small>${scene.kind === 'voto' ? 'Il voto resta espresso: l’animazione non cambia nulla.' : scene.kind === 'comizio' ? 'Se te ne vai a metà, i costi del comizio sono già pagati e la piazza se ne accorge.' : scene.kind === 'attivita' ? 'Se te ne vai a metà, la scena si chiude con quanto fatto finora e i costi dell’attività si applicano una sola volta.' : 'Se te ne vai a metà, è una figuraccia in diretta.'}</small></footer>`}
  </section>`;
}
