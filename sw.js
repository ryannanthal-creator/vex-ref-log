// VEX Ref Log service worker: lets the app open at once, even with slow venue Wi-Fi or no signal.
// App files are stale-while-revalidate: the saved copy is served straight away, then a fresh copy is
// fetched in the background (past the browser's HTTP cache) and saved for next time. When that fresh
// copy of the app itself differs, open pages are told so they can offer a Reload (never forced).
// Firebase libraries and fonts are versioned, so they're served from the cache.
const CACHE = 'reflog-v2';
const SCOPE = self.registration.scope;
const INDEX = new URL('./index.html', SCOPE).href;          // every app navigation is saved under this one key
const CODE = [INDEX, new URL('./config.js', SCOPE).href];    // a change to these needs a reload to take effect
const SHELL = ['./index.html', './config.js', './manifest.webmanifest', './icons/icon-192.png', './icons/apple-touch-icon.png'];
const LIBS = ['app', 'auth', 'firestore'].map(n => `https://www.gstatic.com/firebasejs/10.12.2/firebase-${n}.js`);

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: 'reload' })))
    .then(() => Promise.allSettled(LIBS.map(u => c.add(u))))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    const old = (await caches.keys()).filter(k => k.startsWith('reflog-') && k !== CACHE);
    let changed = false;
    if (old.length) {   // upgrading: if the saved app changed too, pages still running the old one should offer a reload
      const a = await (await caches.open(CACHE)).match(INDEX), b = await (await caches.open(old[0])).match(INDEX, { ignoreSearch: true });
      changed = !!(a && b) && (await a.text()) !== (await b.text());
    }
    await Promise.all(old.map(k => caches.delete(k)));
    await self.clients.claim();
    if (changed) await tell('');
  })());
});

// Fetch a fresh copy past the HTTP cache and save it. Resolves to [response, true if app code changed].
async function refresh(key) {
  const res = await fetch(key, { cache: 'no-cache', credentials: 'same-origin' });
  if (!res.ok) return [res, false];   // a 404 or server error is passed on but never replaces the saved copy
  const c = await caches.open(CACHE), old = await c.match(key), store = res.clone();
  const changed = !!old && CODE.includes(key) && (await old.text()) !== (await res.clone().text());
  await c.put(key, store);
  return [res, changed];
}
// Tell open pages a newer app is saved. A page that is still loading (id) may not be listed yet: wait for it.
async function tell(id) {
  for (let i = 0; i < 40; i++) {
    const list = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    if (!id || list.some(c => c.id === id) || i === 39) { list.forEach(c => c.postMessage({ type: 'reflog-update' })); return; }
    await new Promise(r => setTimeout(r, 250));
  }
}
self.addEventListener('message', e => {
  if (e.data && e.data.type === 'reflog-check')
    e.waitUntil(Promise.all(CODE.map(u => refresh(u).then(r => r[1], () => false))).then(ch => ch.some(Boolean) && tell('')));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url), path = url.origin + url.pathname;
  if (url.origin === location.origin) {
    const nav = req.mode === 'navigate';
    if (nav && path !== SCOPE && path !== INDEX) return;      // not the app page: leave it to the browser
    const key = nav ? INDEX : path;
    const net = refresh(key);
    e.waitUntil(net.then(([, changed]) => changed && tell(nav ? e.resultingClientId : ''), () => {}));
    e.respondWith(caches.open(CACHE).then(c => c.match(key))
      .then(hit => hit || net.then(([res]) => res, () => Response.error())));   // saved copy at once; first visit waits for the network
    return;
  }
  if (url.host === 'www.gstatic.com' || url.host === 'fonts.googleapis.com' || url.host === 'fonts.gstatic.com') {
    e.respondWith(caches.match(req).then(m => m || fetch(req).then(res => {
      if (res && (res.ok || res.type === 'opaque')) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
      return res;
    })));
  }
});
