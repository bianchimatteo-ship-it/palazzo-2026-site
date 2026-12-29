// The texts that appear only late in a career (a candidacy one week away, old laws, a coalition with a new force, the ministers who left, a member of the European Parliament) in the four translated
// languages; and a rule for the whole book: when a translation names its free parts by position, `{1}` is the first of ALL the free parts, numbers included («Sotto la soglia del 3%: …» once gave «Below the 3%
// threshold: 3»).      node scripts/check-i18n-late.mjs
import { readFileSync, readdirSync } from 'node:fs';
const root = new URL('../', import.meta.url), version = readFileSync(new URL('index.html', root), 'utf8').match(/main\.js\?v=([^"']+)/)[1];
const I = await import(`../src/core/i18n.js?v=${version}`);
let checks = 0; const failures = [], ok = (value, label) => { checks++; if (!value) failures.push(label); };
const TEXTS = ['Candidature tra 1 settimana', 'Candidature dal 29 aprile 2029 (tra 1 settimana), voto il 10 giugno 2029.', 'Voto il 10 giugno 2029 · candidature dal 29 apr al 13 mag, si aprono tra 1 settimana',
  'Voto il 10 giugno 2029 · candidature dal 29 apr al 13 mag, chiudono tra 2 settimane', 'Voto 2 giugno 2030 · candidature 28 apr – 12 mag', 'Voto 2 giugno 2030 · candidature 28 apr – 12 mag · aperte ora',
  'Voto 2 giugno 2030 · non sei candidato: il partito ti chiede di fare campagna dal 28 apr', '334 voti su 663', 'Le 21 leggi più vecchie restano nell’archivio storico.', 'La legge più vecchia resta nell’archivio storico.',
  'Nessuna maggioranza: primo Coalizione Azione', 'Nessuna maggioranza · primo Coalizione Azione', 'Ministero dell’Interno — dossier elezioni europee 2024 ↗', 'Segnato dagli scandali', 'dall’incarico', 'Maggiore variazione in una settimana: il distacco si allarga a tuo favore di 1 punto.', 'Maggiore variazione in una settimana: il distacco cambia a tuo sfavore di 1 punto.', 'Coalizione Fratelli d’Italia avanti di 16,5 su Coalizione Partito Democratico', 'Clima teso', '59/100 · premia chi governa', 'PIÙ MEDICI', 'Promesse, non parole', 'Fratelli d’Italia + UDC + Noi Moderati + Forza Italia + Futuro Nazionale + Nuova forza civica (simulata n.1) · dal 2 nov 2026', 'Politiche del 26 settembre 2027 · Europee del 10 giugno 2029', 'Storico dei congressi (4)', 'Ora iscritto', 'Eleggibile', 'AVEVATE DETTO', 'Lega · dal 2 nov 2026 al 14 gen 2030 · incompatibilità', 'Lega · dal 2 nov 2026 al 14 gen 2030 · altra causa', 'Caduto', '14 seggi nello scenario', '14 seggi nello scenario · gruppo della legislatura simulata', 'Lega chiede il ministero Sport e giovani', 'Lega chiede un provvedimento su sanità', 'Emendamenti su agricoltura', 'Risoluzione su lavoro', 'Rimpasto: il ministero Difesa passa da Lega a Noi Moderati.', 'Lega: richiesta ignorata (il ministero Difesa).', 'Area movimentista 45%, Seconda linea 40,4%', 'Giurista di alto profilo, eletto Presidente (figura simulata)', 'Ex ministro di esperienza, eletto Presidente',
  'Area riformista si offre di spingere la tua candidatura —', 'Area civica ti chiede di sostenere la sua mozione —', 'disciplina -0,08 (compatibilità bassa: peggiora)', 'Candidati: coordinatore del gruppo in commissione · 1 giorno · 3 cap. · 36%',
  'Incarichi conclusi: Imprese (Gruppo uscito dalla maggioranza) · Università e ricerca (Rimpasto) · Agricoltura (Dimissioni)', 'Fratelli d’Italia + UDC + Nuova forza civica (simulata n.1) · dal 2 nov',
  'Coalizione guidata da Fratelli d’Italia: Fratelli d’Italia, Noi Moderati, Nuova forza civic…', 'Sotto la soglia del 3%: ora! (1,6%), Noi Moderati (1,4%), Nuova forza civica (simulata n.1) (1,2%).'];
const ITALIAN = /\b(settimana|settimane|voto|voti|candidature|leggi|primo|dossier elezioni|sotto|disciplina -|si offre|ti chiede|uscito|rimpasto|dimissioni|nuova forza|dagli|dall|mozione|peggiora|Coalizione|dal \d)\b/i;
for (const lang of ['en', 'fr', 'es', 'ru']) {
  await I.loadBook(lang); await I.setLanguage(lang);
  for (const text of TEXTS) { const said = I.translateText(text), left = said.match(ITALIAN)?.[0]; ok(said !== text && (!left || lang === 'es' && /^(disciplina -|voto)$/i.test(left) || lang === 'fr' && /^candidature$/i.test(left)), `${lang}: «${text}» → «${said}»`); }
  const below = I.translateText(TEXTS.at(-1));
  ok(below.includes('ora!') && below.includes('Noi Moderati') && /1[.,]6%/.test(below) && /1[.,]2%/.test(below), `${lang}: i partiti sotto la soglia restano tutti, «ora!» è un nome: ${below}`);
  const names = I.translateText(TEXTS.at(-2)); ok(names.includes('Noi Moderati'), `${lang}: l’elenco della coalizione non perde nessuno: ${names}`);
}
// a goal with how far along it is («Controllo del territorio 48/65 · Responsabili locali con te 2/2»): every label of the rules of the goals, in the four languages, with its figures untouched
{
  const labels = [...new Set([...readFileSync(new URL('src/data/simulation/objective-rules.js', root), 'utf8').matchAll(/label: '([^']+)'/g)].map(match => match[1]))];
  ok(labels.length > 40, `etichette degli obiettivi trovate: ${labels.length}`);
  for (const lang of ['en', 'fr', 'es', 'ru']) { await I.setLanguage(lang); for (const label of labels) { const alone = I.translateText(label), said = I.translateText(`${label} 48/65 · ${label} 2/2`); ok(said === `${alone} 48/65 · ${alone} 2/2`, `${lang}: «${label} 48/65» → «${said}»`); if (lang === 'en') ok(alone !== label, `en: «${label}» resta in italiano`); } }
}
// the news of the regimes: the whole sentence, the title without its full stop, the head before the colon («Una congiura di palazzo fallisce»): never in Italian for who plays in English
{
  const source = readFileSync(new URL('src/core/regime-engine.js', root), 'utf8'), forms = new Set();
  for (const match of source.matchAll(/emit\((?:'((?:[^'\\]|\\.)*)'|`([^`$]*)`)/g)) { const text = match[1] ?? match[2]; forms.add(text); forms.add(text.replace(/\.$/, '')); if (text.includes(':')) forms.add(text.split(':')[0]); }
  ok(forms.size > 25, `notizie dei regimi trovate: ${forms.size}`);
  await I.setLanguage('en'); for (const text of forms) ok(I.translateText(text) !== text, `en: «${text}» resta in italiano`);
}
// the chronicle never shows the code of the engine («fiducia-ottenuta»): every code written by the parliament has its words, and the words are in the four books
{
  const { chronicleLabel, chronicleText } = await import(`../src/ui/sections-kit.js?v=${version}`);
  const engine = ['parliament-engine', 'lawmaking-engine', 'cabinet-engine', 'committee-engine'].map(name => readFileSync(new URL(`src/core/${name}.js`, root), 'utf8')).join('\n');
  const codes = new Set([...engine.matchAll(/record\((?:[^()']|\([^()]*\))*?'([a-z]+(?:-[a-z]+)*)'/g)].map(match => match[1]).concat(['fiducia-ottenuta', 'fiducia-negata', 'emendamento-respinto']));
  ok(codes.size > 40, `codici della cronaca trovati: ${codes.size}`);
  for (const code of codes) ok(/^[A-ZÀ-Ù]/.test(chronicleLabel(code)) && !/-/.test(chronicleLabel(code)), `la cronaca dice «${code}» in parole: ${chronicleLabel(code)}`);
  ok(chronicleText('Lega chiede il ministero Difesa entro il 2029-05-21, altrimenti…') === 'Lega chiede il ministero Difesa entro il 21 maggio 2029, altrimenti…', 'i giorni della cronaca si leggono come giorni');
  ok(chronicleLabel('In programma') === 'In programma', 'un testo già scritto resta com’è');
  for (const lang of ['en', 'fr', 'es', 'ru']) { await I.setLanguage(lang); for (const code of codes) { const word = chronicleLabel(code), said = I.translateText(word); ok(said !== word || word === 'Rimpasto' && false, `${lang}: «${word}» tradotto`); } }
}
const folder = new URL('src/data/i18n/', root); let pairs = 0;
for (const file of readdirSync(folder).filter(name => /ui|essential/.test(name))) {
  const module = await import(`${new URL(file, folder)}?v=${version}`), list = module.PHRASES ?? Object.values(module).find(Array.isArray) ?? [];
  for (const row of list) {
    if (!Array.isArray(row) || typeof row[0] !== 'string') continue;
    const parts = row[0].match(/\{\}|#/g) ?? [];
    for (const said of row.slice(1)) {
      if (typeof said !== 'string') continue; pairs++;
      const named = [...said.matchAll(/\{(\d+)\}/g)].map(match => Number(match[1])); if (!named.length || !parts.length) continue;
      const loose = /#|\{\}/.test(said), wrong = named.some(n => n > parts.length) || (loose && parts.includes('{}') && named.every(n => parts[n - 1] === '#'));
      if (wrong) failures.push(`${file}: «${row[0].slice(0, 90)}» → «${said.slice(0, 90)}» usa la parte sbagliata`);
    }
  }
}
checks++;
if (failures.length) { console.error(`Testi di carriera avanzata: ${failures.length} problemi.\n- ${failures.join('\n- ')}`); process.exit(1); }
// a date is written whole in Spanish, and a shortened month keeps one full stop
await I.loadBook('es'); await I.setLanguage('es');
ok(I.translateText('26 settembre 2027') === '26 de septiembre de 2027', 'la data spagnola ha i suoi «de»'); ok(!/\.\./.test(I.translateText('Lega · dal 2 nov 2026 al 14 gen 2030 · incompatibilità')), 'il mese abbreviato ha un punto solo');
console.log(`Testi di carriera avanzata verificati: ${checks} controlli in inglese, francese, spagnolo e russo; ${pairs} traduzioni con le parti libere al posto giusto.`);
