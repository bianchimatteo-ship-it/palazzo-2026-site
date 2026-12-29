# Negozio: catalogo, SKU e listino (26/12/2026, REV5)

Il listino qui sotto è **quello indicato dal titolare il 26/12/2026** e sostituisce le proposte precedenti. Nel codice non ce n'è nemmeno uno: quelli mostrati al giocatore arrivano sempre da Google Play o dall'App Store. Un prodotto che lo store non restituisce compare come «non ancora disponibile», senza prezzo e senza pulsante d'acquisto.

I prezzi già registrati nelle Console (tabella del 6/12/2026 in [acquisti-in-app.md](acquisti-in-app.md)) **non sono stati toccati**: dove il listino è diverso serve una modifica del titolare nelle Console. Il file dell'app non contiene prezzi, quindi nemmeno la versione 1.0.18 pubblicata può confermarli: il valore vero si legge solo in Play Console.

## Catalogo

| Prodotto | ID (uguale nei due store, salvo Ad-Free) | Tipo | Ripristino | Già nelle Console (6/12) | Listino REV5 |
|---|---|---|---|---:|---:|
| Guardaroba Presidenziale | `politicando_wardrobe_presidential` | permanente (non consumabile) | sì | 1,99 € | 1,99 € |
| Accessori Politici | `politicando_accessories` | permanente | sì | 0,99 € | 1,49 € |
| Pacchetto Avatar (Guardaroba + Accessori) | `politicando_presidential_bundle` | permanente | sì | 2,49 € | 2,49 € |
| Archivio Plus | `politicando_archive_plus` | permanente | sì | 1,49 € | 1,99 € |
| **Pacchetto Completo** (Avatar + Archivio Plus) | `politicando_complete_bundle` | permanente | sì | **da creare** | 3,99 € |
| **Pacchetto Reazioni** (15) | `politicando_reactions_pack` | permanente | sì | **da creare** | 2,99 € |
| 6.000 fondi | `politicando_funds_6000` | consumabile | no: il credito sta sul server | 0,99 € | 0,99 € |
| 15.000 fondi | `politicando_funds_15000` | consumabile | no | 1,99 € | 1,99 € |
| 40.000 fondi | `politicando_funds_40000` | consumabile | no | 3,99 € | 4,99 € |
| 100.000 fondi | `politicando_funds_100000` | consumabile | no | 6,99 € | 9,99 € |
| Pass Premium della stagione (31 giorni) | `politicando_pass_premium` (Google consumabile; Apple abbonamento senza rinnovo) | una sola stagione, ricomprabile | sì, dall'account | **da creare** | 3,99 € |
| **Monarchia assoluta** | `politicando_mode_monarchia` | permanente | sì, dall'account | **da creare** | 1,49 € |
| **Crisi di regime e colpo di Stato** | `politicando_mode_crisi` | permanente | sì, dall'account | **da creare** | 1,49 € |
| **Le due modalità** («Consigliato») | `politicando_modes_bundle` | permanente, concede entrambi i diritti | sì, dall'account | **da creare** | 2,49 € |
| Ad-Free settimanale | Google `politicando_adfree`/`weekly-vs`; Apple `politicando_adfree_weekly` | abbonamento | sì | 0,69 € | 0,69 € |
| Ad-Free mensile | `monthly`; `politicando_adfree_monthly` | abbonamento | sì | 1,49 € | 1,99 € |
| Ad-Free semestrale | `six-months`; `politicando_adfree_six_months` | abbonamento | sì | 4,99 € | 6,49 € |
| Ad-Free annuale | `yearly`; `politicando_adfree_yearly` | abbonamento | sì | 8,99 € | 11,49 € |
| Cassa Argento | `politicando_chest_argento` | consumabile, **vendita spenta** | no: la cassa sta nel deposito | non creato | 0,99 € |
| Cassa Tricolore | `politicando_chest_tricolore` | consumabile, **vendita spenta** | no | non creato | 1,99 € |
| Cassa Presidenziale | `politicando_chest_presidenziale` | consumabile, **vendita spenta** | no | non creato | 3,49 € |
| **Ruota Premium**, una giornata | `politicando_wheel_day` | consumabile | no: giri e gettoni stanno sul server | **da creare** | 0,99 € |
| **Compra tutto** | `politicando_mega_bundle` | permanente, **vendita spenta** | sì, dall'account | **da creare** | 29,99 € |

**Da cambiare nelle Console, prodotti già esistenti**: Accessori 0,99 → 1,49 €; Archivio Plus 1,49 → 1,99 €; fondi 40.000 3,99 → 4,99 €; fondi 100.000 6,99 → 9,99 €; Ad-Free mensile 1,49 → 1,99 €, semestrale 4,99 → 6,49 €, annuale 8,99 → 11,49 €. Restano uguali Guardaroba, Pacchetto Avatar, fondi 6.000 e 15.000, Ad-Free settimanale.

**Da creare**: Pacchetto Completo, Reazioni, Ruota Premium, Pass Premium, le due modalità e il loro bundle. Le vendite restano chiuse sul Worker finché `PASS_SALES_ENABLED` (con `PASS_ENABLED`) e `MODES_SALES_ENABLED` non valgono `1`. **Da creare solo se il titolare autorizza la vendita**: le tre casse e «Compra tutto».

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

- **Prezzo del listino: 29,99 €.** Non è un numero nel codice: il gioco mostra solo il prezzo restituito dallo store; se lo store non restituisce il prodotto si legge «Non ancora disponibile» e non si può comprare.
- **Confronto**: con il listino, i componenti che hanno un prezzo fanno 41,39 € (Pass 3,99 · giornata Ruota 0,99 · 100.000 fondi 9,99 · un anno Ad-Free 11,49 · Guardaroba 1,99 · Accessori 1,49 · Reazioni 2,99 · casse 0,99 + 1,99 + 3,49 · Archivio Plus 1,99); le due modalità si contano al prezzo del loro bundle (2,49 €), per 43,88 € in tutto. Nel gioco non compaiono né prezzo barrato né risparmio: si potrà mostrare un confronto solo quando ogni componente sarà davvero in vendita a quel prezzo.
- **Pagina** (`src/ui/shop-mega.js`, ZIP61): «Compra tutto» ha una pagina sua nel Negozio, con gli undici contenuti divisi fra «Subito attivo» e «Nel Deposito premi», chi non può comprarlo, le probabilità della Ruota prima del pulsante (quelle delle casse non sono pubblicate: la vendita resta bloccata), lo stato di ogni contenuto dopo la consegna.
- **Consegna** (`worker-bundle.js`): tutto in un solo gruppo di istruzioni D1, o tutto o niente; ripetuta, non assegna due volte. `GET /api/account/bundle` rilegge ogni contenuto dalle sue tabelle.
- **Chi possiede già un componente** (o ha il Pass della stagione, o un Ad-Free in corso) non può comprarlo: non paga due volte.
- **Vendita**: dipende dal prodotto attivo negli store e da `MEGA_SALES_ENABLED` sul Worker, oggi spento. È separato da `CHEST_SALES_ENABLED` e da `MODES_SALE_AUTHORIZED`: accendere il pacchetto non mette in vendita le casse o le modalità da sole.
- **TEST**: `MEGA_TEST_PURCHASES=1` prova l'intera consegna, senza ricevuta e senza riga d'acquisto.

## Pass Premium: quale tipo di acquisto

Il Pass vale per **una** stagione di 31 giorni, non si rinnova e si deve poter ricomprare nella stagione seguente.

| Store | Tipo consigliato | Perché |
|---|---|---|
| Google Play | prodotto singolo **consumabile**, consumato dopo che il server ha registrato il diritto | un prodotto permanente non si può ricomprare; uno consumabile sì ([tipi di prodotto](https://support.google.com/googleplay/android-developer/answer/16431770?hl=en)) |
| App Store | **abbonamento senza rinnovo automatico** | è il tipo che Apple descrive per un accesso a tempo, come un pass stagionale; il ripristino sugli altri dispositivi spetta all'app ([tipi di acquisto](https://developer.apple.com/help/app-store-connect/reference/in-app-purchase-types/)) |

Il ripristino è già risolto dal gioco: il diritto sta sul server, legato all'account e alla stagione (`pass_rights`), e un secondo acquisto nella stessa stagione è rifiutato.

**Identificativo.** Nel codice non esiste ancora un ID del Pass, verificato il 26/12/2026: è voluto, perché una ricevuta per un prodotto non catalogato viene rifiutata dal Worker. Proposta: `politicando_pass_premium`, lo stesso nei due store e per ogni stagione. Va confermato dal titolare **prima** di crearlo, perché un ID usato in una Console non si può più cambiare.

**Che cosa manca prima di venderlo**: creare il prodotto nelle due Console; collegare l'ID al catalogo; insegnare al ponte iOS il tipo «senza rinnovo»; decidere che cosa fare di un pagamento approvato a stagione già chiusa (proposta: rimborso, mai la stagione seguente senza chiederlo). Fino ad allora il pulsante dice «Non ancora in vendita».

## Da fare nelle Console

1. Google Play Console → Monetizzazione → Prodotti singoli: creare `politicando_complete_bundle`, `politicando_reactions_pack` e `politicando_wheel_day` (consumabile), attivarli e dare il prezzo per l'Italia.
2. App Store Connect → Acquisti in-app: gli stessi ID (Completo e Reazioni **non consumabili**, giornata della Ruota **consumabile**), con testo e immagine per la revisione.
3. Aggiornare i prezzi che cambiano rispetto alle Console (elenco sotto la tabella del catalogo).
4. Pubblicare di nuovo il verificatore Google con `billing-verifier/products.json` aggiornato: senza, l'acquisto dei due prodotti nuovi non viene riconosciuto.
5. Togliere `toCreate: true` ai prodotti creati in `src/data/billing-catalog.js`.
6. Provare acquisto, ripristino e rimborso con un account di prova dello store.

## Casse: pronte, non ancora in vendita (27/12/2026)

Contenuti, probabilità, preventivo del server, Paesi esclusi e condizioni sono in [casse-negozio.md](qa/casse-negozio.md). In breve:

- Non ci sono più blocchi nel codice: aprono la vendita solo i prodotti attivi negli store e gli interruttori del Worker (`CHEST_SALES_ENABLED`, `MEGA_SALES_ENABLED`), oggi spenti.
- Le probabilità stanno solo nel pannello «Informazioni e probabilità» e compaiono sempre prima di un pagamento.
- `billing-verifier/products.json` ora contiene anche le tre casse e «Compra tutto»: il verificatore Google va **ripubblicato**, altrimenti un acquisto vero viene rifiutato.
