const root = new URL(self.registration.scope);
const prefix = 'fl-offline-shell:' + root.pathname + ':';
const name = prefix + '11';
const ABSENT = new URL('offline.html', root).href;
const assets = [
  'offline.html','offline-ui.js?v=4','offline-store.js?v=3','offline.css?v=1',
  'read.html','read.js?v=30-zoom','library.js?v=1','book-load.js?v=10-offline',
  'book-text.js?v=1','book-shelves.js?v=shelves-11','book-pictures.js?v=14',
  'notes-shared.js?v=1','search.js?v=legal-reference-1',
  'book-covers.css?v=edition-art-1','stream.css?v=7','read.css?v=2','book-view.css?v=4','marks.js?v=3','marks.css?v=3','reader-art/desk.webp','reader-art/lamp-2.webp','reader-art/cloth.png','book-view.js?v=6'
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
    if (!['','index.html','home.html','read.html','offline.html'].includes(relative)) return;
    const target = ['read.html','offline.html'].includes(relative) ? new URL(relative,root).href : ABSENT;
    e.respondWith(fetch(r).catch(async()=>{
      // Homepage failures redirect so relative links and the address bar stay consistent.
      if (target === ABSENT && relative !== 'offline.html') return Response.redirect(ABSENT,302);
      return (await (await caches.open(name)).match(target)) || new Response('Open Offline Library while connected first.',{status:503});
    }));
  } else if(shell.has(u.href)) {
    e.respondWith(fetch(r).catch(async()=> (await (await caches.open(name)).match(r)) || Response.error()));
  }
});
