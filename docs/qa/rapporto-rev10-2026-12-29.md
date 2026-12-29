# REV10 — rapporto del 29/12/2026

Commit `47936326` sul ramo `feature/inmobi-integrazione`. Sito TEST: `56041653-6724-4be9-8c05-5eb801003814` (precedente: `6503e3a4-4b1c-44b7-b604-d581da460555`). Production e `main` non toccati.

## Che cosa è cambiato

| Richiesta | Esito |
| --- | --- |
| Gran Gala del Palazzo | di nuovo nelle Casse (oggetto e parti). I cinque oggetti «Colle» hanno ora il 40% ciascuno (prima quattro al 50%) |
| Fondi | quattro icone con monete in proporzione a 6.000, 15.000, 40.000 e 100.000 (Blender) |
| Classifica Multiplayer | prima l’hero, poi «Classifica, Stagione 1», poi premi e altre classifiche |
| Account e salvataggi | cambio password, uscita dagli altri dispositivi, codice di recupero monouso, blocco del nome utente, copia online illeggibile rifiutata |
| Correzioni emerse dalle prove | ricerca e menu a tendina dopo l’aggiornamento delle schermate sul posto, una traduzione |

Migrazione `0038_account_recovery.sql` applicata a TEST dopo un backup verificato (integrità `ok`). Annullamento: `DROP TABLE account_recovery`.

Da sapere: dopo 30 password sbagliate quel nome utente resta bloccato per 15 minuti, anche se a sbagliare è un’altra persona. Il recupero con codice o email resta disponibile.

## Acquisti, prodotto per prodotto

«Locale» = verifica e accredito con prove firmate di test (nessun pagamento reale). «TEST» = risposta del sito di prova a una ricevuta inventata: 404 significa che il verificatore conosce il prodotto e rifiuta la ricevuta.

| Prodotto (Google Play) | Accredito in locale | Sito TEST | Nelle Console (documentato, non verificato) |
| --- | --- | --- | --- |
| adfree (abbonamento) | superato | 404, verificatore pronto | sì, prezzi da aggiornare |
| funds_6000 / 15000 / 40000 / 100000 | superato | 404, verificatore pronto | sì, 40000 e 100000 da aggiornare |
| archive_plus, accessories | superato | 404, verificatore pronto | sì, prezzi da aggiornare |
| wardrobe_presidential, presidential_bundle | superato | 404, verificatore pronto | sì |
| complete_bundle, reactions_pack, wheel_day | superato | **502: verificatore TEST non aggiornato** | da creare |
| pass_premium, mode_monarchia, mode_crisi, modes_bundle | superato | **502: verificatore TEST non aggiornato** | da creare |
| chest_argento / tricolore / presidenziale, mega_bundle | superato | 503: vendita chiusa | da creare |

- **iOS:** la matrice App Store passa in locale; sul sito TEST ogni acquisto risponde `not-configured` perché mancano i segreti `APPLE_IAP_*`. La copia web di iOS non è sincronizzata e iOS non è stato compilato.
- **Web:** nessun percorso di acquisto, per scelta.

### Blocchi esterni

1. Ridistribuire il verificatore TEST (Cloud Run) con il nuovo `billing-verifier/products.json`: [procedura](../billing-verifier-cloud-run.md).
2. Configurare i segreti App Store sul Worker TEST.
3. Creare i prodotti mancanti e correggere i prezzi in Play Console e App Store Connect.
4. Acquisti di prova reali (sandbox) su Android e iOS.
5. Production è ferma al 7/12: nessuna di queste novità è lì.

## Prove

- 635 controlli automatici più le tre suite lunghe; i fallimenti dovuti a prove parallele sono stati rilanciati uno alla volta.
- Due account: 21/21 in tre scenari in locale; 21/21 partita completa e 21/21 diretta sul sito TEST.
- Sicurezza dell’account sul sito TEST: 15/15 con un account di prova poi eliminato.
- Traduzioni verificate in inglese, francese, spagnolo e russo.
- Non provato su telefono in questo giro. L’APK TEST del 29/12 precedente non contiene queste modifiche.
