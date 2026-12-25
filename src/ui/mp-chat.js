// MULTIPLAYER — the chat between two friends, in the page of the friends and inside a match against a friend: the list of the conversations, the messages, the reactions, the line where one writes. The server decides who may read and write
// (worker-mp-chat.js); here a message is on screen at the touch, marked as leaving, and says if it did not arrive. What was written is kept until it is sent; nothing of a chat is stored in this browser.
import { esc, badge, empty } from './sections-kit.js?v=20261225-9';
import { glyph } from './visuals.js?v=20261225-9';
import { localeOf } from '../core/i18n.js?v=20261225-9';
import { mpCall } from '../core/mp-client.js?v=20261225-9';
import { REACTIONS } from '../data/reactions.js?v=20261225-9';
import { lockedNote, sourceOf } from './reaction-source.js?v=20261225-9';
import { reactionSvg } from './prize-art.js?v=20261225-9';
import { isPlaying, playedSvg, renameReaction, startReaction } from './reaction-play.js?v=20261225-9';
import { S } from './mp-state.js?v=20261225-9';
import { playerFace, playerNote } from './mp-shell.js?v=20261225-9';

const LIMIT = 300, WARN = 240;
const fresh = () => ({ with: null, messages: [], more: false, state: 'idle', error: '', muted: false, text: '', tray: false, stick: true, at: 0, atRead: 0 });
let redraw = () => {};
export const wireChat = draw => { redraw = draw; };
export const chatNow = () => (S.chat ??= fresh());
const unlocked = () => new Set(S.reactions ?? REACTIONS.filter(r => !r.item && !r.pack).map(r => r.id));
const levelOf = sourceOf;

// ---------- the reactions, the same tray in the chat and in a match ----------
export function reactionTray(attribute) {
  const mine = unlocked();
  return `<div class="mpc-tray" role="group" aria-label="Reazioni">${[...REACTIONS].sort((a, b) => mine.has(b.id) - mine.has(a.id)).map(r => mine.has(r.id)
    ? `<button type="button" class="mpc-react" ${attribute}="${r.id}" aria-label="${esc(r.name)}" title="${esc(r.name)}">${reactionSvg(r.id, 44)}<small>${esc(r.name)}</small></button>`
    : `<button type="button" class="mpc-react is-locked" data-mp-react-locked="${r.id}" aria-label="${esc(r.name)}, da sbloccare: ${esc(levelOf(r.item))}">${reactionSvg(r.id, 44)}<small>${esc(levelOf(r.item))}</small></button>`).join('')}</div>`;
}
export { lockedNote };

// ---------- the server ----------
export async function loadConversations() { const r = await mpCall('GET', '/chat'); S.chats = r.conversations; S.reactions = r.reactions; return r; }
const query = (name, extra = '') => `/chat/messages?with=${encodeURIComponent(name)}${extra}`;
const lastSeq = c => c.messages.findLast(m => m.seq)?.seq ?? 0;
export async function openThread(name) {
  const c = S.chat = { ...fresh(), with: name, state: 'loading' }; redraw();
  const waiting = S.chats?.find(x => x.with === name)?.unread ?? 0;
  try { const r = await mpCall('GET', query(name)); if (S.chat !== c) return; const last = r.messages.at(-1); if (waiting && last && !last.mine) startReaction(`chat|${last.seq}`);   // what arrived while the page was closed plays when it is seen for the first time
    Object.assign(c, { messages: r.messages, more: r.more, muted: r.muted, state: 'ready', at: Date.now() }); S.reactions = r.reactions ?? S.reactions; markRead(c); }
  catch (error) { if (S.chat !== c) return; Object.assign(c, { state: error.code === 'not-friends' ? 'closed' : 'error', error: error.message }); }
  redraw();
}
function markRead(c) {
  const seq = lastSeq(c); if (!seq || document.hidden || c.atRead >= seq) return; c.atRead = seq;
  const row = S.chats?.find(x => x.with === c.with); if (row?.unread) { row.unread = 0; if (S.hub?.chatUnread) S.hub.chatUnread--; }
  mpCall('POST', '/chat/read', { with: c.with, seq }, { key: null }).catch(() => { c.atRead = 0; });
}
// what arrived in the meantime (every few seconds, only while the conversation is on screen); true when something changed
export async function pollThread() {
  const c = S.chat; if (!c?.with || c.state !== 'ready' || document.hidden || Date.now() - c.at < 3500) return false;
  c.at = Date.now();
  try { const r = await mpCall('GET', query(c.with, `&after=${lastSeq(c)}`)); if (S.chat !== c || !r.messages.length) return false; const had = new Set(c.messages.map(m => m.seq)), arrived = r.messages.filter(m => !had.has(m.seq)); for (const m of arrived) { startReaction(`chat|${m.seq}`); startReaction(`new|${m.seq}`); } c.messages.push(...arrived); c.messages.sort((a, b) => (a.seq ?? 1e15) - (b.seq ?? 1e15)); c.fresh = r.messages.at(-1).seq; markRead(c); return true; }
  catch (error) { if (S.chat === c && error.code === 'not-friends') { c.state = 'closed'; return true; } return false; }
}
export async function loadOlder() {
  const c = S.chat, first = c?.messages.find(m => m.seq); if (!first || c.older) return; c.older = true; redraw();
  try { const r = await mpCall('GET', query(c.with, `&before=${first.seq}`)); if (S.chat === c) { c.messages.unshift(...r.messages); c.more = r.more; c.keepFrom = true; } } catch (error) { c.error = error.message; }
  c.older = false; redraw();
}
const newId = () => [...crypto.getRandomValues(new Uint8Array(12))].map(b => b.toString(16).padStart(2, '0')).join('');
async function deliver(c, message) {
  message.failed = ''; if (message.reaction) startReaction(`chat|${message.id}`); redraw();
  try { const r = await mpCall('POST', '/chat/messages', { with: c.with, id: message.id, ...(message.reaction ? { reaction: message.reaction } : { text: message.text }) }, { key: null }); c.messages = c.messages.filter(m => m !== message && m.seq !== r.message.seq); c.messages.push(r.message); c.fresh = r.message.seq; startReaction(`new|${r.message.seq}`); if (message.reaction) renameReaction(`chat|${message.id}`, `chat|${r.message.seq}`); const row = S.chats?.find(x => x.with === c.with); if (row) row.last = r.message; else S.chats = [{ with: c.with, muted: false, unread: 0, last: r.message }, ...(S.chats ?? [])]; }
  catch (error) { message.failed = error.message; message.refused = error.status === 422 || error.status === 403; if (error.code === 'not-friends') c.state = 'closed'; }
  redraw();
}
export function sendText(value) {
  const c = S.chat, text = String(value ?? '').replace(/\s+/g, ' ').trim(); if (!c?.with || c.state !== 'ready' || !text || [...text].length > LIMIT) return false;
  const message = { id: newId(), mine: true, kind: 'text', text, at: new Date().toISOString() }; c.messages.push(message); c.text = ''; c.stick = true; c.tray = false; deliver(c, message); return true;
}
export function sendReaction(id) { const c = S.chat; if (!c?.with || c.state !== 'ready') return; const message = { id: newId(), mine: true, kind: 'reaction', reaction: id, text: REACTIONS.find(r => r.id === id)?.name ?? '', at: new Date().toISOString() }; c.messages.push(message); c.stick = true; c.tray = false; deliver(c, message); }
export function retry(id) { const c = S.chat, message = c?.messages.find(m => m.id === id); if (message) deliver(c, message); }
// a refused text goes back where it was written, to be changed
export function takeBack(id) { const c = S.chat, message = c?.messages.find(m => m.id === id); if (!message) return; c.messages = c.messages.filter(m => m !== message); if (message.kind === 'text') c.text = message.text; redraw(); }
export async function setMuted(name, muted) { await mpCall('POST', '/chat/mute', { with: name, muted }); if (S.chat?.with === name) S.chat.muted = muted; const row = S.chats?.find(x => x.with === name); if (row) row.muted = muted; }
export async function clearThread(name) { await mpCall('POST', '/chat/clear', { with: name }); if (S.chat?.with === name) Object.assign(S.chat, { messages: [], more: false }); S.chats = (S.chats ?? []).filter(x => x.with !== name); }

// ---------- drawing ----------
const hour = iso => new Date(iso).toLocaleTimeString(localeOf(), { hour: '2-digit', minute: '2-digit' });
const dayOf = iso => new Date(iso).toDateString();
const dayName = iso => { const d = new Date(iso), today = new Date(), yesterday = new Date(Date.now() - 864e5); return d.toDateString() === today.toDateString() ? 'Oggi' : d.toDateString() === yesterday.toDateString() ? 'Ieri' : d.toLocaleDateString(localeOf(), { weekday: 'long', day: 'numeric', month: 'long' }); };
export const unreadBadge = n => (n ? `<i class="mp-count" aria-label="${n} ${n === 1 ? 'messaggio nuovo' : 'messaggi nuovi'}">${n > 9 ? '9+' : n}</i>` : '');
export const conversationOf = name => S.chats?.find(x => x.with === name) ?? null;
export const preview = last => (last ? `${last.mine ? 'Tu: ' : ''}${last.kind === 'reaction' ? `reazione «${last.text}»` : last.text}` : '');

function bubble(m, c) {
  const time = m.failed ? '' : `<time datetime="${esc(m.at)}">${m.seq ? esc(hour(m.at)) : 'Invio…'}</time>`;
  const body = m.kind === 'reaction' ? `<button type="button" class="mpc-picture" data-replay aria-label="${esc(m.text)}" title="Tocca per rivederla">${playedSvg(`chat|${m.seq ?? m.id}`, m.reaction, 72)}</button>` : `<p data-no-translate>${esc(m.text)}</p>`;
  const failed = m.failed ? `<span class="mpc-failed" role="alert">${esc(m.failed)} ${m.refused ? `<button type="button" data-mpc-back="${m.id}">${m.kind === 'text' ? 'Modifica' : 'Togli'}</button>` : `<button type="button" data-mpc-retry="${m.id}">Riprova</button><button type="button" data-mpc-back="${m.id}">Annulla</button>`}</span>` : '';
  const report = m.mine || !m.seq ? '' : `<button type="button" class="mpc-flag" data-mp-report="${esc(c.with)}" data-mp-report-message="${m.seq}" aria-label="Segnala questo messaggio" title="Segnala questo messaggio">${glyph('alert', 15)}</button>`;
  return `<li class="mpc-msg${m.mine ? ' is-mine' : ''}${m.kind === 'reaction' ? ' is-reaction' : ''}${m.seq ? '' : ' is-leaving'}${m.failed ? ' is-failed' : ''}${m.seq && isPlaying(`new|${m.seq}`, 600) ? ' is-new' : ''}"><div class="mpc-bubble">${body}${time}</div>${report}${failed}</li>`;
}
// `inline`: inside a match, without the head
export function thread({ inline = false } = {}) {
  const c = chatNow(), name = esc(c.with);
  if (c.state === 'closed') return `<div class="mpc-thread">${empty('Questa chat è chiusa: si scrive solo tra amici. I messaggi si cancellano da soli dopo 30 giorni.', '<button type="button" class="secondary-button" data-mp-view="friends">Torna agli amici</button>')}</div>`;
  if (c.state === 'error') return `<div class="mpc-thread">${empty(c.error || 'Non riesco ad aprire la chat.', `<button type="button" class="secondary-button" data-mp-chat="${name}">Riprova</button>`)}</div>`;
  let day = '';
  const list = c.messages.map(m => { const d = dayOf(m.at), head = d !== day ? `<li class="mpc-day"><span>${esc(dayName(m.at))}</span></li>` : ''; day = d; return head + bubble(m, c); }).join('');
  const body = c.state === 'loading' ? '<div class="mpc-log is-loading" aria-busy="true"><div class="mp-sk-row"></div><div class="mp-sk-row"></div><span class="visually-hidden">Apro la chat…</span></div>'
    : `<div class="mpc-log" data-keep-scroll data-mpc-log tabindex="0" aria-label="Messaggi con ${name}">${c.more ? `<button type="button" class="ghost-button mpc-older" data-mpc-older${c.older ? ' disabled aria-busy="true"' : ''}>${c.older ? 'Carico…' : 'Messaggi precedenti'}</button>` : ''}<ol role="log" aria-live="polite">${list}</ol>${c.messages.length ? '' : `<div class="mpc-first"><strong>Comincia tu</strong><p>Solo testo, fino a ${LIMIT} caratteri: niente link, immagini o numeri di telefono. Vi leggete solo voi due; i messaggi si cancellano dopo 180 giorni.</p></div>`}</div>`;
  const left = LIMIT - [...c.text].length;
  const form = `${c.tray ? reactionTray('data-mpc-react') : ''}<form class="mpc-form" data-mp-chat-form><button type="button" class="mpc-smile${c.tray ? ' active' : ''}" data-mpc-tray aria-expanded="${c.tray}" aria-label="Reazioni" title="Reazioni">${reactionSvg('applauso', 30)}</button><textarea name="text" rows="1" maxlength="${LIMIT}" autocomplete="off" enterkeyhint="send" placeholder="Scrivi a ${name}" aria-label="Messaggio per ${name}"${c.state === 'ready' ? '' : ' disabled'}>${esc(c.text)}</textarea><button type="submit" class="primary-button mpc-send"${c.state === 'ready' ? '' : ' disabled'}>Invia</button><small class="mpc-left" data-mpc-left${left > LIMIT - WARN ? ' hidden' : ''}>${left}</small></form>`;
  return `<div class="mpc-thread${inline ? ' is-inline' : ''}">${body}${form}</div>`;
}
const PRESENCE = { online: ['Online', 'good'], 'in-game': ['In partita', 'warn'], unavailable: ['Non disponibile', 'warn'], offline: ['Offline', 'neutral'] };
export function chatPage() {
  const c = chatNow(), friends = S.friends?.friends ?? [], presence = S.friends?.presence ?? {}, name = esc(c.with ?? '');
  const known = new Map((S.chats ?? []).map(x => [x.with, x])), people = [...friends].sort((a, b) => (known.get(b.username)?.last?.seq ?? 0) - (known.get(a.username)?.last?.seq ?? 0));
  const row = f => { const x = known.get(f.username), on = f.username === c.with; return `<li><button type="button" class="mpc-row${on ? ' active' : ''}" data-mp-chat="${esc(f.username)}"${on ? ' aria-current="true"' : ''}>${playerFace(f.username, 40, { still: true })}<span><strong>${esc(f.username)}</strong><small${x?.last ? ' data-no-translate' : ''}>${x?.last ? esc(preview(x.last)) : 'Nessun messaggio'}</small></span>${x?.muted ? `<em>Silenziata</em>` : unreadBadge(x?.unread)}</button></li>`; };
  const [label, tone] = PRESENCE[presence[c.with]?.state] ?? PRESENCE.offline;
  const menu = `<details class="mp-menu" data-mp-fold="chat-menu"${S.expanded['chat-menu'] ? ' open' : ''}><summary aria-label="Altre azioni"><span aria-hidden="true">⋯</span></summary><div class="mp-menu-body"><button type="button" data-mpc-mute="${name}" data-value="${c.muted ? '0' : '1'}">${c.muted ? 'Riattiva gli avvisi' : 'Silenzia'}</button><button type="button" data-mpc-clear="${name}">Svuota la chat</button><button type="button" data-mp-report="${name}">Segnala o blocca</button></div></details>`;
  const head = c.with ? `<header class="mpc-head"><button type="button" class="icon-button mpc-back" data-mp-view="friends" aria-label="Torna agli amici">‹</button>${playerFace(c.with, 44)}<div><strong>${name}</strong>${playerNote(c.with)}<small class="mp-presence tone-${tone}"><i aria-hidden="true"></i>${label}</small></div>${c.muted ? badge('Silenziata', 'neutral') : ''}<button type="button" class="secondary-button mpc-play" data-mp-challenge="${name}">Sfida</button>${menu}</header>` : '';
  return `<section class="mpc${c.with ? ' has-thread' : ''}"><aside class="mpc-list" aria-label="Conversazioni"><h2>Chat</h2>${people.length ? `<ul>${people.map(row).join('')}</ul>` : empty('Si scrive solo tra amici: aggiungine uno per cominciare.', '<button type="button" class="secondary-button" data-mp-view="friends">Trova un amico</button>')}</aside><div class="mpc-main">${c.with ? head + thread() : people.length ? empty('Scegli un amico per leggere la conversazione.') : ''}</div></section>`;
}
// after a drawing: the last message in sight, unless the player is reading further up; the older messages open above without moving what he reads
export function settleChat(host) {
  const log = host.querySelector('[data-mpc-log]'), c = S.chat; if (!log || !c) return;
  if (c.keepFrom) { log.scrollTop = log.scrollHeight - (c.height ?? 0); c.keepFrom = false; }
  else if (c.stick) log.scrollTop = log.scrollHeight;
  c.height = log.scrollHeight - log.scrollTop;
  if (!log.__wired) { log.__wired = true; log.__tall = log.clientHeight; log.addEventListener('scroll', () => { if (log.clientHeight !== log.__tall) { log.__tall = log.clientHeight; return; } c.stick = log.__stick = log.scrollHeight - log.scrollTop - log.clientHeight < 60; c.height = log.scrollHeight - log.scrollTop; }, { passive: true });
    // the keyboard of the phone or the tray of the reactions makes the list shorter: the last message stays in sight
    globalThis.ResizeObserver && new ResizeObserver(() => { if (log.isConnected && log.__stick) log.scrollTop = log.scrollHeight; }).observe(log); }
  log.__stick = c.stick;
  const area = host.querySelector('.mpc-form textarea'); if (area) grow(area);
}
export function grow(area) { area.style.height = 'auto'; area.style.height = `${Math.min(area.scrollHeight + 2, 132)}px`; }
export function onType(area) { const c = chatNow(); c.text = area.value; grow(area); const left = LIMIT - [...area.value].length, mark = area.closest('form').querySelector('[data-mpc-left]'); if (mark) { mark.hidden = left > LIMIT - WARN; mark.textContent = String(left); } }
