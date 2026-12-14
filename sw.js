/* BOZP Audit – Stanislav Frýželka. Independent, path-scoped offline cache. */
const CACHE = 'bozp-stanislav-offline-v13-ministry-mobile-project';
const APP = new URL('./', self.registration.scope);
const INDEX = new URL('index.html', APP).href;
const ASSETS = [
  "manifest.webmanifest",
  "pifox-brand.png",
  "pifox-unilabs.css",
  "pifox-unilabs-data.js",
  "pifox-unilabs.js",
  "pifox-accident-core.js",
  "pifox-accident-exports.js",
  "employees.js",
  "employees-v22-12.js",
  "pifox-modules.js",
  "vsetkovedko-integration.js",
  "accidents-v22-13.js",
  "deficiency-catalog-v22-36.js",
  "deficiency-catalog-v22-37.js",
  "deficiency-register-v22-35.js",
  "pifox-library-nav.js",
  "pifox-facility-data.js?v=5",
  "pifox-building-audits.js?v=5",
  "pifox-ministry-bozp.js?v=3",
  "pifox-facility-audit.js?v=7"
].map(path => new URL(path, APP).href);
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(async cache => {
    const required = [INDEX, ...ASSETS.filter(url => /pifox-(facility-data|building-audits|facility-audit|ministry-bozp)\.js\?v=(?:3|5|7)$/.test(url))];
    await cache.addAll(required);
    await Promise.allSettled(ASSETS.filter(url => !required.includes(url)).map(url => cache.add(url)));
  }).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(
    keys.filter(key => key.startsWith('bozp-stanislav-offline-') && key !== CACHE)
      .map(key => caches.delete(key))
  )).then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== APP.origin || !url.href.startsWith(APP.href)) return;
  if (req.mode === 'navigate') {
    event.respondWith(fetch(req).then(response => {
      if (response.ok) {
        const copy = response.clone();
        event.waitUntil(caches.open(CACHE).then(cache => cache.put(req, copy)));
      }
      return response;
    }).catch(() => caches.match(req).then(cached => cached || (url.pathname === APP.pathname || url.href === INDEX ? caches.match(INDEX).then(x=>x||Response.error()) : Response.error()))));
    return;
  }
  event.respondWith(caches.match(req).then(cached => cached || fetch(req).then(response => {
    if (response.ok && response.type === 'basic') {
      const copy = response.clone();
      event.waitUntil(caches.open(CACHE).then(cache => cache.put(req, copy)));
    }
    return response;
  })));
});
