# Audit delle modalità alternative della carriera normale

Data: 25/12/2026 (ZIP61). Codice esaminato: `src/core/game-modes.js`, `regime-engine.js`, `regime-forms.js`, `regime-lands.js`, `regime-people.js`, `mode-matrix.js`, `src/data/mode-access.js`, `src/data/simulation/regime-events.js`, `src/ui/regime-view.js`, `regime-people-view.js`, `power-home.js`.

## Le modalità presenti

| Scenario | Forma iniziale | Ruoli che si possono scegliere | Accesso |
|---|---|---|---|
| Monarchia costituzionale | `monarchia-costituzionale` | dirigente, Sovrano, erede, consigliere, oppositore | libero |
| Monarchia assoluta | `monarchia-assoluta` | Sovrano, erede, consigliere, oppositore | diritto `mode_monarchia` |
| Dittatura | `dittatura` | vertice, gerarca, oppositore | libero |
| Regime autoritario | `regime-autoritario` | vertice, dirigente del regime, oppositore | libero |
| Crisi di regime e colpo di Stato | `repubblica-in-crisi` | parlamentare, Presidente della Repubblica, ufficiale, oppositore | diritto `mode_crisi` |

Forme raggiunte giocando: giunta militare, ordine costituzionale ripristinato, transizione democratica, Repubblica. Non esistono altri scenari nel codice. La vendita dei due diritti resta spenta (`MODES_SALE_AUTHORIZED = false`).

Le vere istituzioni di ogni forma sono in `FORM_INSTITUTIONS`: la dittatura non ha partiti liberi né elezioni, il regime autoritario ha solo consultazioni controllate, la monarchia costituzionale conserva Parlamento, Governo, partiti ed elezioni. Nessuna modalità è una copia della Repubblica: ognuna ha un indicatore proprio (Terzietà della Corona, Cassa reale, Culto del Capo, Facciata democratica, Tenuta costituzionale, Coesione della giunta), mosse che esistono solo lì e organizzazioni proprie.

## Come è stato fatto

1. **Motore, simulazione larga**: 19 coppie scenario/ruolo × 2 stili (chi non risponde mai, chi gioca) × 60 carriere × 260 settimane: 2.280 carriere. Nessuna decisione resta aperta oltre la sua scadenza, tutti gli indicatori restano tra 0 e 100. Chi non risponde mai non blocca la partita: decide lo staff o il vertice.
2. **Motore reale completo** (`scripts/audit-modes.mjs`): ogni ruolo per 17 settimane e ogni scenario per 260 settimane, con salvataggio e riapertura a metà. Tutte le 24 partite senza segnalazioni: mai meno di 20 scelte disponibili in una settimana, al massimo 6 settimane senza novità dal regime.
3. **Percorso intero** (`scripts/check-alternative-modes.mjs`, nuovo): creazione, 12 settimane, decisioni, azioni con il costo dichiarato, conti, partiti rivali, pagine coerenti con la forma, salvataggio, riapertura, prosecuzione, conclusione della carriera, rifiuto nel Multiplayer. 126 verifiche superate.
4. **Schermate reali nel browser**: tutte le pagine del menu aperte in ogni scenario a 1280 e 390 px. Nessun errore di pagina, nessun valore rotto, nessuno straripamento.

## Come finiscono

Su 260 settimane, con chi gioca: dalla crisi si torna alla Repubblica in quattro partite su cinque; dalla dittatura e dal regime autoritario si arriva alla transizione in circa due su tre; la monarchia costituzionale è stabile; la monarchia assoluta si divide tra Corona che resta, Costituzione e giunta. L'erede arriva al trono in circa tre partite su quattro nella monarchia costituzionale. Sono esiti diversi, con cause diverse: nessuna modalità ha un solo finale.

## Difetti trovati e corretti

| Dove | Che cosa succedeva | Correzione | Prova |
|---|---|---|---|
| `src/ui/app.js`, pagina `quirinale` | nella Monarchia costituzionale «La Corona» mostrava il Presidente della Repubblica, le regole della sua elezione e «Il tuo nome al Quirinale» | la pagina mostra il Sovrano, l'erede, i poteri del ruolo e la tenuta del regime | browser, 1280 e 390 |
| `src/core/career-overview.js` | il percorso proponeva «Eleggibile al Quirinale» sotto una Corona | il percorso esiste solo dove c'è un Presidente da eleggere (`formHasPresident`) | `check-alternative-modes` |
| `src/ui/elections-hub.js` | scheda «Quirinale» tra le elezioni del Regno | scheda tolta solo in quella forma | `check-alternative-modes`, browser |
| `src/core/agenda-engine.js` | l'agenda annunciava la corsa al Quirinale e il semestre bianco del Presidente | scadenze escluse sotto la Corona | `check-alternative-modes` |
| `src/core/roles.js` | tra i poteri mancanti comparivano quelli del Presidente della Repubblica | elencati solo dove quella carica esiste | `check-alternative-modes` |
| `src/core/store.js`, `game-modes.js` (`crownText`), `national-view.js`, `diplomacy-view.js` | formazione del Governo, incarico, scioglimento e trattati nominavano il Presidente della Repubblica | nominano il Sovrano; i testi della Repubblica non cambiano | `check-alternative-modes` |
| `src/ui/mp-back.js` | uscendo dal Multiplayer con un indirizzo o un collegamento si finiva sempre sulla Panoramica | un altro indirizzo non è più letto come «indietro» | browser |

## Segnalazioni non confermate

- Colpo di Stato che resta «in corso» senza fine: già corretto in precedenza, non si ripresenta (0 casi su 2.280).
- Modalità alternative scelte da un Multiplayer: il server rifiuta la richiesta (`matchConfig`), provato con ogni scenario e con stanze salvate prima della modifica.

## Che cosa resta fuori

- I due scenari a pagamento non si comprano: servono i prodotti negli store e l'autorizzazione del titolare.
- Le traduzioni in francese, spagnolo e russo non sono state lette da madrelingua.
