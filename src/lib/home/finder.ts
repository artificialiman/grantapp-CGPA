// The search box on the home screen. It looks through what the app already holds (the student's own
// courses, the lessons and the tools), so it answers at once and with no network. Pure, so it is tested.

export type Find = {
	kind: 'test' | 'essay' | 'lesson' | 'course' | 'tool';
	title: string;
	sub: string;
	href: string;
	/** Extra words it should be found by. */
	words?: string;
};

const SKIP = new Set(
	'a an and the of on in to for me my i want need please show open give take do go about with from some can you is what how start find get'.split(' ')
);
const ASKS: [RegExp, Find['kind']][] = [
	[/^(test|tests|quiz|practise|practice|question|questions|exam|exams)$/, 'test'],
	[/^(essay|essays|theory|written|write|discuss)$/, 'essay'],
	[/^(lesson|lessons|watch|learn|video|videos|explain|teach|study)$/, 'lesson'],
	[/^(course|courses)$/, 'course']
];

export function terms(text: string): string[] {
	return text
		.toLowerCase()
		.normalize('NFKD')
		.replace(/[^a-z0-9.]+/g, ' ')
		.split(' ')
		.filter(Boolean);
}

/** Best matches first. A word that names a kind ("test", "lesson") lifts that kind and is not searched for. */
export function find(all: Find[], query: string, limit = 8): Find[] {
	let asked: Find['kind'] | null = null;
	const want: string[] = [];
	for (const w of terms(query)) {
		const kind = ASKS.find(([re]) => re.test(w))?.[1];
		if (kind) asked = asked ?? kind;
		else if (!SKIP.has(w)) want.push(w);
	}
	if (!want.length && !asked) return [];
	const scored = all.map((f, i) => {
		const title = terms(f.title);
		const more = terms(`${f.sub} ${f.words ?? ''}`);
		let score = 0;
		for (const w of want) {
			const whole = title.indexOf(w) !== -1;
			const start = title.some((t) => t.startsWith(w));
			const other = more.some((t) => t.startsWith(w));
			// a longer word than the one stored still counts ("antibiotics" for "antibiotic")
			const stem = w.length > 4 && [...title, ...more].some((t) => t.length > 3 && w.startsWith(t));
			if (!whole && !start && !other && !stem) return { f, i, score: 0 };
			score += whole ? 6 : start ? 5 : other ? 3 : 1;
		}
		if (asked === f.kind) score += 4;
		else if (!want.length) score = 0;
		return { f, i, score };
	});
	return scored
		.filter((s) => s.score > 0)
		.sort((a, b) => b.score - a.score || a.i - b.i)
		.slice(0, limit)
		.map((s) => s.f);
}
