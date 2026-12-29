// Results kept on the phone, read back for the home and results screens. Browser only.
import { attemptsStore, packsStore } from './db';
import { gradeAnswers } from './session';
import { scoreAnswer } from '$lib/quiz/scoring';
import { recordFrom, JUDGED_AT } from './next';
import { titleOfPack } from '$lib/content/packs';

export type PastTest = { id: string; key: string; title: string; at: string; correct: number; total: number; percent: number };
export type Area = { label: string; correct: number; total: number; percent: number };
export type History = { tests: PastTest[]; areas: Area[] };

/** Every finished test, newest first, and how each way of thinking and type of content is going. */
export async function readHistory(): Promise<History> {
	const [attempts, stored] = await Promise.all([attemptsStore.getAll(), packsStore.getAll()]);
	const packs = stored.map((s) => s.pack);
	const byKey = new Map(packs.map((p) => [p.key, p]));
	const tests: PastTest[] = [];
	for (const a of attempts) {
		const pack = byKey.get(a.course_key);
		if (!pack) continue;
		const r = gradeAnswers(pack.questions, a.answers, scoreAnswer);
		if (!r.answered_count) continue;
		tests.push({
			id: a.id,
			key: a.course_key,
			title: titleOfPack(a.course_key),
			at: a.finished_at,
			correct: r.correct_count,
			total: r.answered_count,
			percent: Math.round((r.correct_count / r.answered_count) * 100)
		});
	}
	tests.sort((a, b) => (a.at < b.at ? 1 : -1));
	const areas = Array.from(recordFrom(packs, attempts).areas.entries())
		.filter(([, t]) => t.total >= JUDGED_AT)
		.map(([label, t]) => ({ label, ...t, percent: Math.round((t.correct / t.total) * 100) }))
		.sort((a, b) => a.percent - b.percent || b.total - a.total);
	return { tests, areas };
}

export function when(iso: string): string {
	const d = new Date(iso);
	const days = Math.floor((new Date().setHours(0, 0, 0, 0) - new Date(iso).setHours(0, 0, 0, 0)) / 86_400_000);
	if (days <= 0) return 'Today';
	if (days === 1) return 'Yesterday';
	return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: d.getFullYear() === new Date().getFullYear() ? undefined : 'numeric' });
}
