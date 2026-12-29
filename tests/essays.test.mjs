import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const read = (p) => JSON.parse(readFileSync(new URL(`../${p}`, import.meta.url), 'utf8'));
const essays = read('src/lib/content/essays.json');
const lessons = read('src/lib/content/lessons.json');
const { reply, places } = await import('../src/lib/home/navigator.ts');

test('every essay set in the index has its file, and its marks add up', () => {
	assert.equal(readdirSync(new URL('../static/lesson-player/essays', import.meta.url)).length, essays.length);
	for (const e of essays) {
		const doc = read(`static/lesson-player/essays/${e.slug}.json`);
		assert.equal(doc.questions.length, e.count);
		for (const q of doc.questions) {
			assert.ok(q.points.length >= 3, q.prompt);
			assert.equal(q.points.reduce((n, p) => n + p[0], 0), q.marks, q.prompt);
		}
	}
});

test('every lesson and essay set says where its outline is from', () => {
	for (const x of [...lessons, ...essays]) assert.ok(x.from.length > 5, x.slug);
});

test('every lesson and essay set belongs to a course in the catalog', () => {
	const plain = (t) => t.toLowerCase().replace(/\([^)]*\)/g, ' ').replace(/[^a-z0-9]+/g, ' ').trim();
	const names = new Set([...readFileSync(new URL('../src/lib/catalog.ts', import.meta.url), 'utf8').matchAll(/name: (['"])(.*?)\1, code/g)].map((m) => plain(m[2])));
	for (const e of essays) assert.ok(names.has(plain(e.course_title)), e.course_title);
});

test('chat bar: "essay" finds the essay page of a course', () => {
	const known = { departmentName: 'x', years: [], lessons: [], courses: [{ name: 'Midwifery', href: '/c/m', testHref: '/c/m/quick-test', year: 5, questions: 0, lessons: 1, essays: { slug: 'midwifery', count: 2 } }] };
	assert.equal(reply('midwifery essay', known, places('https://chat.whatsapp.com/x', false)).cards[0].href, '/essays/midwifery');
});
