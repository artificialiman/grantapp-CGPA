import { error } from '@sveltejs/kit';
import { ESSAYS, essaysFor } from '$lib/content/essays';
import { lessonsFor } from '$lib/content/lessons';
import { currentProgramme } from '$lib/home/programme';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ params, parent }) => {
	const set = ESSAYS.find((e) => e.slug === params.course);
	if (!set) throw error(404, 'Unknown course');
	const { student } = await parent();
	const course = currentProgramme(student)?.courses.find((c) => essaysFor(c)?.slug === set.slug) ?? null;
	return { set, back: course?.href ?? null, lessons: lessonsFor({ slug: set.slug, name: set.course_title }) };
};
