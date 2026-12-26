# Inventario dei filtri dell’interfaccia

Generato da `scripts/check-filter-inventory.mjs` (71 verifiche). Ogni riga: l’attributo, i file che lo disegnano, se un gestore lo legge.

| Attributo | Disegnato in | Gestito |
|---|---|---|
| `data-activity-filter` | game-mode.js | sì |
| `data-activity-filter-select` | game-mode.js | sì |
| `data-catalog-filter` | app.js, party-archive.js, politician-archive.js | sì |
| `data-coalition-filter` | polls-mode.js | sì |
| `data-hemi-filter` | hemicycle-view.js | sì |
| `data-hemi-filter-group` | hemicycle-view.js | sì |
| `data-hemi-filter-party` | hemicycle-view.js | sì |
| `data-hub-filter` | hub-deposit.js | sì |
| `data-lab-filter` | lab-view.js | sì |
| `data-mp-dealfilter` | mp-match.js | sì |
| `data-news-filter` | game-mode.js, news-view.js, tutorial.js | sì |
| `data-real-law-filter` | app.js, real-laws.js | sì |
| `data-timeline-filter` | game-mode.js | sì |
| `data-view-filter` | agenda-page.js, campaign-room.js, committees-view.js, italy-map.js, national-view.js, news-view.js, observatory-view.js, parliament-mode.js, party-office-view.js, program-board.js, promise-chain.js, regime-people-view.js, regime-view.js, social-page.js, talks-view.js, territory-charts.js, territory-page.js, territory-results-card.js, vote-types-view.js | sì |
| `data-view-filter-also` | committees-view.js, territory-page.js | sì |
| `data-view-filter-select` | agenda-page.js, app.js, committees-view.js, news-view.js, observatory-view.js, party-life-view.js, program-board.js, territory-chart-view.js | sì |
| `data-view-filter-text` | news-view.js, party-life-view.js | sì |
| `data-view-filter-value` | agenda-page.js, campaign-room.js, committees-view.js, italy-map.js, national-view.js, news-view.js, observatory-view.js, parliament-mode.js, party-office-view.js, program-board.js, promise-chain.js, regime-people-view.js, regime-view.js, social-page.js, talks-view.js, territory-charts.js, territory-page.js, territory-results-card.js, vote-types-view.js | sì |

## Chiavi dei filtri di vista (`data-view-filter*`)

| Chiave | Disegnata in | Letta da |
|---|---|---|
| `advanceDate` | agenda-page.js, app.js | app.js |
| `agenda` | agenda-page.js | app.js, commitments-view.js, election-report.js, guide-view.js, program-view.js, tutorial.js |
| `cadreLevel` | party-life-view.js | party-life-view.js |
| `cadreQuery` | party-life-view.js | party-life-view.js |
| `comitati` | committees-view.js | app.js |
| `leggi` | parliament-mode.js | ambience.js, app.js, archive-collections.js, civic-view.js, medal-art.js, profile-art.js, profile-items.js, regime-people-view.js, tutorial.js |
| `mapGroup` | national-view.js | app.js |
| `mapParty` | national-view.js | app.js |
| `mapScope` | national-view.js | app.js |
| `mapSel` | italy-map.js | app.js |
| `nazionali` | national-view.js | app.js, country-dashboards.js, elections-hub.js, observatory-view.js, policy-mode.js, vote-types-view.js |
| `newsOrder` | news-view.js | app.js, news-view.js |
| `newsScope` | news-view.js | app.js, news-view.js |
| `newsSize` | news-view.js | app.js, news-view.js |
| `newsWords` | news-view.js | app.js, news-view.js |
| `obsArea` | observatory-view.js | observatory-view.js |
| `obsCompare` | observatory-view.js | observatory-view.js |
| `obsForce` | observatory-view.js | observatory-view.js |
| `obsLead` | observatory-view.js | observatory-view.js |
| `obsMapMode` | observatory-view.js | observatory-view.js |
| `obsMembers` | observatory-view.js | observatory-view.js |
| `obsPeriod` | observatory-view.js, vote-types-view.js | observatory-view.js, vote-types-view.js |
| `obsRegion` | observatory-view.js, territory-charts.js | observatory-view.js |
| `obsType` | vote-types-view.js | vote-types-view.js |
| `programPart` | program-board.js, promise-chain.js | program-view.js |
| `promiseState` | program-board.js | program-board.js |
| `terr` | territory-page.js, territory-results-card.js | app.js, national-view.js, territory-page.js |
| `terrComune` | territory-page.js | app.js, territory-page.js |
| `terrPage` | territory-page.js | app.js, territory-page.js |
