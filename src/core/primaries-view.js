// Primarie, parte di sola interfaccia (fase della campagna, motivo per cui un'azione è chiusa, righe della guida): caricata con le pagine che la mostrano, non all'avvio.
// Gli stessi controlli del motore (primaries-engine.js), senza modificare nulla.
import { PRIMARIES_RULES } from './primaries-engine.js?v=20261224-12';

// Lo stato della campagna in una settimana, per la UI: 'campagna' (azioni possibili), 'voto' (si vota questa settimana: azioni chiuse), 'chiuse' (risultato proclamato).
export function primariesPhase(primaries, week) {
  if (!primaries) return 'nessuna';
  if (primaries.status !== 'campagna' || primaries.result) return 'chiuse';
  return week >= primaries.voteWeek ? 'voto' : 'campagna';
}
// Perché un'azione non si può fare ora: lo stesso controllo del motore (primariesAction), senza modificare nulla. '' = si può.
export function primariesActionBlock(primaries, kind, { funds = 0, politicalCapital = 0, week = primaries?.openedWeek ?? 0 } = {}) {
  const action = PRIMARIES_RULES.actions[kind];
  if (!action || !primaries) return 'Azione non disponibile.';
  const phase = primariesPhase(primaries, week);
  if (phase === 'chiuse') return 'Primarie concluse: la campagna è chiusa.';
  if (phase === 'voto') return 'Si vota questa settimana: la campagna è finita.';
  if (primaries.actions.some(entry => entry.kind === kind && entry.week === week)) return 'Già fatta questa settimana.';
  if (funds < action.cost.funds) return `Servono ${action.cost.funds} € dalla cassa del partito.`;
  if (politicalCapital < action.cost.politicalCapital) return `Servono ${action.cost.politicalCapital} di capitale politico.`;
  if (kind === 'endorsement' && !primaries.candidates.some(c => !c.isPlayer)) return 'Nessuna area rivale in gara.';
  return '';
}
// Le righe della guida «Come si sceglie il candidato», costruite dalle stesse regole del motore (costo della scelta + regole delle primarie): nessun testo duplicato.
export function selectionGuideRows(choices = []) {
  const E = PRIMARIES_RULES.effects, S = PRIMARIES_RULES.signatures;
  const costOf = choice => { const c = choice?.cost ?? {}; const parts = [c.ap ? `${c.ap} ${c.ap === 1 ? 'giorno' : 'giorni'} d’agenda` : '', c.funds ? `${c.funds} €` : '', c.capital ? `${c.capital} capitale politico` : '']; return parts.filter(Boolean).join(' · ') || 'gratis'; };
  const byId = Object.fromEntries(choices.map(choice => [choice.id, choice]));
  const moves = Object.values(PRIMARIES_RULES.actions).map(action => `${action.label.toLowerCase()} (${[action.cost.funds ? `${action.cost.funds} €` : '', action.cost.politicalCapital ? `${action.cost.politicalCapital} cap.` : ''].filter(Boolean).join(', ')})`).join(', ');
  const renounce = byId.rinuncia?.effects?.party?.support ?? E.renounce;
  return {
    primarie: [`${costOf(byId.primarie)} per chiederle · poi ${PRIMARIES_RULES.campaignWeeks} settimane di campagna`, `Per correre servono sostegni validi: 1 ogni ${S.perMembers} iscritti (da ${S.min} a ${S.max}), solo da iscritti con la tessera da almeno ${S.minTenureWeeks} settimana, una firma ciascuno. In campagna: ${moves}. Chi vince ottiene la candidatura: sostegno interno da +${E.winBase} a +${E.winBase + E.winMarginMax}; chi perde ${String(E.loss).replace('-', '−')} (${String(E.lossRunoffClose).replace('-', '−')} se perde al ballottaggio con almeno il ${E.lossRunoffCloseShare}%). Sotto il ${PRIMARIES_RULES.runoffThreshold}% + 1 si va al ballottaggio tra i primi due.`],
    accordo: [costOf(byId.accordo), 'Dipende dal rapporto con la direzione e dalle elezioni già vinte: sostegno interno da −2 a +7.'],
    corrente: [costOf(byId.corrente), 'Funziona se la tua area guida il partito (+4); da minoranza vale poco (+1); le altre aree se ne ricordano (−2 nei rapporti).'],
    rinuncia: [costOf(byId.rinuncia), `Nessuna candidatura interna: il sostegno del partito sale di ${renounce >= 0 ? '+' : ''}${renounce}.`]
  };
}
