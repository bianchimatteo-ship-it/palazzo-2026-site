# Prodotti da configurare in Google Play Console e App Store Connect (REV9, 28/12/2026)

Listino in euro del 26/12/2026 (REV5). Nel codice non c’è nessun prezzo: il gioco mostra quello restituito dallo store. Nomi entro 30 caratteri e descrizioni entro 45 (il limite più stretto, quello di App Store).

Apple: bundle `it.politicando2026.app`, gruppo abbonamenti «Politicando Ad-Free». Google: Ad-Free è **un solo** abbonamento `politicando_adfree` con quattro base plan; nome «Ad-Free», descrizione come sotto.

## ID, prezzi, tipi e stato

«Già in Console» viene dalla tabella del 6/12: le Console non sono state aperte né verificate. Tutti i prodotti sono integrati (catalogo, Worker, verificatore Google, StoreKit) e visibili nel Negozio. L’interruttore di vendita è chiuso finché non vale "1" sul Worker.

| ID | € | Google Play | App Store | Interruttore | Già in Console | Integrato / visibile | Vendibile oggi |
|---|---:|---|---|---|---|---|---|
| `politicando_funds_6000` | 0,99 | consumabile | Consumable | — | sì | sì / sì | se attivo nello store |
| `politicando_funds_15000` | 1,99 | consumabile | Consumable | — | sì | sì / sì | se attivo nello store |
| `politicando_funds_40000` | 4,99 | consumabile | Consumable | — | sì | sì / sì | se attivo nello store |
| `politicando_funds_100000` | 9,99 | consumabile | Consumable | — | sì | sì / sì | se attivo nello store |
| `politicando_archive_plus` | 1,99 | non consumabile | Non-Consumable | — | sì | sì / sì | se attivo nello store |
| `politicando_wardrobe_presidential` | 1,99 | non consumabile | Non-Consumable | — | sì | sì / sì | se attivo nello store |
| `politicando_accessories` | 1,49 | non consumabile | Non-Consumable | — | sì | sì / sì | se attivo nello store |
| `politicando_presidential_bundle` | 2,49 | non consumabile | Non-Consumable | — | sì | sì / sì | se attivo nello store |
| `politicando_complete_bundle` | 3,99 | non consumabile | Non-Consumable | — | no | sì / sì | no: da creare |
| `politicando_reactions_pack` | 2,99 | non consumabile | Non-Consumable | — | no | sì / sì | no: da creare |
| `politicando_wheel_day` | 0,99 | consumabile | Consumable | WHEEL_ENABLED | no | sì / sì | no: interruttore chiuso |
| `politicando_chest_argento` | 0,99 | consumabile | Consumable | CHEST_SALES_ENABLED | no | sì / sì | no: interruttore chiuso |
| `politicando_chest_tricolore` | 1,99 | consumabile | Consumable | CHEST_SALES_ENABLED | no | sì / sì | no: interruttore chiuso |
| `politicando_chest_presidenziale` | 3,49 | consumabile | Consumable | CHEST_SALES_ENABLED | no | sì / sì | no: interruttore chiuso |
| `politicando_mega_bundle` | 29,99 | non consumabile | Non-Consumable | MEGA_SALES_ENABLED | no | sì / sì | no: interruttore chiuso |
| `politicando_pass_premium` | 3,99 | consumabile (ricomprabile) | Non-Renewing Subscription | PASS_ENABLED + PASS_SALES_ENABLED | no | sì / sì | no: interruttore chiuso; dalla Stagione 2 finché mancano i premi |
| `politicando_mode_monarchia` | 1,49 | non consumabile | Non-Consumable | MODES_SALES_ENABLED | no | sì / sì | no: interruttore chiuso |
| `politicando_mode_crisi` | 1,49 | non consumabile | Non-Consumable | MODES_SALES_ENABLED | no | sì / sì | no: interruttore chiuso |
| `politicando_modes_bundle` | 2,49 | non consumabile | Non-Consumable | MODES_SALES_ENABLED | no | sì / sì | no: interruttore chiuso |
| `politicando_adfree_weekly` | 0,69 | abbonamento `politicando_adfree`, base plan `weekly-vs` | Auto-Renewable Subscription | — | sì | sì / sì | se attivo nello store |
| `politicando_adfree_monthly` | 1,99 | abbonamento `politicando_adfree`, base plan `monthly` | Auto-Renewable Subscription | — | sì | sì / sì | se attivo nello store |
| `politicando_adfree_six_months` | 6,49 | abbonamento `politicando_adfree`, base plan `six-months` | Auto-Renewable Subscription | — | sì | sì / sì | se attivo nello store |
| `politicando_adfree_yearly` | 11,49 | abbonamento `politicando_adfree`, base plan `yearly` | Auto-Renewable Subscription | — | sì | sì / sì | se attivo nello store |

Per Google Ad-Free l’ID da creare è uno (`politicando_adfree`); le righe `politicando_adfree_*` sono gli ID Apple.

## Nomi e descrizioni nelle cinque lingue

### Italiano

| ID | Nome | Descrizione |
|---|---|---|
| `politicando_funds_6000` | 6.000 fondi | 6.000 di fondi personali per il politico. |
| `politicando_funds_15000` | 15.000 fondi | 15.000 di fondi personali per il politico. |
| `politicando_funds_40000` | 40.000 fondi | 40.000 di fondi personali per il politico. |
| `politicando_funds_100000` | 100.000 fondi | 100.000 di fondi personali per il politico. |
| `politicando_archive_plus` | Archivio Plus | 5 slot di salvataggio manuale in più. |
| `politicando_wardrobe_presidential` | Guardaroba Presidenziale | Giacche, pantaloni e scarpe premium. |
| `politicando_accessories` | Accessori Politici | Spille, medaglie, orologi e copricapi. |
| `politicando_presidential_bundle` | Pacchetto Avatar | Guardaroba e Accessori insieme. |
| `politicando_complete_bundle` | Pacchetto Completo | Pacchetto Avatar più Archivio Plus. |
| `politicando_reactions_pack` | Pacchetto Reazioni | 15 reazioni animate per chat e Multiplayer. |
| `politicando_wheel_day` | Ruota Premium: 1 giorno | 4 giri in più in un giorno a scelta. |
| `politicando_chest_argento` | Cassa Argento | Una cassa con premi casuali. |
| `politicando_chest_tricolore` | Cassa Tricolore | Una cassa con premi casuali. |
| `politicando_chest_presidenziale` | Cassa Presidenziale | Una cassa con premi casuali. |
| `politicando_mega_bundle` | Compra tutto | Pass S1, modalità, avatar, casse, Ad-Free. |
| `politicando_pass_premium` | Pass Premium | Premi Premium di una stagione. |
| `politicando_mode_monarchia` | Monarchia assoluta | Modalità: regna con pieni poteri. |
| `politicando_mode_crisi` | Crisi di regime | Modalità: crisi e colpo di Stato. |
| `politicando_modes_bundle` | Le due modalità | Monarchia e Crisi di regime insieme. |
| `politicando_adfree_weekly` | Ad-Free 1 settimana | Niente pubblicità automatica. |
| `politicando_adfree_monthly` | Ad-Free 1 mese | Niente pubblicità automatica. |
| `politicando_adfree_six_months` | Ad-Free 6 mesi | Niente pubblicità automatica. |
| `politicando_adfree_yearly` | Ad-Free 1 anno | Niente pubblicità automatica. |

### English

| ID | Nome | Descrizione |
|---|---|---|
| `politicando_funds_6000` | 6,000 funds | 6,000 personal funds for your politician. |
| `politicando_funds_15000` | 15,000 funds | 15,000 personal funds for your politician. |
| `politicando_funds_40000` | 40,000 funds | 40,000 personal funds for your politician. |
| `politicando_funds_100000` | 100,000 funds | 100,000 personal funds for your politician. |
| `politicando_archive_plus` | Archive Plus | 5 extra manual save slots. |
| `politicando_wardrobe_presidential` | Presidential Wardrobe | Premium jackets, trousers and shoes. |
| `politicando_accessories` | Political Accessories | Pins, medals, watches and hats. |
| `politicando_presidential_bundle` | Avatar Pack | Wardrobe and Accessories together. |
| `politicando_complete_bundle` | Complete Pack | Avatar Pack plus Archive Plus. |
| `politicando_reactions_pack` | Reaction Pack | 15 animated chat and multiplayer reactions. |
| `politicando_wheel_day` | Premium Wheel: 1 day | 4 extra spins on a day you choose. |
| `politicando_chest_argento` | Silver Chest | One chest with random rewards. |
| `politicando_chest_tricolore` | Tricolour Chest | One chest with random rewards. |
| `politicando_chest_presidenziale` | Presidential Chest | One chest with random rewards. |
| `politicando_mega_bundle` | Buy Everything | Pass S1, modes, avatar, chests, Ad-Free. |
| `politicando_pass_premium` | Premium Pass | Premium rewards for one season. |
| `politicando_mode_monarchia` | Absolute Monarchy | Mode: rule with full powers. |
| `politicando_mode_crisi` | Regime Crisis | Mode: crisis and coup d’état. |
| `politicando_modes_bundle` | Both modes | Monarchy and Regime Crisis together. |
| `politicando_adfree_weekly` | Ad-Free 1 week | No automatic ads. |
| `politicando_adfree_monthly` | Ad-Free 1 month | No automatic ads. |
| `politicando_adfree_six_months` | Ad-Free 6 months | No automatic ads. |
| `politicando_adfree_yearly` | Ad-Free 1 year | No automatic ads. |

### Français

| ID | Nome | Descrizione |
|---|---|---|
| `politicando_funds_6000` | 6 000 fonds | 6 000 de fonds personnels. |
| `politicando_funds_15000` | 15 000 fonds | 15 000 de fonds personnels. |
| `politicando_funds_40000` | 40 000 fonds | 40 000 de fonds personnels. |
| `politicando_funds_100000` | 100 000 fonds | 100 000 de fonds personnels. |
| `politicando_archive_plus` | Archive Plus | 5 emplacements de sauvegarde en plus. |
| `politicando_wardrobe_presidential` | Garde-robe présidentielle | Vestes, pantalons et chaussures premium. |
| `politicando_accessories` | Accessoires politiques | Pins, médailles, montres et couvre-chefs. |
| `politicando_presidential_bundle` | Pack Avatar | Garde-robe et accessoires réunis. |
| `politicando_complete_bundle` | Pack Complet | Pack Avatar et Archive Plus. |
| `politicando_reactions_pack` | Pack Réactions | 15 réactions animées pour chat et jeu. |
| `politicando_wheel_day` | Roue Premium : 1 jour | 4 tours en plus le jour de ton choix. |
| `politicando_chest_argento` | Coffre Argent | Un coffre aux récompenses aléatoires. |
| `politicando_chest_tricolore` | Coffre Tricolore | Un coffre aux récompenses aléatoires. |
| `politicando_chest_presidenziale` | Coffre présidentiel | Un coffre aux récompenses aléatoires. |
| `politicando_mega_bundle` | Tout acheter | Pass S1, modes, avatar, coffres, sans pub. |
| `politicando_pass_premium` | Pass Premium | Récompenses Premium d’une saison. |
| `politicando_mode_monarchia` | Monarchie absolue | Mode : règne avec les pleins pouvoirs. |
| `politicando_mode_crisi` | Crise de régime | Mode : crise et coup d’État. |
| `politicando_modes_bundle` | Les deux modes | Monarchie et crise de régime réunies. |
| `politicando_adfree_weekly` | Ad-Free 1 semaine | Aucune publicité automatique. |
| `politicando_adfree_monthly` | Ad-Free 1 mois | Aucune publicité automatique. |
| `politicando_adfree_six_months` | Ad-Free 6 mois | Aucune publicité automatique. |
| `politicando_adfree_yearly` | Ad-Free 1 an | Aucune publicité automatique. |

### Español

| ID | Nome | Descrizione |
|---|---|---|
| `politicando_funds_6000` | 6.000 fondos | 6.000 de fondos personales. |
| `politicando_funds_15000` | 15.000 fondos | 15.000 de fondos personales. |
| `politicando_funds_40000` | 40.000 fondos | 40.000 de fondos personales. |
| `politicando_funds_100000` | 100.000 fondos | 100.000 de fondos personales. |
| `politicando_archive_plus` | Archivo Plus | 5 ranuras de guardado adicionales. |
| `politicando_wardrobe_presidential` | Vestuario presidencial | Chaquetas, pantalones y zapatos premium. |
| `politicando_accessories` | Accesorios políticos | Insignias, medallas, relojes y gorros. |
| `politicando_presidential_bundle` | Paquete Avatar | Vestuario y accesorios juntos. |
| `politicando_complete_bundle` | Paquete Completo | Paquete Avatar más Archivo Plus. |
| `politicando_reactions_pack` | Pack de reacciones | 15 reacciones animadas para chat y juego. |
| `politicando_wheel_day` | Ruleta Premium: 1 día | 4 giros extra el día que elijas. |
| `politicando_chest_argento` | Cofre de Plata | Un cofre con premios aleatorios. |
| `politicando_chest_tricolore` | Cofre Tricolor | Un cofre con premios aleatorios. |
| `politicando_chest_presidenziale` | Cofre presidencial | Un cofre con premios aleatorios. |
| `politicando_mega_bundle` | Comprar todo | Pase T1, modos, avatar, cofres, sin anuncios. |
| `politicando_pass_premium` | Pase Premium | Premios Premium de una temporada. |
| `politicando_mode_monarchia` | Monarquía absoluta | Modo: reina con plenos poderes. |
| `politicando_mode_crisi` | Crisis de régimen | Modo: crisis y golpe de Estado. |
| `politicando_modes_bundle` | Los dos modos | Monarquía y crisis de régimen juntas. |
| `politicando_adfree_weekly` | Ad-Free 1 semana | Sin anuncios automáticos. |
| `politicando_adfree_monthly` | Ad-Free 1 mes | Sin anuncios automáticos. |
| `politicando_adfree_six_months` | Ad-Free 6 meses | Sin anuncios automáticos. |
| `politicando_adfree_yearly` | Ad-Free 1 año | Sin anuncios automáticos. |

### Русский

| ID | Nome | Descrizione |
|---|---|---|
| `politicando_funds_6000` | 6 000 средств | 6 000 личных средств политика. |
| `politicando_funds_15000` | 15 000 средств | 15 000 личных средств политика. |
| `politicando_funds_40000` | 40 000 средств | 40 000 личных средств политика. |
| `politicando_funds_100000` | 100 000 средств | 100 000 личных средств политика. |
| `politicando_archive_plus` | Архив Плюс | Ещё 5 ручных слотов сохранения. |
| `politicando_wardrobe_presidential` | Президентский гардероб | Премиум-пиджаки, брюки и обувь. |
| `politicando_accessories` | Аксессуары политика | Значки, медали, часы и шляпы. |
| `politicando_presidential_bundle` | Набор аватара | Гардероб и аксессуары вместе. |
| `politicando_complete_bundle` | Полный набор | Набор аватара и Архив Плюс. |
| `politicando_reactions_pack` | Набор реакций | 15 анимированных реакций для чата. |
| `politicando_wheel_day` | Премиум-колесо: 1 день | 4 доп. вращения в выбранный день. |
| `politicando_chest_argento` | Серебряный сундук | Сундук со случайными наградами. |
| `politicando_chest_tricolore` | Триколорный сундук | Сундук со случайными наградами. |
| `politicando_chest_presidenziale` | Президентский сундук | Сундук со случайными наградами. |
| `politicando_mega_bundle` | Купить всё | Пропуск S1, режимы, аватар, сундуки. |
| `politicando_pass_premium` | Премиум-пропуск | Премиум-награды одного сезона. |
| `politicando_mode_monarchia` | Абсолютная монархия | Режим: правь с полной властью. |
| `politicando_mode_crisi` | Кризис режима | Режим: кризис и переворот. |
| `politicando_modes_bundle` | Оба режима | Монархия и кризис режима вместе. |
| `politicando_adfree_weekly` | Ad-Free 1 неделя | Без автоматической рекламы. |
| `politicando_adfree_monthly` | Ad-Free 1 месяц | Без автоматической рекламы. |
| `politicando_adfree_six_months` | Ad-Free 6 месяцев | Без автоматической рекламы. |
| `politicando_adfree_yearly` | Ad-Free 1 год | Без автоматической рекламы. |

## Che cosa resta da fare (solo tu)

- Creare e attivare i prodotti segnati «no» in «Già in Console», con i prezzi del listino; correggere quelli che nelle Console hanno il prezzo vecchio (Accessori, Archivio Plus, fondi 40.000 e 100.000, Ad-Free mensile, semestrale e annuale).
- Pass: consumabile su Google, abbonamento senza rinnovo su Apple.
- Accendere gli interruttori solo quando decidi di vendere. Per le modalità va anche messo `MODES_SALE_AUTHORIZED = true` in `src/data/mode-access.js` (cambia i messaggi nel gioco).
- Fare un acquisto di prova in sandbox su Google e su Apple: qui le prove sono simulate.
- Decidere i 30 premi della Stagione 2 (`SEASON_ROADS` in `src/data/pass-season.js`): fino ad allora il suo Pass non si vende.
