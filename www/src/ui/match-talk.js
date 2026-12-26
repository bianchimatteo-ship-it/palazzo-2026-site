// REACTIONS AND CHAT inside a Multiplayer career, opened from the bar of the match on EVERY page: the reactions the account owns (the server says which), the ready-made sentences, and the free text where it is allowed, that is inside
// the team or between two friends. Nothing here touches the match: no figure, no week, no advantage. Loaded at the first touch, or when somebody sends something.
import { act, match } from '../core/mp-career-client.js?v=20261226-1';
import { mpCall } from '../core/mp-client.js?v=20261226-1';
import { QUICK_MESSAGES, REACTIONS, REACTION_BY_ID } from '../data/reactions.js?v=20261226-1';
import { loadItemStyle } from './profile-items.js?v=20261226-1';
import { reactionSvg } from './prize-art.js?v=20261226-1';
import { playedSvg, resumeReactions, sameDrawing, startReaction } from './reaction-play.js?v=20261226-1';
import { freeReactions, lockedNote, sourceOf } from './reaction-source.js?v=20261226-1';
import { esc } from './sections-kit.js?v=20261226-1';
const T = { box: null, pop: null, tab: 'reazioni', mine: null, note: '', text: '', sending: false, chat: null, seen: 0, popAt: 0, known: null, chatKnown: null };
const team = () => match.room.config.teamSize > 1, rivals = () => match.room.seats.filter(item => item.team !== match.room.mine?.team), nameOf = seat => match.room.seats.find(item => item.seat === seat)?.name ?? '';
// a reaction in a list can be seen again with a touch; the one of the pop-up opens the panel instead
const say = (code, size, key, replay = true) => `${!REACTION_BY_ID[code] ? '' : replay ? `<button type="button" class="mpc-picture" data-replay aria-label="${esc(REACTION_BY_ID[code].name)}" title="Tocca per rivederla">${playedSvg(key, code, size)}</button>` : playedSvg(key, code, size)}<span>${esc(REACTION_BY_ID[code]?.name ?? QUICK_MESSAGES[code] ?? '')}</span>`;
export const canTalk = () => Boolean(match.room?.mine) && !match.watch && ['running', 'finished'].includes(match.room.status);
const markTalk = () => { T.seen = Math.max(T.seen, match.room?.talk?.at(-1)?.id ?? 0); };
// what is new since the last look moves; what was already there when the match was opened is still
function noteNew() { const list = match.room?.talk ?? [], last = list.at(-1)?.id ?? 0; if (T.known != null) for (const item of list) if (item.id > T.known) startReaction(`talk|${item.id}`); T.known = Math.max(T.known ?? 0, last); }
export const startFrom = id => { T.seen = id; T.known = id; loadItemStyle(); };   // what was sent before the page was opened is already in the list: no pop-up for it

const react = (r, own) => { const from = own ? r.name : sourceOf(r.item); return `<button type="button" class="mpc-react${own ? '' : ' is-locked'}" data-mt-${own ? 'say' : 'locked'}="${r.id}" aria-label="${esc(r.name)}${own ? '' : `, da sbloccare: ${esc(from)}`}">${reactionSvg(r.id, 44)}<small>${esc(from)}</small></button>`; };
function reactions() {
  const mine = new Set(T.mine ?? freeReactions()), list = (match.room.talk ?? []).slice(-5);
  return `${list.length ? `<ul class="mp-talk" role="log" aria-live="polite">${list.map(item => `<li class="${item.seat === match.room.mine.seat ? 'mine' : ''}${REACTION_BY_ID[item.code] ? ' is-reaction' : ''}"><b${item.seat === match.room.mine.seat ? '>Tu' : ` data-no-translate>${esc(nameOf(item.seat))}`}</b> ${say(item.code, 44, `talk|${item.id}`)}</li>`).join('')}</ul>` : '<p class="mp-note">Qui compare quello che vi mandate durante la partita.</p>'}
    <div class="mpc-tray" role="group" aria-label="Reazioni">${REACTIONS.filter(r => mine.has(r.id)).map(r => react(r, true)).join('')}</div>
    <div class="mp-chips" role="group" aria-label="Messaggi rapidi">${Object.entries(QUICK_MESSAGES).map(([id, text]) => `<button type="button" class="mp-chip-btn" data-mt-say="${id}">${esc(text)}</button>`).join('')}</div>
    ${mine.size < REACTIONS.length ? `<h3 class="mt-more">Da sbloccare</h3><div class="mpc-tray" role="group" aria-label="Reazioni da sbloccare">${REACTIONS.filter(r => !mine.has(r.id)).map(r => react(r, false)).join('')}</div>` : ''}`;
}
function chat() {
  const write = label => `<form class="mc-write" data-mt-form><input type="text" name="text" maxlength="300" autocomplete="off" placeholder="${label}" aria-label="${label}" value="${esc(T.text)}" /><button type="submit" class="primary-button"${T.sending ? ' disabled' : ''}>Invia</button></form>`;
  const lines = list => `<div class="mc-talk" data-keep-end>${list.length ? list.map(item => `<p class="${item.mine ? 'is-mine' : ''}">${item.who ? `<small data-no-translate>${esc(item.who)}</small>` : ''}${item.reaction ? say(item.reaction, 40, `chat|${item.seq}`) : `<span data-no-translate>${esc(item.text)}</span>`}</p>`).join('') : '<p class="mp-note">Nessun messaggio.</p>'}</div>`;
  if (team()) return `<p class="mp-note">La leggono solo i tuoi compagni di squadra.</p>${lines(match.room.events.filter(item => item.kind === 'messaggio').reverse().map(item => ({ mine: item.seat === match.room.mine.seat, who: nameOf(item.seat), text: item.text })))}${match.room.status === 'running' ? write('Scrivi alla squadra') : ''}`;
  if (!T.chat) return '<p class="mp-note" aria-busy="true">Apro la chat…</p>';
  if (T.chat.closed) return `<div class="mpt-closed"><strong>Il testo libero è solo tra amici</strong><p>Frasi pronte e reazioni valgono con tutti. Per scrivervi, chiedi l’amicizia: serve il suo sì.</p>${T.chat.asked ? '<p class="mp-note">Richiesta già inviata.</p>' : '<button type="button" class="secondary-button" data-mt-friend>Chiedi l’amicizia</button>'}</div>`;
  return `${lines(T.chat.messages)}${write('Scrivi un messaggio')}`;
}
const tabs = () => ['reazioni', 'chat'].map(id => `<button type="button" role="tab" class="${T.tab === id ? 'is-on' : ''}" aria-selected="${T.tab === id}" data-mt-tab="${id}">${id === 'reazioni' ? 'Reazioni' : team() ? 'Squadra' : 'Chat'}</button>`).join('');
export function paintTalk() {
  if (!match.room) return; noteNew(); pop(); if (!T.box) return; if (!canTalk()) return closeTalk();
  markTalk(); const html = `<header class="mpt-head"><div class="mpt-tabs" role="tablist" aria-label="Reazioni e chat">${tabs()}</div><button type="button" class="mpt-close" data-mt-close aria-label="Chiudi">×</button></header><div class="mpt-body mp-quick">${T.note ? `<p class="mt-note" role="status">${esc(T.note)}</p>` : ''}${T.tab === 'chat' ? chat() : reactions()}</div>`;
  const drawing = sameDrawing(html); if (T.box.__drawing === drawing) return;
  const top = T.box.querySelector('.mpt-body')?.scrollTop ?? 0, typing = T.box.contains(document.activeElement) && document.activeElement.name === 'text';
  T.box.innerHTML = html; T.box.__drawing = drawing; resumeReactions(T.box); T.box.querySelector('.mpt-body').scrollTop = top; const end = T.box.querySelector('[data-keep-end]'); if (end) end.scrollTop = end.scrollHeight;
  if (typing) { const input = T.box.querySelector('input[name=text]'); input?.focus({ preventScroll: true }); input?.setSelectionRange(input.value.length, input.value.length); }
}
// the last thing the others sent, for a few seconds under the bar: it never covers a button of the page for long and a touch opens the panel
function pop() {
  const last = (match.room.talk ?? []).at(-1); if (T.box || !last || last.id <= T.seen || last.seat === match.room.mine?.seat) { if (T.box) { T.pop?.remove(); T.pop = null; } return; }
  if (T.popAt === last.id) return; T.popAt = last.id; T.pop?.remove(); const el = T.pop = document.createElement('button'); el.type = 'button'; el.className = 'mt-pop'; el.innerHTML = `<b data-no-translate>${esc(nameOf(last.seat))}</b>${say(last.code, 52, `talk|${last.id}`, false)}`; el.onclick = () => { T.tab = 'reazioni'; openTalk(); }; document.body.append(el); setTimeout(() => el.remove(), 8000);
}
async function loadChat() {
  const name = rivals()[0]?.name; if (team() || !name) return;
  try { const answer = await mpCall('GET', `/chat/messages?with=${encodeURIComponent(name)}`, null, { fresh: true }); T.chat = { messages: answer.messages.map(item => ({ mine: item.mine, text: item.text, reaction: item.reaction, seq: item.seq })) }; { const newest = answer.messages.at(-1)?.seq ?? 0; if (T.chatKnown != null) for (const item of answer.messages) if (item.seq > T.chatKnown) startReaction(`chat|${item.seq}`); T.chatKnown = newest; } const last = answer.messages.at(-1)?.seq; if (last) mpCall('POST', '/chat/read', { with: name, seq: last }).catch(() => {}); }
  catch (error) { if ([403, 404].includes(error.status)) T.chat = { closed: true, asked: T.chat?.asked }; else T.note = error.message; }
  paintTalk();
}
export async function openTalk() {
  loadItemStyle(); if (T.box) return closeTalk(); if (!canTalk()) return;
  const box = T.box = document.createElement('aside'); box.className = 'mpt mt-box'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'Reazioni e chat'); T.note = ''; document.body.append(box); paintTalk(); box.querySelector('.mpt-tabs button.is-on')?.focus({ preventScroll: true });
  box.addEventListener('click', click); box.addEventListener('submit', submit); box.addEventListener('input', event => { if (event.target.name === 'text') T.text = event.target.value; }); box.addEventListener('keydown', event => { if (event.key === 'Escape') { event.stopPropagation(); closeTalk(); } });
  T.poll = setInterval(() => { if (T.tab === 'chat' && !document.hidden) loadChat(); }, 12000);
  act('reactions').then(answer => { T.mine = answer.reactions; paintTalk(); }).catch(() => {});
  if (T.tab === 'chat') loadChat();
}
export function closeTalk() { clearInterval(T.poll); T.box?.remove(); T.box = null; document.querySelector('.mc-bar [data-mc-go="talk"]')?.focus({ preventScroll: true }); }
async function attempt(work) { if (T.sending) return; T.sending = true; T.note = ''; try { await work(); } catch (error) { T.note = error.message; } T.sending = false; paintTalk(); }
function click(event) {
  event.stopPropagation(); const el = event.target.closest('button'); if (!el) return; const d = el.dataset;
  if ('mtClose' in d) return closeTalk();
  if (d.mtTab) { T.tab = d.mtTab; T.note = ''; paintTalk(); if (d.mtTab === 'chat') loadChat(); return; }
  if (d.mtLocked) { T.note = lockedNote(d.mtLocked); T.box.querySelector('.mpt-body').scrollTop = 0; return paintTalk(); }
  if (d.mtSay) return void attempt(() => act('react', { code: d.mtSay }));
  if ('mtFriend' in d) attempt(async () => { await mpCall('POST', '/friends/request', { username: rivals()[0].name }); T.chat = { closed: true, asked: true }; });
}
function submit(event) {
  event.preventDefault(); event.stopPropagation(); const text = T.text.trim(); if (!text) return;
  attempt(async () => { if (team()) await act('say', { text }); else { await mpCall('POST', '/chat/messages', { with: rivals()[0].name, id: crypto.randomUUID(), text }); await loadChat(); } T.text = ''; });
}
