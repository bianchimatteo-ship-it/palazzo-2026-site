# Area riservata: come si entra

## In breve

| | TEST | Production |
| --- | --- | --- |
| Indirizzo | https://politicando-test.bianchimatteo657.workers.dev/admin | https://palazzo-2026-site.bianchimatteo657.workers.dev/admin **solo dopo** una nuova pubblicazione con `ADMIN_PAGE="1"`: oggi risponde 404 |
| Prima barriera | password del sito di prova (`TEST_ACCESS_PASSWORD`) | nessuna |
| Accesso | PIN del titolare | PIN del titolare (diverso da quello di TEST) |
| Prima attivazione | **da fare**: manca il secret `ADMIN_SETUP_CODE` | il secret esiste già |

Non ci sono account amministrativi: si entra con un PIN, e il ruolo è uno solo, quello del titolare. Nessun account di gioco, nemmeno il tuo, dà accesso all'area.

## Attivarla su TEST, passo per passo

1. Nel terminale, dalla cartella del progetto:

   ```bash
   npx wrangler@4 secret put ADMIN_SETUP_CODE -c wrangler.test.local.jsonc
   ```

   Alla domanda scrivi un codice lungo scelto da te e conservalo in un gestore di password. Dalla Dashboard: Workers & Pages → `politicando-test` → Settings → Variables and Secrets → Add → tipo **Secret**, nome `ADMIN_SETUP_CODE`.
2. Apri https://politicando-test.bianchimatteo657.workers.dev/admin e inserisci la password del sito di prova.
3. Compare «Accedi». Scrivi il PIN che vuoi usare (da 6 a 64 caratteri, meglio una frase) e il codice di attivazione. Il codice serve solo questa volta.
4. Sei dentro. Le volte successive basta il PIN; la sessione dura 12 ore.

**Come verificare che sia attiva**: in «Stato del servizio» la voce `ADMIN_SETUP_CODE` è «attivo» e nel «Registro delle operazioni» compare «accesso, riuscita». Da una finestra anonima, `/api/admin/session` risponde 401.

## Che cosa si può fare

- **`/admin`**: stato del servizio (che cosa è acceso, senza valori), account e carriere, segnalazioni dei giocatori, registro delle operazioni, cambio del PIN, uscita.
- **Catalogo** (partiti, politici, loghi, cifre delle installazioni): nel gioco, all'indirizzo `/#amministrazione`, con lo stesso PIN. Su Production il gioco non è pubblicato sul web, quindi il catalogo si corregge da TEST o da un ambiente locale.

- **Lavori periodici** (ZIP61): per ognuno degli otto lavori lo stato, l'ultimo giro finito, la durata, quante partite ha guardato e mosso, l'ultimo errore con la sua ora. Significato degli stati in `docs/lavori-periodici.md`. L'ora mostrata è quella della **fine**, non dell'inizio.

## PIN e segreti

| Nome | Dove sta | A che cosa serve |
| --- | --- | --- |
| `ADMIN_SETUP_CODE` | secret del Worker | legare il primo PIN; rientrare se il PIN è perduto |
| `pin-amministratore` | KV `ADMIN_ARCHIVE` | impronta del PIN (PBKDF2, sale casuale). Il PIN non è scritto da nessuna parte |
| `TEST_ACCESS_PASSWORD` | secret del Worker TEST | password del sito di prova |
| `ADMIN_PAGE` | variabile in `wrangler.test*.jsonc` | accende la pagina `/admin` |

- **Cambiare il PIN**: da `/admin`, «Cambia il PIN». Le altre sessioni si chiudono subito.
- **PIN dimenticato**: nel gioco, `/#amministrazione` → sostituzione della credenziale con il codice di attivazione (`docs/admin-credenziale.md`). Se hai perso anche il codice, imposta un nuovo `ADMIN_SETUP_CODE` con il comando qui sopra e usa quello.
- **Password del sito di prova dimenticata**: `npx wrangler@4 secret put TEST_ACCESS_PASSWORD -c wrangler.test.local.jsonc`. Tutte le sessioni del sito si chiudono.
- `TEST_SITE_PASSWORD` esiste tra i secret di TEST ma il codice non lo legge: si può togliere dalla Dashboard.

## Sicurezza

- Tutto è deciso dal server: senza sessione ogni indirizzo dell'area risponde 401. `GET /api/admin` resta pubblico perché è il catalogo corretto che il gioco legge.
- La pagina non vede mai il token: è in un cookie `__Host-pa_admin` HttpOnly, Secure, SameSite=Strict. Una richiesta che cambia qualcosa deve arrivare dalla stessa pagina (origine e intestazione controllate).
- Otto tentativi sbagliati dallo stesso indirizzo bloccano per 15 minuti.
- «Esci» chiude la sessione sul server.
- Il registro conserva per 400 giorni accessi riusciti e rifiutati, uscite, cambi di PIN, pubblicazioni del catalogo, loghi e cifre delle installazioni. Non contiene PIN, token o indirizzi.
- TEST e Production hanno archivi e secret separati: un PIN di TEST non apre Production.

Perché `/admin` dava 404: la pagina non esisteva. L'area era raggiungibile solo dentro il gioco a `/#amministrazione`, e il Worker di Production serve soltanto il portale. Prove: `npm run check:admin-area`, `npm run check:admin-credential`.

## Lingue

La pagina `/admin` è in italiano, inglese, francese, spagnolo e russo. Si apre nella lingua del browser; i collegamenti in alto la cambiano (`/admin?lang=fr`). Le parole sono in `worker-admin-words.js`; `check-admin-area` rifiuta un testo della pagina senza le sue traduzioni.
