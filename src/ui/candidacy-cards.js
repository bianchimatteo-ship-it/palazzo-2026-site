// The candidatures of the Home, one card each: the vote, the role, where the candidature stands, the list, the date that matters and the next step (with the page and the tab it is done on). The face is the saved avatar of who
// stands: the player's own, or the one the game gives that person by id everywhere (Persone, dialogues, Aula); initials only when nobody is known. The same `faceOf` draws the faces of the Elezioni pages. Nothing is computed here.
import { avatarOf, characterAvatar } from '../core/avatar.js?v=20261224-11';
import { isSecretary, upcomingElections } from '../core/career-engine.js?v=20261224-11';
import { formatDate } from '../core/time.js?v=20261224-11';
import { avatarSvg, playerPortrait } from './avatar-svg.js?v=20261224-11';
import { candidacyAccess } from './campaign-mode.js?v=20261224-11';
import { arrow, esc, weeksLabel } from './sections-kit.js?v=20261224-11';
import { glyph } from './visuals.js?v=20261224-11';

export const playerOf = state => state.dataset?.politicians?.find(item => item.id === (state.career?.playerId ?? state.player?.id)) ?? null;
export const initialsOf = label => String(label ?? '').split(/[\s·]+/).filter(word => /^[A-ZÀ-Ý]/.test(word)).slice(0, 2).map(word => word[0]).join('');
// who = { player: true } (the character of the career), { role: 'rivale', id, name, gender } (an opponent: the face of the debates) or { id, name, gender } (a person of the party)
export function faceOf(state, who = {}, size = 44) {
  const player = who.player ? playerOf(state) : null;
  if (player) return playerPortrait(player, { size, label: '' });
  if (!who.player && who.role === 'rivale' && who.id) return avatarSvg(characterAvatar(who), { size, label: '' });
  if (!who.player && who.id) return avatarSvg(avatarOf({ id: who.id, gender: who.gender ?? state.dataset?.politicians?.find(item => item.id === who.id)?.gender ?? null }), { size, label: '' });
  return `<span class="cc-initials">${esc(initialsOf(who.name)) || glyph('users', 18)}</span>`;
}

const daysUntil = (from, to) => Math.round((Date.parse(`${to}T12:00:00Z`) - Date.parse(`${from}T12:00:00Z`)) / 86400000);
const weeksUntil = (from, to) => Math.max(0, Math.ceil(daysUntil(from, to) / 7));
const ROLES = Object.freeze({ sindaco: 'Sindaco', presidente: 'Presidente', consigliere: 'Consigliere', deputato: 'Deputato', senatore: 'Senatore', uninominale: 'Collegio uninominale', eurodeputato: 'Eurodeputato' });
const OPEN_ROLES = Object.freeze({ comunale: 'Sindaco o consigliere', provinciale: 'Presidente o consigliere', regionale: 'Presidente o consigliere', politiche: 'Deputato o senatore', europee: 'Eurodeputato' });
const ICONS = Object.freeze({ comunale: 'town', provinciale: 'map', regionale: 'pin', politiche: 'dome', europee: 'globe' });
const tabButton = (label, tab, primary = false) => `<button type="button" class="${primary ? 'primary-button' : 'secondary-button'}" data-nav="elezioni" data-section-tab="elezioni" data-section-tab-value="${tab}">${label} ${arrow}</button>`;

function campaignCard(state, list) {
  const campaign = state.campaign, nomination = campaign.nomination ?? {};
  const allies = (campaign.alliances ?? []).filter(item => item.status === 'active' && item.leaderCandidateId === campaign.playerCandidateId).length;
  const [status, tone] = nomination.status === 'excluded' ? ['Esclusa dalla candidatura', 'bad'] : nomination.status === 'pending' ? ['Da confermare nel partito', 'warn'] : campaign.stage === 'ballottaggio' ? ['Al ballottaggio', 'good'] : ['Candidatura confermata', 'good'];
  return { live: true, key: `campagna-${campaign.id}`, type: campaign.electionType, face: { player: true }, title: campaign.electionLabel, role: ROLES[campaign.candidacy?.role] ?? OPEN_ROLES[campaign.electionType], status, tone, list: allies ? `${list} · coalizione di ${allies + 1}` : list,
    when: ['Voto', campaign.electionDate], soon: daysUntil(state.clock.currentDate, campaign.electionDate) <= 7, action: tabButton('Vai alla campagna', nomination.status === 'pending' ? 'candidatura' : 'campagna', true) };
}
function raceCard(state, race, list) {
  const mine = race.candidacy.kind === 'player', today = state.clock.currentDate, running = race.status === 'running';
  const canPlay = mine && !running && today >= race.windowOpensAt && today <= race.windowClosesAt && state.campaign?.status !== 'active';
  return { key: race.id, type: race.level, face: mine ? { player: true } : { id: race.candidacy.personId ?? race.candidacy.cadreId, name: race.candidacy.label }, name: mine ? null : race.candidacy.label, title: race.label, role: mine ? ROLES[race.candidacy.role] ?? (race.level === 'comunale' ? 'Sindaco' : 'Presidente') : race.level === 'comunale' ? 'Sindaco' : 'Presidente',
    status: running ? 'Campagna in corso' : mine ? 'Candidatura presentata' : 'Candidato scelto', tone: running ? 'warn' : 'good', list, when: canPlay ? ['Guida la campagna entro il', race.windowClosesAt] : ['Voto', race.electionDate], soon: canPlay, action: tabButton(canPlay ? 'Guida la campagna' : 'Vedi la corsa', 'candidatura', canPlay) };
}
function voteCard(state, entry, list) {
  const game = state.game, today = state.clock.currentDate, busy = state.campaign?.status === 'active', base = { key: entry.id, type: entry.type, face: { player: true }, title: `${entry.label}${entry.early ? ' · anticipate' : ''}`, role: OPEN_ROLES[entry.type], list };
  if (entry.status === 'open') {
    const access = candidacyAccess(state, entry), left = Math.max(0, daysUntil(today, entry.windowClosesAt));
    return { ...base, live: access.ok, status: access.ok ? 'Candidature aperte' : 'Non puoi candidarti', tone: access.ok ? 'warn' : 'bad', when: ['Presentala entro il', entry.windowClosesAt], soon: left <= 7, note: access.ok ? '' : access.reason,
      action: busy ? '' : access.ok ? `<button type="button" class="primary-button" data-campaign-goto="${esc(entry.type)}" data-campaign-goto-id="${esc(entry.id)}">Candidati ${arrow}</button>` : tabButton('Vedi i requisiti', 'candidatura') };
  }
  if (entry.status === 'missed') return { ...base, status: 'Candidature chiuse', tone: 'neutral', when: ['Voto', entry.electionDate], action: tabButton('Segui il voto', 'panoramica') };
  const weeks = weeksUntil(today, entry.windowOpensAt);
  return { ...base, status: `Candidature tra ${weeksLabel(weeks)}`, tone: 'neutral', when: ['Candidature dal', entry.windowOpensAt],
    action: busy || game.status === 'ended' ? '' : `<button type="button" class="secondary-button" data-game-fastforward="${esc(entry.type)}" data-fastforward-label="${esc(entry.label)}" data-fastforward-date="${esc(entry.windowOpensAt)}" data-fastforward-weeks="${weeks}">Avanza fin lì ${arrow}</button>` };
}

// The candidatures of the career in the order they matter: the campaign being fought, the candidatures filed (the secretary's candidates too), then the next votes. No vote twice.
export function candidacyItems(state) {
  const game = state.game; if (!game) return [];
  const list = game.party?.label ?? 'Indipendente', leader = Boolean(game.party) && isSecretary(game.party), campaign = state.campaign?.status === 'active' ? state.campaign : null;
  const races = (state.races?.items ?? []).filter(race => race.candidacy && ['confirmed', 'running'].includes(race.status) && (leader || race.candidacy.kind === 'player') && !(campaign && race.campaignId === campaign.id))
    .sort((a, b) => Number(b.candidacy.kind === 'player') - Number(a.candidacy.kind === 'player') || a.electionDate.localeCompare(b.electionDate)).slice(0, 4);
  const votes = upcomingElections(game).filter(entry => entry.status !== 'running' && !(campaign && entry.campaignId === campaign.id)).sort((a, b) => Number(b.status === 'open') - Number(a.status === 'open')).slice(0, 3);
  return [campaign ? campaignCard(state, list) : null, ...races.map(race => raceCard(state, race, list)), ...votes.map(entry => voteCard(state, entry, list))].filter(Boolean);
}
export function candidacyCards(state) {
  const items = candidacyItems(state);
  if (!items.length) return '<p class="quiet-copy">Nessuna elezione in calendario.</p>';
  return `<ul class="cc-list">${items.map((item, index) => `<li class="cc-card tone-${item.tone}${index === 0 ? ' is-first' : ''}" data-candidacy="${esc(item.key)}">
    <span class="cc-face" aria-hidden="true">${faceOf(state, item.face, 56)}<i>${glyph(ICONS[item.type] ?? 'ballot', 13)}</i></span>
    <div class="cc-copy"><strong>${esc(item.title)}</strong><span class="cc-state">${esc(item.status)}</span></div>
    <dl class="cc-facts">${item.name ? `<div><dt>Candidato</dt><dd data-no-translate>${esc(item.name)}</dd></div>` : ''}<div><dt>Ruolo</dt><dd>${esc(item.role)}</dd></div><div><dt>Lista</dt><dd data-no-translate>${esc(item.list)}</dd></div><div${item.soon ? ' class="is-soon"' : ''}><dt>${esc(item.when[0])}</dt><dd>${esc(formatDate(item.when[1]))}</dd></div></dl>
    ${item.note ? `<p class="cc-note" role="status">${esc(item.note)}</p>` : ''}${item.action ? `<div class="cc-action">${item.action}</div>` : ''}</li>`).join('')}</ul>`;
}
