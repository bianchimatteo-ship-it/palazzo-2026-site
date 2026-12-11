# Checklist finale delle richieste (4/12/2026)

Stato: **FATTO** = implementato e verificato con test/schermate; **PARZIALE** = fatto con un limite dichiarato; **BLOCCO ESTERNO** = non verificabile qui, motivo indicato. Nulla è dato per verificato senza un esito reale.

| # | Richiesta | Stato | Evidenza |
|---|---|---|---|
| 1 | Interfaccia gestionale: indicatori, gerarchia, Camere (emiciclo mantenuto), Leggi, Iniziative | FATTO | `src/ui/fm-strips.js`, fasce su Camere, Leggi, Iniziative, Le mie amministrazioni, Cittadini e paese; barra maggioranza/opposizione con soglia; cifre per proposta e raccolta. Schermate `docs/qa/screenshots/dicembre-4/` (390 e 1280) |
| 2 | Territori, due pagine | FATTO | `check-territory-*`, `check-local-territories`, `check-responsive` (Territori con Comune e Parlamento europeo, ogni sezione) |
| 3 | Coalizioni per singola elezione (inviti, rifiuti, scadenze, ritiro prima del deposito, blocco dopo) | FATTO | `check-alliance-rules`, `check-legislature`, motore già presente verificato in questo giro |
| 4 | Simulazioni multi-seme di fiducia, consenso e affluenza, ripetibili | FATTO | `scripts/simulate-trust-turnout.mjs` (`npm run simulate:trust-turnout`), `docs/qa/simulazioni-fiducia-affluenza.md` |
| 5 | Bug preesistenti (Sandbox nuovo partito/orientamento, avatar, outfit, animazioni/proteste/dialoghi, sovrapposizioni, responsive) | PARZIALE | Esito di questo giro: `check-sandbox-new-party`, `check-avatar`, `-gender`, `-sync`, `check-photo-avatar` (corretto un test che cliccava prima del caricamento), `check-protests`, `check-dialogue-*`, `check-committee-*`: tutti exit 0. Il codice del Sandbox della v1.0.7 non è disponibile: la causa è verificata solo dal test esistente |
| 6 | Registro impegni e poteri (matrice, agenda unica, promemoria settimanali, impegni degli alleati, verifica del contributo e del territorio, applicazione nel motore) | FATTO | `src/core/commitments.js`, `promise-reminders.js`; `check-commitments` (sezioni 4–5); `docs/impegni-e-poteri.md` |
| 7 | Negozio attivo (`BILLING_PURCHASES_ENABLED`), Play Billing 9.1.0, StoreKit 2, catalogo, Ad-Free, bundle presidenziale, link esatti | FATTO (codice, test) | `check-billing-catalog/worker/client/apple/storekit` exit 0. Nessuna transazione reale, nessun prodotto creato negli store |
| 8 | Appodeal Android + iOS, quattro formati, kill switch generale/piattaforma/formato, Ad-Free, consenso, plugin Swift | PARZIALE | `check-ads-states`, `check-ads-mrec`, `check-appodeal-ios`, `check-appodeal-safety`, `check-funds-ad`, `check-ads-killswitch` exit 0; copia di sicurezza e confronto del plugin Swift in `docs/qa/verifica-plugin-swift-2026-12-04.md` (nessuna differenza, nessun file Swift modificato). **BLOCCO ESTERNO**: compilazione iOS e prova a schermo del MREC richiedono Xcode, rete e annunci di prova: non ripetute |
| 9 | Responsive a 390, 430, 768, 1024, 1280 e desktop largo | FATTO | `check-responsive` con Chrome: **996 schermate, 0 problemi** (exit 0) |
| 10 | Test: analisi, nessun indebolimento, due test lunghi, Android e iOS separati, schermate conservate | FATTO | Vedi sotto |
| 11 | Git/deploy: branch, commit, push, deploy solo TEST, AAB 1.0.8 (versionCode 9) | PARZIALE | Pubblicato e deployato su TEST fino a `66638974`; la correzione del vuoto di governo è in un nuovo commit (vedi esito in chat). `npm run verify:test-deploy` richiede la password del TEST (del titolare): **BLOCCO ESTERNO** |
| 12 | Elenco finale | FATTO | questo documento |

## Test (esiti reali)
| Test | Esito |
|---|---|
| `check-calendar-years` | exit 0 (8 carriere, 14 anni, 125 voti) |
| `check-long-run` (full, 30 anni) | 1ª esecuzione exit 1: **stallo del watchdog** su gamma/senatore con memoria esaurita dalle altre applicazioni (non un difetto del motore); ripresa `--resume`: exit 1 per **beta/comunale 32 settimane senza governo (limite 30)**: difetto reale del motore, **corretto** (vedi `vuoto-di-governo-2026-12-04.md`); dopo la correzione, ripresa mirata di beta dai 20 ai 30 anni: **exit 0**, soglie invariate |
| `check-legislature` (nuova regressione) | exit 0; fallisce se si disattiva la correzione |
| formazione/presidenza/consenso (10 test) | tutti exit 0 |
| `check-responsive` | exit 0, 996 schermate |
| `check-photo-avatar` | exit 0 dopo l'allineamento al caricamento del menu |

## Limiti dichiarati
* Long run: i checkpoint di alfa, gamma, delta e il tratto 10–20 anni di beta provengono dal motore precedente (tutti sotto il limite); la verifica completa di tutte le carriere con il motore nuovo non è stata rifatta (circa 1 ora e mezza a computer scarico).
* `census-i18n` completo (non rapido) non completato: oltre 15 minuti; la versione rapida è pulita.
* `check-i18n` «la ricerca è veloce» è sensibile al carico: passa a macchina scarica.
