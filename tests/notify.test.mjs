// Run with: node --test tests/
// Deadline reminder rules (pure parts; no browser needed).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
	DEFAULT_PREFS, MAX_PER_RUN, daysBetween, dueReminders, lagosToday, matches, pruneSent, upcoming, whatsappShare
} from '../src/lib/notify/schedule.ts';

const item = (id, d, extra = {}) => ({ id, n: id.toUpperCase(), r: 'Route', f: 'gov', l: ['pg'], a: 'open', s: 'confirmed', u: 'https://x.test', d, ...extra });
const feed = (items) => ({ v: 1, checked: '2026-12-12', items });
const on = { ...DEFAULT_PREFS, enabled: true };

test('daysBetween counts whole days across months and years', () => {
	assert.equal(daysBetween('2026-12-31', '2027-01-01'), 1);
	assert.equal(daysBetween('2027-01-13', '2027-01-13'), 0);
	assert.equal(daysBetween('2027-03-01', '2027-02-27'), -2);
});

test('lagosToday is UTC+1', () => {
	assert.equal(lagosToday(new Date('2026-12-12T23:30:00Z')), '2026-12-13');
	assert.equal(lagosToday(new Date('2026-12-12T22:59:00Z')), '2026-12-12');
});

test('nothing is sent while reminders are off', () => {
	const { due } = dueReminders(feed([item('a', '2026-12-13')]), DEFAULT_PREFS, '2026-12-12', new Set());
	assert.equal(due.length, 0);
});

test('the tightest threshold fires once and looser ones are skipped', () => {
	const f = feed([item('qecs', '2027-01-13')]);
	const r = dueReminders(f, on, '2027-01-08', new Set()); // 5 days left
	assert.deepEqual(r.due.map((x) => x.key), ['qecs:d7']);
	assert.deepEqual(r.skip, ['qecs:d30']);
	const again = dueReminders(f, on, '2027-01-09', new Set(['qecs:d7', 'qecs:d30']));
	assert.equal(again.due.length, 0);
	const last = dueReminders(f, on, '2027-01-12', new Set(['qecs:d7', 'qecs:d30']));
	assert.deepEqual(last.due.map((x) => x.key), ['qecs:d1']);
	assert.match(last.due[0].title, /closes in 1 day$/);
});

test('deadline day says today; past deadlines are silent', () => {
	const f = feed([item('a', '2027-01-13')]);
	assert.match(dueReminders(f, on, '2027-01-13', new Set()).due[0].title, /closes today/);
	assert.equal(dueReminders(f, on, '2027-01-14', new Set()).due.length, 0);
});

test('far deadlines are not reminded', () => {
	assert.equal(dueReminders(feed([item('a', '2027-06-01')]), on, '2026-12-12', new Set()).due.length, 0);
});

test('openings fire within 3 days and only while the deadline is ahead', () => {
	const f = feed([item('tef', '2027-03-01', { o: '2027-01-01' })]);
	assert.deepEqual(dueReminders(f, on, '2027-01-02', new Set()).due.map((x) => x.key), ['tef:open']);
	assert.equal(dueReminders(f, on, '2027-01-05', new Set()).due.length, 0);
});

test('level and access filters apply', () => {
	const ug = item('nlng', '2026-12-31', { l: ['ug'] });
	const chk = item('grt', '2026-12-31', { a: 'check' });
	assert.equal(matches(ug, { ...on, levels: ['pg'] }), false);
	assert.equal(matches(chk, on), false);
	assert.equal(matches(chk, { ...on, access: ['open', 'route', 'check'] }), true);
});

test('deadlines sort first and soonest first', () => {
	const f = feed([item('late', '2027-01-10'), item('soon', '2027-01-03'), item('opens', '2027-04-01', { o: '2027-01-01' })]);
	const { due } = dueReminders(f, on, '2027-01-02', new Set());
	assert.deepEqual(due.map((d) => d.id), ['soon', 'late', 'opens']);
	assert.ok(MAX_PER_RUN >= 1);
});

test('pruneSent drops keys for passed or removed deadlines', () => {
	const f = feed([item('a', '2027-01-13')]);
	assert.deepEqual(pruneSent(f, ['a:d7', 'gone:d1'], '2027-01-10'), ['a:d7']);
	assert.deepEqual(pruneSent(f, ['a:d7'], '2027-01-14'), []);
});

test('upcoming hides passed deadlines and puts undated items last', () => {
	const f = feed([item('past', '2026-12-01'), item('nodate', undefined), item('next', '2026-12-31')]);
	assert.deepEqual(upcoming(f, on, '2026-12-12').map((i) => i.id), ['next', 'nodate']);
});

test('WhatsApp link encodes the text', () => {
	assert.match(whatsappShare(item('a', '2027-01-13'), 'https://app.test'), /^https:\/\/wa\.me\/\?text=A%3A%20deadline%202027-01-13/);
});

test('the shipped feed is valid, small and sorted', () => {
	const raw = readFileSync(new URL('../static/feeds/deadlines.json', import.meta.url));
	assert.ok(raw.length < 30_000);
	const f = JSON.parse(raw);
	assert.equal(f.v, 1);
	const keys = f.items.map((i) => i.d || i.o);
	assert.deepEqual(keys, [...keys].sort());
	for (const i of f.items) assert.ok(['open', 'route', 'check'].includes(i.a), i.id);
});

test('a reminder for a date nobody has announced says so', () => {
	const item = { id: 'x', n: 'X', r: 'R', f: '', l: ['ug'], a: 'open', s: 'typical', u: '', d: '2027-01-05' };
	const prefs = { enabled: true, levels: ['ug'], access: ['open'], offsets: [7] };
	const run = (s) => dueReminders({ v: 1, checked: '2026-12-12', items: [{ ...item, s }] }, prefs, '2027-01-01', new Set()).due[0].body;
	assert.match(run('typical'), /not announced yet/);
	assert.doesNotMatch(run('confirmed'), /not announced/);
});
