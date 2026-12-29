// Multiplayer · amici e sfide dirette, lato server (worker-multiplayer.js su una D1 di prova): ricerca per nome utente (solo il nome, mai id/hash), richieste con stato, accettazione e rifiuto,
// richieste incrociate, duplicati e auto-richieste, limiti, rimozione, sfide dirette (solo tra amici, lobby privata indirizzata, scadenza, annullamento, accettazione → lobby → partita),
// operazioni idempotenti e concorrenti, nessuna presenza pubblicata. Nessun PASS se un'asserzione cade.
import { createHarness, samplePlayer, sampleConfig } from './lib/mp-harness.mjs';
let count = 0; const failures = [];
const is = (cond, text) => { count++; if (!cond) { failures.push(text); console.log('  ✗', text); } };
const quiet = process.emitWarning; process.emitWarning = () => {};
const h = createHarness();
h.addUsers('anna', 'bruno', 'carla', 'dario', 'annalisa');
const call = (u, m, p, b) => h.call(u, m, p, b);

// search: only usernames, prefix, at least three characters, never myself, never a hash
{ const r = await call('anna', 'GET', '/api/mp/users?q=bru'); is(r.status === 200 && r.data.users.length === 1 && r.data.users[0].username === 'bruno' && r.data.users[0].relation === 'none', 'ricerca per prefisso: trova bruno');
  is(!/hash|salt|iterations|"id"/.test(r.text), 'la ricerca non espone id, hash o sale');
  const two = await call('anna', 'GET', '/api/mp/users?q=an'); is(two.data.users.length === 0 && /tre caratteri/.test(two.data.hint), 'meno di tre caratteri: nessun risultato');
  const self = await call('anna', 'GET', '/api/mp/users?q=ann'); is(self.data.users.every(u => u.username !== 'anna') && self.data.users.some(u => u.username === 'annalisa'), 'la ricerca non restituisce me stesso');
  const bad = await call('anna', 'GET', '/api/mp/users?q=%25%25%25'); is(bad.data.users.length === 0, 'caratteri jolly non validi: nessun risultato');
  const anon = await call(null, 'GET', '/api/mp/friends'); is(anon.status === 401, 'senza accesso: 401'); }

// requests
{ const self = await call('anna', 'POST', '/api/mp/friends/request', { username: 'anna' }); is(self.status === 422 && self.data.code === 'self', 'auto-richiesta rifiutata');
  const none = await call('anna', 'POST', '/api/mp/friends/request', { username: 'nessuno' }); is(none.status === 404, 'utente inesistente: 404');
  const a = await call('anna', 'POST', '/api/mp/friends/request', { username: 'bruno' }); is(a.status === 201 && a.data.state === 'pending', 'richiesta inviata');
  const again = await call('anna', 'POST', '/api/mp/friends/request', { username: 'bruno' }); is(again.status === 200 && again.data.state === 'pending', 'richiesta ripetuta: idempotente, nessun duplicato');
  is(h.db.sqlite.prepare("SELECT COUNT(*) n FROM mp_friend_requests").get().n === 1, 'una sola riga per la richiesta');
  const sent = await call('anna', 'GET', '/api/mp/friends'); is(sent.data.outgoing.length === 1 && sent.data.outgoing[0].username === 'bruno' && sent.data.friends.length === 0, 'anna vede la richiesta inviata');
  const got = await call('bruno', 'GET', '/api/mp/friends'); is(got.data.incoming.length === 1 && got.data.incoming[0].username === 'anna', 'bruno la vede tra quelle ricevute');
  const rel = await call('bruno', 'GET', '/api/mp/users?q=ann'); is(rel.data.users.find(u => u.username === 'anna')?.relation === 'received', 'la ricerca dice «richiesta ricevuta»');
  const wrong = await call('carla', 'POST', '/api/mp/friends/respond', { username: 'anna', accept: true }); is(wrong.status === 404, 'solo il destinatario può rispondere (carla non ha richieste)');
  const ok = await call('bruno', 'POST', '/api/mp/friends/respond', { username: 'anna', accept: true }); is(ok.data.state === 'friends', 'bruno accetta: amici');
  const ok2 = await call('bruno', 'POST', '/api/mp/friends/respond', { username: 'anna', accept: true }); is(ok2.data.state === 'friends', 'accettazione ripetuta: idempotente');
  is(h.db.sqlite.prepare('SELECT COUNT(*) n FROM mp_friends').get().n === 1, 'una sola riga di amicizia');
  const fa = await call('anna', 'GET', '/api/mp/friends'); const fb = await call('bruno', 'GET', '/api/mp/friends');
  is(fa.data.friends[0]?.username === 'bruno' && fb.data.friends[0]?.username === 'anna' && fa.data.incoming.length + fa.data.outgoing.length === 0, 'la lista amici è reciproca e le richieste si chiudono');
  is(Object.values(fa.data.presence).every(item => item.state === 'offline' && item.lastSeen === null), 'senza battito recente nessun amico risulta online (nessuna presenza inventata)');
  const already = await call('anna', 'POST', '/api/mp/friends/request', { username: 'bruno' }); is(already.data.state === 'friends', 'richiedere a un amico: già amici'); }

// crossed requests and refusal
{ await call('carla', 'POST', '/api/mp/friends/request', { username: 'dario' });
  const cross = await call('dario', 'POST', '/api/mp/friends/request', { username: 'carla' }); is(cross.data.state === 'friends', 'richieste incrociate: diventano subito un’amicizia');
  is(h.db.sqlite.prepare('SELECT COUNT(*) n FROM mp_friends').get().n === 2, 'nessuna amicizia doppia');
  await call('anna', 'POST', '/api/mp/friends/request', { username: 'carla' });
  const no = await call('carla', 'POST', '/api/mp/friends/respond', { username: 'anna', accept: false }); is(no.data.state === 'declined', 'rifiuto');
  const soon = await call('anna', 'POST', '/api/mp/friends/request', { username: 'carla' }); is(soon.status === 429 && soon.data.code === 'cooldown', 'dopo un rifiuto: attesa di 24 ore');
  h.advanceHours(25);
  const later = await call('anna', 'POST', '/api/mp/friends/request', { username: 'carla' }); is(later.status === 201 && later.data.state === 'pending', 'dopo 24 ore si può richiedere di nuovo');
  const cancel = await call('anna', 'POST', '/api/mp/friends/cancel', { username: 'carla' }); is(cancel.data.state === 'cancelled', 'la richiesta si può annullare');
  const ghost = await call('carla', 'POST', '/api/mp/friends/respond', { username: 'anna', accept: true }); is(ghost.data.state === 'cancelled', 'una richiesta annullata non si può accettare'); }

// challenges
const cfg = sampleConfig({ weeks: 6 });
{ const nf = await call('anna', 'POST', '/api/mp/challenges', { username: 'carla', config: cfg, player: samplePlayer('Partito Anna') }); is(nf.status === 403 && nf.data.code === 'not-friends', 'si sfida solo un amico');
  const c = await call('anna', 'POST', '/api/mp/challenges', { username: 'bruno', config: cfg, player: samplePlayer('Partito Anna') }); is(c.status === 201 && c.data.id && c.data.challengeId, 'sfida creata: lobby privata collegata');
  const row = h.db.sqlite.prepare('SELECT status, visibility FROM mp_matches WHERE id = ?').get(c.data.id); is(row.status === 'lobby' && row.visibility === 'private', 'la lobby è privata e in attesa');
  const dup = await call('anna', 'POST', '/api/mp/challenges', { username: 'bruno', config: cfg, player: samplePlayer('Partito Anna') }); is(dup.status === 409 && dup.data.code === 'pending', 'una sola sfida in attesa per coppia');
  const open = await call('carla', 'GET', '/api/mp/open'); is(!open.data.matches.some(m => m.id === c.data.id), 'la sfida diretta non compare tra le partite aperte');
  const inbox = await call('bruno', 'GET', '/api/mp/friends'); is(inbox.data.challenges.incoming.length === 1 && inbox.data.challenges.incoming[0].from === 'anna' && inbox.data.challenges.incoming[0].config.weeks === 6, 'bruno la vede nella posta in arrivo, con la durata');
  const out = await call('anna', 'GET', '/api/mp/friends'); is(out.data.challenges.outgoing.length === 1 && out.data.friends[0].challengePending === true, 'anna la vede come inviata');
  const stranger = await call('carla', 'POST', `/api/mp/challenges/${c.data.challengeId}/respond`, { accept: true, player: samplePlayer('X') }); is(stranger.status === 404, 'un estraneo non può rispondere');
  const self = await call('anna', 'POST', `/api/mp/challenges/${c.data.challengeId}/respond`, { accept: true, player: samplePlayer('X') }); is(self.status === 403, 'chi sfida non può accettare la propria sfida');
  const [r1, r2] = await Promise.all([1, 2].map(() => call('bruno', 'POST', `/api/mp/challenges/${c.data.challengeId}/respond`, { accept: true, player: samplePlayer('Partito Bruno') })));
  is(r1.status === 200 && r2.status === 200 && r1.data.id === c.data.id && r2.data.id === c.data.id, 'accettazione concorrente: lo stesso esito, nessun errore');
  is(h.db.sqlite.prepare("SELECT COUNT(*) n FROM mp_players WHERE match_id = ?").get(c.data.id).n === 2, 'due soli posti occupati');
  const ready = h.db.sqlite.prepare('SELECT status FROM mp_matches WHERE id = ?').get(c.data.id).status; is(ready === 'ready', 'accettando si entra direttamente nella lobby (pronti)');
  await call('anna', 'POST', `/api/mp/matches/${c.data.id}/confirm-start`, {}); await call('bruno', 'POST', `/api/mp/matches/${c.data.id}/confirm-start`, {});
  is(h.db.sqlite.prepare('SELECT status FROM mp_matches WHERE id = ?').get(c.data.id).status === 'running', 'entrambi confermano: la partita comincia (stesso motore, stessa tabella)');
  const after = await call('bruno', 'GET', '/api/mp/friends'); is(after.data.challenges.incoming.length === 0, 'la sfida accettata esce dalla posta');
  const redo = await call('bruno', 'POST', `/api/mp/challenges/${c.data.challengeId}/respond`, { accept: false }); is(redo.data.state === 'accepted', 'rispondere di nuovo non cambia nulla'); }
{ // decline, cancel, expiry
  const c = await call('anna', 'POST', '/api/mp/challenges', { username: 'bruno', config: cfg, player: samplePlayer('Partito Anna') });
  const no = await call('bruno', 'POST', `/api/mp/challenges/${c.data.challengeId}/respond`, { accept: false }); is(no.data.state === 'declined' && h.db.sqlite.prepare('SELECT status FROM mp_matches WHERE id = ?').get(c.data.id).status === 'abandoned', 'rifiuto: la lobby si chiude');
  const d = await call('anna', 'POST', '/api/mp/challenges', { username: 'bruno', config: cfg, player: samplePlayer('Partito Anna') });
  const cx = await call('anna', 'POST', `/api/mp/challenges/${d.data.challengeId}/cancel`, {}); is(cx.data.state === 'cancelled' && h.db.sqlite.prepare('SELECT status FROM mp_matches WHERE id = ?').get(d.data.id).status === 'abandoned', 'annullamento: la lobby si chiude');
  const byOther = await call('bruno', 'POST', `/api/mp/challenges/${d.data.challengeId}/cancel`, {}); is(byOther.status === 403, 'solo chi sfida può annullare');
  const e = await call('anna', 'POST', '/api/mp/challenges', { username: 'bruno', config: cfg, player: samplePlayer('Partito Anna') });
  h.advanceHours(49);
  const inbox = await call('bruno', 'GET', '/api/mp/friends'); is(inbox.data.challenges.incoming.length === 0, 'dopo 48 ore la sfida scade e sparisce dalla posta');
  is(h.db.sqlite.prepare('SELECT status FROM mp_challenges WHERE id = ?').get(e.data.challengeId).status === 'expired' && h.db.sqlite.prepare('SELECT status FROM mp_matches WHERE id = ?').get(e.data.id).status === 'abandoned', 'scaduta: sfida e lobby chiuse');
  const late = await call('bruno', 'POST', `/api/mp/challenges/${e.data.challengeId}/respond`, { accept: true, player: samplePlayer('Partito Bruno') }); is(late.data.state === 'expired', 'una sfida scaduta non si può accettare');
  // the owner abandoning the lobby closes the challenge as well
  const f = await call('anna', 'POST', '/api/mp/challenges', { username: 'bruno', config: cfg, player: samplePlayer('Partito Anna') });
  await call('anna', 'POST', `/api/mp/matches/${f.data.id}/abandon`, {});
  const inb = await call('bruno', 'GET', '/api/mp/friends'); is(inb.data.challenges.incoming.length === 0, 'se chi sfida abbandona la lobby, la sfida sparisce'); }
{ // profile and removal
  const p = await call('anna', 'GET', '/api/mp/users/bruno/profile'); is(p.status === 200 && p.data.profile.username === 'bruno' && p.data.profile.played >= 0 && !/hash|salt/.test(p.text), 'profilo dell’amico: solo statistiche di gioco');
  const np = await call('anna', 'GET', '/api/mp/users/dario/profile'); is(np.status === 404, 'il profilo di chi non è amico non si vede');
  const g = await call('anna', 'POST', '/api/mp/challenges', { username: 'bruno', config: cfg, player: samplePlayer('Partito Anna') });
  const rm = await call('anna', 'POST', '/api/mp/friends/remove', { username: 'bruno' }); is(rm.data.state === 'removed', 'amico rimosso');
  const fl = await call('bruno', 'GET', '/api/mp/friends'); is(fl.data.friends.length === 0 && fl.data.challenges.incoming.length === 0, 'rimosso da entrambe le parti, e con lui le sfide in attesa');
  void g;
  const again = await call('anna', 'POST', '/api/mp/friends/request', { username: 'bruno' }); is(again.status === 201 && again.data.state === 'pending', 'dopo la rimozione si può chiedere di nuovo l’amicizia'); }
{ // limits
  let limited = 0; for (let i = 0; i < 40; i++) { const r = await call('anna', 'GET', `/api/mp/users?q=ann`); if (r.status === 429) limited++; } is(limited > 0, 'la ricerca ha un limite al minuto');
  const k = await call('dario', 'POST', '/api/mp/friends/request', { username: 'anna' }, undefined); void k; }
process.emitWarning = quiet;
if (failures.length) { console.log(`Amici e sfide (server): ${failures.length} controlli falliti su ${count}.`); process.exit(1); }
console.log(`Amici e sfide dirette (server) verificati: ${count} controlli superati.`);
