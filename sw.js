/* Nera Academy service worker: hızlı açılış + internetsiz oyun */
const V = 'nera-v13', MEDIA = 'nera-media';
const SHELL = ['./', 'index.html', 'canli.html', 'manifest.webmanifest', 'icon-512.png', 'icon-maskable.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V && k !== MEDIA).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
const localOf = u => { const m = /\/vocabulary%20images\/(.+)$/.exec(u.href); return m ? new URL('img/' + m[1], self.registration.scope).href : null; };
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return;
  const u = new URL(r.url);
  const media = u.origin === location.origin && /\/(img|audio)\//.test(u.pathname);
  const supa = /supabase\.co\/storage/.test(u.href);
  if (u.origin !== location.origin && !supa) return;               // Google Apps Script vb. her zaman canlı
  if (media || supa) {                                               // görseller ve sesler: önce telefondaki kopya
    e.respondWith((async () => {
      const c = await caches.open(MEDIA);
      const hit = await c.match(r.url, { ignoreVary: true }) || (supa && localOf(u) && await c.match(localOf(u)));
      if (hit) return hit;
      try { const res = await fetch(r); if (res.ok) c.put(r.url, res.clone()); return res; }
      catch (err) { const alt = supa && localOf(u) ? await caches.match(localOf(u)) : null; if (alt) return alt; throw err; }
    })());
    return;
  }
  e.respondWith(fetch(r).then(res => { if (res.ok) { const cp = res.clone(); caches.open(V).then(c => c.put(r, cp)); } return res; })
    .catch(() => caches.match(r, { ignoreSearch: true }).then(hit => hit || caches.match('index.html'))));
});
