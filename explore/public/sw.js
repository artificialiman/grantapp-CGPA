// The app shell is saved on the first visit. A model is saved the first time it is opened, and opens after that with no network.
const SHELL = 'explore-shell-1', DATA = 'explore-data-1';
self.addEventListener('install', (e) => e.waitUntil((async () => {
	const c = await caches.open(SHELL), page = await fetch('./index.html', { cache: 'no-store' }) ; await c.put('./index.html', page);
	const list = await (await fetch('./files.json', { cache: 'no-store' })).json();
	for (const f of list) { try { const r = await fetch(f); if (r.ok) await c.put(f, r); } catch { /* fetched when it is needed */ } }
	await self.skipWaiting();
})()));
self.addEventListener('activate', (e) => e.waitUntil((async () => {
	for (const k of await caches.keys()) if (k.startsWith('explore-') && k !== SHELL && k !== DATA) await caches.delete(k); await self.clients.claim();
})()));
self.addEventListener('fetch', (e) => {
	const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
	if (e.request.mode === 'navigate') { e.respondWith((async () => { try { const r = await Promise.race([fetch(e.request), new Promise((_, n) => setTimeout(() => n(new Error('slow')), 5000))]); if (r.ok) { (await caches.open(SHELL)).put('./index.html', r.clone()); return r; } } catch { /* no network */ } return (await caches.match('./index.html', { ignoreVary: true })) || Response.error(); })()); return; }
	const kept = /\/(assets|m|t|fonts)\//.test(u.pathname); if (!kept && !/\.(webp|png|txt|webmanifest)$/.test(u.pathname)) return;
	e.respondWith((async () => { const hit = await caches.match(e.request, { ignoreVary: true }); if (hit) return hit; const r = await fetch(e.request); if (r.ok) (await caches.open(u.pathname.includes('/m/') ? DATA : SHELL)).put(e.request, r.clone()).catch(() => {}); return r; })());
});
