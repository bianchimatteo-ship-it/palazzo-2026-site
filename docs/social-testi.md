# Social: «Genera testo per me» (REV5, 26/12/2026)

Motore: `draftOf` in `src/core/social-engine.js`; frasi in `src/data/simulation/social-rules.js`; pagina `src/ui/social-page.js`.

- Il giocatore sceglie rete, tipo di contenuto, tema e tono, poi chiede il testo. Compare nella casella e nell'anteprima, dove si può cambiare.
- **Non pubblica mai da solo**: serve «Pubblica», dopo la previsione degli effetti.
- Ogni richiesta dà un testo diverso: apertura, un fatto **vero** della carriera quando c'è (una legge del giocatore, una proposta pubblicata, una notizia, il territorio), chiusura. Se il fatto non esiste, il testo non lo nomina.
- Non inventa dichiarazioni, incontri o risultati. Se il tema manca, chiede di sceglierlo.
- Rispetta i limiti di lunghezza di ogni rete.
- Nessun servizio esterno: il testo nasce nel gioco, senza rete e senza mandare dati a nessuno.
- Cinque lingue. Il testo parla al pubblico, quindi usa la forma per più persone.

Prove: `check-social` (49), `check-social-ui` (68).
