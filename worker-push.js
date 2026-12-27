// Native push notifications (Android: Firebase Cloud Messaging HTTP v1; iOS: Apple Push Notification service). Everything here is additive and OFF unless the Worker variable PUSH_ENABLED is "1".
//   · devices:  /api/push/register, /api/push/unregister, /api/push/prefs (GET, PUT), /api/push/test — all behind the account session already in use (accountOf of worker.js); no parallel account system.
//   · tokens:   sensitive data. They are stored only to be used as the address of a message, never returned by any endpoint, never written to a log, never part of an error text (see `redact`).
//   · sending:  an outbox (push_outbox) with a unique dedupe key per event: the same event can be seen twice (a retry, two sweeps) and is still sent once; a message is claimed before it is sent, retried with
//               a growing delay (5 attempts), and a token that the provider declares invalid is deleted at once.
//   · events:   nothing in the game rules is touched. `pushSweep` READS what the multiplayer already wrote (friend requests, challenges, turns, snapshots, events, deadlines) and queues a notification only for a
//               user who switched push on, for a category he left on. History is never replayed: the first sweep only sets the cursors.
//   · secrets:  FCM_SERVICE_ACCOUNT_JSON (the Firebase service-account key, as one JSON string) and, for iOS, APNS_KEY_P8, APNS_KEY_ID, APNS_TEAM_ID, APNS_TOPIC (the bundle id), APNS_ENV ("production" or
//               "development"). They are Worker secrets: they are not in the code, in the client, in a public file or in the repository. Without them the notification is kept pending and the status says why.
import { nameOf as publicName } from './worker-profile.js';
import { UNREAD_SQL } from './worker-mp-chat.js';
import { clocksOf, hasTurnClock } from './worker-mp-tracks.js';
export const PUSH_SCHEMA = [
  'CREATE TABLE IF NOT EXISTS push_devices (id TEXT PRIMARY KEY, user_id TEXT NOT NULL, device_id TEXT NOT NULL, platform TEXT NOT NULL, token TEXT NOT NULL, token_hash TEXT NOT NULL, session_hash TEXT, locale TEXT NOT NULL DEFAULT \'it\', app_version TEXT, created_at TEXT NOT NULL, updated_at TEXT NOT NULL)',
  'CREATE UNIQUE INDEX IF NOT EXISTS push_devices_token ON push_devices (token_hash)',
  'CREATE UNIQUE INDEX IF NOT EXISTS push_devices_device ON push_devices (user_id, device_id)',
  'CREATE INDEX IF NOT EXISTS push_devices_session ON push_devices (session_hash)',
  'CREATE TABLE IF NOT EXISTS push_prefs (user_id TEXT PRIMARY KEY, enabled INTEGER NOT NULL DEFAULT 0, categories TEXT NOT NULL, updated_at TEXT NOT NULL)',
  'CREATE TABLE IF NOT EXISTS push_outbox (id TEXT PRIMARY KEY, dedupe_key TEXT NOT NULL, user_id TEXT NOT NULL, category TEXT NOT NULL, payload TEXT NOT NULL, status TEXT NOT NULL, attempts INTEGER NOT NULL DEFAULT 0, next_at TEXT NOT NULL, created_at TEXT NOT NULL, sent_at TEXT, last_error TEXT)',
  'CREATE UNIQUE INDEX IF NOT EXISTS push_outbox_dedupe ON push_outbox (dedupe_key)',
  'CREATE INDEX IF NOT EXISTS push_outbox_due ON push_outbox (status, next_at)',
  'CREATE TABLE IF NOT EXISTS push_state (key TEXT PRIMARY KEY, value TEXT NOT NULL)',
  'CREATE TABLE IF NOT EXISTS push_limits (bucket TEXT PRIMARY KEY, count INTEGER NOT NULL, expires INTEGER NOT NULL)'
];

export const PUSH_QUIET_SCHEMA = ['CREATE TABLE IF NOT EXISTS push_quiet (user_id TEXT PRIMARY KEY, from_hour INTEGER NOT NULL, to_hour INTEGER NOT NULL, zone TEXT NOT NULL, updated_at TEXT NOT NULL)'];   // migrations/0023
// The categories the player can switch on and off one by one (Impostazioni → Notifiche push). `channel` is the Android notification channel (created by the app); `priority` the delivery priority.
export const PUSH_CATEGORIES = Object.freeze({
  friend_request: { channel: 'politicando_social', priority: 'high', label: ['Richieste di amicizia', 'Friend requests'] },
  chat: { channel: 'politicando_social', priority: 'normal', optIn: true, label: ['Messaggi degli amici', 'Messages from friends'] },   // off until the player asks for it; the text never says who wrote or what
  challenge: { channel: 'politicando_social', priority: 'high', label: ['Sfide e inviti', 'Challenges and invitations'] },
  turn_confirmed: { channel: 'politicando_turns', priority: 'high', label: ['Turno confermato dall’avversario', 'Opponent confirmed the turn'] },
  negotiation: { channel: 'politicando_turns', priority: 'high', label: ['Trattative', 'Negotiations'] },
  turn_resolved: { channel: 'politicando_turns', priority: 'high', label: ['Turno risolto', 'Turn resolved'] },
  deadline: { channel: 'politicando_turns', priority: 'high', label: ['Scadenze di una partita', 'Match deadlines'] },
  match_result: { channel: 'politicando_results', priority: 'normal', label: ['Risultati e fine partita', 'Results and end of a match'] },
  game_news: { channel: 'politicando_news', priority: 'normal', label: ['Comunicazioni importanti del gioco', 'Important game announcements'] }
});
export const CATEGORY_IDS = Object.freeze(Object.keys(PUSH_CATEGORIES));
const defaultCategories = () => Object.fromEntries(CATEGORY_IDS.map(id => [id, !PUSH_CATEGORIES[id].optIn]));
// Title and body in the five languages of the game; `{name}` is the user name of the other player, `{week}` and `{hours}` numbers. Short on purpose: the system draws them.
const TEXTS = Object.freeze({
  friend_request: { it: ['Richiesta di amicizia', '{name} vuole aggiungerti agli amici.'], en: ['Friend request', '{name} wants to add you as a friend.'], fr: ['Demande d’ami', '{name} veut t’ajouter à ses amis.'], es: ['Solicitud de amistad', '{name} quiere añadirte a sus amigos.'], ru: ['Запрос в друзья', '{name} хочет добавить тебя в друзья.'] },
  challenge: { it: ['Nuova sfida', '{name} ti ha sfidato in multiplayer.'], en: ['New challenge', '{name} challenged you to a multiplayer match.'], fr: ['Nouveau défi', '{name} t’a défié en multijoueur.'], es: ['Nuevo reto', '{name} te ha retado en multijugador.'], ru: ['Новый вызов', '{name} бросает тебе вызов в сетевой игре.'] },
  challenge_accepted: { it: ['Sfida accettata', '{name} ha accettato la tua sfida.'], en: ['Challenge accepted', '{name} accepted your challenge.'], fr: ['Défi accepté', '{name} a accepté ton défi.'], es: ['Reto aceptado', '{name} ha aceptado tu reto.'], ru: ['Вызов принят', '{name} принимает твой вызов.'] },
  lobby_joined: { it: ['Un giocatore è entrato', '{name} è entrato nella tua partita: confermate le regole.'], en: ['A player joined', '{name} joined your match: confirm the rules.'], fr: ['Un joueur est entré', '{name} a rejoint ta partie : confirmez les règles.'], es: ['Ha entrado un jugador', '{name} ha entrado en tu partida: confirmad las reglas.'], ru: ['Игрок вошёл', '{name} входит в твою партию: подтвердите правила.'] },
  match_found: { it: ['Avversario trovato', 'La tua ricerca ha trovato {name}: apri la partita e conferma le regole.'], en: ['Opponent found', 'Your search found {name}: open the match and confirm the rules.'], fr: ['Adversaire trouvé', 'Ta recherche a trouvé {name} : ouvre la partie et confirme les règles.'], es: ['Rival encontrado', 'Tu búsqueda ha encontrado a {name}: abre la partida y confirma las reglas.'], ru: ['Соперник найден', 'Поиск нашёл игрока {name}: открой партию и подтверди правила.'] },
  search_expired: { it: ['Ricerca conclusa', 'Nessun avversario nel tempo che avevi scelto. Puoi riprovare con le stesse impostazioni.'], en: ['Search over', 'No opponent within the time you chose. You can try again with the same settings.'], fr: ['Recherche terminée', 'Aucun adversaire dans le temps choisi. Tu peux réessayer avec les mêmes réglages.'], es: ['Búsqueda terminada', 'Ningún rival en el tiempo elegido. Puedes volver a intentarlo con los mismos ajustes.'], ru: ['Поиск окончен', 'За выбранное время соперник не найден. Можно повторить с теми же настройками.'] },
  conclude_proposal: { it: ['Proposta di chiusura', '{name} propone di concludere la partita.'], en: ['Proposal to close', '{name} proposes to end the match.'], fr: ['Proposition de fin', '{name} propose de terminer la partie.'], es: ['Propuesta de cierre', '{name} propone terminar la partida.'], ru: ['Предложение закончить', '{name} предлагает завершить партию.'] },
  match_started: { it: ['La partita comincia', 'Il primo turno è aperto.'], en: ['The match begins', 'The first turn is open.'], fr: ['La partie commence', 'Le premier tour est ouvert.'], es: ['Empieza la partida', 'El primer turno está abierto.'], ru: ['Партия начинается', 'Первый ход открыт.'] },
  turn_confirmed: { it: ['Turno confermato', '{name} ha confermato il turno. Tocca a te.'], en: ['Turn confirmed', '{name} confirmed the turn. Your move.'], fr: ['Tour confirmé', '{name} a confirmé le tour. À toi de jouer.'], es: ['Turno confirmado', '{name} ha confirmado el turno. Te toca.'], ru: ['Ход подтверждён', '{name} подтверждает ход. Твоя очередь.'] },
  turn_resolved: { it: ['Settimana risolta', 'La settimana {week} è chiusa: guarda il resoconto.'], en: ['Week resolved', 'Week {week} is closed: see the report.'], fr: ['Semaine terminée', 'La semaine {week} est close : regarde le bilan.'], es: ['Semana resuelta', 'La semana {week} está cerrada: mira el resumen.'], ru: ['Неделя завершена', 'Неделя {week} закрыта: смотри итоги.'] },
  deadline: { it: ['Turno in scadenza', 'Restano circa {hours} ore per confermare il turno.'], en: ['Turn deadline', 'About {hours} hours left to confirm the turn.'], fr: ['Échéance proche', 'Il reste environ {hours} heures pour confirmer le tour.'], es: ['Turno a punto de vencer', 'Quedan unas {hours} horas para confirmar el turno.'], ru: ['Срок хода истекает', 'Осталось около {hours} ч., чтобы подтвердить ход.'] },
  challenge_declined: { it: ['Sfida rifiutata', '{name} ha rifiutato la tua sfida.'], en: ['Challenge declined', '{name} declined your challenge.'], fr: ['Défi refusé', '{name} a refusé ton défi.'], es: ['Reto rechazado', '{name} ha rechazado tu reto.'], ru: ['Вызов отклонён', '{name} отклоняет твой вызов.'] },
  negotiation_proposal: { it: ['Nuova trattativa', '{name} ti ha fatto una proposta: rispondi prima della scadenza.'], en: ['New negotiation', '{name} sent you a proposal: answer before it expires.'], fr: ['Nouvelle négociation', '{name} t’a fait une proposition : réponds avant l’échéance.'], es: ['Nueva negociación', '{name} te ha hecho una propuesta: responde antes de que venza.'], ru: ['Новые переговоры', '{name} делает тебе предложение: ответь до истечения срока.'] },
  negotiation_answer: { it: ['Risposta alla tua proposta', '{name}: {answer}.'], en: ['Reply to your proposal', '{name}: {answer}.'], fr: ['Réponse à ta proposition', '{name} : {answer}.'], es: ['Respuesta a tu propuesta', '{name}: {answer}.'], ru: ['Ответ на твоё предложение', '{name}: {answer}.'] },
  tournament_invite: { it: ['Invito a un torneo', '{name} ti ha invitato a un torneo.'], en: ['Tournament invitation', '{name} invited you to a tournament.'], fr: ['Invitation à un tournoi', '{name} t’a invité à un tournoi.'], es: ['Invitación a un torneo', '{name} te ha invitado a un torneo.'], ru: ['Приглашение на турнир', '{name} приглашает тебя на турнир.'] },
  tournament_round: { it: ['Torneo: sfida pronta', 'La tua sfida del torneo è pronta: confermate le regole.'], en: ['Tournament: match ready', 'Your tournament match is ready: confirm the rules.'], fr: ['Tournoi : match prêt', 'Ton match du tournoi est prêt : confirmez les règles.'], es: ['Torneo: reto listo', 'Tu reto del torneo está listo: confirmad las reglas.'], ru: ['Турнир: матч готов', 'Твой матч турнира готов: подтвердите правила.'] },
  match_won: { it: ['Partita conclusa', 'Hai vinto la partita.'], en: ['Match over', 'You won the match.'], fr: ['Partie terminée', 'Tu as gagné la partie.'], es: ['Partida terminada', 'Has ganado la partida.'], ru: ['Партия окончена', 'Победа за тобой.'] },
  match_lost: { it: ['Partita conclusa', 'La partita è finita: hai perso.'], en: ['Match over', 'The match is over: you lost.'], fr: ['Partie terminée', 'La partie est finie : tu as perdu.'], es: ['Partida terminada', 'La partida ha terminado: has perdido.'], ru: ['Партия окончена', 'Партия завершена: поражение.'] },
  match_over: { it: ['Partita conclusa', 'La partita è finita: apri il resoconto.'], en: ['Match over', 'The match is over: open the report.'], fr: ['Partie terminée', 'La partie est finie : ouvre le bilan.'], es: ['Partida terminada', 'La partida ha terminado: abre el resumen.'], ru: ['Партия окончена', 'Партия завершена: открой итоги.'] },
  career_found: { it: ['Avversario trovato', '{name} è entrato nella tua carriera Multiplayer.'], en: ['Opponent found', '{name} joined your Multiplayer career.'], fr: ['Adversaire trouvé', '{name} a rejoint ta carrière Multijoueur.'], es: ['Rival encontrado', '{name} ha entrado en tu carrera Multijugador.'], ru: ['Соперник найден', '{name} входит в твою сетевую карьеру.'] },
  career_invite: { it: ['Invito a una carriera Multiplayer', '{name} ti ha invitato a una partita.'], en: ['Invitation to a Multiplayer career', '{name} invited you to a match.'], fr: ['Invitation à une carrière Multijoueur', '{name} t’a invité à une partie.'], es: ['Invitación a una carrera Multijugador', '{name} te ha invitado a una partida.'], ru: ['Приглашение в сетевую карьеру', '{name} приглашает тебя в партию.'] },
  career_week: { it: ['Carriera Multiplayer', '{name} è andato avanti nella partita: tocca a te.'], en: ['Multiplayer career', '{name} has moved on in the match: your turn.'], fr: ['Carrière Multijoueur', '{name} a avancé dans la partie : à toi.'], es: ['Carrera Multijugador', '{name} ha avanzado en la partida: te toca.'], ru: ['Сетевая карьера', '{name} продвигается в партии: твоя очередь.'] },
  career_pause: { it: ['Assenza annunciata', '{name} ha programmato una pausa: la scadenza si sposta per tutti.'], en: ['Planned absence', '{name} has planned a pause: the deadline moves for everybody.'], fr: ['Absence annoncée', '{name} a prévu une pause : l’échéance est repoussée pour tous.'], es: ['Ausencia anunciada', '{name} ha programado una pausa: el plazo se mueve para todos.'], ru: ['Объявлена пауза', '{name} берёт паузу: срок сдвигается для всех.'] },
  career_talk: { it: ['Carriera Multiplayer', '{name} ti ha fatto una proposta o ha risposto.'], en: ['Multiplayer career', '{name} made you a proposal or answered.'], fr: ['Carrière Multijoueur', '{name} t’a fait une proposition ou a répondu.'], es: ['Carrera Multijugador', '{name} te ha hecho una propuesta o ha respondido.'], ru: ['Сетевая карьера', '{name} присылает предложение или ответ.'] },
  career_over: { it: ['Carriera Multiplayer finita', 'La partita è finita: apri il risultato.'], en: ['Multiplayer career over', 'The match is over: open the result.'], fr: ['Carrière Multijoueur terminée', 'La partie est finie : ouvre le résultat.'], es: ['Carrera Multijugador terminada', 'La partida ha terminado: abre el resultado.'], ru: ['Сетевая карьера завершена', 'Партия окончена: открой результат.'] },
  career_deadline: { it: ['Carriera in scadenza', 'Restano circa {hours} ore per finire le tue settimane.'], en: ['Career deadline', 'About {hours} hours left to finish your weeks.'], fr: ['Échéance de la carrière', 'Il reste environ {hours} heures pour finir tes semaines.'], es: ['La carrera vence pronto', 'Quedan unas {hours} horas para terminar tus semanas.'], ru: ['Срок карьеры истекает', 'Осталось около {hours} ч., чтобы доиграть свои недели.'] },
  club_invite: { it: ['Invito in un club', '{name} ti ha invitato nel suo club.'], en: ['Club invitation', '{name} invited you to their club.'], fr: ['Invitation dans un club', '{name} t’a invité dans son club.'], es: ['Invitación a un club', '{name} te ha invitado a su club.'], ru: ['Приглашение в клуб', '{name} приглашает тебя в свой клуб.'] },
  club_request: { it: ['Richiesta per il tuo club', '{name} chiede di entrare nel club.'], en: ['Request for your club', '{name} asks to join the club.'], fr: ['Demande pour ton club', '{name} demande à rejoindre le club.'], es: ['Solicitud para tu club', '{name} pide entrar en el club.'], ru: ['Заявка в твой клуб', '{name} просит принять в клуб.'] },
  club_accepted: { it: ['Sei nel club', '{name} ha accettato la tua richiesta.'], en: ['You are in the club', '{name} accepted your request.'], fr: ['Tu es dans le club', '{name} a accepté ta demande.'], es: ['Ya estás en el club', '{name} ha aceptado tu solicitud.'], ru: ['Заявка принята', '{name} принимает тебя в клуб.'] },
  club_closed: { it: ['Il club è stato chiuso', 'Il presidente ha eliminato il club. Puoi entrare subito in un altro.'], en: ['The club has been closed', 'The president deleted the club. You can join another one right away.'], fr: ['Le club a été fermé', 'Le président a supprimé le club. Tu peux en rejoindre un autre tout de suite.'], es: ['El club se ha cerrado', 'El presidente ha eliminado el club. Puedes entrar en otro ahora mismo.'], ru: ['Клуб закрыт', 'Президент удалил клуб. Можно сразу вступить в другой.'] },
  chat_message: { it: ['Nuovo messaggio', 'Un amico ti ha scritto: apri il gioco per leggere.'], en: ['New message', 'A friend wrote to you: open the game to read it.'], fr: ['Nouveau message', 'Un ami t’a écrit : ouvre le jeu pour lire.'], es: ['Nuevo mensaje', 'Un amigo te ha escrito: abre el juego para leerlo.'], ru: ['Новое сообщение', 'Тебе написал друг: открой игру, чтобы прочитать.'] },
  test: { it: ['Notifica di prova', 'Le notifiche di Politicando 2026 funzionano su questo telefono.'], en: ['Test notification', 'Politicando 2026 notifications work on this phone.'], fr: ['Notification d’essai', 'Les notifications de Politicando 2026 fonctionnent sur ce téléphone.'], es: ['Notificación de prueba', 'Las notificaciones de Politicando 2026 funcionan en este teléfono.'], ru: ['Пробное уведомление', 'Уведомления Politicando 2026 на этом телефоне работают.'] }
});
const CATEGORY_OF = Object.freeze({ career_found: 'challenge', career_invite: 'challenge', career_week: 'turn_confirmed', career_over: 'match_result', career_deadline: 'deadline', club_invite: 'challenge', club_request: 'challenge', club_accepted: 'challenge', club_closed: 'challenge', career_pause: 'deadline', career_talk: 'negotiation', chat_message: 'chat', challenge_accepted: 'challenge', challenge_declined: 'challenge', negotiation_proposal: 'negotiation', negotiation_answer: 'negotiation', tournament_invite: 'challenge', tournament_round: 'challenge', lobby_joined: 'challenge', match_found: 'challenge', search_expired: 'challenge', conclude_proposal: 'negotiation', match_started: 'turn_resolved', match_won: 'match_result', match_lost: 'match_result', match_over: 'match_result', test: null });
const ICON = 'ic_stat_politicando';
const GOLD = '#C4A66A';
const MAX_DEVICES = 8;
const MAX_ATTEMPTS = 5;
const DEADLINE_HOURS = 6;
const DEVICE_ID = /^[A-Za-z0-9-]{8,64}$/;
const FCM_TOKEN = /^[A-Za-z0-9_:\-.]{20,4096}$/;
const APNS_TOKEN = /^[0-9a-fA-F]{64,200}$/;
const enc = new TextEncoder();
const hex = buf => [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
const sha = async text => hex(await crypto.subtle.digest('SHA-256', enc.encode(text)));
const randomHex = bytes => hex(crypto.getRandomValues(new Uint8Array(bytes)));
const nowIso = clock => (clock ?? (() => new Date()))().toISOString();
const plusMinutes = (iso, minutes) => new Date(Date.parse(iso) + minutes * 60000).toISOString();
const parse = text => { try { return JSON.parse(text); } catch { return null; } };
const enabled = env => String(env?.PUSH_ENABLED ?? '') === '1';
export const _internals = { redact: undefined };

let schemaReady = null;
export const ensurePushSchema = db => (schemaReady ??= db.batch([...PUSH_SCHEMA, ...PUSH_QUIET_SCHEMA].map(sql => db.prepare(sql))).catch(error => { schemaReady = null; throw error; }));
export const resetPushSchemaCache = () => { schemaReady = null; tokenCache.fcm = null; };

// A message that could carry a token never goes to a log: tokens and keys are replaced before anything is written.
export const redact = value => String(value ?? '').replace(/[A-Za-z0-9_\-:.]{40,}/g, '[token]').replace(/-----BEGIN[\s\S]*?END [A-Z ]+-----/g, '[key]').slice(0, 300);
_internals.redact = redact;
const LOCALES = ['it', 'en', 'fr', 'es', 'ru'];
const localeOf = value => LOCALES.find(id => String(value ?? '').toLowerCase().startsWith(id)) ?? 'it';
// the answer to a proposal is a fixed word of the game: it is kept as a code and written in the language of the phone (rows queued before this rule hold the Italian words, shown as they are)
const ANSWERS = Object.freeze({
  accettata: { it: 'ha accettato', en: 'accepted', fr: 'a accepté', es: 'ha aceptado', ru: 'согласие' },
  rifiutata: { it: 'ha rifiutato', en: 'declined', fr: 'a refusé', es: 'ha rechazado', ru: 'отказ' },
  controproposta: { it: 'ha risposto con una controproposta', en: 'answered with a counter-proposal', fr: 'a répondu par une contre-proposition', es: 'ha respondido con una contrapropuesta', ru: 'встречное предложение' }
});
const textOf = (id, locale, vars = {}) => {
  const lang = localeOf(locale), entry = TEXTS[id]?.[lang] ?? TEXTS[id].it;
  const fill = text => text.replace(/\{(\w+)\}/g, (_, key) => String((key === 'answer' ? ANSWERS[vars.answer]?.[lang] : null) ?? vars[key] ?? ''));
  return { title: fill(entry[0]), body: fill(entry[1]) };
};

Object.assign(_internals, { TEXTS, CATEGORY_OF, textOf });

// ---------- small base64url / PEM helpers for the two signed tokens ----------
const b64url = data => { const bytes = typeof data === 'string' ? enc.encode(data) : new Uint8Array(data); let s = ''; for (const b of bytes) s += String.fromCharCode(b); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const pemToDer = pem => { const body = String(pem).replace(/-----[A-Z ]+-----/g, '').replace(/\\n/g, '').replace(/\s+/g, ''); const raw = atob(body); const out = new Uint8Array(raw.length); for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i); return out.buffer; };
export async function signJwt({ alg, privateKeyPem, header, claims }) {
  const rsa = alg === 'RS256';
  const key = await crypto.subtle.importKey('pkcs8', pemToDer(privateKeyPem), rsa ? { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' } : { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const input = `${b64url(JSON.stringify({ alg, typ: 'JWT', ...header }))}.${b64url(JSON.stringify(claims))}`;
  const signature = await crypto.subtle.sign(rsa ? 'RSASSA-PKCS1-v1_5' : { name: 'ECDSA', hash: 'SHA-256' }, key, enc.encode(input));   // ECDSA: raw r||s, as a JWT wants
  return `${input}.${b64url(signature)}`;
}

// ---------- the two providers ----------
const tokenCache = { fcm: null, apns: null };
function fcmAccount(env) {
  const account = parse(env?.FCM_SERVICE_ACCOUNT_JSON ?? '');
  return account?.client_email && account?.private_key && account?.project_id ? account : null;
}
export const providersConfigured = env => ({ android: Boolean(fcmAccount(env)), ios: Boolean(env?.APNS_KEY_P8 && env?.APNS_KEY_ID && env?.APNS_TEAM_ID && env?.APNS_TOPIC) });
async function fcmAccessToken(env, fetchImpl, clock) {
  const account = fcmAccount(env);
  if (!account) throw new Error('fcm-not-configured');
  const nowSec = Math.floor((clock ?? (() => new Date()))().getTime() / 1000);
  if (tokenCache.fcm && tokenCache.fcm.expires - 60 > nowSec) return tokenCache.fcm.value;
  const assertion = await signJwt({ alg: 'RS256', privateKeyPem: account.private_key, claims: { iss: account.client_email, scope: 'https://www.googleapis.com/auth/firebase.messaging', aud: 'https://oauth2.googleapis.com/token', iat: nowSec, exp: nowSec + 3300 } });
  const response = await fetchImpl('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: `grant_type=${encodeURIComponent('urn:ietf:params:oauth:grant-type:jwt-bearer')}&assertion=${assertion}` });
  const data = await response.json().catch(() => null);
  if (!response.ok || !data?.access_token) throw new Error(`fcm-auth-${response.status}`);
  tokenCache.fcm = { value: data.access_token, expires: nowSec + Math.min(Number(data.expires_in) || 3300, 3300) };
  return tokenCache.fcm.value;
}
async function apnsJwt(env, clock) {
  const nowSec = Math.floor((clock ?? (() => new Date()))().getTime() / 1000);
  if (tokenCache.apns && nowSec - tokenCache.apns.at < 2400) return tokenCache.apns.value;
  const value = await signJwt({ alg: 'ES256', privateKeyPem: env.APNS_KEY_P8, header: { kid: env.APNS_KEY_ID }, claims: { iss: env.APNS_TEAM_ID, iat: nowSec } });
  tokenCache.apns = { value, at: nowSec };
  return value;
}
// Build what is sent, without sending it (tested on its own). `route` is the place in the app the tap leads to (see src/core/push-client.js).
export function buildMessage({ platform, token, category, title, body, route, collapse, priority }) {
  const data = { route: route ?? 'multiplayer', category, id: String(collapse).slice(0, 40) };   // the id lets the phone show or open the same notification once
  const channel = PUSH_CATEGORIES[category]?.channel ?? 'politicando_news';
  if (platform === 'ios') {
    return { headers: { 'apns-push-type': 'alert', 'apns-priority': priority === 'high' ? '10' : '5', 'apns-collapse-id': String(collapse).slice(0, 64) }, body: { aps: { alert: { title, body }, sound: 'default', 'thread-id': category }, ...data } };
  }
  return { message: { token, notification: { title, body }, data, android: { priority: priority === 'high' ? 'HIGH' : 'NORMAL', collapse_key: String(collapse).slice(0, 60), ttl: '86400s', notification: { channel_id: channel, icon: ICON, color: GOLD, tag: String(collapse).slice(0, 60) } }, apns: { headers: { 'apns-collapse-id': String(collapse).slice(0, 64) }, payload: { aps: { sound: 'default', 'thread-id': category } } } } };
}
// One device: 'sent', 'invalid' (the token is dead: delete it), 'retry' (try again later) or 'unconfigured'.
async function sendToDevice(env, device, content, { fetchImpl, clock }) {
  const common = { platform: device.platform, token: device.token, category: content.category, title: content.title, body: content.body, route: content.route, collapse: content.collapse, priority: PUSH_CATEGORIES[content.category]?.priority ?? 'normal' };
  try {
    if (device.platform === 'ios') {
      if (!providersConfigured(env).ios) return { state: 'unconfigured' };
      const message = buildMessage(common);
      const host = env.APNS_ENV === 'development' ? 'https://api.sandbox.push.apple.com' : 'https://api.push.apple.com';
      const response = await fetchImpl(`${host}/3/device/${device.token}`, { method: 'POST', headers: { ...message.headers, authorization: `bearer ${await apnsJwt(env, clock)}`, 'apns-topic': env.APNS_TOPIC, 'apns-expiration': String(Math.floor(Date.parse(nowIso(clock)) / 1000) + 86400), 'content-type': 'application/json' }, body: JSON.stringify(message.body) });
      if (response.ok) return { state: 'sent' };
      const reason = (await response.json().catch(() => null))?.reason ?? '';
      if (response.status === 410 || /BadDeviceToken|Unregistered|DeviceTokenNotForTopic/.test(reason)) return { state: 'invalid', error: reason };
      if (response.status === 403 && /ExpiredProviderToken|InvalidProviderToken/.test(reason)) { tokenCache.apns = null; return { state: 'retry', error: reason }; }
      return response.status >= 500 || response.status === 429 ? { state: 'retry', error: `apns-${response.status}` } : { state: 'retry', error: `apns-${response.status}-${reason}` };
    }
    if (!providersConfigured(env).android) return { state: 'unconfigured' };
    const account = fcmAccount(env);
    const response = await fetchImpl(`https://fcm.googleapis.com/v1/projects/${encodeURIComponent(account.project_id)}/messages:send`, { method: 'POST', headers: { authorization: `Bearer ${await fcmAccessToken(env, fetchImpl, clock)}`, 'content-type': 'application/json' }, body: JSON.stringify(buildMessage(common)) });
    if (response.ok) return { state: 'sent' };
    const data = await response.json().catch(() => null);
    const status = data?.error?.status ?? '';
    const code = (data?.error?.details ?? []).map(item => item.errorCode).find(Boolean) ?? '';
    if (response.status === 404 || code === 'UNREGISTERED' || (response.status === 400 && /INVALID_ARGUMENT/.test(status) && /registration token|not a valid FCM/i.test(data?.error?.message ?? ''))) return { state: 'invalid', error: code || status };
    if (response.status === 401) { tokenCache.fcm = null; return { state: 'retry', error: 'fcm-401' }; }
    return { state: 'retry', error: `fcm-${response.status}-${status || code}` };
  } catch (error) {
    return { state: 'retry', error: redact(error?.message) };
  }
}

// ---------- queue ----------
const prefsOf = async (db, userId) => {
  const row = await db.prepare('SELECT enabled, categories FROM push_prefs WHERE user_id = ?').bind(userId).first();
  return { enabled: Boolean(row?.enabled), categories: { ...defaultCategories(), ...(parse(row?.categories) ?? {}) } };
};
// Queue one notification for one user, only when the user has switched push on, left the category on and has at least one device. The dedupe key makes the same event a single message.
// ---------- quiet hours ----------
// Chosen by the player with the time zone of his phone. What would arrive in those hours waits for their end (it is not lost); the test notification is the only one that does not wait.
const quietOf = async (db, userId) => db.prepare('SELECT from_hour, to_hour, zone FROM push_quiet WHERE user_id = ?').bind(userId).first().catch(() => null);
export function quietUntil(quiet, at) {
  if (!quiet || quiet.from_hour === quiet.to_hour) return null;
  let hour, minute;
  try { const parts = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: quiet.zone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date(at)).map(p => [p.type, Number(p.value)])); ({ hour, minute } = parts); } catch { return null; }
  const { from_hour: from, to_hour: to } = quiet, inside = from < to ? hour >= from && hour < to : hour >= from || hour < to;
  return inside ? plusMinutes(at, ((to - hour + 24) % 24) * 60 - minute) : null;
}
const validZone = zone => { try { new Intl.DateTimeFormat('en-GB', { timeZone: zone }); return typeof zone === 'string' && zone.length <= 60; } catch { return false; } };
export async function pushNotify(db, userId, event, { vars = {}, route = 'multiplayer', dedupe, clock, category = null } = {}) {
  const cat = category ?? CATEGORY_OF[event] ?? event;
  if (!PUSH_CATEGORIES[cat] && event !== 'test') return { queued: false, reason: 'category' };
  if (!userId || !dedupe) return { queued: false, reason: 'dedupe' };
  const prefs = await prefsOf(db, userId);
  if (event !== 'test' && (!prefs.enabled || prefs.categories[cat] === false)) return { queued: false, reason: 'off' };
  const device = await db.prepare('SELECT 1 AS one FROM push_devices WHERE user_id = ? LIMIT 1').bind(userId).first();
  if (!device) return { queued: false, reason: 'no-device' };
  const at = nowIso(clock);
  const made = await db.prepare('INSERT OR IGNORE INTO push_outbox (id, dedupe_key, user_id, category, payload, status, attempts, next_at, created_at) VALUES (?, ?, ?, ?, ?, \'pending\', 0, ?, ?)').bind(randomHex(12), dedupe, userId, cat, JSON.stringify({ event, vars, route }), at, at).run();
  return { queued: Boolean(made?.meta?.changes), reason: made?.meta?.changes ? 'queued' : 'duplicate' };
}
// Send what is due. Each row is claimed first (so two sweeps never send the same message), then sent to every device of the user; delivered when at least one device accepted it.
export async function deliverPending(env, db, { clock, fetchImpl = fetch, limit = 25 } = {}) {
  if (!enabled(env)) return { sent: 0, retried: 0, dead: 0, skipped: 0 };
  const at = nowIso(clock);
  const due = (await db.prepare('SELECT id, user_id, category, payload, attempts FROM push_outbox WHERE status = \'pending\' AND next_at <= ? ORDER BY created_at LIMIT ?').bind(at, limit).all()).results ?? [];
  const out = { sent: 0, retried: 0, dead: 0, skipped: 0 };
  for (const row of due) {
    const claimed = await db.prepare('UPDATE push_outbox SET status = \'sending\' WHERE id = ? AND status = \'pending\'').bind(row.id).run();
    if (!claimed?.meta?.changes) continue;
    const payload = parse(row.payload) ?? {};
    const prefs = await prefsOf(db, row.user_id);
    if (payload.event !== 'test' && (!prefs.enabled || prefs.categories[row.category] === false)) { await db.prepare('UPDATE push_outbox SET status = \'skipped\', last_error = ? WHERE id = ?').bind('switched-off', row.id).run(); out.skipped++; continue; }
    if (payload.event === 'chat_message') {   // read in the meantime, muted, blocked, not friends any more: there is nothing to say
      const unread = await db.prepare(`SELECT ${UNREAD_SQL} AS n`).bind(row.user_id).first().catch(() => null);
      if (!Number(unread?.n)) { await db.prepare('UPDATE push_outbox SET status = \'skipped\', last_error = ? WHERE id = ?').bind('already-read', row.id).run(); out.skipped++; continue; }
    }
    const later = payload.event === 'test' ? null : quietUntil(await quietOf(db, row.user_id), at);
    if (later) { await db.prepare('UPDATE push_outbox SET status = \'pending\', next_at = ?, last_error = ? WHERE id = ?').bind(later, 'quiet-hours', row.id).run(); out.quiet = (out.quiet ?? 0) + 1; continue; }
    const devices = (await db.prepare('SELECT id, platform, token, locale FROM push_devices WHERE user_id = ?').bind(row.user_id).all()).results ?? [];
    if (!devices.length) { await db.prepare('UPDATE push_outbox SET status = \'skipped\', last_error = ? WHERE id = ?').bind('no-device', row.id).run(); out.skipped++; continue; }
    let delivered = 0, retry = null, unconfigured = false;
    for (const device of devices) {
      const text = textOf(payload.event, device.locale, payload.vars);
      const result = await sendToDevice(env, device, { category: row.category, title: text.title, body: text.body, route: payload.route, collapse: row.id }, { fetchImpl, clock });
      if (result.state === 'sent') delivered++;
      else if (result.state === 'invalid') await db.prepare('DELETE FROM push_devices WHERE id = ?').bind(device.id).run();   // a dead token never stays
      else if (result.state === 'unconfigured') unconfigured = true;
      else retry = result.error ?? 'retry';
    }
    const attempts = row.attempts + 1;
    if (delivered) { await db.prepare('UPDATE push_outbox SET status = \'sent\', sent_at = ?, attempts = ?, last_error = NULL WHERE id = ?').bind(at, attempts, row.id).run(); out.sent++; }
    else if (unconfigured && !retry) { await db.prepare('UPDATE push_outbox SET status = \'pending\', next_at = ?, last_error = ? WHERE id = ?').bind(plusMinutes(at, 30), 'provider-not-configured', row.id).run(); out.skipped++; }
    else if (retry && attempts < MAX_ATTEMPTS) { await db.prepare('UPDATE push_outbox SET status = \'pending\', attempts = ?, next_at = ?, last_error = ? WHERE id = ?').bind(attempts, plusMinutes(at, 2 ** attempts), redact(retry), row.id).run(); out.retried++; }
    else if (retry) { await db.prepare('UPDATE push_outbox SET status = \'dead\', attempts = ?, last_error = ? WHERE id = ?').bind(attempts, redact(retry), row.id).run(); out.dead++; }
    else await db.prepare('UPDATE push_outbox SET status = \'skipped\', last_error = ? WHERE id = ?').bind('all-tokens-invalid', row.id).run();
  }
  return out;
}

// ---------- what the multiplayer already wrote, turned into notifications ----------
const cursorOf = async (db, key) => { const row = await db.prepare('SELECT value FROM push_state WHERE key = ?').bind(key).first(); return row ? Number(row.value) : null; };
const setCursor = (db, key, value) => db.prepare('INSERT INTO push_state (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value').bind(key, String(value)).run();
const nameOf = async (db, userId) => (await publicName(db, userId)) ?? '';
export async function pushSweep(env, db, { clock } = {}) {
  if (!enabled(env)) return { queued: 0 };
  await ensurePushSchema(db);
  const at = nowIso(clock);
  const since = new Date(Date.parse(at) - 48 * 3600000).toISOString();
  let queued = 0;
  const q = async (...args) => { const r = await pushNotify(db, ...args); if (r.queued) queued++; return r; };
  // the multiplayer tables exist only once the multiplayer was used: before that there is nothing to notify
  const ready = await db.prepare("SELECT COUNT(*) AS n FROM sqlite_master WHERE type = 'table' AND name IN ('mp_events', 'mp_snapshots', 'mp_matches', 'mp_players', 'mp_turns', 'mp_friend_requests', 'mp_challenges')").first();
  if (Number(ready?.n) < 7) return { queued: 0, reason: 'multiplayer-not-ready' };
  const interested = await db.prepare('SELECT 1 AS one FROM push_prefs WHERE enabled = 1 LIMIT 1').first();
  // The cursors: the first sweep marks "now" and sends nothing from the past.
  const maxOf = async sql => Number((await db.prepare(sql).first())?.m ?? 0);
  for (const [key, sql] of [['events', 'SELECT MAX(id) AS m FROM mp_events'], ['snapshots', 'SELECT MAX(rowid) AS m FROM mp_snapshots']]) {
    const known = await cursorOf(db, key);
    if (known === null) await setCursor(db, key, await maxOf(sql));
  }
  if (!interested) { await setCursor(db, 'events', await maxOf('SELECT MAX(id) AS m FROM mp_events')); await setCursor(db, 'snapshots', await maxOf('SELECT MAX(rowid) AS m FROM mp_snapshots')); return { queued: 0 }; }

  const humans = async matchId => (await db.prepare('SELECT seat, user_id FROM mp_players WHERE match_id = ? AND kind = \'human\' AND user_id IS NOT NULL').bind(matchId).all()).results ?? [];
  // 1. friend requests
  for (const row of (await db.prepare('SELECT from_user, to_user, created_at, updated_at FROM mp_friend_requests WHERE status = \'pending\' AND updated_at >= ?').bind(since).all()).results ?? []) {
    await q(row.to_user, 'friend_request', { vars: { name: await nameOf(db, row.from_user) }, route: 'multiplayer:friends', dedupe: `fr:${row.from_user}:${row.to_user}:${row.updated_at}` });
  }
  // 2. challenges received, and challenges accepted (for who sent them)
  for (const row of (await db.prepare('SELECT id, from_user, to_user, status, created_at, updated_at FROM mp_challenges WHERE updated_at >= ? AND status IN (\'pending\', \'accepted\', \'declined\')').bind(since).all()).results ?? []) {
    if (row.status === 'pending') await q(row.to_user, 'challenge', { vars: { name: await nameOf(db, row.from_user) }, route: 'multiplayer:friends', dedupe: `ch:${row.id}` });
    else if (row.status === 'declined') await q(row.from_user, 'challenge_declined', { vars: { name: await nameOf(db, row.to_user) }, route: 'multiplayer:friends', dedupe: `chd:${row.id}` });
    else await q(row.from_user, 'challenge_accepted', { vars: { name: await nameOf(db, row.to_user) }, route: `multiplayer:match:${(await db.prepare('SELECT match_id FROM mp_challenges WHERE id = ?').bind(row.id).first())?.match_id ?? ''}`, dedupe: `cha:${row.id}` });
  }
  // 2b. the persistent searches (worker-mp-search.js): the opponent found, for both; the wait that ended, once for each request
  if ((await db.prepare("SELECT COUNT(*) AS n FROM sqlite_master WHERE type = 'table' AND name = 'mp_searches'").first())?.n) {
    for (const row of (await db.prepare("SELECT s.id, s.user_id, s.status, s.match_id, m.status AS match_status FROM mp_searches s LEFT JOIN mp_matches m ON m.id = s.match_id WHERE s.live = 0 AND s.seen_at IS NULL AND s.updated_at >= ? AND s.status IN ('matched', 'expired', 'invalid')").bind(since).all()).results ?? []) {
      if (row.status !== 'matched') { await q(row.user_id, 'search_expired', { route: 'multiplayer:search', dedupe: `se:${row.id}` }); continue; }
      if (row.match_status !== 'ready') continue;
      const rival = await db.prepare('SELECT user_id FROM mp_players WHERE match_id = ? AND user_id IS NOT NULL AND user_id <> ?').bind(row.match_id, row.user_id).first();
      await q(row.user_id, 'match_found', { vars: { name: await nameOf(db, rival?.user_id) || 'un avversario' }, route: `multiplayer:match:${row.match_id}`, dedupe: `mf:${row.id}` });
    }
  }
  // 2c. a proposal to close a match without a length
  for (const row of (await db.prepare("SELECT id, state FROM mp_matches WHERE status = 'running' AND updated_at >= ? AND state LIKE '%\"conclude\":{%'").bind(since).all()).results ?? []) {
    const asked = parse(row.state)?.conclude; if (asked?.status !== 'pending') continue;
    const players = await humans(row.id), from = players.find(item => item.seat === asked.seat), to = players.find(item => item.seat !== asked.seat);
    if (from && to) await q(to.user_id, 'conclude_proposal', { vars: { name: await nameOf(db, from.user_id) }, route: `multiplayer:match:${row.id}`, dedupe: `cp:${row.id}:${asked.at}` });
  }
  // 3. events since the cursor: somebody joined a lobby, the match began, the match ended
  const lastEvent = await cursorOf(db, 'events');
  const events = (await db.prepare('SELECT id, match_id, kind FROM mp_events WHERE id > ? AND kind IN (\'lobby\', \'inizio\', \'fine\') ORDER BY id LIMIT 200').bind(lastEvent).all()).results ?? [];
  for (const event of events) {
    const players = await humans(event.match_id);
    const match = await db.prepare('SELECT owner_id, winner_seat FROM mp_matches WHERE id = ?').bind(event.match_id).first();
    const route = `multiplayer:match:${event.match_id}`;
    if (event.kind === 'lobby') {
      const joined = players.find(player => player.user_id !== match?.owner_id);
      if (joined && match?.owner_id) await q(match.owner_id, 'lobby_joined', { vars: { name: await nameOf(db, joined.user_id) }, route, dedupe: `lb:${event.match_id}:${event.id}` });
    } else if (event.kind === 'inizio') {
      for (const player of players) await q(player.user_id, 'match_started', { route, dedupe: `st:${event.match_id}:${player.user_id}` });
    } else {
      for (const player of players) await q(player.user_id, match?.winner_seat ? (match.winner_seat === player.seat ? 'match_won' : 'match_lost') : 'match_over', { route, dedupe: `end:${event.match_id}:${player.user_id}` });
    }
  }
  if (events.length) await setCursor(db, 'events', events[events.length - 1].id); else await setCursor(db, 'events', Math.max(lastEvent, 0));
  // 4. a week was resolved (a snapshot of a week ≥ 1), unless the match ended with it (the result notice covers it)
  const lastSnap = await cursorOf(db, 'snapshots');
  const snaps = (await db.prepare('SELECT rowid AS rid, match_id, week FROM mp_snapshots WHERE rowid > ? AND week >= 1 ORDER BY rowid LIMIT 200').bind(lastSnap).all()).results ?? [];
  for (const snap of snaps) {
    const match = await db.prepare('SELECT status FROM mp_matches WHERE id = ?').bind(snap.match_id).first();
    if (match?.status !== 'running') continue;
    for (const player of await humans(snap.match_id)) await q(player.user_id, 'turn_resolved', { vars: { week: snap.week }, route: `multiplayer:match:${snap.match_id}`, dedupe: `rs:${snap.match_id}:${snap.week}:${player.user_id}` });
  }
  if (snaps.length) await setCursor(db, 'snapshots', snaps[snaps.length - 1].rid);
  // 5. the opponent confirmed his turn, mine is still missing
  for (const turn of (await db.prepare('SELECT t.match_id, t.week, t.seat FROM mp_turns t JOIN mp_matches m ON m.id = t.match_id AND m.week = t.week WHERE t.status = \'confirmed\' AND t.auto IS NULL AND t.updated_at >= ? AND m.status = \'running\'').bind(since).all()).results ?? []) {
    const players = await humans(turn.match_id);
    const mover = players.find(player => player.seat === turn.seat);
    const other = players.find(player => player.seat !== turn.seat);
    if (!mover || !other) continue;
    const mine = await db.prepare('SELECT status FROM mp_turns WHERE match_id = ? AND week = ? AND seat = ?').bind(turn.match_id, turn.week, other.seat).first();
    if (mine?.status === 'confirmed') continue;
    await q(other.user_id, 'turn_confirmed', { vars: { name: await nameOf(db, mover.user_id) }, route: `multiplayer:match:${turn.match_id}`, dedupe: `tc:${turn.match_id}:${turn.week}:${turn.seat}` });
  }
  // 5b. negotiations: a proposal for who must answer, the answer for who proposed (only the ones touched in the last two days)
  if ((await db.prepare("SELECT COUNT(*) AS n FROM sqlite_master WHERE type = 'table' AND name = 'mp_negotiations'").first())?.n) {
    for (const deal of (await db.prepare("SELECT n.match_id, n.id, n.from_seat, n.to_seat, n.status, n.updated_at FROM mp_negotiations n JOIN mp_matches m ON m.id = n.match_id WHERE n.updated_at >= ? AND m.status IN ('running', 'finished') AND n.status IN ('proposta', 'accettata', 'rifiutata', 'controproposta')").bind(since).all()).results ?? []) {
      const players = await humans(deal.match_id);
      const from = players.find(item => item.seat === deal.from_seat), to = players.find(item => item.seat === deal.to_seat);
      if (!from || !to) continue;   // an offer of the AI is never a notification
      const route = `multiplayer:match:${deal.match_id}`;
      if (deal.status === 'proposta') await q(to.user_id, 'negotiation_proposal', { vars: { name: await nameOf(db, from.user_id) }, route, dedupe: `np:${deal.match_id}:${deal.id}:${deal.updated_at}` });
      else await q(from.user_id, 'negotiation_answer', { vars: { name: await nameOf(db, to.user_id), answer: deal.status === 'accettata' || deal.status === 'rifiutata' ? deal.status : 'controproposta' }, route, dedupe: `na:${deal.match_id}:${deal.id}:${deal.status}` });
    }
  }
  // 5c. tournaments: an invitation, a tie ready to play
  if ((await db.prepare("SELECT COUNT(*) AS n FROM sqlite_master WHERE type = 'table' AND name IN ('mp_tournament_invites', 'mp_tournament_matches')").first())?.n === 2) {
    for (const row of (await db.prepare("SELECT tournament_id, user_id, from_user, created_at FROM mp_tournament_invites WHERE status = 'pending' AND created_at >= ?").bind(since).all()).results ?? []) await q(row.user_id, 'tournament_invite', { vars: { name: await nameOf(db, row.from_user) }, route: 'multiplayer:tournaments', dedupe: `ti:${row.tournament_id}:${row.user_id}` });
    for (const tie of (await db.prepare("SELECT t.match_id FROM mp_tournament_matches t JOIN mp_matches m ON m.id = t.match_id WHERE t.status = 'running' AND m.status = 'ready' AND m.created_at >= ?").bind(since).all()).results ?? []) for (const player of await humans(tie.match_id)) await q(player.user_id, 'tournament_round', { route: `multiplayer:match:${tie.match_id}`, dedupe: `tr:${tie.match_id}:${player.user_id}` });
  }
  // 6. a deadline within the next hours, for who has not confirmed
  const tracksReady = Boolean((await db.prepare("SELECT 1 AS one FROM sqlite_master WHERE type = 'table' AND name = 'mp_tracks'").first())?.one);
  const horizon = new Date(Date.parse(at) + DEADLINE_HOURS * 3600000).toISOString();
  for (const match of (await db.prepare('SELECT id, week, deadline_at FROM mp_matches WHERE status = \'running\' AND deadline_at IS NOT NULL AND deadline_at > ? AND deadline_at <= ?').bind(at, horizon).all()).results ?? []) {
    // Multiplayer 2.0: in a match of personal careers the deadline is the one of the whole match (asynchronous) or of the round (live); a player whose career is already over has nothing left to do and is not
    // reminded, and an asynchronous match is reminded once per player (the "week" of such a match changes as each one plays at his own pace).
    const tracks = tracksReady ? (await db.prepare('SELECT seat, status FROM mp_tracks WHERE match_id = ?').bind(match.id).all()).results ?? [] : [];
    const config = tracks.length ? parse((await db.prepare('SELECT config FROM mp_matches WHERE id = ?').bind(match.id).first())?.config) : null;
    const clocks = tracks.length && hasTurnClock(config) ? await clocksOf(db, match.id, config) : null;   // a clock for every player and every week: each is reminded of his own
    for (const player of await humans(match.id)) {
      const mine = clocks ? clocks[player.seat] : null;
      if (clocks && !(mine?.deadline > at && mine.deadline <= horizon)) continue;
      if (tracks.length && tracks.find(item => item.seat === player.seat)?.status !== 'running') continue;
      const turn = await db.prepare('SELECT status FROM mp_turns WHERE match_id = ? AND week = ? AND seat = ?').bind(match.id, match.week, player.seat).first();
      if (turn?.status === 'confirmed' && config?.pace !== 'free') continue;
      const hours = Math.max(1, Math.round((Date.parse(mine?.deadline ?? match.deadline_at) - Date.parse(at)) / 3600000));
      await q(player.user_id, 'deadline', { vars: { hours }, route: `multiplayer:match:${match.id}`, dedupe: mine ? `dl:${match.id}:${mine.week}:${player.user_id}` : config?.pace === 'free' ? `dl:${match.id}:${player.user_id}` : `dl:${match.id}:${match.week}:${player.user_id}` });
    }
  }
  // 7. the Multiplayer careers (worker-mp-career.js): the end of a match, and the deadline for who still has weeks to play (once per player)
  if ((await db.prepare("SELECT COUNT(*) AS n FROM sqlite_master WHERE type = 'table' AND name IN ('mp_rooms', 'mp_room_seats')").first())?.n === 2) {
    const seated = async (id, only = '') => (await db.prepare(`SELECT user_id FROM mp_room_seats WHERE room_id = ? AND user_id IS NOT NULL ${only}`).bind(id).all()).results ?? [];
    for (const room of (await db.prepare("SELECT id FROM mp_rooms WHERE status = 'finished' AND finished_at >= ? ORDER BY finished_at DESC LIMIT 200").bind(since).all()).results ?? []) for (const row of await seated(room.id)) await q(row.user_id, 'career_over', { route: `multiplayer:career:${room.id}`, dedupe: `co:${room.id}:${row.user_id}` });
    for (const room of (await db.prepare("SELECT id, deadline_at FROM mp_rooms WHERE status = 'running' AND clock IS NULL AND deadline_at > ? AND deadline_at <= ? LIMIT 200").bind(at, horizon).all()).results ?? []) for (const row of await seated(room.id, "AND status = 'running' AND auto = 0")) await q(row.user_id, 'career_deadline', { vars: { hours: Math.max(1, Math.round((Date.parse(room.deadline_at) - Date.parse(at)) / 3600000)) }, route: `multiplayer:career:${room.id}`, dedupe: `cd:${room.id}:${room.deadline_at}:${row.user_id}` });
  }
  return { queued };
}

// ---------- the API ----------
class HttpError extends Error { constructor(status, message, extra = {}) { super(message); this.status = status; this.extra = extra; } }
const fail = (status, message, extra) => { throw new HttpError(status, message, extra); };
async function limit(db, userId, name, max, seconds, clock) {
  const now = Math.floor((clock ?? (() => new Date()))().getTime() / 1000);
  const bucket = `${userId}:${name}:${Math.floor(now / seconds)}`;
  await db.prepare('INSERT INTO push_limits (bucket, count, expires) VALUES (?, 1, ?) ON CONFLICT(bucket) DO UPDATE SET count = count + 1').bind(bucket, now + seconds * 2).run();
  const row = await db.prepare('SELECT count FROM push_limits WHERE bucket = ?').bind(bucket).first();
  if (Number(row?.count) > max) fail(429, 'Troppe richieste: riprova fra poco.', { code: 'rate-limit' });
}
const publicState = async (env, db, account) => {
  const prefs = await prefsOf(db, account.id);
  const devices = (await db.prepare('SELECT device_id, platform, updated_at FROM push_devices WHERE user_id = ?').bind(account.id).all()).results ?? [];
  const providers = providersConfigured(env), quiet = await quietOf(db, account.id);
  return { enabled: prefs.enabled, categories: prefs.categories, quiet: quiet ? { from: quiet.from_hour, to: quiet.to_hour, zone: quiet.zone } : null, available: enabled(env), providers, devices: devices.map(item => ({ deviceId: item.device_id, platform: item.platform, updatedAt: item.updated_at })) };
};
export async function handlePush(request, env, url, { json, accountOf, ensureSchema, clock = null, fetchImpl = fetch, after = null }) {
  const path = url.pathname.replace(/\/+$/, '');
  if (path === '/api/push/status') return json(request, { ok: true, enabled: enabled(env), providers: providersConfigured(env), categories: CATEGORY_IDS });
  if (!enabled(env)) return json(request, { error: 'Le notifiche push non sono attive su questo sito.', code: 'disabled' }, 404);
  const db = env.ACCOUNTS;
  if (!db) return json(request, { error: 'Gli account non sono configurati su questo sito.' }, 503);
  await ensureSchema?.(db);
  await ensurePushSchema(db);
  const account = await accountOf(db, request);
  if (!account) return json(request, { error: 'Accedi con il tuo account per gestire le notifiche.', code: 'login' }, 401);
  try {
    let body = {};
    if (request.method === 'POST' || request.method === 'PUT') {
      const text = await request.text();
      if (text.length > 8000) fail(413, 'Richiesta troppo grande.');
      if (text) { body = parse(text); if (!body || typeof body !== 'object' || Array.isArray(body)) fail(400, 'Richiesta non valida.'); }
    }
    await limit(db, account.id, request.method === 'GET' ? 'read' : 'write', request.method === 'GET' ? 120 : 40, 60, clock);
    const at = nowIso(clock);
    const sessionHash = account.tokenHash ?? null;
    if (path === '/api/push/prefs' && request.method === 'GET') return json(request, { ok: true, ...(await publicState(env, db, account)) });
    if (path === '/api/push/prefs' && request.method === 'PUT') {
      const current = await prefsOf(db, account.id);
      const categories = { ...current.categories };
      if (body.categories && typeof body.categories === 'object') for (const id of CATEGORY_IDS) if (typeof body.categories[id] === 'boolean') categories[id] = body.categories[id];
      const next = typeof body.enabled === 'boolean' ? body.enabled : current.enabled;
      await db.prepare('INSERT INTO push_prefs (user_id, enabled, categories, updated_at) VALUES (?, ?, ?, ?) ON CONFLICT(user_id) DO UPDATE SET enabled = excluded.enabled, categories = excluded.categories, updated_at = excluded.updated_at').bind(account.id, next ? 1 : 0, JSON.stringify(categories), at).run();
      if (body.quiet === null) await db.prepare('DELETE FROM push_quiet WHERE user_id = ?').bind(account.id).run();
      else if (body.quiet !== undefined) {
        const hour = value => Number.isInteger(value) && value >= 0 && value <= 23, q = body.quiet;
        if (!hour(q?.from) || !hour(q?.to) || q.from === q.to || !validZone(q.zone)) fail(422, 'Ore di silenzio non valide.', { code: 'quiet' });
        await db.prepare('INSERT INTO push_quiet (user_id, from_hour, to_hour, zone, updated_at) VALUES (?, ?, ?, ?, ?) ON CONFLICT(user_id) DO UPDATE SET from_hour = excluded.from_hour, to_hour = excluded.to_hour, zone = excluded.zone, updated_at = excluded.updated_at').bind(account.id, q.from, q.to, q.zone, at).run();
      }
      return json(request, { ok: true, ...(await publicState(env, db, account)) });
    }
    if (path === '/api/push/register' && request.method === 'POST') {
      await limit(db, account.id, 'register', 20, 3600, clock);
      const platform = body.platform === 'ios' ? 'ios' : body.platform === 'android' ? 'android' : null;
      const token = typeof body.token === 'string' ? body.token.trim() : '';
      if (!platform) fail(422, 'Piattaforma non valida.', { code: 'platform' });
      if (!DEVICE_ID.test(String(body.deviceId ?? ''))) fail(422, 'Identificativo del dispositivo non valido.', { code: 'device' });
      if (!(platform === 'ios' ? APNS_TOKEN : FCM_TOKEN).test(token)) fail(422, 'Il token del dispositivo non è valido.', { code: 'token' });
      const tokenHash = await sha(token);
      const locale = localeOf(body.locale);
      const appVersion = typeof body.appVersion === 'string' ? body.appVersion.slice(0, 20) : null;
      // the same token on another account (the phone changed hands, or the player switched account): it follows the account that is signed in now
      await db.prepare('DELETE FROM push_devices WHERE token_hash = ? AND NOT (user_id = ? AND device_id = ?)').bind(tokenHash, account.id, body.deviceId).run();
      // the same device with a new token (rotation): the old address is replaced, never kept next to the new one
      await db.prepare('INSERT INTO push_devices (id, user_id, device_id, platform, token, token_hash, session_hash, locale, app_version, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(user_id, device_id) DO UPDATE SET platform = excluded.platform, token = excluded.token, token_hash = excluded.token_hash, session_hash = excluded.session_hash, locale = excluded.locale, app_version = excluded.app_version, updated_at = excluded.updated_at').bind(randomHex(12), account.id, body.deviceId, platform, token, tokenHash, sessionHash, locale, appVersion, at, at).run();
      const over = (await db.prepare('SELECT id FROM push_devices WHERE user_id = ? ORDER BY updated_at DESC LIMIT -1 OFFSET ?').bind(account.id, MAX_DEVICES).all()).results ?? [];
      for (const row of over) await db.prepare('DELETE FROM push_devices WHERE id = ?').bind(row.id).run();
      return json(request, { ok: true, ...(await publicState(env, db, account)) }, 201);
    }
    if (path === '/api/push/unregister' && request.method === 'POST') {
      // this device (by its id), or — with no id — the devices opened with this very session; a token that is not the caller's is simply not found
      if (typeof body.deviceId === 'string' && DEVICE_ID.test(body.deviceId)) await db.prepare('DELETE FROM push_devices WHERE user_id = ? AND device_id = ?').bind(account.id, body.deviceId).run();
      else if (sessionHash) await db.prepare('DELETE FROM push_devices WHERE user_id = ? AND session_hash = ?').bind(account.id, sessionHash).run();
      return json(request, { ok: true, ...(await publicState(env, db, account)) });
    }
    if (path === '/api/push/test' && request.method === 'POST') {
      await limit(db, account.id, 'test', 3, 3600, clock);
      const made = await pushNotify(db, account.id, 'test', { route: 'impostazioni', dedupe: `test:${account.id}:${randomHex(6)}`, clock, category: 'game_news' });
      if (!made.queued) fail(409, made.reason === 'no-device' ? 'Nessun telefono registrato: attiva prima le notifiche da questo dispositivo.' : 'Non è stato possibile preparare la notifica.', { code: made.reason });
      const result = await deliverPending(env, db, { clock, fetchImpl, limit: 5 });
      return json(request, { ok: true, delivered: result.sent > 0, configured: providersConfigured(env) });
    }
    return json(request, { error: 'Percorso non trovato.' }, 404);
  } catch (error) {
    if (error instanceof HttpError) return json(request, { error: error.message, ...error.extra }, error.status);
    return json(request, { error: 'Errore interno delle notifiche.' }, 500);
  }
}

// Used by the account code: a signed-out session takes its devices with it; a deleted account leaves no device, preference or queued message. Both tolerate the tables not existing yet.
export const forgetSession = (db, sessionHash) => db.prepare('DELETE FROM push_devices WHERE session_hash = ?').bind(sessionHash).run().catch(() => null);
export async function purgeUserPush(db, userId) {
  for (const sql of ['DELETE FROM push_devices WHERE user_id = ?', 'DELETE FROM push_prefs WHERE user_id = ?', 'DELETE FROM push_quiet WHERE user_id = ?', 'DELETE FROM push_outbox WHERE user_id = ?']) await db.prepare(sql).bind(userId).run().catch(() => null);
}
// Daily housekeeping (scheduled): finished or dead messages older than a week, the rate-limit rows, the devices whose session is gone.
export async function cleanupPush(db, { clock } = {}) {
  const at = nowIso(clock);
  const week = new Date(Date.parse(at) - 7 * 86400000).toISOString();
  await db.prepare('DELETE FROM push_outbox WHERE status IN (\'sent\', \'skipped\', \'dead\') AND created_at < ?').bind(week).run().catch(() => null);
  await db.prepare('DELETE FROM push_limits WHERE expires < ?').bind(Math.floor(Date.parse(at) / 1000)).run().catch(() => null);
  await db.prepare('DELETE FROM push_devices WHERE session_hash IS NOT NULL AND session_hash NOT IN (SELECT token_hash FROM sessions)').run().catch(() => null);
}
