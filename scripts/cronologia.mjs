// The history of the changes since the last Android package (docs/qa/cronologia-da-aab-1.0.18.md), grouped by area instead of one line per commit: for every area what was introduced, improved and fixed, where it
// stands now and the commits that matter. The words live here; the numbers (commits, files, migrations, sizes, dates) are read from git at every run.       node scripts/cronologia.mjs [--from=dec46506]
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
const FROM = process.argv.find(a => a.startsWith('--from='))?.slice(7) ?? 'dec46506', git = (...a) => execFileSync('git', a, { encoding: 'utf8', maxBuffer: 1 << 28 }).trim();

// ---- what cannot be read from the repository: to update by hand at every delivery
const TEST = { version: '56041653-6724-4be9-8c05-5eb801003814 (commit `47936326`)', date: '29/12/2026' };
const PRODUCTION = { version: '393bff42-ef48-46f4-9b7d-da75aa9cae0a', date: '7/12/2026' };

// ---- the commits
const all = git('log', '--reverse', '--format=%x01%h%x09%ad%x09%s', '--date=format:%d/%m', '--name-only', `${FROM}..HEAD`).split('\x01').filter(Boolean).map(block => { const [head, ...files] = block.trim().split('\n'), [sha, day, title] = head.split('\t'); return { sha, day, title, files: files.filter(Boolean) }; });
const bySha = new Map(all.map(c => [c.sha, c]));
const stone = sha => { const found = bySha.get(sha.slice(0, 8)) ?? all.find(c => c.sha.startsWith(sha)); if (!found) throw new Error(`Commit ${sha} non trovato fra ${FROM} e HEAD`); return `\`${found.sha}\` (${found.day})`; };
const real = c => c.files.filter(f => !/^(www|portal|docs|scripts)\//.test(f));

// ---- the fifteen areas: [title, files, introduced, improved, fixed, state, milestones]
const AREAS = [
  ['Motore di gioco e modalità', /^src\/(core|data)\/|^src\/ui\/(career|party|finance|territor|diplomacy|person|people|regime|society)/,
    'Famiglie Classica e Alternativa (monarchie, regimi, crisi, rivoluzione), motore dei regimi, Director Mode e Test Lab; livello civico e Cruscotto delle conseguenze; percorso da indipendente; incarichi, staff e persone con memoria.',
    'Finanze, Organizzazione, Segreteria, Persone e liste, Territori, Diplomazia e Vita personale ridisegnate e ampliate; attività con rischi, costi e limiti settimanali; carriere di trent’anni più leggere.',
    'Valori bloccati al massimo, incarichi che restavano dopo l’uscita dal partito, attività del Quirinale che nessuno poteva svolgere, Quirinale presente sotto la Corona, partita in corso che spariva.',
    'REV9: da una carriera classica si arriva giocando alla monarchia (assoluta o costituzionale, con editti e successione) e alla crisi di regime con una congiura propria fino al colpo di Stato. Completo nel repository, coperto dalle prove automatiche in locale.', ['c33b39ef', '1f398caa', '22510898', 'aa3cff85', 'b76c7c97', '971e81bd']],
  ['Elezioni, Parlamento e Governo', /election|poll|parliament|govern|law|referend|campaign|primar|coalition|alliance|quirinal|mandate/,
    'Primarie giocabili, congressi, coalizioni per tipo di voto con controproposte, iter delle leggi (commissione, emendamenti, Aula, attuazione), promesse che diventano programma e leggi, registro dei mandati, sondaggi per tipo di elezione, sala operativa della campagna.',
    'Calendario reale di voti e mandati, quadro nazionale con la provenienza dei dati, mappa d’Italia nella nuova partita, «Avanza fino alle candidature» con lo stile dei pulsanti principali.',
    'Seggi chiusi prima del voto, mandati che non finivano, percentuali arrotondate nei sondaggi, scadenze delle candidature.',
    'Completo nel repository; verificato in locale.', ['6da5024c', '070f5025', 'd19009d2', 'c4a57970', '3df13536', 'c9be32d9']],
  ['Multiplayer, duelli, Social e Club', /worker-(mp|multi|club)|^duel\/|src\/ui\/(mp-|multiplayer|duel|club|social)|multiplayer\.css|match[-.]|club-|politigram|facepolis|social/,
    'Multiplayer (non esisteva nella 1.0.18): duelli rapidi e Carriera Multiplayer con il motore della carriera sul server, asincrono e Live, contro persone o IA, 1 contro 1 e 2 contro 2, amici, chat, reazioni, spettatori, pause, tornei, classifiche, club e coppe; Politigram e Facepolis.',
    'Due sole modalità con le pagine della carriera, lobby con ricerche vere, durata illimitata con legislature, turni di 7 giorni, avvio e fine partita in una sola scrittura, barra più distanziata (REV8).',
    'Ricerca che non trovava avversari, settimane senza scrittura, partenza Live diversa per i giocatori, partite non valide in classifica (registro unico delle partite valide).',
    'Completo nel repository, attivo sul sito di prova; spento sul sito pubblico. Mai collaudato con molte persone e dispositivi reali.', ['d20c2789', 'f3c8f7fb', '39939dc3', 'ce6762cc', 'e886525f', '5f7988a4']],
  ['Politicando Pass, XP e stagioni', /worker-pass|pass-season|hub-pass|season/,
    'Pass di 30 livelli con percorso gratuito e Premium, missioni giornaliere e settimanali, bonus oltre il 30, storico delle stagioni e delle classifiche.',
    'Percorso sotto il titolo della stagione, barra argento o oro riempita di verde, bianco e rosso in tre terzi uguali, più spazio fra numeri e premi (REV8, controllato di nuovo in REV9).',
    'Stesso salvataggio contato più volte (migrazione 0021); date della stagione spostate fino a quelle attuali: dal 28/12/2026 alle 23:59 al 27/01/2027 alle 23:59, ora di Roma (30 giorni).',
    'REV9: stagione di 31 giorni (fino al 28/01/2027), stagioni successive (la 2 senza premi e non in vendita), «Stagioni precedenti» con riscatto verificato dal server al posto del deposito automatico, invito al Pass che a volte non compariva, prodotto `politicando_pass_premium` nel catalogo (vendita spenta, da creare nelle Console).', ['e1184d45', '843cc19c', '9d257165', 'd09deb16', 'd0fd733d']],
  ['Ricompense, deposito, casse e Ruota', /worker-(chest|rewards|wheel)|chest|wheel|reward|deposit/,
    'Premio del giorno e sette giorni, deposito premi sul server, tre casse con probabilità dichiarate, Ruota della Fortuna, premi ai primi dieci della stagione e ai club, Trofeo della Prima Repubblica.',
    'Apertura delle casse rifatta, niente doppioni, premio del giorno da riscattare con raddoppio facoltativo con video, deposito in cinque stati.',
    'Casse mostrate prima dell’apertura, gettoni della Ruota non legati alla richiesta, accrediti doppi.',
    'Completo nel repository; estrazioni decise dal server. La vendita delle casse a pagamento è spenta.', ['037d2539', '07a09230', '97f0418f', '9b314dde', '0585801e']],
  ['Negozio, acquisti e pagamenti', /worker-(billing|bundle|promo)|billing|src\/ui\/shop|src\/shop|payment-provider|^plugins\/.*billing|play-verifier/,
    'Negozio con prova dell’avatar, «Compra tutto», Pacchetto Completo (`politicando_complete_bundle`), Reazioni (`politicando_reactions_pack`), Ruota Premium (`politicando_wheel_day`), `politicando_mega_bundle`, tre casse, promozione del giorno.',
    'Ogni acquisto si accredita a una sola carriera e una volta sola; rimborso, revoca e ripristino su tutti i diritti; verificatore Google (nel repository, non distribuito). I prezzi non sono mai nel codice.',
    'Probabilità che si potevano aggirare o si ripetevano: ora un solo pannello prima di ogni pagamento con premi casuali.',
    'Vendite nuove spente. Acquisti mai provati con un pagamento reale. Prodotti da creare nelle Console: vedi [catalogo e prezzi](../negozio-catalogo-prezzi.md). REV9: Pass, due modalità e bundle «Consigliato» in catalogo, Worker, verificatore e StoreKit; [elenco per le Console](../negozio-console-2026-12-28.md).', ['0e6a6842', '6053e2f9', 'f26b7c22', 'de5c94c3']],
  ['Pubblicità e consenso', /\/ads?[-/.]|appodeal|inmobi|mrec|rewarded/i,
    'Appodeal su Android e iOS: banner, MREC, interstitial e video premiati; consenso richiesto dopo l’apertura.',
    'Caricamento anticipato, banner e MREC mai insieme, nessun annuncio automatico durante partite, scene, casse e Carriera Multiplayer; Ad-Free spegne tutti i formati automatici, i video volontari restano.',
    'Annunci su due pagine vicine, premio senza video completato, richiesta del consenso sopra l’animazione di apertura.',
    'Verificato solo con un plugin finto. Annunci e consenso reali da provare su telefono. InMobi resta nel codice ma non è il fornitore attivo.', ['5b752bd1', '5bad090f', '6afd9d97']],
  ['Account, profili e salvataggi', /account|session|cloud|save|worker-profile|src\/saves|profile/,
    'Sessione nel deposito sicuro del telefono (Keychain, Keystore) con rotazione e revoca, copie online con nome e nota, cronologia di recupero, profilo pubblico separato dal nome di accesso, pagina di cancellazione.',
    'Collegamento dell’account veritiero con archivio pieno, «Carica partita» e «Account» separati, revoche anche senza rete, controllo completo dei backup.',
    'Sessioni rinnovate in parallelo, partita che spariva, salvataggi lenti.',
    'Completo; le carriere vecchie si aprono e ricevono i campi nuovi. Cambio di dispositivo reale non provato.', ['922f817d', 'ce74af0a', '906499ae', 'f1a81041', '0e6a6842']],
  ['Grafica, UI/UX, animazioni e asset', /^src\/art\/|^art\/|\.css$|scene|avatar|portrait|^icons\//,
    'Tavolozza originale antracite, oro e verde istituzionale; grafici interattivi; dialoghi una battuta alla volta; scene del Paese; avatar, stanze, cornici, medaglie e immagini fatte con Blender; video promozionali (fuori dal gioco).',
    'Home e pagine ridisegnate e poi riportate dove richiesto (Home iniziale nel layout precedente), movimento dell’interfaccia con impostazione ridotto o spento, da 320 a 1440 px.',
    'Testi tagliati, teste fuori inquadratura, braccia e mani dei personaggi, grande cerchio e riquadro «In breve» rimossi, fondi marroni tolti.',
    'Completo nel repository; verificato in Chrome.', ['34969830', '13354e0f', '2ea69bb6', 'a8bb6c8a', '1a1e08d5', 'e062a201']],
  ['Avvio e schermata iniziale', /boot-|apertura|bandiera|opening|LaunchScreen|splash/i,
    'Schermata con il salone delle colonne e le luci; dalla REV7 la bandiera italiana in tessuto tridimensionale che scopre la Home; messaggio in cinque lingue se il gioco non si carica.',
    'REV9: bandiera rimossa, logo più leggibile sopra il monumento animato (camera, colonne in primo piano, raggi, polvere); un tocco apre il gioco in ogni momento.',
    'Lampo bianco nell’app, schermata di avvio vuota o nera su iPhone e Android, bandiera piatta sugli avvii veloci (REV8 e REV9), due passaggi dello shader con estremi invertiti.',
    'La bandiera delle versioni intermedie non c’è più. Da provare su telefoni reali.', ['01a4547d', 'd6fac49b', '6afd9d97', 'd0fd733d']],
  ['Lingue e traduzioni', /i18n/,
    'Francese, spagnolo e russo, oltre all’inglese completato; scelta della lingua nelle impostazioni.',
    'Ricerca delle traduzioni più veloce, testi composti a parti intere, circa 1.800 frasi rifatte a mano (REV7).',
    'Testi italiani rimasti nelle altre lingue, parole tagliate nelle lingue lunghe, lingua persa se mancava un file del dizionario.',
    'Cinque lingue controllate in automatico; francese, spagnolo e russo non riletti da madrelingua.', ['4649d2ae', '6f5bd78f', 'b33ac336', '0e1d6caf']],
  ['Backend, Worker, API e database', /^worker|wrangler|^migrations\/|^server|^sw\.js/,
    'Rotte per Multiplayer, Pass, premi, casse, Ruota, club, acquisti e area riservata `/admin`; due giri automatici (ogni 15 minuti e ogni minuto, oggi solo su TEST).',
    'Scritture atomiche e idempotenti, percorso unico delle migrazioni con backup ([d1-migrazioni.md](../d1-migrazioni.md)).',
    'Parametri numerati diversi su D1, richieste doppie, riconciliazione che chiedeva tabelle assenti.',
    'Migrazioni solo additive; applicate al database di TEST, non a quello di Production da questo ramo.', ['07a09230', 'e9740f9a', 'e4d1c1d1', '36110cc1']],
  ['Android, iOS e plugin nativi', /^android\/|^ios\/|^plugins\/|capacitor\.config|cap-sync/,
    'iOS 1.0.6 (8); deposito sicuro della sessione, StoreKit 2 con aggiornamenti in arrivo, notifiche, regole di backup Android.',
    'Colore e immagine di avvio coerenti con la schermata iniziale; l’identità iOS non viene più sovrascritta dalla copia (`npm run cap:sync:ios`).',
    'Schermata di avvio nera su iPhone, controllo di rilascio di Android sulle regole di backup.',
    'Codice nel repository. Android resta 1.0.18 (20): nessun AAB o IPA creato dopo quelli di partenza.', ['85fca0c0', '922f817d', '01a4547d', '6afd9d97']],
  ['Sicurezza, privacy e conformità', /privacy|termini|terms|legal|legale|secure|security|delete-account/i,
    'Diritti, premi, estrazioni e progressi decisi dal server; filtro, blocco, segnalazione e ore di silenzio in chat e club; controllo dei loghi caricati.',
    'Informativa e termini aggiornati per Multiplayer, chat, club, casse e notifiche; casse a pagamento chiuse in Brasile e Belgio.',
    'Accessi e rotte del sito di prova ristretti, segnalazioni illeggibili nell’area riservata.',
    'Testi legali e classificazione d’età da decidere e far controllare dal titolare.', ['ae4a5e6b', '80a7c699', 'd6fac49b']],
  ['QA, prestazioni e test', /^scripts\//,
    'Oltre seicento controlli automatici (motore, pagine in Chrome, Worker su database locale), simulazioni dell’economia, rapporti di consegna e di rilascio.',
    'Risposta al tocco in un fotogramma, solo la pagina aperta viene costruita, menu più pronto sui telefoni lenti, limiti di tempo per ogni prova.',
    'Controlli rimasti indietro rispetto a decisioni nuove, porte condivise fra browser, prove che si bloccavano.',
    'Risultati aggiornati nel [rapporto REV9](rapporto-rev9-bundle-pass-2026-12-28.md). Restano esterne le prove su telefoni, acquisti e annunci veri.', ['83380c1f', '97f40fcd', '3a412cdb']],
];

// ---- the milestones, in order
const MILESTONES = [
  ['85fca0c0', 'iOS 1.0.6 (8)'], ['c33b39ef', 'Modalità classiche e alternative, motore dei regimi'], ['b5ea74ec', 'Unione europea, leggi, ministeri, scene'], ['d20c2789', 'Primo Multiplayer «Partito contro partito»'], ['f3c8f7fb', 'Multiplayer 2.0, asincrono e Live'],
  ['ce74af0a', 'Sessione nel deposito sicuro'], ['22510898', 'Carriere alternative con cariche reali'], ['e1184d45', 'Profilo pubblico e Politicando Pass sul server'], ['39939dc3', 'Multiplayer senza limite di durata'], ['07a09230', 'Casse, chat tra amici, segnalazioni'],
  ['e9740f9a', 'Stagione 1, area /admin, percorso delle migrazioni'], ['6f5bd78f', 'Francese, spagnolo e russo in tutte le pagine'], ['ce6762cc', 'Carriera Multiplayer con il motore vero sul server'], ['e886525f', 'Club e coppe a squadre'], ['f26b7c22', 'Ruota, ricompense, «Compra tutto»'],
  ['e4d1c1d1', 'Scritture uniche per le partite e giri ripetibili'], ['de5c94c3', 'REV4: acquisti, casse, club, social'], ['bd34c484', 'REV5: ingresso delle pagine, Ruota, sondaggi'], ['803f0419', 'REV6: casse senza doppioni, classifiche, apertura'], ['d6fac49b', 'REV7: bandiera in tessuto, Paesi senza casse a pagamento'],
  ['e062a201', 'Avvio, Pass e premio del giorno'], ['d0fd733d', 'REV8: barra del Pass, stagione dal 28/12, pulsanti principali'],
];
const rev9 = [...all].reverse().find(c => c.title.startsWith('REV9:'));
if (rev9) MILESTONES.push([rev9.sha, 'REV9: bundle delle modalità, apertura senza bandiera, Pass Stagione 2 e stagioni precedenti']);
const rev10 = [...all].reverse().find(c => c.title.startsWith('REV10:'));
if (rev10) MILESTONES.push([rev10.sha, 'REV10: sicurezza dell’account, Gran Gala nelle Casse, monete dei fondi, classifica stagionale, correzioni Android e AAB 1.0.19 (21); [rapporto](rapporto-rev10-2026-12-29.md)']);

// ---- every commit once, under the area that holds most of its files (the changelog's own updates are only counted)
const listed = AREAS.map(() => []), own = [];
const TOPICS = [
  [2, /multiplayer|duell|club|chat|social|politigram|facepolis|amici|torne/], [3, /\bpass\b|stagion|\bxp\b|classific/], [4, /ruota|cass[ae]\b|ricompens|premi[o]?\b|deposito premi/],
  [5, /negozio|acquist|billing|bundle|pagament|prezz|abbonament|compra tutto/], [6, /annunc|pubblicit|appodeal|inmobi|consenso|rewarded|ad-free|banner|mrec/], [7, /account|salvatagg|sessione|profilo/],
  [8, /grafica|avatar|scena|scene|tavolozza|colori|ui\b|ux\b|animazion|blender|video|grafici|impaginazion|pagine/], [9, /avvio|apertura|bandiera|splash/], [10, /traduz|lingu|frances|i18n/],
  [11, /worker|database|migraz|\bd1\b|server|deploy|api\b/], [12, /android|\bios\b|aab|xcode|versioncode|plugin/], [13, /privacy|sicurezza|termini|legal/], [14, /^test|\bqa\b|\btest\b|prov[ae]\b|controll|suite|prestazion|rapporto|document/],
  [1, /elezion|parlament|governo|legg[ei]|referendum|campagna|primarie|coalizion|alleanz|sondagg|quirinale|congress/], [0, /modalità|regime|monarchi|persone|partito|finanz|territor|diplomazi|carrier/]];
for (const c of all) {
  if (/^(REV\d+: )?cronologia/i.test(c.title)) { own.push(c); continue; }
  // the subject says what the work was about better than the files (almost every delivery touches the engine): first words win
  const title = c.title.toLowerCase(), hits = TOPICS.map(([i, words]) => [title.search(words), i]).filter(([at]) => at >= 0).sort((x, y) => x[0] - y[0]);
  const score = AREAS.map(([, test], i) => (i ? (real(c).length ? real(c) : c.files).filter(f => test.test(f)).length : 0)), top = Math.max(...score);
  listed[hits.length ? hits[0][1] : top ? score.indexOf(top) : 0].push(c);
}
const appendix = AREAS.map(([title], i) => listed[i].length ? `### ${i + 1}. ${title} (${listed[i].length})\n\n${listed[i].map(c => `- \`${c.sha}\` ${c.day} · ${c.title.replace(/\|/g, '/')}`).join('\n')}` : '').filter(Boolean).join('\n\n');

// ---- numbers read from git
const head = git('rev-parse', '--short=8', 'HEAD'), migrations = git('diff', '--name-status', `${FROM}..HEAD`, '--', 'migrations').split('\n').filter(Boolean).map(l => l.split('\t')[1].slice(11)).filter(f => f.endsWith('.sql'));
const short = paths => (git('diff', '--shortstat', `${FROM}..HEAD`, '--', ...paths) || 'nessuna modifica').replace(/ files? changed/, ' file').replace(/ insertions?\(\+\)/, ' righe aggiunte').replace(/ deletions?\(-\)/, ' tolte').trim();
const touched = test => all.filter(c => (test.source === '^scripts\\/' ? c.files : real(c)).some(f => test.test(f))).length;
const days = [...all.reduce((map, c) => map.set(c.day, [...(map.get(c.day) ?? []), c]), new Map())];
const rounds = list => [...new Set(list.map(c => c.title.match(/^(ZIP\d+|REV\d+|Fase \d|Prompt \d+|Master (?:Upgrade|Evolution)|Multiplayer|Video TikTok)/)?.[1]).filter(Boolean))].join(', ') || 'interventi mirati';

const areaText = AREAS.map(([title, test, added, better, fixed, state, stones], i) => `### ${i + 1}. ${title}

- **Introdotto:** ${added}
- **Migliorato:** ${better}
- **Risolto:** ${fixed}
- **Stato:** ${state}
- **Tappe:** ${stones.map(stone).join(', ')}. Commit che toccano l’area: ${touched(test)}.`).join('\n\n');

writeFileSync(new URL('../docs/qa/cronologia-da-aab-1.0.18.md', import.meta.url), `# Che cosa è cambiato dall’AAB Android 1.0.18

Punto di partenza: commit \`${FROM}\`. Punto di arrivo: \`${head}\` sul ramo \`feature/inmobi-integrazione\`. ${all.length} commit. Il documento si rigenera con \`node scripts/cronologia.mjs\`; l’elenco completo riga per riga resta in Git (\`git log ${FROM}..${head}\`).

## Dove si trova ogni cosa

| Dove | Che cosa contiene |
| --- | --- |
| Repository (ramo di lavoro) | tutto ciò che è descritto qui |
| Sito TEST (\`politicando-test\`) | le consegne del ramo, l’ultima del ${TEST.date}: ${TEST.version} |
| Production (sito e Worker) | la versione del ${PRODUCTION.date} (\`${PRODUCTION.version}\`): **nulla di quanto segue** |
| AAB Android distribuibile | 1.0.18 (20), creato dal commit \`${FROM}\`: **nulla di quanto segue** |
| IPA iOS | 1.0.6 (8), codice del commit ${stone('85fca0c0')}: le modifiche successive non ci sono |

## L’AAB di partenza

| Prova | Valore |
| --- | --- |
| File | \`android/app/build/outputs/bundle/release/politicando-1.0.18-20-PRODUCTION.aab\`, 21.041.099 byte, creato il 7/12/2026 alle 12:18 |
| Impronta SHA-256 | \`7e8614cb37cade715d2204d8281c6d31e72db61876fe8debbe772fe3c3c5705f\` |
| Versione dentro il pacchetto | \`versionName 1.0.18\` letto dal manifesto dell’AAB; \`versionCode 20\` nel nome del file e in \`build.gradle\` |
| Contenuto web | i file del gioco nell’AAB sono uguali byte per byte alla cartella \`www/\` del commit \`${FROM}\`; in più solo \`cordova.js\` e \`cordova_plugins.js\`, aggiunti da Capacitor |
| Timbro del gioco | \`20261207-2\`, 384 file |

Non si può stabilire da qui: se la 1.0.18 (20) sia stata distribuita e a chi (serve la Play Console, dove va letto anche il \`versionCode\` più alto caricato); se la iOS 1.0.6 (8) sia stata inviata o approvata (serve App Store Connect). Il repository non ha tag di versione.

## Quanto è cambiato

| Parte | Differenza |
| --- | --- |
| Gioco (\`src/\`) | ${short(['src'])} |
| Worker | ${short(git('ls-files', 'worker*.js').split('\n'))} |
| Motore dei duelli (\`duel/\`) | ${short(['duel'])} |
| Prove (\`scripts/\`) | ${short(['scripts'])} |
| Android | ${short(['android'])} |
| iOS | ${short(['ios'])} |
| Plugin nativi | ${short(['plugins'])} |
| Sorgenti Blender (\`art/\`) | ${short(['art'])} |
| Database | ${migrations.length} migrazioni nuove, solo additive |

Migrazioni: ${migrations.map(n => `\`${n}\``).join(', ')}.

## Funzioni eliminate o sostituite

- La bandiera italiana all’apertura (introdotta e poi tolta) e il deposito automatico dei premi del Pass a fine stagione.
- Il vecchio duello separato: il Multiplayer ha due sole modalità, con le pagine della carriera; le partite già iniziate si finiscono con le loro regole.
- Riquadro «In breve» e grande cerchio nelle pagine; fotografie di sfondo di Home, Account e Salvataggi.
- Premio per il profilo Instagram, spento per le regole di Meta; premio TikTok ancora spento.
- Oggetti «Palazzo» della Cassa Presidenziale: non si trovano più, chi li ha li tiene.

## Area per area

${areaText}

## Tappe principali

| Data | Commit | Tappa |
| --- | --- | --- |
${MILESTONES.map(([sha, what]) => { const c = bySha.get(sha) ?? all.find(x => x.sha.startsWith(sha)); if (!c) throw new Error(`Tappa ${sha} non trovata`); return `| ${c.day} | \`${c.sha}\` | ${what} |`; }).join('\n')}

## Giorno per giorno

| Data | Commit | Dal | Al | Lavori |
| --- | --- | --- | --- | --- |
${days.map(([day, list]) => `| ${day} | ${list.length} | \`${list[0].sha}\` | \`${list.at(-1).sha}\` | ${rounds(list)} |`).join('\n')}

## Tutte le modifiche, commit per commit

Ogni commit compare una volta sola, nell’area indicata dal suo titolo (assegnazione automatica: un commit che tocca più temi sta sotto il primo nominato); ${own.length} aggiornamenti di questo documento sono solo contati.

${appendix}
`);
console.log(`${all.length} commit raggruppati in ${AREAS.length} aree.`);
