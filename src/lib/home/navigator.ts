// What the chat bar can open, and what it says back. It is a way around the app, not an AI: every answer
// is a card for something the app holds, so it works with no network and costs nothing.
import { EXPLORE_URL, MODELS, exploreHref } from '../content/explore.ts';
import { find, terms, type Find } from './finder.ts';
import type { IconName } from '$lib/components/shell/Icon.svelte';

export type Card = { title: string; sub: string; href: string; icon: IconName };
export type Reply = { text: string; cards: Card[]; go?: string };

type Known = {
	departmentName: string;
	courses: { name: string; href: string; testHref: string; year: number; questions: number; lessons: number; essays?: { slug: string; count: number } | null }[];
	lessons: { slug: string; title: string; course_title: string; parts: string[]; seconds: number }[];
	years: { year: number }[];
};

/** Every screen that is not a course, a lesson or a test. */
export function places(whatsapp: string, all: boolean): Find[] {
	const p = (title: string, sub: string, href: string, words = ''): Find => ({ kind: 'tool', title, sub, href, words });
	const list = [
		p('Dashboard', 'Your department and its years', '/dashboard', 'home department main start years'),
		p('Settings', 'Name, theme, saved material, sign out', '/settings', 'dark light mode name account sign logout log offline storage download delete'),
		p('Results', 'Past tests and weak areas', '/analytics', 'score scores analytics performance history weak strong marks progress'),
		p('All lessons', 'Every lesson for your courses', '/lessons', 'videos watch'),
		p('My record', 'Courses, grades and running CGPA', '/transcript', 'transcript grades gpa cgpa results semester'),
		p('CGPA calculator', 'Work out a CGPA from grades', '/cgpa-calculator', 'gpa calculate units credit'),
		p('CGPA converter', 'Change between grading scales', '/cgpa-converter', 'gpa convert scale 4.0 5.0 percentage'),
		p('Path to first class', 'The grades still needed', '/path-to-first-class', 'target cgpa second upper goal'),
		p('Get a 1-on-1 tutorial', 'Opens the WhatsApp group', whatsapp, 'tutor teacher private lesson class help 1on1 one'),
		p('WhatsApp group', 'Ask, share and get help', whatsapp, 'chat community support contact group help'),
		p('Deadlines', 'Scholarships, fellowships and internships', '/deadlines', 'scholarship internship fellowship opportunities funding reminder dates apply'),
		p('Upload course material', 'Send notes or past questions', '/upload-course-material', 'submit add file pdf send'),
		p('My submissions', 'Material you have sent', '/my-submissions', 'uploads sent status')
	];
	list.push(p('Take it apart', '3D models to turn, cut and be tested on', EXPLORE_URL, '3d model models explore'), ...MODELS.map((m) => p(m.title, m.slug === 'bench' ? 'Build a part from its drawing' : '3D model', exploreHref(m.slug), `3d model ${m.words}`)));
	if (all) list.push(p('All faculties', 'Every faculty and department', '/faculties', 'browse departments change'));
	return list;
}

const count = (n: number, one: string) => `${n} ${one}${n === 1 ? '' : 's'}`;

export function everything(k: Known | null, tools: Find[]): Find[] {
	if (!k) return tools;
	return [
		...tools,
		...k.years.map((y) => ({ kind: 'tool' as const, title: `Year ${y.year}`, sub: k.departmentName, href: `/dashboard?year=${y.year}`, words: `${y.year}00 level courses` })),
		...k.courses.filter((c) => c.questions).map((c) => ({ kind: 'test' as const, title: c.name, sub: `Test from ${count(c.questions, 'question')}`, href: c.testHref })),
		...k.courses.filter((c) => c.essays).map((c) => ({ kind: 'essay' as const, title: c.name, sub: `Essay practice, ${count(c.essays?.count ?? 0, 'question')}`, href: `/essays/${c.essays?.slug}` })),
		...k.lessons.map((l) => ({ kind: 'lesson' as const, title: l.title, sub: `Lesson, ${l.course_title}`, href: `/lessons/${l.slug}`, words: l.parts.join(' ') })),
		...k.courses.map((c) => ({ kind: 'course' as const, title: c.name, sub: `Course, year ${c.year}`, href: c.href }))
	];
}

const ICON: Record<Find['kind'], IconName> = { test: 'test', essay: 'write', lesson: 'lesson', course: 'course', tool: 'arrow' };
const icon = (f: Find): IconName =>
	f.kind !== 'tool' ? ICON[f.kind] : f.href.startsWith(EXPLORE_URL) ? 'grid' : f.href.startsWith('http') ? 'chat' : f.href === '/settings' ? 'settings' : f.href === '/analytics' ? 'results' : /cgpa|transcript|first-class/.test(f.href) ? 'cgpa' : f.href.startsWith('/dashboard') ? 'home' : 'grid';
const card = (f: Find): Card => ({ title: f.title, sub: f.sub, href: f.href, icon: icon(f) });

/** "open settings", "go to results", "take me to year 2" go straight there. Anything else gets cards to choose from. */
const GO = /^\s*(open|go( back)? to|go|take me to|show me|back to)\s+/i;

export function reply(query: string, known: Known | null, tools: Find[]): Reply {
	const all = everything(known, tools);
	const order = GO.test(query);
	const rest = query.replace(GO, '');
	const hits = find(all, rest);
	const exact = all.find((f) => terms(f.title).join(' ') === terms(rest).join(' ') && f.kind === 'tool');
	if ((order || exact) && (exact ?? hits[0]) && !(exact ?? hits[0]).href.startsWith('http')) {
		const f = exact ?? hits[0];
		return { text: `Opening ${f.title}.`, cards: [card(f)], go: f.href };
	}
	if (hits.length) return { text: 'Here is what matches.', cards: hits.slice(0, 6).map(card) };
	return {
		text: 'Nothing in the app matches that. Try a course title or a topic, or ask in the group.',
		cards: tools.filter((t) => t.title === 'WhatsApp group' || t.title === 'Dashboard').map(card)
	};
}
