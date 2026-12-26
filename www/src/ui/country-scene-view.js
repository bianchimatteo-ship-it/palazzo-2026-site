// The scenes of the country (core/civic-scenes.js) on screen: the launcher on the Società and Regime pages, the scene itself as a dialog over the page (a stage drawn in SVG,
// with a crowd that moves when the scene motion is on), and the cinematics (coronation, succession, oath, inauguration) as a sequence of frames that appear one after the
// other by CSS alone — «Salta» closes it at any moment; with the motion off or prefers-reduced-motion every frame is simply there. Nothing here computes: it draws the views.
import { glyph } from './visuals.js?v=20261226-3';
import { esc } from './charts.js?v=20261226-3';
import { actorSvg } from './stage-art.js?v=20261226-3';
import { avatarParts } from './avatar-svg.js?v=20261226-3';
import { avatarSvg } from './avatar-svg.js?v=20261226-3';
import { hasRoom, roomBackdrop } from './room-art.js?v=20261226-3';
import { photoOver } from '../data/assets.js?v=20261226-3';
import { characterAvatar, normalizeAvatar } from '../core/avatar.js?v=20261226-3';

const hash = text => { let h = 2166136261 >>> 0; for (const ch of String(text)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; } return h >>> 0; };
const TOPS = ['#2f6f5a', '#8a3b3b', '#2d4a7a', '#c9a24a', '#5a4a7a', '#e8e2d0', '#46433B', '#b5563a', '#4a7a8a', '#6e8f4a'];
const SKIN = ['#f6d9c1', '#ebbf98', '#cf9c6c', '#a26b43', '#6d4429'];
const BACKDROP = {
  piazza: '<rect width="640" height="220" fill="#7fa9c4"/><rect y="70" width="640" height="150" fill="#c9b89a"/><g fill="#a8977a">' + Array.from({ length: 9 }, (_, i) => `<rect x="${30 + i * 68}" y="96" width="34" height="56" rx="17"/>`).join('') + '</g><rect x="250" y="40" width="140" height="40" fill="#b9a888"/><rect x="300" y="18" width="40" height="30" fill="#b9a888"/><rect y="220" width="640" height="140" fill="#8c8170"/>',
  sala: '<rect width="640" height="230" fill="#3b3a36"/><rect y="40" width="640" height="8" fill="#5b5448"/><g fill="#4a473f">' + Array.from({ length: 5 }, (_, i) => `<rect x="${40 + i * 124}" y="70" width="80" height="110" rx="4"/>`).join('') + '</g><rect y="230" width="640" height="130" fill="#5a4636"/><rect x="170" y="240" width="300" height="26" rx="6" fill="#7a5c3e"/>',
  commissione: '<rect width="640" height="230" fill="#2f3a34"/><path d="M40 210 Q320 90 600 210" fill="none" stroke="#6e5a3a" stroke-width="26"/><rect x="270" y="60" width="100" height="16" fill="#c9a24a" opacity=".6"/><rect y="230" width="640" height="130" fill="#4a3b2c"/>',
  palazzo: '<rect width="640" height="230" fill="#141b26"/><g fill="#d8d0bd" opacity=".85">' + Array.from({ length: 6 }, (_, i) => `<rect x="${70 + i * 96}" y="60" width="22" height="150"/>`).join('') + '</g><rect x="50" y="40" width="540" height="22" fill="#cfc6b0"/><rect y="230" width="640" height="130" fill="#2a2620"/><circle cx="560" cy="30" r="12" fill="#f3e9c6"/>'
};
// The room of each moment is one of the rooms of the other scenes (room-art.js), so an audition, a square or a palace look the same wherever they are met; the night of a coup is the same room in the dark.
const ROOM_OF = { sciopero: 'piazza-comizio', inchiesta: 'redazione', fuga: 'sede', riformaPa: 'consiglio', 'mv-fondazione': 'sala', 'mv-organizzazione': 'sede', 'mv-diffusione': 'mercato', 'mv-alleanze': 'trattativa', 'mv-mobilitazione': 'piazza-comizio', 'mv-istituzioni': 'commissione', 'mv-trattativa': 'consiglio', 'mv-esito': 'aula-camera', udienza: 'commissione', 'incontro-gruppo': 'sala', assemblea: 'mercato', piazza: 'piazza-comizio', trattativa: 'trattativa', golpe: 'consiglio', 'crisi-palazzo': 'consiglio', giuramento: 'consiglio', insediamento: 'aula-camera', transizione: 'piazza-comizio' };
// the places made with Blender (art/blender/ambienti.py), over the drawn room of the same moment; the people, the votes and the words stay drawn and moved by the game
const PLACE_OF = { commissione: 'commissione', 'piazza-comizio': 'piazza', consiglio: 'palazzo', trattativa: 'trattativa' };
const NIGHT = '<rect width="640" height="360" fill="#061226" opacity=".34"/>';
const backdrop = (kind, setting, id) => ROOM_OF[kind] && hasRoom(ROOM_OF[kind]) ? `<g data-room="${ROOM_OF[kind]}">${PLACE_OF[ROOM_OF[kind]] ? photoOver(`ambiente-${PLACE_OF[ROOM_OF[kind]]}`, 0, 0, 640, 360, roomBackdrop(ROOM_OF[kind], { id, seed: id, activityId: '', heading: null })) : roomBackdrop(ROOM_OF[kind], { id, seed: id, activityId: '', heading: null })}</g>${kind === 'golpe' ? NIGHT : ''}` : BACKDROP[setting] ?? BACKDROP.sala;
// The people who watch, seen from behind along the lower edge: a full square is two rows with a few signs, a room is a handful of heads.
const HAIR = ['#17110f', '#3a2618', '#5a3a24', '#8a5a34', '#b98a4a', '#8d8a86', '#2b2118'];
function crowd(scene, n) {
  const rows = n >= 12 ? [[13, 318, .92, .8], [11, 344, 1.12, 1]] : [[Math.max(4, n), 350, 1, .9]];
  return rows.map(([count, y0, s, opacity], row) => `<g opacity="${opacity}">${Array.from({ length: count }, (_, i) => {
    const h = hash(`${scene.title}|${row}|${i}`), x = (i + .5) * 640 / count + (h % 17) - 8, y = y0 + (h >>> 5) % 9, sign = rows.length > 1 && h % 5 === 0;
    return `<g class="cs-person" style="--d:${(h % 900) / 1000}s" transform="translate(${x.toFixed(0)} ${y}) scale(${s})">${scene.mood && Math.abs(scene.mood.moved) > 2 && h % 3 === 0 && !sign ? `<path class="cs-arm" d="${scene.mood.moved > 0 ? 'M14 22Q26 4 20 -26M-14 22Q-26 4 -20 -26' : 'M14 22Q30 8 24 -20'}" fill="none" stroke="${TOPS[h % TOPS.length]}" stroke-width="8" stroke-linecap="round"/>` : ''}${sign ? '<path d="M-2 -8V-52" stroke="#6a5a40" stroke-width="3"/><rect x="-24" y="-72" width="46" height="24" rx="2" fill="#fff6dc"/><path d="M-17 -64H14M-17 -57H4" stroke="#8a3b3b" stroke-width="3"/>' : ''}<path d="M-24 44Q-24 14 0 14T24 44Z" fill="${TOPS[h % TOPS.length]}"/><rect x="-5" y="6" width="10" height="11" fill="${SKIN[(h >>> 4) % SKIN.length]}"/><ellipse cx="0" cy="-2" rx="12" ry="13.5" fill="${HAIR[(h >>> 7) % HAIR.length]}"/></g>`;
  }).join('')}</g>`).join('');
}
// ---------- who else is in the room ----------
// The others take part: the members of a committee sit behind the two who speak and vote at the end, a delegation stands behind its spokesperson, officers and advisers behind whoever holds the palace.
// They nod or shake their head after each choice and raise a card for the vote; all of it stops with the motion off.
const EXTRAS = { udienza: ['banco', [34, 96, 290, 352, 546, 608]], 'mv-istituzioni': ['banco', [34, 96, 290, 352, 546, 608]], 'mv-esito': ['banco', [34, 96, 290, 352, 546, 608]], 'incontro-gruppo': ['gruppo', [536, 592]], 'mv-alleanze': ['gruppo', [536, 592]], 'mv-organizzazione': ['gruppo', [60, 112]], 'mv-fondazione': ['gruppo', [46, 104, 590]], 'mv-trattativa': ['gruppo', [70, 584]], golpe: ['ufficiali', [540, 596]], 'crisi-palazzo': ['ufficiali', [66, 590]], trattativa: ['gruppo', [70, 584]], riformaPa: ['gruppo', [586]], inchiesta: ['gruppo', [560, 610]], fuga: ['gruppo', [590]] };
function member(x, y, s, h, { officer = false, mood = 0, vote = null } = {}) {
  const skin = SKIN[h % SKIN.length], hair = HAIR[(h >>> 4) % HAIR.length], top = officer ? '#3f4a3a' : TOPS[(h >>> 7) % TOPS.length], long = !officer && (h >>> 9) % 2;
  const card = vote === null ? '' : `<g class="cs-vote" style="--d:${(h % 7) / 10}s"><path d="M24 26Q36 0 31 -30" fill="none" stroke="${top}" stroke-width="10" stroke-linecap="round"/><rect x="20" y="-56" width="22" height="28" rx="3" fill="${vote ? '#2f9462' : '#c8473b'}" stroke="#f3efe4" stroke-width="1.6"/><path d="${vote ? 'M26 -42l4 5 8 -10' : 'M26 -47l10 10M36 -47l-10 10'}" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/></g>`;
  return `<g transform="translate(${x} ${y}) scale(${s})"><g class="cs-member is-${mood > 2 ? 'si' : mood < -2 ? 'no' : 'calmo'}" style="--d:${(h % 500) / 1000}s"><path d="M-30 62Q-31 20 0 19T30 62Z" fill="${top}"/><path d="M-7 20L0 36L7 20Z" fill="#f3efe4"/>${officer ? '<path d="M-22 30h12M10 30h12" stroke="#c9a24a" stroke-width="3"/>' : `<path d="M0 26v14" stroke="${(h >>> 3) % 2 ? '#8a3b3b' : '#1f5f49'}" stroke-width="4"/>`}<g class="cs-head">${long ? `<path d="M-17 0Q-19 24 -13 26H13Q19 24 17 0Z" fill="${hair}"/>` : ''}<rect x="-6" y="8" width="12" height="13" fill="${skin}"/><ellipse cx="0" cy="-2" rx="14.5" ry="17" fill="${skin}"/><path d="M-15.5 -3Q-16 -22 0 -21.5T15.5 -3Q9 -13 0 -13T-15.5 -3Z" fill="${hair}"/>${officer ? '<path d="M-18 -13Q0 -32 18 -13L15 -9H-15Z" fill="#2f3a2c"/><path d="M-15 -9H15L10 -5H-10Z" fill="#14180f"/><circle cx="0" cy="-17" r="2.6" fill="#c9a24a"/>' : ''}<circle cx="-5.2" cy="-1" r="1.7" fill="#1b1613"/><circle cx="5.2" cy="-1" r="1.7" fill="#1b1613"/><path d="${mood < -2 ? 'M-5 8Q0 5 5 8' : 'M-5 6Q0 10 5 6'}" fill="none" stroke="#7a3f34" stroke-width="1.8" stroke-linecap="round"/></g></g>${card}</g>`;
}
function others(view) {
  const [type, spots] = EXTRAS[view.kind] ?? []; if (!spots) return '';
  const votes = view.result && Number.isFinite(view.result.yes) ? Math.round(view.result.yes / (view.result.yes + view.result.no) * spots.length) : null, bench = type === 'banco';
  return `<g class="cs-others">${spots.map((x, i) => member(x, bench ? 206 : 214, bench ? .74 : .98, hash(`${view.title}|${view.kind}|${i}|chi`), { officer: type === 'ufficiali', mood: view.mood?.moved ?? 0, vote: votes === null ? null : i < votes })).join('')}</g>${bench ? '<path d="M0 252H640" stroke="#7d5f42" stroke-width="13"/><path d="M0 245H640" stroke="#c9a24a" stroke-width="1.6" opacity=".7"/>' : ''}`;
}
// ---------- the people on the stage ----------
// A person of the scene (core/civic-scenes.js sceneCounterpart, store scenePlayer): the same figure as in the other scenes (stage-art.js actorSvg, built on the avatar), dressed for the role it
// holds in THIS scene — a crown or a diadem for a sovereign, the full dress and the peaked cap for an officer or a junta — without touching the avatar the player saved.
function dressed(member) {
  const own = member.avatar ? normalizeAvatar(member.avatar) : characterAvatar(member);
  if (member.crown) return { ...own, headwear: own.face === 'femminile' ? 'diadema' : 'corona', outfit: own.face === 'femminile' ? 'abito-di-corte' : 'manto-sovrano' };
  if (member.uniform === 'militare') return { ...own, headwear: 'berretto-ufficiale', outfit: 'alta-uniforme' };
  return own;
}
function figure(member, pose, uid, { speaking = false, expression = null } = {}) {
  const avatar = dressed(member);
  return avatarParts(avatar, uid, { preview: true }).defs + actorSvg({ ...member, role: member.player ? 'giocatore' : 'ospite', avatar }, { visible: true, posture: 'stand', ...pose }, uid, { speaking, expression, preview: true });
}
// the name and the title under a person, and the place in the corner: the scene says WHO is there and WHERE
function nameTag(member, x, accent) {
  const name = String(member.name ?? ''), title = String(member.title ?? '');
  const w = Math.max(140, Math.min(290, Math.max(name.length * 9.6, title.length * 7.2) + 26));
  return `<g class="cs-tag"><rect x="${x - w / 2}" y="290" width="${w}" height="56" rx="7" fill="#101614" opacity=".88" stroke="${accent}" stroke-width="1.2"/><rect x="${x - w / 2}" y="290" width="5" height="56" rx="2" fill="${accent}"/><text x="${x}" y="313" text-anchor="middle" font-size="18" font-weight="800" fill="#f3efe4">${esc(name)}</text><text x="${x}" y="335" text-anchor="middle" font-size="13.5" fill="#d9bd7e">${esc(title)}</text></g>`;
}
const placeTag = text => text ? `<g class="cs-place"><rect x="12" y="12" width="${Math.min(420, String(text).length * 9 + 40)}" height="32" rx="16" fill="#101614" opacity=".82"/><circle cx="29" cy="28" r="5" fill="#c9a24a"/><text x="42" y="33" font-size="15" font-weight="700" fill="#f3efe4">${esc(text)}</text></g>` : '';
// the gestures follow the moment of the scene: the player speaks and the other listens, objects or presses; at the end they shake hands (or part, after a breaking choice)
const SCENE_GESTURES = [['presenta', 'ascolta'], ['sottolinea', 'incrocia'], ['apre', 'dissenso'], ['indica', 'orologio'], ['invita', 'pensa'], ['palmi', 'interrompe'], ['pugno', 'scuote']];
// the camera follows who has the word: wide on the room, then on the player who speaks, on the other who answers, on both for the press; the outcome pulls back to the wide shot
const SCENE_SHOTS = ['wide', 'left', 'right', 'two'];
export function sceneStage(view) {
  const n = Math.max(3, Math.min(18, view.crowd ?? 6));
  const cast = view.cast;
  if (!cast?.player || !cast?.other) return `<svg class="cs-stage" viewBox="0 0 640 360" role="img" aria-label="${esc(view.title)}">${backdrop(view.kind, view.setting, view.title)}<g class="cs-crowd">${n >= 12 ? crowd(view, n) : ''}</g></svg>`;
  const broken = view.done && view.result?.level === 'lose', close = view.done && !broken;   // an agreement ends with a handshake; a scene gone wrong ends with two people who keep their distance
  const [mine, theirs] = close ? ['stretta', 'stretta'] : broken ? ['palmi', 'incrocia'] : (view.gestures ?? SCENE_GESTURES[view.beat % SCENE_GESTURES.length]);
  const uid = `cs${hash(`${view.title}|${cast.other.id}`) % 99999}`;
  const label = `${view.title}: ${cast.player.name} (${cast.player.title}) e ${cast.other.name} (${cast.other.title}) · ${cast.other.place ?? ''}`;
  const shot = view.done ? 'wide' : SCENE_SHOTS[view.beat % SCENE_SHOTS.length];
  return `<svg class="cs-stage${view.done ? ' is-done' : ''}" data-shot="${view.still ? 'wide' : shot}" data-mood="${(view.mood?.moved ?? 0) > 2 ? 'si' : (view.mood?.moved ?? 0) < -2 ? 'no' : 'calmo'}" viewBox="0 0 640 360" role="img" aria-label="${esc(label)}">${backdrop(view.kind, view.setting, view.title)}${others(view)}<g class="cs-crowd">${n >= 12 ? crowd(view, n) : ''}</g>`
    + `<g class="cs-cast">${figure(cast.player, { x: close ? 262 : 200, y: 300, s: 0.84, facing: 1, gesture: mine }, `${uid}p`, { speaking: !view.done })}${figure(cast.other, { x: close ? 378 : 440, y: 300, s: 0.84, facing: -1, gesture: theirs }, `${uid}o`, { expression: broken || (view.mood?.moved ?? 0) < -2 ? 'determinata' : close || (view.mood?.moved ?? 0) > 2 ? 'sorridente' : null })}</g>`
    + nameTag(cast.player, 170, '#2f9462') + nameTag(cast.other, 470, '#c8473b') + (view.still ? placeTag(cast.other.place) : '') + `</svg>${view.still || !cast.other.place ? '' : `<span class="cs-spot">${esc(cast.other.place)}</span>`}`;
}
// The stage of a ceremony: the place of the rite, the protagonist in the middle with the gesture of the rite, who officiates (or who lost the power) beside them; frames and «Salta» as always.
const CINE_SET = { incoronazione: 'palazzo', successione: 'palazzo', 'giuramento-corona': 'palazzo', giuramento: 'sala', insediamento: 'commissione', 'colpo-di-stato': 'palazzo', transizione: 'piazza' };
const CINE_PLACE = { incoronazione: 'Cattedrale della capitale', successione: 'Palazzo reale', 'giuramento-corona': 'Sala del trono', giuramento: 'Quirinale · Salone delle Feste', insediamento: 'Montecitorio · seduta comune', 'colpo-di-stato': 'Palazzo del governo · all’alba', transizione: 'Piazza della capitale' };
const CINE_GESTURES = { incoronazione: ['petto', 'porge'], successione: ['saluta', 'ascolta'], 'giuramento-corona': ['saluta', 'ascolta'], giuramento: ['saluta', 'ascolta'], insediamento: ['saluta', 'applaude'], 'colpo-di-stato': ['indica', 'dissenso'], transizione: ['apre', 'applaude'] };
function cineStage(shot) {
  const [lead, second] = shot.cast;
  const uid = `cn${hash(shot.id) % 99999}`;
  const [g1, g2] = CINE_GESTURES[shot.kind] ?? ['saluta', 'ascolta'];
  const night = shot.kind === 'colpo-di-stato' ? '<rect width="640" height="360" fill="#061226" opacity=".38"/>' : '';
  const label = `${shot.title}: ${lead.name} (${lead.title})${second ? `, ${second.name} (${second.title})` : ''} · ${CINE_PLACE[shot.kind] ?? ''}`;
  return `<svg class="cs-stage cine-stage" viewBox="0 0 640 360" role="img" aria-label="${esc(label)}">${backdrop(shot.kind, CINE_SET[shot.kind] ?? 'palazzo', shot.id)}${night}<g class="cs-crowd">${CINE_SET[shot.kind] === 'piazza' ? crowd({ title: shot.id }, 14) : ''}</g>`
    + `<g class="cs-cast cine-cast">${second ? figure(second, { x: 430, y: 300, s: 0.8, facing: -1, gesture: g2 }, `${uid}b`) : ''}${figure(lead, { x: 250, y: 300, s: 0.9, facing: 1, gesture: g1 }, `${uid}a`, { speaking: true })}</g>`
    + nameTag(lead, 200, '#c9a24a') + (second ? nameTag(second, 470, '#746F63') : '') + placeTag(CINE_PLACE[shot.kind]) + `</svg>`;
}

// The effects, the cost and the risk of a choice as small labels: green helps, red weighs; the same component in the scenes, on the civic page and in the Revolution.
export const fxChips = list => (list ?? []).map(item => `<span class="fx-chip" data-good="${item.good ? 'si' : 'no'}"><i>${esc(item.label)}</i> <b>${esc(item.text)}</b></span>`).join('');
const termsOf = choice => `<span class="cs-terms">${choice.effects.length ? fxChips(choice.effects) : '<span class="fx-chip is-none">Nessun effetto diretto</span>'}${choice.cost ? `<span class="fx-chip is-cost">${glyph('res:capital', 13)}<i>Costa</i> <b>${choice.cost}</b> <i>capitale politico</i></span>` : ''}${choice.risk ? `<span class="fx-chip is-risk"><i>Rischio</i> <b>${choice.risk.percent}%</b></span>${choice.risk.effects.length ? `<span class="cs-if"><i>Se va male:</i> ${fxChips(choice.risk.effects)}</span>` : ''}` : ''}${choice.need ? `<span class="fx-chip is-need"><i>Serve ${esc(choice.need.word)}</i> <b>${choice.need.min}</b></span>` : ''}</span>`;

// The scenes on a page: who you meet and where (a small still of the real stage), what may come out of it, the price, and — when it is closed — why and how it opens again.
export function renderCountrySceneLauncher(list, { kicker = 'SCENE', title = 'Vivi la scena', cast = null, groups = null } = {}) {
  if (!list?.length) return '';
  const card = item => {
    const people = cast?.(item.id), still = people ? sceneStage({ ...item, beat: 0, still: true, cast: people }) : '';
    const pick = item.id === 'incontro-gruppo' && groups?.length && item.available && !item.resume ? `<label class="cs-pick"><span>Chi incontri</span><select data-country-scene-group>${groups.map((group, i) => `<option value="${esc(group.id)}"${i ? '' : ' selected'}>${esc(group.label)}</option>`).join('')}</select></label>` : '';
    return `<article class="cs-launch-card is-${esc(item.family)}${item.available ? '' : ' is-closed'}">${still ? `<div class="cs-thumb" aria-hidden="true">${still}</div>` : ''}<div class="cs-launch-body"><strong>${esc(item.title)}</strong><small>${esc(item.intro)}</small>${item.results?.length ? `<p class="cs-ends"><span>Come può finire</span> ${item.results.map((text, i) => `<b data-end="${i}">${esc(text)}</b>`).join('')}</p>` : ''}${pick}${item.reason ? `<p class="cs-why"><b>${esc(item.reason)}</b> ${item.unlock ? esc(item.unlock.text) : ''}</p>${item.unlock?.nav ? `<button type="button" class="text-link" data-nav="${esc(item.unlock.nav)}">${esc(item.unlock.label)}</button>` : ''}` : ''}<button type="button" class="${item.available ? 'primary-button' : 'ghost-button'} cs-enter" data-country-scene="${esc(item.id)}"${item.available ? '' : ' disabled'}>${item.resume ? `Riprendi la scena · momento ${item.resume.beat} di ${item.resume.beats}` : `Entra nella scena · ${esc(item.priceText)}`}</button></div></article>`;
  };
  return `<section class="cs-launch" aria-labelledby="cs-launch-t"><span class="section-kicker">${esc(kicker)}</span><h2 id="cs-launch-t">${esc(title)}</h2><p class="sx-note">Tre momenti, tre scelte ciascuno. Prima di scegliere vedi effetti, costo e rischio; chi hai davanti reagisce, e alla fine la sala decide come va. Puoi mettere in pausa e riprendere dallo stesso punto.</p><div class="cs-launch-grid">${list.map(card).join('')}</div></section>`;
}

// The same page as the talk show (scene-view.js): the head with the steps, the stage, who is there, what happened and what is asked now, the choices, the way out.
const line = ({ name, text, k }) => `<article class="sb-beat is-now is-told" data-beat-item="${k}"><div><header><b class="scene-speaker">${esc(name)}</b></header>${text}</div></article>`;
const moodBar = view => view.mood ? `<div class="cs-mood" data-mood="${view.mood.value >= 60 ? 'si' : view.mood.value >= 46 ? 'calmo' : 'no'}"><span>${esc(view.mood.label)}</span><i role="img" aria-label="${esc(view.mood.label)}: ${view.mood.value} su 100"><b style="width:${view.mood.value}%"></b></i><strong>${view.mood.value}</strong>${view.mood.moved ? `<em data-good="${view.mood.moved > 0 ? 'si' : 'no'}">${view.mood.moved > 0 ? '+' : '−'}${Math.abs(view.mood.moved)}</em>` : ''}</div>` : '';
export function renderCountryScene(view) {
  if (!view) return '';
  const { player, other } = view.cast ?? {}, step = Math.min(view.beat + 1, view.beats), percent = view.done ? 100 : Math.round(step / (view.beats + 1) * 100);
  const people = player && other ? `<ul class="scene-cast" aria-label="Chi c’è nella scena">${[player, other].map(member => `<li class="${!view.done && member === other ? 'is-speaking' : ''}"><span data-no-translate aria-hidden="true">${avatarSvg(dressed(member), { size: 40, label: '', preview: true })}</span><b data-no-translate>${esc(member.name)}</b><small>${esc(member.title)}</small></li>`).join('')}</ul>` : '';
  const last = view.lines.at(-1), items = [], end = view.result;
  if (view.done) items.push(line({ k: 0, name: 'Com’è andata', text: `${end ? `<p class="cs-verdict" data-level="${esc(end.level)}"><b>${esc(end.title)}</b> <span>${esc(end.text)}</span></p>${Number.isFinite(end.yes) ? `<p class="cs-count"><b>${end.yes}</b> <span>a favore</span> <b>${end.no}</b> <span>contro</span></p>` : ''}` : ''}<ul class="scene-result cs-outcome">${view.lines.map(text => `<li>${esc(text)}</li>`).join('')}</ul>${end ? `<div class="cs-fx"><b>Effetti sulla partita</b><span class="cs-terms">${fxChips(end.effects) || '<span class="fx-chip is-none">Nessun effetto</span>'}</span>${view.spent ? `<small>${glyph('res:capital', 13)}Capitale politico speso: ${view.spent}</small>` : ''}</div>` : view.summary ? `<p class="cs-fx"><b>Effetti</b> ${esc(view.summary)}</p>` : ''}` }));
  else {
    items.push(line({ k: 0, name: last ? 'Dopo la tua scelta' : 'In sala', text: `<p class="${last ? 'cs-last' : 'cs-intro'}">${esc(last ?? view.intro)}</p>` }));
    items.push(line({ k: 1, name: 'Tocca a te', text: `<p class="cs-q">${esc(view.question)}</p>` }));
  }
  const choices = view.done ? '<button type="button" class="scene-choice primary-button" data-country-scene-close="fine"><strong>Torna al gioco</strong></button>'
    : view.choices.map(choice => `<button type="button" class="scene-choice cs-choice" data-country-scene-choice="${esc(choice.id)}"${choice.locked ? ' disabled' : ''}><strong>${esc(choice.label)}</strong>${choice.effects ? termsOf(choice) : ''}${choice.locked ? `<em class="cs-lock">${esc(choice.locked)}</em>` : ''}</button>`).join('');
  return `<div class="cs-overlay scene-shell" data-scene-of="${esc(view.title)}" data-scene-beat="${view.done ? 'fine' : view.beat}" role="dialog" aria-modal="true" aria-labelledby="cs-title"><section class="scene cs-panel" data-scene-kind="paese">
    <header class="scene-head"><div><span class="section-kicker">${view.groupLabel ? `INCONTRO · ${esc(view.groupLabel.toUpperCase())}` : 'SCENA'}</span><h2 id="cs-title">${esc(view.title)}</h2></div><div class="scene-steps" role="img" aria-label="Momento ${step} di ${view.beats}"><span style="width:${percent}%"></span></div></header>
    <div class="scene-left"><div class="scene-stage">${sceneStage(view)}${view.last?.reply ? `<p class="cs-bubble" data-mood="${view.last.moved > 2 ? 'si' : view.last.moved < -2 ? 'no' : 'calmo'}"><b data-no-translate>${esc(other?.name ?? '')}</b> <span>${esc(view.last.reply)}</span></p>` : ''}</div>${moodBar(view)}${people}</div>
    <div class="scene-right"><div class="scene-dialogue is-last"><div class="sb-lines" aria-live="polite">${items.join('')}</div></div><div class="scene-choices cs-choices" role="group" aria-label="Le tue scelte">${choices}</div></div>
    ${view.done ? '' : '<footer class="scene-foot"><button type="button" class="secondary-button cs-pause" data-country-scene-pause>Metti in pausa</button><button type="button" class="ghost-button cs-leave" data-country-scene-close="lascia">Chiudi qui</button><small>In pausa la ritrovi dov’era. Se chiudi qui, vale quello che hai scelto finora.</small></footer>'}
  </section></div>`;
}

export function renderCinematic(shot) {
  if (!shot) return '';
  const n = shot.frames.length;
  return `<div class="cine-overlay" data-scene-of="${esc(shot.id)}" data-scene-beat="0" role="dialog" aria-modal="true" aria-labelledby="cine-title" style="--frames:${n}"><div class="cine-panel"><span class="section-kicker">CERIMONIA</span><h2 id="cine-title" class="cine-title">${esc(shot.title)}</h2>${shot.cast?.length ? cineStage(shot) : `<div class="cine-emblem" aria-hidden="true"><svg viewBox="0 0 120 120" width="120" height="120"><circle cx="60" cy="60" r="54" fill="none" stroke="#c9a24a" stroke-width="3"/><circle cx="60" cy="60" r="44" fill="none" stroke="#c9a24a" stroke-width="1" opacity=".5"/><path d="M34 74 L40 46 L52 62 L60 40 L68 62 L80 46 L86 74 Z" fill="#c9a24a"/><rect x="34" y="76" width="52" height="8" fill="#c9a24a"/></svg></div>`}<ol class="cine-frames">${shot.frames.map((text, i) => `<li style="--i:${i}">${esc(text)}</li>`).join('')}</ol>${shot.decision ? `<div class="cine-decide"><p class="cs-q">${esc(shot.decision.question)}</p><div class="cine-options" role="group" aria-label="Le tue scelte">${shot.decision.options.map(option => `<button type="button" class="scene-choice cs-choice" data-cinematic-done="${esc(option.id)}"><strong>${esc(option.label)}</strong><span class="cs-terms">${fxChips(option.effects) || '<span class="fx-chip is-none">Nessun effetto</span>'}</span></button>`).join('')}</div></div>` : ''}<div class="cine-actions"><button type="button" class="ghost-button" data-cinematic-done="salta">Salta</button>${shot.decision ? '' : '<button type="button" class="primary-button cine-continue" data-cinematic-done="continua">Continua</button>'}</div></div></div>`;
}
