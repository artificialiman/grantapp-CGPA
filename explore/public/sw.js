// Everything is saved on the first visit. The app and the code of every built model are saved when this worker installs,
// or the install fails and the last whole release stays. The scans follow at once, when a page asks: {type: 'save-all'}.
const SHELL = 'explore-shell-1', DATA = 'explore-data-1', SCANS = [];
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
/** Fetches one file, up to four times: a phone line drops often. */
async function get(url, init) { let why; for (let i = 0; i < 4; i++) { try { const r = await fetch(url, init); if (r.ok) return r; why = new Error(`${url}: HTTP ${r.status}`); } catch (e) { why = e; } await wait(800 * (i + 1)); } throw why; }
/** A few at a time, so a slow line is not asked for forty files at once. */
async function each(list, job) { const q = [...list]; await Promise.all(Array.from({ length: 4 }, async () => { for (let f = q.shift(); f; f = q.shift()) await job(f); })); }
self.addEventListener('install', (e) => e.waitUntil((async () => {
	const c = await caches.open(SHELL), list = await (await get('./files.json', { cache: 'no-store' })).json();
	await c.put('./index.html', await get('./index.html', { cache: 'no-store' })); await each(list, async (f) => c.put(f, await get(f)));
	await self.skipWaiting();
})()));
self.addEventListener('activate', (e) => e.waitUntil((async () => {
	// the release before this one stays: a page still open on it may ask for its files
	const old = (await caches.keys()).filter((k) => k.startsWith('explore-') && k !== SHELL && k !== DATA), last = old.filter((k) => k.startsWith('explore-shell-')).pop();
	for (const k of old) if (k !== last) await caches.delete(k); await self.clients.claim();
})()));
const tell = async (state) => { for (const c of await self.clients.matchAll({ includeUncontrolled: true })) c.postMessage({ explore: state }); };
let saving = null;
async function saveAll() {
	const c = await caches.open(DATA), missing = []; for (const f of SCANS) if (!(await c.match(f, { ignoreVary: true }))) missing.push(f);
	let saved = SCANS.length - missing.length, why = ''; const state = (over) => tell({ saved, total: SCANS.length, over, why }); await state(!missing.length);
	if (!missing.length) return;
	await each(missing, async (f) => { try { await c.put(f, await get(f)); saved++; await state(false); } catch (e) { why = e?.name === 'QuotaExceededError' ? 'space' : 'network'; } }); await state(true);
}
self.addEventListener('message', (e) => { if (e.data?.type === 'save-all') e.waitUntil(((saving = saving || saveAll().finally(() => (saving = null))))); });
self.addEventListener('fetch', (e) => {
	const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
	// The page kept here changes only with its own release. A newer page kept beside older files would ask for files this phone does not have.
	if (e.request.mode === 'navigate') { e.respondWith((async () => { try { const r = await Promise.race([fetch(e.request), new Promise((_, n) => setTimeout(() => n(new Error('slow')), 5000))]); if (r.ok) return r; } catch { /* no network */ } return (await (await caches.open(SHELL)).match('./index.html', { ignoreVary: true })) || Response.error(); })()); return; }
	const kept = /\/(assets|m|t|fonts)\//.test(u.pathname); if (!kept && !/\.(webp|png|txt|webmanifest)$/.test(u.pathname)) return;
	// this release first: the one kept before it has files of the same name, such as the icons
	e.respondWith((async () => { const hit = (await (await caches.open(SHELL)).match(e.request, { ignoreVary: true })) || (await caches.match(e.request, { ignoreVary: true })); if (hit) return hit; const r = await fetch(e.request); if (r.ok) (await caches.open(u.pathname.includes('/m/') ? DATA : SHELL)).put(e.request, r.clone()).catch(() => {}); return r; })());
});
