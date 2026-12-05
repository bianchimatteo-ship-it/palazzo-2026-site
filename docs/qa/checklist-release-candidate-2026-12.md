# Checklist release candidate (dicembre 2026)

Legenda: **Implementato** = nel codice; **Testato** = test automatici con esito reale; **API reale** = prova contro il servizio vero; **Compilato** = build eseguita; **Dispositivo** = provato su telefono; **Blocco esterno** = serve il titolare, uno store o un dispositivo. Nulla è dato per verificato senza esito reale.

## Funzioni e correzioni di questo giro
| Area | Stato | Dettaglio |
|---|---|---|
| Anelli condivisi (`src/ui/rings.js`) | Implementato + testato | Componente unico (anello proporzionato, valore al centro, etichetta, colore funzionale). Usato su: schede dei comitati (Forza, Organizzazione, Consenso, Attività), Risultati per territorio (tre liste più votate), Diplomazia, Governo/Camere (gradimento, società), Partito (sostegno, leadership, coesione), Carriera (cinque indicatori), Elezioni (preparazione, sostegno nel partito), giornale settimanale. Importi, abitanti e voti restano KPI tradizionali |
| Partito → Territorio | Implementato + testato | Icona 34 px (era 44), niente altezze minime, anelli al posto delle barre, azioni a riga unica con «+ Piano» affiancato, nessun testo che esce dal riquadro. Funzioni invariate (`check-committee-*`, `check-territory-*` exit 0) |
| Comizi e attività di campagna | Implementato + testato | Righe uniformi: costo come etichetta, pulsanti «Scendi in piazza» / «Simula il comizio» / «Entra in studio» della stessa altezza, larghezza piena, nessuna sovrapposizione. Scene animate non toccate (`check-rally-buttons`, `check-campaign-layout` exit 0) |
| Risultati per territorio: ricerca | Implementato + testato | I risultati sono righe selezionabili con freccia, hover/focus, evidenza della selezione, nome / provincia / regione distinti; ricerca, filtri, pagine, somme invariati (`check-territory-page`, `-browser`, `-browse` exit 0) |
| Selettore lingua del menu | Implementato + testato | Tendina compatta (bandiera, nome, freccia) con le cinque lingue e quella corrente evidenziata; il primo avvio aveva già le cinque scelte (`check-language-flow` aggiornato a cinque) |
| Rivoluzione: decisione del giocatore | Implementato + testato | «Promuovere un cambio radicale» nel pannello del Governo: sette condizioni visibili (tensione, fase, tempo, legittimità, consenso, partito, capitale), costo 6 capitale, esiti non garantiti (transizione costituzionale, elezioni anticipate, cambio di regime, mobilitazione fallita, rottura), effetti su stabilità, fiducia, soddisfazione, bilancio e sulla carriera (reputazione, popolarità, influenza, notorietà). Solo percorso istituzionale e non violento (`check-radical-change`, esteso: exit 0) |
| Hero delle sezioni | Implementato | Accento diverso per Elezioni/Campagna (verde istituzionale + oro + filetto tricolore), Partito (viola), Carriera (azzurro), Agenda (ambra); nero uniforme ridotto |
| Giornale settimanale | Implementato (rifinitura) | Testata e titoli in tipografia editoriale (serif), anelli sugli indicatori normalizzati; struttura e contenuti invariati |
| Versione Android | Implementato | `versionCode 10` / `versionName 1.0.9` (la 9/1.0.8 era solo preparata in locale, mai caricata) |

## Non realizzato in questo giro (dichiarato)
* **Campagna (riorganizzazione completa in 11 blocchi), Leggi/«Scrivi una proposta» (form e nuove leggi), Finanze (per ruolo), Territori, hero oltre l'accento**: non ridisegnati; restano le fasce già presenti.
* **DeepL come motore primario anche per l'inglese**: non fatto. L'inglese resta sul dizionario rivisto (25.000 voci) con DeepL di ripiego; francese, spagnolo e russo passano solo da DeepL via Worker. Motivo: i limiti configurati (10.000 caratteri/giorno, 100.000/mese) non bastano a tradurre tutto il gioco in tempo reale. **Prova reale DeepL (EN/FR/ES/RU) non eseguita**: la rete dell'ambiente di prova non la raggiunge e la password del TEST è del titolare.
* **Avatar da foto, assistente «Come giocare» in FR/ES/RU**: nessuna modifica nuova.
* **Billing/Appodeal su store e dispositivo**: vedi sezione blocchi esterni.

## Esiti dei test (questo giro)
Vedi la tabella finale compilata a fine ciclo in questo file.
