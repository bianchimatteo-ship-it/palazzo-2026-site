// MULTIPLAYER outside its page — the one line that the opening screen and the Home of the career say about it: the opponent found while the game was closed, the search that ended without anybody, the search still
// going on, the weeks waiting for a decision. It is what a player without notifications reads at his next visit. It asks the server the light counters (`/api/mp/hub`) once in a while, only when somebody is signed
// in; the mode itself (rules, lists, wizard) is loaded only when it is opened.
import { glyph } from './visuals.js?v=20261224-11';
import { esc } from './sections-kit.js?v=20261224-11';

const EVERY = 5 * 60 * 1000, PUT_ASIDE = 'politicando.mp-news.v1', ASIDE_FOR = 24 * 60 * 60 * 1000;
const many = (n, one, more) => `${n} ${n === 1 ? one : more}`;
// The most urgent thing first; null when there is nothing to say.
export function newsOf(c) {
  if (!c) return null;
  if (c.searchFound) return { id: 'found', tone: 'good', title: 'Avversario trovato', text: 'La partita che cercavi è pronta: leggi le regole e conferma.', action: 'Apri la partita', route: 'multiplayer:search' };
  if (c.turnsToPlay) return { id: `turns-${c.turnsToPlay}`, tone: 'warn', title: many(c.turnsToPlay, 'settimana da giocare', 'settimane da giocare'), text: 'Una partita del Multiplayer aspetta le tue decisioni, e il tempo scorre.', action: 'Vai alla partita', route: 'multiplayer' };
  if (c.challenges) return { id: `challenges-${c.challenges}`, tone: 'warn', title: many(c.challenges, 'sfida ricevuta', 'sfide ricevute'), text: 'Leggi le regole e decidi se accettare: vale 48 ore.', action: 'Leggi', route: 'multiplayer' };
  if (c.searchClosed) return { id: 'closed', tone: 'neutral', title: 'La ricerca si è chiusa', text: 'Non è arrivato nessuno con le tue stesse regole. Puoi riprovare con un tocco: le impostazioni sono ancora lì.', action: 'Riprova', route: 'multiplayer:search' };
  if (c.mySearch) return { id: 'searching', tone: 'quiet', title: 'Cerchiamo un avversario', text: 'La ricerca continua anche a gioco chiuso.', action: 'Vedi la ricerca', route: 'multiplayer:search' };
  return null;
}
// `call(path)` reads the server, `signedIn()` says whether there is somebody to ask for, `changed()` draws the page again when the line is different from the one on screen.
export function createMpNews({ call, signedIn, changed, now = () => Date.now(), storage = globalThis.localStorage }) {
  let at = 0, who = '', news = null, busy = false; 
  // What the player put aside stays aside at the next visit too, for a day or until it is about something else; only the kind of line is kept, never a name or a match.
  const aside = () => { try { const kept = JSON.parse(storage?.getItem(PUT_ASIDE) ?? 'null'); return kept && now() - kept.at < ASIDE_FOR ? kept.id : null; } catch { return null; } };
  const keep = id => { try { if (id) storage?.setItem(PUT_ASIDE, JSON.stringify({ id, at: now() })); else storage?.removeItem(PUT_ASIDE); } catch { /* it comes back at the next visit */ } };
  let hidden = aside(); const visible = () => news && hidden !== news.id ? news : null;
  return {
    get current() { return visible(); },
    async refresh({ force = false } = {}) {
      const user = signedIn() || '';
      if (user !== who) { if (who) { hidden = null; keep(null); } who = user; at = 0; news = null; }
      if (!user || busy || (!force && now() - at < EVERY)) return;
      busy = true; at = now();
      try { const answer = await call('/hub'), before = visible()?.id; news = signedIn() === user ? newsOf(answer?.counters) : null; if (hidden && signedIn() === user && news?.id !== hidden) { hidden = null; keep(null); } if (visible()?.id !== before) changed(); } catch { /* the line is a convenience: without the service there is none */ } finally { busy = false; }
    },
    dismiss() { if (news) { hidden = news.id; keep(hidden); } },
    forget() { at = 0; },
    // on the Home of the career: one row, with the way in and the way to put it aside
    strip() { const n = visible(); return n && n.id !== 'searching' ? `<section class="mp-news tone-${n.tone}" role="status" data-mp-news="${esc(n.id)}">${glyph('users', 20)}<div><small>MULTIPLAYER</small><strong>${esc(n.title)}</strong><span>${esc(n.text)}</span></div><button type="button" class="secondary-button" data-mp-news-open="${esc(n.route)}">${esc(n.action)}</button><button type="button" class="icon-button" data-mp-news-close aria-label="Metti da parte l’avviso">×</button></section>` : ''; }
  };
}
