# Negozio: catalogo, SKU e prezzi proposti (24/12/2026)

I prezzi qui sotto sono **proposte del titolare**. Nel codice non ce n'è nemmeno uno: quelli mostrati al giocatore arrivano sempre da Google Play o dall'App Store. Un prodotto che lo store non restituisce compare come «non ancora disponibile», senza prezzo e senza pulsante d'acquisto.

I prezzi già registrati nelle Console (tabella del 6/12/2026 in [acquisti-in-app.md](acquisti-in-app.md)) **non sono stati toccati**: dove la proposta è diversa serve una modifica nelle Console.

## Catalogo

| Prodotto | ID (uguale nei due store, salvo Ad-Free) | Tipo | Ripristino | Già nelle Console | Proposto ora |
|---|---|---|---|---:|---:|
| Guardaroba Presidenziale | `politicando_wardrobe_presidential` | permanente (non consumabile) | sì | 1,99 € | 1,99 € |
| Accessori Politici | `politicando_accessories` | permanente | sì | 0,99 € | 1,49 € |
| Pacchetto Avatar (Guardaroba + Accessori) | `politicando_presidential_bundle` | permanente | sì | 2,49 € | 2,49 € |
| Archivio Plus | `politicando_archive_plus` | permanente | sì | 1,49 € | 1,99 € |
| **Pacchetto Completo** (Avatar + Archivio Plus) | `politicando_complete_bundle` | permanente | sì | **da creare** | 3,99 € |
| **Pacchetto Reazioni** (15) | `politicando_reactions_pack` | permanente | sì | **da creare** | 2,99 € (*) |
| 6.000 fondi | `politicando_funds_6000` | consumabile | no: il credito sta sul server | 0,99 € | 0,99 € |
| 15.000 fondi | `politicando_funds_15000` | consumabile | no | 1,99 € | 1,99 € |
| 40.000 fondi | `politicando_funds_40000` | consumabile | no | 3,99 € | 4,99 € |
| 100.000 fondi | `politicando_funds_100000` | consumabile | no | 6,99 € | 9,99 € |
| Pass Premium della stagione (31 giorni) | nessuno: da decidere, vedi sotto | acquisto per una sola stagione | sì, dall'account | da creare | 3,99 € |
| Ad-Free settimanale | Google `politicando_adfree`/`weekly-vs`; Apple `politicando_adfree_weekly` | abbonamento | sì | 0,69 € | 0,99 € |
| Ad-Free mensile | `monthly`; `politicando_adfree_monthly` | abbonamento | sì | 1,49 € | 2,49 € |
| Ad-Free semestrale | `six-months`; `politicando_adfree_six_months` | abbonamento | sì | 4,99 € | 11,99 € |
| Ad-Free annuale | `yearly`; `politicando_adfree_yearly` | abbonamento | sì | 8,99 € | 19,99 € |
| Cassa Argento | `politicando_chest_argento` | consumabile, **vendita spenta** | no: la cassa sta nel deposito | non creato | 0,99 €, indicativo |
| Cassa Tricolore | `politicando_chest_tricolore` | consumabile, **vendita spenta** | no | non creato | 2,49 €, indicativo |
| Cassa Presidenziale | `politicando_chest_presidenziale` | consumabile, **vendita spenta** | no | non creato | 3,99 €, indicativo |
| **Ruota Premium**, una giornata | `politicando_wheel_day` | consumabile | no: giri e gettoni stanno sul server | **da creare** | 0,99 € |
| **Compra tutto** | `politicando_mega_bundle` | permanente, **vendita spenta** | sì, dall'account | **da creare** | 34,99 €, proposta: vedi sotto |

(*) La richiesta riporta due prezzi per le reazioni: 1,49 € nel testo e 2,99 € nella tabella. Qui c'è quello della tabella: lo sceglie il titolare quando crea il prodotto.

Un aumento di Ad-Free riguarda anche chi è già abbonato: nelle Console si decide se mantenere il vecchio prezzo per loro o chiedere il consenso previsto dallo store.

## Che cosa assegna ogni acquisto

- **Un solo catalogo** (`src/data/billing-catalog.js`), letto dal gioco, dal Worker e dal verificatore Google.
- Il **Pacchetto Completo** non ha contenuti suoi: assegna `wardrobe_presidential`, `accessories` e `archive_plus`, gli stessi diritti dei prodotti singoli.
- **Ripetizione**: la stessa ricevuta verificata più volte lascia una sola riga d'acquisto e gli stessi diritti.
- **Rimborso o revoca**: ogni diritto si spegne solo se nessun altro acquisto valido lo copre. Chi ha il Pacchetto Completo rimborsato ma anche il Guardaroba comprato da solo tiene il Guardaroba. I salvataggi non si cancellano mai.
- **Mai pagare due volte**: chi possiede già una parte di un pacchetto non può comprarlo; il Negozio porta al prodotto che manca. Con il Pacchetto Avatar viene proposto Archivio Plus, con Archivio Plus il Pacchetto Avatar. Nessun prezzo «su misura».
- **Reazioni**: il diritto è controllato dal server a ogni invio, in chat e in partita. Le otto di prima restano com'erano: quattro di tutti, due del Pass gratuito, due del Premium.
- Nessun prodotto dà vantaggi nelle partite competitive.

## «Compra tutto»: contenuto, prezzo, vendita

`politicando_mega_bundle` è diverso da `politicando_complete_bundle`. Contiene: Pass Premium della Stagione 1, un gettone per una giornata di Ruota Premium, 100.000 € di fondi personali, un anno di Ad-Free, Guardaroba e Accessori, Pacchetto Reazioni, una cassa Argento, una Tricolore e una Presidenziale, Archivio Plus, Monarchia assoluta, Crisi di regime.

- **Prezzo proposto: 34,99 €** (ZIP61). È una proposta da creare e confermare nelle Console, non un numero nel codice: il gioco mostra solo il prezzo restituito dallo store; se lo store non restituisce il prodotto si legge «Non ancora disponibile» e non si può comprare.
- **Ancora da decidere** (REV4): 29,99 € o 34,99 €. Nessuno dei due è approvato. Lo stesso vale per il Pacchetto Reazioni, che nei documenti compare sia a 1,49 € sia a 2,99 €.
- **Confronto**: con i prezzi proposti qui sopra i componenti fanno circa 49,90 €. Più della metà non esiste ancora negli store o ha un prezzo solo proposto (Pass, reazioni, giornata della ruota, casse, modalità): perciò nel gioco non compaiono né prezzo barrato né risparmio. Si potrà mostrare un confronto solo quando ogni componente avrà un prezzo vero e il prodotto sarà in vendita.
- **Pagina** (`src/ui/shop-mega.js`, ZIP61): «Compra tutto» ha una pagina sua nel Negozio, con gli undici contenuti divisi fra «Subito attivo» e «Nel Deposito premi», chi non può comprarlo, le probabilità delle casse e della Ruota prima del pulsante, lo stato di ogni contenuto dopo la consegna.
- **Consegna** (`worker-bundle.js`): tutto in un solo gruppo di istruzioni D1, o tutto o niente; ripetuta, non assegna due volte. `GET /api/account/bundle` rilegge ogni contenuto dalle sue tabelle.
- **Chi possiede già un componente** (o ha il Pass della stagione, o un Ad-Free in corso) non può comprarlo: non paga due volte.
- **Vendita**: dipende da `MEGA_SALE_AUTHORIZED` nel catalogo e da `MEGA_SALES_ENABLED` sul Worker, entrambe spente. Sono separate da `CHEST_SALE_AUTHORIZED` e `MODES_SALE_AUTHORIZED`, che restano come prima: accendere il pacchetto non mette in vendita le casse o le modalità da sole.
- **TEST**: `MEGA_TEST_PURCHASES=1` prova l'intera consegna, senza ricevuta e senza riga d'acquisto.

## Pass Premium: quale tipo di acquisto

Il Pass vale per **una** stagione di 31 giorni, non si rinnova e si deve poter ricomprare nella stagione seguente.

| Store | Tipo consigliato | Perché |
|---|---|---|
| Google Play | prodotto singolo **consumabile**, consumato dopo che il server ha registrato il diritto | un prodotto permanente non si può ricomprare; uno consumabile sì ([tipi di prodotto](https://support.google.com/googleplay/android-developer/answer/16431770?hl=en)) |
| App Store | **abbonamento senza rinnovo automatico** | è il tipo che Apple descrive per un accesso a tempo, come un pass stagionale; il ripristino sugli altri dispositivi spetta all'app ([tipi di acquisto](https://developer.apple.com/help/app-store-connect/reference/in-app-purchase-types/)) |

Il ripristino è già risolto dal gioco: il diritto sta sul server, legato all'account e alla stagione (`pass_rights`), e un secondo acquisto nella stessa stagione è rifiutato.

**Che cosa manca prima di venderlo**: creare il prodotto nelle due Console; collegare l'ID al catalogo; insegnare al ponte iOS il tipo «senza rinnovo»; decidere che cosa fare di un pagamento approvato a stagione già chiusa (proposta: rimborso, mai la stagione seguente senza chiederlo). Fino ad allora il pulsante dice «Non ancora in vendita».

## Da fare nelle Console

1. Google Play Console → Monetizzazione → Prodotti singoli: creare `politicando_complete_bundle`, `politicando_reactions_pack` e `politicando_wheel_day` (consumabile), attivarli e dare il prezzo per l'Italia.
2. App Store Connect → Acquisti in-app: gli stessi due ID, tipo **non consumabile**, con testo e immagine per la revisione.
3. Aggiornare i prezzi che cambiano rispetto alle Console.
4. Pubblicare di nuovo il verificatore Google con `billing-verifier/products.json` aggiornato: senza, l'acquisto dei due prodotti nuovi non viene riconosciuto.
5. Togliere `toCreate: true` ai due prodotti in `src/data/billing-catalog.js`.
6. Provare acquisto, ripristino e rimborso con un account di prova dello store.

## Casse: restano non in vendita

`CHEST_SALE_AUTHORIZED=false`, `CHEST_SALES_ENABLED` spento, `CHEST_TEST_PURCHASES` solo in TEST. Prima di qualsiasi vendita servono autorizzazione del titolare, prodotti negli store, probabilità dichiarate, questionario sull'età, elenco dei Paesi e verifica legale: vedi [casse-negozio.md](qa/casse-negozio.md).

Le modalità Monarchia e Crisi della Repubblica restano acquisti separati, senza ID e senza prezzo.

## Dove compaiono le probabilità (REV4)

Pagine generali, schede delle casse e anteprime del Pass dicono **che cosa** può uscire, senza percentuali. Le percentuali di ogni premio compaiono nel riepilogo che si apre subito prima del pagamento (`src/ui/wheel-odds.js`): senza quel riepilogo lo store non si apre, e se le probabilità non arrivano dal server l'acquisto si ferma. Vale per casse, giornata Premium della Ruota, Pass Premium (cassa del livello 18) e «Compra tutto».

Le regole degli store lo chiedono: [Google Play, pagamenti](https://support.google.com/googleplay/android-developer/answer/9858738), [App Store, 3.1.1](https://developer.apple.com/app-store/review/guidelines/).
