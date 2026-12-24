// MULTIPLAYER — «Storico classifiche»: the final ranking of every season that is over, as the server closed it that day (worker-mp-archive.js). A menu picks the season; then the podium, then everybody who took part.
// Names and portraits are the ones of that day; whoever deleted the account or does not want to appear is a place without a name. Nothing here is computed again from the matches.
import { sectionHero, badge, card, empty, esc, num } from './sections-kit.js?v=20261224-13';
import { localeOf } from '../core/i18n.js?v=20261224-13';
import { romeMoment } from './season-text.js?v=20261224-13';
import { S } from './mp-state.js?v=20261224-13';
import { monogram } from './mp-shell.js?v=20261224-13';
import { portrait } from './profile-items.js?v=20261224-13';

const WHO = { eliminato: 'Account eliminato', riservato: 'Giocatore riservato' };
const OUTSIDE = { 'poche-partite': 'Fuori classifica: poche partite', affidabilita: 'Fuori classifica: troppe partite lasciate' };
const nameOf = r => (r.username ? `<span data-no-translate>${esc(r.username)}</span>` : WHO[r.who] ?? 'Giocatore');
const face = (r, size) => (r.look ? portrait(r.look.avatar, r.look.frame, { size: Math.round(size * 1.18), preview: true }) : r.username ? monogram(r.username, size) : `<span class="mp-mono is-nobody" style="--s:${size}px" aria-hidden="true">–</span>`);
const day = at => new Date(at).toLocaleDateString(localeOf(), { timeZone: 'Europe/Rome', day: 'numeric', month: 'long', year: 'numeric' });
const people = n => `${num(n, 0)} ${n === 1 ? 'partecipante' : 'partecipanti'}`;

const podium = rows => `<ol class="mp-stage" aria-label="Podio">${rows.map(r => `<li class="p${r.position}${r.you ? ' you' : ''}">${face(r, r.position === 1 ? 84 : 64)}<strong>${nameOf(r)}</strong><em>${num(r.score, 0)} punti</em><span class="mp-stage-step"><b>${r.position}</b><small>${r.won} vinte, ${r.lost} perse</small></span></li>`).join('')}</ol>`;
const line = r => `<tr class="${r.you ? 'you' : ''}${r.outside ? ' is-out' : ''}"><td><b>${r.position}</b></td><td><span class="mp-person">${face(r, 36)}<span><strong>${nameOf(r)}${r.you ? ' (tu)' : ''}</strong><small>${r.outside ? OUTSIDE[r.outside] : `${r.won} vinte, ${r.lost} perse`}</small></span></span></td><td>${num(r.score, 0)}</td></tr>`;

export function historyPage(tabs) {
  const h = S.history, board = h?.board;
  const hero = (lead, extra = {}) => sectionHero({ kicker: 'CLASSIFICHE', title: 'Storico classifiche', lead, icon: 'trophy', ...extra });
  if (!board) {
    const text = h?.closing ? 'La stagione appena finita si sta chiudendo: la classifica definitiva arriva qui entro un’ora circa.' : h?.current ? `La prima classifica definitiva arriva alla fine della Stagione ${h.current.season.slice(1)}, il ${romeMoment(h.current.endsAt, true)}, ora italiana. Da quel momento resta qui per sempre.` : 'Qui restano le classifiche definitive di tutte le stagioni concluse.';
    return `${hero('Ogni stagione conclusa resta qui per sempre, con il podio e la classifica completa.')}${card({ kicker: 'STAGIONI CONCLUSE', title: 'Ancora nessuna', body: `${tabs}${empty(text)}` })}`;
  }
  const select = `<label class="mp-season-pick"><span>Stagione</span><select data-mp-season>${h.seasons.map(item => `<option value="${esc(item.season)}"${item.season === board.season ? ' selected' : ''}>Stagione ${item.number}</option>`).join('')}</select></label>`;
  const you = board.you, left = board.participants - board.rows.length;
  const full = board.rows.length ? `<table class="mp-standings"><caption class="visually-hidden">Classifica completa della Stagione ${board.number}</caption><thead><tr><th scope="col">Posto</th><th scope="col">Giocatore</th><th scope="col">Punti</th></tr></thead><tbody>${board.rows.map(line).join('')}${you && !board.rows.some(r => r.you) ? `<tr class="mp-standings-gap" aria-hidden="true"><td colspan="3"></td></tr>${line(you)}` : ''}</tbody></table>${left > 0 ? `<div class="mp-actions"><button type="button" class="secondary-button" data-mp-season-more>Mostra altri ${Math.min(50, left)}</button></div>` : ''}` : empty('In questa stagione nessuno ha concluso partite competitive.');
  return `${hero(`La Stagione ${board.number} è andata dal ${day(board.startsAt)} al ${day(board.endsAt)}.`, { kpis: [{ label: 'Partecipanti', value: num(board.participants, 0), note: `${num(board.ranked, 0)} in classifica` }, { label: 'Il tuo posto', value: you ? String(you.position) : '—', note: you ? `${num(you.score, 0)} punti` : 'non hai partecipato' }] })}
  ${card({ kicker: 'STAGIONI CONCLUSE', title: `Stagione ${board.number}`, aside: badge('Definitiva', 'good'), body: `${tabs}${select}${h.closing ? `<p class="mp-note">La Stagione ${h.closing.slice(1)} si sta chiudendo: arriva qui entro un’ora circa.</p>` : ''}${board.podium.length ? podium(board.podium) : ''}` })}
  ${card({ kicker: 'CLASSIFICA COMPLETA', title: people(board.participants), body: `${full}${board.hidden ? `<p class="mp-note">${board.hidden === 1 ? 'Un giocatore ha' : `${board.hidden} giocatori hanno`} scelto di non comparire nelle classifiche.</p>` : ''}<p class="mp-note">Nomi, ritratti e punti sono quelli del giorno in cui la stagione si è chiusa. Non cambiano più.</p>` })}`;
}
