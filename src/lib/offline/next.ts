import type { Attempt, Pack, PackOption, PackQuestion } from './types';
import { mulberry32, type TestQuestion } from './session.ts';

// Which questions come next, and in what order. The same rules as Grant App UTME (Dec 2026):
//   - nothing repeats while the bank still holds a question the student has not met;
//   - then questions missed last time come back, then the ones answered right, longest ago first;
//   - a test opens with weak areas, goes on to areas not yet judged, and ends with strong ones;
//   - options are dealt in a new order on every serving, so a letter cannot be memorised.
// Everything is worked out on the phone from the tests already sat there.

/** Answers needed in an area before it is called weak or strong. */
export const JUDGED_AT = 5;
const WEAK_BELOW = 0.7;

export type Record_ = { seen: Map<string, { correct: boolean; at: number }>; areas: Map<string, { total: number; correct: number }> };

export const areasOf = (q: Pick<PackQuestion, 'cognitive_patterns' | 'information_types'>) => [...q.cognitive_patterns, ...q.information_types];

/** What the finished tests say about one bank. The last answer to a question is the one that counts. */
export function recordFrom(packs: Pack[], attempts: Attempt[]): Record_ {
	const seen: Record_['seen'] = new Map();
	const areas: Record_['areas'] = new Map();
	const byKey = new Map(packs.map((p) => [p.key, new Map(p.questions.map((q) => [q.id, q]))]));
	const inOrder = [...attempts].sort((a, b) => (a.finished_at < b.finished_at ? -1 : 1));
	for (const a of inOrder) {
		const bank = byKey.get(a.course_key);
		if (!bank) continue;
		for (const x of a.answers) {
			const q = bank.get(x.question_id);
			if (!q) continue;
			const correct = x.selected_option_id === q.correct_option_id;
			seen.set(`${a.course_key}/${q.id}`, { correct, at: Date.parse(a.finished_at) || 0 });
			for (const area of areasOf(q)) {
				const t = areas.get(area) ?? { total: 0, correct: 0 };
				t.total += 1;
				if (correct) t.correct += 1;
				areas.set(area, t);
			}
		}
	}
	return { seen, areas };
}

/** 0 weak, 1 not judged yet, 2 strong. A question is as weak as its weakest judged area. */
export function standing(q: PackQuestion, areas: Record_['areas']): 0 | 1 | 2 {
	const judged = areasOf(q)
		.map((a) => areas.get(a))
		.filter((t): t is { total: number; correct: number } => !!t && t.total >= JUDGED_AT)
		.map((t) => t.correct / t.total);
	if (!judged.length) return 1;
	return Math.min(...judged) < WEAK_BELOW ? 0 : 2;
}

export function shuffled<T>(list: T[], rnd: () => number): T[] {
	const a = [...list];
	for (let i = a.length - 1; i > 0; i--) {
		const j = Math.floor(rnd() * (i + 1));
		[a[i], a[j]] = [a[j], a[i]];
	}
	return a;
}

/** True or false, and options that point at each other or at a fixed scheme, keep their written order. */
function dealOptions(q: PackQuestion, rnd: () => number): PackOption[] {
	const kind = (q as PackQuestion & { kind?: string }).kind;
	const fixed = kind === 'true_false' || kind === 'assertion_reason';
	const points = q.options.some((o) => /\b(all|none|both|neither|either) of\b|\b(options?|statements?) [a-e]\b|^[a-e] and [a-e]\b/i.test(o.text));
	return fixed || points ? q.options : shuffled(q.options, rnd);
}

export function nextTest(packs: Pack[], attempts: Attempt[], opts: { count: number; seed: number }): TestQuestion[] {
	const rnd = mulberry32(opts.seed);
	const rec = recordFrom(packs, attempts);
	const pool = shuffled(
		packs.flatMap((p) => p.questions.map((q) => ({ ...q, course_key: p.key }) as TestQuestion)),
		rnd
	);
	const turn = (q: TestQuestion) => {
		const s = rec.seen.get(`${q.course_key}/${q.id}`);
		return { round: !s ? 0 : s.correct ? 2 : 1, at: s?.at ?? 0, standing: standing(q, rec.areas) };
	};
	const ranked = pool.map((q, i) => ({ q, i, ...turn(q) }));
	ranked.sort((a, b) => a.round - b.round || a.at - b.at || a.standing - b.standing || a.i - b.i);
	return ranked
		.slice(0, Math.max(0, opts.count))
		.sort((a, b) => a.standing - b.standing || a.q.difficulty - b.q.difficulty || a.i - b.i)
		.map(({ q }) => ({ ...q, options: dealOptions(q, rnd) }));
}
