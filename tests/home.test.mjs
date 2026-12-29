// The home screen's search box and the order in which questions are dealt.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { find } from '../src/lib/home/finder.ts';

const ALL = [
	{ kind: 'test', title: 'General Biology II', sub: '40 questions', href: '/t/bio' },
	{ kind: 'course', title: 'General Biology II', sub: 'Year 1', href: '/c/bio' },
	{ kind: 'lesson', title: 'Fungi', sub: 'General Biology II', href: '/l/fungi', words: 'How it feeds Diseases to know' },
	{ kind: 'tool', title: 'CGPA calculator', sub: 'Work out your CGPA', href: '/cgpa-calculator', words: 'grade gpa' }
];

test('finder: a word for a kind picks that kind first', () => {
	assert.equal(find(ALL, 'test me on biology')[0].href, '/t/bio');
	assert.equal(find(ALL, 'biology lesson')[0].href, '/l/fungi');
	assert.equal(find(ALL, 'cgpa')[0].href, '/cgpa-calculator');
});

test('finder: a kind on its own lists that kind only; nothing asked, nothing shown', () => {
	assert.deepEqual(find(ALL, 'lessons').map((f) => f.kind), ['lesson']);
	assert.deepEqual(find(ALL, '  the '), []);
	assert.deepEqual(find(ALL, 'zoology'), []);
});

test('finder: a topic inside a lesson finds the lesson', () => {
	assert.equal(find(ALL, 'diseases')[0].href, '/l/fungi');
});

const { nextTest, recordFrom, standing } = await import('../src/lib/offline/next.ts');
const q = (id, area, extra = {}) => ({
	id, prompt: id, explanation: '', correct_option_id: 'a', difficulty: 1, information_types: [], cognitive_patterns: [area],
	options: ['a', 'b', 'c', 'd'].map((o) => ({ id: o, text: `${id} ${o}` })), ...extra
});
const pack = { format: 1, key: 'x/y', faculty: 'x', course: 'y', departments: ['*'], questions: Array.from({ length: 30 }, (_, i) => q(`q${i}`, i % 2 ? 'Odd' : 'Even')) };
const sat = (qs, right, at) => ({ id: at, course_key: 'x/y', started_at: at, finished_at: at, status: 'sent', tries: 0, answers: qs.map((x) => ({ question_id: x.id, selected_option_id: right(x) ? 'a' : 'b' })) });

test('next test: no repeats until the whole bank has been met', () => {
	const one = nextTest([pack], [], { count: 20, seed: 1 });
	assert.equal(new Set(one.map((x) => x.id)).size, 20);
	const two = nextTest([pack], [sat(one, () => true, '2026-01-01T00:00:00Z')], { count: 20, seed: 2 });
	const again = two.filter((x) => one.some((y) => y.id === x.id));
	assert.equal(again.length, 10); // only 10 were left
});

test('next test: misses come back before correct answers, weak areas open the test', () => {
	const all = sat(pack.questions, (x) => Number(x.id.slice(1)) % 2 === 0, '2026-01-01T00:00:00Z');
	const next = nextTest([pack], [all], { count: 20, seed: 3 });
	assert.equal(next.filter((x) => x.cognitive_patterns[0] === 'Odd').length, 15);
	assert.equal(next[0].cognitive_patterns[0], 'Odd');
	assert.equal(next[19].cognitive_patterns[0], 'Even');
	const areas = recordFrom([pack], [all]).areas;
	assert.equal(standing(q('z', 'Odd'), areas), 0);
	assert.equal(standing(q('z', 'New'), areas), 1);
	assert.equal(standing(q('z', 'Even'), areas), 2);
});

test('next test: options move, their ids do not; fixed schemes keep their order', () => {
	const dealt = nextTest([pack], [], { count: 20, seed: 5 });
	assert.ok(dealt.some((x) => x.options[0].id !== 'a'));
	for (const x of dealt) assert.equal(x.options.find((o) => o.id === x.correct_option_id).text, `${x.id} a`);
	const tf = { ...pack, questions: [q('t', 'Odd', { kind: 'true_false' }), q('n', 'Odd', { options: [{ id: 'a', text: 'none of these' }, { id: 'b', text: 'x' }, { id: 'c', text: 'y' }] })] };
	for (let s = 0; s < 8; s++) for (const x of nextTest([tf], [], { count: 2, seed: s })) assert.equal(x.options[0].id, 'a');
});

const { reply, places } = await import('../src/lib/home/navigator.ts');
const known = {
	departmentName: 'Microbiology', years: [{ year: 1 }, { year: 2 }],
	courses: [{ name: 'General Biology II', href: '/c/bio', testHref: '/c/bio/quick-test', year: 1, questions: 20, lessons: 1 }],
	lessons: [{ slug: 'bio102-2-fungi', title: 'Fungi', course_title: 'General Biology II', parts: ['How it feeds'], seconds: 250 }]
};
const tools = places('https://chat.whatsapp.com/x', false);

test('chat bar: every page can be reached by its name', () => {
	for (const t of tools) {
		const r = reply(t.title, known, tools);
		assert.ok(r.go === t.href || r.cards.some((c) => c.href === t.href), t.title);
	}
	assert.equal(reply('open settings', known, tools).go, '/settings');
	assert.equal(reply('take me to year 2', known, tools).go, '/dashboard?year=2');
});

test('chat bar: a topic gets a card, WhatsApp never opens by itself, and no match still offers a way on', () => {
	assert.equal(reply('lesson on fungi', known, tools).cards[0].href, '/lessons/bio102-2-fungi');
	assert.equal(reply('open whatsapp group', known, tools).go, undefined);
	assert.ok(reply('zzz', known, tools).cards.length > 0);
	assert.equal(reply('settings', null, tools).go, '/settings');
});

const { MODELS, exploreFor } = await import('../src/lib/content/explore.ts');
const { CATALOG } = await import('../src/lib/catalog.ts');
const shelf = (await import('node:fs')).readFileSync(new URL('../explore/src/content/models.js', import.meta.url), 'utf8');

test('3D models: every link opens a model that exists, and the clinical and engineering departments all have some', () => {
	for (const m of MODELS) assert.ok(m.slug === 'bench' || shelf.includes(`slug: '${m.slug}'`), m.slug);
	for (const f of CATALOG.filter((x) => ['engineering', 'medicine', 'nursing', 'pharmacy'].includes(x.slug))) for (const d of f.departments) assert.ok(exploreFor(d.slug).length > 2, d.slug);
	assert.match(reply('3d model of the heart', null, places('https://chat.whatsapp.com/x', false)).cards[0].href, /#heart$/);
});
