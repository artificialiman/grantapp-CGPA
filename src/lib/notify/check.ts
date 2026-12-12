// One deadline check: read the feed and state, show what is due, record it.
// Shared by the page (on open) and the service worker (periodic background sync).
import { MAX_PER_RUN, dueReminders, lagosToday, pruneSent } from './schedule';
import { readFeed, readState, writeState } from './state';

type Shower = Pick<ServiceWorkerRegistration, 'showNotification'>;

export async function runDeadlineCheck(reg: Shower, now: Date = new Date()): Promise<number> {
	const [feed, state] = await Promise.all([readFeed(), readState()]);
	if (!feed || !state.prefs.enabled) return 0;
	const today = lagosToday(now);
	const sent = new Set(pruneSent(feed, state.sent, today));
	const { due, skip } = dueReminders(feed, state.prefs, today, sent);

	let shown = 0;
	for (const r of due.slice(0, MAX_PER_RUN)) {
		try {
			await reg.showNotification(r.title, {
				body: r.body,
				tag: r.key, // a repeat check replaces rather than stacks
				icon: '/icon-192.png',
				badge: '/icon-192.png',
				data: { url: r.url }
			});
			sent.add(r.key);
			shown++;
		} catch {
			break; // permission revoked or unsupported: stop, keep the rest for next time
		}
	}
	// Reminders beyond the cap are recorded as sent: a summary line beats a flood.
	for (const r of due.slice(MAX_PER_RUN)) sent.add(r.key);
	for (const k of skip) sent.add(k);
	await writeState({ prefs: state.prefs, sent: [...sent] });
	return shown;
}
