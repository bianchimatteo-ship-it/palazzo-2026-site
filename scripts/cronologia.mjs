// The list of the changes since the last Android package (docs/qa/cronologia-da-aab-1.0.18.md): one line for each commit after the one whose files are in the package, with the areas read from the files it really touched.
// The words around the table live here; run it again when there are new commits.       node scripts/cronologia.mjs [--from=dec46506]
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
const FROM = process.argv.find(a => a.startsWith('--from='))?.slice(7) ?? 'dec46506', git = (...a) => execFileSync('git', a, { encoding: 'utf8', maxBuffer: 1 << 28 });
const AREAS = [['Database', /^migrations\//], ['Multiplayer', /worker-(mp|multi)|^duel\/|src\/ui\/(mp-|multiplayer|duel)|src\/multiplayer\.css|src\/match\.css|match-(rules|guest|debate)|club-rules/], ['Acquisti e Negozio', /worker-(billing|bundle|promo)|billing|src\/ui\/shop|src\/shop|payment-provider/], ['Casse, Ruota, ricompense', /worker-(chest|rewards|wheel)|chest|wheel|reward|deposit/], ['Pass e stagioni', /worker-pass|pass-season|hub-pass|season/], ['Pubblicità', /\/ads?[-/.]|appodeal|inmobi|mrec|rewarded/i], ['Account e salvataggi', /account|session|cloud|save|worker-profile|src\/saves/], ['Notifiche', /push|notif/], ['Lingue', /i18n/], ['Social', /politigram|facepolis|social/], ['Scene, avatar e immagini', /src\/art\/|^art\/|scene|avatar|portrait/], ['Android', /^android\//], ['iOS', /^ios\//], ['Plugin nativi', /^plugins\//], ['Documenti legali', /privacy|termini|terms|legale/], ['Worker e configurazione', /^worker|wrangler|capacitor\.config|^sw\.js/], ['Motore di gioco', /^src\/(core|data)\//], ['Interfaccia', /^src\/(ui|.*\.css)|^src\/main|^index\.html/], ['Prove', /^scripts\//], ['Documentazione', /^docs\//], ['Pacchetto web generato', /^(www|portal)\//]];
const areasOf = files => { const count = new Map(); for (const f of files) { const hit = AREAS.find(([, test]) => test.test(f)); if (hit) count.set(hit[0], (count.get(hit[0]) ?? 0) + 1); } const all = [...count].sort((a, b) => b[1] - a[1]).map(([name]) => name), real = all.filter(name => !['Pacchetto web generato', 'Prove', 'Documentazione'].includes(name)); return (real.length ? real : all); };
const list = git('log', '--reverse', '--format=%h%x09%ad%x09%s', '--date=format:%d/%m/%Y %H:%M', `${FROM}..HEAD`).trim().split('\n').map(line => line.split('\t')), cell = s => s.replace(/\|/g, '/');
const rows = list.map(([hash, when, title]) => { const files = git('show', '--name-only', '--format=', hash).trim().split('\n').filter(Boolean), db = files.filter(f => f.startsWith('migrations/') && f.endsWith('.sql')).map(f => f.slice(11, 15)), areas = areasOf(files);
  return `| ${when} | \`${hash}\` | ${areas.slice(0, 5).join(', ')}${areas.length > 5 ? ` e altre ${areas.length - 5}` : ''} | ${cell(title)}${db.length ? `. Migrazioni ${db.join(', ')}` : ''} (${files.length} file) | ${/^iOS/.test(title) ? 'Codice della versione iOS 1.0.6 (8): se sia stata inviata o approvata non risulta dal repository' : /docs|rapporto|Document|cronologia/i.test(title) && areas[0] === 'Documentazione' ? 'Solo repository' : /^Video TikTok/.test(title) || areas.every(a => a === 'Scene, avatar e immagini') && files.every(f => /^(art|docs)\//.test(f)) ? 'Solo repository: non fa parte del gioco' : 'Ramo di lavoro e TEST. Non è nell’AAB 1.0.18' } |`; });
const stat = path => git('diff', '--shortstat', `${FROM}..HEAD`, '--', ...[].concat(path)).trim() || 'nessuna modifica', short = path => stat(path).replace(/ files? changed/, ' file').replace(/ insertions?\(\+\)/, ' righe aggiunte').replace(/ deletions?\(-\)/, ' tolte');
const head = git('rev-parse', '--short', 'HEAD').trim(), news = git('diff', '--name-status', `${FROM}..HEAD`, '--', 'migrations').trim().split('\n').map(l => l.split('\t')[1].slice(11));
writeFileSync(new URL('../docs/qa/cronologia-da-aab-1.0.18.md', import.meta.url), `# Che cosa è cambiato dall'AAB Android 1.0.18

Punto di partenza: commit \`${FROM}\`. Punto di arrivo: \`${head}\` sul ramo \`feature/inmobi-integrazione\`. ${list.length} commit. La tabella si rigenera con \`node scripts/cronologia.mjs\`; i risultati delle prove sono in \`test-finali-pubblicazione.md\`.

## Da quale codice è nato l'AAB

| Prova | Valore |
| --- | --- |
| File | \`android/app/build/outputs/bundle/release/politicando-1.0.18-20-PRODUCTION.aab\`, 21.041.099 byte, creato il 7/12/2026 alle 12:18 |
| Impronta SHA-256 | \`7e8614cb37cade715d2204d8281c6d31e72db61876fe8debbe772fe3c3c5705f\` |
| Versione dentro il pacchetto | \`versionName 1.0.18\` letto dal manifesto dell'AAB; \`versionCode 20\` nel nome del file e in \`build.gradle\` |
| Contenuto web | I file del gioco nell'AAB sono uguali byte per byte alla cartella \`www/\` del commit \`dec46506\` (7/12/2026 12:18:24, «Android: versionCode 20, versionName 1.0.18»). In più ci sono solo \`cordova.js\` e \`cordova_plugins.js\`, aggiunti da Capacitor |
| Timbro del gioco | \`20261207-2\`, 384 file |

La corrispondenza fra AAB e commit è quindi verificata sul file, non dedotta dalle date.

## Che cosa non si può stabilire da qui

- Se la 1.0.18 (20) sia stata davvero distribuita, a chi e in quale data: serve la Play Console. Il commit dice che il codice 19 risultava già usato su Google Play; è l'unica traccia.
- Il \`versionCode\` più alto già caricato: va letto nella Play Console prima del prossimo AAB.
- Se la build iOS 1.0.6 (8) sia stata inviata o approvata: serve App Store Connect.
- Il repository non ha tag di versione, quindi nessuna pubblicazione è segnata in Git.

## Stato di pubblicazione

- **Production** (sito e Worker): l'ultima versione risulta del 7/12/2026 (\`393bff42-ef48-46f4-9b7d-da75aa9cae0a\`). Nessun commit successivo vi è stato pubblicato da questo ramo.
- **TEST** (\`politicando-test\`): riceve le consegne del ramo; ogni rapporto \`consegna-*.md\` riporta la versione pubblicata.
- **App Android e iOS**: nessun pacchetto creato dopo la 1.0.18 e la 1.0.6. Tutto ciò che segue non è nelle app dei giocatori.

## Quanto è cambiato

| Parte | Differenza |
| --- | --- |
| Gioco (\`src/\`) | ${short('src')} |
| Worker | ${short(git('ls-files', 'worker*.js').trim().split('\n'))} |
| Motore dei duelli (\`duel/\`) | ${short('duel')} |
| Prove (\`scripts/\`) | ${short('scripts')} |
| Android | ${short('android')} |
| iOS | ${short('ios')} |
| Plugin nativi | ${short('plugins')} |
| Sorgenti Blender (\`art/\`) | ${short('art')} |
| Database | ${news.length} migrazioni nuove: ${news.map(n => `\`${n}\``).join(', ')} |

## Che cosa è cambiato, area per area

### Funzioni nuove
- **Multiplayer** (non esisteva nella 1.0.18): partite asincrone e Live, contro persone o contro l'IA, a due o due contro due; carriera completa con lo stesso motore; amici, chat, reazioni, tornei, classifiche, statistiche, spettatori.
- **Club**: ruoli, inviti, ricerca, sfide interne, tornei, regolamento, logo, stagioni con premi ai primi dieci club.
- **Politicando Pass**: 30 livelli, percorso gratuito e Premium, missioni, stagioni con storico.
- **Deposito premi, casse, Ruota della Fortuna**, promozione del giorno.
- **Profilo pubblico** con stanze, cornici, titoli, medaglie, ingressi e scene di vittoria.
- **Politigram e Facepolis**, scene del Paese e delle istituzioni, notte elettorale rinnovata.
- **Francese, spagnolo e russo**, oltre all'inglese completato.
- Area riservata \`/admin\` e sito di prova con Test Lab.

### Funzioni eliminate o sostituite
- Il vecchio duello separato: il Multiplayer ha due sole modalità, con le pagine della carriera. Le partite già iniziate si finiscono con le loro regole.
- Riquadro «In breve» e grande cerchio nelle pagine; fotografie di sfondo della Home, dell'Account e dei Salvataggi.
- Premio per il profilo Instagram, spento per le regole di Meta; premio TikTok ancora spento.
- Oggetti «Palazzo» della Cassa Presidenziale: non si trovano più, chi li ha li tiene.

### Gioco e modalità
- Leggi con tutto l'iter (commissione, emendamenti, Aula, attuazione), promesse che diventano leggi, primarie, congressi, coalizioni per tipo di voto, percorso da indipendente, mandati e calendario reali.
- Sondaggi per tipo di elezione, anche comunali; campagna con sala operativa; trattative con controproposte.
- Modalità alternative (monarchie, regimi, crisi, rivoluzione) con regole, pagine e scene proprie.
- Finanze, Organizzazione, Segreteria, Persone, Territori, Diplomazia, Vita personale ridisegnate e ampliate.

### Negozio, acquisti, pubblicità
- Negozio ridisegnato con prova dell'avatar. Prodotti aggiunti nel codice: \`politicando_complete_bundle\`, \`politicando_reactions_pack\`, \`politicando_wheel_day\`, \`politicando_mega_bundle\` e le tre casse. **I prezzi non sono mai nel codice.** Le vendite nuove sono spente: [negozio-catalogo-prezzi.md](../negozio-catalogo-prezzi.md), [casse-negozio.md](casse-negozio.md).
- Ogni acquisto si accredita a una sola carriera e una volta sola; rimborsi e ripristino su tutti i diritti.
- Annunci: caricamento anticipato, banner e MREC mai insieme, nessun annuncio automatico durante partite, scene e casse; Ad-Free spegne tutti i formati automatici, i video volontari restano.

### Grafica, avvio e navigazione
- Tavolozza originale (antracite, oro, verde istituzionale), schede e grafici interattivi, dialoghi una battuta alla volta, immagini e scene fatte con Blender.
- Schermata iniziale: salone con le colonne e, dalla REV7, la bandiera italiana in tessuto che scopre la Home. Nessun lampo bianco nell'app.
- Tutorial a 22 passi, guida in 14 capitoli, Impostazioni a gruppi. Tocco che risponde in un fotogramma, solo la pagina aperta viene costruita.

### Dati, server, compatibilità
- Migrazioni da 0013 in poi, solo aggiunte: nessuna tabella o colonna tolta. Percorso unico con backup in [d1-migrazioni.md](../d1-migrazioni.md).
- Salvataggi con cronologia di recupero, copie online e nomi; carriere di trent'anni più leggere; le carriere vecchie si aprono e ricevono i campi nuovi.
- Due giri automatici in più (ogni 15 minuti e ogni minuto), oggi attivi solo su TEST.

### Sicurezza, privacy, regole
- Sessione nel deposito sicuro del telefono (Keychain, Keystore), con rotazione e revoca. Diritti, premi, estrazioni e progressi decisi dal server.
- Chat e club con filtro, blocco, segnalazione e ore di silenzio; loghi e immagini controllati dal server.
- Informativa e termini aggiornati per Multiplayer, chat, club, casse e notifiche. Casse a pagamento chiuse in Brasile e Belgio, probabilità dichiarate prima di ogni pagamento.

### Android e iOS
- Android: \`versionCode\` e \`versionName\` non sono stati cambiati (20, 1.0.18). Dopo l'AAB: regole di backup, colore di avvio, plugin degli annunci e degli acquisti.
- iOS: 1.0.6 (8), sessione nel Keychain, StoreKit 2 con aggiornamenti in arrivo.

### Prove introdotte
Le prove automatiche sono passate a oltre seicento programmi. Risultati dell'ultima corsa: [test-finali-pubblicazione.md](test-finali-pubblicazione.md). Quelle precedenti sono nei rapporti \`consegna-*.md\`.

## Tutti i commit

«Area» viene dai file toccati, dalla più alla meno coinvolta. I commit «www rigenerata» contengono solo il pacchetto web prodotto dalle sorgenti.

| Data | Commit | Area | Modifiche apportate | Stato di pubblicazione |
| ---- | ------ | ---- | ------------------- | ---------------------- |
${rows.join('\n')}
`);
console.log(`${list.length} commit scritti.`);
