/// <reference types="@sveltejs/kit" />
/// <reference no-default-lib="true"/>
/// <reference lib="esnext" />
/// <reference lib="webworker" />
/**
 * The app with the network off. Same design as Grant App UTME's worker (29 Dec 2026):
 *
 *  - The app's code, fonts and icons, and one bare page (/offline), are saved when the worker installs.
 *  - A page is always asked of the server first. If that fails or takes too long, a student screen opens from the
 *    bare page, and the little server data it needs is made up here: no session, `offline: true`.
 *  - Screens that need the database (record, submissions, mastery) reopen from the last copy seen, else /offline.
 *    Those copies hold a student's own data: sign-out posts {type: 'clear-runtime'} and they go.
 *  - Lessons are answered from the phone first and refreshed behind. Question packs live in IndexedDB (src/lib/offline).
 *  - /api is never touched.
 */
import { build, files, version } from '$service-worker';
import { stringify } from 'devalue';
import { runDeadlineCheck } from '$lib/notify/check';
import { SYNC_TAG } from '$lib/notify/state';

const sw = self as unknown as ServiceWorkerGlobalScope;
const APP = `app-${version}`;
const RUNTIME = 'runtime-v2';
const LESSONS = 'lessons-v1'; // filled by src/lib/offline/boot.ts too
const SHELL = '/offline';
const WAIT = 6000;

const ASSETS = [
	...build.filter((f) => !f.endsWith('.woff')),
	...files.filter((f) => /^\/(icon-|favicon|apple-touch|manifest\.|brand\/|feeds\/deadlines\.json)/.test(f))
];
const SCREENS = /^\/(dashboard|deadlines|lessons|essays|settings|analytics|offline|cgpa-calculator|cgpa-converter|whatsapp-groups|signup|login|onboarding|faculties)(\/|$)/;
const isScreen = (path: string) => SCREENS.test(path) && !path.endsWith('/mastery');

async function get(url: string, init?: RequestInit): Promise<Response> {
	const res = await fetch(url, init);
	if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
	return res;
}
/** After one wait runs out, the next ones are short for half a minute, so a dead line is not paid for on every request. */
let shortUntil = 0;
const within = <T>(p: Promise<T>): Promise<T> =>
	new Promise((ok, no) => {
		const t = setTimeout(
			() => {
				shortUntil = Date.now() + 30_000;
				no(new Error('timeout'));
			},
			Date.now() < shortUntil ? 1000 : WAIT
		);
		p.then(ok, no).finally(() => clearTimeout(t));
	});

sw.addEventListener('install', (event) => {
	event.waitUntil(
		(async () => {
			const cache = await caches.open(APP);
			await cache.put(SHELL, await get(SHELL, { credentials: 'omit', cache: 'no-store' }));
			const queue = [...ASSETS];
			// a few at a time: a slow phone line drops when asked for sixty files at once
			await Promise.all(
				Array.from({ length: 4 }, async () => {
					for (let f = queue.shift(); f; f = queue.shift()) {
						const old = f.startsWith('/_app/immutable/') ? await caches.match(f) : undefined;
						await cache.put(f, old ?? (await get(f, { credentials: 'omit' })));
					}
				})
			);
			await sw.skipWaiting();
		})()
	);
});

sw.addEventListener('activate', (event) => {
	event.waitUntil(
		(async () => {
			const keys = await caches.keys();
			// keep the version before this one: a tab still open on it may ask for its files
			const old = keys.filter((k) => k.startsWith('app-') && k !== APP).slice(0, -1);
			await Promise.all([...old, ...keys.filter((k) => k.startsWith('shell-') || k === 'runtime-v1')].map((k) => caches.delete(k)));
			await sw.clients.claim();
		})()
	);
});

sw.addEventListener('message', (event) => {
	if (event.data?.type === 'clear-runtime') event.waitUntil(caches.delete(RUNTIME));
});

const shell = async () => (await caches.match(SHELL)) ?? Response.error();

/** What the server would send with no session: one entry for the layout, one for the page. */
function madeUp(url: URL): Response {
	const page = url.pathname.replace(/\/?__data\.json$/, '') || '/';
	if (!isScreen(page)) return Response.json({ type: 'redirect', location: page === '/' ? '/dashboard' : SHELL });
	const guest = { session: null, student: null, user: null, devAuthBypass: false, offline: true };
	const asked = url.searchParams.get('x-sveltekit-invalidated');
	const nodes = [guest, null].map((n, i) => (asked && asked[i] !== '1' ? { type: 'skip' } : n && { type: 'data', data: JSON.parse(stringify(n)), uses: {} }));
	return Response.json({ type: 'data', nodes });
}

async function openPage(request: Request, url: URL): Promise<Response> {
	if (isScreen(url.pathname) || url.pathname === '/') {
		try {
			const res = await within(fetch(request));
			if (res.status < 500) return res;
		} catch {
			/* no answer: open from the phone */
		}
		return url.pathname === '/' ? Response.redirect('/dashboard', 302) : shell();
	}
	return (await lastSeen(request)) ?? shell();
}

async function pageData(request: Request, url: URL): Promise<Response> {
	if (isScreen(url.pathname.replace(/\/?__data\.json$/, ''))) {
		try {
			const res = await within(fetch(request));
			if (res.status < 500) return res;
		} catch {
			/* no answer */
		}
		return madeUp(url);
	}
	return (await lastSeen(request)) ?? madeUp(url);
}

/** From the server, keeping a copy; with no server, the last copy. */
async function lastSeen(request: Request): Promise<Response | undefined> {
	const cache = await caches.open(RUNTIME);
	try {
		const res = await fetch(request);
		if (res.status === 200 && !res.redirected && !new URL(request.url).pathname.startsWith('/admin')) await cache.put(request, res.clone()).catch(() => undefined);
		return res;
	} catch {
		return cache.match(request);
	}
}

/** The saved copy at once, and a fresh one fetched behind it for next time. */
async function lesson(event: FetchEvent): Promise<Response> {
	const cache = await caches.open(LESSONS);
	const hit = await cache.match(event.request, { ignoreVary: true });
	if (hit && event.request.url.endsWith('.woff2')) return hit; // fonts never change under their name
	const net = fetch(event.request).then(async (res) => {
		if (res.status === 200) await cache.put(event.request, res.clone()).catch(() => undefined);
		return res;
	});
	if (!hit) return net;
	event.waitUntil(net.catch(() => undefined));
	return hit;
}

sw.addEventListener('fetch', (event) => {
	const { request } = event;
	const url = new URL(request.url);
	if (request.method !== 'GET' || url.origin !== sw.location.origin) return;
	const path = url.pathname;
	if (path.startsWith('/api/') || path.startsWith('/packs/')) return;
	if (path.startsWith('/lesson-player/')) return event.respondWith(lesson(event));
	if (path.endsWith('/__data.json')) return event.respondWith(pageData(request, url));
	if (request.mode === 'navigate') return event.respondWith(openPage(request, url));
	if (path.startsWith('/_app/immutable/') || ASSETS.includes(path))
		event.respondWith(caches.match(request, { ignoreVary: true }).then((hit) => hit ?? fetch(request)));
});

/*
 * Deadline reminders (src/lib/notify). Periodic Background Sync runs the same check the page runs on open, from the
 * saved feed, with no network and no server. Browsers without it (iOS, desktop Firefox) rely on the check when the app
 * opens, or on the calendar file. The settings live in their own cache (notify-state-v1), which no release touches.
 */
type PeriodicSyncEvent = ExtendableEvent & { tag: string };

sw.addEventListener('periodicsync' as keyof ServiceWorkerGlobalScopeEventMap, (event) => {
	const e = event as unknown as PeriodicSyncEvent;
	if (e.tag === SYNC_TAG) e.waitUntil(runDeadlineCheck(sw.registration).catch(() => 0));
});

sw.addEventListener('notificationclick', (event) => {
	event.notification.close();
	const target = new URL((event.notification.data?.url as string) || '/deadlines', sw.location.origin).href;
	event.waitUntil(
		sw.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windows) => {
			const open = windows.find((w) => new URL(w.url).origin === sw.location.origin);
			if (open) return open.navigate(target).then((w) => w?.focus());
			return sw.clients.openWindow(target);
		})
	);
});
