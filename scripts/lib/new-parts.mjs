// The newer parts of a career played for years by the long runs: the three social networks, the negotiations in phases, the party office (meetings, tasks, card), the calendar and the goals of a campaign. Every choice comes from the
// seeded draw of the run (same seed, same game); what the game refuses (no days, no money, no role) is refused as for a player and counted apart. Nothing here writes in the state: only the actions of the store.
export const PARTS = Object.freeze(['social', 'risposte', 'gruppi', 'trattative', 'firme', 'riunioni', 'incarichi', 'tessere', 'calendario', 'obiettivi']);
export function playNewParts({ store, decide, counts }) {
  const pick = list => list[Math.floor(decide() * list.length)], did = (name, act) => { try { act(); counts[name] = (counts[name] ?? 0) + 1; return true; } catch { return false; } }, state = () => store.getState();
  if (state().game?.status === 'ended') return;
  const week = state().game?.week?.index ?? 0;
  if (state().campaign?.status === 'active') {
    const campaign = state().campaign, day = campaign.day ?? 0;
    did('calendario', () => store.planCampaignActivity(pick(['citizen_meeting', 'door_to_door', 'posters']), day + 1 + Math.floor(decide() * 6), { territoryId: campaign.territories?.[0]?.id }));
    if (decide() < 0.2) { const goal = pick(['consenso', 'territori', 'volontari', 'fondi']); did('obiettivi', () => store.setCampaignGoal(goal)); }
    return;
  }
  if (week % 2 === 0) { if (decide() < 0.3) did('social', () => store.publishSocial({ net: 'visione', kind: pick(['discorso', 'territorio', 'retroscena']), area: 'lavoro' })); else did('social', () => store.publishSocial({ kind: pick(['dichiarazione', 'proposta', 'domanda', 'racconto']), tone: pick(['misurato', 'deciso', 'polemico']), area: pick(['lavoro', 'scuola', 'casa']) })); }
  if (week % 3 === 0) { const comment = state().game.social?.posts?.flatMap(post => post.comments ?? []).find(item => !item.reply && !item.hidden); if (comment) did('risposte', () => store.replySocial(comment.id, pick(['spiega', 'ringrazia', 'ribatti']))); }
  if (week % 26 === 5) { const group = store.socialView()?.groups?.find(item => !item.joined); if (group) did('gruppi', () => store.socialGroup('entra', group.id)); }
  const talks = store.talksView();
  for (const talk of talks?.open ?? []) { if (talk.turn === 'firma') did('firme', () => store.signTalk(talk.id)); else if (talk.ask?.[0] && decide() < 0.6) did('trattative', () => store.moveTalk(talk.id, 'concedi', { concession: talk.ask[0].id, area: talk.ask[0].area })); else did('trattative', () => store.moveTalk(talk.id, talk.half ? 'insisti' : 'riduci')); }
  if (week % 5 === 1 && (talks?.open ?? []).length < 2) { const others = [...(talks?.people?.partito ?? [])].sort((a, b) => a.distance - b.distance || a.id.localeCompare(b.id)).slice(0, 4); if (others.length) did('trattative', () => store.openTalk({ kind: 'partito', withId: pick(others).id, subject: pick(['tema', 'non-attacco']), area: pick(['scuola', 'lavoro']) })); }
  if (week % 4 === 2) { const office = store.secretariatView(), meeting = office?.meetings?.find(item => item.ok); if (meeting) did('riunioni', () => store.holdSecretariatMeeting(meeting.id)); const free = (office?.tasks ?? []).filter(item => !item.problem), task = free.length ? pick(free) : null; if (task) did('incarichi', () => store.assignSecretariatTask(task.id, task.officers?.find(item => !item.busy)?.postId ?? 'segretario')); }
  if (week % 104 === 9) did('tessere', () => store.issuePartyCard({ model: pick(['classica', 'libretto', 'verticale', 'digitale']) }));
}
