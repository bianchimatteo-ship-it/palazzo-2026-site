// THE REWARD CENTER («Deposito premi»): one deposit for the whole account, on the ledger that already held the purchased funds (credit_ledger, worker-rewards.js). Rules shared by the Worker and the game; no imports.
// A prize is a VOUCHER: where it comes from (source, source_id, season, cycle), what it can become (one or more options), its state. An economic voucher goes ONCE to ONE career, chosen and confirmed by the player;
// what is not a resource of a career (badges, titles, frames, looks, rights) belongs to the account and is never a voucher.
//   pending → assigned (the Worker fixed the career, once) → delivered (the career holds it and was saved). refunded / expired close a voucher that was never assigned.
export const VOUCHER_STATES = Object.freeze(['pending', 'assigned', 'delivered', 'refunded', 'expired']);
export const RESOURCE = Object.freeze({
  funds: Object.freeze({ label: 'Fondi personali', unit: 'euro', max: 1_000_000 }),
  treasury: Object.freeze({ label: 'Tesoreria del partito', unit: 'euro', max: 100_000 }),
  capital: Object.freeze({ label: 'Capitale politico', unit: 'punti', max: 100 }),
  prep: Object.freeze({ label: 'Preparazione elettorale', unit: 'punti', max: 100 })
});
export const CAP = 100;
export const SOURCES = Object.freeze({
  iap: 'Acquisto nel Negozio', giornaliera: 'Premio del giorno', raddoppio: 'Raddoppio con video', tempo: 'Tempo di gioco', video: 'Video premiato', community: 'Community', traguardo: 'Traguardo', pass: 'Politicando Pass', bonus: 'Ricompensa bonus del Pass', cassa: 'Cassa aperta', ruota: 'Ruota di Politicando', bundle: 'Pacchetto Compra tutto', classifica: 'Classifica di stagione', club: 'Obiettivo del club'
});

// ---------- the weekly rotation of the free prize (Europe/Rome, Monday first) ----------
// One prize a day for each account after five real minutes of play. The values are the ones the game already gave (500 €, +4, +4): the rotation changes the KIND of the prize, not its size. Every day is visible in advance.
export const ROTATION = Object.freeze([
  { day: 0, name: 'lunedì', title: 'Fondi personali', options: [{ type: 'funds', amount: 500 }] },
  { day: 1, name: 'martedì', title: 'Capitale politico', options: [{ type: 'capital', amount: 4 }] },
  { day: 2, name: 'mercoledì', title: 'Preparazione elettorale', options: [{ type: 'prep', amount: 4 }] },
  { day: 3, name: 'giovedì', title: 'Tesoreria del partito', alternative: true, options: [{ type: 'treasury', amount: 500 }, { type: 'funds', amount: 500 }] },
  { day: 4, name: 'venerdì', title: 'Fondi personali', options: [{ type: 'funds', amount: 500 }] },
  { day: 5, name: 'sabato', title: 'Risorsa del tuo ruolo', byRole: true, options: [{ type: 'prep', amount: 4, role: 'locale' }, { type: 'capital', amount: 4, role: 'nazionale' }, { type: 'treasury', amount: 500, role: 'partito' }, { type: 'funds', amount: 500, role: 'altro' }] },
  { day: 6, name: 'domenica', title: 'Scegli tu', choose: true, options: [{ type: 'funds', amount: 500 }, { type: 'capital', amount: 4 }] }
]);
// the weekday (0 = Monday) of a day written YYYY-MM-DD
export const weekdayOf = day => (new Date(`${day}T12:00:00Z`).getUTCDay() + 6) % 7;
export const rotationOf = day => ROTATION[weekdayOf(day)];
export const payloadOfDay = day => { const spec = rotationOf(day); return { options: spec.options.map(item => ({ ...item })), ...(spec.choose ? { choose: true } : {}), ...(spec.byRole ? { byRole: true } : {}), ...(spec.alternative ? { alternative: true } : {}) }; };

// ---------- the prizes of the ordinary videos (the numbers of funds-ad-rules.js) ----------
export const VIDEO_VOUCHERS = Object.freeze({ fondi: { type: 'funds', amount: 1000 }, tesoreria: { type: 'treasury', amount: 1200 }, preparazione: { type: 'prep', amount: 4 } });
export const BLOCK_VOUCHERS = Object.freeze({ capitale: { type: 'capital', amount: 4 }, preparazione: { type: 'prep', amount: 4 } });
export const COMMUNITY_VOUCHERS = Object.freeze({ instagram: [{ type: 'funds', amount: 1500 }, { type: 'capital', amount: 5 }], tiktok: [{ type: 'funds', amount: 1500 }, { type: 'capital', amount: 5 }] });

// ---------- what a career can take ----------
const num = value => (Number.isFinite(Number(value)) ? Number(value) : 0);
const LOCAL = /sindaco|assessore|consigliere|presidente (di|della|del) (regione|provincia|municipio|circoscrizione)/i, NATIONAL = /deputat|senator|ministr|presidente del consiglio|parlamento europeo|presidente della repubblica|eurodeputat/i;
// The few facts of a save that decide it, read by the Worker from the career kept online (never from what a client declares) and by the page from the career that is open.
export function careerFactsOf(state) {
  const game = state?.game, career = state?.career;
  if (!career?.id || !game) return null;
  const me = (state.dataset?.politicians ?? []).find(item => item.id === career.playerId);
  const open = (state.dataset?.offices ?? []).filter(item => item.politicianId === career.playerId && !item.endDate && item.level !== 'partito');
  const title = open.map(item => String(item.title ?? '').replace(/\s*\(scenario[^)]*\)/i, '')).sort((a, b) => NATIONAL.test(b) - NATIONAL.test(a))[0] ?? null;
  const party = game.party ?? null;
  const leader = Boolean(party?.org) && (party.affiliation === 'founder' || num(party.rank) >= 4);
  const role = title && NATIONAL.test(title) ? 'nazionale' : leader ? 'partito' : title && LOCAL.test(title) ? 'locale' : 'altro';
  return {
    careerId: String(career.id), name: String(me?.displayName ?? me?.name ?? career.name ?? 'Carriera').slice(0, 80), ended: game.status === 'ended' || career.status === 'ended', role, office: title, week: num(game.week?.index),
    place: String(game.place?.municipality ?? game.place?.region ?? '').slice(0, 60) || null, org: Boolean(party?.org), capital: Math.round(num(game.resources?.politicalCapital)), prep: Math.round(num(game.prep))
  };
}
// What one option gives to a career: { ok, gain, reason }. A resource with a limit gives what fits (and the preview says so); at the limit nothing is taken and the voucher stays in the deposit.
export function optionFor(option, facts) {
  if (!facts) return { ok: false, gain: 0, reason: 'senza-carriera' };
  if (facts.ended) return { ok: false, gain: 0, reason: 'carriera-conclusa' };
  if (option.role && option.role !== facts.role) return { ok: false, gain: 0, reason: 'altro-ruolo' };
  if (option.type === 'treasury' && !facts.org) return { ok: false, gain: 0, reason: 'senza-partito' };
  if (option.type === 'capital' || option.type === 'prep') {
    const room = CAP - num(facts[option.type]);
    return room <= 0 ? { ok: false, gain: 0, reason: 'al-massimo' } : { ok: true, gain: Math.min(room, option.amount), partial: room < option.amount };
  }
  return { ok: true, gain: option.amount };
}
// The options of a voucher for a career, in order; `best` is the first that can be taken (the only one, or the one of the role).
export function voucherFor(payload, facts) {
  const options = (payload?.options ?? []).map((option, index) => ({ index, ...option, ...optionFor(option, facts) }));
  const best = options.find(item => item.ok) ?? null;
  return { options, best, ok: Boolean(best), reason: best ? null : options.find(item => item.reason !== 'altro-ruolo')?.reason ?? 'non-applicabile' };
}
export const REASONS = Object.freeze({
  'senza-carriera': 'Serve una carriera salvata online', 'carriera-conclusa': 'La carriera è conclusa', 'senza-partito': 'La carriera non ha un partito con una tesoreria', 'al-massimo': 'La risorsa è già al massimo (100)',
  'altro-ruolo': 'Questa risorsa è di un altro ruolo', 'non-applicabile': 'Il premio non è adatto a questa carriera'
});
