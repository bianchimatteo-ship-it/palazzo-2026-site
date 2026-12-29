# Inventario delle funzioni

Generato dal codice con `npm run inventory`: non si modifica a mano. Una prova elencata qui **nomina** la funzione; l'esito sta nel rapporto della consegna.

## Pagine della carriera (35)

`panoramica` · `carriera` · `calendario` · `eventi` · `vita` · `partito` · `persone` · `finanze` · `partiti-lista` · `trattative` · `elezioni` · `risultati` · `sondaggi` · `parlamento` · `governo` · `quirinale` · `leggi` · `attuazione` · `iniziative` · `referendum` · `territori` · `paese` · `societa` · `rivoluzione` · `diplomazia` · `notizie` · `social` · `archivio` · `politici` · `ricompense` · `profilo` · `cruscotto` · `impostazioni` · `--scenario=` · `regime`

Ogni pagina è aperta e osservata da `check-page-flash` (cache fredda e calda) e ogni suo comando è premuto da `check-every-control`.

## Percorsi del server (118)

| Percorso | File | Prove |
|---|---|---|
| `/api/account` | `worker-test-access.js`, `worker.js` | `audit-i18n-ui`, `check-account-deletion`, `check-account-isolation` e altre 69 |
| `/api/account/achievements` | `worker-rewards.js`, `worker-test-access.js`, `worker.js` | `check-deposit`, `check-medals`, `check-pass-once` e altre 2 |
| `/api/account/ads/config` | `worker.js` | `check-ads-killswitch`, `check-inmobi`, `check-test-app-api` |
| `/api/account/ads/reward` | `worker.js` | `check-ads-killswitch`, `check-funds-ad`, `check-inmobi` e altre 2 |
| `/api/account/bundle` | `worker-bundle.js`, `worker.js` | `check-mega-bundle` |
| `/api/account/bundle/test-buy` | `worker-bundle.js` | `check-mega-bundle` |
| `/api/account/deposit` | `worker-rewards.js`, `worker-test-access.js`, `worker.js` | `check-alliance-exit`, `check-alliance-rules`, `check-billing-worker` e altre 12 |
| `/api/account/deposit/ack` | `worker-rewards.js`, `worker-test-access.js` | `check-deposit`, `check-test-app-api` |
| `/api/account/deposit/chest/odds` | `worker-rewards.js` | `check-chests` |
| `/api/account/deposit/chest/open` | `worker-rewards.js`, `worker-test-access.js` | `check-billing-worker`, `check-chests`, `check-mega-bundle` e altre 2 |
| `/api/account/deposit/chest/quote` | `worker-rewards.js` | `check-chests`, `check-sale-locks` |
| `/api/account/deposit/chest/quote/confirm` | `worker-rewards.js` | `check-chests` |
| `/api/account/deposit/chest/seen` | `worker-rewards.js`, `worker-test-access.js` | `check-chests`, `check-test-app-api` |
| `/api/account/deposit/chest/shop` | `worker-rewards.js`, `worker-test-access.js` | `check-casse-ui`, `check-chests`, `check-test-app-api` |
| `/api/account/deposit/chest/test-buy` | `worker-rewards.js`, `worker-test-access.js` | `check-chests`, `check-test-app-api` |
| `/api/account/deposit/claim` | `worker-rewards.js`, `worker-test-access.js` | `check-deposit`, `check-test-app-api` |
| `/api/account/deposit/history` | `worker-rewards.js`, `worker-test-access.js` | `check-deposit`, `check-test-app-api` |
| `/api/account/deposit/release` | `worker-rewards.js`, `worker-test-access.js` | `check-deposit`, `check-test-app-api` |
| `/api/account/email` | `worker.js` | `check-account-recovery`, `check-accounts`, `check-email-contract` e altre 3 |
| `/api/account/email/resend` | `worker.js` | `check-accounts`, `check-email-gateway`, `check-test-app-api` |
| `/api/account/email/verify` | `worker.js` | `check-account-recovery`, `check-accounts`, `check-email-contract` e altre 3 |
| `/api/account/login` | `worker-test-access.js`, `worker.js` | `check-account-deletion`, `check-account-recovery`, `check-accounts` e altre 7 |
| `/api/account/logout` | `worker-test-access.js`, `worker.js` | `check-accounts`, `check-test-access`, `check-test-app-api` |
| `/api/account/me` | `worker-test-access.js`, `worker.js` | `check-account-deletion`, `check-account-isolation`, `check-account-recovery` e altre 8 |
| `/api/account/pass` | `worker-pass.js`, `worker-test-access.js`, `worker.js` | `check-chests`, `check-pass-promo`, `check-pass-seasons` e altre 3 |
| `/api/account/pass/claim` | `worker-pass.js`, `worker-test-access.js` | `check-chests`, `check-pass-seasons`, `check-pass` e altre 2 |
| `/api/account/pass/test` | `worker-pass.js`, `worker-test-access.js` | `check-chests`, `check-pass-promo`, `check-pass-seasons` e altre 2 |
| `/api/account/profile` | `worker-test-access.js`, `worker.js` | `check-assets`, `check-multiplayer-friends`, `check-pass-assets` e altre 5 |
| `/api/account/promo` | `worker-promo.js`, `worker-test-access.js`, `worker.js` | `check-daily-promo`, `check-test-app-api` |
| `/api/account/promo/answer` | `worker-promo.js`, `worker-test-access.js`, `worker.js` | `check-test-app-api` |
| `/api/account/recover` | `worker.js` | `check-account-recovery`, `check-accounts`, `check-email-contract` e altre 2 |
| `/api/account/register` | `worker-test-access.js`, `worker.js` | `check-account-deletion`, `check-account-isolation`, `check-account-recovery` e altre 38 |
| `/api/account/reset` | `worker.js` | `check-account-recovery`, `check-accounts`, `check-email-contract` e altre 2 |
| `/api/account/reset/check` | `worker.js` | `check-account-recovery`, `check-accounts`, `check-email-contract` e altre 1 |
| `/api/account/rewards/ad` | `worker-test-access.js`, `worker.js` | `check-deposit`, `check-funds-ad`, `check-hub-ui` e altre 4 |
| `/api/account/rewards/blocks` | `worker-test-access.js`, `worker.js` | `check-deposit`, `check-rewards-sync`, `check-test-app-api` |
| `/api/account/rewards/daily` | `worker-test-access.js`, `worker.js` | `check-chests`, `check-deposit`, `check-rewards-sync` e altre 2 |
| `/api/account/rewards/time` | `worker-test-access.js`, `worker.js` | `check-first-run`, `check-rewards-sync`, `check-rewards` e altre 1 |
| `/api/account/session/renew` | `worker.js` | `check-lost-game-ui`, `check-lost-game`, `check-session-vault` |
| `/api/account/status` | `worker-test-access.js`, `worker.js` | `audit-button-latency`, `check-account-deletion`, `check-account-recovery` e altre 46 |
| `/api/account/wheel` | `worker-wheel.js`, `worker.js` | `check-first-run`, `check-mega-bundle`, `check-wheel` |
| `/api/account/wheel/activate` | `worker-wheel.js` | `check-mega-bundle` |
| `/api/account/wheel/campaign` | `worker-wheel.js` | `check-thanks-ui`, `check-wheel` |
| `/api/account/wheel/can-buy` | `worker-wheel.js` | `check-wheel` |
| `/api/account/wheel/spin` | `worker-wheel.js` | `check-thanks-ui`, `check-wheel-ui`, `check-wheel` |
| `/api/account/wheel/test-buy` | `worker-wheel.js` | `check-wheel` |
| `/api/admin` | `worker-admin.js`, `worker.js` | `check-account-deletion`, `check-admin-area`, `check-admin-credential` e altre 10 |
| `/api/admin/audit` | `worker-admin.js` | `check-admin-area` |
| `/api/admin/catalog-logos` | `worker-admin.js` | `check-shared-catalog`, `check-test-app-api` |
| `/api/admin/config` | `worker-admin.js` | `check-admin-area` |
| `/api/admin/credential` | `worker-admin.js`, `worker.js` | `check-admin-area`, `check-admin-credential`, `check-test-app-api` |
| `/api/admin/reports` | `worker.js` | `check-admin-area` |
| `/api/admin/session` | `worker-admin.js`, `worker.js` | `check-admin-area`, `check-admin-credential`, `check-admin-stats` e altre 3 |
| `/api/admin/stats` | `worker-admin.js`, `worker.js` | `check-admin-area`, `check-admin-stats`, `check-test-app-api` |
| `/api/billing` | `worker.js` | `check-billing-apple`, `check-billing-catalog`, `check-billing-client` e altre 15 |
| `/api/billing/apple/notifications` | `worker-billing.js` | `check-billing-apple`, `check-test-access`, `check-test-app-api` |
| `/api/billing/credits/ack` | `worker-billing.js`, `worker-test-access.js` | `check-billing-apple`, `check-billing-worker`, `check-deposit` e altre 1 |
| `/api/billing/credits/reserve` | `worker-billing.js` | `check-deposit` |
| `/api/billing/entitlements` | `worker-billing.js`, `worker-test-access.js` | `check-billing-apple`, `check-billing-worker`, `check-deposit` e altre 6 |
| `/api/billing/restore` | `worker-billing.js`, `worker-test-access.js` | `check-billing-apple`, `check-billing-worker`, `check-mega-bundle` e altre 3 |
| `/api/billing/rtdn` | `worker-billing.js`, `worker-test-access.js` | `check-billing-worker`, `check-test-access`, `check-test-app-api` |
| `/api/billing/verify` | `worker-billing.js`, `worker-test-access.js` | `check-billing-apple`, `check-billing-worker`, `check-mega-bundle` e altre 3 |
| `/api/logos` | `worker.js` | `check-logo-sync-triggers`, `check-logo-sync`, `check-test-app-api` |
| `/api/mp` | `worker.js` | `audit-button-latency`, `check-club-life`, `check-club-membership` e altre 50 |
| `/api/mp/blocks` | `worker-mp-social.js` | `check-deposit`, `check-mp-chat`, `check-mp-lobby` e altre 4 |
| `/api/mp/cards` | `worker-multiplayer.js` | `check-multiplayer-ui` |
| `/api/mp/careers` | `worker-mp-career.js`, `worker-multiplayer.js` | `check-confetti`, `check-mp-board`, `check-mp-career-push` e altre 11 |
| `/api/mp/challenges` | `worker-multiplayer.js` | `check-club-life`, `check-clubs-ui`, `check-mp-immediate-ui` e altre 6 |
| `/api/mp/chat` | `worker-mp-chat.js` | `check-mp-chat` |
| `/api/mp/chat/clear` | `worker-mp-chat.js` | `check-mp-chat` |
| `/api/mp/chat/messages` | `worker-mp-chat.js` | `check-mp-chat`, `check-mp-social-ui`, `check-reactions-ui` |
| `/api/mp/chat/mute` | `worker-mp-chat.js` | `check-mp-chat` |
| `/api/mp/chat/read` | `worker-mp-chat.js` | `check-mp-chat` |
| `/api/mp/clubs` | `worker-mp-clubs.js` | `check-club-life`, `check-club-membership`, `check-club-season` e altre 1 |
| `/api/mp/cups` | `worker-mp-clubs.js` | `check-mp-clubs` |
| `/api/mp/friends` | `worker-multiplayer.js` | `audit-button-latency`, `check-mp-chat`, `check-mp-every-control` e altre 14 |
| `/api/mp/friends/activity` | `worker-mp-social.js` | `check-multiplayer-social-batch` |
| `/api/mp/friends/cancel` | `worker-multiplayer.js` | `check-multiplayer-friends` |
| `/api/mp/friends/remove` | `worker-multiplayer.js` | `check-multiplayer-friends` |
| `/api/mp/friends/request` | `worker-multiplayer.js` | `audit-button-latency`, `check-mp-chat`, `check-mp-immediate-ui` e altre 8 |
| `/api/mp/friends/respond` | `worker-multiplayer.js` | `audit-button-latency`, `check-mp-chat`, `check-mp-immediate-ui` e altre 7 |
| `/api/mp/hub` | `worker-mp-social.js` | `check-mp-chat`, `check-mp-party-parity`, `check-mp-search` e altre 4 |
| `/api/mp/join` | `worker-multiplayer.js` | `check-lost-game-ui`, `check-lost-game`, `check-mp-endless` e altre 8 |
| `/api/mp/join/preview` | `worker-multiplayer.js` | `check-mp-party-parity`, `check-multiplayer-v2-contracts`, `check-multiplayer-v2-ui` |
| `/api/mp/lobby` | `worker-mp-search.js`, `worker-mp-social.js` | `check-mp-lobby` |
| `/api/mp/lobby/join` | `worker-mp-search.js` | `check-mp-lobby-ui` |
| `/api/mp/logos` | `worker-mp-logos.js`, `worker-multiplayer.js` | `check-mp-party-parity` |
| `/api/mp/matches` | `worker-multiplayer.js` | `audit-button-latency`, `check-lost-game-ui`, `check-lost-game` e altre 25 |
| `/api/mp/open` | `worker-multiplayer.js` | `check-multiplayer-friends`, `check-multiplayer-server` |
| `/api/mp/presence` | `worker-mp-social.js` | `check-multiplayer-friends-ui`, `check-multiplayer-integrity` |
| `/api/mp/queue` | `worker-mp-search.js`, `worker-mp-social.js` | `check-mp-lobby`, `check-mp-search`, `check-mp-tracks-server` e altre 2 |
| `/api/mp/queue/ai` | `worker-mp-social.js` | `check-mp-tracks-server`, `check-multiplayer-integrity` |
| `/api/mp/queue/retry` | `worker-mp-search.js` | `check-mp-search` |
| `/api/mp/queue/seen` | `worker-mp-search.js` | `check-mp-search`, `check-multiplayer-integrity` |
| `/api/mp/ranking` | `worker-mp-social.js` | `check-mp-board`, `check-mp-social-ui`, `check-mp-tracks-server` e altre 2 |
| `/api/mp/ranking/history` | `worker-mp-social.js` | `check-season-history` |
| `/api/mp/ranking/seasons` | `worker-mp-social.js` | `check-season-history` |
| `/api/mp/reports` | `worker-mp-social.js` | `check-admin-area`, `check-mp-chat`, `check-multiplayer-integrity` |
| `/api/mp/rules` | `worker-multiplayer.js` | `check-mp-tracks-server`, `check-multiplayer-server` |
| `/api/mp/settings` | `worker-mp-social.js` | `audit-i18n-ui`, `check-christmas-snow-setting`, `check-christmas-theme` e altre 20 |
| `/api/mp/stats` | `worker-mp-social.js` | `check-mp-endless`, `check-mp-tracks-server`, `check-multiplayer-integrity` |
| `/api/mp/status` | `worker-multiplayer.js` | `audit-button-latency`, `check-account-deletion`, `check-account-recovery` e altre 46 |
| `/api/mp/tournaments` | `worker-mp-social.js` | `check-club-life`, `check-mp-requests-ui`, `check-multiplayer-integrity` e altre 2 |
| `/api/mp/tournaments/join` | `worker-mp-social.js` | `check-multiplayer-integrity`, `check-multiplayer-push-events`, `check-multiplayer-v2-contracts` |
| `/api/mp/users` | `worker-multiplayer.js` | `check-multiplayer-friends`, `check-multiplayer-integrity` |
| `/api/push` | `worker.js` | `check-mp-chat`, `check-mp-search`, `check-multiplayer-push-events` e altre 3 |
| `/api/push/prefs` | `worker-push.js` | `check-mp-chat`, `check-mp-search`, `check-multiplayer-push-events` e altre 2 |
| `/api/push/register` | `worker-push.js` | `check-mp-chat`, `check-mp-search`, `check-multiplayer-push-events` e altre 2 |
| `/api/push/status` | `worker-push.js` | `check-push-server`, `check-test-app-api` |
| `/api/push/test` | `worker-push.js` | `check-push-client`, `check-push-server` |
| `/api/push/unregister` | `worker-push.js` | `check-push-client`, `check-push-server` |
| `/api/saves` | `worker-test-access.js`, `worker.js` | `check-account-deletion`, `check-accounts`, `check-deposit` e altre 9 |
| `/api/testlab` | `worker.js` | `check-qa-rewards`, `check-test-app-api`, `check-test-lab` |
| `/api/testlab/items` | `worker-testlab.js` | `check-test-lab` |
| `/api/testlab/qa` | `worker.js` | `check-qa-rewards` |
| `/api/testlab/status` | `worker-testlab.js` | `check-test-app-api`, `check-test-lab` |
| `/api/translate` | `worker-translate.js`, `worker.js` | `check-avatar-combinations`, `check-i18n-auto`, `check-i18n-languages` e altre 3 |
| `/api/translate/status` | `worker-translate.js`, `worker.js` | `check-i18n-auto`, `check-i18n-languages`, `check-test-app-api` |

## Comandi delle pagine (781 famiglie)

Una famiglia è un attributo a cui un pulsante, un menu o un campo risponde. Dove non c'è una prova dedicata, il comando è comunque premuto da `check-every-control` se appartiene a una pagina della carriera.

| Comando | File | Prove dedicate |
|---|---|---|
| `data-accord-answer` | `policy-mode.js` | `check-accords` |
| `data-accord-concession` | `policy-mode.js` | — |
| `data-account-action` | `menu.js` | `check-account-isolation`, `check-every-control`, `check-first-run` e altre 9 |
| `data-action` | `agenda-page.js`, `app.js`… | `audit-button-latency`, `audit-buttons`, `audit-i18n-ui` e altre 212 |
| `data-activity-filter` | `game-mode.js` | — |
| `data-activity-filter-select` | `game-mode.js` | — |
| `data-activity-target` | `game-mode.js` | `check-mp-activities`, `check-mp-immediate` |
| `data-admin-cancel-new` | `admin-panel.js` | — |
| `data-admin-chamber` | `admin-panel.js` | — |
| `data-admin-clear` | `admin-panel.js` | — |
| `data-admin-delete` | `admin-panel.js` | `check-admin-parties`, `check-admin` |
| `data-admin-export` | `admin-panel.js` | — |
| `data-admin-filter` | `admin-panel.js` | `check-admin-parties` |
| `data-admin-hide` | `admin-panel.js` | `check-admin-parties` |
| `data-admin-import` | `admin-panel.js` | — |
| `data-admin-link` | `admin-panel.js` | `check-local-life-ui` |
| `data-admin-link-query` | `admin-panel.js` | — |
| `data-admin-link-select` | `admin-panel.js` | — |
| `data-admin-logo` | `admin-panel.js` | — |
| `data-admin-more` | `admin-panel.js` | `check-admin-parties`, `check-admin` |
| `data-admin-new-party` | `admin-panel.js` | `check-admin-parties`, `check-admin` |
| `data-admin-query` | `admin-panel.js` | `check-admin-parties` |
| `data-admin-remove-role` | `admin-panel.js` | — |
| `data-admin-report` | `admin-panel.js` | — |
| `data-admin-reports-refresh` | `admin-panel.js` | — |
| `data-admin-reset-field` | `admin-panel.js` | — |
| `data-admin-reset-record` | `admin-panel.js` | `check-admin-parties` |
| `data-admin-restore` | `admin-panel.js` | `check-admin-parties`, `check-admin` |
| `data-admin-shared` | `admin-panel.js` | `check-admin` |
| `data-admin-stats-refresh` | `admin-panel.js` | `check-admin-stats` |
| `data-admin-suggest-party` | `admin-panel.js` | — |
| `data-admin-tab` | `admin-panel.js` | `check-admin-e2e`, `check-admin-parties`, `check-admin-stats` |
| `data-admin-unlink` | `admin-panel.js` | — |
| `data-agenda-item` | `game-mode.js` | — |
| `data-alliance-card` | `polls-mode.js` | `check-polls-sections` |
| `data-alliance-report` | `polls-mode.js` | `check-alliance-exit-browser`, `check-alliance-exit`, `check-alliance-invite-ui` e altre 1 |
| `data-alliance-report-dismiss` | `polls-mode.js` | `check-alliance-exit-browser` |
| `data-ally-partner` | `polls-mode.js` | — |
| `data-ally-start` | `polls-mode.js` | `check-alliance-ui` |
| `data-ambition-declare` | `goals-view.js` | `check-legacy`, `check-ui` |
| `data-appoint` | `people-roster.js` | `check-alliance-negotiation`, `check-alliance-rules`, `check-cabinet-life` e altre 21 |
| `data-appoint-from` | `people-roster.js` | `check-people-appointments-ui`, `check-posts-ui` |
| `data-appoint-select` | `organization-mode.js`, `people-roster.js` | `check-people-appointments-ui`, `check-posts-ui` |
| `data-archive-tab` | `archive-hub.js` | `check-ui` |
| `data-area` | `party-life-view.js` | `audit-button-latency`, `audit-i18n-ui`, `check-a11y` e altre 160 |
| `data-article` | `news-view.js` | `check-dialogue-audit`, `check-dialogue-threads`, `check-dossiers` e altre 24 |
| `data-article-speak` | `news-view.js` | `check-news-voice` |
| `data-ask-answer` | `guide-view.js` | `check-ask-game` |
| `data-ask-example` | `guide-view.js` | — |
| `data-ask-open` | `guide-view.js` | `check-ask-game` |
| `data-ask-pick` | `guide-view.js` | `check-ask-game` |
| `data-aula-close` | `aula-view.js` | `check-aula-ui`, `check-floor-i18n`, `check-floor-ui` |
| `data-aula-dismiss` | `game-mode.js` | `check-aula-ui`, `check-floor-ui` |
| `data-aula-live-key` | `game-mode.js` | — |
| `data-aula-local` | `local-mode.js` | — |
| `data-aula-open` | `hemicycle-view.js` | `check-aula-ui`, `check-hemicycle` |
| `data-aula-pause` | `aula-view.js` | `check-aula-ui` |
| `data-aula-skip` | `aula-view.js` | `check-aula-ui` |
| `data-avatar-dialog-close` | `avatar-editor-dialog.js` | `check-every-control`, `check-photo-avatar` |
| `data-avatar-dialog-save` | `avatar-editor-dialog.js` | `check-dialog-focus`, `check-photo-avatar` |
| `data-avatar-field` | `career-wizard.js` | `check-avatar`, `check-pass-ui`, `check-photo-avatar` e altre 1 |
| `data-avatar-photo` | `career-wizard.js` | `check-photo-avatar` |
| `data-avatar-photo-remove` | `career-wizard.js` | — |
| `data-avatar-random` | `career-wizard.js` | `check-avatar` |
| `data-avatar-shape` | `career-wizard.js` | — |
| `data-avatar-shape-reset` | `career-wizard.js` | — |
| `data-beat` | `scene-beats.js` | `check-activity-audit`, `check-activity-scenes-ui`, `check-activity-scenes` e altre 21 |
| `data-beat-add` | `director-controller.js` | — |
| `data-beat-dup` | `director-controller.js` | — |
| `data-beat-field` | `director-controller.js` | — |
| `data-beat-item` | `country-scene-view.js`, `scene-beats.js` | — |
| `data-beat-left` | `director-controller.js` | — |
| `data-beat-remove` | `director-controller.js` | — |
| `data-beat-right` | `director-controller.js` | — |
| `data-bill-more` | `parliament-mode.js` | `check-group-directive-ui`, `check-parliament-page` |
| `data-bill-speak` | `parliament-mode.js` | — |
| `data-bill-vote` | `parliament-mode.js` | `check-laws`, `check-parliament` |
| `data-bloc` | `diplomacy-view.js` | `audit-button-latency`, `audit-i18n-ui`, `check-account-deletion` e altre 201 |
| `data-budget-line` | `finance-mode.js` | — |
| `data-cabinet-agenda` | `cabinet-life-view.js` | — |
| `data-cabinet-kind` | `cabinet-life-view.js` | `check-cabinet-ui` |
| `data-cadre` | `party-life-view.js` | `check-cadres`, `check-calendar-years`, `check-candidacy-cards` e altre 14 |
| `data-cadre-cancel` | `cadre-roster.js` | `check-cadres` |
| `data-cadre-candidate` | `cadre-roster.js` | `check-cadres` |
| `data-cadre-choose` | `cadre-roster.js` | `check-cadres` |
| `data-campaign` | `organization-mode.js` | `check-ads-mrec`, `check-advance-modes`, `check-advance-turn` e altre 132 |
| `data-campaign-activity` | `campaign-mode.js`, `campaign-room.js`… | `check-campaign-countdown`, `check-campaign-order`, `check-campaign-ui` e altre 2 |
| `data-campaign-ally` | `campaign-mode.js` | `check-campaign-ui` |
| `data-campaign-break-alliance` | `campaign-mode.js` | — |
| `data-campaign-event` | `campaign-mode.js` | `check-campaign-countdown` |
| `data-campaign-goto` | `candidacy-cards.js`, `elections-hub.js`… | `check-campaign-goto-ui`, `check-candidacy-access`, `check-candidacy-cards` e altre 3 |
| `data-campaign-setup` | `campaign-mode.js` | `check-campaign-election-id`, `check-campaign-goto-ui`, `check-campaign-ui` e altre 3 |
| `data-campaign-strategy-apply` | `campaign-mode.js` | `check-campaign-ui` |
| `data-campaign-strategy-choice` | `campaign-mode.js` | — |
| `data-campaign-strategy-target` | `campaign-mode.js` | — |
| `data-campaign-strategy-topic` | `campaign-mode.js` | `check-campaign-ui`, `check-campaign` |
| `data-campaign-territory` | `campaign-mode.js` | `check-campaign-order` |
| `data-campaign-topic` | `campaign-mode.js` | `check-campaign-layout`, `check-campaign-order`, `check-campaign-ui` e altre 1 |
| `data-cand-action` | `campaign-mode.js` | `check-candidacy-routes-ui`, `check-independent-path` |
| `data-cand-open` | `campaign-mode.js` | `check-candidacy-routes-ui`, `check-independent-path` |
| `data-cand-partner` | `campaign-mode.js` | — |
| `data-cand-race` | `elections-hub.js` | — |
| `data-cast-add` | `director-controller.js` | — |
| `data-cast-field` | `director-controller.js` | — |
| `data-cast-remove` | `director-controller.js` | — |
| `data-catalog-filter` | `party-archive.js`, `politician-archive.js` | — |
| `data-catalog-more` | `party-archive.js`, `politician-archive.js` | — |
| `data-celebration` | `app.js` | `check-challenges`, `check-confetti`, `check-congress` e altre 6 |
| `data-celebration-dismiss` | `app.js` | — |
| `data-challenge` | `challenge-view.js` | `check-campaign-election-id`, `check-campaign-goto-ui`, `check-challenges-ui` e altre 18 |
| `data-challenge-abandon` | `challenge-view.js` | `check-challenges-ui` |
| `data-challenge-open` | `challenge-view.js` | `check-challenges-ui` |
| `data-challenge-start` | `challenge-view.js` | `check-challenges-ui` |
| `data-cinematic-done` | `country-scene-view.js` | `check-country-scenes` |
| `data-civic-act` | `civic-view.js` | `check-civic` |
| `data-civic-decide` | `civic-view.js` | `check-civic` |
| `data-cl-crest` | `mp-club-page.js` | `check-clubs-ui` |
| `data-cl-cup` | `mp-clubs.js` | — |
| `data-cl-file` | `mp-club-page.js` | `check-clubs-ui` |
| `data-cl-heir` | `mp-club-page.js` | `check-clubs-ui` |
| `data-cl-line` | `mp-clubs.js` | `check-mp-rooms-ui` |
| `data-cl-panel` | `mp-clubs.js` | — |
| `data-cl-see` | `mp-clubs.js` | `check-clubs-ui` |
| `data-cl-tab` | `mp-club-page.js` | `check-clubs-ui` |
| `data-cl-tint` | `mp-club-page.js` | — |
| `data-cl-unsay` | `mp-club-page.js` | `check-clubs-ui` |
| `data-clip` | `social-page.js` | `audit-responsive-ui`, `audit-ui-widths`, `check-avatar-combinations` e altre 27 |
| `data-cloud-delete` | `menu.js` | — |
| `data-cloud-load` | `menu.js` | `check-save-ui`, `check-saves`, `check-two-devices-sync` e altre 2 |
| `data-cloud-row` | `menu.js` | `check-save-ui`, `check-two-devices-sync` |
| `data-coal-election` | `polls-mode.js` | — |
| `data-coalition-filter` | `polls-mode.js` | — |
| `data-coalition-pick` | `polls-mode.js` | — |
| `data-committee-action` | `committees-view.js` | `check-committee-founding`, `check-leaders`, `check-plan-treasury` e altre 1 |
| `data-committee-found` | `committees-view.js` | `check-committee-founding` |
| `data-committee-load` | `committees-view.js` | `check-committee-founding` |
| `data-communication` | `game-mode.js` | `check-career`, `check-finance-activities`, `check-party-roles` e altre 2 |
| `data-community-claim` | `rewards-page.js` | `check-qa-ui`, `check-rewards-page`, `check-rewards-sync` |
| `data-community-follow` | `rewards-page.js` | — |
| `data-community-profile` | `rewards-page.js` | `check-rewards-page` |
| `data-confetti-again` | `menu.js`, `mp-career-view.js`… | `check-outcome-popup` |
| `data-confidence-vote` | `parliament-mode.js` | `check-aula-ui`, `check-cabinet`, `check-consent` e altre 7 |
| `data-confirm` | `menu.js` | `check-account-deletion`, `check-account-isolation`, `check-accounts` e altre 139 |
| `data-confirm-option` | `menu.js` | `check-first-run`, `check-ui` |
| `data-conflict` | `menu.js` | `check-accords`, `check-account-link-quota`, `check-accounts` e altre 32 |
| `data-counter` | `alliance-panels.js` | `check-account-deletion`, `check-accounts`, `check-activity-audit` e altre 38 |
| `data-counter-answer` | `alliance-panels.js` | — |
| `data-country-scene` | `country-scene-view.js` | `check-country-motion-ui`, `check-country-scenes`, `check-every-control` |
| `data-country-scene-choice` | `country-scene-view.js` | `check-country-motion-ui` |
| `data-country-scene-close` | `country-scene-view.js` | `check-country-motion-ui`, `check-every-control` |
| `data-country-scene-group` | `country-scene-view.js` | — |
| `data-country-scene-pause` | `country-scene-view.js` | `check-country-motion-ui` |
| `data-daily-claim` | `daily-prize.js` | `check-rewards-page` |
| `data-daily-double` | `daily-prize.js` | — |
| `data-daily-later` | `daily-prize.js` | `check-rewards-page` |
| `data-daily-popup` | `daily-prize.js` | `check-rewards-page` |
| `data-dash-select` | `country-dashboards.js` | `check-country-dashboards` |
| `data-dash-set` | `country-dashboards.js` | `check-country-dashboards`, `check-dashboards-english` |
| `data-decision` | `local-life-view.js` | `audit-modes`, `check-activity-i18n`, `check-activity-moves` e altre 109 |
| `data-dir-clean` | `director-controller.js` | `check-test-lab-ui` |
| `data-dir-close` | `director-controller.js` | `check-director`, `check-evolution-i18n`, `check-game-families` e altre 1 |
| `data-dir-go` | `director-controller.js` | `check-director` |
| `data-dir-loop` | `director-controller.js` | — |
| `data-dir-next` | `director-controller.js` | `check-director` |
| `data-dir-prev` | `director-controller.js` | — |
| `data-dir-restart` | `director-controller.js` | — |
| `data-dir-skip` | `director-controller.js` | `check-director` |
| `data-dir-speed` | `director-controller.js` | `check-director` |
| `data-dir-toggle` | `director-controller.js` | `check-director` |
| `data-dj-close` | `date-jump.js` | — |
| `data-dj-day` | `date-jump.js` | `check-topbar-date-jump` |
| `data-dj-go` | `date-jump.js` | `check-topbar-date-jump` |
| `data-dj-input` | `date-jump.js` | — |
| `data-dj-month` | `date-jump.js` | — |
| `data-dossier-action` | `dossier-view.js` | `check-dossiers` |
| `data-dp-country` | `diplomacy-view.js` | `check-diplomacy-flags` |
| `data-election-fund` | `finance-mode.js` | `check-funds`, `check-simulation` |
| `data-ep-amend` | `local-mode.js` | `check-ui` |
| `data-ep-rapporteur` | `local-mode.js` | `check-ui` |
| `data-ep-role` | `local-mode.js` | `check-mandates`, `check-ui` |
| `data-eu-act` | `diplomacy-view.js` | `check-management-ui` |
| `data-eu-apply` | `policy-mode.js` | — |
| `data-eu-report` | `policy-mode.js` | — |
| `data-export-close` | `app.js` | `check-export-import` |
| `data-export-copy` | `app.js` | `check-export-import` |
| `data-fact-source` | `territory-chart-view.js` | — |
| `data-feed` | `election-night.js` | `audit-button-latency`, `check-button-response`, `check-close-week-immediate` e altre 8 |
| `data-figure-act` | `people-roster.js` | — |
| `data-floor-choice` | `floor-view.js` | `check-floor-i18n`, `check-floor-ui`, `check-qa-ui` |
| `data-floor-close` | `floor-view.js` | `check-every-control`, `check-floor-ui`, `check-qa-ui` |
| `data-floor-confirm` | `floor-view.js` | `check-floor-i18n`, `check-floor-ui`, `check-qa-ui` |
| `data-floor-open` | `floor-view.js` | `check-floor-i18n`, `check-floor-ui`, `check-qa-ui` |
| `data-floor-review` | `floor-view.js` | `check-floor-i18n` |
| `data-fold-all` | `sections-kit.js` | `check-management-ui` |
| `data-funds-ad` | `funds-ad.js` | `check-funds-ad`, `check-merger-dissolution-browser`, `check-reward-ad-extra` |
| `data-game-activity` | `elections-hub.js`, `game-mode.js`… | `check-e2e-futuro-nazionale`, `check-responsiveness` |
| `data-game-fastforward` | `agenda-page.js`, `candidacy-cards.js`… | `check-responsive`, `check-ui` |
| `data-gov-jump` | `policy-mode.js` | — |
| `data-government-action` | `policy-mode.js` | `check-government-layout`, `check-ui` |
| `data-government-group` | `parliament-mode.js` | — |
| `data-government-support-select` | `parliament-mode.js` | — |
| `data-group-directive` | `parliament-mode.js` | `check-group-directive-ui`, `check-group-directive`, `check-parliament-votes` |
| `data-group-id` | `career-wizard.js` | `check-accords`, `check-admin-e2e`, `check-affiliations` e altre 68 |
| `data-guide` | `program-guide.js` | `audit-responsive-ui`, `check-ask-game`, `check-clubs-ui` e altre 19 |
| `data-guide-card` | `guide-view.js` | `check-guide`, `check-tutorial` |
| `data-guide-jump` | `guide-view.js` | `check-first-run` |
| `data-guide-path` | `guide-view.js` | `check-tutorial-tasks` |
| `data-guide-search` | `guide-view.js` | `check-guide`, `check-tutorial` |
| `data-hall-delete` | `hall-view.js` | `check-hall-of-fame`, `check-legacy`, `check-ui` |
| `data-hall-entry` | `hall-view.js` | `check-hall-of-fame` |
| `data-hall-legacy` | `hall-view.js` | `check-hall-of-fame`, `check-legacy`, `check-ui` |
| `data-hemi-chamber` | `hemicycle-view.js` | `check-hemicycle`, `check-page-entry`, `check-parliament-page` e altre 2 |
| `data-hemi-close` | `hemicycle-view.js` | `check-parliament-roster` |
| `data-hemi-color` | `hemicycle-view.js` | — |
| `data-hemi-filter` | `hemicycle-view.js` | `check-hemicycle`, `check-parliament-roster`, `check-responsive` |
| `data-hemi-filter-group` | `hemicycle-view.js` | — |
| `data-hemi-filter-party` | `hemicycle-view.js` | `check-hemicycle` |
| `data-hemi-locate` | `hemicycle-view.js` | `check-hemicycle`, `check-parliament-roster` |
| `data-hemi-more` | `hemicycle-view.js` | `check-hemicycle`, `check-parliament-roster` |
| `data-hemi-reset` | `hemicycle-view.js` | `check-parliament-roster`, `check-responsive` |
| `data-hemi-seat` | `hemicycle-view.js`, `members-view.js` | `check-hemicycle`, `check-parliament-page`, `check-parliament-roster` |
| `data-hemi-vote` | `parliament-mode.js` | — |
| `data-history-open` | `menu.js` | — |
| `data-history-restore` | `menu.js` | — |
| `data-home-expand` | `game-mode.js` | — |
| `data-home-news-dismiss` | `game-mode.js` | `check-news-radio` |
| `data-hub-` | `hub-pass.js`, `hub-profile.js` | `check-account-i18n`, `check-assets`, `check-chests-ui` e altre 17 |
| `data-hub-assign` | `hub-deposit.js` | `check-hub-ui` |
| `data-hub-avatar` | `hub-profile.js` | `check-pass-ui`, `check-profile-ui` |
| `data-hub-cancel` | `hub-deposit.js` | — |
| `data-hub-career` | `hub-deposit.js` | — |
| `data-hub-category` | `hub-achievements.js` | `check-hub-ui` |
| `data-hub-cell` | `hub-pass.js` | `check-chests-ui`, `check-pass-ui` |
| `data-hub-chest` | `hub-deposit.js` | `check-chests-ui` |
| `data-hub-claim` | `hub-deposit.js` | `check-hub-ui` |
| `data-hub-claim-all` | `hub-deposit.js` | — |
| `data-hub-close` | `hub-controller.js` | `check-daily-promo`, `check-every-control`, `check-pass-promo` e altre 2 |
| `data-hub-double` | `hub-deposit.js`, `hub-rewards.js` | `check-thanks-ui` |
| `data-hub-draft` | `hub-profile.js` | `check-profile-ui` |
| `data-hub-edit` | `hub-profile.js` | `check-profile-ui` |
| `data-hub-filter` | `hub-deposit.js` | — |
| `data-hub-item` | `hub-profile.js` | `check-profile-ui` |
| `data-hub-limit` | `hub-deposit.js` | — |
| `data-hub-link` | `hub-deposit.js` | — |
| `data-hub-login` | `hub-controller.js` | — |
| `data-hub-next` | `hub-deposit.js` | — |
| `data-hub-old` | `hub-pass.js` | — |
| `data-hub-open` | `daily-prize.js`, `mp-shell.js`… | — |
| `data-hub-option` | `hub-deposit.js` | `check-hub-ui` |
| `data-hub-pass-claim` | `hub-deposit.js`, `hub-pass.js` | `check-chests-ui`, `check-pass-ui` |
| `data-hub-past` | `hub-pass.js` | `check-pass-ui` |
| `data-hub-play` | `hub-pass.js` | — |
| `data-hub-premium` | `hub-pass.js` | `check-pass-ui` |
| `data-hub-qa` | `hub-controller.js` | — |
| `data-hub-quest` | `hub-pass.js` | `check-pass-ui` |
| `data-hub-refresh` | `hub-achievements.js`, `hub-controller.js`… | — |
| `data-hub-release` | `hub-deposit.js` | — |
| `data-hub-scroll` | `hub-pass.js` | — |
| `data-hub-sheet` | `hub-deposit.js`, `hub-profile.js` | `check-profile-ui` |
| `data-hub-shop` | `hub-profile.js` | — |
| `data-hub-show` | `hub-profile.js` | — |
| `data-hub-show-save` | `hub-profile.js` | — |
| `data-hub-slot` | `hub-profile.js` | `check-chests-ui`, `check-profile-ui` |
| `data-hub-spin` | `hub-rewards.js` | `check-thanks-ui`, `check-wheel-ui` |
| `data-hub-state` | `hub-deposit.js` | `check-chests-ui`, `check-hub-ui`, `check-rewards-mobile` |
| `data-hub-stop` | `hub-pass.js` | — |
| `data-hub-tab` | `hub-controller.js`, `hub-deposit.js`… | `check-chests-ui`, `check-hub-ui`, `check-pass-bar` e altre 6 |
| `data-hub-taken` | `hub-deposit.js` | — |
| `data-hub-test` | `hub-pass.js` | `check-chests-ui`, `check-pass-ui` |
| `data-hub-unwear` | `hub-profile.js` | — |
| `data-hub-wear` | `hub-profile.js` | `check-profile-ui` |
| `data-hub-wheel` | `hub-rewards.js` | `check-rewards-mobile`, `check-thanks-ui`, `check-wheel-ui` |
| `data-hub-xp` | `hub-pass.js` | — |
| `data-ini-deposit` | `initiative-mode.js` | `check-initiatives-ui` |
| `data-ini-organize` | `initiative-mode.js` | — |
| `data-ini-topic` | `initiative-mode.js` | `check-initiatives-guided` |
| `data-ini-withdraw` | `initiative-mode.js` | — |
| `data-initiative` | `local-life-view.js` | `check-campaign-depth`, `check-campaign-rivals`, `check-citizen-requests` e altre 17 |
| `data-invest` | `finance-mode.js` | `check-election-night-ui`, `check-finance-activities`, `check-finance-order` e altre 31 |
| `data-invite-select` | `polls-mode.js` | `check-alliance-exit-browser`, `check-alliance-invite-ui` |
| `data-is-` | `item-sheet.js` | `audit-button-latency`, `audit-buttons`, `check-account-isolation` e altre 86 |
| `data-is-action` | `item-sheet.js` | `check-profile-ui` |
| `data-is-close` | `item-sheet.js` | `check-local`, `check-preview`, `check-ui` |
| `data-kind` | `app.js`, `party-identity.js` | `audit-button-latency`, `audit-modes`, `audit-responsive-ui` e altre 307 |
| `data-kx-` | `chest-scene.js` | `check-casse-ui`, `check-chest-opening`, `check-chests-ui` |
| `data-kx-close` | `chest-scene.js` | `check-casse-ui`, `check-chest-opening`, `check-chests-ui` |
| `data-kx-item` | `chest-scene.js` | — |
| `data-kx-open` | `chest-scene.js` | `check-casse-ui`, `check-chest-opening`, `check-chests-ui` |
| `data-lab-clone` | `lab-view.js` | `check-test-lab-ui` |
| `data-lab-cmd` | `lab-view.js` | `check-test-lab-ui` |
| `data-lab-delete` | `lab-view.js` | `check-test-lab-ui` |
| `data-lab-director` | `lab-view.js` | `check-test-lab-ui` |
| `data-lab-filter` | `lab-view.js` | `check-test-lab-ui` |
| `data-lab-load` | `lab-view.js` | `check-test-lab-ui` |
| `data-lab-save` | `lab-view.js` | `check-test-lab-ui` |
| `data-lab-search` | `lab-view.js` | `check-test-lab-ui` |
| `data-lab-undo` | `lab-view.js` | `check-lab-commands`, `check-test-lab-ui` |
| `data-language-choice` | `menu.js` | `check-first-run`, `check-i18n`, `check-language-flow` e altre 3 |
| `data-law-action` | `parliament-mode.js` | — |
| `data-law-compromise` | `parliament-mode.js` | — |
| `data-law-confidence` | `policy-mode.js` | — |
| `data-law-cycle` | `people-view.js` | `check-data-coherence`, `check-lab-commands`, `check-law-pipeline` e altre 1 |
| `data-law-demand` | `policy-mode.js` | — |
| `data-law-group-select` | `parliament-mode.js` | — |
| `data-law-negotiate` | `parliament-mode.js` | — |
| `data-law-patch` | `policy-mode.js` | `check-ui` |
| `data-law-withdraw` | `policy-mode.js` | — |
| `data-level` | `career-wizard.js`, `committees-view.js` | `audit-buttons`, `audit-i18n-ui`, `audit-modes` e altre 319 |
| `data-life-act` | `people-view.js` | — |
| `data-life-cadre` | `party-life-view.js` | `check-cadres`, `check-committee-founding`, `check-leaders` e altre 1 |
| `data-life-congress` | `party-life-view.js` | `check-congress-ui`, `check-congress` |
| `data-life-decide` | `people-view.js` | — |
| `data-life-decision` | `local-life-view.js` | `check-local-life-ui` |
| `data-life-dissolve` | `party-life-view.js` | `check-merger-dissolution-browser` |
| `data-life-field` | `party-life-view.js` | `check-congress-ui`, `check-merger-identity-browser` |
| `data-life-follower` | `party-life-view.js` | — |
| `data-life-found` | `party-life-view.js` | `check-found-from-independent`, `check-party-founding-career`, `check-party-founding-ui` e altre 2 |
| `data-life-initiative` | `local-life-view.js` | — |
| `data-life-logo-clear` | `party-life-view.js` | — |
| `data-life-logo-upload` | `party-life-view.js` | `check-party-founding-career`, `check-party-founding-ui` |
| `data-life-merge` | `party-life-view.js` | `check-merger-identity-browser`, `check-party-founding`, `check-party-life` |
| `data-life-pact-break` | `party-life-view.js` | `check-pacts-table` |
| `data-life-rebuild` | `party-life-view.js` | `check-party-life` |
| `data-life-rename` | `party-life-view.js` | `check-party-founding`, `check-party-life` |
| `data-life-request` | `party-life-view.js` | `check-party-life` |
| `data-life-toggle` | `people-view.js` | — |
| `data-list` | `people-roster.js` | `audit-button-latency`, `audit-buttons`, `audit-responsive-ui` e altre 345 |
| `data-list-compose` | `people-roster.js` | — |
| `data-list-move` | `people-roster.js` | `check-people-membership` |
| `data-local-concede` | `local-mode.js` | — |
| `data-local-inst` | `local-mode.js` | `check-local-territories`, `check-mandates`, `check-province` e altre 1 |
| `data-local-question` | `local-mode.js` | `check-mandates`, `check-ui` |
| `data-local-search` | `local-mode.js` | `check-parliament-roster` |
| `data-local-seat` | `local-mode.js` | `check-local`, `check-parliament-roster`, `check-province` e altre 1 |
| `data-local-section` | `local-life-view.js` | `check-local`, `check-mandates`, `check-province` e altre 2 |
| `data-local-tax` | `local-mode.js` | `check-local-life`, `check-local`, `check-mandates` e altre 5 |
| `data-local-vote` | `local-mode.js` | `check-ui` |
| `data-local-withdraw` | `local-mode.js` | `check-mandates` |
| `data-logo-edit` | `logo-editor-view.js` | `check-logo-catalog`, `check-mp-party-parity`, `check-wizard-logo-sync` |
| `data-logo-edit-color` | `logo-editor-view.js` | `check-logo-catalog`, `check-mp-party-parity` |
| `data-logo-edit-reset` | `logo-editor-view.js` | `check-logo-catalog`, `check-mp-party-parity` |
| `data-logo-file` | `logo-catalog.js` | `check-logo-catalog`, `check-party-founding-career` |
| `data-logo-import-decision` | `logo-catalog.js` | `check-logo-archive-ui` |
| `data-logo-import-file` | `logo-catalog.js` | `check-logo-archive-ui`, `check-logo-import-visible` |
| `data-logo-party-id` | `logo-catalog.js` | `check-logo-catalog`, `check-logo-import-visible` |
| `data-logo-query` | `logo-catalog.js` | `check-logo-catalog` |
| `data-logo-secondary` | `career-wizard.js` | `check-party-logo` |
| `data-logo-url` | `logo-catalog.js` | `check-bidimedia-poll`, `check-logo-catalog`, `check-party-founding-career` e altre 4 |
| `data-mandate` | `staff-view.js` | `check-affiliations`, `check-calendar`, `check-campaign-depth` e altre 38 |
| `data-map-region` | `career-wizard.js`, `wizard-map.js` | `check-wizard-map` |
| `data-mc-answer` | `mp-career-view.js` | `check-mp-career-ui` |
| `data-mc-debate-answer` | `mp-career-view.js` | `check-mp-career-ui` |
| `data-mc-debate-new` | `mp-career-view.js` | — |
| `data-mc-flag` | `mp-career.js` | — |
| `data-mc-friend` | `mp-career.js` | — |
| `data-mc-go` | `match-page.js` | `check-mp-career-ui`, `check-mp-every-control`, `check-mp-page-parity` e altre 1 |
| `data-mc-jab` | `mp-career-view.js` | — |
| `data-mc-ladder` | `mp-career.js` | — |
| `data-mc-ladder-scope` | `mp-career.js` | — |
| `data-mc-leave` | `mp-career-view.js` | — |
| `data-mc-metric` | `mp-career-view.js` | — |
| `data-mc-pact` | `mp-career-view.js` | — |
| `data-mc-pause-live` | `mp-career-view.js` | — |
| `data-mc-room-row` | `mp-career.js` | — |
| `data-mc-say` | `mp-career-view.js` | `check-mp-career-ui` |
| `data-mc-set` | `mp-career.js` | `check-mp-locks-ui`, `check-mp-rooms-ui` |
| `data-mc-sub` | `mp-career-view.js` | — |
| `data-mc-substitute` | `mp-career-view.js` | — |
| `data-mc-tab` | `mp-career-view.js` | `check-mp-career-ui`, `check-mp-locks-ui` |
| `data-mc-to` | `mp-career-view.js` | — |
| `data-mc-topic` | `mp-career-view.js` | — |
| `data-member-scope` | `career-wizard.js` | `check-starting-member` |
| `data-membership-apply` | `organization-mode.js` | `check-membership` |
| `data-membership-campaign` | `organization-mode.js` | — |
| `data-membership-custom` | `organization-mode.js` | `check-membership` |
| `data-membership-fee` | `organization-mode.js` | `check-membership` |
| `data-menu` | `menu.js`, `multiplayer-page.js`… | `audit-button-latency`, `audit-i18n-ui`, `audit-responsive-ui` e altre 158 |
| `data-menu-action` | `app.js`, `menu.js` | `audit-button-latency`, `check-account-isolation`, `check-every-control` e altre 6 |
| `data-menu-close` | `menu.js` | `audit-i18n-ui`, `audit-responsive-ui`, `check-guide` e altre 12 |
| `data-menu-import` | `menu.js` | `check-export-import` |
| `data-merge-partner` | `party-life-view.js` | — |
| `data-min-colleague` | `ministry-view.js` | — |
| `data-ministry-kind` | `ministry-view.js` | `check-ministry-ui` |
| `data-mobile-close` | `app.js` | `check-contact`, `check-more-menu` |
| `data-movement-act` | `policy-mode.js` | `check-radical-movement-ui`, `check-radical-movement` |
| `data-movement-decide` | `policy-mode.js` | `check-radical-movement` |
| `data-movement-found` | `policy-mode.js` | `check-radical-movement-ui` |
| `data-movement-name` | `policy-mode.js` | `check-radical-movement-ui` |
| `data-mp-abandon` | `mp-match.js` | — |
| `data-mp-add` | `mp-match.js` | `check-mp-activities-ui`, `check-mp-immediate-ui`, `check-multiplayer-ui` e altre 1 |
| `data-mp-ai-level` | `mp-match.js` | — |
| `data-mp-aim` | `mp-match.js` | `check-mp-activities-ui` |
| `data-mp-appoint` | `mp-match.js` | `check-mp-immediate-ui` |
| `data-mp-bill` | `mp-match.js` | `check-mp-laws-ui` |
| `data-mp-challenge` | `mp-chat.js`, `mp-club-page.js` | `check-clubs-ui`, `check-multiplayer-friends-ui` |
| `data-mp-challenge-card` | `mp-social.js` | — |
| `data-mp-chart` | `mp-match.js` | `check-multiplayer-ui` |
| `data-mp-chat` | `mp-chat.js`, `mp-social.js` | `check-mp-social-ui`, `check-reactions-ui` |
| `data-mp-conclude` | `mp-match.js` | — |
| `data-mp-confirm` | `mp-match.js`, `mp-shell.js` | `check-lost-game-ui`, `check-mp-activities-ui`, `check-mp-immediate-ui` e altre 3 |
| `data-mp-contrast` | `mp-match.js` | — |
| `data-mp-copy` | `mp-match.js` | — |
| `data-mp-court` | `mp-match.js` | `check-mp-pages-ui` |
| `data-mp-create` | `mp-wizard.js` | `audit-button-latency`, `check-mp-party-parity`, `check-multiplayer-friends-ui` e altre 2 |
| `data-mp-deal` | `mp-match.js` | `check-multiplayer-ui` |
| `data-mp-deal-pay` | `mp-match.js` | — |
| `data-mp-deal-reform` | `mp-match.js` | — |
| `data-mp-deal-send` | `mp-match.js` | — |
| `data-mp-deal-t` | `mp-match.js` | — |
| `data-mp-deal-type` | `mp-match.js` | — |
| `data-mp-deal-weeks` | `mp-match.js` | — |
| `data-mp-dealfilter` | `mp-match.js` | — |
| `data-mp-dismiss` | `multiplayer-page.js` | `check-mp-activities-ui`, `check-mp-requests-ui` |
| `data-mp-draft-go` | `mp-match.js` | — |
| `data-mp-ext` | `mp-match.js` | `check-mp-activities-ui` |
| `data-mp-fee` | `mp-match.js` | `check-mp-immediate-ui` |
| `data-mp-focus` | `mp-match.js` | `check-mp-immediate-ui`, `check-mp-pages-ui` |
| `data-mp-fr-send` | `mp-match.js` | `check-mp-pages-ui`, `check-multiplayer-friends-ui` |
| `data-mp-games` | `mp-social.js` | `check-lost-game-ui`, `check-mp-social-ui`, `check-multiplayer-ui` e altre 1 |
| `data-mp-goto` | `mp-match.js`, `mp-pages.js` | — |
| `data-mp-govt` | `mp-match.js` | — |
| `data-mp-invite` | `mp-match.js` | — |
| `data-mp-keep-waiting` | `mp-match.js` | — |
| `data-mp-less` | `mp-shell.js` | `check-mp-more-menu`, `check-mp-pages-ui` |
| `data-mp-lobby` | `mp-social.js` | `audit-button-latency`, `check-mp-lobby-ui`, `check-mp-locks-ui` e altre 4 |
| `data-mp-lobby-format` | `mp-lobby.js` | `check-mp-lobby-ui` |
| `data-mp-lobby-game` | `mp-lobby.js` | `check-mp-lobby-ui` |
| `data-mp-new` | `mp-match.js` | `audit-button-latency`, `check-mp-party-parity`, `check-multiplayer-ui` e altre 1 |
| `data-mp-news-close` | `mp-notice.js` | — |
| `data-mp-news-open` | `mp-notice.js` | — |
| `data-mp-program` | `mp-match.js` | — |
| `data-mp-program-set` | `mp-match.js` | — |
| `data-mp-react-locked` | `mp-chat.js` | — |
| `data-mp-reform` | `mp-match.js` | — |
| `data-mp-rematch` | `mp-match.js` | `check-multiplayer-ui`, `check-multiplayer-v2-ui` |
| `data-mp-report` | `mp-chat.js`, `mp-club-page.js`… | `check-mp-social-ui` |
| `data-mp-respond` | `mp-match.js` | `check-mp-immediate-ui` |
| `data-mp-retry` | `multiplayer-page.js` | `check-lost-game-ui` |
| `data-mp-revoke` | `mp-match.js` | — |
| `data-mp-rk` | `multiplayer-v2.js` | `check-mp-social-ui`, `check-multiplayer-v2-ui`, `check-season-history-ui` |
| `data-mp-rm` | `mp-social.js` | `check-multiplayer-v2-ui` |
| `data-mp-rm-send` | `mp-social.js` | `check-multiplayer-v2-ui` |
| `data-mp-say` | `mp-match.js` | `check-mp-pages-ui`, `check-mp-social-ui` |
| `data-mp-scrub` | `mp-match.js` | `check-multiplayer-ui` |
| `data-mp-search-news` | `mp-social.js` | — |
| `data-mp-season` | `mp-history.js` | `check-season-history-ui` |
| `data-mp-season-more` | `mp-history.js` | `check-season-history-ui` |
| `data-mp-service` | `mp-match.js` | `check-mp-laws-ui` |
| `data-mp-setting` | `mp-social.js` | `check-mp-requests-ui` |
| `data-mp-share` | `mp-match.js` | — |
| `data-mp-slate` | `mp-match.js` | `check-mp-immediate-ui`, `check-mp-pages-ui` |
| `data-mp-start` | `mp-match.js` | `audit-button-latency`, `check-multiplayer-ui`, `check-multiplayer-v2-ui` |
| `data-mp-step` | `mp-wizard.js` | — |
| `data-mp-tab` | `mp-match.js` | `audit-button-latency`, `check-mp-activities-ui`, `check-mp-immediate-ui` e altre 5 |
| `data-mp-talk` | `mp-match.js` | `check-mp-pages-ui`, `check-mp-social-ui` |
| `data-mp-town` | `mp-match.js` | `check-mp-laws-ui` |
| `data-mp-tsize` | `mp-social.js` | — |
| `data-mp-view` | `mp-chat.js`, `mp-match.js`… | `audit-button-latency`, `check-clubs-ui`, `check-daily-promo` e altre 17 |
| `data-mp-week` | `mp-match.js` | — |
| `data-mp-who` | `mp-club-page.js`, `mp-shell.js` | `check-profile-ui` |
| `data-mp-zone` | `mp-pages.js` | `check-mp-pages-ui` |
| `data-mpc-back` | `mp-chat.js` | `check-mp-social-ui` |
| `data-mpc-clear` | `mp-chat.js` | — |
| `data-mpc-mute` | `mp-chat.js` | `check-mp-social-ui` |
| `data-mpc-older` | `mp-chat.js` | — |
| `data-mpc-retry` | `mp-chat.js` | `check-mp-social-ui` |
| `data-mpc-tray` | `mp-chat.js` | `check-mp-social-ui`, `check-reactions-ui` |
| `data-mpw-cancel` | `mp-wizard.js` | `audit-button-latency`, `check-multiplayer-ui`, `check-multiplayer-v2-ui` |
| `data-mpw-jump` | `mp-wizard.js` | — |
| `data-mpw-next` | `mp-wizard.js` | — |
| `data-mpw-retry` | `mp-wizard.js` | — |
| `data-mt-` | `match-talk.js` | `check-mp-career-ui`, `check-mp-every-control` |
| `data-mt-close` | `match-talk.js` | `check-mp-career-ui`, `check-mp-every-control` |
| `data-mt-friend` | `match-talk.js` | — |
| `data-mt-say` | `match-talk.js` | `check-mp-career-ui` |
| `data-mt-tab` | `match-talk.js` | `check-mp-career-ui` |
| `data-municipality-code` | `career-wizard.js` | `audit-i18n-ui`, `check-avatar`, `check-calendar-gap` e altre 81 |
| `data-national-coalition` | `national-view.js` | — |
| `data-national-line` | `national-view.js` | — |
| `data-nav` | `action-first.js`, `agenda-page.js`… | `audit-ui-widths`, `check-alliance-exit-browser`, `check-appodeal-safety` e altre 109 |
| `data-news-filter` | `game-mode.js`, `news-view.js` | `check-news-radio`, `check-news-voice`, `check-notices` e altre 3 |
| `data-news-goto` | `news-view.js` | `check-news-radio` |
| `data-news-popup` | `news-view.js` | `audit-button-latency`, `audit-buttons`, `audit-responsive-ui` e altre 73 |
| `data-news-popup-close` | `news-view.js` | `audit-responsive-ui`, `audit-ui-widths`, `check-a11y` e altre 24 |
| `data-news-popup-open` | `news-view.js` | `check-news-voice` |
| `data-news-popup-optout` | `news-view.js` | `check-news-popup-setting` |
| `data-news-read-all` | `news-view.js` | — |
| `data-news-real` | `news-view.js` | — |
| `data-night-area` | `election-night.js` | — |
| `data-night-conclude` | `election-night.js` | `check-election-night-ui` |
| `data-night-next` | `election-night.js` | `check-election-night-language`, `check-election-night-ui` |
| `data-night-say` | `election-night.js` | `check-election-night-language`, `check-election-night-ui` |
| `data-notices-clear` | `news-view.js` | — |
| `data-obs-area` | `observatory-view.js` | `check-alliance-exit-browser`, `check-chart-layout`, `check-observatory-page` e altre 2 |
| `data-office` | `campaign-room.js`, `party-office-view.js`… | `audit-i18n-ui`, `check-activity-moves`, `check-admin` e altre 103 |
| `data-office-confirm` | `diplomacy-view.js` | — |
| `data-office-who` | `party-office-view.js` | — |
| `data-official-appoint` | `organization-mode.js` | `check-posts-ui` |
| `data-official-go` | `organization-mode.js` | — |
| `data-official-renew` | `organization-mode.js` | `check-party-roles`, `check-posts-ui` |
| `data-official-revoke` | `organization-mode.js` | `check-posts-ui` |
| `data-official-section` | `organization-mode.js` | `check-posts-ui` |
| `data-official-tier` | `organization-mode.js` | — |
| `data-official-vote` | `organization-mode.js` | `check-posts-ui` |
| `data-org-tab` | `organization-mode.js` | `check-posts-ui`, `check-primaries`, `check-sixth-round-ui` |
| `data-outcome` | `outcome-scene.js` | `audit-modes`, `audit-responsive-ui`, `audit-ui-widths` e altre 130 |
| `data-outcome-dismiss` | `outcome-scene.js` | `audit-responsive-ui`, `audit-ui-widths`, `check-a11y` e altre 15 |
| `data-outline-target` | `page-outline.js` | `check-page-outline` |
| `data-outline-top` | `page-outline.js` | `check-page-outline` |
| `data-pa-close` | `photo-avatar.js` | — |
| `data-pa-drop` | `photo-avatar.js` | `check-photo-avatar` |
| `data-pa-file` | `photo-avatar.js` | `check-photo-avatar` |
| `data-pa-refit` | `photo-avatar.js` | — |
| `data-pa-rotate` | `photo-avatar.js` | — |
| `data-pa-save` | `photo-avatar.js` | `check-photo-avatar` |
| `data-pa-trait` | `photo-avatar.js` | `check-photo-avatar` |
| `data-pa-zoom` | `photo-avatar.js` | `check-photo-avatar` |
| `data-parliament-action` | `career-page.js`, `parliament-mode.js` | `check-parliament`, `check-ui` |
| `data-party-action` | `career-page.js`, `game-mode.js`… | `check-party-leave-ui`, `check-president-rules` |
| `data-party-criterion` | `career-wizard.js` | `check-wizard-party-filter` |
| `data-party-current` | `game-mode.js`, `party-life-view.js` | — |
| `data-party-id` | `career-wizard.js` | `check-accounts`, `check-admin-e2e`, `check-admin-parties` e altre 167 |
| `data-party-join` | `game-mode.js` | `check-party-leave-ui` |
| `data-party-mode` | `career-wizard.js` | `audit-modes`, `check-affiliations`, `check-agenda-activities` e altre 92 |
| `data-party-op` | `finance-mode.js` | `check-party-life`, `check-party-treasury-ops-ui`, `check-party-treasury-ops` |
| `data-party-op-start` | `finance-mode.js` | `check-party-treasury-ops-ui` |
| `data-party-orient` | `career-wizard.js` | `check-agenda-activities`, `check-career`, `check-coalition-elections` e altre 33 |
| `data-party-priority` | `finance-mode.js` | — |
| `data-party-profile` | `campaign-mode.js`, `party-archive.js` | `check-admin`, `check-affiliations`, `check-document` e altre 1 |
| `data-pass-card-hide` | `pass-promo.js` | — |
| `data-pass-promo` | `pass-promo.js` | `check-pass-promo` |
| `data-pday` | `daily-promo.js` | `check-daily-promo`, `check-thanks-ui` |
| `data-pdc-context` | `career-wizard.js` | `check-avatar`, `check-onboarding`, `check-start` |
| `data-people-compare` | `people-roster.js` | — |
| `data-people-reset` | `people-roster.js` | `check-scenarios-people-ui` |
| `data-people-search` | `people-roster.js` | `check-scenarios-people-ui` |
| `data-people-select` | `people-roster.js` | `check-scenarios-people-ui` |
| `data-people-sort` | `people-roster.js` | `check-scenarios-people-ui` |
| `data-person` | `people-roster.js` | `audit-button-latency`, `audit-buttons`, `audit-i18n-ui` e altre 221 |
| `data-pl-merge` | `party-life-view.js` | — |
| `data-plan-activity` | `campaign-room.js` | — |
| `data-plan-add` | `plan-view.js` | `check-activity-scenes-ui`, `check-plan-staff-ui` |
| `data-plan-area` | `campaign-room.js` | — |
| `data-plan-clear` | `plan-view.js` | `check-plan-staff-ui` |
| `data-plan-remove` | `plan-view.js` | `check-plan-staff-ui` |
| `data-plan-run` | `plan-view.js` | `check-plan-staff-ui` |
| `data-plan-topic` | `campaign-room.js` | — |
| `data-plan-tray` | `plan-view.js` | `check-plan-staff-ui` |
| `data-policy-area` | `policy-mode.js` | — |
| `data-policy-financing` | `policy-mode.js` | — |
| `data-politician-profile` | `archive-hub.js`, `party-archive.js`… | `check-ui` |
| `data-poll-fit` | `career-wizard.js` | `check-poll-scenario` |
| `data-poll-new-seed` | `career-wizard.js` | `check-poll-scenario` |
| `data-poll-reset` | `career-wizard.js` | — |
| `data-poll-seed` | `career-wizard.js` | `check-poll-scenario` |
| `data-pose-field` | `director-controller.js` | — |
| `data-position` | `people-roster.js` | `audit-responsive-ui`, `audit-ui-widths`, `check-activity-i18n` e altre 116 |
| `data-presidency-action` | `game-mode.js`, `presidency-view.js` | `check-presidency`, `check-president-rules` |
| `data-presidency-field` | `game-mode.js`, `presidency-view.js` | — |
| `data-primaries-action` | `primaries-panel.js` | `check-double-submit`, `check-primaries-rules`, `check-primaries` |
| `data-primaries-candidate` | `primaries-panel.js` | `check-primaries-rules` |
| `data-primaries-target` | `primaries-panel.js` | — |
| `data-priority-remove` | `app.js` | `check-priorities-ui` |
| `data-profile-close` | `party-archive.js`, `politician-archive.js` | `check-ui` |
| `data-program-submit` | `policy-mode.js` | `check-priorities-ui`, `check-ui` |
| `data-program-theme` | `alliance-panels.js` | `check-alliance-ui`, `check-pci-program-ui` |
| `data-programme` | `news-view.js` | `check-alliance-negotiation`, `check-alliance-rules`, `check-alliance-ui` e altre 40 |
| `data-project-stop` | `policy-mode.js` | — |
| `data-project-type` | `policy-mode.js` | — |
| `data-promise-adopt` | `program-view.js` | — |
| `data-promise-announce` | `program-view.js` | `check-program-ui` |
| `data-promise-priority` | `program-view.js` | — |
| `data-promise-reminder` | `promise-reminder.js` | `check-promise-reminders` |
| `data-promise-withdraw` | `program-view.js` | `check-program-ui` |
| `data-proposal-bill` | `program-view.js` | — |
| `data-proposal-delete` | `program-view.js` | — |
| `data-proposal-move` | `program-view.js` | — |
| `data-proposal-state` | `program-view.js` | — |
| `data-protest-answer` | `protest-scene.js` | `check-local-life-ui` |
| `data-protest-card` | `protest-scene.js` | — |
| `data-protest-later` | `protest-scene.js` | `check-every-control`, `check-local-life-ui`, `check-page-flash` |
| `data-push-action` | `menu.js` | — |
| `data-push-category-set` | `menu.js` | — |
| `data-push-quiet` | `menu.js` | — |
| `data-pv-toggle` | `preview-player.js` | `check-preview`, `check-shop-ui` |
| `data-r` | `mp-shell.js` | `audit-button-latency`, `audit-buttons`, `audit-i18n-ui` e altre 639 |
| `data-race-action` | `elections-hub.js` | `check-candidate-roster-ui`, `check-ui` |
| `data-race-pick` | `elections-hub.js` | `check-candidate-roster-ui`, `check-responsive`, `check-ui` |
| `data-radical-answer` | `policy-mode.js` | — |
| `data-radical-promote` | `policy-mode.js` | `check-radical-change`, `check-radical-movement-ui` |
| `data-radio-play` | `news-view.js` | `check-news-radio`, `check-news-voice` |
| `data-radio-speak` | `news-view.js` | `check-news-voice` |
| `data-range` | `policy-mode.js` | `check-campaign-depth`, `check-candidate-quality`, `check-chart-layout` e altre 30 |
| `data-rank` | `territory-charts.js` | `check-agenda-activities`, `check-agenda-races`, `check-alliance-exit-browser` e altre 94 |
| `data-real-law-amend` | `real-laws.js` | — |
| `data-real-law-filter` | `real-laws.js` | — |
| `data-real-law-more` | `real-laws.js` | `check-parliament-page` |
| `data-ref-act` | `referendum-mode.js` | `check-referendum-ui` |
| `data-ref-collect` | `referendum-mode.js` | — |
| `data-ref-request` | `referendum-mode.js` | — |
| `data-ref-side` | `referendum-mode.js` | — |
| `data-ref-suggest` | `referendum-mode.js` | `check-referendum-guided` |
| `data-referendum-card` | `referendum-mode.js` | `check-referendum-guided`, `check-referendum-ui` |
| `data-regime-act` | `power-home.js`, `regime-view.js` | `audit-modes`, `check-alt-careers`, `check-alternative-modes` e altre 6 |
| `data-regime-org-act` | `regime-people-view.js` | `check-mode-matrix` |
| `data-regime-person` | `regime-people-view.js` | — |
| `data-regime-scene` | `regime-view.js` | `check-game-families` |
| `data-reminder-later` | `promise-reminder.js` | `check-promise-reminders` |
| `data-reminder-open` | `promise-reminder.js` | `check-promise-reminders` |
| `data-replay` | `hub-profile.js`, `match-talk.js`… | `check-activity-moves`, `check-aula-ui`, `check-billing-verifier` e altre 11 |
| `data-report-close` | `menu.js` | `audit-responsive-ui`, `check-a11y`, `check-alliance-invite-ui` e altre 33 |
| `data-req-act` | `initiative-mode.js` | `check-initiatives-ui` |
| `data-reserve` | `finance-mode.js` | `check-banner-layout`, `check-campaign-ui`, `check-deposit` e altre 21 |
| `data-reserve-release` | `finance-mode.js` | — |
| `data-resign` | `hall-view.js` | `check-annual-elections`, `check-ask-game`, `check-cabinet-life` e altre 11 |
| `data-retire` | `hall-view.js` | `audit-i18n-ui`, `check-alternative-modes`, `check-chests` e altre 3 |
| `data-review-card` | `review-card.js` | `check-review-prompt-flow`, `check-review-prompt` |
| `data-review-later` | `review-card.js` | `check-review-prompt-flow`, `check-review-prompt` |
| `data-review-open` | `review-card.js` | `check-review-prompt` |
| `data-revision-use` | `referendum-mode.js` | `check-referendum-guided` |
| `data-reward-notice` | `rewards-page.js` | `check-rewards-page`, `check-rewards-sync` |
| `data-reward-notice-dismiss` | `rewards-page.js` | `check-rewards-page`, `check-rewards-sync` |
| `data-reward-video` | `polls-mode.js`, `rewards-page.js` | `check-ads-states`, `check-funds-ad`, `check-rewards-page` e altre 1 |
| `data-rise-abandon` | `regime-view.js` | — |
| `data-rise-start` | `regime-view.js` | `check-special-modes-ui`, `check-special-modes` |
| `data-rk-first` | `mp-board.js` | `check-mp-board` |
| `data-rk-go` | `mp-board.js` | — |
| `data-rk-next` | `mp-board.js` | `check-mp-board` |
| `data-rk-prev` | `mp-board.js` | `check-mp-board` |
| `data-save-back` | `save-dialog.js` | `check-save-ui` |
| `data-save-close` | `save-dialog.js` | `check-load-game`, `check-save-ui`, `check-tutorial-tasks` |
| `data-save-replace` | `save-dialog.js` | `check-save-ui` |
| `data-saved` | `director-controller.js` | `check-account-isolation`, `check-account-link-quota`, `check-accounts` e altre 132 |
| `data-saved-delete` | `director-controller.js` | — |
| `data-saved-open` | `director-controller.js` | — |
| `data-scenario-camp` | `observatory-view.js` | `check-scenarios-people-ui` |
| `data-scenario-card` | `observatory-view.js` | `check-scenarios-people-ui` |
| `data-scenario-filter` | `observatory-view.js` | `check-scenarios-people-ui` |
| `data-scene-abandon` | `scene-view.js` | `check-activity-scenes-ui`, `check-activity-scenes`, `check-coalition-elections` e altre 16 |
| `data-scene-choice` | `scene-view.js` | `check-activity-scenes-ui`, `check-every-control`, `check-i18n-release` e altre 6 |
| `data-scene-motion-set` | `scene-view.js` | `check-responsiveness`, `check-stage-ui` |
| `data-scene-skip` | `scene-view.js` | `check-coalition-elections`, `check-dialogue-audit`, `check-election-night-language` e altre 5 |
| `data-scene-start` | `campaign-mode.js` | `check-rally-buttons`, `check-scene-ui` |
| `data-scene-start-kind` | `campaign-mode.js`, `game-mode.js` | `check-rally-buttons` |
| `data-scroll` | `campaign-mode.js`, `game-mode.js` | `audit-button-latency`, `audit-responsive-ui`, `audit-ui-widths` e altre 163 |
| `data-sec` | `local-mode.js` | `audit-buttons`, `audit-responsive-ui`, `check-accords` e altre 376 |
| `data-secretary` | `game-mode.js` | `check-agenda-activities`, `check-agenda-races`, `check-alliance-exit-browser` e altre 33 |
| `data-secretary-select` | `game-mode.js` | `check-ui` |
| `data-section-tab` | `agenda-page.js`, `career-page.js`… | `audit-responsive-ui`, `check-alliance-invite-ui`, `check-alliance-ui` e altre 56 |
| `data-select-search` | `campaign-mode.js` | — |
| `data-seq-export` | `director-controller.js` | — |
| `data-seq-field` | `director-controller.js` | `check-test-lab-ui` |
| `data-seq-import` | `director-controller.js` | — |
| `data-seq-save` | `director-controller.js` | `check-test-lab-ui` |
| `data-setting-key` | `menu.js` | `check-christmas-snow-setting`, `check-pass-promo`, `check-staff-weeks-ui` e altre 1 |
| `data-settings-jump` | `menu.js` | `check-language-menu` |
| `data-sh-close` | `share-card.js` | `check-social-ui` |
| `data-sh-format` | `share-card.js` | `check-social-ui` |
| `data-sh-save` | `share-card.js` | — |
| `data-sh-send` | `share-card.js` | — |
| `data-share-card` | `social-page.js` | `check-social-ui` |
| `data-sheet` | `player-sheet.js` | `check-billing-client`, `check-boot-splash`, `check-build-stamp` e altre 31 |
| `data-sheet-label` | `app.js` | `check-more-menu` |
| `data-sheet-search` | `app.js` | `check-more-menu`, `check-ui` |
| `data-shop-buy` | `shop-kit.js` | `check-billing-client`, `check-every-control`, `check-mode-access` e altre 3 |
| `data-shop-cat` | `shop-avatar.js` | `check-shop-ui` |
| `data-shop-chest` | `shop-chests.js` | `check-casse-ui` |
| `data-shop-close` | `shop-view.js` | — |
| `data-shop-deliver` | `shop-view.js` | `check-shop-ui` |
| `data-shop-detail` | `shop-avatar.js`, `shop-view.js` | `check-shop-ui` |
| `data-shop-fit` | `shop-avatar.js` | — |
| `data-shop-hub` | `shop-pass.js` | `check-pass-ui`, `check-shop-ui` |
| `data-shop-login` | `shop-kit.js`, `shop-view.js` | `check-billing-client`, `check-shop-ui` |
| `data-shop-look` | `shop-avatar.js` | `check-billing-client`, `check-shop-ui` |
| `data-shop-manage` | `shop-view.js` | — |
| `data-shop-missing` | `shop-kit.js` | — |
| `data-shop-mode` | `shop-avatar.js` | `check-shop-ui` |
| `data-shop-odds` | `shop-chests.js`, `shop-mega.js` | `check-casse-ui` |
| `data-shop-open` | `career-wizard.js` | `check-billing-client`, `check-pass-ui`, `check-photo-avatar` |
| `data-shop-pin` | `shop-avatar.js` | `check-shop-ui` |
| `data-shop-plan` | `shop-view.js` | `check-billing-client`, `check-shop-ui` |
| `data-shop-product` | `shop-avatar.js`, `shop-kit.js`… | `check-modes-highlight` |
| `data-shop-reaction` | `shop-reactions.js` | `check-shop-ui` |
| `data-shop-restore` | `shop-view.js` | `check-billing-client`, `check-shop-ui` |
| `data-shop-sheet` | `shop-avatar.js`, `shop-chests.js`… | — |
| `data-shop-tab` | `shop-chests.js`, `shop-mega.js`… | `check-billing-client`, `check-casse-ui`, `check-mega-ui` e altre 5 |
| `data-slot-delete` | `menu.js` | `check-every-control`, `check-load-game`, `check-ui` |
| `data-slot-export` | `menu.js` | `check-account-isolation`, `check-load-game` |
| `data-slot-load` | `menu.js` | `check-account-isolation`, `check-load-careers`, `check-load-game` e altre 4 |
| `data-slot-row` | `menu.js` | `check-account-isolation`, `check-load-careers`, `check-load-game` e altre 2 |
| `data-social-area` | `social-page.js` | — |
| `data-social-avatar` | `social-page.js` | — |
| `data-social-back` | `social-page.js` | `check-social-layout`, `check-social-ui` |
| `data-social-category` | `social-page.js` | — |
| `data-social-check` | `social-page.js` | `check-social-layout`, `check-social-ui` |
| `data-social-draft` | `social-page.js` | `check-social-layout`, `check-social-ui`, `check-social` |
| `data-social-form` | `social-page.js` | — |
| `data-social-moment` | `social-page.js` | — |
| `data-social-name` | `social-page.js` | `check-social-ui` |
| `data-social-privacy` | `social-page.js` | — |
| `data-staff-status` | `staff-view.js` | `check-plan-staff-ui` |
| `data-stage-pause` | `scene-view.js` | `check-activity-scenes-ui`, `check-rally-buttons`, `check-responsiveness` e altre 1 |
| `data-stage-skip` | `scene-view.js` | `check-activity-scenes-ui`, `check-every-control`, `check-rally-buttons` e altre 1 |
| `data-start-lever` | `start-wizard.js` | `check-mobile-start`, `check-start` |
| `data-start-profile` | `start-wizard.js` | `check-hall-of-fame`, `check-legacy`, `check-mobile-start` e altre 1 |
| `data-starting-office` | `career-wizard.js` | `audit-i18n-ui`, `check-alt-careers`, `check-avatar` e altre 18 |
| `data-starting-role` | `career-wizard.js` | `check-agenda-activities`, `check-avatar`, `check-coalition-elections` e altre 18 |
| `data-status` | `mp-social.js` | `audit-button-latency`, `audit-modes`, `check-accords` e altre 396 |
| `data-statute-change` | `parliament-mode.js` | — |
| `data-statute-intensity` | `parliament-mode.js` | — |
| `data-statute-part` | `parliament-mode.js` | — |
| `data-support-mail` | `menu.js` | — |
| `data-talk-area` | `talks-view.js` | — |
| `data-talk-concession` | `talks-view.js` | — |
| `data-talk-form` | `talks-view.js` | — |
| `data-talk-law` | `talks-view.js` | — |
| `data-template` | `director-controller.js` | `check-billing-client`, `check-cabinet`, `check-calendar` e altre 46 |
| `data-template-go` | `director-controller.js` | — |
| `data-term` | `mp-career-view.js` | `audit-i18n-ui`, `check-accords`, `check-account-deletion` e altre 145 |
| `data-term-extra` | `alliance-panels.js` | — |
| `data-term-form` | `alliance-panels.js` | — |
| `data-term-office` | `alliance-panels.js` | — |
| `data-term-party` | `alliance-panels.js` | — |
| `data-territory-level` | `society-mode.js` | `check-country-dashboards`, `check-dashboards-english`, `check-local-life-ui` e altre 3 |
| `data-territory-measure-select` | `society-mode.js` | `check-management-ui` |
| `data-territory-party` | `territory-page.js` | `check-territory-browse` |
| `data-territory-province` | `territory-page.js` | `check-territory-browse` |
| `data-territory-region` | `territory-page.js` | `check-management-ui`, `check-territory-browse` |
| `data-territory-reset` | `territory-page.js` | `check-territory-page-browser` |
| `data-territory-search` | `territory-page.js` | `check-territory-page` |
| `data-territory-sort` | `territory-page.js` | `check-territory-browse` |
| `data-thanks` | `update-thanks.js` | `check-elections`, `check-thanks-ui`, `check-wheel-ui` |
| `data-timeline-filter` | `game-mode.js` | `check-ui` |
| `data-tip` | `society-mode.js`, `territory-charts.js` | `audit-button-latency`, `audit-buttons`, `audit-i18n-ui` e altre 167 |
| `data-toast-close` | `app.js` | `check-notices` |
| `data-tour` | `menu.js` | `audit-button-latency`, `audit-i18n-ui`, `check-account-deletion` e altre 62 |
| `data-track` | `career-page.js` | `check-alternative-modes`, `check-android`, `check-avatar-ownership` e altre 38 |
| `data-transfer-` | `finance-mode.js` | `check-finance-order`, `check-ui-sections` |
| `data-transfer-custom` | `finance-mode.js` | `check-ui-sections` |
| `data-treasury-start` | `finance-mode.js` | `check-finance-order`, `check-plan-staff-ui` |
| `data-tutorial` | `tutorial.js` | `audit-responsive-ui`, `check-a11y`, `check-ask-game` e altre 11 |
| `data-tutorial-card` | `tutorial.js` | `check-tutorial` |
| `data-version-export` | `menu.js` | `check-load-game` |
| `data-version-restore` | `menu.js` | `check-load-game` |
| `data-view-filter` | `agenda-page.js`, `campaign-room.js`… | `check-cadres`, `check-committee-filters`, `check-committee-founding` e altre 25 |
| `data-view-filter-select` | `agenda-page.js`, `committees-view.js`… | `check-cadres`, `check-committee-filters`, `check-committee-founding` e altre 5 |
| `data-view-filter-text` | `news-view.js`, `party-life-view.js` | `check-cadres` |
| `data-way` | `regime-view.js` | `audit-button-latency`, `audit-modes`, `audit-ui-widths` e altre 211 |
| `data-welcome-close` | `app.js` | `check-welcome-reward-ui` |
| `data-wizard-action` | `career-wizard.js` | `audit-i18n-ui`, `check-avatar`, `check-first-run` e altre 21 |
| `data-wizard-begin` | `career-wizard.js` | `audit-i18n-ui`, `check-avatar`, `check-birth-date` e altre 18 |
| `data-wizard-dossier` | `career-wizard.js` | — |
| `data-wizard-goto` | `career-wizard.js`, `start-wizard.js` | `check-avatar`, `check-party-logo` |
| `data-wizard-group-search` | `career-wizard.js` | `check-avatar`, `check-onboarding` |
| `data-wizard-legacy` | `hall-view.js` | `check-hall-of-fame` |
| `data-wizard-logo-upload` | `career-wizard.js` | `check-mp-party-parity`, `check-wizard-logo-sync` |
| `data-wizard-mode` | `career-wizard.js` | `audit-i18n-ui`, `check-avatar`, `check-birth-date` e altre 18 |
| `data-wizard-mode-shop` | `career-wizard.js` | — |
| `data-wizard-municipality-search` | `career-wizard.js` | `audit-i18n-ui`, `check-avatar`, `check-game-mode-ui` e altre 14 |
| `data-wizard-party-facet` | `career-wizard.js` | — |
| `data-wizard-party-filter` | `career-wizard.js` | — |
| `data-wizard-party-search` | `career-wizard.js` | `check-multiplayer-v2-ui`, `check-wizard-party-filter` |
| `data-wizard-region` | `career-wizard.js` | `audit-i18n-ui`, `check-avatar`, `check-game-mode-ui` e altre 16 |
| `data-wizard-retry-data` | `career-wizard.js` | `check-mobile-start`, `check-onboarding` |
| `data-wizard-role` | `career-wizard.js` | — |
| `data-wizard-show-municipalities` | `career-wizard.js` | — |
| `data-wizard-show-parties` | `career-wizard.js` | — |
| `data-wizard-toggle` | `career-wizard.js` | — |
| `data-wizard-unit` | `career-wizard.js` | `check-avatar`, `check-onboarding` |
| `data-wo` | `wheel-odds.js` | `audit-button-latency`, `audit-responsive-ui`, `check-a11y` e altre 453 |
| `data-work-action` | `local-mode.js` | — |
| `data-work-motion` | `local-mode.js` | — |
| `data-world-alliance` | `polls-mode.js` | `check-alliance-ui`, `check-ui` |
| `data-world-break` | `polls-mode.js` | `check-alliance-exit-browser`, `check-alliance-exit` |
| `data-world-break-disabled` | `polls-mode.js` | `check-alliance-exit-browser`, `check-alliance-exit` |
| `data-world-compromise` | `alliance-panels.js` | `check-alliance-ui` |
| `data-world-invite` | `polls-mode.js` | `check-alliance-exit-browser`, `check-alliance-exit`, `check-alliance-invite-ui` |
| `data-world-invite-selected` | `polls-mode.js` | `check-alliance-exit-browser`, `check-alliance-exit` |
| `data-world-register` | `polls-mode.js` | `check-alliance-ui` |
| `data-world-term` | `alliance-panels.js` | `check-alliance-ui` |
| `data-world-withdraw` | `polls-mode.js` | — |
