import { error } from '@sveltejs/kit';
import { programmeFor } from '$lib/home/programme';
import type { PageLoad } from './$types';

/** The same years and courses as the dashboard, for any department. From the bundled catalog: no request. */
export const load: PageLoad = ({ params }) => {
	const programme = programmeFor(params.facultySlug, params.deptSlug);
	if (!programme) throw error(404, 'Unknown faculty or department');
	return { programme, faculty: { slug: programme.facultySlug, name: programme.facultyName }, department: { slug: programme.departmentSlug, name: programme.departmentName }, years: programme.years };
};
