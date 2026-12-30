import { error } from '@sveltejs/kit';
import { getCourse } from '$lib/catalog';
import { packFor } from '$lib/content/packs';
import { essaysFor } from '$lib/content/essays';
import { lessonsFor } from '$lib/content/lessons';
import { materialsFor } from '$lib/content/materials';
import type { PageLoad } from './$types';

/** Course, its test and its lessons, all from the app. What the database adds is fetched by the page afterwards. */
export const load: PageLoad = ({ params }) => {
	const found = getCourse(params.facultySlug, params.deptSlug, params.courseSlug);
	if (!found) throw error(404, 'Unknown course');
	return {
		course: { slug: found.course.slug, name: found.course.name, year: found.course.year, semester: found.course.semester ?? null },
		department: { slug: found.department.slug, name: found.department.name },
		facultySlug: found.faculty.slug,
		questions: packFor(params.facultySlug, params.deptSlug, params.courseSlug)?.count ?? 0,
		lessons: lessonsFor(found.course),
		essays: essaysFor(found.course),
		materials: materialsFor(found.course)
	};
};
