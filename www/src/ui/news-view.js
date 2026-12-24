// The newsroom as the player reads it: full articles (with the facts behind them), the stories that last (timeline, reactions, heat) and the
// outlets with their identity. Everything shown here was written by the engine from a fact of the game; nothing is attributed to real people.
import { ARTICLE_CATEGORIES, LP24, NEWSROOM_OUTLETS, RADIO_PROGRAMMES, STORY_KINDS } from '../data/simulation/news-rules.js?v=20261224-11';
import { formatDate } from '../core/time.js?v=20261224-11';
import { coverIllustration, illustration, lp24Logo, pickByHash } from './illustrations.js?v=20261224-11';
import { SEGMENTS } from '../data/simulation/society-rules.js?v=20261224-11';
import { articlePage, normalizeMedia, readingState, whyRelevant } from '../core/news-engine.js?v=20261224-11';
import { esc, meter } from './charts.js?v=20261224-11';
import { glyph } from './visuals.js?v=20261224-11';
import { bulletinScript, voiceAvailable, voiceError, voiceLine, voiceStatus, voiceTarget } from './radio-voice.js?v=20261224-11';
// What went wrong with the reading aloud (blocked, no usable voice, silent): said on the page, where the text stays readable.
const voiceProblem = () => voiceStatus() === 'error' && voiceError() ? `<p class="voice-note" role="alert" data-voice-error="${esc(voiceError().code)}">${esc(voiceError().message)}</p>` : '';

const TONE = { good: 'tone-good', bad: 'tone-bad', neutral: 'tone-neutral' };
export const leaningLabel = value => value <= -1.5 ? 'sinistra' : value <= -0.5 ? 'centro-sinistra' : value < 0.5 ? 'equidistante' : value < 1.5 ? 'centro-destra' : 'destra';
const EDGE_LABEL = { critical: 'tono critico verso il Governo', friendly: 'tono vicino al Governo', neutral: 'tono neutro' };
const STANCE_LABEL = { attacca: 'attacca', riserve: 'ha riserve', favorevole: 'a favore', contrario: 'contrario', rivendica: 'rivendica' };
const segmentLabel = id => SEGMENTS.find(item => item.id === id)?.label ?? id;

export const newsMedia = state => state.society?.media ? normalizeMedia(state.society.media) : null;

// The scene and the tone of an article: by category, and the crisis scene for the heaviest bad news.
const CATEGORY_SCENE = { politica: 'piazza', governo: 'palazzo', parlamento: 'emiciclo', economia: 'tesoro', territorio: 'borgo', opere: 'borgo', partito: 'piazza', sondaggi: 'podio', inchieste: 'crisi', elezioni: 'urna' };
const CATEGORY_TONE = { politica: '#6aa9c4', governo: '#c4a66a', parlamento: '#8f95d8', economia: '#d6a54c', territorio: '#6fa982', opere: '#6fa982', partito: '#b98cc4', sondaggi: '#5fa5c2', inchieste: '#c4574a', elezioni: '#7fbf99' };
export const newsScene = article => article.tone === 'bad' && (article.importance ?? 0) >= 5 && ['governo', 'economia', 'politica'].includes(article.category) ? 'crisi' : CATEGORY_SCENE[article.category] ?? 'giornale';
// What each kind of article can show: a small pool of scenes per kind of fact (and per heading of the Government), chosen by the id of the article so the same article keeps its cover and two different news
// of the same kind often have different ones. Without a kind the base scene of the category is used.
const KIND_SCENES = { legge: ['emiciclo', 'decreto', 'fiducia'], respinta: ['emiciclo', 'fiducia', 'dimissioni'], governo: ['palazzo', 'tavolo', 'fiducia'], dossier: ['tavolo', 'palazzo', 'decreto'], sondaggio: ['sondaggio', 'podio', 'cittadini'], opera: ['cantiere', 'ponte', 'borgo'], conti: ['mercati', 'tesoro', 'fabbrica'], elezione: ['urna', 'podio', 'comizio'], attivita: ['comizio', 'piazza', 'radio', 'giornale'], mondo: null };
const CATEGORY_POOLS = { politica: ['piazza', 'comizio', 'tavolo'], governo: ['palazzo', 'tavolo', 'fiducia'], parlamento: ['emiciclo', 'fiducia', 'decreto'], economia: ['tesoro', 'mercati', 'fabbrica'], territorio: ['borgo', 'cittadini', 'ponte'], opere: ['cantiere', 'ponte', 'borgo'], partito: ['piazza', 'comizio', 'tavolo'], sondaggi: ['sondaggio', 'podio'], inchieste: ['inchiesta', 'crisi', 'dimissioni'], elezioni: ['urna', 'podio', 'comizio'] };
export const newsCoverScene = article => {
  const base = newsScene(article);
  if (base === 'crisi') return pickByHash(['crisi', 'dimissioni', 'crisi'], article.id ?? article.key ?? article.headline);
  const pool = KIND_SCENES[article.kind] ?? CATEGORY_POOLS[article.category];
  return pool ? pickByHash(pool, article.id ?? article.key ?? article.headline) : base;
};
const categoryOf = id => ARTICLE_CATEGORIES.find(item => item.id === id);
const shortDate = date => { try { return formatDate(date, { day: 'numeric', month: 'short', year: 'numeric' }); } catch { return String(date ?? ''); } };
// The preview of an article: its deck, else the start of the first paragraph, clipped at the end of a sentence (or of a clause) and never in the middle of a phrase: a cut at a fixed number of characters left
// half-clauses («… il margine nella Camera più stretta è di +») that no sentence of the phrase-book can translate, so the English page showed Italian. A clipped text ends with an ellipsis.
export function clipAtBoundary(text, limit = 220) {
  const value = String(text ?? '').trim();
  if (value.length <= limit) return value;
  const head = value.slice(0, limit);
  const sentence = Math.max(head.lastIndexOf('. '), head.lastIndexOf('! '), head.lastIndexOf('? '));
  if (sentence >= limit * 0.35) return head.slice(0, sentence + 1);
  const clause = Math.max(head.lastIndexOf('; '), head.lastIndexOf(': '), head.lastIndexOf(' · '));
  if (clause >= limit * 0.35) return `${head.slice(0, clause).replace(/[\s,;:·]+$/, '')}…`;
  const space = head.lastIndexOf(' ');
  return `${head.slice(0, space > 0 ? space : limit).replace(/[\s,;:·]+$/, '')}…`;
}
const summaryOf = article => clipAtBoundary(article.deck || article.body?.[0] || '', 220);

const STATE_LABEL = { nuova: 'Nuova', 'da-leggere': 'Da leggere', letta: 'Letta', archivio: 'In archivio' };
// What the card does not say yet: the paragraphs that only repeat its summary are left out of the full story.
const beyondSummary = article => { const summary = summaryOf(article).replace(/…$/, ''); return (article.body ?? []).filter((paragraph, index) => !(index === 0 && (paragraph.startsWith(summary) && paragraph.length - summary.length < 40 || summary.startsWith(paragraph)))); };
const newsNav = target => target ? `<button type="button" class="secondary-button news-go" data-nav="${esc(target.page)}">${esc(target.label)} <span aria-hidden="true">→</span></button>` : '';

// A card of the paper: the scene of its category, whether it is new, category, date, outlet, headline, summary, why it concerns this career, and the whole story: what is not in the summary, the facts, the
// steps before it and the page of the game it leads to. BREAKING NEWS only for the articles that carry the flag. `ctx` ({ week, name, partyNames, region, seat, inGovernment }) comes from the career.
export function articleHtml(article, media, { lead = false, ctx = null } = {}) {
  const story = article.storyId ? media.stories.find(item => item.id === article.storyId) : null;
  const facts = (article.facts ?? []).length ? `<ul class="article-facts">${article.facts.map(item => `<li><small>${esc(item.label)}</small><b>${esc(item.value)}</b></li>`).join('')}</ul>` : '';
  const before = story ? story.timeline.filter(item => item.articleId !== article.id && item.week <= article.week).slice(-3) : [];
  const link = story ? `<div class="article-story"><p>${glyph('route', 13)} Fa parte di una vicenda: <b>${esc(story.title)}</b> · ${story.status === 'aperta' ? 'ancora aperta' : 'chiusa'} · ${story.timeline.length} ${story.timeline.length === 1 ? 'sviluppo' : 'sviluppi'}</p>${before.length ? `<ol class="story-timeline">${before.map(item => `<li class="${TONE[item.tone] ?? TONE.neutral}"><time>S${item.week}</time><span>${esc(item.text)}</span></li>`).join('')}</ol>` : ''}</div>` : '';
  const category = categoryOf(article.category), state = ctx ? readingState(article, ctx.week) : null, why = ctx ? whyRelevant(article, ctx) : [];
  // The article can be read aloud by the device's own voice (only where it has one): the text stays on the page either way.
  const reading = voiceTarget() === `article:${article.id}`;
  const listen = voiceAvailable() ? `<button type="button" class="secondary-button ${reading ? 'is-on-air' : ''}" data-article-speak="${esc(article.id)}" data-voice-target="article:${esc(article.id)}" data-voice-idle="Ascolta l’articolo" data-voice-active="Ferma la lettura" aria-pressed="${reading}">${glyph('mic', 14)} <span data-voice-label>${reading ? 'Ferma la lettura' : 'Ascolta l’articolo'}</span></button>` : '';
  const more = beyondSummary(article);
  return `<article class="news-card ${lead ? 'is-lead' : ''} ${article.breaking ? 'is-breaking' : ''} ${TONE[article.tone] ?? TONE.neutral}${state ? ` is-${state}` : ''}" style="--cat:${esc(CATEGORY_TONE[article.category] ?? '#6aa9c4')}" data-article="${esc(article.id)}">
    <figure class="news-art" aria-hidden="true">${coverIllustration(newsCoverScene(article), { seed: article.id ?? article.key ?? article.headline, tone: article.tone })}</figure>
    <div class="news-card-body">
      <p class="news-card-meta">${article.breaking ? '<span class="breaking-badge">BREAKING NEWS</span>' : ''}${state && state !== 'da-leggere' ? `<span class="news-state is-${state}" data-news-state>${STATE_LABEL[state]}</span>` : ''}<span class="news-cat">${glyph(category?.icon ?? 'news', 13)} ${esc(category?.label ?? article.category)}</span><time datetime="${esc(article.date ?? '')}">${esc(shortDate(article.date))}</time><span class="news-outlet">${esc(article.outlet)}</span>${(article.importance ?? 0) >= 4 ? '<span class="news-weight">Rilevanza alta</span>' : ''}</p>
      ${article.kicker ? `<p class="news-kicker">${esc(article.kicker)}</p>` : ''}<h3 class="news-headline">${esc(article.headline)}</h3>
      <p class="news-summary">${esc(summaryOf(article))}</p>${why.length ? `<p class="news-why">${why.map(item => `<span class="news-reason is-${item.id}">${item.label}</span>`).join('')}</p>` : ''}${article.tags?.length ? `<p class="news-tags">${article.tags.map(tag => esc(tag)).join(' ')}</p>` : ''}
      <details class="news-article ${TONE[article.tone] ?? TONE.neutral}"><summary>Leggi la storia completa</summary>
        <div class="article-body">${more.map(paragraph => `<p>${esc(paragraph)}</p>`).join('')}${facts}${link}<div class="article-actions">${newsNav(articlePage(article))}${listen}</div>${listen ? voiceProblem() : ''}<p class="article-edge"><small>${esc(EDGE_LABEL[article.edge] ?? '')} · articolo simulato dai fatti della partita</small></p></div></details>
    </div></article>`;
}
// The same article in one line, for the lists beside the opening: it opens the whole story in the archive.
function briefHtml(article, ctx) {
  const state = readingState(article, ctx.week), why = whyRelevant(article, ctx);
  return `<li class="news-brief ${TONE[article.tone] ?? TONE.neutral} is-${state}"><button type="button" data-news-goto="${esc(article.id)}"><span class="news-card-meta">${state === 'nuova' ? '<span class="news-state is-nuova">Nuova</span>' : ''}<span class="news-cat">${esc(categoryOf(article.category)?.label ?? article.category)}</span><time datetime="${esc(article.date ?? '')}">${esc(shortDate(article.date))}</time><span class="news-outlet">${esc(article.outlet)}</span></span><b>${esc(article.headline)}</b>${why.length ? `<span class="news-why">${why.map(item => `<span class="news-reason is-${item.id}">${item.label}</span>`).join('')}</span>` : ''}</button></li>`;
}

// The masthead of LA POLITICA 24 (newspaper and radio).
export function mastheadHtml(kind = 'paper') {
  const part = kind === 'radio' ? LP24.radio : LP24.paper;
  return `<header class="lp24-masthead" style="--lp24-plate:#0f2f3a;--lp24-ink:#f4efe2;--lp24-gold:#e0b04a">${lp24Logo(kind)}<div><span class="section-kicker">${esc(LP24.name)} · SIMULATA</span><h2>${esc(part.name)}</h2><p>${esc(part.note)}</p></div></header>`;
}
// The front page: the heaviest article of the recent weeks opens it, next to it what concerns this career, then the other news, the stories that are still open and, apart, the last real data of the save.
export function paperHtml(state, ctx = null) {
  const media = newsMedia(state);
  if (!media) return '';
  const week = state.game?.week.index ?? 0, view = ctx ?? { week };
  const recent = media.articles.filter(item => item.week >= week - 3);
  const ranked = [...(recent.length ? recent : media.articles)].sort((a, b) => (b.breaking && b.week >= week - 1 ? 1 : 0) - (a.breaking && a.week >= week - 1 ? 1 : 0) || (b.importance ?? 0) - (a.importance ?? 0) || b.week - a.week);
  const lead = ranked[0];
  if (!lead) return `${mastheadHtml('paper')}<p class="quiet-copy">La prima pagina si scrive quando succede qualcosa: leggi, crisi, opere, conti, elezioni.</p>${realDataHtml(state)}`;
  const rest = ranked.slice(1), near = rest.filter(item => whyRelevant(item, view).length).sort((a, b) => b.week - a.week).slice(0, 5), others = rest.filter(item => !near.includes(item)).slice(0, 6);
  const fresh = media.articles.filter(item => readingState(item, week) === 'nuova').length, open = media.stories.filter((item, index, list) => item.status === 'aperta' && list.findIndex(other => other.status === 'aperta' && other.title === item.title) === index).slice(0, 4);
  const status = `<div class="news-status"><p><b>${fresh}</b> ${fresh === 1 ? 'notizia nuova' : 'notizie nuove'} <span>· settimana ${week}</span></p>${fresh ? '<button type="button" class="text-link" data-news-read-all>Segna tutte come lette</button>' : ''}</div>`;
  const threads = open.length ? `<section class="news-block"><h3>Vicende aperte</h3><ul class="news-stories">${open.map(story => { const last = story.timeline.at(-1); return `<li><button type="button" data-news-filter="storie"><b>${esc(story.title)}</b><span>${last ? `S${last.week} · ${esc(last.text)}` : ''}</span><small>${story.timeline.length} ${story.timeline.length === 1 ? 'sviluppo' : 'sviluppi'}</small></button></li>`; }).join('')}</ul></section>` : '';
  return `${mastheadHtml('paper')}${status}<div class="paper-front">
    <div class="paper-opening">${articleHtml(lead, media, { lead: true, ctx: view })}${near.length || threads ? '<div class="paper-side">' : ''}${near.length ? `<section class="news-block"><h3>Ti riguarda</h3><ul class="news-briefs">${near.map(item => briefHtml(item, view)).join('')}</ul></section>` : ''}${threads}${near.length || threads ? '</div>' : ''}</div>
    ${others.length ? `<section class="news-block"><h3>Le altre notizie</h3><div class="paper-grid">${others.map(item => articleHtml(item, media, { ctx: view })).join('')}</div></section>` : ''}</div>${realDataHtml(state)}<p class="poll-footnote">${esc(LP24.disclaimer)}</p>`;
}
// What in the save is a real, dated fact and not news written by the game: the real poll the career started from (when there is one), with its source and its day.
function realDataHtml(state) {
  const real = [...(state.world?.polls ?? [])].reverse().find(poll => poll.source === 'real');
  return `<aside class="news-real" data-news-real><h3>${glyph('shield', 15)} Che cosa è reale e che cosa è simulato</h3><p><b>Simulate:</b> <span>tutte le notizie di questa pagina, scritte da ciò che accade nella tua partita.</span></p><p><b>Dati reali:</b> <span>${real ? `il sondaggio di partenza (<span data-no-translate>${esc(real.real?.label ?? real.label ?? '')}</span>, ${esc(shortDate(real.real?.publishedAt ?? real.date))})` : 'partiti, parlamentari, seggi e collegi'}. Sono in archivio con la loro fonte.</span></p><button type="button" class="text-link" data-nav="archivio">Apri l’archivio dei dati reali <span aria-hidden="true">→</span></button></aside>`;
}
// The radio: the latest bulletin and columns, each item pointing to the article it comes from; «Ascolta» plays the jingle of the radio (the existing sound system) and marks the bulletin as on air.
export function radioHtml(state) {
  const media = newsMedia(state);
  const bulletins = media?.radio?.bulletins ?? [];
  // The bulletin can be read aloud by the speech synthesis of the device (nothing is downloaded or sent): the control exists only where the device can do it, the text is always on the page.
  const script = bulletinScript(bulletins), canSpeak = script.length > 0 && voiceAvailable(), speaking = voiceTarget() === 'bulletin';
  const speak = canSpeak ? `<button type="button" class="primary-button ${speaking ? 'is-on-air' : ''}" data-radio-speak data-voice-target="bulletin" data-voice-idle="Ascolta il notiziario" data-voice-active="Ferma il notiziario" aria-pressed="${speaking}">${glyph('mic', 15)} <span data-voice-label>${speaking ? 'Ferma il notiziario' : 'Ascolta il notiziario'}</span></button>` : '';
  const head = `${mastheadHtml('radio')}${canSpeak ? voiceProblem() : ''}<div class="radio-deck">${illustration('radio', 'radio-art')}<p>${esc(LP24.radio.name)}: ogni settimana un notiziario e le rubriche che hanno qualcosa da dire, scritti dai fatti della partita. Nessuna voce registrata e nessun servizio esterno: ${canSpeak ? 'il notiziario si legge qui sotto e si può ascoltare con la voce di sintesi italiana del tuo dispositivo (nulla viene scaricato o inviato); la sigla è un suono generato dal gioco.' : 'il notiziario si legge qui sotto e la sigla è un suono generato dal gioco.'}</p><div class="radio-actions">${speak}<button type="button" class="secondary-button" data-radio-play>${glyph('mic', 15)} Ascolta la sigla</button></div></div>`;
  if (!bulletins.length) return `${head}<p class="quiet-copy">Il primo notiziario va in onda alla prossima chiusura di settimana, se ci sono notizie da leggere.</p>`;
  const transcript = `<details class="radio-transcript" ${canSpeak ? '' : 'open'}><summary>Testo del notiziario${canSpeak ? '' : ' (la lettura ad alta voce non è disponibile su questo dispositivo)'}</summary><ol class="radio-script" aria-label="Testo del notiziario">${script.map((entry, index) => `<li class="${speaking && voiceLine() === index ? 'is-reading' : ''}" data-radio-line="${index}">${esc(entry.text)}</li>`).join('')}</ol></details>`;
  const weeks = [...new Set(bulletins.map(item => item.week))].slice(0, 3);
  const card = item => `<article class="radio-bulletin ${item.programme}" data-programme="${esc(item.programme)}"><header><span class="radio-slot">${glyph('mic', 14)} ${esc(RADIO_PROGRAMMES[item.programme]?.slot ?? 'Rubrica')}</span><h3>${esc(item.label)}</h3><time datetime="${esc(item.date)}">Settimana ${item.week} · ${esc(shortDate(item.date))}</time></header><p class="radio-intro">${esc(item.intro)}</p>${item.items?.length ? `<ol class="radio-items">${item.items.map(entry => `<li class="${TONE[entry.tone] ?? TONE.neutral}">${entry.breaking ? '<span class="breaking-badge">BREAKING NEWS</span> ' : ''}<b>${esc(entry.headline)}</b><small>${esc(entry.outlet)} · ${esc(categoryOf(entry.category)?.label ?? entry.category)}</small><button type="button" class="text-link" data-news-goto="${esc(entry.articleId)}">Leggi la storia</button></li>`).join('')}</ol>` : ''}${item.figures?.length ? `<ul class="radio-figures">${item.figures.map(figure => `<li><b>${esc(figure.label)}</b> ${String(Math.round(figure.share * 10) / 10).replace('.', ',')}% <small>${figure.delta ? `${figure.delta > 0 ? '+' : '−'}${String(Math.abs(Math.round(figure.delta * 10) / 10)).replace('.', ',')}` : '±0'} punti</small></li>`).join('')}</ul>` : ''}</article>`;
  return `${head}${transcript}${weeks.map(week => `<section class="radio-week"><h4 class="news-subhead">Settimana ${week}</h4><div class="radio-grid">${bulletins.filter(item => item.week === week).map(card).join('')}</div></section>`).join('')}<p class="poll-footnote">${esc(LP24.disclaimer)}</p>`;
}

export function storyHtml(story, media) {
  const kind = STORY_KINDS[story.kind] ?? STORY_KINDS.vicenda;
  const outlet = media.outlets.find(item => item.id === story.outletId);
  const timeline = story.timeline.map(item => `<li class="${TONE[item.tone] ?? TONE.neutral}"><time>S${item.week}</time><span>${esc(item.text)}</span></li>`).join('');
  const reactions = story.reactions.length ? `<div class="story-reactions"><small>REAZIONI</small>${story.reactions.map(item => `<p><b>${esc(item.actor)}</b> <span class="badge">${esc(STANCE_LABEL[item.stance] ?? item.stance)}</span> ${esc(item.text)}</p>`).join('')}</div>` : '';
  return `<article class="news-story ${story.status === 'aperta' ? 'open' : 'closed'}"><header>${glyph(kind.icon, 16)}<div><span class="news-meta">${esc(kind.label)} · ${esc(story.stage)}${outlet ? ` · ${esc(outlet.name)}` : ''} · aperta alla S${story.openedWeek}</span><strong>${esc(story.title)}</strong></div><span class="badge ${story.status === 'aperta' ? 'badge-live' : ''}">${story.status === 'aperta' ? 'In corso' : 'Chiusa'}</span></header>
    ${story.status === 'aperta' ? `<div class="story-heat"><small>ATTENZIONE</small>${meter(story.heat, story.heat >= 60 ? 'danger' : 'gold')}<b>${Math.round(story.heat)}</b></div>` : ''}
    <ol class="story-timeline">${timeline}</ol>${reactions}${story.resolution ? `<p class="story-resolution"><b>Esito</b> · S${story.resolution.week} · ${esc(story.resolution.text)}</p>` : '<p class="story-resolution"><small>Gli sviluppi arrivano dai fatti: la vicenda si spegne da sola se nessuno la alimenta.</small></p>'}</article>`;
}

export function outletHtml(outlet) {
  const identity = NEWSROOM_OUTLETS[outlet.id];
  if (!identity) return '';
  const reached = Object.entries(identity.public).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([id]) => segmentLabel(id).toLowerCase());
  const stance = outlet.stance > 5 ? 'favorevole a te' : outlet.stance < -5 ? 'critica con te' : 'neutrale con te';
  return `<div class="outlet-card" tabindex="0" data-tip="${esc(`${outlet.name}: credibilità ${Math.round(outlet.credibility)}, ${leaningLabel(outlet.leaning)}`)}"><div><strong>${esc(outlet.name)}</strong><small>${esc(outlet.tagline)} · ${esc(outlet.label.toLowerCase())}</small></div>
    <dl><div><dt>Credibilità</dt><dd>${meter(outlet.credibility, outlet.credibility < 45 ? 'danger' : '')}<b>${Math.round(outlet.credibility)}</b></dd></div><div><dt>Orientamento</dt><dd>${esc(leaningLabel(outlet.leaning))}</dd></div><div><dt>Pubblico</dt><dd>${esc(reached.join(' e '))} · ${outlet.reach}/100</dd></div><div><dt>Con te</dt><dd>${esc(stance)}</dd></div></dl>${identity.investigative ? '<small class="outlet-note">Racconta per prima le inchieste.</small>' : ''}</div>`;
}

// The archive of the articles: by words, by category and outlet, only what concerns the career or what was not read yet, newest or oldest first, twelve at a time.
const PAGE_SIZE = 12;
function archiveHtml(media, ctx, { category = 'tutte', outlet = 'tutte', filters = {} } = {}) {
  const scope = filters.newsScope ?? 'tutte', order = filters.newsOrder ?? 'recenti', words = String(filters.newsWords ?? '').trim().toLowerCase(), size = Number(filters.newsSize) || PAGE_SIZE;
  const used = new Set(media.articles.map(item => item.category));
  const inScope = { tutte: () => true, 'non-lette': item => readingState(item, ctx.week) !== 'letta', riguarda: item => whyRelevant(item, ctx).length > 0, archivio: item => ctx.week - item.week > 4 };
  const matches = item => (category === 'tutte' || item.category === category) && (outlet === 'tutte' || item.outletId === outlet) && (!words || [item.headline, item.deck, ...item.body].join(' ').toLowerCase().includes(words));
  const found = media.articles.filter(matches), listed = found.filter(inScope[scope] ?? inScope.tutte).sort((a, b) => order === 'vecchie' ? a.week - b.week : b.week - a.week);
  const scopes = [['tutte', 'Tutte'], ['non-lette', 'Da leggere'], ['riguarda', 'Ti riguardano'], ['archivio', 'Oltre un mese fa']];
  const select = (label, attr, items, current) => `<label class="news-pick"><span>${label}</span><select ${attr}>${items.map(([id, text]) => `<option value="${esc(id)}" ${current === id ? 'selected' : ''}>${esc(text)}</option>`).join('')}</select></label>`;
  const weeks = [...new Set(listed.slice(0, size).map(item => item.week))];
  return `<div class="news-tools"><label class="news-pick is-search"><span>Cerca</span><input type="search" value="${esc(filters.newsWords ?? '')}" data-view-filter-text="newsWords" placeholder="Parole, partito, regione…" autocomplete="off" /></label>${select('Categoria', 'data-news-category-pick', [['tutte', 'Tutte'], ...ARTICLE_CATEGORIES.filter(item => used.has(item.id)).map(item => [item.id, item.label])], category)}${select('Testata', 'data-news-outlet-pick', [['tutte', 'Tutte le testate'], ...media.outlets.filter(item => NEWSROOM_OUTLETS[item.id]).map(item => [item.id, item.name])], outlet)}${select('Ordine', 'data-view-filter-select="newsOrder"', [['recenti', 'Prima le più recenti'], ['vecchie', 'Prima le più vecchie']], order)}</div>
    <div class="news-chips" role="group" aria-label="Quali notizie">${scopes.map(([id, label]) => `<button type="button" class="${scope === id ? 'active' : ''}" data-view-filter="newsScope" data-view-filter-value="${id}" aria-pressed="${scope === id}">${label} <b>${found.filter(inScope[id]).length}</b></button>`).join('')}</div>
    <div class="newsroom articles">${weeks.map(week => `<h4 class="news-subhead">Settimana ${week}</h4>${listed.slice(0, size).filter(item => item.week === week).map(item => articleHtml(item, media, { ctx })).join('')}`).join('') || '<p class="quiet-copy">Nessun articolo per questo filtro: la redazione scrive quando succede qualcosa (leggi, crisi, opere, conti, interviste).</p>'}</div>
    ${listed.length > size ? `<button type="button" class="secondary-button news-more" data-view-filter="newsSize" data-view-filter-value="${size + PAGE_SIZE}">Mostra altri articoli (${listed.length - size})</button>` : ''}`;
}
export function renderNewsroomTabs(state, { filter, category = 'tutte', outlet = 'tutte', filters = {}, ctx = null } = {}) {
  const media = newsMedia(state);
  if (!media) return '';
  const view = ctx ?? { week: state.game?.week?.index ?? 0 };
  if (filter === 'giornale') return paperHtml(state, view);
  if (filter === 'radio') return radioHtml(state);
  if (filter === 'storie') {
    const open = media.stories.filter(item => item.status === 'aperta'), closed = media.stories.filter(item => item.status === 'chiusa');
    return `<div class="newsroom stories">${open.map(item => storyHtml(item, media)).join('') || '<p class="quiet-copy">Nessuna vicenda aperta: le storie nascono da crisi, riforme contestate, inchieste, opere e conti pubblici.</p>'}${closed.length ? `<h4 class="news-subhead">Archivio · ${closed.length} chiuse</h4>${closed.map(item => storyHtml(item, media)).join('')}` : ''}</div>`;
  }
  if (filter === 'testate') return `<div class="newsroom outlets">${media.outlets.filter(item => NEWSROOM_OUTLETS[item.id]).map(outletHtml).join('')}</div><p class="poll-footnote">Le testate sono inventate. La credibilità sale quando una loro indiscrezione è confermata e scende quando è smentita; il tono verso il Governo dipende dall’orientamento.</p>`;
  return archiveHtml(media, view, { category, outlet, filters });
}
// The notices of the game, kept after they leave the screen: the important ones marked, how many times each was said, and the page each is about.
export function noticesHtml(list = []) {
  if (!list.length) return '<p class="quiet-copy">Nessun avviso finora: conferme, blocchi e messaggi del gioco restano qui dopo che spariscono dallo schermo.</p>';
  return `<div class="news-status"><p><b>${list.length}</b> ${list.length === 1 ? 'avviso' : 'avvisi'} <span>· gli ultimi di questa carriera, su questo dispositivo</span></p><button type="button" class="text-link" data-notices-clear>Svuota l’elenco</button></div><ul class="notice-list">${list.map(item => `<li class="${item.critical ? 'is-critical' : ''} ${item.read ? '' : 'is-new'}">${glyph(item.critical ? 'alert' : 'shield', 16)}<div><strong>${esc(item.text)}</strong><small>${item.critical ? '<b>Importante</b> · ' : ''}<span>Settimana ${item.week}</span> · ${esc(shortDate(item.date))}${item.times > 1 ? ` · ${item.times} volte` : ''}</small></div><button type="button" class="text-link" data-nav="${esc(item.page)}">Apri</button></li>`).join('')}</ul>`;
}

// The weekly pop-up: at most three news of the week, each with its category and outlet, a way to the newsroom and a way to close it. It does not take the focus and it never covers the controls of a phone.
// `optOut`: the weekly pop-ups are switched off in the settings (the checkbox below is the same preference, never a second one).
export function newsPopupHtml(popup, { optOut = false } = {}) {
  if (!popup?.items?.length) return '';
  // the lead story first (the breaking one when there is one), then the others: the source (who writes) and the category (what it is about) are two different labels
  const list = popup.items.slice(0, 3);
  const lead = list.find(item => item.breaking) ?? list[0];
  const rest = list.filter(item => item !== lead);
  // Compact: a line for each story (the whole line opens it), the others of the week under the lead one; on a phone only the lead and how many follow.
  const row = (item, main) => `<li class="${main ? 'np-lead' : 'np-item'}${item.breaking ? ' is-breaking' : ''}"><button type="button" class="np-read" data-news-popup-open="${esc(item.id)}">${item.breaking ? '<span class="breaking-badge">BREAKING NEWS</span>' : ''}<b class="np-headline">${esc(item.headline)}</b><span class="np-tags"><span class="np-source">${esc(item.outlet)}</span><span class="np-category" data-news-category="${esc(item.category)}">${esc(categoryOf(item.category)?.label ?? item.category)}</span></span></button></li>`;
  return `<aside class="news-popup" role="dialog" aria-modal="false" aria-labelledby="news-popup-title" data-news-popup><header><h2 id="news-popup-title">Le notizie della settimana <span class="np-sim">SIMULATE</span></h2><button type="button" class="icon-button" data-news-popup-close aria-label="Chiudi le notizie della settimana"><span aria-hidden="true">×</span></button></header><ul class="news-popup-list">${row(lead, true)}${rest.map(item => row(item, false)).join('')}</ul><footer><button type="button" class="text-link np-all" data-nav="notizie" data-news-popup-close>Apri Informazione</button><details class="news-popup-optout"><summary>Preferenze</summary><label><input type="checkbox" data-news-popup-optout ${optOut ? 'checked' : ''} /><span>Non mostrare più i popup delle notizie settimanali</span></label><small>Potrai riattivarli in qualsiasi momento dal menu Impostazioni.</small></details></footer></aside>`;
}
// What the pop-up keeps of an article (the pop-up is not saved: the archive keeps the article).
export const popupItem = article => ({ id: article.id, headline: article.headline, outlet: article.outlet, category: article.category, breaking: Boolean(article.breaking) });
