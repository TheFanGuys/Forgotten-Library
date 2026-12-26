const root = new URL(self.registration.scope);
const prefix = 'fl-offline-shell:' + root.pathname + ':';
const name = prefix + '26-imports';
const ABSENT = new URL('offline.html', root).href;
const assets = [
  'offline.html','offline-ui.js?v=imports-1','local-import-ui.js?v=1','local-books.js?v=1','local-import.css?v=1','local-read.html','local-reader.js?v=1','local-reader/cookbook-reader.css?v=1','local-reader/pdf.min.mjs','local-reader/pdf.worker.min.mjs','offline-store.js?v=twenties-25','offline.css?v=1',
  'read.html','read.js?v=covers-lamp-1','library.js?v=1','book-load.js?v=twenties-25','book-pages.js?v=2',
  'book-text.js?v=1','book-shelves.js?v=twenties-25','book-pictures.js?v=twenties-25',
  'notes-shared.js?v=twenties-25','search.js?v=legal-reference-1',
  'book-covers.css?v=edition-art-1','stream.css?v=7','favorites.css?v=1','read.css?v=3','book-view.css?v=6-real','marks.js?v=10-lamp-touch','marks.css?v=9-lamp-touch','reader-art/desk.webp','reader-art/lamp-2.webp','reader-art/cloth.png','reader-art/desk-real.webp','reader-art/paper-real.webp','reader-art/lamp-real.webp','reader-art/lamp-modern.webp','reader-art/lamp-brass.webp','reader-art/lamp-bar.webp','reader-art/lamp-spot.webp','reader-art/lamp-shade.webp','reader-art/lamp-twin.webp','book-view.js?v=10-touch'
];
const shell = new Set(assets.map(p => new URL(p,root).href));
self.addEventListener('install', e => e.waitUntil((async()=>{
  const c = await caches.open(name);
  await c.addAll(assets.map(p => new Request(new URL(p,root),{cache:'reload'})));
  await self.skipWaiting();
})()));
self.addEventListener('activate', e => e.waitUntil((async()=>{
  for (const k of await caches.keys()) if(k.startsWith(prefix) && k !== name) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== root.origin || !u.pathname.startsWith(root.pathname)) return;
  const relative = u.pathname.slice(root.pathname.length);
  if (r.mode === 'navigate') {
    if (!['','index.html','home.html','read.html','offline.html','local-read.html'].includes(relative)) return;
    const target = ['read.html','offline.html','local-read.html'].includes(relative) ? new URL(relative,root).href : ABSENT;
    e.respondWith(fetch(r).catch(async()=>{
      // Homepage failures redirect so relative links and the address bar stay consistent.
      if (target === ABSENT && relative !== 'offline.html') return Response.redirect(ABSENT,302);
      return (await (await caches.open(name)).match(target)) || new Response('Open Offline Library while connected first.',{status:503});
    }));
  } else if(shell.has(u.href)) {
    e.respondWith(fetch(r).catch(async()=> (await (await caches.open(name)).match(r)) || Response.error()));
  }
});
