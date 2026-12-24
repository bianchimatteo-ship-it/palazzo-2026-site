// The dialogue of a scene, one line at a time: who speaks (portrait, name, role), what they say, the lines around it told as narration. The lines are the ones of the engine (scene-engine.js, rally-scene.js, activity-scenes.js),
// never rewritten: here they are only put in order and given to the person who says them. The choices wait for the last line, with a way to reach them at once; going back never undoes a choice. The place reached in the
// reading is a matter of the screen (it is not saved): what is saved is the scene, with its choices.
import { avatarSvg } from './avatar-svg.js?v=20261224-11';
import { defaultAvatarFor } from '../core/avatar.js?v=20261224-11';
import { isEnglish, translateText } from '../core/i18n.js?v=20261224-11';
import { esc } from './charts.js?v=20261224-11';

const QUOTED = /^\s*(.{2,80}?):\s*[«“"](.+?)[»”"]\s*$/s, clean = text => String(text ?? '').trim();
// the phrase book knows the whole line («Name: «…»»): it is translated before the name is taken off
const inTongue = text => { const value = clean(text); return value && isEnglish() ? translateText(value) : value; };
const PLACE_VOICE = { comizio: 'In piazza', voto: 'Al seggio', attivita: 'In sala', 'dibattito-tv': 'In studio', talkshow: 'In studio' };

export function beatsOf(scene, node) {
  const cast = scene.cast ?? [], byId = id => cast.find(item => item.id === id) ?? null, byName = name => cast.find(item => item.name === clean(name)) ?? null;
  const speaker = byId(node.speaker), me = cast.find(item => item.role === 'giocatore') ?? null, out = [];
  const tell = (text, extra = {}) => { const value = inTongue(text); if (value) out.push({ who: null, text: value, ...extra }); };
  const say = (who, text, extra = {}) => { const value = inTongue(text).replace(/^[«“"]\s*([^«»“”"]*)\s*[»”"]$/s, '$1');   // (the marks are put by the page, once)
    if (value) out.push({ who, text: value, spoken: true, ...extra }); };
  // «Name: «…»» is a line of that person; anything else is narration (or belongs to the person given)
  const put = (text, owner = null, extra = {}) => { const quoted = QUOTED.exec(inTongue(text)), who = quoted ? byName(quoted[1]) : null; if (who) say(who, quoted[2], extra); else if (owner) say(owner, text, extra); else tell(text, extra); };
  say(me, node.said, { yours: true });
  // what the guest says before the question is said by the guest; what happens around stays below it, as narration
  const voice = speaker && speaker.role !== 'giocatore' ? (node.voice ?? []) : [], before = (node.preface ?? []).filter(item => !voice.includes(item)).map(inTongue).filter(Boolean);
  if (voice.length) say(speaker, voice.map(item => inTongue(item).replace(/^[«“"]\s*|\s*[»”"]$/g, '')).join(' '), { around: before.join(' ') }); else if (before.length) out.push({ who: null, text: before.join(' ') });
  if (node.quote) put(node.quote, speaker);
  if (node.final) { put(node.text, null, { key: true }); for (const line of node.lines ?? []) tell(line, { list: true }); }
  // what the player reads before deciding is not a line the player says
  else { put(node.text, speaker && speaker.role !== 'giocatore' && !node.quote ? speaker : null, { key: true, turn: speaker?.role === 'giocatore' && node.choices.length > 1 }); put(node.reply, speaker?.role === 'giocatore' ? null : speaker); for (const item of node.exchange ?? []) { const who = byName(item.who); if (who) say(who, item.text); else tell(`${item.who}: ${item.text}`); } for (const line of node.lines ?? []) put(line); }
  if (node.audience) tell(node.audience, { crowd: true });
  // short pieces of narration that follow each other are one moment, not a click each; at the end of a scene the summary is one page
  return out.reduce((list, item) => { const last = list.at(-1); if (last && !last.who && !item.who && (node.final || (last.text.length + item.text.length < 260 && !item.key && !last.key))) { last.more = [...(last.more ?? []), item.text]; return list; } list.push(item); return list; }, []);
}

const reading = { key: null, at: 0, all: false };
export const readingKey = scene => `${scene.id ?? scene.kind}|${scene.nodeId}|${scene.history?.length ?? 0}`;
// the page puts the marks around what is said: a title quoted inside takes the second kind
const nested = text => text.replace(/«/g, '“').replace(/»/g, '”');
const portrait = member => `<span class="sb-face" aria-hidden="true" data-no-translate>${avatarSvg(member.avatar ?? defaultAvatarFor(member.id), { size: 56, label: '' })}</span>`;

// `after` is what belongs to the whole moment (facts, reasons, result): it comes with the last line
export function renderBeats(scene, node, { after = '', stance = '', reaction = '' } = {}) {
  const beats = beatsOf(scene, node), key = readingKey(scene); if (reading.key !== key) { reading.key = key; reading.at = 0; reading.all = false; }
  const last = beats.length - 1, at = Math.min(reading.at, last), hasChoice = node.choices.length > 1 || !['continua', 'fine'].includes(node.choices[0]?.[0]);
  const place = PLACE_VOICE[scene.kind] ?? 'In studio';
  const one = (beat, k) => { const who = beat.who, tag = who ? [who.roleLabel, who.partyLabel].filter(Boolean).join(' · ') || clean(who.tag) : '', role = beat.yours ? 'Hai detto' : who?.role === 'giocatore' ? ['Tu', tag].filter(Boolean).join(' · ') : tag;
    return `<article class="sb-beat${who ? '' : ' is-told'}${beat.yours ? ' is-yours' : ''}${k === at ? ' is-now' : ''}" data-beat-item="${k}" data-beat-actor="${esc(who?.id ?? '')}">${who ? portrait(who) : ''}<div><header><b class="scene-speaker">${esc(who ? who.name : beat.turn ? 'Tocca a te' : beat.crowd ? 'Il pubblico' : place)}</b>${role ? `<small>${esc(role)}</small>` : ''}${k === 0 ? `${reaction}` : ''}</header>${node.title && k === 0 ? `<small class="scene-title">${esc(node.title)}</small>` : ''}${k === 0 ? stance : ''}<p${beat.spoken ? ' class="is-spoken"' : ''}${beat.yours ? ' data-scene-said' : ''}>${esc(beat.spoken ? nested(beat.text) : beat.text)}</p>${beat.around ? `<p class="sb-around">${esc(beat.around)}</p>` : ''}${(beat.more ?? []).map(text => `<p>${esc(text)}</p>`).join('')}</div></article>`; };
  return `<div class="scene-dialogue${reading.all ? ' is-all' : ''}" data-beats="${beats.length}" data-beat-at="${at}" data-beat-key="${esc(key)}">
    <div class="sb-lines" aria-live="polite">${beats.map(one).join('')}</div><div class="sb-after">${after}</div>
    ${beats.length > 1 ? `<nav class="sb-nav" aria-label="Battute"><button type="button" class="sb-back" data-beat="back" aria-label="Battuta precedente">‹</button><span class="sb-count"><b data-beat-count>${at + 1}</b> di ${beats.length}</span><button type="button" class="ghost-button sb-all" data-beat="all" aria-pressed="${reading.all}">${hasChoice ? 'Vai alle scelte' : 'Leggi tutto'}</button><button type="button" class="sb-next" data-beat="next">Avanti</button></nav>` : ''}
  </div>`;
}
// The state of the reading on the page, without redrawing the scene: the line shown, the person who speaks on the stage, the choices when it is time.
export function syncBeats(root) {
  const box = root?.querySelector?.('.scene-dialogue[data-beats]'); if (!box) return;
  const total = Number(box.dataset.beats), at = Math.min(reading.at, total - 1), done = reading.all || at >= total - 1;
  box.dataset.beatAt = at; box.classList.toggle('is-all', reading.all); box.classList.toggle('is-last', done);
  for (const item of box.querySelectorAll('.sb-beat')) item.classList.toggle('is-now', Number(item.dataset.beatItem) === at);
  const count = box.querySelector('[data-beat-count]'); if (count) count.textContent = String(at + 1);
  const back = box.querySelector('[data-beat="back"]'); if (back) back.disabled = !reading.all && at === 0;
  for (const name of ['next', 'all']) { const button = box.querySelector(`[data-beat="${name}"]`); if (button) button.hidden = done; }
  box.closest('.scene')?.classList.toggle('is-reading', !done);
  const actor = box.querySelector('.sb-beat.is-now')?.dataset.beatActor;
  if (actor) for (const item of root.querySelectorAll('.scene-cast [data-cast]')) item.classList.toggle('is-speaking', item.dataset.cast === actor);
  if (actor) { const list = [...root.querySelectorAll('.st-actor')]; if (list.some(item => item.dataset.actor === actor)) for (const item of list) item.classList.toggle('is-speaking', item.dataset.actor === actor); }
}
export function moveBeat(root, action) {
  const box = root?.querySelector?.('.scene-dialogue[data-beats]'); if (!box) return false;
  const total = Number(box.dataset.beats), had = box.contains(document.activeElement);
  if (action === 'next') reading.at = Math.min(total - 1, reading.at + 1); else if (action === 'back') { if (reading.all) reading.all = false; else reading.at = Math.max(0, reading.at - 1); } else if (action === 'all') { reading.all = true; reading.at = total - 1; } else reading.at = Math.max(0, Math.min(total - 1, Number(action) || 0));
  syncBeats(root);
  // the focus follows the reading: from «Avanti» to the first choice when the lines are over
  if (had && document.activeElement?.hidden !== false && (reading.all || reading.at >= total - 1)) root.querySelector('.scene-choice:not([disabled])')?.focus?.({ preventScroll: true });
  return true;
}
