// Medical Physics follows the NUC CCMAS table (Sciences, 2023): five years, and nothing in it is an empty page.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CATALOG } from '../src/lib/catalog.ts';
import { MATERIALS } from '../src/lib/content/materials.ts';

const courses = CATALOG.flatMap((f) => f.departments).find((d) => d.slug === 'medical-physics').courses;
const plain = (s) => s.replace(/\([^)]*\)/g, ' ').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const lessons = new Set(JSON.parse(readFileSync('src/lib/content/lessons.json', 'utf8')).map((l) => plain(l.course_title)));
const essays = new Set(JSON.parse(readFileSync('src/lib/content/essays.json', 'utf8')).map((l) => plain(l.course_title)));

test('five years, and every national course is present', () => {
	assert.deepEqual([...new Set(courses.map((c) => c.year))].sort(), [1, 2, 3, 4, 5]);
	const codes = new Set(courses.map((c) => c.code));
	for (const c of 'COS101 PHY103 PHY104 COS201 MTH202 ANA211 PHY201 PHY206 PHY207 PHY208 PHY211 PHY213 PHY214 PHY301 PHY303 PHY304 PHY305 PHY306 PHY325 MPH323 MPH326 ANA301 PHY401 PHY403 PHY499 PHY514 PHY518 PHY530 MPH525 MPH555'.split(' '))
		assert.ok(codes.has(c), c);
});

test('every course has a lesson and an essay', () => {
	for (const c of courses) {
		assert.ok(lessons.has(plain(c.name)), `no lesson: ${c.name}`);
		assert.ok(essays.has(plain(c.name)), `no essay: ${c.name}`);
	}
});

test('free materials name a real course, a publisher, terms and an https address', () => {
	const names = new Set(CATALOG.flatMap((f) => f.departments.flatMap((d) => d.courses.map((c) => c.name))));
	for (const [name, list] of Object.entries(MATERIALS)) {
		assert.ok(names.has(name), name);
		for (const m of list) assert.ok(m.title && m.by && m.terms && m.href.startsWith('https://'));
	}
});
