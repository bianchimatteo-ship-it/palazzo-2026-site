// The English of everything the regime engine can say, without a browser: the regimes are played (every scenario and office, passive and active) and every text that comes out (decisions, options, actions,
// reasons, chronicle, goals, outcomes, organisations, offices) is translated with the real phrase book and judged by the independent detector. Then the fixed texts of the pages that show them.
import assert from 'node:assert/strict';
import * as I18N from '../src/core/i18n.js';
import { createIndependentDetector } from './lib/i18n-independent.mjs';
import * as M from '../src/core/game-modes.js';
import { DECISIONS, advanceRegime, createRegime, decideRegime, pushRegime, actRegime, regimeActionsView, regimeView } from '../src/core/regime-engine.js';
import { ballotPanel, decisionPrice, decisionText, goalsPanel, plotPanel, risePanel } from '../src/ui/regime-view.js';
import { actRise, advanceRise, createRise, riseView } from '../src/core/regime-rise.js';
import { EDICTS, SUCCESSIONS } from '../src/core/regime-special.js';

const texts = new Set(), names = new Set();
const add = value => { if (typeof value === 'string' && /[a-zà-ù]{3}/i.test(value)) texts.add(value.trim()); };
const html = value => { for (const part of String(value).split(/<[^>]+>/)) add(part.replace(/&#39;/g, '’').replace(/&amp;/g, '&')); };
const rng = seed => { let h = 2166136261; for (const ch of seed) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0; return () => { h = (h + 0x6D2B79F5) >>> 0; let t = h; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const dateOf = week => new Date(Date.UTC(2026, 9, 26) + week * 6048e5).toISOString().slice(0, 10);
for (const [scenario, roles] of Object.entries(M.SCENARIO_ROLES)) for (const role of roles) for (let i = 0; i < 16; i++) {
  const rand = rng(`${scenario}${role}${i}`), active = i % 4 !== 0;
  let r = createRegime({ scenario, date: dateOf(0), week: 1, rand, role, player: { name: 'Prova Verifica', age: 50 } }), capital = 30;
  add(M.startTitleOf(scenario, role)); add(M.REGIME_ROLES[role].label); add(M.REGIME_ROLES[role].text);
  for (let week = 2; week < 130 && !r.ended; week++) {
    const out = advanceRegime(r, { date: dateOf(week), week, rand, society: { satisfaction: 44, trust: 44, unemployment: 8, inflation: 2 } }); r = { ...out.regime, week }; capital = Math.min(100, capital + 3);
    for (const line of [...(out.lines ?? []), ...(out.events ?? [])]) add(typeof line === 'string' ? line : line.text ?? line.title);
    if (r.head?.name) names.add(r.head.name); if (r.heir?.name) names.add(r.heir.name); if (r.coup?.leader) names.add(r.coup.leader);
    const view = regimeView(r, { capital });
    html(goalsPanel(view)); html(ballotPanel(view)); for (const inst of view.institutions) { add(inst.label); add(inst.note); }
    if (view.decision) {
      add(view.decision.title); add(view.decision.text); add(decisionText(view.decision)); for (const option of view.decision.options) { add(option.label); add(option.detail); add(decisionPrice(view.decision, option)); }
      const list = view.decision.options.filter(option => option.affordable), pick = list[Math.floor(rand() * list.length)];
      if (active && view.decision.canDecide && pick) r = decideRegime(r, pick.id, { date: dateOf(week), week, rand }).regime;
      else if (active && view.decision.canPush && pick) r = pushRegime(r, pick.id, { date: dateOf(week), week }).regime;
    }
    if (r.ended) break;
    const list = regimeActionsView(r, { capital, ap: 6, funds: 1e5, week });
    for (const item of list) { add(item.label); add(item.detail); add(item.reason); add(item.priceText); }
    const open = list.filter(item => item.available), act = active ? open[Math.floor(rand() * open.length)] : null;
    if (act) { const done = actRegime(r, act.id, { date: dateOf(week), week, rand, capital, ap: 6, funds: 1e5 }); r = done.regime; add(done.line); }
    for (const item of r.log) add(item.text);
  }
  for (const item of r.outcomes ?? []) add(item.text);
  for (const org of r.orgs?.list ?? []) { add(org.label); add(org.text); for (const member of org.members) { names.add(member.name); add(member.title); } }
}
for (const decision of Object.values(DECISIONS)) for (const option of decision.options) { add(option.label); add(option.detail); }
for (const form of Object.values(M.FORMS)) { add(form.label); add(form.text); }
for (const text of ['La decisione spetta al vertice: puoi spingere per una linea (2 capitale politico), il tuo peso dipende dalla carica.', 'Hai fatto sapere la tua linea: la risposta spetta al vertice.', 'La tua linea', 'Spingi per questa linea', 'solo consultazioni controllate', 'Consultazioni del regime', 'In questo ordinamento non si vota', 'Il voto che il regime concede: chi può presentarsi, chi conta le schede e che cosa cambia dopo.',
  'Il regime convoca il voto, decide chi può presentarsi e come si contano le schede: non sono elezioni democratiche, ma possono andare storte.', 'Nessuna candidatura, nessuna campagna: il potere si conquista a corte, nell’apparato, nelle piazze o con una transizione. Le elezioni torneranno se la forma di Stato cambierà.', 'Vai al Regime', 'Prossima consultazione', 'Ultimo risultato del regime', 'nessuna consultazione ancora', 'Ammessa', 'Esclusa', 'Da decidere', 'A che punto siamo', 'CONSULTAZIONE', 'STORIA DEL VOTO', 'Elezioni annullate',
  'Si apre il deposito delle liste della consultazione', 'Il consiglio di vigilanza decide chi è ammesso.', 'Consultazione del regime', 'La lista dell’opposizione è esclusa.', 'La lista dell’opposizione è ammessa.', 'Il voto è fissato e sorvegliato dal regime.', 'La carica nello scenario non è un incarico da cui ci si dimette: cambia con le decisioni e le svolte del regime.', 'Carica iniziale', 'Carica attuale', 'Istituzioni ordinarie', 'La tua strada nel regime',
  'Niente mandati elettivi, correnti o fiducia delle Camere: si sale, si cade o si cambia il Paese con le mosse e le decisioni dell’ordinamento.', 'CARICHE NELLO SCENARIO', 'Che cosa sei stato e che cosa sei', 'Nessuna tessera di partito', 'FORMA DI STATO · SIMULAZIONE', 'Camere sciolte', 'Assemblea nominata dal regime', 'Carica nello scenario', 'I TUOI OBIETTIVI', 'Raggiunto', 'Parlamento e partiti', 'Fai politica nelle istituzioni libere: partiti, elezioni e Governo sono il tuo terreno.',
  'Il partito che dirigi nel Regno', 'Scegli il partito', 'Nessun partito', 'Gruppo alla Camera', 'Gruppo misto', 'Parti con un seggio alla Camera dei deputati, nel gruppo che scegli.', 'Nel Regno si vota e ci si candida con il calendario ordinario delle elezioni.', 'Scegli il partito che dirigi nel Regno.', 'Chi porta la Corona non può candidarsi.', 'Chi è erede al trono non può candidarsi.', 'Il Presidente della Repubblica in carica non può candidarsi.', 'Un ufficiale in servizio non può candidarsi.',
  'Chi porta la Corona non può avere la tessera di un partito.', 'Un ufficiale in servizio non può avere la tessera di un partito.', 'Chi è erede al trono non può avere la tessera di un partito.', 'Il Presidente della Repubblica in carica non può avere la tessera di un partito.', 'Sotto la forma «Dittatura» non ci sono partiti liberi.', 'Le elezioni sono sospese', 'Le elezioni libere sono annullate: si vota solo nelle consultazioni del regime', 'Elezioni politiche della transizione', 'Inizia la carriera: Capo del regime', 'consultazioni controllate',
  'Fedeltà dell’apparato a 41: sotto 55 il rischio di una congiura cresce ogni settimana.', 'Movimento repubblicano a 58: sopra 62, con il Paese in fermento, chiederà un referendum.', 'Consultazione del regime tra 14 settimane: le liste si aprono tra 2.', 'Consultazione del regime tra 8 settimane: le liste sono aperte.', 'Consultazione del regime tra 5 settimane: l’opposizione è ammessa.', 'Consultazione del regime tra 5 settimane: l’opposizione è esclusa.', 'Il vertice risponde entro 3 settimane.', 'DECISIONE · 3 SETTIMANE', 'Esponente politico']) add(text);

// the two roads of a classic career, the monarchist project played to every end, the laws of the Kingdom and the plot of the player (regime-rise.js, regime-special.js)
const open = { 'monarchia-assoluta': { ok: true }, 'crisi-di-regime': { ok: true } }, shut = { 'monarchia-assoluta': { ok: false }, 'crisi-di-regime': { ok: false } };
html(risePanel({ access: open, project: null })); html(risePanel({ access: shut, project: null }));
for (let i = 0; i < 60; i++) {
  const rand = rng(`rise${i}`); let rise = createRise({ week: 1, date: dateOf(1) });
  for (let week = 2; week < 80; week++) {
    const wallet = { week, capital: i % 3 ? 100 : 2, ap: i % 5 ? 30 : 0, funds: i % 2 ? 1e5 : 100, reputation: 40 + (i % 40) };
    const view = riseView(rise, wallet); html(risePanel({ access: open, project: view })); for (const item of [...view.moves, ...view.proclaim]) add(item.reason);
    const can = [...view.moves, ...view.proclaim].filter(item => item.available); if (!can.length) continue;
    const done = actRise(rise, can[Math.floor(rand() * can.length)].id, { ...wallet, date: dateOf(week), rand }); rise = done.rise; add(done.line);
    const step = advanceRise(rise, { date: dateOf(week), rand }); rise = step.rise; for (const line of step.lines) add(line);
    if (done.proclaimed) break;
  }
}
html(plotPanel({ factions: [{ id: 'comandi', label: 'Comandi militari', value: 40 }, { id: 'apparati', label: 'Prefetture e polizia', value: 30 }, { id: 'palazzo', label: 'Parlamento e palazzi', value: 20 }, { id: 'piazza', label: 'Piazza', value: 10 }], support: 30, chance: 25, exposure: 40 }));
for (const item of [...Object.values(EDICTS), ...Object.values(SUCCESSIONS)]) { add(item.label); add(item.detail); }
for (const text of ['In vigore', 'Editti del Regno', 'Le leggi le firma il Sovrano: ogni editto in vigore pesa sul Paese e sulla cassa, settimana dopo settimana.', 'Legge di successione', 'Chi erediterà la Corona, e quanto la corte si agita per deciderlo.', 'La tua congiura', 'Quattro appoggi da costruire senza farsi scoprire; poi si decide se agire.',
  'Confermi? La crisi non si richiude', 'Il progetto monarchico comincia.', 'La crisi di regime è aperta.', 'Il progetto monarchico è abbandonato.', 'Il progetto monarchico · simulazione.', 'Si apre la crisi di regime', 'La Repubblica diventa un Regno', 'Il nuovo Sovrano sale al trono', 'Il progetto monarchico è già in corso.', 'La carriera è già in un regime.', 'Nessun progetto monarchico in corso.',
  'Le due modalità insieme', 'Monarchia assoluta e Crisi di regime e colpo di Stato, con un acquisto solo. Restano tue per sempre.', 'Con lo sblocco puoi iniziare una carriera in questa modalità o trasformare quella che hai dalla pagina Ordinamento.', 'La scegli da «Nuova partita», o apri la trasformazione dalla pagina Ordinamento di una carriera.', 'Vedi la Monarchia assoluta', 'Vedi la Crisi di regime',
  'Acquisto verificato: il Pass Premium di questa stagione è attivo.', 'Possiedi già questo prodotto: non c’è nulla da pagare.']) add(text);

await I18N.setLanguage('en');
assert.ok(I18N.bookSize() > 1000, 'Il frasario inglese è caricato.');
const detector = createIndependentDetector({ extraNames: [...names].flatMap(name => name.split(/\s+/)) });
const left = [...texts].map(text => [text, I18N.translateText(text)]).filter(([it, en]) => en === it ? detector.reasonOf(it) : detector.reasonOf(en));
if (process.argv.includes('--list')) for (const [it, en] of left) console.log(it === en ? it : `${it}\n      → ${en}`);
assert.equal(left.length, 0, `Restano in italiano ${left.length} testi su ${texts.size}: ${left.slice(0, 6).map(item => item[1]).join(' | ')}`);
console.log(`Testi del regime in inglese: ${texts.size} testi diversi (decisioni, mosse, cronaca, obiettivi, pagine), nessuno rimasto in italiano.`);
