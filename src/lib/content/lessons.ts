import index from './lessons.json';

export type Lesson = { slug: string; course: string; course_title: string; from: string; for: string; n: number; title: string; seconds: number; parts: string[] };
export const LESSONS = index as Lesson[];

const plain = (t: string) => t.toLowerCase().replace(/\([^)]*\)/g, ' ').replace(/[^a-z0-9]+/g, ' ').trim();

export const samePlainTitle = (a: string, b: string) => plain(a) === plain(b);

/** Lessons for a course: by its code, or by its title where a university numbers the course differently. */
export function lessonsFor(course: { slug: string; name: string }): Lesson[] {
	const t = plain(course.name);
	return LESSONS.filter((l) => l.course === course.slug || plain(l.course_title) === t);
}

/** Every lesson a department can use: those of its listed courses, and its own department's extras. */
export function lessonsForDepartment(deptSlug: string, courses: { slug: string; name: string }[]): Lesson[] {
	const own = new Set(courses.flatMap((c) => lessonsFor(c).map((l) => l.slug)));
	return LESSONS.filter((l) => own.has(l.slug) || (l.course === 'mcb102' && deptSlug === 'microbiology'));
}

export const lessonHref = (l: Pick<Lesson, 'slug'>) => `/lessons/${l.slug}`;
export const minutes = (s: number) => `${Math.max(1, Math.round(s / 60))} min`;
