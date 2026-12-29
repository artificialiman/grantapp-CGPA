// Where reminder preferences and the sent set live: one JSON entry in the Cache API.
// Chosen because both the page and the service worker can read and write it
// (localStorage is invisible to a service worker). Nothing here touches the network.
import { DEFAULT_PREFS, type Feed, type Prefs } from './schedule';

export const STATE_CACHE = 'notify-state-v1';
const STATE_URL = '/__notify/state.json';
export const FEED_URL = '/feeds/deadlines.json';
export const ICS_URL = '/feeds/deadlines.ics';
export const SYNC_TAG = 'deadline-check';

export type NotifyState = { prefs: Prefs; sent: string[] };

export async function readState(): Promise<NotifyState> {
	try {
		const hit = await (await caches.open(STATE_CACHE)).match(STATE_URL);
		if (hit) {
			const s = (await hit.json()) as Partial<NotifyState>;
			return { prefs: { ...DEFAULT_PREFS, ...s.prefs }, sent: Array.isArray(s.sent) ? s.sent : [] };
		}
	} catch {
		// Blocked storage or a damaged entry: fall back to defaults (reminders off).
	}
	return { prefs: { ...DEFAULT_PREFS }, sent: [] };
}

export async function writeState(state: NotifyState): Promise<void> {
	const body = JSON.stringify(state);
	const res = new Response(body, { headers: { 'content-type': 'application/json' } });
	await (await caches.open(STATE_CACHE)).put(STATE_URL, res);
}

/** The feed from the precache when present (works with no network), else the network. */
export async function readFeed(): Promise<Feed | null> {
	try {
		const res = (await caches.match(FEED_URL)) ?? (await fetch(FEED_URL));
		if (!res.ok) return null;
		const feed = (await res.json()) as Feed;
		return feed?.v === 1 && Array.isArray(feed.items) ? feed : null;
	} catch {
		return null;
	}
}
