import { error } from '@sveltejs/kit';
import { getCourse } from '$lib/catalog';
import { packFor } from '$lib/content/packs';
import { essaysFor } from '$lib/content/essays';
import { lessonsFor } from '$lib/content/lessons';
import type { PageLoad } from './$types';

export const load: PageLoad = ({ params }) => {
	const found = getCourse(params.facultySlug, params.deptSlug, params.courseSlug);
	if (!found) throw error(404, 'Unknown course');
	return {
		name: found.course.name,
		lessons: lessonsFor(found.course),
		essays: essaysFor(found.course),
		packKey: packFor(params.facultySlug, params.deptSlug, params.courseSlug)?.key ?? null,
		back: `/faculties/${params.facultySlug}/${params.deptSlug}/${params.courseSlug}`
	};
};
