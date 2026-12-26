// The social networks of a career (data/simulation/social-rules.js): what the player publishes, who answers, what the others say in the same days, the groups, the followers. It lives in game.social and moves only with a week or a command.
import { AREA_BY_ID, POLICY_AREAS } from '../data/simulation/policy-rules.js?v=20261226-3';
import { AREA_ASKS, BACKS, CASE, CATEGORIES, CATEGORY_AREAS, CLIPS, CONTEXT_COMMENTS, CREDIT, NET_WEIGHT, REPEAT_WEIGHT, WHY, CLIP_COMMENTS, CLIP_LINES, COMMENTS, DRAFT_ENDS, DRAFT_FACTS, GROUP_WORK, MY_DRAFTS, NETS, NPC_CLIPS, NPC_TEXTS, OPEN_GROUPS, PEOPLE, POST_KINDS, PRIVACY, REPLIES, SOCIAL, THREADS, TONES } from '../data/simulation/social-rules.js?v=20261226-3';

const clamp = (value, min, max) => Math.min(max, Math.max(min, value)), round1 = value => Math.round(value * 10) / 10, round2 = value => Math.round(value * 100) / 100;
const clone = value => typeof structuredClone === 'function' ? structuredClone(value) : JSON.parse(JSON.stringify(value));
const hash = text => { let n = 2166136261; for (const char of String(text)) n = Math.imul(n ^ char.charCodeAt(0), 16777619) >>> 0; n = Math.imul(n ^ (n >>> 15), 2246822507) >>> 0; return (n ^ (n >>> 13)) >>> 0; };
const chance = text => hash(text) / 4294967296, pick = (list, text) => list[hash(text) % list.length];
const areaLabel = id => { const label = AREA_BY_ID[id]?.label ?? 'il Paese'; return ['europa', 'mezzogiorno'].includes(id) ? label : label.toLowerCase(); }, fill = (text, value) => text.replace('{}', value);
const seed = s => s.career?.id ?? 'carriera';
const player = s => s.dataset?.politicians?.find(item => item.id === s.career?.playerId) ?? null;
const stat = (s, metric) => Number(s.dataset?.statistics?.find(item => item.subjectId === s.career?.playerId && item.metric === metric)?.value ?? 40);

export function socialOf(s) {
  const saved = s.game?.social; if (saved) return saved;
  const base = Math.round(80 + stat(s, 'notoriety') ** 1.7 * 3), name = player(s)?.displayName ?? 'Il tuo profilo', place = s.game?.place?.municipality?.name ?? s.game?.place?.municipality ?? player(s)?.municipality ?? 'città';
  return { version: 1, seq: 0, profile: { name: String(name).slice(0, SOCIAL.name), bio: '', avatar: 'ritratto', privacy: { commenti: 'tutti', numeri: 'tutti', partita: 'partita' } }, followers: { piazza: base, visione: Math.round(base * 0.7) }, posts: [], feed: [], groups: OPEN_GROUPS.map(([label, category, members], index) => ({ id: `gruppo-${index + 1}`, name: fill(label, typeof place === 'string' ? place : 'città'), category, members, trust: 50, joined: false, mine: false, threads: [], since: 1 })), trends: [], history: [], used: { week: 0, posts: 0, clips: 0, replies: 0, reacts: 0 }, week: 0 };
}
const usedOf = (social, week) => social.used.week === week ? social.used : { week, posts: 0, clips: 0, replies: 0, reacts: 0 };
export const leftOf = (social, week) => { const used = usedOf(social, week); return { posts: SOCIAL.posts - used.posts, clips: SOCIAL.clips - used.clips, replies: SOCIAL.replies - used.replies, reacts: SOCIAL.reacts - used.reacts }; };

// ---------- what people think of the player on one subject ----------
export const creditOf = (social, area) => Number(social?.topics?.[area] ?? CREDIT.start);
export const creditWord = value => value >= 66 ? 'alta' : value >= 56 ? 'buona' : value > 44 ? 'da costruire' : value > 34 ? 'debole' : 'molto bassa';
// ---------- what people talk about in these days ----------
export function trendsOf(s) {
  const week = s.game.week.index, heat = new Map(), add = (area, value, why) => { if (!AREA_BY_ID[area]) return; const now = heat.get(area) ?? { area, heat: 0, why: null }; now.heat += value; now.why ??= why; heat.set(area, now); };
  const events = (s.world?.events ?? []).filter(item => item.kind === 'evento' && week - item.week <= 3).slice(0, 4);
  const words = { rincari: 'energia', energ: 'energia', bollett: 'energia', sanit: 'sanita', ospedal: 'sanita', scuol: 'scuola', lavor: 'lavoro', impres: 'industria', allu: 'ambiente', clim: 'ambiente', migra: 'immigrazione', sicur: 'sicurezza', europ: 'europa', treni: 'trasporti', casa: 'casa', giusti: 'giustizia', tass: 'fisco' };
  for (const event of events) for (const [word, area] of Object.entries(words)) if (`${event.title} ${event.body ?? ''}`.toLowerCase().includes(word)) add(area, 40 - (week - event.week) * 9, event.title);
  for (const law of (s.parliament?.laws ?? []).slice(-6)) add(law.policy?.area ?? law.category, 18, law.title);
  const topic = s.campaign?.nationalContext?.salientTopic; if (topic) add(topic, 20, 'La campagna elettorale');
  // what the player has made people talk about: once for each subject (the loudest, not the sum), for two weeks; `mine` is known, so that a content never travels further on the noise it made itself
  const own = new Map(); for (const post of s.game?.social?.posts ?? []) if (post.agenda && week - post.week <= 2) own.set(post.area, Math.max(own.get(post.area) ?? 0, post.agenda));
  for (const [area, value] of own) { add(area, value, 'Ne stai parlando tu'); heat.get(area).mine = value; }
  for (let index = 0; heat.size < 5 && index < 12; index++) add(pick(POLICY_AREAS, `${seed(s)}|tendenza|${Math.floor(week / 3)}|${index}`).id, 10 + hash(`${index}|${week}`) % 9, null);
  return [...heat.values()].sort((a, b) => b.heat - a.heat).slice(0, 5).map(item => ({ ...item, heat: clamp(Math.round(item.heat), 5, 100) }));
}
// what the player has really done: the only material of a clip about a result
export function momentsOf(s) {
  const out = [], push = (id, text) => { if (text && !out.some(item => item.id === id)) out.push({ id, text: String(text).slice(0, 140) }); };
  for (const law of [...(s.parliament?.laws ?? []), ...(s.parliament?.lawArchive ?? [])].filter(item => ['approved', 'in-vigore'].includes(item.stage) && (!item.sponsor || item.sponsor.kind === 'giocatore'))) push(`legge-${law.id}`, `«${law.title}» è legge.`);
  for (const promise of s.game?.promises ?? []) if (promise.status === 'mantenuta') push(`promessa-${promise.id}`, `Promessa mantenuta: ${promise.title ?? promise.text ?? promise.label ?? ''}`);
  for (const item of [...(s.game?.log ?? [])].filter(entry => entry.tone === 'good').slice(0, 8)) push(`diario-${item.id}`, item.title);
  return out.slice(0, 8);
}

// ---------- how a post goes ----------
function backed(s, area) { return (s.game?.proposals ?? []).some(item => item.area === area && item.status === 'pubblicata') || (s.parliament?.laws ?? []).some(law => (law.policy?.area ?? law.category) === area && (!law.sponsor || law.sponsor.kind === 'giocatore')); }
export function forecast(s, { net = 'piazza', kind, tone = 'misurato', area }) {
  const social = socialOf(s), spec = net === 'visione' ? CLIPS[kind] : POST_KINDS[kind], voice = net === 'visione' ? { reach: 1, trust: 0, heat: 0 } : TONES[tone]; if (!spec || !voice) return null;
  const trend = trendsOf(s).find(item => item.area === area), solid = kind !== 'proposta' || backed(s, area), again = social.posts.filter(item => s.game.week.index - item.week <= 2 && item.area === area && item.kind === kind).length;
  const credit = area ? creditOf(social, area) : CREDIT.start, lean = (credit - CREDIT.start) / 50 * CREDIT.trust, noise = trend ? Math.max(0, trend.heat - (trend.mine ?? 0)) : 0;
  const trust = spec.trust + voice.trust + (solid ? (kind === 'proposta' ? 0.15 : 0) : -0.75) - again * 0.12 + lean, heat = clamp(0.2 + spec.heat + voice.heat + (stat(s, 'reputation') < 40 ? 0.1 : 0), 0.05, 0.9);
  const audience = social.followers[net] ?? 0, reach = spec.reach * voice.reach * (1 + noise / 110) * (1 - Math.min(0.45, again * 0.2)), views = Math.round(audience * reach * (net === 'visione' ? 2.1 : 1.2) + stat(s, 'notoriety') * 6);
  const notes = [];
  if (noise >= 12) notes.push({ good: true, text: 'Se ne parla in questi giorni: arriva più lontano.' });
  if (!solid) notes.push({ good: false, text: 'Nel programma non c’è ancora una proposta su questo tema: qualcuno te lo farà notare.' });
  if (kind === 'proposta' && solid) notes.push({ good: true, text: 'Hai già qualcosa di scritto su questo tema: sei credibile.' });
  if (heat > 0.6) notes.push({ good: false, text: 'Divide molto: aspettati critiche.' });
  if (again) notes.push({ good: false, text: 'Ne hai parlato da poco: stanca.' });
  if (credit >= 58) notes.push({ good: true, text: 'Su questo tema ti credono già.' }); else if (credit <= 42) notes.push({ good: false, text: 'Su questo tema si fidano poco di te: serve qualcosa di concreto.' });
  const used = usedOf(social, s.game.week.index), order = used.posts + used.clips; if (order) notes.push({ good: false, text: 'Hai già pubblicato questa settimana: questo contenuto varrà meno.' });
  const causes = [noise >= 12 && 'tema', !solid && 'scoperto', kind === 'proposta' && solid && 'scritto', again && 'ripete', credit >= 58 && 'credito', credit <= 42 && 'sfiducia'].filter(Boolean);
  // what it would leave at the end of the week if it goes as expected: the same sum the week does (and the same caps), with nobody's criticisms left without an answer
  const expected = marksOf(s, { net, trust, heat, area }, views * 0.8, order), gives = Object.fromEntries(Object.entries(expected).map(([key, value]) => [key, round2(clamp(value, -SOCIAL.caps[key], SOCIAL.caps[key]))]).filter(([, value]) => Math.abs(value) >= 0.02));
  return { views, trust: round2(trust), heat: round2(heat), notes, causes, credit: Math.round(credit), gives, risk: heat >= CASE.heat };
}
// What one content leaves in one closing, before the caps of the week. `seen` = who saw it since the last closing, `order` = how many others of the same week come before it.
function marksOf(s, post, seen, order = 0) {
  const weight = NET_WEIGHT[post.net], audience = socialOf(s).followers[post.net] ?? 0, loud = Math.min(1, seen / (2500 + audience)), less = REPEAT_WEIGHT[Math.min(order, REPEAT_WEIGHT.length - 1)], trust = clamp(post.trust, -1, 1);
  // approval moves only when who listens believes: attention alone is not consent, and a «like» never becomes a vote
  return { notoriety: loud * weight.notoriety * less, reputation: trust * loud * weight.reputation * (trust > 0 ? less : 1), influence: loud * Math.max(0, trust) * weight.influence * less, popularity: post.trust > 0.2 && stat(s, 'reputation') >= 45 ? loud * trust * weight.popularity * less : post.heat > 0.6 ? -loud * 0.15 : 0 };
}
const critics = post => (post.comments ?? []).filter(item => item.mood === 'male' && !item.hidden);
function commentsFor(s, post, count) {
  const privacy = socialOf(s).profile.privacy.commenti; if (privacy === 'nessuno') return [];
  const said = new Set();
  return Array.from({ length: Math.min(SOCIAL.comments, count) }, (_, index) => { const key = `${seed(s)}|${post.id}|c${index}`, roll = chance(key), hard = post.heat * (privacy === 'sostenitori' ? 0.5 : 1), mood = roll < hard ? 'male' : roll < hard + 0.32 ? 'chiede' : 'bene', context = mood === 'male' ? post.causes?.includes('scoperto') ? 'scoperto' : post.causes?.includes('ripete') ? 'ripete' : post.tone === 'polemico' ? 'polemico' : null : mood === 'bene' ? post.causes?.includes('scritto') ? 'scritto' : null : post.kind === 'domanda' ? 'domanda' : null, fit = context && chance(`${key}|contesto`) < 0.6, about = !fit && mood === 'chiede' && AREA_ASKS[post.area] && chance(`${key}|tema`) < 0.5; return { id: `${post.id}-c${index + 1}`, who: pick(PEOPLE, `${key}|chi`), mood, text: fit ? pick(CONTEXT_COMMENTS[context], `${key}|testo`) : about ? AREA_ASKS[post.area] : pick((post.net === 'visione' ? CLIP_COMMENTS : COMMENTS)[mood], `${key}|testo`), reply: null, hidden: false }; }).filter(item => !said.has(item.text) && said.add(item.text));
}
const start = s => { const game = clone(s.game); game.social = clone(socialOf(s)); game.social.used = usedOf(game.social, game.week.index); return game; };

// ---------- the text prepared for the player ----------
// `turn` = how many times it has been asked for: each one gives another opening, another fact and another closing. Same career, same request, same text: nothing is published and nothing is stored here.
const LAW_OF = (s, area) => (s.parliament?.laws ?? []).concat(s.parliament?.lawArchive ?? []).filter(item => (item.policy?.area ?? item.category) === area && item.sponsor?.kind === 'giocatore');
export function draftOf(s, { kind, tone = 'misurato', area, turn = 0 }) {
  const opens = MY_DRAFTS[kind]?.[tone]; if (!opens || !AREA_BY_ID[area]) throw new Error('Scegli il tema.');
  const step = Math.max(0, Math.floor(Number(turn) || 0)), from = hash(`${seed(s)}|bozza|${s.game.week.index}|${kind}|${tone}|${area}`), at = (list, shift = 0) => list[(from + step + shift) % list.length];
  const short = (text, max = 90) => { const clean = String(text ?? '').replace(/https?:\S*|www\.\S*|@\w+/gi, '').replace(/[«»]/g, '').replace(/\s+/g, ' ').trim(); return clean.length <= max ? clean : ''; };
  const facts = [], add = (type, value) => { const text = short(value); if (text) facts.push(fill(DRAFT_FACTS[type], text)); };
  const laws = LAW_OF(s, area), done = laws.find(item => ['approved', 'in-vigore'].includes(item.stage)), open = laws.find(item => ['proposal', 'commission', 'amendments', 'final-vote'].includes(item.stage));
  if (done) add('legge', done.title); if (open) add('testo', open.title);
  const plan = (s.game?.proposals ?? []).find(item => item.area === area && item.status === 'pubblicata'); if (plan) add('programma', plan.title ?? plan.label);
  const news = trendsOf(s).find(item => item.area === area && !item.mine); if (news?.why && (s.world?.events ?? []).some(item => item.title === news.why)) add('notizia', news.why);
  if (kind === 'racconto') { const place = s.game?.place?.municipality?.name ?? s.game?.place?.municipality; if (typeof place === 'string') add('luogo', place); }
  if (!facts.length || kind === 'dichiarazione') { const party = s.world?.parties?.find(item => item.isPlayer)?.label; if (party && !s.game?.party?.suspended) add('partito', party); }
  const ends = kind === 'proposta' ? DRAFT_ENDS.proposta[done || open || plan ? 'scritto' : 'vuoto'] : DRAFT_ENDS[kind];
  let parts = [fill(at(opens), areaLabel(area)), facts.length ? at(facts) : null, at(ends, 1 + Math.floor(step / opens.length))].filter(Boolean);
  if (parts.join(' ').length > SOCIAL.own) parts = [parts[0], parts.at(-1)];
  return { text: parts.join(' '), parts, turn: step };
}
export function publish(s, { staff = 0, net = 'piazza', kind, tone = 'misurato', area = null, moment = null, text = null } = {}) {
  const game = start(s), social = game.social, week = game.week.index, clip = net === 'visione';
  if (!['piazza', 'visione'].includes(net) || !(clip ? CLIPS[kind] : POST_KINDS[kind]) || (!clip && !TONES[tone])) throw new Error('Scegli che cosa pubblicare.');
  if (clip ? social.used.clips >= SOCIAL.clips : social.used.posts >= SOCIAL.posts) throw new Error(clip ? 'Una clip alla settimana basta: la prossima arriva più lontano.' : `Hai già pubblicato ${SOCIAL.posts} post questa settimana.`);
  const fact = clip && kind === 'risultato' ? momentsOf(s).find(item => item.id === moment) : null;
  if (clip && kind === 'risultato' && !fact) throw new Error('Scegli un risultato vero della tua carriera.');
  if (!fact && !AREA_BY_ID[area]) throw new Error('Scegli il tema.');
  if (clip && (game.week.ap ?? 0) < 1) throw new Error('Per girare una clip serve un giorno libero.');
  const own = !clip && typeof text === 'string' ? text.replace(/\s+/g, ' ').trim() : ''; if (own.length > SOCIAL.own) throw new Error(`Il testo può avere al massimo ${SOCIAL.own} caratteri.`); if (/https?:|www\.|@\w/i.test(own)) throw new Error('Nel testo non si possono mettere link o contatti.');
  const plan = forecast(s, { net, kind, tone, area }), subject = areaLabel(area), made = clip || own ? null : draftOf(s, { kind, tone, area, turn: staff }); social.seq += 1;
  const post = { id: `post-${social.seq}`, net, kind, tone: clip ? null : tone, area: fact ? null : area, week, date: s.clock?.currentDate ?? null, text: clip ? null : own || made.text, ...(made ? { parts: made.parts } : {}), own: Boolean(own), lines: clip ? CLIP_LINES[kind].map(line => fill(line, fact ? fact.text : subject)) : null, trust: plan.trust, heat: plan.heat, causes: fact ? [] : plan.causes, order: social.used.posts + social.used.clips, views: 0, target: Math.round(plan.views * (0.75 + chance(`${seed(s)}|${social.seq}|corsa`) * 0.6)), likes: 0, against: 0, shares: 0, pinned: false, hidden: false, comments: [], settled: 0 };
  grow(post, 0.45); post.comments = commentsFor(s, post, 2 + Math.round(post.views / 1400) + (kind === 'domanda' ? 2 : 0));
  social.posts = [post, ...social.posts].slice(0, SOCIAL.kept); social.used[clip ? 'clips' : 'posts'] += 1; if (clip) game.week = { ...game.week, ap: game.week.ap - 1 };
  return { game, post, stats: {}, toast: clip ? 'Clip pubblicata su Facepolis.' : 'Post pubblicato su Politigram.' };
}
function grow(post, share) { const more = Math.round((post.target - post.views) * share); post.views += Math.max(0, more); const active = post.views * (post.net === 'visione' ? 0.085 : 0.06); post.likes = Math.round(active * (1 - post.heat * 0.7)); post.against = Math.round(active * post.heat * 0.55); post.shares = Math.round(active * (0.12 + post.heat * 0.2)); }
const mine = (social, id) => { const post = social.posts.find(item => item.id === id); if (!post) throw new Error('Il contenuto non c’è più.'); return post; };
export function reply(s, commentId, style) {
  const game = start(s), social = game.social, post = mine(social, String(commentId).split('-c')[0]), comment = post.comments.find(item => item.id === commentId), spec = REPLIES[style];
  if (!comment || comment.hidden || !spec) throw new Error('Commento non trovato.'); if (comment.reply) throw new Error('Hai già risposto.'); if (social.used.replies >= SOCIAL.replies) throw new Error('Per questa settimana hai risposto abbastanza.');
  social.used.replies += 1; comment.style = style; comment.reply = pick(spec.texts[comment.mood] ?? spec.texts.chiede, `${seed(s)}|${comment.id}|risposta`); if (chance(`${seed(s)}|${comment.id}|ancora`) < 0.55) comment.back = pick(BACKS[style], `${seed(s)}|${comment.id}|${style}`);
  const good = style === 'spiega' ? comment.mood !== 'bene' : style === 'ringrazia' ? comment.mood === 'bene' : false; const answered = post.comments.filter(item => item.reply).length; post.trust = round2(post.trust + (good ? 0.07 / answered : style === 'ribatti' ? -0.05 : 0.01 / answered)); if (good && comment.mood === 'male') post.explained = (post.explained ?? 0) + 1; if (style === 'ribatti') { post.heat = round2(clamp(post.heat + 0.05, 0, 0.95)); post.target = Math.round(post.target * 1.06); }
  return { game, stats: {}, toast: 'Risposta pubblicata.' };
}
// The management of what one published: pin, hide a comment, take a post down (who already saw it remembers: a divisive post taken down costs a little)
export function manage(s, action, id) {
  const game = start(s), social = game.social; let stats = {}, toast = '';
  if (action === 'nascondi') { const post = mine(social, String(id).split('-c')[0]), comment = post.comments.find(item => item.id === id); if (!comment) throw new Error('Commento non trovato.'); comment.hidden = !comment.hidden; if (comment.hidden && comment.mood === 'male') post.trust = round2(post.trust - 0.04); toast = comment.hidden ? 'Commento nascosto.' : 'Commento di nuovo visibile.'; }
  else if (action === 'fissa') { const post = mine(social, id), on = !post.pinned; social.posts.forEach(item => { item.pinned = false; }); post.pinned = on; toast = on ? 'Fissato in alto sul profilo.' : 'Non è più fissato.'; }
  else if (action === 'elimina') { const post = mine(social, id); social.posts = social.posts.filter(item => item !== post); if (post.heat > 0.55 && post.views > 500) { stats = { reputation: -0.2 }; toast = 'Post eliminato. Qualcuno ne aveva già salvato una copia.'; } else toast = 'Contenuto eliminato.'; }
  else throw new Error('Azione non riconosciuta.');
  return { game, stats, toast };
}
export function react(s, postId, how) {
  const game = start(s), social = game.social, post = social.feed.find(item => item.id === postId); if (!post) throw new Error('Il contenuto non c’è più.'); if (post.mine) throw new Error('Hai già reagito.'); if (!['sostieni', 'critica', 'condividi'].includes(how)) throw new Error('Reazione non riconosciuta.'); if (social.used.reacts >= SOCIAL.reacts) throw new Error('Per questa settimana hai reagito abbastanza.');
  social.used.reacts += 1; post.mine = how; if (how === 'critica') post.against += 1; else post.likes += 1; if (how === 'condividi') post.shares += 1;
  const own = post.partyId && post.partyId === s.world?.playerPartyId, delta = how === 'critica' ? -1 : how === 'condividi' ? 1.2 : 0.6;
  return { game, stats: how === 'critica' && own ? { influence: -0.1 } : {}, relation: { partyId: own ? null : post.partyId, figureId: post.figureId ?? null, delta }, toast: how === 'critica' ? `Hai criticato ${post.author}.` : how === 'condividi' ? `Hai condiviso ${post.author}.` : `Hai messo un segno di sostegno a ${post.author}.` };
}
export function setProfile(s, values = {}) {
  const game = start(s), profile = game.social.profile, clean = (value, max) => String(value ?? '').replace(/[<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, max);
  if ('name' in values) { const name = clean(values.name, SOCIAL.name); if (name.length < 2) throw new Error('Scegli un nome pubblico di almeno due caratteri.'); profile.name = name; }
  if ('bio' in values) { const bio = clean(values.bio, SOCIAL.bio); if (/https?:|www\.|@\w/i.test(bio)) throw new Error('Nella descrizione non si possono mettere link o contatti.'); profile.bio = bio; }
  if ('avatar' in values) { if (!['ritratto', 'simbolo', 'iniziali'].includes(values.avatar)) throw new Error('Immagine non riconosciuta.'); profile.avatar = values.avatar; }
  for (const [key, value] of Object.entries(values.privacy ?? {})) { if (!PRIVACY[key]?.options.some(([id]) => id === value)) throw new Error('Impostazione non riconosciuta.'); profile.privacy = { ...profile.privacy, [key]: value }; }
  return { game, stats: {}, toast: 'Profilo aggiornato.' };
}

// ---------- the groups ----------
export function group(s, action, id, values = {}) {
  const game = start(s), social = game.social, week = game.week.index;
  if (action === 'crea') {
    const name = String(values.name ?? '').replace(/[<>]/g, '').replace(/\s+/g, ' ').trim(); if (name.length < 4 || name.length > 48) throw new Error('Il nome del gruppo va da 4 a 48 caratteri.'); if (!CATEGORIES[values.category]) throw new Error('Scegli una categoria.'); if (social.groups.filter(item => item.mine).length >= SOCIAL.mine) throw new Error(`Puoi guidare ${SOCIAL.mine} gruppi.`); if ((game.week.ap ?? 0) < 1) throw new Error('Per avviare un gruppo serve un giorno libero.');
    game.week = { ...game.week, ap: game.week.ap - 1 }; social.seq += 1; social.groups = [{ id: `gruppo-${100 + social.seq}`, name, category: values.category, members: Math.round(12 + stat(s, 'notoriety') * 0.8), trust: 60, joined: true, mine: true, threads: [], since: week }, ...social.groups]; return { game, stats: {}, toast: `Gruppo «${name}» avviato.` };
  }
  const item = social.groups.find(entry => entry.id === id); if (!item) throw new Error('Gruppo non trovato.');
  if (action === 'entra') { if (item.joined) throw new Error('Ne fai già parte.'); if (social.groups.filter(entry => entry.joined).length >= SOCIAL.groups) throw new Error(`Puoi seguire ${SOCIAL.groups} gruppi.`); item.joined = true; item.members += 1; return { game, stats: {}, toast: `Ora fai parte di «${item.name}».` }; }
  if (action === 'esci') { if (item.mine) { social.groups = social.groups.filter(entry => entry !== item); return { game, stats: item.members > 80 ? { reputation: -0.2 } : {}, toast: `Gruppo «${item.name}» chiuso.` }; } item.joined = false; item.members -= 1; return { game, stats: {}, toast: `Hai lasciato «${item.name}».` }; }
  const spec = GROUP_WORK[action]; if (!spec) throw new Error('Azione non riconosciuta.'); if (!item.joined) throw new Error('Prima entra nel gruppo.'); if (item.lastWork === week) throw new Error('Con questo gruppo hai già fatto qualcosa questa settimana.'); if ((game.week.ap ?? 0) < spec.ap) throw new Error('Serve un giorno libero.');
  game.week = { ...game.week, ap: game.week.ap - spec.ap }; item.lastWork = week; let stats = {}, volunteers = 0, text = '';
  const area = CATEGORY_AREAS[item.category], solid = backed(s, area);
  if (action === 'discussione') { item.threads = [{ week, title: `Parliamo di ${areaLabel(AREA_BY_ID[values.area] ? values.area : area)}`, replies: 4 + Math.round(item.members / 60), mine: true }, ...item.threads].slice(0, 6); item.trust = clamp(item.trust + 3, 0, 100); text = 'La discussione è partita.'; }
  if (action === 'incontro') { const more = Math.round(item.members * 0.04 + 6); item.members += more; item.trust = clamp(item.trust + 7 + (solid ? 3 : 0), 0, 100); stats = { popularity: 0.12, reputation: solid ? 0.2 : 0.1 }; text = `All’incontro sono arrivati in tanti: ${more} nuovi iscritti.`; }
  if (action === 'volontari') { if (!game.party) throw new Error('Serve un partito.'); const good = item.trust >= 45; volunteers = good ? Math.max(1, Math.round(item.members * item.trust / 9000)) : 0; item.trust = clamp(item.trust - (good ? 6 : 12), 0, 100); text = good ? `${volunteers} ${volunteers === 1 ? 'persona si offre' : 'persone si offrono'} come volontari.` : 'Il gruppo non si fida ancora: nessuno si offre.'; }
  return { game, stats, volunteers, toast: text };
}

// ---------- the others ----------
export function npcPosts(s, social = socialOf(s)) {
  const week = s.game.week.index, key = `${seed(s)}|${week}`, parties = (s.world?.parties ?? []).filter(item => item.active !== false && !item.isPlayer), poll = s.world?.polls?.at(-1), trends = trendsOf(s), out = [];
  const share = id => poll?.results?.find(row => row.partyId === id), top = [...parties].sort((a, b) => (share(b.id)?.share ?? 0) - (share(a.id)?.share ?? 0)).slice(0, 7), event = (s.world?.events ?? []).find(item => item.kind === 'evento' && week - item.week <= 1);
  const recent = [...(s.parliament?.laws ?? []), ...(s.parliament?.lawArchive ?? [])].filter(law => ['approved', 'rejected'].includes(law.stage)).at(-1), fresh = law => { const gap = Date.parse(s.clock?.currentDate) - Date.parse(law.closedAt ?? law.updatedAt); return gap >= 0 && gap <= 8 * 864e5; }, known = new Set(social.feed.map(item => `${item.author}|${item.text}`)), name = social.profile.name, myLast = social.posts.find(post => week - post.week <= 1 && post.net === 'piazza');
  const add = (author, situation, subject, extra = {}) => {
    // on Facepolis one films, on Politigram one writes: the same person never says the same sentence on both, nor twice in the days that are still on the page
    const net = extra.net ?? (chance(`${key}|${author.label}|rete`) < 0.28 && NPC_CLIPS[situation] ? 'visione' : 'piazza'), stock = net === 'visione' ? NPC_CLIPS[situation] : NPC_TEXTS[situation], from = hash(`${key}|${author.label}|${situation}`), written = stock.map((_, index) => { const item = stock[(from + index) % stock.length]; return Array.isArray(item) ? item.map(line => fill(line, subject)) : fill(item, subject); });
    const said = written.find(item => { const text = Array.isArray(item) ? item.join(' ') : item; return !known.has(`${author.label}|${text}`) && !out.some(other => other.text === text); }); if (!said) return;
    const lines = Array.isArray(said) ? said : null, text = lines ? lines.join(' ') : said, weight = 900 + (author.weight ?? 10) * 420, views = Math.round(weight * (0.5 + chance(`${key}|${author.label}|viste`))), heat = (situation === 'opposizione' || situation === 'verso' ? 0.42 : 0.24) + (chance(`${key}|${author.label}|umore`) - 0.5) * 0.24;
    out.push({ id: `altri-${week}-${out.length + 1}`, net, author: author.label, role: author.role ?? null, partyId: author.partyId, figureId: author.figureId ?? null, color: author.color ?? null, week, date: s.clock?.currentDate ?? null, situation, area: extra.area ?? null, text, ...(lines ? { lines } : {}), about: Boolean(extra.about), views, likes: Math.round(views * 0.05 * (1 - heat)), against: Math.round(views * 0.03 * heat), shares: Math.round(views * 0.008), mine: null });
  };
  for (const [index, party] of top.entries()) {
    if (index > 1 && chance(`${key}|${party.id}|parla`) > 0.62) continue;
    const author = { label: party.label, partyId: party.id, color: party.color, weight: share(party.id)?.share ?? 3 }, move = share(party.id)?.delta ?? 0, area = trends[hash(`${key}|${party.id}`) % trends.length]?.area ?? 'lavoro';
    if (recent && fresh(recent) && index < 3) add(author, recent.stage === 'approved' ? 'approvata' : 'bocciata', recent.title);
    else if (event && index < 4 && chance(`${key}|${party.id}|evento`) < 0.6) add(author, 'evento', event.title);
    else if (Math.abs(move) >= 0.8) add(author, move > 0 ? 'sale' : 'scende', '');
    else add(author, party.governing ? 'governo' : 'opposizione', areaLabel(area), { area });
  }
  // the politicians speak according to their place and their temper: who leads, who looks for room, who counts the votes; who has a grudge against the player talks about the player
  const figures = (s.people?.figures ?? []).filter(item => item.status === 'attivo'), chosen = [...figures].sort((a, b) => hash(`${key}|${a.id}`) - hash(`${key}|${b.id}`)).slice(0, 4);
  for (const figure of chosen) { const party = s.world?.parties?.find(item => item.id === figure.partyId), author = { label: figure.name, role: figure.role, partyId: figure.partyId, figureId: figure.id, color: party?.color, weight: figure.popularity / 6 }, area = trends[hash(`${key}|${figure.id}|t`) % trends.length]?.area ?? 'scuola';
    if (myLast && !party?.isPlayer && (figure.grievance >= 25 || figure.bond >= 62 || chance(`${key}|${figure.id}|verso`) < 0.25)) { const lines = NPC_TEXTS.verso, text = fill(figure.bond >= 62 ? lines[2] : lines[hash(figure.id) % 2], name); out.push({ id: `altri-${week}-${out.length + 1}`, net: 'piazza', author: figure.name, role: figure.role, partyId: figure.partyId, figureId: figure.id, color: party?.color ?? null, week, date: s.clock?.currentDate ?? null, situation: 'verso', area: myLast.area, text, about: true, views: Math.round(600 + figure.popularity * 40), likes: Math.round(figure.popularity * 1.4), against: Math.round(figure.popularity * 0.5), shares: Math.round(figure.popularity * 0.2), mine: null }); }
    else add(author, ['leader', 'aspirante', 'capogruppo'].includes(figure.role) ? figure.role : 'leader', areaLabel(area), { area }); }
  return out;
}

// ---------- a week ----------
export function socialWeek(s) {
  const game = start(s), social = game.social, week = game.week.index; if (social.week >= week) return { game: s.game, stats: {}, line: null };
  const raw = { notoriety: 0, reputation: 0, popularity: 0, influence: 0 }, parts = []; let views = 0; const gained = { piazza: 0, visione: 0 }, watched = { piazza: 0, visione: 0 }, topics = { ...(social.topics ?? {}) }, moved = new Map();
  for (const post of social.posts) {
    if (post.settled >= 3) continue;
    const before = post.views; grow(post, [0.7, 0.8, 1][post.settled]); post.settled += 1; const first = post.settled === 1, seen = post.views - before + (first ? before : 0), loud = Math.min(1, seen / (2500 + (social.followers[post.net] ?? 0))), marks = marksOf(s, post, seen, post.order ?? 0), why = new Set(first ? post.causes ?? [] : post.left?.why ?? []); views += seen; watched[post.net] += seen;
    if (first) {
      if (post.trust > 0.2) why.add('creduto'); else if (post.trust < 0) why.add('dubbi'); if (loud > 0.5) why.add('visto'); else if (loud < 0.12) why.add('poco'); if (post.order) why.add('secondo'); if (post.explained) why.add('spiegato');
      const open = critics(post).filter(item => !item.reply || item.style === 'ribatti').length; if (post.heat >= CASE.heat && critics(post).length >= CASE.critics) { if (open >= CASE.critics) { why.add('caso'); marks.reputation -= CASE.cost * Math.max(0.4, loud); marks.popularity -= 0.06; post.case = true; } else why.add('fermato'); }
      if (post.area && AREA_BY_ID[post.area]) { post.agenda = Math.round(NET_WEIGHT[post.net].agenda * loud); if (post.agenda >= 5) why.add('dibattito'); const step = clamp(post.trust, -1, 1) * Math.min(1, loud * 2) * NET_WEIGHT[post.net].credit - (post.case ? 1.5 : 0), now = moved.get(post.area) ?? 0; moved.set(post.area, Math.abs(step) > Math.abs(now) ? step : now); }
    }
    for (const key of Object.keys(raw)) raw[key] += marks[key]; parts.push([post, marks, [...why]]);
    gained[post.net] += Math.round(seen * (post.net === 'visione' ? 0.014 : 0.011) * (1 + post.trust * 0.5));
  }
  for (const area of Object.keys(topics)) if (!moved.has(area)) { topics[area] = round1(topics[area] + (CREDIT.start - topics[area]) * CREDIT.fade); if (Math.abs(topics[area] - CREDIT.start) < 1) delete topics[area]; }
  for (const [area, step] of moved) topics[area] = round1(clamp((topics[area] ?? CREDIT.start) + clamp(step, -CREDIT.weekly, CREDIT.weekly), 0, 100)); social.topics = topics;
  const quiet = !social.posts.some(post => week - post.week <= 2); for (const net of ['piazza', 'visione']) { const now = social.followers[net]; social.followers[net] = Math.max(20, Math.round(now + gained[net] - now * (quiet ? 0.012 : 0.003))); }
  for (const item of social.groups) { const active = week - (item.lastWork ?? -9) <= 2; item.members = Math.max(5, Math.round(item.members * (active ? 1.02 : item.joined ? 1.003 : 1))); item.trust = round1(clamp(item.trust + (50 - item.trust) * 0.03, 0, 100)); if (chance(`${seed(s)}|${week}|${item.id}|filo`) < 0.35) item.threads = [{ week, title: pick(THREADS, `${week}|${item.id}`), replies: 2 + hash(`${item.id}|${week}`) % 24, mine: false }, ...item.threads].slice(0, 6); }
  social.trends = trendsOf(s); social.feed = [...npcPosts(s, social), ...social.feed].slice(0, SOCIAL.feed); social.week = week;
  const stats = {}; for (const [key, cap] of Object.entries(SOCIAL.caps)) { const value = round2(clamp(raw[key], -cap, cap)); if (Math.abs(value) >= 0.02) stats[key] = value; }
  // what each content left is its share of what the week has really moved: the parts add up to the whole, nothing is counted twice
  for (const [post, marks, why] of parts) { const left = { ...(post.left?.stats ?? {}) }; for (const key of Object.keys(stats)) { const value = round2((left[key] ?? 0) + marks[key] * (raw[key] ? stats[key] / raw[key] : 0)); if (Math.abs(value) >= 0.01) left[key] = value; } post.left = { stats: left, why: why.filter(id => WHY[id]).slice(0, 5) }; }
  social.history = [...social.history, { week, piazza: social.followers.piazza, visione: social.followers.visione, views, watched, stats }].slice(-26);
  return { game, stats, line: views > 0 && Object.keys(stats).length ? 'Social: la settimana ha lasciato un segno, lo trovi nelle statistiche del profilo.' : null };
}
export function socialView(s) {
  const social = socialOf(s), week = s.game?.week?.index ?? 0, trends = social.trends.length ? social.trends : trendsOf(s), feed = social.feed.length ? social.feed : npcPosts(s, social);
  const credits = Object.entries(social.topics ?? {}).map(([area, value]) => ({ area, value: Math.round(value), word: creditWord(value) })).sort((a, b) => Math.abs(b.value - 50) - Math.abs(a.value - 50)).slice(0, 6);
  return { ...social, credits, trends, feed, fresh: !social.feed.length, now: week, left: leftOf(social, week), moments: momentsOf(s), ap: s.game?.week?.ap ?? 0 };
}
// What the other players of a match may see: only what is published, only as far as the profile allows; never the statistics of who keeps them private, never the comments hidden.
export function publicSocial(s, { mate = false } = {}) {
  const social = s.game?.social; if (!social) return null; const reach = social.profile.privacy.partita; if (reach === 'nessuno' || (reach === 'squadra' && !mate)) return null; const open = social.profile.privacy.numeri === 'tutti';
  return { name: social.profile.name, reach, followers: open ? social.followers.piazza + social.followers.visione : null, posts: social.posts.filter(post => !post.hidden && !post.own).slice(0, 5).map(post => ({ id: post.id, net: post.net, week: post.week, text: post.text ?? post.lines.join(' '), views: open ? post.views : null })) };
}
