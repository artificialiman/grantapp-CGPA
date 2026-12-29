// Browser side of deadline reminders. Every function fails quietly: a reminder that cannot
// be shown must never break the app (INVARIANTS #26).
import { runDeadlineCheck } from './check';
import { SYNC_TAG, readState, writeState } from './state';
import type { Prefs } from './schedule';

export type Support = { notifications: boolean; periodicSync: boolean; permission: NotificationPermission | 'unsupported' };

export function support(): Support {
	const notifications = typeof window !== 'undefined' && 'Notification' in window && 'serviceWorker' in navigator;
	const periodicSync = notifications && 'periodicSync' in ServiceWorkerRegistration.prototype;
	return { notifications, periodicSync, permission: notifications ? Notification.permission : 'unsupported' };
}

async function registration(): Promise<ServiceWorkerRegistration | null> {
	try {
		return (await navigator.serviceWorker?.ready) ?? null;
	} catch {
		return null;
	}
}

/** Ask once, from a tap. Browsers block permission prompts that are not user-initiated. */
export async function enableReminders(prefs: Prefs): Promise<NotificationPermission | 'unsupported'> {
	if (!support().notifications) return 'unsupported';
	const permission = await Notification.requestPermission();
	const state = await readState();
	await writeState({ ...state, prefs: { ...prefs, enabled: permission === 'granted' } });
	if (permission === 'granted') {
		await registerBackgroundCheck();
		await checkNow();
	}
	return permission;
}

export async function savePrefs(prefs: Prefs): Promise<void> {
	const state = await readState();
	await writeState({ ...state, prefs });
	if (!prefs.enabled) await unregisterBackgroundCheck();
}

/**
 * Daily check while the app is closed. Chrome on Android grants this to installed apps only,
 * and decides the real interval itself; where it is missing, the check on app open covers it.
 */
export async function registerBackgroundCheck(): Promise<void> {
	try {
		const reg = await registration();
		const ps = (reg as unknown as { periodicSync?: { register(tag: string, o: { minInterval: number }): Promise<void> } })?.periodicSync;
		if (!ps) return;
		const status = await navigator.permissions.query({ name: 'periodic-background-sync' as PermissionName });
		if (status.state === 'granted') await ps.register(SYNC_TAG, { minInterval: 12 * 3_600_000 });
	} catch {
		// Unsupported browser: the on-open check is the fallback.
	}
}

async function unregisterBackgroundCheck(): Promise<void> {
	try {
		const reg = await registration();
		const ps = (reg as unknown as { periodicSync?: { unregister(tag: string): Promise<void> } })?.periodicSync;
		await ps?.unregister(SYNC_TAG);
	} catch {
		// nothing to undo
	}
}

/** Run a check now. Called on every app open; does nothing unless reminders are on and allowed. */
export async function checkNow(): Promise<number> {
	try {
		if (!support().notifications || Notification.permission !== 'granted') return 0;
		const reg = await registration();
		return reg ? await runDeadlineCheck(reg) : 0;
	} catch {
		return 0;
	}
}
