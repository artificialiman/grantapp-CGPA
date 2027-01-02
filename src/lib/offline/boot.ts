// Runs once when the app opens in a browser. Two jobs, both quiet:
//   1. First run: if no packs are stored and the phone is online, fetch the starter packs.
//      Installing the app is the consent for that first download (DECISIONS 2026-10-30).
//   2. Send any finished tests that are waiting in the queue, now and whenever the phone
//      comes back online.
// Weekly updates are NOT done here: they need the student's yes first (E5).
import { packsStore } from './db';
import { applyPlan, fetchManifest, installStarter, syncAttempts } from './sync';

/** In the Android app (android/) every file is inside the app, so nothing here needs a network. */
const inApp = () => 'GrantPhone' in window;
const reachable = () => navigator.onLine || inApp();

export function bootOffline(): () => void {
	let stopped = false;

	async function ensureStarter() {
		try {
			if (!reachable()) return;
			const stored = await packsStore.getAll();
			if (stored.length === 0) await installStarter();
		} catch {
			// Offline, blocked storage or a failed hash: try again next time the app opens.
		}
	}

	function flush() {
		if (stopped || !navigator.onLine) return;
		syncAttempts().catch(() => {});
	}

	ensureStarter().then(flush);
	window.addEventListener('online', flush);
	return () => {
		stopped = true;
		window.removeEventListener('online', flush);
	};
}

let working = false;
/**
 * First visit to the dashboard: put this department's question banks and lessons on the phone, so every test and
 * lesson in it opens with no network. Only what is missing is fetched. A newer version of a bank already saved is an
 * update, and updates ask first (UpdatePrompt).
 */
export async function saveForDepartment(p: { courses: { packKey: string | null; essays?: { slug: string } | null }[]; lessons: { slug: string }[] }): Promise<void> {
	if (working || !reachable()) return;
	working = true;
	try {
		const want = new Set(p.courses.map((c) => c.packKey).filter(Boolean));
		const held = new Map((await packsStore.getAll()).map((x) => [x.key, x.sha256]));
		if (inApp() || Array.from(want).some((k) => !held.has(k as string))) {
			const manifest = await fetchManifest();
			// Installing a newer version of the Android app was the yes to the newer banks inside it.
			const download = manifest.packs.filter((m) => want.has(m.key) && (!held.has(m.key) || (inApp() && held.get(m.key) !== m.sha256)));
			await applyPlan(manifest, { download, remove: [], bytes: 0, exceedsCeiling: false, upToDate: false });
		}
		await saveLessons(p.lessons, essayFiles(p));
		await saveModels();
	} catch {
		// Weak line or blocked storage. What was saved stays, and the next visit goes on from there.
	} finally {
		working = false;
	}
}

/**
 * The 3D models (/explore), last because they are the largest: about 8 MB, once. Their own worker saves them (explore/public/sw.js),
 * so they open with no network even if the student has never opened one. A phone set to save data gets them when it first opens one.
 */
async function saveModels(): Promise<void> {
	if (!('serviceWorker' in navigator) || (navigator as { connection?: { saveData?: boolean } }).connection?.saveData) return;
	const reg = await navigator.serviceWorker.register('/explore/sw.js', { scope: '/explore/' });
	const worker = reg.installing ?? reg.waiting ?? reg.active;
	if (worker && worker.state !== 'activated')
		await new Promise<void>((done, fail) => worker.addEventListener('statechange', () => (worker.state === 'activated' ? done() : worker.state === 'redundant' && fail(new Error('not saved')))));
	reg.active?.postMessage({ type: 'save-all' });
}

// Shared with src/service-worker.ts, which answers from this cache.
export const LESSON_CACHE = 'lessons-v1';
const PLAYER = ['/lesson-player/index.html', '/lesson-player/katex.css', '/brand/cap-cream.webp', ...['eb-garamond-latin', 'source-sans-3-latin', 'source-sans-3-latin-ext', 'source-sans-3-greek', 'source-sans-3-extra'].map((f) => `/lesson-player/fonts/${f}-wght-normal.woff2`), ...['Main-Regular', 'Main-Bold', 'Math-Italic', 'Size1-Regular', 'Size2-Regular', 'Size3-Regular', 'Size4-Regular', 'AMS-Regular'].map((f) => `/lesson-player/fonts/KaTeX_${f}.woff2`)];
const dataUrl = (slug: string) => `/lesson-player/data/${slug}.json`;

/** The essay questions of these courses, saved in the same place as the lessons. */
export const essayFiles = (p: { courses: { essays?: { slug: string } | null }[] }) => Array.from(new Set(p.courses.flatMap((c) => (c.essays ? [`/lesson-player/essays/${c.essays.slug}.json`] : []))));

/** True when every one of these lessons, and the page that draws them, is on the phone. */
export async function saveLessons(lessons: { slug: string }[], more: string[] = []): Promise<boolean> {
	if (!lessons.length || !('caches' in window)) return !lessons.length;
	try {
		const cache = await caches.open(LESSON_CACHE);
		let ok = true;
		for (const url of [...PLAYER, ...lessons.map((l) => dataUrl(l.slug)), ...more]) {
			if (await cache.match(url)) continue;
			const res = await fetch(url).catch(() => null);
			if (res?.status === 200) await cache.put(url, res);
			else ok = false;
		}
		return ok;
	} catch {
		return false;
	}
}
export async function lessonsSaved(lessons: { slug: string }[]): Promise<number> {
	if (!('caches' in window)) return 0;
	try {
		const cache = await caches.open(LESSON_CACHE);
		const hits = await Promise.all(lessons.map((l) => cache.match(dataUrl(l.slug))));
		return hits.filter(Boolean).length;
	} catch {
		return 0;
	}
}
