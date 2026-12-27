# Note di rilascio proposte

Bozza per la versione **successiva alla 1.0.18** su Google Play e alla 1.0.6 su App Store. Il numero non è scritto: lo decide il titolare dopo aver letto quello più alto già usato nelle Console.

**Prima di incollarle.** Le righe con ◆ parlano di funzioni che vivono sul server di Production. Oggi lì sono spente: si tolgono se non vengono accese prima (vedi [configurazioni-manuali-pubblicazione.md](configurazioni-manuali-pubblicazione.md), 1.3). Le casse a pagamento non sono citate perché non sono in vendita. Le notifiche sul telefono non sono citate perché non sono configurate.

## Google Play (massimo 500 caratteri per lingua)

**it-IT**

```
Politicando cresce.
◆ Multiplayer: sfide, partite Live, amici, chat e tornei
◆ Club: ruoli, reputazione, classifica della stagione e premi ai primi dieci
◆ Politicando Pass e Cassa Argento della settimana
• Referendum, congresso, primarie e fusioni tra partiti
• Votazioni seguite in Aula, seggio per seggio
• Nuova apertura e avvio più pulito
• Cinque lingue: italiano, inglese, francese, spagnolo, russo
• Correzioni su telefono, tablet e salvataggi
```

**en-US**

```
Politicando grows.
◆ Multiplayer: challenges, Live matches, friends, chat and tournaments
◆ Clubs: roles, reputation, season ranking and prizes for the top ten
◆ Politicando Pass and the weekly Silver Chest
• Referendums, party congress, primaries and mergers
• Follow votes in the Chamber, seat by seat
• New opening and a cleaner start
• Five languages: Italian, English, French, Spanish, Russian
• Fixes for phones, tablets and saves
```

**fr-FR**

```
Politicando grandit.
◆ Multijoueur : défis, parties Live, amis, chat et tournois
◆ Clubs : rôles, réputation, classement de la saison et prix aux dix premiers
◆ Politicando Pass et Coffre Argent de la semaine
• Référendums, congrès, primaires et fusions de partis
• Votes suivis dans l’hémicycle, siège par siège
• Nouvelle ouverture et démarrage plus net
• Cinq langues : italien, anglais, français, espagnol, russe
• Corrections sur téléphone, tablette et sauvegardes
```

**es-ES**

```
Politicando crece.
◆ Multijugador: desafíos, partidas Live, amigos, chat y torneos
◆ Clubes: cargos, reputación, clasificación de temporada y premios a los diez primeros
◆ Politicando Pass y Cofre Plata semanal
• Referéndums, congreso, primarias y fusiones de partidos
• Votaciones en el Pleno, escaño a escaño
• Nueva apertura e inicio más limpio
• Cinco idiomas: italiano, inglés, francés, español y ruso
• Correcciones en móvil, tableta y partidas guardadas
```

**ru-RU**

```
Politicando растёт.
◆ Сетевая игра: вызовы, партии Live, друзья, чат и турниры
◆ Клубы: роли, репутация, рейтинг сезона и призы первой десятке
◆ Politicando Pass и еженедельный Серебряный сундук
• Референдумы, съезд, праймериз и слияния партий
• Голосования в зале, место за местом
• Новая заставка и чистый запуск
• Пять языков: итальянский, английский, французский, испанский, русский
• Исправления для телефона, планшета и сохранений
```

## App Store («Novità di questa versione»)

Stesso testo di Google Play, senza simboli. In più, per la revisione di Apple, nelle **Note per il revisore** (non pubbliche):

- come si raggiungono segnalazione, blocco e filtro nella chat e nei club;
- come si elimina l’account (Impostazioni → Account);
- un account di prova, da creare e scrivere lì il titolare;
- che nessun oggetto casuale è in vendita, se le casse restano chiuse.

## Che cosa **non** scrivere

- «Casse in vendita», finché `CHEST_SALES_ENABLED` non è acceso in Production e i prodotti non esistono.
- «Notifiche sul telefono», finché Firebase e APNs non sono configurati.
- «Senza bug», «approvato da», «sondaggi reali»: non è vero o non si può dimostrare.
