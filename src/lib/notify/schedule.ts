// Deadline reminders: pure logic, no browser APIs, so it runs the same in the page, the
// service worker and the node tests.
//
// Facts this file relies on:
//  - The feed is static (static/feeds/deadlines.json, built by scripts/build-deadline-feed.py).
//    Nothing here calls the network or the database (INVARIANTS #26).
//  - CGPA relays dates only. It does not list or match opportunities (INVARIANTS #10), and no
//    student data leaves the phone: preferences and the "already sent" set stay on the device.

export type Access = 'open' | 'route' | 'check';
export type Level = 'ug' | 'pg' | 'phd' | 'fel' | 'int' | 'ent';

export type FeedItem = {
	id: string;
	n: string; // name
	r: string; // route
	f: string; // funding type
	l: Level[]; // levels
	a: Access; // Nigerian access
	s: string; // date status; 'typical' = worked out from the last cycle, not announced
	u: string; // official source
	d?: string; // deadline, YYYY-MM-DD
	o?: string; // opening date, YYYY-MM-DD
	dn?: string; // deadline note
};

export type Feed = { v: 1; checked: string; items: FeedItem[] };

export type Prefs = {
	enabled: boolean;
	levels: Level[];
	access: Access[];
	offsets: number[]; // days before a deadline at which to remind
};

export const ALL_LEVELS: Level[] = ['ug', 'pg', 'phd', 'fel', 'int', 'ent'];

export const DEFAULT_PREFS: Prefs = {
	enabled: false, // reminders are opt-in; nothing fires until the student turns them on
	levels: [...ALL_LEVELS],
	access: ['open', 'route'],
	offsets: [30, 7, 1]
};

/** Most notifications shown in one check, so a phone that was off for a month is not flooded. */
export const MAX_PER_RUN = 3;

/** An opening date is announced if the student opens the app within this many days of it. */
export const OPENS_WINDOW_DAYS = 3;

export type Reminder = {
	key: string; // unique per item and threshold, e.g. "qecs:d7"
	id: string;
	kind: 'deadline' | 'opens';
	daysLeft: number; // days until the deadline (0 = today); for openings, days since it opened
	title: string;
	body: string;
	url: string;
};

const DAY_MS = 86_400_000;

/** Whole days from `from` to `to`, both YYYY-MM-DD. Uses UTC so a time zone cannot shift it. */
export function daysBetween(from: string, to: string): number {
	return Math.round((Date.parse(to + 'T00:00:00Z') - Date.parse(from + 'T00:00:00Z')) / DAY_MS);
}

/** Today's date as YYYY-MM-DD in Lagos time (UTC+1, no daylight saving). */
export function lagosToday(now: Date = new Date()): string {
	return new Date(now.getTime() + 3_600_000).toISOString().slice(0, 10);
}

export function matches(item: FeedItem, prefs: Prefs): boolean {
	return prefs.access.includes(item.a) && item.l.some((l) => prefs.levels.includes(l));
}

function plural(n: number): string {
	return n === 1 ? '1 day' : `${n} days`;
}

/** Some dates are worked out from last year's cycle. A reminder must say so, or a student may plan on a date nobody announced. */
const guess = (item: FeedItem) => (item.s === 'typical' && !/expected/i.test(item.dn ?? '') ? '. Expected date, not announced yet: check the official page.' : '');

// COPY: IMAN — notification wording below is a placeholder for the founder to replace.
function deadlineText(item: FeedItem, daysLeft: number): { title: string; body: string } {
	const when = daysLeft === 0 ? 'closes today' : `closes in ${plural(daysLeft)}`;
	const note = item.dn ? ` (${item.dn})` : '';
	return { title: `${item.n} ${when}`, body: `${item.r}${note}${guess(item)}` };
}

function opensText(item: FeedItem): { title: string; body: string } {
	return { title: `${item.n} is open`, body: item.d ? `${item.r}. Deadline ${item.d}.` : item.r };
}

/**
 * Reminders due today that have not been sent yet.
 *
 * Rule: for each matching deadline, pick the tightest threshold already reached
 * (e.g. 7 when 5 days are left). Send that one only; the looser thresholds it passed
 * are returned in `skip` so they are marked as sent and never fire late.
 */
export function dueReminders(
	feed: Feed,
	prefs: Prefs,
	today: string,
	sent: ReadonlySet<string>
): { due: Reminder[]; skip: string[] } {
	const due: Reminder[] = [];
	const skip: string[] = [];
	if (!prefs.enabled) return { due, skip };
	const offsets = [...prefs.offsets].filter((n) => n >= 0).sort((a, b) => a - b);

	for (const item of feed.items) {
		if (!matches(item, prefs)) continue;
		const url = `/deadlines#${item.id}`;

		if (item.d) {
			const left = daysBetween(today, item.d);
			if (left >= 0) {
				const tight = offsets.find((o) => left <= o);
				if (tight !== undefined) {
					const key = `${item.id}:d${tight}`;
					if (!sent.has(key)) due.push({ key, id: item.id, kind: 'deadline', daysLeft: left, url, ...deadlineText(item, left) });
					for (const o of offsets) if (o > tight && !sent.has(`${item.id}:d${o}`)) skip.push(`${item.id}:d${o}`);
				}
			}
		}

		if (item.o) {
			const since = daysBetween(item.o, today);
			const key = `${item.id}:open`;
			const stillOpen = !item.d || daysBetween(today, item.d) >= 0;
			if (since >= 0 && since <= OPENS_WINDOW_DAYS && stillOpen && !sent.has(key)) {
				due.push({ key, id: item.id, kind: 'opens', daysLeft: since, url, ...opensText(item) });
			}
		}
	}

	due.sort((a, b) => (a.kind === b.kind ? a.daysLeft - b.daysLeft : a.kind === 'deadline' ? -1 : 1));
	return { due, skip };
}

/** Matching items whose deadline is today or later, soonest first. Items with no date go last. */
export function upcoming(feed: Feed, prefs: Pick<Prefs, 'levels' | 'access'>, today: string): FeedItem[] {
	const p = { ...DEFAULT_PREFS, ...prefs };
	return feed.items
		.filter((i) => matches(i, p) && (!i.d || daysBetween(today, i.d) >= 0))
		.sort((a, b) => (a.d ?? '9999').localeCompare(b.d ?? '9999'));
}

/** Drop sent keys whose deadline has passed, so the stored set cannot grow without limit. */
export function pruneSent(feed: Feed, sent: Iterable<string>, today: string): string[] {
	const live = new Map(feed.items.map((i) => [i.id, i]));
	return [...sent].filter((key) => {
		const item = live.get(key.split(':')[0]);
		return !!item && (!item.d || daysBetween(today, item.d) >= 0);
	});
}

/** A WhatsApp share link for one deadline (the doctrine's funnel; no account needed). */
export function whatsappShare(item: FeedItem, origin: string): string {
	// COPY: IMAN
	const text = `${item.n}: ${item.d ? 'deadline ' + item.d : 'dates vary'}. ${item.u || origin + '/deadlines#' + item.id}`;
	return 'https://wa.me/?text=' + encodeURIComponent(text);
}
