import { error } from '@sveltejs/kit';
import { LESSONS } from '$lib/content/lessons';
import { currentProgramme } from '$lib/home/programme';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ params, parent }) => {
	const lesson = LESSONS.find((l) => l.slug === params.slug);
	if (!lesson) throw error(404, 'Unknown lesson');
	const { student } = await parent();
	const course = currentProgramme(student)?.courses.find((c) => c.slug === lesson.course || c.name.startsWith(lesson.course_title)) ?? null;
	return { lesson, next: LESSONS.find((l) => l.course === lesson.course && l.n === lesson.n + 1) ?? null, course: course && { href: course.href, testHref: course.questions ? course.testHref : null } };
};
