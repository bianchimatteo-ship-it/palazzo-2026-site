// POLITICANDO 2026 offline cache: network first, so a new build is always picked up online;
// when the network is missing, the last copy of the page, the code and the real data is used.
// NEVER TWO BUILDS TOGETHER: without the network the page that opens is the one of the last build kept WHOLE, with its own code and its own style. A newer build met while online is used at once (network first), but it takes the place
// of the kept one only when all its files are here («warm»): a connection lost half way leaves the previous build complete, instead of a page drawn half with the new files and half with the old ones.
const CACHE = 'politicando-offline-v5';
const at = path => new URL(path, self.registration.scope).href;
const WHOLE = '__whole-build', NEXT = '__next-page';   // the stamp of the build kept whole; the page of a newer one, until its files are all here

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith('politicando-') && key !== CACHE).map(key => caches.delete(key)))).then(() => self.clients.claim()));
});

// Only the files of the game are kept: GET requests of this site, never the API (accounts, online saves, owner
// archive: personal and always live) nor anything sent with credentials. POST, PUT, DELETE and the other methods are
// never touched by the service worker, and the Cache API itself only stores GET.
const cacheable = request => {
  if (request.method !== 'GET') return false;
  const url = new URL(request.url);
  return url.origin === self.location.origin && !url.pathname.includes('/api/') && !request.headers.has('authorization');
};

const versioned = request => { const { searchParams } = new URL(request.url); return searchParams.has('v') && !searchParams.has('build-check'); };

const isCode = url => /\.(?:m?js|css)$/.test(url.pathname);
const isPage = url => url.href.split(/[?#]/)[0] === at('./') || url.href.split(/[?#]/)[0] === at('./index.html');
const wholeBuild = async cache => (await cache.match(at(WHOLE)))?.text() ?? null;
const stampOf = html => html.match(/main\.js\?v=([^"'&]+)/)?.[1] ?? null;
const savedPage = async cache => await cache.match(at('./'), { ignoreSearch: true }) ?? await cache.match(at('./index.html'), { ignoreSearch: true });

// One copy per file: a newer build (?v=...) replaces the older one instead of piling up; the copy of the build kept whole goes only when the newer one is whole too (`settle`).
async function remember(request, response) {
  const url = new URL(request.url);
  if (!cacheable(request) || url.searchParams.has('build-check') || !response.ok || response.type === 'opaque') return;
  const cache = await caches.open(CACHE), whole = await wholeBuild(cache);
  if (isPage(url) && whole && await savedPage(cache)) {
    const html = await response.clone().text(), stamp = stampOf(html);
    if (stamp && stamp !== whole) { await cache.put(new Request(at(NEXT)), new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8' } })); return; }
  }
  for (const key of await cache.keys(request, { ignoreSearch: true })) {
    const old = new URL(key.url);
    if (old.pathname === url.pathname && old.search !== url.search && !(whole && isCode(url) && old.searchParams.get('v') === whole)) await cache.delete(key);
  }
  await cache.put(request, response);
}
// Every file of `build` is here: from now on it is the one that opens without the network, and the code of the others goes.
async function settle(cache, build) {
  if (!build || await wholeBuild(cache) === build) return;
  const next = await cache.match(at(NEXT));
  if (next) {
    const html = await next.text(); if (stampOf(html) !== build) return;
    for (const key of await cache.keys()) if (isPage(new URL(key.url))) await cache.delete(key);
    await cache.put(new Request(at('./')), new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8' } })); await cache.delete(new Request(at(NEXT)));
  }
  await cache.put(new Request(at(WHOLE)), new Response(build));
  for (const key of await cache.keys()) { const url = new URL(key.url), stamp = url.searchParams.get('v'); if (isCode(url) && stamp && stamp !== build) await cache.delete(key); }
}

self.addEventListener('fetch', event => {
  const { request } = event;
  // Anything else (other methods, the API, other sites) goes straight to the network, as without the service worker.
  if (!cacheable(request)) return;
  event.respondWith((async () => {
    // A file named with a build stamp (?v=...) never changes under that name (a new build has a new stamp, and `remember` drops the old copy): once kept it is served without asking the network,
    // so a returning visit does not pay one round trip per file (about 170), on a slow connection or none. The page itself, the service worker and everything without a stamp stay network first.
    if (versioned(request)) {
      const cache = await caches.open(CACHE);
      const kept = await cache.match(request);
      if (kept) return kept;
    }
    try {
      const response = await fetch(request);
      // A protected site (the private test) answers 401 once the session is over: the copy kept offline goes too, so an old remembered version cannot be opened without logging in again.
      if (response.status === 401) { event.waitUntil(caches.delete(CACHE)); return response; }
      event.waitUntil(remember(request, response.clone()));
      return response;
    } catch (error) {
      const cache = await caches.open(CACHE);
      const exact = await cache.match(request);
      if (exact) return exact;
      // Code and style of another build are never mixed with the ones on the page: the module says that it could not be loaded and is asked again (ui/lazy-views.js). A picture, a real document, a page address with a query: the same file.
      const loose = versioned(request) && isCode(new URL(request.url)) ? null : await cache.match(request, { ignoreSearch: true });
      if (loose) return loose;
      if (request.mode === 'navigate') { const page = await savedPage(cache) ?? await cache.match(at(NEXT)); if (page) return page; }
      throw error;
    }
  })());
});

// The page asks to keep the real data files ready for offline play.
self.addEventListener('message', event => {
  if (event.data?.type !== 'warm' || !Array.isArray(event.data.urls)) return;
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE); let missing = 0;
    for (const href of event.data.urls) {
      const request = new Request(href), code = isCode(new URL(href));
      if (!cacheable(request) || (await cache.match(request) && !isPage(new URL(href)))) continue;
      try { const response = await fetch(request); await remember(request, response); if (code && !response.ok) missing++; } catch { if (code || isPage(new URL(href))) missing++; /* retried at the next visit */ }
    }
    if (!missing) await settle(cache, event.data.build ?? null);
  })());
});
