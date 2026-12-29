// Multiplayer · letture sociali in blocco (worker-mp-social.js): ogni helper "per molti" dà la STESSA risposta di quello per singola riga, e /friends, /friends/activity e /hub rispettano privacy,
// blocchi (in entrambe le direzioni), presenza «nessuno», amici oltre il primo blocco di 40/90 id, e non fanno una query per amico. Dati sintetici.
import assert from 'node:assert/strict';
import { createHarness } from './lib/mp-harness.mjs';
import { presenceFor, presenceForMany, blockedAmong, isBlocked, settingsOf, settingsOfMany, namesOfMany, hubCounters } from '../worker-mp-social.js';
process.emitWarning = () => {};
let checks = 0; const ok = (v, l) => { assert.ok(v, l); checks++; }; const eq = (a, b, l) => { assert.deepEqual(a, b, l); checks++; };
const h = createHarness(); const db = h.db;
h.addUsers('io');
await h.call('io', 'GET', '/api/mp/matches');
const at = h.now(), id = n => `u-${n}`;
const names = Array.from({ length: 130 }, (_, i) => `p${String(i).padStart(3, '0')}`);
h.addUsers(...names);
const pair = (a, b) => (a < b ? [a, b] : [b, a]);
names.forEach((n, i) => {
  const [x, y] = pair(id('io'), id(n)); db.sqlite.prepare('INSERT INTO mp_friends (user_a, user_b, since) VALUES (?, ?, ?)').run(x, y, at);
  if (i % 2 === 0) db.sqlite.prepare('INSERT INTO mp_presence (user_id, state, match_id, seen_at) VALUES (?, ?, ?, ?)').run(id(n), i % 8 === 0 ? 'busy' : 'online', i % 6 === 0 ? 'm1' : null, at);
  else if (i % 7 === 1) db.sqlite.prepare('INSERT INTO mp_presence (user_id, state, match_id, seen_at) VALUES (?, ?, ?, ?)').run(id(n), 'online', null, '2026-01-01T00:00:00.000Z');   // stale beat
  if (i % 5 === 0) db.sqlite.prepare("INSERT INTO mp_settings (user_id, presence, last_seen, activity, ranking, updated_at) VALUES (?, 'nobody', 0, 0, 1, ?)").run(id(n), at);
  if (i % 9 === 0 && i % 5 !== 0) db.sqlite.prepare("INSERT INTO mp_settings (user_id, presence, last_seen, activity, ranking, updated_at) VALUES (?, 'friends', 0, 1, 1, ?)").run(id(n), at);
  for (let k = 0; k < 4; k++) {
    const m = `soc${String(i).padStart(3, '0')}k${k}aaaaaaaaaaaaaaa`;
    db.sqlite.prepare("INSERT INTO mp_matches (id, owner_id, mode, status, visibility, config, seed, created_at, updated_at, finished_at, winner_seat) VALUES (?, ?, 'human', 'finished', 'private', ?, 's', ?, ?, ?, ?)").run(m, id(n), JSON.stringify({ scenario: 'comunale', weeks: 6 }), at, at, new Date(Date.parse(at) - (i * 4 + k) * 60000).toISOString(), k % 2 ? 'a' : 'b');
    db.sqlite.prepare("INSERT INTO mp_players (match_id, seat, user_id, kind, name, setup, joined_at) VALUES (?, 'a', ?, 'human', ?, '{}', ?)").run(m, id(n), n, at);
  }
});
// blocks in BOTH directions
db.sqlite.prepare('INSERT INTO mp_blocks (blocker, blocked, at) VALUES (?, ?, ?)').run(id('io'), id('p002'), at);     // I blocked
db.sqlite.prepare('INSERT INTO mp_blocks (blocker, blocked, at) VALUES (?, ?, ?)').run(id('p004'), id('io'), at);     // he blocked me
const everyone = names.map(id);

// the helpers answer as the single-row ones
{ const many = await presenceForMany(db, id('io'), everyone, at);
  for (const user of everyone) eq(many.get(user), await presenceFor(db, id('io'), user, at), `presenza di ${user}: in blocco = singola`);
  const blocked = await blockedAmong(db, id('io'), everyone);
  for (const user of everyone) eq(blocked.has(user), await isBlocked(db, id('io'), user), `blocco con ${user}: in blocco = singolo`);
  ok(blocked.has(id('p002')) && blocked.has(id('p004')) && blocked.size === 2, 'i blocchi valgono in entrambe le direzioni');
  const settings = await settingsOfMany(db, everyone);
  for (const user of everyone) eq(settings.get(user), await settingsOf(db, user), `impostazioni di ${user}: in blocco = singole`);
  const nm = await namesOfMany(db, everyone); ok(nm.size === 130 && nm.get(id('p007')) === 'p007', 'nomi in blocco (130 id, più blocchi di query)'); }

// the routes
{ const f = await h.call('io', 'GET', '/api/mp/friends');
  ok(f.status === 200 && f.data.friends.length === 130, 'tutti i 130 amici compaiono');
  eq(Object.keys(f.data.presence).length, 130, 'una presenza per amico');
  ok(f.data.presence.p002.state === 'offline' && f.data.presence.p002.lastSeen === null, 'un amico bloccato non mostra presenza né ultimo accesso');
  ok(f.data.presence.p005.state === 'offline' && f.data.presence.p005.lastSeen === null, '«nessuno»: indistinguibile dall’offline');
  ok(f.data.counters && typeof f.data.counters.turnsToPlay === 'number' && typeof f.data.counters.online === 'number', 'i contatori viaggiano con /friends');
  const a = await h.call('io', 'GET', '/api/mp/friends/activity');
  ok(a.status === 200 && a.data.activity.length === 15, 'attività: al massimo 15 voci');
  const who = new Set(a.data.activity.map(x => x.username));
  ok(!who.has('p002') && !who.has('p004'), 'l’attività non include chi ha un blocco con me (in nessuna direzione)');
  ok(![...who].some(n => ['p000', 'p005', 'p010', 'p015'].includes(n)), 'l’attività non include chi l’ha nascosta');
  ok(a.data.activity.every((x, i, list) => i === 0 || String(list[i - 1].at) >= String(x.at)), 'ordinata dalla più recente');
  ok(a.data.activity.every(x => ['vittoria', 'sconfitta'].includes(x.result) && x.scenario === 'comunale'), 'esito e scenario');
  const hub = await h.call('io', 'GET', '/api/mp/hub'); eq(hub.data.counters, (await hubCounters(db, id('io'), at)), 'il contatore di /hub è quello condiviso');
  // an expired challenge never reaches the people it concerns, whoever's read closes it
  db.sqlite.prepare("INSERT INTO mp_matches (id, owner_id, mode, status, visibility, config, seed, created_at, updated_at) VALUES ('sweepaaaaaaaaaaaaa', ?, 'human', 'lobby', 'private', '{}', 's', ?, ?)").run(id('p050'), at, at);
  db.sqlite.prepare("INSERT INTO mp_challenges (id, match_id, from_user, to_user, status, created_at, expires_at, updated_at) VALUES ('swchal0001', 'sweepaaaaaaaaaaaaa', ?, ?, 'pending', ?, ?, ?)").run(id('p050'), id('p051'), at, '2026-01-02T00:00:00.000Z', at);
  const early = (await h.call('p051', 'GET', '/api/mp/friends')).data; ok(early.challenges.incoming.length === 0, 'una sfida già scaduta non compare tra quelle ricevute');
  eq(db.sqlite.prepare("SELECT status FROM mp_challenges WHERE id = 'swchal0001'").get().status, 'expired', 'e la lettura di chi ne fa parte la chiude'); }
// the query budget with 130 friends
{ let n = 0; const prepare = h.db.prepare; h.db.prepare = sql => { n++; return prepare(sql); };
  await h.call('io', 'GET', '/api/mp/friends'); const friendsQueries = n; n = 0;
  await h.call('io', 'GET', '/api/mp/friends/activity'); const activityQueries = n; h.db.prepare = prepare;
  ok(friendsQueries <= 40, `/friends con 130 amici: ${friendsQueries} query (era una per amico)`); ok(activityQueries <= 20, `/friends/activity con 130 amici: ${activityQueries} query`); }
console.log(`Letture sociali in blocco verificate: ${checks} controlli superati.`);
