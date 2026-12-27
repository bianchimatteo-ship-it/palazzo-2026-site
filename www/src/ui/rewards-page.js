// «Ricompense»: the daily reward, the time played, the rewarded videos and what was received. A video says what it gives and when: +points on the next national polls (three of them, one a week),
// counted only when really added; a video waiting (no party yet, no room on the poll) says so. Where the points come from is not told (no donors anywhere in the game).
import { rotationOf } from '../data/rewards-center.js?v=20261227-2';
import { AD_REWARD, COMMUNITY_PLATFORM, DAILY_REWARD, PLAY_REWARDS } from '../data/simulation/reward-rules.js?v=20261227-2';
import { t } from '../core/i18n.js?v=20261227-2';
import { glyph } from './visuals.js?v=20261227-2';
import { esc } from './charts.js?v=20261227-2';
import { dailySection, renderDailyPopup } from './daily-prize.js?v=20261227-2';
import { fundsOffer } from './funds-ad.js?v=20261227-2';
import { adExpiredView, adTransfersView } from '../core/world-engine.js?v=20261227-2';
// euros with the thousands point also for four digits (toLocaleString('it-IT') writes 1500): the amounts here are 500 and 1.500
const euro = value => `${String(Math.round(Number(value) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, '.')} €`;

const clockText = ms => { const total = Math.floor(Math.max(0, ms) / 1000); return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`; };
const durationText = ms => { const minutes = Math.floor(Math.max(0, ms) / 60000); const hours = Math.floor(minutes / 60); return hours ? `${hours} h ${minutes % 60} min` : `${minutes} min`; };
const whenText = at => { const date = new Date(at); return Number.isFinite(date.getTime()) ? new Intl.DateTimeFormat('it-IT', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Rome' }).format(date) : '—'; };
const DAILY_STATE = {
  counting: ['In corso', 'warn'], ready: ['Pronta da riscattare', 'good'], claimed: ['Riscossa oggi', 'good'], pending: ['In attesa di conferma', 'warn'], owed: ['In attesa di accredito', 'warn'], 'claimed-elsewhere': ['Già riscossa oggi da questo account', 'good']
};
const COMMUNITY_STATE = {
  idle: ['Da riscuotere', 'warn'], visited: ['Pronta da riscuotere', 'warn'], claiming: ['In attesa di conferma', 'warn'], pending: ['In attesa di conferma', 'warn'], owed: ['In attesa di accredito', 'warn'], claimed: ['Riscossa', 'good'], 'claimed-elsewhere': ['Già riscossa da questo account', 'good']
};
const KIND_LABEL = { deposito: 'Deposito premi', 'video-fondi': 'Video premiato · fondi personali', 'video-tesoreria': 'Video premiato · tesoreria del partito', 'video-preparazione': 'Video premiato · preparazione elettorale', 'acquisto-fondi': 'Acquisto · fondi personali', giornaliera: 'Ricompensa giornaliera', capitale: 'Tempo di gioco · 30 minuti', preparazione: 'Tempo di gioco · 60 minuti', video: 'Video premiato', community: 'Community Instagram' };
const KIND_TONE = { deposito: 'gold', 'video-fondi': 'violet', 'video-tesoreria': 'violet', 'video-preparazione': 'violet', giornaliera: 'gold', capitale: 'blue', preparazione: 'blue', video: 'violet', community: 'rose' };
const isFunds = entry => entry.resource === 'Fondi personali' || entry.resource === 'Tesoreria del partito';
const points = value => String(Number(value)).replace('.', ',');
const amountText = entry => entry.kind === 'video' ? `+${points(entry.amount ?? AD_REWARD.points)} punti` : entry.amount ? `+${isFunds(entry) ? euro(entry.amount) : entry.amount}` : '0 (già al massimo)';
const bar = (fraction, key, label) => `<div class="reward-bar" role="progressbar" aria-label="${esc(label)}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(fraction * 100)}" data-reward-bar="${key}"><i style="width:${Math.max(0, Math.min(100, fraction * 100)).toFixed(1)}%"></i></div>`;

// The notice shown after a credit (the popup of the rewards): what was really received and why. Several notices wait in a queue and are shown one after the other, each dismissed by the player.
// A credit of zero (the resource was already at its limit) never announces a gain.
const NOTICE_SOURCE = { giornaliera: 'Hai giocato almeno 5 minuti oggi', tempo: 'Il tuo tempo di gioco ha completato un traguardo', community: 'Grazie per far parte della community', raddoppio: 'Hai raddoppiato il premio del giorno' };
export function noticeParts(notice) {
  const gained = Number(notice.amount) > 0, funds = isFunds(notice);
  if (notice.kind === 'deposito') return { title: 'Nuovo premio nel deposito', reason: `${NOTICE_SOURCE[notice.reward] ?? 'Hai completato un video'}: scegli tu a quale carriera assegnarlo.`, gained: true, resource: 'Deposito premi', deposit: true };
  const title = gained ? (funds ? `+${euro(notice.amount)}` : `+${notice.amount} ${notice.resource}`) : `${notice.resource} già al massimo`;
  let reason;
  if (notice.kind === 'giornaliera') reason = t('rewards.popup.daily', 'Hai giocato almeno 5 minuti oggi');
  else if (notice.kind === 'community') reason = gained ? (COMMUNITY_PLATFORM[notice.reward] ? `Grazie per far parte della community ${COMMUNITY_PLATFORM[notice.reward]}` : t('rewards.popup.community', 'Grazie per far parte della community')) : t('rewards.popup.limit', 'Il limite è 100: nessun punto aggiunto');
  else reason = gained ? t('rewards.popup.minutes', 'Hai raggiunto {minutes} minuti di gioco', { minutes: notice.minutes }) : t('rewards.popup.minutesFull', 'Hai raggiunto {minutes} minuti di gioco: nessun punto aggiunto, il limite è 100', { minutes: notice.minutes });
  return { title, reason, gained, resource: notice.resource };
}
export function renderRewardNotice(notice, total = 1) {
  if (!notice) return '';
  const { title, reason, gained, resource, deposit = false } = noticeParts(notice);
  const tone = KIND_TONE[notice.kind] ?? 'gold';
  return `<div class="reward-overlay" data-reward-overlay><aside class="reward-popup is-${tone} ${gained ? '' : 'is-flat'}" role="dialog" aria-modal="true" aria-labelledby="reward-popup-title" aria-describedby="reward-popup-reason" data-reward-notice="${esc(notice.id)}" data-reward-kind="${esc(notice.kind)}" data-reward-gained="${gained ? 'yes' : 'no'}">
    <div class="reward-popup-mark" aria-hidden="true">${glyph('trophy', 30)}</div>
    <span class="section-kicker">${gained ? t('rewards.popup.kickerReceived', 'RICOMPENSA RICEVUTA') : t('rewards.popup.kicker', 'RICOMPENSA')}</span>
    <strong class="reward-popup-amount" id="reward-popup-title" data-reward-title>${esc(title)}</strong>
    <p class="reward-popup-reason" id="reward-popup-reason" data-reward-reason>${esc(reason)}</p>
    ${isFunds(notice) ? `<small class="reward-popup-resource">${esc(resource)}</small>` : ''}
    ${total > 1 ? `<small class="reward-popup-count" data-reward-count>${esc(t('rewards.popup.count', 'Premio {n} di {total}', { n: 1, total }))}</small>` : ''}
    ${deposit ? '<button type="button" class="secondary-button" data-hub-open="premi">Apri il deposito</button>' : ''}<button type="button" class="primary-button" data-reward-notice-dismiss autofocus>${t('rewards.popup.continue', 'Continua')}</button>
  </aside></div>`;
}

// snapshot: what the rewards service gives (see rewards-service.js).
// the videos still at work: what the next poll will add, and the ones waiting with the reason
function adStatus(state) {
  const list = adTransfersView(state?.world);
  if (!list.length && !(state?.world?.adExpired ?? []).length) return '';
  const active = list.filter(item => !item.waiting), waiting = list.filter(item => item.waiting);
  const next = active.reduce((sum, item) => sum + item.amount, 0);
  const rows = [];
  if (active.length) rows.push(`<li><b>+${points(Math.round(next * 100) / 100)} punti</b> nel prossimo sondaggio nazionale · ${active.length === 1 ? '1 video attivo' : `${active.length} video attivi`}, ${active.map(item => `${item.pollsLeft} ${item.pollsLeft === 1 ? 'sondaggio rimasto' : 'sondaggi rimasti'}`).join(', ')}</li>`);
  const WAIT = { 'senza-partito': 'il bonus vale per il tuo partito: sarà applicato al primo sondaggio dopo che ne farai parte', 'forma-di-stato': 'sotto questa forma di Stato non ci sono partiti liberi nei sondaggi: sarà applicato se la forma cambierà', 'senza-spazio': 'il sondaggio non aveva margine: sarà applicato al prossimo, senza perdere nulla' };
  for (const item of waiting) rows.push(`<li><b>In attesa</b> · ${WAIT[item.waiting] ?? WAIT['senza-spazio']}${item.waiting !== 'senza-spazio' && item.weeksLeft != null ? ` (resta valido ancora ${item.weeksLeft} ${item.weeksLeft === 1 ? 'settimana' : 'settimane'})` : ''}</li>`);
  for (const item of adExpiredView(state?.world).slice(0, 3)) rows.push(`<li class="is-expired"><b>Chiuso</b> · un vantaggio è rimasto in attesa per ${AD_REWARD.maxWaitWeeks} settimane senza poter essere applicato${item.applied ? ` (applicato in ${item.applied} ${item.applied === 1 ? 'sondaggio' : 'sondaggi'} prima)` : ''}</li>`);
  return `<ul class="reward-ad-status" data-reward-ad-status>${rows.join('')}</ul>`;
}
const dailyKey = snapshot => [snapshot.daily.state, ...(snapshot.ready ?? []).map(item => item.day), ...(snapshot.doublable ?? []).map(item => item.ledgerId), snapshot.ads?.code ?? ''].join('|');
export { renderDailyPopup };
export function renderRewardsPage(state, snapshot = null, dailyMessage = '') {
  const game = state.game;
  if (!game || !snapshot) return '<p class="quiet-copy">Le ricompense si attivano con la carriera.</p>';
  const { daily, play, history, ads, community, lost } = snapshot;
  const [dailyLabel, dailyTone] = DAILY_STATE[daily.state] ?? DAILY_STATE.counting;
  const taken = daily.state === 'claimed' || daily.state === 'claimed-elsewhere';
  const dailyFraction = taken ? 1 : daily.ms / (daily.minutes * 60000);
  const card = (tone, kicker, title, body, extra = '') => `<section class="reward-card is-${tone}" ${extra}><header class="reward-card-head"><span class="section-kicker">${kicker}</span><h2>${title}</h2></header>${body}</section>`;
  const block = (spec, progress, key, name) => `<div class="reward-row" data-reward-row="${key}"><div class="reward-row-name"><strong>${glyph(key === 'capital' ? 'res:capital' : key === 'preparation' ? 'res:prep' : 'res:funds', 16)} ${name}</strong><small>Ogni ${spec.everyMinutes} minuti di gioco: +${spec.amount} ${esc(spec.resource.toLowerCase())}</small></div>${bar(progress.fraction, key, name)}<span class="reward-meta"><b data-reward-text="${key}">${progress.minutes} di ${spec.everyMinutes} minuti</b><small>${progress.blocks} ${progress.blocks === 1 ? 'premio ottenuto' : 'premi ottenuti'}</small></span></div>`;
  const rows = history.length ? `<div class="reward-history" role="table" aria-label="Storico delle ricompense"><div class="reward-history-head" role="row"><span role="columnheader">Data e ora</span><span role="columnheader">Ricompensa</span><span role="columnheader">Ricevuto</span><span role="columnheader">Risorsa</span></div>${history.map(entry => `<div class="reward-history-row is-${KIND_TONE[entry.kind] ?? 'gold'} ${entry.amount ? '' : 'is-zero'}" role="row"><time role="cell" datetime="${esc(entry.at)}">${esc(whenText(entry.at))}</time><span role="cell" class="reward-history-kind">${esc((entry.kind === 'community' && COMMUNITY_PLATFORM[entry.reward] ? `Community ${COMMUNITY_PLATFORM[entry.reward]}` : KIND_LABEL[entry.kind] ?? 'Ricompensa'))}</span><b role="cell">${esc(amountText(entry))}</b><span role="cell">${esc(entry.resource ?? '')}</span></div>`).join('')}</div>` : '<p class="quiet-copy">Nessuna ricompensa ancora: gioca qualche minuto per ottenere la prima.</p>';
  // one card for each community profile: the reward is a self-declaration after the profile was opened from the game; a profile whose reward is off (TikTok) shows the link and no incentive at all
  const communityCard = (id, data) => {
    const [label, tone] = COMMUNITY_STATE[data.state] ?? COMMUNITY_STATE.idle;
    const done = data.state === 'claimed' || data.state === 'claimed-elsewhere';
    const busy = ['claiming', 'pending', 'owed'].includes(data.state);
    const name = data.platform ?? COMMUNITY_PLATFORM[id] ?? id;
    const attrs = `data-reward-community="${esc(id)}" data-community-state="${esc(data.state)}" data-community-enabled="${data.enabled ? 'yes' : 'no'}"`;
    if (!data.enabled && data.linkWhenOff) return card('rose', 'COMMUNITY', `Community ${name}`, `<p>Il profilo ufficiale del gioco su ${name}.</p><div class="reward-actions"><a class="secondary-button" href="${esc(data.url)}" target="_blank" rel="noopener noreferrer" data-community-profile="${esc(id)}">Apri il profilo su ${name}</a></div>`, attrs);
    return card('rose', 'COMMUNITY', `Community ${name}`, `
      <p>Segui il profilo ufficiale del gioco e ricevi una volta sola:</p><ul class="reward-perks"><li>${glyph('res:funds', 15)}<strong>+${euro(data.funds)}</strong> <span>ai fondi personali</span></li><li>${glyph('res:capital', 15)}<strong>+${data.capital}</strong> <span>capitale politico</span></li></ul>
      <div class="reward-state"><span class="badge badge-${data.enabled ? tone : 'warn'}" data-community-label>${data.enabled ? esc(label) : 'Non disponibile'}</span><small>${data.guest ? 'Senza accesso vale una volta per questo dispositivo.' : 'Una volta sola per account, su qualunque carriera e dispositivo.'}</small></div>
      ${data.enabled && !done ? `<div class="reward-actions"><a class="secondary-button" href="${esc(data.url)}" target="_blank" rel="noopener noreferrer" data-community-follow data-community-id="${esc(id)}">Segui su ${name}</a><button type="button" class="primary-button" data-community-claim data-community-id="${esc(id)}" ${data.state === 'visited' && snapshot.playing && !busy ? '' : 'disabled aria-disabled="true"'}>Ho seguito, riscuoti</button></div>
      <p class="quiet-copy" data-community-note>${data.state === 'idle' ? 'Apri il profilo, poi torna qui e riscuoti.' : busy ? 'La richiesta è in attesa: si completa da sola appena possibile.' : snapshot.playing ? `È una tua dichiarazione: non controlliamo il tuo account ${name} e non ti chiediamo credenziali.` : 'Servono una carriera aperta e la partita in primo piano.'}</p>` : ''}
      ${data.enabled ? '' : '<p class="quiet-copy" data-community-note>Questa ricompensa non è al momento disponibile.</p>'}`, attrs);
  };
  const communities = Object.entries(community ?? {}).map(([id, data]) => communityCard(id, data)).join('');
  return `<div class="rewards-page" data-rewards-page>
    <section class="reward-hero"><div class="reward-hero-mark">${glyph('trophy', 34)}</div><div class="reward-hero-copy"><span class="section-kicker">RICOMPENSE · SIMULAZIONE</span><h2>Giocare ti premia</h2><p class="section-subtitle">Un premio al giorno, uno ogni mezz’ora e uno ogni ora di gioco, e i video premiati. Il tempo conta solo quando giochi davvero: la partita aperta, la pagina in primo piano.</p></div>
      <dl class="reward-hero-stats"><div><dt>Tempo di gioco</dt><dd data-reward-text="total">${esc(durationText(play.totalMs))}</dd></div><div><dt>Premi ottenuti</dt><dd>${history.filter(entry => entry.amount > 0).length}</dd></div></dl></section>
    ${snapshot.deposit ? `<section class="reward-card is-neutral reward-deposit-link"><div class="reward-deposit-copy"><span class="section-kicker">DEPOSITO PREMI</span><h2>I premi aspettano te</h2><p>Premi del giorno, video e tempo di gioco arrivano nel deposito del tuo account. Scegli tu a quale carriera assegnarli.</p>${snapshot.pendingAds ? `<p class="quiet-copy">${snapshot.pendingAds === 1 ? 'Un video completato aspetta la conferma.' : `${snapshot.pendingAds} video completati aspettano la conferma.`}</p>` : ''}</div><div class="reward-actions"><button type="button" class="primary-button" data-hub-open="premi">Apri il deposito</button><button type="button" class="secondary-button" data-hub-open="ricompense">Ruota e ricompense</button><button type="button" class="secondary-button" data-hub-open="traguardi">Traguardi</button></div></section>` : ''}
    <div class="reward-grid">
      ${card('gold', 'OGNI GIORNO', 'Ricompensa giornaliera', `${dailySection(snapshot, { message: dailyMessage })}<div class="reward-daily" data-reward-daily="${esc(daily.state)}" data-daily-key="${esc(dailyKey(snapshot))}"><div class="reward-amount">${snapshot.deposit ? `<strong>${esc(rotationOf(daily.day ?? new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Rome' }).format(new Date())).title)}</strong><small>premio di oggi: arriva nel Deposito premi</small>` : `<strong>+${euro(DAILY_REWARD.amount)}</strong><small>ai tuoi fondi personali (non alla tesoreria del partito)</small>`}</div><div class="reward-state"><span class="badge badge-${dailyTone}" data-reward-state>${esc(dailyLabel)}</span>${bar(dailyFraction, 'daily', 'Avanzamento della ricompensa giornaliera')}<span class="reward-meta"><b data-reward-text="daily">${taken ? 'Già riscossa nella giornata' : `${clockText(daily.ms)} di ${daily.minutes}:00`}</b><small>${daily.guest ? 'Senza accesso vale per questo dispositivo.' : 'Una sola volta al giorno per account, su qualunque carriera e dispositivo.'} Il giorno cambia a mezzanotte, ora di Roma.</small></span></div></div>`)}
      ${card('blue', 'LA TUA CARRIERA', 'Tempo di gioco', `${block(PLAY_REWARDS.capital, play.capital, 'capital', 'Prossimo capitale politico')}${block(PLAY_REWARDS.preparation, play.preparation, 'preparation', 'Prossima preparazione elettorale')}<p class="quiet-copy">Il tempo si somma tra una sessione e l’altra e non si perde. Capitale e preparazione non superano mai 100: se sei già al massimo il premio si ferma lì e lo storico lo dice.</p>${lost?.ms > 0 ? `<p class="quiet-copy" data-reward-lost>${esc(durationText(lost.ms))} di gioco non è stato possibile registrare sul tuo account: il premio locale resta.</p>` : ''}`)}
      ${communities}
      ${(offer => offer ? card('gold', 'VIDEO PREMIATO · FONDI', '1.000 € di fondi personali', offer) : '')(fundsOffer('ricompense'))}
      ${ads.code === 'not-configured' ? '' : card('violet', 'VIDEO PREMIATI', 'Ricompense pubblicitarie', `<p>Guarda un video fino alla fine: il tuo partito riceve +${points(AD_REWARD.points)} punti in ciascuno dei prossimi ${AD_REWARD.polls} sondaggi nazionali (uno ogni settimana, dal prossimo). Il consenso di base del partito non cambia; i vantaggi di più video si sommano.</p>${adStatus(state)}<button type="button" class="primary-button" data-reward-video data-ads-state="${esc(ads.available ? 'ready' : ads.code ?? 'not-configured')}" ${ads.available ? '' : 'disabled aria-disabled="true"'}>Guarda il video</button>${ads.available ? '' : `<p class="quiet-copy" data-reward-video-note data-ads-state="${esc(ads.code ?? 'not-configured')}">${esc(ads.reason ?? 'Nessun video disponibile in questo momento.')}</p>`}`)}
    </div>
    <section class="reward-card is-neutral reward-history-card"><header class="reward-card-head"><span class="section-kicker">STORICO</span><h2>Che cosa hai ricevuto</h2></header>${rows}</section>
  </div>`;
}

// The live bars of an open page: only the numbers that move every second are patched (the page is not drawn again).
export function patchRewardsPage(root, snapshot) {
  const page = root?.querySelector?.('[data-rewards-page]');
  if (!page || !snapshot) return false;
  const set = (key, fraction, text) => {
    const barEl = page.querySelector(`[data-reward-bar="${key}"]`); if (barEl) { barEl.firstElementChild.style.width = `${Math.max(0, Math.min(100, fraction * 100)).toFixed(1)}%`; barEl.setAttribute('aria-valuenow', String(Math.round(fraction * 100))); }
    const textEl = page.querySelector(`[data-reward-text="${key}"]`); if (textEl && text) textEl.textContent = text;
  };
  for (const card of page.querySelectorAll('[data-reward-community]')) { const now = snapshot.community?.[card.dataset.rewardCommunity]; if (now && (card.dataset.communityState !== now.state || card.dataset.communityEnabled !== (now.enabled ? 'yes' : 'no'))) return false; }   // a card changes: the page is drawn again
  const { daily, play } = snapshot;
  const taken = daily.state === 'claimed' || daily.state === 'claimed-elsewhere';
  if (page.querySelector('[data-daily-key]')?.dataset.dailyKey !== dailyKey(snapshot)) return false;   // a prize became ready or was taken: the page is drawn again
  set('daily', taken ? 1 : daily.ms / (daily.minutes * 60000), taken ? 'Già riscossa nella giornata' : `${clockText(daily.ms)} di ${daily.minutes}:00`);
  set('capital', play.capital.fraction, `${play.capital.minutes} di ${play.capital.everyMinutes} minuti`);
  set('preparation', play.preparation.fraction, `${play.preparation.minutes} di ${play.preparation.everyMinutes} minuti`);
  const total = page.querySelector('[data-reward-text="total"]'); if (total) total.textContent = durationText(play.totalMs);
  const stateEl = page.querySelector('[data-reward-state]'); if (stateEl) stateEl.textContent = (DAILY_STATE[daily.state] ?? DAILY_STATE.counting)[0];
  return true;
}
