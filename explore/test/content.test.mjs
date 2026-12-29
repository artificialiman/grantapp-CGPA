import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { parse, matches } from '../src/content/parse.js'; import { MODELS } from '../src/content/models.js'; import { BUILD, TICK } from '../src/models/things.js';
const read = (f) => fs.readFileSync(new URL(f, import.meta.url), 'utf8'), C = { ...parse(read('../src/content/body.txt')), ...parse(read('../src/content/organs.txt')), ...parse(read('../src/content/things.txt')) };
const names = (f) => { const b = fs.readFileSync(new URL(`../public/m/${f}.bin`, import.meta.url)), n = b.readUInt32LE(0); return JSON.parse(b.subarray(4, 4 + n)).parts.map((p) => p[0]); };
for (const m of MODELS) test(m.title, () => {
	const c = C[m.slug]; assert.ok(c, 'no teaching text'); const ids = new Set(), bad = []; const built = m.data ? null : BUILD[m.slug]();
	for (const s of c.systems) { const keys = m.data ? names(`${m.data}-${s.id}`) : Object.keys(built); for (const i of s.items) { if (ids.has(i.id)) bad.push('twice: ' + i.id); ids.add(i.id); if (!i.what) bad.push('no text: ' + i.id); if (!matches(i, keys).length) bad.push('no part: ' + i.id); } }
	if (built) { const used = new Set(c.systems.flatMap((s) => s.items.flatMap((i) => matches(i, Object.keys(built))))); for (const [k, p] of Object.entries(built)) { if (!used.has(k)) bad.push('not taught: ' + k); const a = p.geo.attributes.position.array; if (!a.length || !a.every(Number.isFinite)) bad.push('broken shape: ' + k); if (p.geo.attributes.normal.count !== p.geo.attributes.position.count) bad.push('normals: ' + k); } }
	assert.deepEqual(bad, []);
});
test('machines run through a whole cycle', () => { for (const [k, t] of Object.entries(TICK)) { const parts = Object.fromEntries(Object.keys(BUILD[k]()).map((n) => [n, { state: 'on' }])); for (let i = 0; i < 60; i++) { const r = t.run({ key: parts, place: (p, m) => assert.ok(m.elements.every(Number.isFinite)), paint() {} }, i * 0.21); assert.equal(r.length, 2); } } });
