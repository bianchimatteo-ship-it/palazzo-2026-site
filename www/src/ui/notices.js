// The short notices of the game: one on screen at a time, the important ones first, every one kept in a list the player can read again (Informazione › Avvisi).
// The game keeps writing `state.ui.toast` (one text): this module decides what of it is shown, for how long, and what it was about. Nothing here enters the save of the career.
const HISTORY_KEY = 'politicando.notices.v1', KEEP = 40;
const QUEUE = 5;   // how many wait their turn: beyond that the oldest ordinary one is only in the list
const SHOWN_FOR = { short: 1600, normal: 3000, long: 5500 };
// Where a notice leads: the page its words are about, else the page it happened on.
const TOPICS = [['risultati', /risultat[oi] (?:di|dell)/i], ['sondaggi', /sondagg/i], ['leggi', /legge|emendament|votazione|decreto/i], ['elezioni', /candidat|campagna|elezion|\blist[ae]\b|promess|programma|coalizion|alleanz/i], ['governo', /governo|ministr/i], ['finanze', /€|fondi|tesoreria|prestito|incass/i], ['partito', /partito|corrente|congresso|iscritt/i], ['territori', /comune|provincia|regione|giunta|consiglio/i], ['impostazioni', /salvat|archivio completo|copia/i]];
export const noticePage = (text, page = 'panoramica') => TOPICS.find(([, words]) => words.test(text))?.[0] ?? page;

export function createNotices({ now = () => Date.now(), storage = globalThis.localStorage } = {}) {
  const read = () => { try { const value = JSON.parse(storage?.getItem(HISTORY_KEY) ?? '{}'); return value && typeof value === 'object' && !Array.isArray(value) ? value : {}; } catch { return {}; } };
  const write = all => { try { storage?.setItem(HISTORY_KEY, JSON.stringify(all)); } catch { /* the list is a convenience */ } };
  const flagged = new Set();
  let shown = null, waiting = [], taken = null;
  const keep = (notice, career) => {
    const all = read(), list = Array.isArray(all[career]) ? all[career] : [], same = list.find(item => item.id === notice.id);
    const next = [{ ...notice, times: (same?.times ?? 0) + 1, read: false }, ...list.filter(item => item !== same)].slice(0, KEEP);
    // (the lists of the last few careers only)
    write(Object.fromEntries([[career, next], ...Object.entries(all).filter(([key]) => key !== career).slice(0, 4)]));
  };
  return {
    // The text that follows says that something did not work, or that the game stopped: it is never covered by an ordinary notice.
    important(text) { if (text) { flagged.add(String(text)); if (flagged.size > 30) flagged.delete(flagged.values().next().value); } return text; },
    // Called at every redraw with what the game says now. The same text is taken once: a redraw, a change of page or a reload never starts it again.
    take(text, { week = 0, date = null, page = 'panoramica', career = 'nessuna', length = 'normal' } = {}) {
      if (!text) { taken = null; return this.current(); }
      if (text !== taken) {
        taken = text;
        const critical = flagged.has(String(text)), notice = { id: `${week}|${text}`, text: String(text), week, date, page: noticePage(String(text), page), critical };
        const time = SHOWN_FOR[length] ?? SHOWN_FOR.normal;
        keep(notice, career);
        const lasts = critical ? Math.max(6000, time * 2) : time;
        // An important notice takes the place of an ordinary one; whatever arrives while an important one is on screen waits in line, the important ones first, each once.
        if (shown?.critical && shown.until > now()) {
          if (shown.id !== notice.id && !waiting.some(item => item.id === notice.id)) {
            const last = waiting.findLastIndex(item => item.critical) + 1; waiting.splice(critical ? last : waiting.length, 0, { ...notice, lasts });
            if (waiting.length > QUEUE) waiting.splice(Math.max(0, waiting.findIndex(item => !item.critical)), 1);
          }
        } else shown = { ...notice, until: now() + lasts };
      }
      return this.current();
    },
    current() {
      if (shown && shown.until <= now()) { const next = waiting.shift(); shown = next ? { ...next, until: now() + next.lasts } : null; }
      return shown;
    },
    // How long until something changes on screen (null: nothing is shown).
    left() { return shown ? Math.max(0, shown.until - now()) : null; },
    close() { if (shown) shown.until = 0; return this.current(); },
    // What the game says must be forgotten when nothing of it is on screen or waiting any more.
    get idle() { return !shown && !waiting.length; },
    history(career = 'nessuna') { const list = read()[career]; return Array.isArray(list) ? list : []; },
    unread(career = 'nessuna') { return this.history(career).filter(item => !item.read && item.critical).length; },
    markRead(career = 'nessuna') { const all = read(); if (!Array.isArray(all[career])) return; all[career] = all[career].map(item => ({ ...item, read: true })); write(all); },
    clear(career = 'nessuna') { const all = read(); delete all[career]; write(all); }
  };
}
